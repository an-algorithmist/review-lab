const Chat = require('../models/Chat');
const Project = require('../models/Project');
const asyncHandler = require('express-async-handler');
const path = require('path');
const fs = require('fs').promises;
const { directories } = require('../services/storageService');

// @desc    Get or create chat for a project
// @route   GET /api/chat/:projectId
// @access  Private (Student/Admin)
exports.getChat = asyncHandler(async (req, res) => {
  const { projectId } = req.params;

  // Verify project exists
  const project = await Project.findById(projectId).populate('student', 'username email rollNo');
  
  if (!project) {
    res.status(404);
    throw new Error('Project not found');
  }

  // Check authorization
  const isStudent = req.user.role === 'student' && project.student._id.toString() === req.user.id;
  const isAdmin = req.user.role === 'admin';

  if (!isStudent && !isAdmin) {
    res.status(403);
    throw new Error('Not authorized to access this chat');
  }

  // Find or create chat
  let chat = await Chat.findOne({ project: projectId })
    .populate('student', 'username email rollNo')
    .populate('messages.sender', 'username role');

  if (!chat) {
    chat = await Chat.create({
      project: projectId,
      student: project.student._id,
      messages: []
    });
    
    chat = await Chat.findById(chat._id)
      .populate('student', 'username email rollNo')
      .populate('messages.sender', 'username role');
  }

  res.status(200).json({
    success: true,
    data: chat
  });
});

// @desc    Send a message in chat
// @route   POST /api/chat/:projectId/message
// @access  Private (Student/Admin)
exports.sendMessage = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const { content } = req.body;
  const files = req.files || [];
  let messageSaved = false;

  try {

  // Validate
  if (!content && (!files || files.length === 0)) {
    res.status(400);
    throw new Error('Message must contain text or attachments');
  }

  // Verify project exists
  const project = await Project.findById(projectId);
  
  if (!project) {
    res.status(404);
    throw new Error('Project not found');
  }

  // Check authorization
  const isStudent = req.user.role === 'student' && project.student.toString() === req.user.id;
  const isAdmin = req.user.role === 'admin';

  if (!isStudent && !isAdmin) {
    res.status(403);
    throw new Error('Not authorized to send messages in this chat');
  }

  // Find or create chat
  let chat = await Chat.findOne({ project: projectId });

  if (!chat) {
    chat = await Chat.create({
      project: projectId,
      student: project.student,
      messages: []
    });
  }

  // Prepare message data
  const messageData = {
    sender: req.user.id,
    senderRole: req.user.role,
    content: content || '',
    attachments: []
  };

  // Handle file attachments
  if (files && files.length > 0) {
    for (const file of files) {
      messageData.attachments.push({
        filename: file.filename,
        originalName: file.originalname,
        path: file.path,
        mimetype: file.mimetype,
        size: file.size
      });
    }
  }

  // Add message to chat
  await chat.addMessage(messageData);

  // Populate the chat again to get sender details
  chat = await Chat.findById(chat._id)
    .populate('student', 'username email rollNo')
    .populate('messages.sender', 'username role');

  // Get the last message (the one we just added)
  const newMessage = chat.messages[chat.messages.length - 1];

  res.status(201).json({
    success: true,
    data: newMessage
  });
  messageSaved = true;
  } finally {
    if (!messageSaved) {
      await Promise.all(files.map((file) => fs.rm(file.path, { force: true }).catch(() => {})));
    }
  }
});

// @desc    Mark messages as read
// @route   PUT /api/chat/:projectId/read
// @access  Private (Student/Admin)
exports.markAsRead = asyncHandler(async (req, res) => {
  const { projectId } = req.params;

  const chat = await Chat.findOne({ project: projectId });

  if (!chat) {
    res.status(404);
    throw new Error('Chat not found');
  }

  // Check authorization
  const project = await Project.findById(projectId);
  const isStudent = req.user.role === 'student' && project.student.toString() === req.user.id;
  const isAdmin = req.user.role === 'admin';

  if (!isStudent && !isAdmin) {
    res.status(403);
    throw new Error('Not authorized');
  }

  await chat.markAsRead(req.user.role);

  res.status(200).json({
    success: true,
    message: 'Messages marked as read'
  });
});

// @desc    Download chat attachment
// @route   GET /api/chat/attachment/:filename
// @access  Private (Student/Admin)
exports.downloadAttachment = asyncHandler(async (req, res) => {
  const { filename } = req.params;
  if (filename !== path.basename(filename)) {
    res.status(400);
    throw new Error('Invalid attachment name');
  }

  const chat = await Chat.findOne({ 'messages.attachments.filename': filename }).select('project');
  if (!chat) {
    res.status(404);
    throw new Error('Attachment not found');
  }
  const project = await Project.findById(chat.project).select('student');
  const authorized = project && (req.user.role === 'admin' || String(project.student) === String(req.user._id));
  if (!authorized) {
    res.status(403);
    throw new Error('Not authorized to access this attachment');
  }

  const filePath = path.join(directories.chat, filename);

  try {
    await fs.access(filePath);
    res.download(filePath);
  } catch (error) {
    res.status(404);
    throw new Error('File not found');
  }
});

// @desc    Get unread count for user's chats
// @route   GET /api/chat/unread
// @access  Private (Student/Admin)
exports.getUnreadCount = asyncHandler(async (req, res) => {
  let query = {};

  if (req.user.role === 'student') {
    query.student = req.user.id;
  }

  const chats = await Chat.find(query);
  
  const totalUnread = chats.reduce((sum, chat) => {
    return sum + (req.user.role === 'student' ? chat.unreadCount.student : chat.unreadCount.admin);
  }, 0);

  res.status(200).json({
    success: true,
    data: {
      totalUnread,
      chats: chats.map(chat => ({
        projectId: chat.project,
        unread: req.user.role === 'student' ? chat.unreadCount.student : chat.unreadCount.admin
      }))
    }
  });
});
