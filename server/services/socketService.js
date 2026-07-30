const jwt = require("jsonwebtoken");
const { randomUUID } = require('node:crypto');
const vmService = require("./vmService");
const TerminalSession = require("../models/TerminalSession");
const User = require("../models/User");
const Project = require('../models/Project');
const env = require('../config/env');

// sessionId -> Map(instanceId -> { socket, stream, cleanupPromise })
const activeInstances = new Map();

// Max terminal instances per session
const MAX_INSTANCES_PER_SESSION = 5;

const cleanupInstanceResources = async (sessionId, instanceId) => {
  const sessionInstances = activeInstances.get(sessionId);
  const instance = sessionInstances && sessionInstances.get(instanceId);
  if (!instance) return;
  if (instance.cleanupPromise) return instance.cleanupPromise;

  instance.cleanupPromise = (async () => {
    sessionInstances.delete(instanceId);
    if (sessionInstances.size === 0) activeInstances.delete(sessionId);
    if (instance.stream) {
      instance.stream.removeAllListeners();
      instance.stream.end();
    }
    await vmService.closeTerminalInstance(sessionId, instanceId);
  })();
  return instance.cleanupPromise;
};


// Setup Socket.io server
const setupSocketServer = (io) => {
  // Extract authentication logic into a reusable function
  const authenticateSocket = async (socket, next) => {
    console.log(`[Auth] Socket ${socket.id} authentication attempt`);
    try {
      const token = socket.handshake.auth?.token;
      if (!token) {
        console.log(`[Auth] Socket ${socket.id} missing token`);
        return next(new Error("Authentication error: Token missing"));
      }

      const decoded = jwt.verify(token, env.jwtSecret);

      // Get user from token
      console.log(`[Auth] Finding user ID: ${decoded.id}`);
      const user = await User.findById(decoded.id);

      if (!user) {
        console.log(`[Auth] User not found for ID: ${decoded.id}`);
        return next(new Error("Authentication error: User not found"));
      }

      // Allow both admin and student users for terminal access
      if (user.role !== "admin" && user.role !== "student") {
        console.log(`[Auth] User ${user._id} has invalid role: ${user.role}`);
        return next(new Error("Authorization error: Invalid user role"));
      }

      // Add user to socket
      console.log(`[Auth] Socket ${socket.id} authenticated - User: ${user._id}, Role: ${user.role}`);
      socket.user = user;
      next();
    } catch (error) {
      console.error(
        `[Auth] Error authenticating socket ${socket.id}:`,
        error.message
      );
      return next(new Error("Authentication error: Invalid token"));
    }
  };

  // Apply auth middleware to main io instance (optional)
  io.use(authenticateSocket);

  // Chat namespace for real-time messaging
  const chat = io.of("/chat");

  // Apply auth middleware to chat namespace
  chat.use(authenticateSocket);

  chat.on("connection", (socket) => {
    console.log(`[Chat] Socket ${socket.id} connected - User: ${socket.user._id}, Role: ${socket.user.role}`);

    // Join project-specific room
    socket.data.authorizedProjects = new Set();

    const authorizeProject = async (projectId) => {
      const project = await Project.findById(projectId).select('student');
      if (!project) return false;
      return socket.user.role === 'admin' || String(project.student) === String(socket.user._id);
    };

    socket.on("join-chat", async (projectId, callback) => {
      try {
        if (!await authorizeProject(projectId)) {
          if (callback) callback({ success: false, message: 'Not authorized for this project' });
          return socket.emit('chat-error', { message: 'Not authorized for this project' });
        }
        const id = String(projectId);
        socket.data.authorizedProjects.add(id);
        await socket.join(`project-${id}`);
        socket.emit("joined-chat", { projectId: id });
        if (callback) callback({ success: true });
      } catch (error) {
        if (callback) callback({ success: false, message: 'Failed to join project chat' });
      }
    });

    // Leave project room
    socket.on("leave-chat", (projectId) => {
      console.log(`[Chat] Socket ${socket.id} leaving room: project-${projectId}`);
      socket.leave(`project-${projectId}`);
      socket.data.authorizedProjects.delete(String(projectId));
    });

    // Handle new message broadcast
    socket.on("send-message", (data) => {
      if (!data || !socket.data.authorizedProjects.has(String(data.projectId))) return;
      console.log(`[Chat] Socket ${socket.id} sending message to project-${data.projectId}`);
      // Broadcast to all users in the project room except sender
      socket.to(`project-${data.projectId}`).emit("new-message", data.message);
    });

    // Handle typing indicator
    socket.on("typing", (data) => {
      if (!data || !socket.data.authorizedProjects.has(String(data.projectId))) return;
      socket.to(`project-${data.projectId}`).emit("user-typing", {
        userId: socket.user._id,
        username: socket.user.username,
        isTyping: data.isTyping
      });
    });

    // Handle message read status
    socket.on("mark-read", (data) => {
      if (!data || !socket.data.authorizedProjects.has(String(data.projectId))) return;
      socket.to(`project-${data.projectId}`).emit("messages-read", {
        userId: socket.user._id,
        role: socket.user.role
      });
    });

    socket.on("disconnect", () => {
      console.log(`[Chat] Socket ${socket.id} disconnected`);
    });
  });

  const terminal = io.of('/terminal');
  terminal.use(authenticateSocket);

  terminal.on('connection', async (socket) => {
    const sessionId = String(socket.handshake.auth?.sessionId || '');
    const instanceId = String(socket.handshake.auth?.instanceId || randomUUID());
    if (!sessionId) {
      socket.emit('error', { message: 'Session ID is required' });
      return socket.disconnect();
    }
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(instanceId)) {
      socket.emit('error', { message: 'Invalid terminal instance ID' });
      return socket.disconnect();
    }

    try {
      const session = await TerminalSession.findById(sessionId);
      if (!session || !['active', 'idle'].includes(session.status)) {
        socket.emit('error', { message: 'Terminal session is not available' });
        return socket.disconnect();
      }
      if (String(session.owner) !== String(socket.user._id)) {
        socket.emit('error', { message: 'Not authorized for this session' });
        return socket.disconnect();
      }
      const project = await Project.findById(session.project).select('student');
      if (!project || (socket.user.role !== 'admin' && String(project.student) !== String(socket.user._id))) {
        socket.emit('error', { message: 'Project is no longer available to this user' });
        return socket.disconnect();
      }
      if (!session.vmIp || !await vmService.isDomainRunning(session.vmDomain)) {
        socket.emit('error', { message: 'VM is not running', code: 'VM_NOT_RUNNING' });
        return socket.disconnect();
      }
      if (session.getActiveInstancesCount() >= MAX_INSTANCES_PER_SESSION) {
        socket.emit('error', {
          message: `Maximum of ${MAX_INSTANCES_PER_SESSION} terminal instances reached`,
          code: 'MAX_INSTANCES_REACHED',
        });
        return socket.disconnect();
      }

      socket.on('disconnect', () => {
        cleanupInstanceResources(sessionId, instanceId).catch((error) => {
          console.error(`Terminal instance cleanup failed: ${error.message}`);
        });
      });
      socket.on('close-instance', async (callback) => {
        try {
          await cleanupInstanceResources(sessionId, instanceId);
          if (callback) callback({ success: true });
        } catch (error) {
          if (callback) callback({ success: false, message: 'Failed to close terminal instance' });
        }
      });
      await setupTerminalInstance(socket, session, instanceId);
    } catch (error) {
      console.error(`Terminal connection failed: ${error.message}`);
      socket.emit('error', { message: 'Failed to initiate terminal connection' });
      socket.disconnect();
      await cleanupInstanceResources(sessionId, instanceId).catch(() => {});
    }
  });
};

