const jwt = require("jsonwebtoken");
const { v4: uuidv4 } = require('uuid'); // Import uuid for unique IDs
const dockerService = require("./dockerService");
const vmService = require("./vmService");
const TerminalSession = require("../models/TerminalSession");
const User = require("../models/User");

// Map to store active terminal instances - NOW KEYED BY instanceId instead of sessionId
// Structure: instanceId -> { socket, stream, container, sessionId, execId, instanceId }
const activeInstances = new Map();

// Max terminal instances per session
const MAX_INSTANCES_PER_SESSION = 5;

// --- Helper Function for Cleanup (Updated for instances) ---
const cleanupInstanceResources = async (instanceId, reason) => {
    const instanceData = activeInstances.get(instanceId);
    if (instanceData) {
        const { stream, sessionId, backend } = instanceData;
        console.log(`[Terminal Instance ${instanceId} / Session ${sessionId} / Backend: ${backend || 'unknown'}] Cleaning up resources. Reason: ${reason}`);
        if (stream) {
            try {
                stream.removeAllListeners(); // Explicitly remove listeners
                stream.end();
                console.log(`[Terminal Instance ${instanceId}] Stream ended and listeners removed.`);
            } catch (error) {
                console.error(`[Terminal Instance ${instanceId}] Error ending stream during cleanup:`, error);
            }
        }
        
        // Update database
        try {
          const session = await TerminalSession.findById(sessionId);
          if (session) {
            await session.closeInstance(instanceId);
            
            // If no more active instances, terminate session
            if (session.getActiveInstancesCount() === 0) {
              console.log(`[Terminal Instance ${instanceId}] No more active instances, terminating session`);
              if (backend === 'vm' || session.backend === 'vm') {
                console.log(`[Terminal Instance ${instanceId}] Terminating VM for session ${sessionId}`);
                try {
                  await vmService.terminateVM(sessionId);
                  console.log(`[Terminal Instance ${instanceId}] VM terminated successfully`);
                } catch (vmError) {
                  console.error(`[Terminal Instance ${instanceId}] Error terminating VM:`, vmError);
                }
              }
              // Docker cleanup happens in route handler or on session end
            }
          }
        } catch (error) {
          console.error(`[Terminal Instance ${instanceId}] Error updating database during cleanup:`, error);
        }
        
        activeInstances.delete(instanceId);
        console.log(`[Terminal Instance ${instanceId}] Removed from activeInstances.`);
    } else {
        console.log(`[Terminal Instance ${instanceId}] Cleanup requested, but instance not found. Reason: ${reason}`);
    }
};


