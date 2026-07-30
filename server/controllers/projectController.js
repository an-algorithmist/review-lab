const Project = require('../models/Project');
const fs = require('fs').promises;
const path = require('path');
const { directories } = require('../services/storageService');
const TerminalSession = require('../models/TerminalSession');
const Chat = require('../models/Chat');
const vmService = require('../services/vmService');
const {
  extractProjectArchive,
  getProjectWorkspacePath,
  getStoredZipPath,
} = require('../services/projectWorkspaceService');


// @desc    Get all projects (for students: only their own projects)
// @route   GET /api/projects
// @access  Private
const getProjects = async (req, res, next) => {
  try {
    // Check if user is authenticated
    if (!req.user) {
      res.status(401);
      throw new Error('Not authorized - user not found');
    }
    
    let query = {};
    
    // If user is a student, only return their projects
    if (req.user.role === 'student') {
      query.student = req.user._id;
    }
    
    // Allow filtering by status
    if (req.query.status) {
      query.status = req.query.status;
    }
    
    // Pagination
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const startIndex = (page - 1) * limit;
    
    // Execute query
    const projects = await Project.find(query)
      .populate('student', 'username rollNo')
      .populate('reviewedBy', 'username email')
      .sort('-createdAt')
      .skip(startIndex)
      .limit(limit);
    
    // Get total count
    const total = await Project.countDocuments(query);
    
    res.status(200).json({
      success: true,
      count: projects.length,
      pagination: {
        total,
        page,
        pages: Math.ceil(total / limit)
      },
      data: projects
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single project
// @route   GET /api/projects/:id
// @access  Private
const getProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('student', 'username rollNo')
      .populate('reviewedBy', 'username email');
    
    if (!project) {
      res.status(404);
      throw new Error('Project not found');
    }
    
    // Check if user has permission to view this project
    if (req.user.role === 'student' && project.student._id.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Not authorized to access this project');
    }
    
    res.status(200).json({
      success: true,
      data: project
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new project
// @route   POST /api/projects
// @access  Private (Student only)
const createProject = async (req, res, next) => {
  let project;
  try {
    // Only students can create projects
    if (req.user.role !== 'student') {
      res.status(403);
      throw new Error('Only students can create projects');
    }

    if (!req.file) {
      res.status(400);
      throw new Error('Please upload a project zip file');
    }

    const { name, description, stack } = req.body;

    let parsedStack;
    try {
      parsedStack = typeof stack === 'string' ? JSON.parse(stack) : stack;
    } catch (error) {
      res.status(400);
      throw new Error('Invalid stack format');
    }

    project = await Project.create({
      name,
      description,
      student: req.user._id,
      stack: parsedStack,
      zipFilePath: req.file.path,
      status: 'submitted'
    });

    const extractedPath = await extractProjectArchive(project);
    project.extractedPath = extractedPath;
    await project.save();

    res.status(201).json({
      success: true,
      data: project
    });
  } catch (error) {
    if (project) {
      await fs.rm(getProjectWorkspacePath(project._id), { recursive: true, force: true }).catch(() => {});
      await project.deleteOne().catch((cleanupError) => {
        console.error('Failed to roll back project creation:', cleanupError.message);
      });
    }
    if (req.file) {
      await fs.rm(getStoredZipPath(req.file.path), { force: true }).catch((cleanupError) => {
        console.error('Failed to clean up project upload:', cleanupError.message);
      });
    }
    next(error);
  }
};

// @desc    Update project
// @route   PUT /api/projects/:id
// @access  Private (Student: limited fields, Admin: all fields)
const updateProject = async (req, res, next) => {
  try {
    let project = await Project.findById(req.params.id);
    
    if (!project) {
      res.status(404);
      throw new Error('Project not found');
    }
    
    // Check permissions
    if (req.user.role === 'student') {
      // Students can only update their own projects
      if (project.student.toString() !== req.user._id.toString()) {
        res.status(403);
        throw new Error('Not authorized to update this project');
      }
      
      // Students can only update certain fields
      const { name, description, stack } = req.body;
      const updateData = { name, description };
      
      if (stack) {
        updateData.stack = typeof stack === 'string' ? JSON.parse(stack) : stack;
      }
      
      project = await Project.findByIdAndUpdate(
        req.params.id,
        updateData,
        { new: true, runValidators: true }
      );
    } else if (req.user.role === 'admin') {
      // Admins can update status and review comments
      const { status, reviewComments } = req.body;
      
      project = await Project.findByIdAndUpdate(
        req.params.id,
        {
          status,
          reviewComments,
          reviewedBy: req.user._id,
          reviewedAt: Date.now()
        },
        { new: true, runValidators: true }
      );
    }
    
    res.status(200).json({
      success: true,
      data: project
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete project
// @route   DELETE /api/projects/:id
// @access  Private (Student: own projects, Admin: any project)
const deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    
    if (!project) {
      res.status(404);
      throw new Error('Project not found');
    }
    
    // Check permissions
    if (req.user.role === 'student' && project.student.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Not authorized to delete this project');
    }
    
    const sessions = await TerminalSession.find({
      project: project._id,
      status: { $in: TerminalSession.NONTERMINAL_STATES },
    });
    for (const session of sessions) {
      const cleaned = await vmService.terminateSession(session._id);
      if (!cleaned || !TerminalSession.TERMINAL_STATES.includes(cleaned.status)) {
        res.status(503);
        throw new Error('Project VM cleanup could not be verified; project deletion was cancelled');
      }
    }

    await fs.rm(getStoredZipPath(project.zipFilePath), { force: true });
    await fs.rm(getProjectWorkspacePath(project._id), { recursive: true, force: true });
    await fs.rm(path.join(directories.backups, project._id.toString()), { recursive: true, force: true });

    const chats = await Chat.find({ project: project._id }).select('messages.attachments.filename');
    const attachmentFiles = chats.flatMap((chat) => chat.messages.flatMap((message) => (
      message.attachments.map((attachment) => path.join(directories.chat, path.basename(attachment.filename)))
    )));
    await Promise.all(attachmentFiles.map((file) => fs.rm(file, { force: true })));
    await Promise.all([
      Chat.deleteMany({ project: project._id }),
      TerminalSession.deleteMany({ project: project._id }),
    ]);

    await project.deleteOne();
    
    res.status(200).json({
      success: true,
      data: {}
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject
};
