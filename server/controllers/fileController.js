const Project = require('../models/Project');
const archiver = require('archiver');
const {
  assertWorkspaceTreeSafe,
  ensureProjectWorkspace,
} = require('../services/projectWorkspaceService');

const downloadZipFile = async (req, res, next) => {
  const projectId = req.params.projectId;

  try {
    const project = await Project.findById(projectId);

    if (!project) {
      res.status(404);
      throw new Error('Project not found');
    }

    if (req.user.role === 'student' && project.student.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Not authorized to access this file');
    }

    const workspacePath = await ensureProjectWorkspace(project);
    await assertWorkspaceTreeSafe(workspacePath);
    const filename = `${project.name.replace(/[^a-zA-Z0-9_.-]/g, '_')}.zip`;
    res.attachment(filename);
    const archive = archiver('zip', { zlib: { level: 9 } });
    archive.on('error', (error) => res.destroy(error));
    archive.pipe(res);
    archive.directory(workspacePath, false);
    await archive.finalize();
  } catch (error) {
    if (!res.headersSent) {
      next(error);
    }
  }
};

module.exports = {
  downloadZipFile
};
