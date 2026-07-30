const express = require('express');
const fs = require('node:fs').promises;
const path = require('node:path');
const archiver = require('archiver');
const multer = require('multer');
const { protect } = require('../middlewares/authMiddleware');
const Project = require('../models/Project');
const TerminalSession = require('../models/TerminalSession');
const vmService = require('../services/vmService');
const { directories } = require('../services/storageService');
const {
  assertFilesystemContainment,
  assertWorkspaceTreeSafe,
  ensureProjectWorkspace,
  getProjectWorkspacePath,
  resolveWorkspacePath,
} = require('../services/projectWorkspaceService');

const router = express.Router();
const MAX_TREE_ENTRIES = 10000;
const TEXT_EXTENSIONS = new Set([
  '.bash', '.c', '.config', '.cpp', '.cs', '.css', '.env', '.go', '.h', '.hpp',
  '.html', '.ini', '.java', '.js', '.json', '.jsx', '.kt', '.less', '.lock',
  '.lua', '.m', '.md', '.php', '.pl', '.py', '.r', '.rb', '.rs', '.scala',
  '.scss', '.sh', '.sql', '.swift', '.toml', '.ts', '.tsx', '.txt', '.xml',
  '.yaml', '.yml',
]);
const ALLOWED_HIDDEN_FILES = new Set(['.editorconfig', '.env', '.eslintrc', '.gitignore', '.prettierrc']);

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch((error) => {
    if (!error.statusCode && error.code === 'ENOENT') error.statusCode = 404;
    if (!error.statusCode && error.code === 'EEXIST') error.statusCode = 409;
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  });
}

async function loadProject(req, res, next) {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    const isOwner = String(project.student) === String(req.user._id);
    if (req.user.role !== 'admin' && !isOwner) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await ensureProjectWorkspace(project);
    req.project = project;
    next();
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
}

async function safePath(projectId, relativePath, options = {}) {
  const resolved = resolveWorkspacePath(projectId, relativePath, options);
  await assertFilesystemContainment(resolved.root, resolved.target, {
    targetMayNotExist: Boolean(options.targetMayNotExist),
  });
  return resolved;
}

async function pathExists(target) {
  try {
    await fs.access(target);
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

async function markProjectUpdated(project) {
  project.updatedAt = new Date();
  await project.save();
}

function isVisibleTextFile(name) {
  if (name.startsWith('.') && !ALLOWED_HIDDEN_FILES.has(name)) return false;
  const extension = path.extname(name).toLowerCase();
  return !extension || TEXT_EXTENSIONS.has(extension);
}

async function getFileTree(directory, root, counter = { value: 0 }) {
  const items = [];
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    counter.value += 1;
    if (counter.value > MAX_TREE_ENTRIES) {
      throw Object.assign(new Error('Project contains too many files to display'), { statusCode: 413 });
    }
    if (entry.isSymbolicLink()) continue;

    const fullPath = path.join(directory, entry.name);
    const relativePath = path.relative(root, fullPath).split(path.sep).join('/');
    if (entry.isDirectory()) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
      items.push({
        name: entry.name,
        path: relativePath,
        type: 'directory',
        children: await getFileTree(fullPath, root, counter),
        isExpanded: false,
      });
    } else if (entry.isFile() && isVisibleTextFile(entry.name)) {
      const stats = await fs.stat(fullPath);
      items.push({
        name: entry.name,
        path: relativePath,
        type: 'file',
        extension: path.extname(entry.name).toLowerCase(),
        size: stats.size,
      });
    }
  }

  return items.sort((left, right) => {
    if (left.type !== right.type) return left.type === 'directory' ? -1 : 1;
    return left.name.localeCompare(right.name);
  });
}

async function createBackup(projectId, source, category) {
  const backupDirectory = path.join(directories.backups, String(projectId), category);
  await fs.mkdir(backupDirectory, { recursive: true });
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const destination = path.join(backupDirectory, `${path.basename(source)}.${timestamp}`);
  const stats = await fs.stat(source);
  if (stats.isDirectory()) await fs.cp(source, destination, { recursive: true });
  else await fs.copyFile(source, destination);
}

const upload = multer({
  dest: directories.temp,
  limits: { fileSize: 25 * 1024 * 1024, files: 20 },
});

function receiveUploads(req, res, next) {
  upload.array('files', 20)(req, res, (error) => {
    if (!error) return next();
    Promise.all((req.files || []).map((file) => fs.rm(file.path, { force: true }).catch(() => {}))).catch(() => {});
    res.status(400);
    next(error);
  });
}

