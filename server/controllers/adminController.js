const Project = require('../models/Project');
const TerminalSession = require('../models/TerminalSession');
const dockerService = require('../services/dockerService');
const vmService = require('../services/vmService');
const vmConfig = require('../config/vm-config');
const path = require('path');

// @desc    Get all projects with detailed stats
// @route   GET /api/admin/projects
// @access  Private (Admin only)
const getAdminProjects = async (req, res, next) => {
  try {
    // Pagination
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const startIndex = (page - 1) * limit;
    
    // Build query
    let query = {};
    
    // Filter by status if provided
    if (req.query.status) {
      query.status = req.query.status;
    }
    
    // Filter by student if provided
    if (req.query.student) {
      query.student = req.query.student;
    }
    
    // Search functionality
    if (req.query.search) {
      query = {
        ...query,
        $or: [
          { name: { $regex: req.query.search, $options: 'i' } },
          { description: { $regex: req.query.search, $options: 'i' } }
        ]
      };
    }
    
    // Execute query
    const projects = await Project.find(query)
      .populate('student', 'username rollNo')
      .populate('reviewedBy', 'username email')
      .sort(req.query.sort || '-createdAt')
      .skip(startIndex)
      .limit(limit);
    
    // Get total count
    const total = await Project.countDocuments(query);
    
    // Get status counts for dashboard
    const statusCounts = await Project.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);
    
    const stats = {
      total,
      submitted: 0,
      reviewed: 0,
      pending: 0
    };
    
    statusCounts.forEach(item => {
      stats[item._id] = item.count;
    });
    
    res.status(200).json({
      success: true,
      stats,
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

// @desc    Review a project
// @route   PUT /api/admin/projects/:id/review
// @access  Private (Admin only)
const reviewProject = async (req, res, next) => {
  try {
    const { status, reviewComments } = req.body;
    
    if (!status || !['submitted', 'reviewed', 'pending'].includes(status)) {
      res.status(400);
      throw new Error('Please provide a valid status');
    }
    
    let project = await Project.findById(req.params.id);
    
    if (!project) {
      res.status(404);
      throw new Error('Project not found');
    }
    
    // Update project with review data
    project = await Project.findByIdAndUpdate(
      req.params.id,
      {
        status,
        reviewComments,
        reviewedBy: req.user._id,
        reviewedAt: Date.now()
      },
      { new: true, runValidators: true }
    ).populate('student', 'username rollNo');
    
    res.status(200).json({
      success: true,
      data: project
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Start a terminal session for a project
// @route   POST /api/admin/terminal/:projectId/start
// @access  Private (Admin only)
const startTerminalSession = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const backend = vmConfig.backend;

    // Check backend availability
    if (backend === 'docker') {
      const isDockerRunning = await dockerService.checkDockerRunning();
      if (!isDockerRunning) {
        return res.status(500).json({
          success: false,
          message: 'Docker service unavailable. Please contact system administrator.'
        });
      }
    }

    // Check if project exists
    const project = await Project.findById(projectId);
    
    if (!project) {
      res.status(404);
      throw new Error('Project not found');
    }
    
    // Check if there's already an active session
    const existingSession = await TerminalSession.findOne({
      project: projectId,
      admin: req.user._id,
      status: 'active'
    });
    
    console.log(`[Admin Controller] Existing session check:`, existingSession ? existingSession._id.toString() : 'none');
    
    if (existingSession) {
      console.log(`[Admin Controller] Found existing session: ${existingSession._id}`);
      console.log(`[Admin Controller] Session backend: ${existingSession.backend}`);
      console.log(`[Admin Controller] Session VM IP: ${existingSession.vmIp}`);
      console.log(`[Admin Controller] Session VM Domain: ${existingSession.vmDomain}`);
      
      // For VM sessions, verify the VM is still running
      if (existingSession.backend === 'vm' && existingSession.vmDomain) {
        try {
          const { exec } = require('child_process');
          const util = require('util');
          const execPromise = util.promisify(exec);
          
          const { stdout } = await execPromise(`virsh domstate ${existingSession.vmDomain} 2>/dev/null || echo "not-found"`);
          const vmState = stdout.trim();
          console.log(`[Admin Controller] VM state check: ${vmState}`);
          
          if (vmState !== 'running') {
            console.log(`[Admin Controller] VM is not running (state: ${vmState}), cleaning up stale session`);
            
            // Mark session as terminated
            existingSession.status = 'terminated';
            existingSession.endedAt = new Date();
            await existingSession.save();
            
            // Clean up any leftover VM resources
            try {
              await vmService.terminateVM(existingSession._id.toString());
            } catch (cleanupErr) {
              console.error('[Admin Controller] Cleanup error (non-fatal):', cleanupErr.message);
            }
            
            // Don't return - fall through to create new session
            console.log(`[Admin Controller] Stale session cleaned up, creating new session`);
          } else {
            console.log(`[Admin Controller] VM is running, reusing session`);
            return res.status(200).json({
              success: true,
              message: 'Terminal session already exists',
              data: {
                sessionId: existingSession._id
              }
            });
          }
        } catch (vmCheckErr) {
          console.error('[Admin Controller] VM state check failed:', vmCheckErr.message);
          // If check fails, assume VM is dead and continue to create new session
          existingSession.status = 'terminated';
          existingSession.endedAt = new Date();
          await existingSession.save();
        }
      } else {
        // Docker session - return existing
        return res.status(200).json({
          success: true,
          message: 'Terminal session already exists',
          data: {
            sessionId: existingSession._id
          }
        });
      }
    }
    
    // Start new session based on backend
    let session;
    if (backend === 'vm') {
      // Start VM and attach project folder
      const vmResult = await vmService.startVM(projectId, req.user._id, 'admin');
      
      console.log(`[Admin Controller] VM started: ${vmResult.sessionId}`);
      console.log(`[Admin Controller] Project files:`, project.files);
      console.log(`[Admin Controller] Files length:`, project.files?.length);
      console.log(`[Admin Controller] __dirname: ${__dirname}`);
      
      // Attach project files if they exist
      // __dirname is /home/ani/Projects/APEX/server/controllers
      // Need to go up 2 levels: ../../uploads/extracted/
      const projectPath = path.join(__dirname, '../../uploads/extracted/', projectId);
      console.log(`[Admin Controller] Project path: ${projectPath}`);
      
      // Check if path exists
      const fs = require('fs').promises;
      try {
        await fs.access(projectPath);
        console.log(`[Admin Controller] Project path exists, attempting to attach folder`);
        
        try {
          await vmService.attachFolder(vmResult.sessionId, projectPath, '/workspace');
          console.log(`[Admin Controller] Attached project folder to VM: ${projectPath}`);
        } catch (attachError) {
          console.error('[Admin Controller] Failed to attach folder:', attachError);
          // Continue anyway - folder can be attached later if needed
        }
      } catch (pathError) {
        console.log(`[Admin Controller] Project path does not exist: ${projectPath}`);
      }
      
      session = { sessionId: vmResult.sessionId };
    } else {
      // Start Docker container (existing logic)
      session = await dockerService.startContainer(projectId, req.user._id);
    }
    
    res.status(201).json({
      success: true,
      message: 'Terminal session started successfully',
      data: {
        sessionId: session.sessionId
      }
    });
  } catch (error) {
    console.error('Terminal session start error:', error);
    res.status(500).json({
      message: error.message || 'Failed to start terminal session',
      stack: process.env.NODE_ENV === 'production' ? null : error.stack
    });
  }
};

// @desc    Terminate a terminal session
// @route   POST /api/admin/terminal/:sessionId/terminate
// @access  Private (Admin only)
const terminateTerminalSession = async (req, res, next) => {
  try {
    const sessionId = req.params.sessionId;
    
    // Check if session exists and belongs to this admin
    const session = await TerminalSession.findOne({
      _id: sessionId,
      admin: req.user._id
    });
    
    if (!session) {
      res.status(404);
      throw new Error('Terminal session not found');
    }
    
    // Terminate based on backend
    let result;
    if (session.backend === 'vm') {
      await vmService.terminateVM(sessionId);
      result = { message: 'VM terminal session terminated successfully' };
    } else {
      result = await dockerService.terminateContainer(sessionId);
    }
    
    res.status(200).json({
      success: true,
      message: result.message
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get active terminal sessions for admin
// @route   GET /api/admin/terminal/sessions
// @access  Private (Admin only)
const getTerminalSessions = async (req, res, next) => {
  try {
    const sessions = await TerminalSession.find({
      admin: req.user._id,
      status: 'active'
    }).populate({
      path: 'project',
      select: 'name student',
      populate: {
        path: 'student',
        select: 'username rollNo'
      }
    });
    
    res.status(200).json({
      success: true,
      count: sessions.length,
      data: sessions
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAdminProjects,
  reviewProject,
  startTerminalSession,
  terminateTerminalSession,
  getTerminalSessions
};