const setupTerminalInstance = async (socket, session, instanceId) => {
  const sessionId = String(session._id);
  let sessionInstances = activeInstances.get(sessionId);
  if (!sessionInstances) {
    sessionInstances = new Map();
    activeInstances.set(sessionId, sessionInstances);
  }
  if (sessionInstances.has(instanceId)) throw new Error('Terminal instance is already connected');

  const instance = { socket, stream: null, cleanupPromise: null, lastTouchAt: 0 };
  sessionInstances.set(instanceId, instance);
  try {
    const sshConnection = await vmService.getSSHConnection(sessionId);
    const stream = await new Promise((resolve, reject) => {
      sshConnection.shell({ term: 'xterm-256color', cols: 80, rows: 24 }, (error, channel) => {
        if (error) reject(error);
        else resolve(channel);
      });
    });
    instance.stream = stream;
    if (!socket.connected || activeInstances.get(sessionId)?.get(instanceId) !== instance) {
      stream.end();
      throw new Error('Socket disconnected during terminal setup');
    }
    await vmService.addTerminalInstance(sessionId, instanceId, socket.id);

    const touchActivity = () => {
      const now = Date.now();
      if (now - instance.lastTouchAt < 5000) return;
      instance.lastTouchAt = now;
      vmService.touchSession(sessionId, instanceId).catch(() => {});
    };

    stream.on('data', (chunk) => {
      const current = activeInstances.get(sessionId)?.get(instanceId);
      if (current === instance) socket.emit('output', chunk.toString());
    });
    stream.on('end', () => {
      cleanupInstanceResources(sessionId, instanceId).catch(() => {});
      socket.emit('terminated', { message: 'Terminal instance ended' });
    });
    stream.on('error', () => {
      cleanupInstanceResources(sessionId, instanceId).catch(() => {});
      socket.emit('error', { message: 'Terminal connection error' });
    });
    socket.on('terminal-input', (data) => {
      const current = activeInstances.get(sessionId)?.get(instanceId);
      if (current !== instance || !instance.stream) return;
      if (typeof data !== 'string' || Buffer.byteLength(data) > 64 * 1024) return;
      touchActivity();
      instance.stream.write(data);
    });
    socket.on('resize', ({ rows, cols } = {}) => {
      const current = activeInstances.get(sessionId)?.get(instanceId);
      if (current !== instance || !instance.stream) return;
      if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 1 || cols < 1 || rows > 200 || cols > 500) return;
      touchActivity();
      instance.stream.setWindow(rows, cols);
    });
    socket.emit('connected', { message: 'Terminal instance connected', instanceId, sessionId });
  } catch (error) {
    await cleanupInstanceResources(sessionId, instanceId).catch(() => {});
    throw error;
  }
};


module.exports = {
  setupSocketServer,
};
