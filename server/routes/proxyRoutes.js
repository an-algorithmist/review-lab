const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/authMiddleware');
const axios = require('axios');

/**
 * @route   GET /api/proxy/:projectId/:port/*
 * @desc    Proxy requests to Docker container's localhost
 * @access  Private (project owner or admin)
 */
router.get('/:projectId/:port/*', protect, async (req, res) => {
  try {
    const { projectId, port } = req.params;
    const path = req.params[0] || '';
    
    // Get project and verify access
    const Project = require('../models/Project');
    const project = await Project.findById(projectId);
    
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }
    
    // Check if user is admin or project owner
    if (req.user.role !== 'admin' && project.student.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to access this project' });
    }
    
    // Get terminal session to find container info
    const TerminalSession = require('../models/TerminalSession');
    const session = await TerminalSession.findOne({
      project: projectId,
      status: 'active'
    }).sort({ createdAt: -1 });
    
    if (!session || !session.containerId) {
      return res.status(400).json({ 
        message: 'No active container found. Please start the terminal first.' 
      });
    }
    
    // Construct URL to container
    // Assuming Docker container exposes ports that are mapped
    // You may need to adjust this based on your Docker setup
    const containerUrl = `http://localhost:${port}/${path}`;
    
    // Forward request to container
    try {
      const response = await axios({
        method: req.method,
        url: containerUrl,
        headers: {
          ...req.headers,
          host: `localhost:${port}`,
        },
        params: req.query,
        data: req.body,
        responseType: 'stream',
        validateStatus: () => true, // Accept any status code
      });
      
      // Forward response headers
      Object.keys(response.headers).forEach(key => {
        res.setHeader(key, response.headers[key]);
      });
      
      // Forward status code
      res.status(response.status);
      
      // Pipe response data
      response.data.pipe(res);
    } catch (proxyError) {
      console.error('Proxy error:', proxyError);
      return res.status(502).json({ 
        message: 'Unable to connect to application server',
        error: proxyError.message 
      });
    }
  } catch (error) {
    console.error('Proxy route error:', error);
    res.status(500).json({ 
      message: 'Server error',
      error: error.message 
    });
  }
});

/**
 * @route   GET /api/proxy/:projectId/ports
 * @desc    Get active ports from Docker container
 * @access  Private (project owner or admin)
 */
router.get('/:projectId/ports', protect, async (req, res) => {
  try {
    const { projectId } = req.params;
    
    // Get project and verify access
    const Project = require('../models/Project');
    const project = await Project.findById(projectId);
    
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }
    
    // Check if user is admin or project owner
    if (req.user.role !== 'admin' && project.student.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to access this project' });
    }
    
    // Get active terminal session
    const TerminalSession = require('../models/TerminalSession');
    const session = await TerminalSession.findOne({
      project: projectId,
      status: 'active'
    }).sort({ createdAt: -1 });
    
    if (!session || !session.containerId) {
      return res.status(400).json({ 
        message: 'No active container found',
        ports: []
      });
    }
    
    // Get Docker container info
    const Docker = require('dockerode');
    const docker = new Docker();
    
    try {
      const container = docker.getContainer(session.containerId);
      const containerInfo = await container.inspect();
      
      // Extract port mappings
      const ports = [];
      const portBindings = containerInfo.NetworkSettings.Ports || {};
      
      Object.keys(portBindings).forEach(containerPort => {
        const bindings = portBindings[containerPort];
        if (bindings && bindings.length > 0) {
          bindings.forEach(binding => {
            ports.push({
              containerPort: containerPort.split('/')[0],
              hostPort: binding.HostPort,
              protocol: containerPort.split('/')[1] || 'tcp'
            });
          });
        }
      });
      
      res.json({ ports });
    } catch (dockerError) {
      console.error('Docker error:', dockerError);
      res.status(500).json({ 
        message: 'Error getting container information',
        error: dockerError.message,
        ports: []
      });
    }
  } catch (error) {
    console.error('Error getting ports:', error);
    res.status(500).json({ 
      message: 'Server error',
      error: error.message 
    });
  }
});

module.exports = router;