// Setup Socket.io server
const setupSocketServer = (io) => {
  // Extract authentication logic into a reusable function
  const authenticateSocket = async (socket, next) => {
    console.log(`[Auth] Socket ${socket.id} authentication attempt`);
    try {
      if (!socket.handshake.query || !socket.handshake.query.token) {
        console.log(`[Auth] Socket ${socket.id} missing token`);
        return next(new Error("Authentication error: Token missing"));
      }

      const token = socket.handshake.query.token;
      console.log(`[Auth] Verifying token for socket ${socket.id}`);
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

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
    socket.on("join-chat", (projectId) => {
      console.log(`[Chat] Socket ${socket.id} joining room: project-${projectId}`);
      socket.join(`project-${projectId}`);
      socket.emit("joined-chat", { projectId });
    });

    // Leave project room
    socket.on("leave-chat", (projectId) => {
      console.log(`[Chat] Socket ${socket.id} leaving room: project-${projectId}`);
      socket.leave(`project-${projectId}`);
    });

    // Handle new message broadcast
    socket.on("send-message", (data) => {
      console.log(`[Chat] Socket ${socket.id} sending message to project-${data.projectId}`);
      // Broadcast to all users in the project room except sender
      socket.to(`project-${data.projectId}`).emit("new-message", data.message);
    });

    // Handle typing indicator
    socket.on("typing", (data) => {
      socket.to(`project-${data.projectId}`).emit("user-typing", {
        userId: socket.user._id,
        username: socket.user.username,
        isTyping: data.isTyping
      });
    });

    // Handle message read status
    socket.on("mark-read", (data) => {
      socket.to(`project-${data.projectId}`).emit("messages-read", {
        userId: socket.user._id,
        role: socket.user.role
      });
    });

    socket.on("disconnect", () => {
      console.log(`[Chat] Socket ${socket.id} disconnected`);
    });
  });

  // Terminal namespace
  const terminal = io.of("/terminal");

  // IMPORTANT: Apply auth middleware to terminal namespace
  terminal.use(authenticateSocket);

  terminal.on("connection", async (socket) => {
    const connectionTimestamp = new Date().toISOString();
    const sessionId = socket.handshake.query.sessionId;
    const instanceId = socket.handshake.query.instanceId || uuidv4();
    
    console.log(
      `[Terminal Connection @ ${connectionTimestamp}] Socket ${socket.id} connected for session ${sessionId}, instance ${instanceId} with user:`,
      socket.user._id
    );

    if (!sessionId) {
      console.log(
        `[Terminal Connection @ ${connectionTimestamp}] Socket ${socket.id} - No sessionId provided. Disconnecting.`
      );
      socket.emit("error", { message: "Session ID is required" });
      socket.disconnect();
      return;
    }

    try {
      // Verify session in DB
      console.log(
        `[Terminal Connection @ ${connectionTimestamp}] Socket ${socket.id} - Looking up session ${sessionId} in DB.`
      );
      const session = await TerminalSession.findById(sessionId);
      
      if (!session) {
        console.log(
          `[Terminal Connection @ ${connectionTimestamp}] Socket ${socket.id} - Session ${sessionId} not found in DB`
        );
        socket.emit("error", { message: "Terminal session not found" });
        socket.disconnect();
        return;
      }
      if (session.status !== "active") {
        console.log(
          `[Terminal Connection @ ${connectionTimestamp}] Socket ${socket.id} - Session ${sessionId} not active in DB: ${session.status}`
        );
        socket.emit("error", { message: "Terminal session is not active" });
        socket.disconnect();
        return;
      }
      
      // Check if user owns this session (admin or student)
      const isAdmin = session.admin && session.admin.toString() === socket.user._id.toString();
      const isStudent = session.student && session.student.toString() === socket.user._id.toString();
      
      if (!isAdmin && !isStudent) {
        console.log(
          `[Terminal Connection @ ${connectionTimestamp}] Socket ${socket.id} - Unauthorized user ${socket.user._id} (${socket.user.role}) for session ${sessionId}`
        );
        socket.emit("error", { message: "Not authorized for this session" });
        socket.disconnect();
        return;
      }
      
      // Check instance limit for this session
      const activeInstanceCount = session.getActiveInstancesCount();
      if (activeInstanceCount >= MAX_INSTANCES_PER_SESSION) {
        console.log(
          `[Terminal Connection @ ${connectionTimestamp}] Socket ${socket.id} - Max instances (${MAX_INSTANCES_PER_SESSION}) reached for session ${sessionId}`
        );
        socket.emit("error", { 
          message: `Maximum of ${MAX_INSTANCES_PER_SESSION} terminal instances reached`,
          code: 'MAX_INSTANCES_REACHED'
        });
        socket.disconnect();
        return;
      }
      
      console.log(
        `[Terminal Connection @ ${connectionTimestamp}] Socket ${socket.id} - User ${socket.user._id} (${socket.user.role}) authorized for session ${sessionId}, instance ${instanceId}`
      );

      // Verify backend-specific resources exist
      if (session.backend === 'vm') {
        // For VM backend, check vmDomain and vmIp
        if (!session.vmDomain || !session.vmIp) {
          console.error(
            `[Terminal Connection @ ${connectionTimestamp}] Socket ${socket.id} - VM session ${sessionId} missing vmDomain or vmIp`
          );
          socket.emit("error", { message: "VM session is incomplete. Please restart the terminal." });
          socket.disconnect();
          return;
        }
        
        // Verify VM is still running
        try {
          const { exec } = require('child_process');
          const util = require('util');
          const execPromise = util.promisify(exec);
          
          const { stdout } = await execPromise(`virsh domstate ${session.vmDomain} 2>/dev/null || echo "not-found"`);
          const vmState = stdout.trim();
          
          if (vmState !== 'running') {
            console.error(
              `[Terminal Connection @ ${connectionTimestamp}] Socket ${socket.id} - VM ${session.vmDomain} not running (state: ${vmState})`
            );
            socket.emit("error", { 
              message: "VM is not running. Please restart the terminal session.",
              code: 'VM_NOT_RUNNING'
            });
            socket.disconnect();
            return;
          }
          
          console.log(
            `[Terminal Connection @ ${connectionTimestamp}] Socket ${socket.id} - VM ${session.vmDomain} is running at ${session.vmIp}`
          );
        } catch (vmCheckError) {
          console.error(
            `[Terminal Connection @ ${connectionTimestamp}] Socket ${socket.id} - Error checking VM state:`, vmCheckError
          );
          socket.emit("error", { 
            message: "Failed to verify VM status. Please restart the terminal session.",
            code: 'VM_CHECK_FAILED'
          });
          socket.disconnect();
          return;
        }
      } else {
        // For Docker backend, check containerId
        if (!session.containerId) {
          console.error(
            `[Terminal Connection @ ${connectionTimestamp}] Socket ${socket.id} - Session ${sessionId} has no containerId`
          );
          socket.emit("error", { message: "Session has no valid container. Please restart the terminal." });
          socket.disconnect();
          return;
        }

        // Check if container actually exists
        try {
          const docker = dockerService.getDockerClient();
          const container = docker.getContainer(session.containerId);
          const containerInfo = await container.inspect();
          
          if (!containerInfo.State.Running) {
            console.log(
              `[Terminal Connection @ ${connectionTimestamp}] Socket ${socket.id} - Container ${session.containerId} not running. Attempting restart...`
            );
            await container.start();
            console.log(`[Terminal Connection @ ${connectionTimestamp}] Container ${session.containerId} restarted successfully`);
          }
        } catch (containerError) {
          if (containerError.statusCode === 404) {
            console.error(
              `[Terminal Connection @ ${connectionTimestamp}] Socket ${socket.id} - Container ${session.containerId} not found. Session is invalid.`
            );
            socket.emit("error", { 
              message: "Container no longer exists. Please restart the terminal session.",
              code: 'CONTAINER_NOT_FOUND'
            });
            socket.disconnect();
            return;
          }
          throw containerError;
        }
      }

      // Setup terminal instance
      await setupTerminalInstance(socket, session, instanceId);

      // Handle instance disconnection
      socket.on("disconnect", async (reason) => {
        const disconnectTimestamp = new Date().toISOString();
        console.log(
          `[Terminal Disconnect @ ${disconnectTimestamp}] Socket ${socket.id} disconnected. Instance: ${instanceId}. Reason: ${reason}`
        );
        
        const instanceData = activeInstances.get(instanceId);
        if (instanceData && instanceData.socket && instanceData.socket.id === socket.id) {
          cleanupInstanceResources(instanceId, `Socket ${socket.id} disconnected`);
          
          // Update instance status in database
          try {
            const session = await TerminalSession.findById(sessionId);
            if (session) {
              await session.closeInstance(instanceId);
              console.log(`[Terminal Disconnect @ ${disconnectTimestamp}] Instance ${instanceId} marked as closed in DB.`);
              
              // If no active instances remain, mark session as terminated
              if (session.getActiveInstancesCount() === 0) {
                session.status = 'terminated';
                session.endTime = new Date();
                await session.save();
                console.log(`[Terminal Disconnect @ ${disconnectTimestamp}] Session ${sessionId} marked as terminated (no active instances).`);
              }
            }
          } catch (dbError) {
            console.error(`[Terminal Disconnect @ ${disconnectTimestamp}] Error updating instance ${instanceId}:`, dbError);
          }
        } else {
          console.log(
            `[Terminal Disconnect @ ${disconnectTimestamp}] Socket ${socket.id} disconnected, instance ${instanceId} not found or managed by different socket. No cleanup needed.`
          );
        }
      });
      
      // Handle explicit close-instance request
      socket.on("close-instance", async (callback) => {
        const closeTimestamp = new Date().toISOString();
        console.log(
          `[Terminal Close @ ${closeTimestamp}] Socket ${socket.id} requesting to close instance ${instanceId}`
        );
        
        try {
          const instanceData = activeInstances.get(instanceId);
          if (instanceData && instanceData.socket && instanceData.socket.id === socket.id) {
            cleanupInstanceResources(instanceId, `User requested close`);
            
            // Update instance status in database
            const session = await TerminalSession.findById(sessionId);
            if (session) {
              await session.closeInstance(instanceId);
              console.log(`[Terminal Close @ ${closeTimestamp}] Instance ${instanceId} closed successfully.`);
              
              // If no active instances remain, mark session as terminated
              if (session.getActiveInstancesCount() === 0) {
                session.status = 'terminated';
                session.endTime = new Date();
                await session.save();
                console.log(`[Terminal Close @ ${closeTimestamp}] Session ${sessionId} terminated (no active instances).`);
              }
            }
            
            if (callback) callback({ success: true });
          } else {
            console.warn(`[Terminal Close @ ${closeTimestamp}] Instance ${instanceId} not found or unauthorized.`);
            if (callback) callback({ success: false, message: 'Instance not found or unauthorized' });
          }
        } catch (error) {
          console.error(`[Terminal Close @ ${closeTimestamp}] Error closing instance ${instanceId}:`, error);
          if (callback) callback({ success: false, message: error.message });
        }
      });
    } catch (error) {
      console.error(
        `[Terminal Connection @ ${connectionTimestamp}] Socket ${socket.id} - Error during connection/setup initiation for instance ${instanceId}:`,
        error
      );
      socket.emit("error", {
        message: "Failed to initiate terminal instance connection",
      });
      socket.disconnect();
      // Attempt cleanup just in case something was partially added
      cleanupInstanceResources(
        instanceId,
        `Error during connection for socket ${socket.id}`
      );
    }
  });
};

