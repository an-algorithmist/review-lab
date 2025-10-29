const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema({
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  senderRole: {
    type: String,
    enum: ['student', 'admin'],
    required: true
  },
  content: {
    type: String,
    trim: true
  },
  attachments: [{
    filename: {
      type: String,
      required: true
    },
    originalName: {
      type: String,
      required: true
    },
    path: {
      type: String,
      required: true
    },
    mimetype: {
      type: String,
      required: true
    },
    size: {
      type: Number,
      required: true
    }
  }],
  isRead: {
    type: Boolean,
    default: false
  },
  readAt: {
    type: Date
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const ChatSchema = new mongoose.Schema({
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true,
    unique: true
  },
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  messages: [MessageSchema],
  lastMessageAt: {
    type: Date,
    default: Date.now
  },
  unreadCount: {
    student: {
      type: Number,
      default: 0
    },
    admin: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true
});

// Index for faster queries
// Note: 'project' field already has unique:true which creates an index, so we don't need to add it again
ChatSchema.index({ student: 1 });
ChatSchema.index({ 'messages.createdAt': -1 });

// Method to add a new message
ChatSchema.methods.addMessage = function(messageData) {
  this.messages.push(messageData);
  this.lastMessageAt = Date.now();
  
  // Increment unread count for the recipient
  if (messageData.senderRole === 'student') {
    this.unreadCount.admin += 1;
  } else {
    this.unreadCount.student += 1;
  }
  
  return this.save();
};

// Method to mark messages as read
ChatSchema.methods.markAsRead = function(userRole) {
  const now = new Date();
  
  this.messages.forEach(message => {
    // Mark messages from the other party as read
    if (message.senderRole !== userRole && !message.isRead) {
      message.isRead = true;
      message.readAt = now;
    }
  });
  
  // Reset unread count for this user
  if (userRole === 'student') {
    this.unreadCount.student = 0;
  } else {
    this.unreadCount.admin = 0;
  }
  
  return this.save();
};

module.exports = mongoose.model('Chat', ChatSchema);