router.get('/:id/files', protect, loadProject, asyncRoute(async (req, res) => {
  const root = getProjectWorkspacePath(req.project._id);
  res.json({ files: await getFileTree(root, root) });
}));

router.get('/:id/files/:filePath(*)', protect, loadProject, asyncRoute(async (req, res) => {
  const { target } = await safePath(req.project._id, req.params.filePath);
  const stats = await fs.lstat(target);
  if (!stats.isFile()) return res.status(400).json({ message: 'Path is not a file' });
  const content = await fs.readFile(target);
  if (content.subarray(0, 8192).includes(0)) {
    return res.json({ content: content.toString('base64'), isBinary: true, path: req.params.filePath });
  }
  return res.json({ content: content.toString('utf8'), path: req.params.filePath });
}));

router.put('/:id/files/:filePath(*)', protect, loadProject, asyncRoute(async (req, res) => {
  if (typeof req.body.content !== 'string') return res.status(400).json({ message: 'Content must be a string' });
  const { target, relative } = await safePath(req.project._id, req.params.filePath);
  const stats = await fs.lstat(target);
  if (!stats.isFile()) return res.status(400).json({ message: 'Path is not a file' });
  await createBackup(req.project._id, target, 'saved');
  await fs.writeFile(target, req.body.content, 'utf8');
  await markProjectUpdated(req.project);
  return res.json({ message: 'File saved successfully', path: relative, savedAt: new Date() });
}));

router.post('/:id/files/:filePath(*)', protect, loadProject, asyncRoute(async (req, res) => {
  const content = req.body.content === undefined ? '' : req.body.content;
  if (typeof content !== 'string') return res.status(400).json({ message: 'Content must be a string' });
  const { target, relative } = await safePath(req.project._id, req.params.filePath, { targetMayNotExist: true });
  await fs.mkdir(path.dirname(target), { recursive: true });
  try {
    await fs.writeFile(target, content, { encoding: 'utf8', flag: 'wx' });
  } catch (error) {
    if (error.code === 'EEXIST') return res.status(409).json({ message: 'File already exists' });
    throw error;
  }
  await markProjectUpdated(req.project);
  return res.status(201).json({ message: 'File created successfully', path: relative, createdAt: new Date() });
}));

router.post('/:id/folders/:folderPath(*)', protect, loadProject, asyncRoute(async (req, res) => {
  const { target, relative } = await safePath(req.project._id, req.params.folderPath, { targetMayNotExist: true });
  if (await pathExists(target)) return res.status(409).json({ message: 'Folder already exists' });
  await fs.mkdir(target, { recursive: true });
  await markProjectUpdated(req.project);
  return res.status(201).json({ message: 'Folder created successfully', path: relative, createdAt: new Date() });
}));

router.delete('/:id/files/:filePath(*)', protect, loadProject, asyncRoute(async (req, res) => {
  const { target, relative } = await safePath(req.project._id, req.params.filePath);
  const stats = await fs.lstat(target);
  if (!stats.isFile()) return res.status(400).json({ message: 'Path is not a file' });
  await createBackup(req.project._id, target, 'deleted-files');
  await fs.unlink(target);
  await markProjectUpdated(req.project);
  return res.json({ message: 'File deleted successfully', path: relative, deletedAt: new Date() });
}));

router.delete('/:id/folders/:folderPath(*)', protect, loadProject, asyncRoute(async (req, res) => {
  const { target, relative } = await safePath(req.project._id, req.params.folderPath);
  const stats = await fs.lstat(target);
  if (!stats.isDirectory()) return res.status(400).json({ message: 'Path is not a folder' });
  await assertWorkspaceTreeSafe(target);
  await createBackup(req.project._id, target, 'deleted-folders');
  await fs.rm(target, { recursive: true });
  await markProjectUpdated(req.project);
  return res.json({ message: 'Folder deleted successfully', path: relative, deletedAt: new Date() });
}));

router.patch('/:id/rename', protect, loadProject, asyncRoute(async (req, res) => {
  const { oldPath, newName } = req.body;
  if (!oldPath || !newName) return res.status(400).json({ message: 'oldPath and newName are required' });
  if (newName !== path.basename(newName) || ['.', '..'].includes(newName) || newName.includes('\0')) {
    return res.status(400).json({ message: 'newName must be a single valid file or folder name' });
  }

  const source = await safePath(req.project._id, oldPath);
  const newRelative = path.posix.join(path.posix.dirname(source.relative), newName);
  const destination = await safePath(req.project._id, newRelative, { targetMayNotExist: true });
  if (await pathExists(destination.target)) return res.status(409).json({ message: 'A file or folder with this name already exists' });
  await fs.rename(source.target, destination.target);
  await markProjectUpdated(req.project);
  return res.json({ message: 'Renamed successfully', newPath: destination.relative });
}));