// Set up terminal instance with VM SSH channel
const setupVMTerminalInstance = async (socket, session, instanceId) => {
  const timestamp = new Date().toISOString();
  const sessionId = session._id.toString();
  
  console.log(`[VM Terminal ${sessionId} / ${instanceId} @ ${timestamp}] Setting up SSH channel...`);
  
  // Check if instance already exists
  const existingInstance = activeInstances.get(instanceId);
  if (existingInstance && (existingInstance.setupInProgress || existingInstance.stream)) {
    console.warn(`[VM Terminal ${sessionId} / ${instanceId}] Setup aborted: Already in progress.`);
    return;
  }
  
  // Place placeholder
  activeInstances.set(instanceId, {
    socket: socket,
    sessionId: sessionId,
    stream: null,
    backend: 'vm',
    sshConn: null,
    setupInProgress: true
  });
  
  try {
    // Get SSH connection
    console.log(`[VM Terminal ${sessionId} / ${instanceId}] Getting SSH connection...`);
    const sshConn = await vmService.getSSHConnection(sessionId);
    
    // Open shell channel
    console.log(`[VM Terminal ${sessionId} / ${instanceId}] Opening shell channel...`);
    const stream = await new Promise((resolve, reject) => {
      sshConn.shell({
        term: 'xterm-256color',
        cols: 80,
        rows: 24
      }, (err, channel) => {
        if (err) reject(err);
        else resolve(channel);
      });
    });
    
    console.log(`[VM Terminal ${sessionId} / ${instanceId}] SSH channel opened successfully.`);
    
    // Update activeInstances
    activeInstances.set(instanceId, {
      socket: socket,
      sessionId: sessionId,
      stream: stream,
      backend: 'vm',
      sshConn: sshConn,
      setupInProgress: false
    });
    
    // Add instance to database
    await session.addInstance(instanceId, socket.id);
    await session.save();
    
    // NOTE: No need for 'stty -echo' - client does not echo locally anymore
    // Server echoes back naturally from SSH stream
    console.log(`[VM Terminal ${sessionId} / ${instanceId}] Terminal ready for input (server-side echo only).`);
    
    // Stream event listeners
    stream.on('data', (chunk) => {
      const currentInstance = activeInstances.get(instanceId);
      if (!currentInstance || currentInstance.stream !== stream) {
        return;
      }
      socket.emit('output', chunk.toString());
    });
    
    stream.on('end', () => {
      console.log(`[VM Terminal ${sessionId} / ${instanceId}] SSH stream ended.`);
      cleanupInstanceResources(instanceId, 'Stream ended');
      socket.emit('terminated', { message: 'Terminal instance ended' });
    });
    
    stream.on('error', (error) => {
      console.error(`[VM Terminal ${sessionId} / ${instanceId}] Stream error:`, error);
      cleanupInstanceResources(instanceId, `Stream error: ${error.message}`);
      socket.emit('error', { message: 'Terminal connection error: ' + error.message });
    });
    
    // Socket event listeners - simplified input handling
    socket.on('terminal-input', (data) => {
      const currentInstance = activeInstances.get(instanceId);
      if (!currentInstance || !currentInstance.stream || currentInstance.socket.id !== socket.id) {
        return;
      }
      const { stream: instanceStream } = currentInstance;
      
      // Simply forward all input to SSH stream
      // The SSH shell handles echoing naturally
      instanceStream.write(data);
    });
    
    socket.on('resize', ({ rows, cols }) => {
      const currentInstance = activeInstances.get(instanceId);
      if (!currentInstance || !currentInstance.stream || currentInstance.socket.id !== socket.id) {
        return;
      }
      try {
        currentInstance.stream.setWindow(rows, cols);
      } catch (error) {
        console.error(`[VM Terminal ${sessionId} / ${instanceId}] Resize error:`, error);
        socket.emit('error', { message: 'Failed to resize terminal: ' + error.message });
      }
    });
    
    console.log(`[VM Terminal ${sessionId} / ${instanceId}] Setup completed successfully.`);
    socket.emit('connected', {
      message: 'Terminal instance connected successfully',
      instanceId: instanceId,
      sessionId: sessionId
    });
    
  } catch (error) {
    console.error(`[VM Terminal ${sessionId} / ${instanceId}] Setup error:`, error);
    cleanupInstanceResources(instanceId, `Setup error: ${error.message}`);
    socket.emit('error', {
      message: 'Failed to connect to terminal instance: ' + error.message
    });
  }
};

