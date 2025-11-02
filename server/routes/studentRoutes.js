const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/authMiddleware');
const TerminalSession = require('../models/TerminalSession');
const Project = require('../models/Project');
const dockerService = require('../services/dockerService');
const vmService = require('../services/vmService');
const vmConfig = require('../config/vm-config');
const path = require('path');

// Middleware to verify student owns the project
const verifyProjectOwnership = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.projectId);
    
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }
    
    // Check if user is the project owner
    if (project.student.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You can only access terminals for your own projects'
      });
    }
    
    // Store project in request for use in next middleware
    req.project = project;
    next();
  } catch (error) {
    console.error('Project ownership verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Start a terminal session for student's project
// @route   POST /api/student/terminal/:projectId/start
// @access  Private (Student - own projects only)
router.post('/terminal/:projectId/start', protect, verifyProjectOwnership, async (req, res) => {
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
    
    // Check if there's already an active session for this student/project
    const existingSession = await TerminalSession.findOne({
      project: projectId,
      student: req.user.id,
      status: 'active'
    });
    
    if (existingSession) {
      return res.status(200).json({
        success: true,
        message: 'Terminal session already exists',
        data: {
          sessionId: existingSession._id
        }
      });
    }
    
    // Start new session based on backend
    let session;
    if (backend === 'vm') {
      // Start VM and attach project folder
      const vmResult = await vmService.startVM(projectId, req.user.id, 'student');
      
      // Attach project files if they exist
      if (req.project.files && req.project.files.length > 0) {
        const projectPath = path.join(__dirname, '../../uploads/extracted/', projectId);
        try {
          await vmService.attachFolder(vmResult.sessionId, projectPath, '/workspace');
          console.log(`[Student Routes] Attached project folder to VM: ${projectPath}`);
        } catch (attachError) {
          console.error('[Student Routes] Failed to attach folder:', attachError);
          // Continue anyway - folder can be attached later if needed
        }
      }
      
      session = { sessionId: vmResult.sessionId };
    } else {
      // Start Docker container (existing logic)
      session = await dockerService.startContainer(projectId, req.user.id, 'student');
    }
    
    res.status(201).json({
      success: true,
      message: 'Terminal session started successfully',
      data: {
        sessionId: session.sessionId
      }
    });
  } catch (error) {
    console.error('Student terminal session start error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to start terminal session',
      stack: process.env.NODE_ENV === 'production' ? null : error.stack
    });
  }
});

// @desc    Terminate a terminal session for student
// @route   POST /api/student/terminal/:sessionId/terminate
// @access  Private (Student - own sessions only)
router.post('/terminal/:sessionId/terminate', protect, async (req, res) => {
  try {
    const sessionId = req.params.sessionId;
    
    // Check if session exists and belongs to this student
    const session = await TerminalSession.findOne({
      _id: sessionId,
      student: req.user.id
    });
    
    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Terminal session not found or access denied'
      });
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
    console.error('Student terminal termination error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to terminate terminal session'
    });
  }
});

// @desc    Get active terminal sessions for student
// @route   GET /api/student/terminal/sessions
// @access  Private (Student - own sessions only)
router.get('/terminal/sessions', protect, async (req, res) => {
  try {
    const sessions = await TerminalSession.find({
      student: req.user.id,
      status: 'active'
    }).populate({
      path: 'project',
      select: 'name description status'
    });
    
    res.status(200).json({
      success: true,
      count: sessions.length,
      data: sessions
    });
  } catch (error) {
    console.error('Get student sessions error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to get terminal sessions'
    });
  }
});

// @desc    Get container/VM port mappings for student
// @route   GET /api/student/terminal/:sessionId/ports
// @access  Private (Student - own sessions only)
router.get('/terminal/:sessionId/ports', protect, async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { getContainerPorts } = require('../services/dockerService');
    
    // Find session and verify ownership
    const session = await TerminalSession.findOne({
      _id: sessionId,
      student: req.user.id
    });
    
    if (!session) {
      return res.status(404).json({ 
        success: false,
        message: 'Terminal session not found or access denied' 
      });
    }
    
    // Get port mappings based on backend
    let ports;
    if (session.backend === 'vm') {
      ports = await vmService.getVMPorts(sessionId);
    } else {
      ports = await getContainerPorts(session.containerId);
    }
    
    res.json({
      success: true,
      data: { ports }
    });
  } catch (error) {
    console.error('[Student Routes] Error getting ports:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to get ports' 
    });
  }
});

module.exports = router;
