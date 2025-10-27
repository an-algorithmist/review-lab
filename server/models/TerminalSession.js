const mongoose = require('mongoose');

const TerminalSessionSchema = new mongoose.Schema({
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  admin: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false  // Not required since it could be a student
  },
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false  // Not required since it could be an admin
  },
  userRole: {
    type: String,
    enum: ['admin', 'student'],
    required: true
  },
  containerId: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'terminated'],
    default: 'active'
  },
  startTime: {
    type: Date,
    default: Date.now
  },
  endTime: {
    type: Date,
    default: null
  },
  logs: {
    type: [String],
    default: []
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('TerminalSession', TerminalSessionSchema);