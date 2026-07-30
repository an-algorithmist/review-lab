const express = require('express');
const { protect } = require('../middlewares/authMiddleware');
const TerminalSession = require('../models/TerminalSession');
const vmService = require('../services/vmService');

const router = express.Router();
router.use(protect);

router.post('/terminal/:projectId/start', async (req, res, next) => {
  try {
    const result = await vmService.startSession({
      projectId: req.params.projectId,
      user: req.user,
      allowAnyProject: false,
    });
    res.status(result.reused ? 200 : 201).json({
      success: true,
      message: result.reused ? 'Terminal session reused' : 'Terminal session started',
      data: { sessionId: result.sessionId },
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
});

router.post('/terminal/:sessionId/terminate', async (req, res, next) => {
  try {
    const session = await TerminalSession.findOne({ _id: req.params.sessionId, owner: req.user._id });
    if (!session) return res.status(404).json({ success: false, message: 'Terminal session not found' });
    const result = await vmService.terminateSession(session._id);
    if (result.status === 'cleanup_failed') {
      return res.status(503).json({ success: false, message: 'VM cleanup is pending and will be retried' });
    }
    const pending = ['starting', 'stopping'].includes(result.status);
    return res.status(pending ? 202 : 200).json({
      success: true,
      message: pending ? 'VM terminal session termination requested' : 'VM terminal session terminated',
    });
  } catch (error) {
    return next(error);
  }
});

router.get('/terminal/sessions', async (req, res, next) => {
  try {
    const sessions = await TerminalSession.find({
      owner: req.user._id,
      status: { $in: ['starting', 'active', 'idle'] },
    })
      .select('project status lastActivityAt idleSince expiresAt createdAt updatedAt')
      .populate('project', 'name description status');
    return res.json({ success: true, count: sessions.length, data: sessions });
  } catch (error) {
    return next(error);
  }
});

router.get('/terminal/:sessionId/ports', async (req, res, next) => {
  try {
    const session = await TerminalSession.findOne({
      _id: req.params.sessionId,
      owner: req.user._id,
      status: { $in: ['active', 'idle'] },
    });
    if (!session) return res.status(404).json({ success: false, message: 'Terminal session not found' });
    return res.json({ success: true, data: { ports: await vmService.getVMPorts(session._id) } });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
