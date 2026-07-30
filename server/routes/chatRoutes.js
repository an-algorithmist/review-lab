const express = require('express');
const router = express.Router();
const {
  getChat,
  sendMessage,
  markAsRead,
  downloadAttachment,
  getUnreadCount
} = require('../controllers/chatController');
const { protect } = require('../middlewares/authMiddleware');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Project = require('../models/Project');
const { directories } = require('../services/storageService');

// Ensure chat uploads directory exists
const chatUploadDir = directories.chat;
if (!fs.existsSync(chatUploadDir)) {
  fs.mkdirSync(chatUploadDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, chatUploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'chat-' + uniqueSuffix + path.extname(file.originalname));
  }
});

// File filter for security
const fileFilter = (req, file, cb) => {
  // Allowed file types
  const allowedMimes = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/gif',
    'image/webp',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'text/plain',
    'application/zip',
    'application/x-zip-compressed'
  ];

  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only images, PDFs, Office documents, and ZIP files are allowed.'), false);
  }
};

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: fileFilter
});

const authorizeProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.projectId).select('student');
    if (!project) return res.status(404).json({ message: 'Project not found' });
    if (req.user.role !== 'admin' && String(project.student) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to access this chat' });
    }
    req.chatProject = project;
    next();
  } catch (error) {
    next(error);
  }
};

// Routes
router.get('/unread', protect, getUnreadCount);
router.get('/:projectId', protect, getChat);
router.post('/:projectId/message', protect, authorizeProject, upload.array('attachments', 5), sendMessage);
router.put('/:projectId/read', protect, markAsRead);
router.get('/attachment/:filename', protect, downloadAttachment);

module.exports = router;
