const express = require('express');
const {
  getAdminProjects,
  reviewProject,
  startTerminalSession,
  terminateTerminalSession,
  getTerminalSessions
} = require('../controllers/adminController');
const { protect, admin } = require('../middlewares/authMiddleware');

const router = express.Router();

// Apply admin middleware to all routes
router.use(protect, admin);

// Project management routes
router.get('/projects', getAdminProjects);
router.put('/projects/:id/review', reviewProject);

// Terminal management routes
router.post('/terminal/:projectId/start', startTerminalSession);
router.post('/terminal/:sessionId/terminate', terminateTerminalSession);
router.get('/terminal/sessions', getTerminalSessions);

// Container/VM port mappings route
router.get('/terminal/:sessionId/ports', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const TerminalSession = require('../models/TerminalSession');
    const { getContainerPorts } = require('../services/dockerService');
    const vmService = require('../services/vmService');
    
    // Find session
    const session = await TerminalSession.findById(sessionId);
    if (!session) {
      return res.status(404).json({ message: 'Terminal session not found' });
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
    console.error('[Admin Routes] Error getting ports:', error);
    res.status(500).json({ message: 'Failed to get ports' });
  }
});

module.exports = router;