const mongoose = require('mongoose');
const sessionState = require('./terminalSessionState');

const ACTIVE_STATES = ['starting', 'active', 'idle'];
const NONTERMINAL_STATES = [...ACTIVE_STATES, 'stopping', 'cleanup_failed'];
const TERMINAL_STATES = ['terminated', 'failed'];

const TerminalInstanceSchema = new mongoose.Schema({
  instanceId: { type: String, required: true },
  socketId: { type: String, default: null },
  status: {
    type: String,
    enum: ['active', 'disconnected', 'closed'],
    default: 'active',
  },
  createdAt: { type: Date, default: Date.now },
  lastActivityAt: { type: Date, default: Date.now },
  closedAt: { type: Date, default: null },
}, { _id: false });

const ResourcePathsSchema = new mongoose.Schema({
  disk: String,
  domainXml: String,
  cloudInitIso: String,
  cloudInitDirectory: String,
  privateKey: String,
  publicKey: String,
  virtiofsXml: String,
}, { _id: false });

const TerminalSessionSchema = new mongoose.Schema({
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true,
    index: true,
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  ownerRole: {
    type: String,
    enum: ['admin', 'student'],
    required: true,
  },
  backend: {
    type: String,
    enum: ['vm'],
    default: 'vm',
    required: true,
  },
  status: {
    type: String,
    enum: [...NONTERMINAL_STATES, ...TERMINAL_STATES],
    default: 'starting',
    required: true,
    index: true,
  },
  activeKey: { type: String },
  lastActivityAt: { type: Date, default: Date.now, required: true },
  idleSince: { type: Date, default: null },
  expiresAt: { type: Date, default: null, index: true },
  failureReason: { type: String, default: null },
  lifecycleToken: { type: String, default: null },
  cancellationRequested: { type: Boolean, default: false },
  resourcePaths: { type: ResourcePathsSchema, default: () => ({}) },
  workspacePath: { type: String, default: null },
  vmDomain: { type: String, default: null, index: true },
  vmIp: { type: String, default: null },
  sshPort: { type: Number, default: 22 },
  instances: {
    type: [TerminalInstanceSchema],
    default: [],
    validate: {
      validator: (instances) => instances.length <= 5,
      message: 'A VM session supports at most five terminal instances',
    },
  },
}, { timestamps: true });

TerminalSessionSchema.index({ activeKey: 1 }, { unique: true, sparse: true });
TerminalSessionSchema.index({ owner: 1, project: 1, status: 1 });

Object.assign(TerminalSessionSchema.methods, sessionState);

TerminalSessionSchema.statics.ACTIVE_STATES = ACTIVE_STATES;
TerminalSessionSchema.statics.NONTERMINAL_STATES = NONTERMINAL_STATES;
TerminalSessionSchema.statics.TERMINAL_STATES = TERMINAL_STATES;

module.exports = mongoose.model('TerminalSession', TerminalSessionSchema);