// Route to appropriate terminal setup based on backend
const setupTerminalInstance = async (socket, session, instanceId) => {
  if (session.backend === 'vm') {
    return setupVMTerminalInstance(socket, session, instanceId);
  } else {
    return setupDockerTerminalInstance(socket, session, instanceId);
  }
};

// Set up terminal instance with Docker exec
const setupDockerTerminalInstance = async (socket, session, instanceId) => {
  const timestamp = new Date().toISOString();
  const sessionId = session._id.toString();

  // Check if this instance is already being set up
  const existingInstance = activeInstances.get(instanceId);
  if (existingInstance) {
    if (existingInstance.setupInProgress || existingInstance.stream) {
      console.warn(
        `[Terminal ${sessionId} / ${instanceId} @ ${timestamp}] Setup aborted: Instance setup already completed or in progress.`
      );
      return;
    }
    console.warn(
      `[Terminal ${sessionId} / ${instanceId} @ ${timestamp}] Found stale instance entry. Overwriting.`
    );
  }

  // Place placeholder, mark as IN PROGRESS
  console.log(
    `[Terminal ${sessionId} / ${instanceId} @ ${timestamp}] Placing instance setup placeholder.`
  );
  activeInstances.set(instanceId, {
    socket: socket,
    sessionId: sessionId,
    containerId: session.containerId,
    execId: null,
    stream: null,
    backend: 'docker',
    setupInProgress: true,
  });

  try {
    // Final validation before creating exec instance
    if (!session.containerId) {
      throw new Error('Session has no valid containerId');
    }
    
    console.log(
      `[Terminal ${sessionId} / ${instanceId} @ ${timestamp}] Creating exec instance in container ${session.containerId}...`
    );
    const exec = await dockerService.createTerminalInstance(session.containerId);
    console.log(
      `[Terminal ${sessionId} / ${instanceId} @ ${timestamp}] Exec instance created: ${exec.id}`
    );

    // Double check guard after async operation
    const currentInstanceState = activeInstances.get(instanceId);
    if (!currentInstanceState || !currentInstanceState.setupInProgress) {
      console.warn(
        `[Terminal ${sessionId} / ${instanceId} @ ${timestamp}] Setup aborted after creating exec: State changed.`
      );
      return;
    }

    console.log(
      `[Terminal ${sessionId} / ${instanceId} @ ${timestamp}] Starting exec instance...`
    );
    const stream = await dockerService.startTerminalInstance(exec);
    stream.resume();
    console.log(
      `[Terminal ${sessionId} / ${instanceId} @ ${timestamp}] Exec stream started successfully.`
    );

    // Update activeInstances: Set stream, execId, mark setup COMPLETE
    activeInstances.set(instanceId, {
      ...currentInstanceState,
      execId: exec.id,
      stream: stream,
      setupInProgress: false,
    });
    console.log(
      `[Terminal ${sessionId} / ${instanceId} @ ${timestamp}] Updated activeInstances, setup complete.`
    );

    // Add instance to database
    await session.addInstance(instanceId, socket.id);
    await session.save();
    console.log(
      `[Terminal ${sessionId} / ${instanceId} @ ${timestamp}] Instance registered in database.`
    );

    // NOTE: No need for 'stty -echo' - client does not echo locally anymore
    // Server echoes back naturally from Docker exec stream
    console.log(
      `[Terminal ${sessionId} / ${instanceId} @ ${timestamp}] Terminal ready for input (server-side echo only).`
    );

    // Stream Event Listeners
    stream.on("data", (chunk) => {
      const listenerTimestamp = new Date().toISOString();
      const currentInstance = activeInstances.get(instanceId);
      if (!currentInstance || currentInstance.stream !== stream) {
        console.warn(
          `[Terminal ${sessionId} / ${instanceId} @ ${listenerTimestamp}] Received stream data but instance inactive or stream mismatch. Ignoring.`
        );
        return;
      }
      console.log(
        `[Terminal ${sessionId} / ${instanceId} @ ${listenerTimestamp}] Received data (${
          chunk.toString().length
        } bytes). Emitting to client ${socket.id}.`
      );
      socket.emit("output", chunk.toString());
    });

    stream.on("end", () => {
      const listenerTimestamp = new Date().toISOString();
      console.log(
        `[Terminal ${sessionId} / ${instanceId} @ ${listenerTimestamp}] Exec stream ended.`
      );
      cleanupInstanceResources(
        instanceId,
        `Stream ended`
      );
      socket.emit("terminated", { message: "Terminal instance ended" });
    });

    stream.on("error", (error) => {
      const listenerTimestamp = new Date().toISOString();
      console.error(
        `[Terminal ${sessionId} / ${instanceId} @ ${listenerTimestamp}] Stream error:`,
        error
      );
      cleanupInstanceResources(
        instanceId,
        `Stream error: ${error.message}`
      );
      socket.emit("error", {
        message: "Terminal connection error: " + error.message,
      });
    });

    // Socket Event Listeners (Input, Resize) - simplified input handling
    socket.on("terminal-input", (data) => {
      const inputTimestamp = new Date().toISOString();
      const currentInstance = activeInstances.get(instanceId);
      if (
        !currentInstance ||
        !currentInstance.stream ||
        currentInstance.socket.id !== socket.id
      ) {
        console.warn(
          `[Terminal ${sessionId} / ${instanceId} @ ${inputTimestamp}] Input received but instance/stream inactive or socket mismatch. Ignoring.`
        );
        return;
      }
      const { stream: instanceStream } = currentInstance;
      
      // Simply forward all input to Docker exec stream
      // The shell handles echoing naturally
      console.log(
        `[Terminal ${sessionId} / ${instanceId} @ ${inputTimestamp}] Forwarding ${data.length} bytes (first char code: ${data.charCodeAt(0)})`
      );
      instanceStream.write(data);
    });

    socket.on("resize", async (data) => {
      const resizeTimestamp = new Date().toISOString();
      const currentInstance = activeInstances.get(instanceId);
      if (
        !currentInstance ||
        !currentInstance.execId ||
        currentInstance.socket.id !== socket.id
      ) {
        console.warn(
          `[Terminal ${sessionId} / ${instanceId} @ ${resizeTimestamp}] Resize received but instance inactive or socket mismatch. Ignoring.`
        );
        return;
      }
      try {
        console.log(
          `[Terminal ${sessionId} / ${instanceId} @ ${resizeTimestamp}] Resizing exec instance to ${data.cols}x${data.rows}`
        );
        // Exec instances handle resize differently - send SIGWINCH signal
        const docker = dockerService.getDockerClient();
        const exec = docker.getExec(currentInstance.execId);
        await exec.resize({
          h: data.rows,
          w: data.cols,
        });
      } catch (error) {
        console.error(
          `[Terminal ${sessionId} / ${instanceId} @ ${resizeTimestamp}] Resize error:`,
          error
        );
        socket.emit("error", {
          message: "Failed to resize terminal: " + error.message,
        });
      }
    });

    // Final Setup Steps
    console.log(
      `[Terminal ${sessionId} / ${instanceId} @ ${timestamp}] Setup function completed successfully.`
    );
    socket.emit("connected", {
      message: "Terminal instance connected successfully",
      instanceId: instanceId,
      sessionId: sessionId,
    });
  } catch (error) {
    const errorTimestamp = new Date().toISOString();
    console.error(
      `[Terminal ${sessionId} / ${instanceId} @ ${errorTimestamp}] Setup error:`,
      error
    );
    cleanupInstanceResources(
      instanceId,
      `Setup error: ${error.message}`
    );
    socket.emit("error", {
      message: "Failed to connect to terminal instance: " + error.message,
    });
  }
};


module.exports = {
  setupSocketServer,
};
