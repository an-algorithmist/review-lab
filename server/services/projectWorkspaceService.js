const fs = require('node:fs').promises;
const path = require('node:path');
const extract = require('extract-zip');
const { directories } = require('./storageService');

const MAX_ARCHIVE_ENTRIES = 10000;
const MAX_ARCHIVE_EXPANDED_BYTES = 1024 * 1024 * 1024;

function getProjectWorkspacePath(projectId) {
  return path.join(directories.extracted, String(projectId));
}

function getStoredZipPath(filePath) {
  return path.join(directories.projects, path.basename(filePath));
}

function isContained(root, target) {
  const relative = path.relative(root, target);
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
}

function resolveWorkspacePath(projectId, relativePath, { allowRoot = false } = {}) {
  const root = path.resolve(getProjectWorkspacePath(projectId));
  const input = String(relativePath || '').replaceAll('\\', '/');
  if (input.includes('\0') || path.posix.isAbsolute(input) || /^[a-zA-Z]:\//.test(input)) {
    throw Object.assign(new Error('Invalid project path'), { statusCode: 400 });
  }

  const normalized = path.posix.normalize(input);
  if (normalized === '.' && !allowRoot) {
    throw Object.assign(new Error('The project root cannot be modified'), { statusCode: 400 });
  }
  if (normalized === '..' || normalized.startsWith('../')) {
    throw Object.assign(new Error('Project path escapes the workspace'), { statusCode: 403 });
  }

  const target = path.resolve(root, normalized === '.' ? '' : normalized);
  if (!isContained(root, target)) {
    throw Object.assign(new Error('Project path escapes the workspace'), { statusCode: 403 });
  }
  return { root, target, relative: normalized === '.' ? '' : normalized };
}

async function assertFilesystemContainment(root, target, { targetMayNotExist = false } = {}) {
  const realRoot = await fs.realpath(root);
  let candidate = targetMayNotExist ? path.dirname(target) : target;

  while (true) {
    try {
      const realCandidate = await fs.realpath(candidate);
      if (!isContained(realRoot, realCandidate)) {
        throw Object.assign(new Error('Symbolic links outside the project workspace are not allowed'), { statusCode: 403 });
      }
      if (candidate === target) {
        const stats = await fs.lstat(target);
        if (stats.isSymbolicLink()) {
          throw Object.assign(new Error('Symbolic links are not supported in project workspaces'), { statusCode: 400 });
        }
      }
      return;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      const parent = path.dirname(candidate);
      if (parent === candidate || !isContained(root, parent)) throw error;
      candidate = parent;
    }
  }
}

async function assertWorkspaceTreeSafe(target) {
  const stats = await fs.lstat(target);
  if (stats.isSymbolicLink()) {
    throw Object.assign(new Error('Symbolic links are not supported in project workspaces'), { statusCode: 400 });
  }
  if (!stats.isDirectory()) return;
  for (const entry of await fs.readdir(target, { withFileTypes: true })) {
    await assertWorkspaceTreeSafe(path.join(target, entry.name));
  }
}

function validateArchiveEntry(entry, destination, totals) {
  totals.entries += 1;
  totals.bytes += Number(entry.uncompressedSize || 0);
  if (totals.entries > MAX_ARCHIVE_ENTRIES) throw new Error('Archive contains too many entries');
  if (totals.bytes > MAX_ARCHIVE_EXPANDED_BYTES) throw new Error('Archive expands beyond the 1 GB limit');

  const entryName = String(entry.fileName || '').replaceAll('\\', '/');
  if (!entryName || entryName.includes('\0') || path.posix.isAbsolute(entryName) || /^[a-zA-Z]:\//.test(entryName)) {
    throw new Error('Archive contains an invalid path');
  }

  const resolved = path.resolve(destination, entryName);
  if (!isContained(destination, resolved)) throw new Error('Archive entry escapes the project workspace');

  const unixType = (entry.externalFileAttributes >>> 16) & 0o170000;
  if (unixType === 0o120000) throw new Error('Archive symbolic links are not allowed');
}

async function extractProjectArchive(project) {
  const workspacePath = getProjectWorkspacePath(project._id);
  const zipPath = getStoredZipPath(project.zipFilePath);
  await fs.access(zipPath);
  await fs.rm(workspacePath, { recursive: true, force: true });
  await fs.mkdir(workspacePath, { recursive: true });
  const totals = { entries: 0, bytes: 0 };

  try {
    await extract(zipPath, {
      dir: workspacePath,
      onEntry: (entry) => validateArchiveEntry(entry, workspacePath, totals),
    });
    return workspacePath;
  } catch (error) {
    await fs.rm(workspacePath, { recursive: true, force: true });
    throw Object.assign(new Error(`Failed to extract project archive: ${error.message}`), {
      statusCode: 400,
      code: 'INVALID_ARCHIVE',
    });
  }
}

async function ensureProjectWorkspace(project) {
  const workspacePath = getProjectWorkspacePath(project._id);
  try {
    const stats = await fs.stat(workspacePath);
    if (stats.isDirectory()) return workspacePath;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  return extractProjectArchive(project);
}

module.exports = {
  assertFilesystemContainment,
  assertWorkspaceTreeSafe,
  ensureProjectWorkspace,
  extractProjectArchive,
  getProjectWorkspacePath,
  getStoredZipPath,
  resolveWorkspacePath,
  validateArchiveEntry,
};
