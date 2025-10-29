const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/authMiddleware');
const { createChatCompletion, cancelChatCompletion } = require('../controllers/aiChatController');

// Create chat completion with streaming
router.post('/completions', protect, createChatCompletion);

// Cancel active stream
router.post('/completions/:requestId/cancel', protect, cancelChatCompletion);

module.exports = router;