router.patch('/:id/move', protect, loadProject, asyncRoute(async (req, res) => {
  const { sourcePath, destinationPath } = req.body;
  if (!sourcePath || !destinationPath) return res.status(400).json({ message: 'sourcePath and destinationPath are required' });
  const source = await safePath(req.project._id, sourcePath);
  const destination = await safePath(req.project._id, destinationPath, { targetMayNotExist: true });
  if (await pathExists(destination.target)) return res.status(409).json({ message: 'Destination already exists' });
  await fs.mkdir(path.dirname(destination.target), { recursive: true });
  await fs.rename(source.target, destination.target);
  await markProjectUpdated(req.project);
  return res.json({ message: 'Moved successfully', newPath: destination.relative });
}));

router.post('/:id/copy', protect, loadProject, asyncRoute(async (req, res) => {
  const { sourcePath, destinationPath } = req.body;
  if (!sourcePath || !destinationPath) return res.status(400).json({ message: 'sourcePath and destinationPath are required' });
  const source = await safePath(req.project._id, sourcePath);
  const destination = await safePath(req.project._id, destinationPath, { targetMayNotExist: true });
  if (await pathExists(destination.target)) return res.status(409).json({ message: 'Destination already exists' });
  await assertWorkspaceTreeSafe(source.target);
  await fs.mkdir(path.dirname(destination.target), { recursive: true });
  const stats = await fs.stat(source.target);
  if (stats.isDirectory()) await fs.cp(source.target, destination.target, { recursive: true });
  else await fs.copyFile(source.target, destination.target);
  await markProjectUpdated(req.project);
  return res.json({ message: 'Copied successfully', newPath: destination.relative });
}));

router.post('/:id/upload', protect, loadProject, receiveUploads, asyncRoute(async (req, res) => {
  const files = req.files || [];
  try {
    if (files.length === 0) return res.status(400).json({ message: 'No files uploaded' });
    const targetDirectory = await safePath(req.project._id, req.body.targetPath || '', {
      allowRoot: true,
      targetMayNotExist: true,
    });
    await fs.mkdir(targetDirectory.target, { recursive: true });

    const uploadedFiles = [];
    for (const file of files) {
      const normalizedName = String(file.originalname).replaceAll('\\', '/');
      const name = path.posix.basename(normalizedName);
      if (!name || ['.', '..'].includes(name) || name.includes('\0')) {
        throw Object.assign(new Error('Uploaded file has an invalid name'), { statusCode: 400 });
      }
      const relative = targetDirectory.relative ? path.posix.join(targetDirectory.relative, name) : name;
      const destination = await safePath(req.project._id, relative, { targetMayNotExist: true });
      if (await pathExists(destination.target)) {
        throw Object.assign(new Error(`File already exists: ${name}`), { statusCode: 409 });
      }
      await fs.rename(file.path, destination.target);
      uploadedFiles.push({ name, path: destination.relative });
    }
    await markProjectUpdated(req.project);
    return res.json({ message: `${uploadedFiles.length} file(s) uploaded successfully`, files: uploadedFiles });
  } finally {
    await Promise.all(files.map((file) => fs.rm(file.path, { force: true }).catch(() => {})));
  }
}));

router.get('/:id/download/:filePath(*)', protect, loadProject, asyncRoute(async (req, res, next) => {
  const { target } = await safePath(req.project._id, req.params.filePath);
  const stats = await fs.lstat(target);
  if (!stats.isFile()) return res.status(400).json({ message: 'Path is not a file' });
  return res.download(target, path.basename(target), (error) => {
    if (error && !res.headersSent) next(error);
  });
}));

router.get('/:id/download-zip', protect, loadProject, asyncRoute(async (req, res) => {
  const root = getProjectWorkspacePath(req.project._id);
  await assertWorkspaceTreeSafe(root);
  const filename = `${req.project.name.replace(/[^a-zA-Z0-9_.-]/g, '_')}.zip`;
  res.attachment(filename);
  const archive = archiver('zip', { zlib: { level: 9 } });
  archive.on('error', (error) => res.destroy(error));
  archive.pipe(res);
  archive.directory(root, false);
  await archive.finalize();
}));

router.get('/:id/diagnostic/ports', protect, asyncRoute(async (req, res) => {
  const session = await TerminalSession.findOne({ _id: req.params.id, owner: req.user._id });
  if (!session) return res.status(404).json({ success: false, message: 'Session not found' });
  return res.json({ success: true, data: { backend: 'vm', ports: await vmService.getVMPorts(session._id) } });
}));

module.exports = router;
