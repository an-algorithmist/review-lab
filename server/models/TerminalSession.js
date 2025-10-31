const mongoose = require('mongoose');

const TerminalInstanceSchema = new mongoose.Schema({
  instanceId: {
    type: String,
    required: true,
    unique: true
  },
  socketId: {
    type: String,
    default: null
  },
  status: {
    type: String,
    enum: ['active', 'disconnected', 'closed'],
    default: 'active'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  lastActivity: {
    type: Date,
    default: Date.now
  },
  closedAt: {
    type: Date,
    default: null
  }
});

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
  instances: [TerminalInstanceSchema],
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

// Method to add a new terminal instance
TerminalSessionSchema.methods.addInstance = function(instanceId, socketId) {
  this.instances.push({
    instanceId,
    socketId,
    status: 'active',
    createdAt: new Date(),
    lastActivity: new Date()
  });
  return this.save();
};

// Method to update instance activity
TerminalSessionSchema.methods.updateInstanceActivity = function(instanceId) {
  const instance = this.instances.find(i => i.instanceId === instanceId);
  if (instance) {
    instance.lastActivity = new Date();
    return this.save();
  }
  return Promise.resolve(this);
};

// Method to close a terminal instance
TerminalSessionSchema.methods.closeInstance = function(instanceId) {
  const instance = this.instances.find(i => i.instanceId === instanceId);
  if (instance) {
    instance.status = 'closed';
    instance.closedAt = new Date();
    return this.save();
  }
  return Promise.resolve(this);
};

// Method to get active instances count
TerminalSessionSchema.methods.getActiveInstancesCount = function() {
  return this.instances.filter(i => i.status === 'active').length;
};

module.exports = mongoose.model('TerminalSession', TerminalSessionSchema);