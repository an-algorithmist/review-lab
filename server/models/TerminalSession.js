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
  
  // Backend type - 'docker' or 'vm'
  backend: {
    type: String,
    enum: ['docker', 'vm'],
    required: true,
    default: 'docker'
  },
  
  // Docker-specific fields (only used when backend='docker')
  containerId: {
    type: String,
    required: false  // Not required for VM backend
  },
  
  // VM-specific fields (only used when backend='vm')
  vmDomain: {
    type: String,
    required: false,
    index: true
  },
  vmIp: {
    type: String,
    required: false
  },
  sshPort: {
    type: Number,
    default: 22
  },
  sshKeyPath: {
    type: String,
    required: false
  },
  
  // Folder shares (for virtiofs/SSHFS)
  shares: [{
    hostPath: { type: String, required: true },
    mountPoint: { type: String, required: true },
    attachedAt: { type: Date, default: Date.now }
  }],
  
  // Port mappings (vmPort → hostPort or containerPort → hostPort)
  proxies: {
    type: Map,
    of: Number,
    default: () => new Map()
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