const path = require('path');

const parseInteger = (name, fallback, minimum = 1) => {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;

  const value = Number.parseInt(raw, 10);
  if (!Number.isInteger(value) || value < minimum) {
    throw new Error(`${name} must be an integer greater than or equal to ${minimum}`);
  }
  return value;
};

const parseList = (value, fallback) => {
  if (!value) return fallback;
  return value.split(',').map((item) => item.trim()).filter(Boolean);
};

const parsePorts = (value, fallback) => parseList(value, fallback).map((port) => {
  const parsed = Number.parseInt(port, 10);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(`Invalid preview port: ${port}`);
  }
  return parsed;
});

const projectRoot = path.resolve(__dirname, '..', '..');
const nodeEnv = process.env.NODE_ENV || 'development';
const serverPort = parseInteger('PORT', 5000);

const env = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  port: serverPort,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/apex',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpire: process.env.JWT_EXPIRE || '30m',
  jwtRefreshExpire: process.env.JWT_REFRESH_EXPIRE || '7d',
  clientOrigins: parseList(process.env.CLIENT_URLS || process.env.CLIENT_URL, [
    'http://localhost:5173',
  ]),
  storageRoot: path.resolve(process.env.STORAGE_ROOT || path.join(projectRoot, 'uploads')),
  ollama: {
    baseUrl: (process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434').replace(/\/$/, ''),
    model: process.env.OLLAMA_MODEL || 'qwen2.5-coder:1.5b',
    maxConcurrent: parseInteger('OLLAMA_MAX_CONCURRENT', 1),
    contextTokens: parseInteger('OLLAMA_CONTEXT_TOKENS', 8192),
    maxPromptCharacters: parseInteger('OLLAMA_MAX_PROMPT_CHARACTERS', 60000),
    requestTimeoutSeconds: parseInteger('OLLAMA_REQUEST_TIMEOUT_SECONDS', 180),
  },
  vm: {
    memoryMb: parseInteger('VM_MEMORY_MB', 1536, 512),
    cpus: parseInteger('VM_CPUS', 2),
    diskSizeGb: parseInteger('VM_DISK_GB', 40),
    maxPerUser: parseInteger('MAX_VMS_PER_USER', 1),
    maxActive: parseInteger('MAX_ACTIVE_VMS', 2),
    idleTimeoutMinutes: parseInteger('VM_IDLE_TIMEOUT_MINUTES', 30),
    cleanupIntervalSeconds: parseInteger('VM_CLEANUP_INTERVAL_SECONDS', 60),
    minimumHostFreeGb: parseInteger('VM_MIN_HOST_FREE_GB', 5),
    baseImage: path.resolve(process.env.VM_BASE_IMAGE || '/var/lib/apex/vms/base/ubuntu-22.04-base.qcow2'),
    disksPath: path.resolve(process.env.VM_DISKS_PATH || '/var/lib/apex/vms/disks'),
    keysPath: path.resolve(process.env.VM_KEYS_PATH || '/var/lib/apex/vms/keys'),
    isosPath: path.resolve(process.env.VM_ISOS_PATH || '/var/lib/apex/vms/isos'),
    logsPath: path.resolve(process.env.VM_LOGS_PATH || '/var/lib/apex/vms/logs'),
    libvirtNetwork: process.env.LIBVIRT_NETWORK || 'default',
    libvirtUri: process.env.LIBVIRT_URI || 'qemu:///system',
    bootTimeoutSeconds: parseInteger('VM_BOOT_TIMEOUT_SECONDS', 120),
    sshTimeoutSeconds: parseInteger('SSH_CONNECT_TIMEOUT_SECONDS', 45),
    shutdownTimeoutSeconds: parseInteger('VM_SHUTDOWN_TIMEOUT_SECONDS', 10),
    ipWaitTimeoutSeconds: parseInteger('VM_IP_WAIT_TIMEOUT_SECONDS', 60),
    commandTimeoutSeconds: parseInteger('VM_COMMAND_TIMEOUT_SECONDS', 120),
    workspaceUid: parseInteger('VM_WORKSPACE_UID', typeof process.getuid === 'function' ? process.getuid() : 1000, 0),
    workspaceGid: parseInteger('VM_WORKSPACE_GID', typeof process.getgid === 'function' ? process.getgid() : 1000, 0),
    previewPorts: parsePorts(process.env.PREVIEW_PORTS, [5173, 5174, 3000, 3001, 4200, 5000, 8000, 8080, 8081, 9000]),
  },
  preview: {
    baseDomain: process.env.PREVIEW_BASE_DOMAIN || 'localhost',
    protocol: process.env.PREVIEW_PROTOCOL || 'http',
    publicPort: parseInteger('PREVIEW_PUBLIC_PORT', serverPort),
    accessTokenSeconds: parseInteger('PREVIEW_ACCESS_TOKEN_SECONDS', 60),
    cookieMinutes: parseInteger('PREVIEW_COOKIE_MINUTES', 30),
    secret: process.env.PREVIEW_SECRET || process.env.JWT_SECRET,
  },
};

if (!env.jwtSecret) {
  throw new Error('JWT_SECRET is required');
}

module.exports = env;
