const Docker = require("dockerode");
const fs = require("fs");
const path = require("path");
const extract = require("extract-zip");
const TerminalSession = require("../models/TerminalSession");
const Project = require("../models/Project");

// --- Corrected Docker Initialization ---
let dockerOptions = { version: "v1.48" }; // Base options

// Priority: 1. DOCKER_SOCKET (if exists), 2. DOCKER_HOST, 3. Default socket, 4. Windows pipe
if (process.env.DOCKER_SOCKET) {
  console.log("DOCKER_SOCKET env var found:", process.env.DOCKER_SOCKET);
  if (fs.existsSync(process.env.DOCKER_SOCKET)) {
    console.log("✓ Docker socket file exists, using DOCKER_SOCKET:", process.env.DOCKER_SOCKET);
    dockerOptions = { socketPath: process.env.DOCKER_SOCKET, version: "v1.48" };
  } else {
    console.warn("✗ DOCKER_SOCKET file not found at:", process.env.DOCKER_SOCKET);
    // Try default Linux socket
    if (fs.existsSync('/var/run/docker.sock')) {
      console.log("✓ Found default Linux Docker socket at /var/run/docker.sock");
      dockerOptions = { socketPath: '/var/run/docker.sock', version: "v1.48" };
    } else {
      console.warn("✗ Default socket also not found. Falling back to Windows pipe.");
      dockerOptions = { socketPath: '//./pipe/docker_engine', version: "v1.48" };
    }
  }
} else if (process.env.DOCKER_HOST) {
  // If DOCKER_HOST is set, parse it for TCP connection
  console.log("Attempting Docker connection via DOCKER_HOST:", process.env.DOCKER_HOST);
  try {
    const url = new URL(process.env.DOCKER_HOST);
    dockerOptions.host = url.hostname;
    dockerOptions.port = url.port;
    // Note: Add protocol handling if needed, e.g., for TLS
  } catch (e) {
    console.error("Invalid DOCKER_HOST URL format. Falling back.", e);
    // Fallback to default socket
    if (fs.existsSync('/var/run/docker.sock')) {
      console.log("Falling back to default Docker socket");
      dockerOptions = { socketPath: '/var/run/docker.sock', version: "v1.48" };
    } else {
      console.warn("Default socket not found. Using Windows pipe.");
      dockerOptions = { socketPath: '//./pipe/docker_engine', version: "v1.48" };
    }
  }
} else {
  // No env vars set, try default locations
  console.log("No DOCKER_SOCKET or DOCKER_HOST configured. Trying defaults...");
  if (fs.existsSync('/var/run/docker.sock')) {
    console.log("✓ Using default Linux Docker socket: /var/run/docker.sock");
    dockerOptions = { socketPath: '/var/run/docker.sock', version: "v1.48" };
  } else if (process.platform === 'win32') {
    console.log("Windows detected. Using default pipe.");
    dockerOptions = { socketPath: '//./pipe/docker_engine', version: "v1.48" };
  } else {
    console.warn("⚠ Could not find Docker socket. Docker features may not work.");
    dockerOptions = { socketPath: '/var/run/docker.sock', version: "v1.48" }; // Try anyway
  }
}

console.log("Final Docker Options:", dockerOptions);
const docker = new Docker(dockerOptions);
// --- End of Corrected Initialization ---


const checkDockerRunning = async () => {
  try {
    // Use the configured docker object now
    console.log("Pinging Docker daemon with options:", docker.modem.options);
    await docker.ping();
    console.log("Docker daemon connection successful");
    return true;
  } catch (error) {
    console.error("Docker daemon connection error:", error.message);
    // Log the options used for debugging
    console.error("Docker connection options used:", docker.modem.options);
    console.error("Full Docker connection error details:", error);

    // Keep the checks for Docker installation and running status
    try {
      const { execSync } = require("child_process");
      const dockerVersion = execSync("docker --version").toString();
      console.log("Docker installation check:", dockerVersion.trim());
    } catch (e) {
      console.error("Docker does not seem to be installed or in PATH");
    }
    try {
      const { execSync } = require("child_process");
      // Use a command less likely to hang if daemon is unresponsive
      const dockerInfo = execSync("docker info --format '{{.ServerVersion}}'").toString();
      console.log("Docker running status check: Responded with version", dockerInfo.trim());
    } catch (e) {
      console.error("Docker daemon check failed. Is Docker Desktop running?");
    }

    return false;
  }
};

// Extract a zip file - Windows compatible paths
const extractProjectZip = async (zipPath, projectId) => {
  const extractPath = path.join(
    __dirname,
    `..${path.sep}..${path.sep}uploads${path.sep}extracted${path.sep}${projectId}`
  );

  // Create directory if it doesn't exist
  if (!fs.existsSync(extractPath)) {
    fs.mkdirSync(extractPath, { recursive: true });
  }

  try {
    await extract(zipPath, { dir: extractPath });
    return extractPath;
  } catch (err) {
    console.error("Extraction error:", err);
    throw new Error("Failed to extract project zip file");
  }
};

// Ensure Docker image exists
const ensureDockerImage = async (imageName) => {
  try {
    // Validate image name
    if (!imageName) {
      throw new Error('DOCKER_BASE_IMAGE environment variable is not set. Please add it to your .env file.');
    }
    
    console.log(`Checking if Docker image ${imageName} exists locally...`);
    const images = await docker.listImages();
    const exists = images.some(
      (img) => img.RepoTags && img.RepoTags.includes(imageName)
    );

    if (!exists) {
      console.log(`Docker image ${imageName} not found locally, pulling...`);
      await new Promise((resolve, reject) => {
        docker.pull(imageName, (err, stream) => {
          if (err) return reject(err);
          docker.modem.followProgress(stream, (err) => {
            if (err) return reject(err);
            console.log(`Successfully pulled ${imageName}`);
            resolve();
          });
        });
      });
    } else {
      console.log(`Docker image ${imageName} found locally`);
    }
    return true;
  } catch (err) {
    console.error(`Failed to ensure Docker image ${imageName}:`, err);
    throw err; // Re-throw to stop container creation
  }
};

// Create and start a Docker container - Adapted for Windows path handling
const startContainer = async (projectId, userId, userRole = 'admin') => {
  try {
    console.log(`Starting container for project: ${projectId} by ${userRole}: ${userId}`);
    const isDockerRunning = await checkDockerRunning();
    if (!isDockerRunning) {
      throw new Error(
        "Docker daemon is not accessible. Please ensure Docker Desktop is running."
      );
    }
    try {
      console.log("Testing Docker API by listing containers...");
      const containers = await docker.listContainers();
      console.log("Successfully listed containers:", containers.length);
    } catch (listError) {
      console.error("Failed to list containers:", listError);
      throw new Error(`Docker API test failed: ${listError.message}`);
    }
    // Find project
    const project = await Project.findById(projectId);

    if (!project) {
      throw new Error("Project not found");
    }

    // Extract project if not already extracted
    let extractedPath = project.extractedPath;
    if (!extractedPath) {
      extractedPath = await extractProjectZip(project.zipFilePath, projectId);

      // Update project with extracted path
      await Project.findByIdAndUpdate(projectId, { extractedPath });
    }

    // Call this before creating the container
    await ensureDockerImage(process.env.DOCKER_BASE_IMAGE);

    // Windows path conversion for Docker bind mounting
    const windowsPath = extractedPath.replace(/\\/g, "/");

    // Create container - Adjusted for Windows
    const container = await docker.createContainer({
      Image: process.env.DOCKER_BASE_IMAGE,
      AttachStdin: true,
      AttachStdout: true,
      AttachStderr: true,
      Tty: true,
      OpenStdin: true,
      StdinOnce: false,
      HostConfig: {
        Binds: [`${windowsPath}:/app`],
        Memory: 512 * 1024 * 1024, // 512MB memory limit
        MemorySwap: 1024 * 1024 * 1024, // 1GB swap
        CpusetCpus: "0", // Use only first CPU core
        NetworkMode: "bridge",
        SecurityOpt: ["no-new-privileges:true"],
        // Map container ports to host ports for preview
        PortBindings: {
          "3000/tcp": [{ HostPort: "0" }],  // React, Next.js
          "3001/tcp": [{ HostPort: "0" }],  // Express
          "4200/tcp": [{ HostPort: "0" }],  // Angular
          "5000/tcp": [{ HostPort: "0" }],  // Flask, Express
          "5173/tcp": [{ HostPort: "0" }],  // Vite
          "5174/tcp": [{ HostPort: "0" }],  // Vite (alternative)
          "8000/tcp": [{ HostPort: "0" }],  // Django, FastAPI
          "8080/tcp": [{ HostPort: "0" }],  // Spring Boot, Tomcat
          "8081/tcp": [{ HostPort: "0" }],  // Alternative port
          "9000/tcp": [{ HostPort: "0" }],  // Other services
        }
      },
      ExposedPorts: {
        "3000/tcp": {},
        "3001/tcp": {},
        "4200/tcp": {},
        "5000/tcp": {},
        "5173/tcp": {},
        "5174/tcp": {},
        "8000/tcp": {},
        "8080/tcp": {},
        "8081/tcp": {},
        "9000/tcp": {},
      },
      WorkingDir: "/app",
      Cmd: ["/bin/sh"],
      Env: ["TERM=xterm"],
    });

    // Start container
    await container.start();

    // Create a terminal session record with appropriate user field
    const sessionData = {
      project: projectId,
      containerId: container.id,
      status: "active",
      userRole: userRole
    };
    
    // Set either admin or student field based on role
    if (userRole === 'admin') {
      sessionData.admin = userId;
    } else {
      sessionData.student = userId;
    }

    const session = await TerminalSession.create(sessionData);

    return {
      sessionId: session._id,
      containerId: container.id,
    };
  } catch (error) {
    console.error("Docker container creation error:", error);
    throw new Error("Failed to start terminal session");
  }
};

// Terminate a container
const terminateContainer = async (sessionId) => {
  try {
    // Find session
    const session = await TerminalSession.findById(sessionId);

    if (!session) {
      throw new Error("Terminal session not found");
    }

    if (session.status === "terminated") {
      console.log(`Session ${sessionId} already terminated, skipping.`);
      return { message: "Session already terminated" };
    }

    // Check if session has a valid containerId
    if (!session.containerId) {
      console.log(`Session ${sessionId} has no containerId, marking as terminated.`);
      session.status = "terminated";
      session.endTime = new Date();
      await session.save();
      return { message: "Session terminated (no container)" };
    }

    // Get container
    const container = docker.getContainer(session.containerId);

    try {
      // Check if container exists first
      const containerInfo = await container.inspect();
      
      // Only try to stop if container is running
      if (containerInfo.State.Running) {
        console.log(`Stopping container ${session.containerId}...`);
        await container.stop({ t: 10 }); // Give it 10 seconds to stop gracefully
      } else {
        console.log(`Container ${session.containerId} is not running, skipping stop.`);
      }
      
      // Try to remove the container
      console.log(`Removing container ${session.containerId}...`);
      await container.remove({ force: true });
      console.log(`Container ${session.containerId} removed successfully.`);
      
    } catch (containerError) {
      // If container doesn't exist (404) or removal already in progress (409), that's okay
      if (containerError.statusCode === 404) {
        console.log(`Container ${session.containerId} not found, likely already removed.`);
      } else if (containerError.statusCode === 409) {
        console.log(`Container ${session.containerId} removal already in progress, waiting...`);
        // Wait a bit and update session anyway
        await new Promise(resolve => setTimeout(resolve, 1000));
      } else {
        // Other errors should be logged but not stop us from updating the session
        console.error(`Error during container cleanup:`, containerError.message);
      }
    }

    // Update session status regardless of container state
    session.status = "terminated";
    session.endTime = new Date();
    await session.save();
    console.log(`Session ${sessionId} marked as terminated.`);

    return { message: "Terminal session terminated successfully" };
  } catch (error) {
    console.error("Docker container termination error:", error);
    throw new Error("Failed to terminate terminal session");
  }
};

// Get container for an active session - with container status check and recreation
const getContainer = async (sessionId) => {
  try {
    console.log(`[Docker] Getting container for session ${sessionId}`);
    const session = await TerminalSession.findById(sessionId);

    if (!session) {
      console.error(`[Docker] Terminal session ${sessionId} not found`);
      throw new Error("Terminal session not found");
    }

    if (session.status !== "active") {
      console.error(`[Docker] Terminal session ${sessionId} is not active`);
      throw new Error("Terminal session is not active");
    }

    // Get container instance
    const containerId = session.containerId;
    const container = docker.getContainer(containerId);
    
    // Check if container exists and is running
    try {
      console.log(`[Docker] Checking status of container ${containerId}`);
      const containerInfo = await container.inspect();
      
      if (!containerInfo.State.Running) {
        console.log(`[Docker] Container ${containerId} exists but is not running. Will recreate.`);
        return await recreateContainer(session);
      }
      
      console.log(`[Docker] Container ${containerId} is running properly`);
      return container;
    } catch (containerError) {
      // Container might not exist anymore
      if (containerError.statusCode === 404) {
        console.log(`[Docker] Container ${containerId} not found. Will recreate.`);
        return await recreateContainer(session);
      }
      throw containerError; // Other errors
    }
  } catch (error) {
    console.error(`[Docker] Get container error:`, error);
    throw new Error(`Failed to get container for session: ${error.message}`);
  }
};

// Helper function to recreate a container from a session
const recreateContainer = async (session) => {
  try {
    console.log(`[Docker] Recreating container for session ${session._id}`);
    
    // Find project to get the extracted path
    const project = await Project.findById(session.project);
    if (!project) {
      throw new Error("Project not found for session");
    }
    
    console.log(`[Docker] Found project ${project._id} for container recreation`);
    
    // Check if extracted path exists
    if (!project.extractedPath) {
      console.log(`[Docker] Project has no extracted path. Extracting zip file.`);
      project.extractedPath = await extractProjectZip(project.zipFilePath, project._id);
      await project.save();
    }
    
    // Windows path conversion for Docker bind mounting
    const windowsPath = project.extractedPath.replace(/\\/g, "/");
    
    // Create new container
    console.log(`[Docker] Creating new container for project ${project._id}`);
    const container = await docker.createContainer({
      Image: process.env.DOCKER_BASE_IMAGE,
      AttachStdin: true,
      AttachStdout: true,
      AttachStderr: true,
      Tty: true,
      OpenStdin: true,
      StdinOnce: false,
      HostConfig: {
        Binds: [`${windowsPath}:/app`],
        Memory: 512 * 1024 * 1024, // 512MB memory limit
        MemorySwap: 1024 * 1024 * 1024, // 1GB swap
        CpusetCpus: "0", // Use only first CPU core
        NetworkMode: "bridge",
        SecurityOpt: ["no-new-privileges:true"],
      },
      WorkingDir: "/app",
      Cmd: ["/bin/sh"],
      Env: ["TERM=xterm"],
    });
    
    // Start container
    console.log(`[Docker] Starting new container with ID ${container.id}`);
    await container.start();
    
    // Update session with new container ID
    const oldContainerId = session.containerId;
    session.containerId = container.id;
    await session.save();
    
    console.log(`[Docker] Updated session ${session._id} with new container ID ${container.id} (was: ${oldContainerId})`);
    
    return container;
  } catch (error) {
    console.error(`[Docker] Container recreation error:`, error);
    throw new Error(`Failed to recreate container: ${error.message}`);
  }
};

// Create a new terminal instance (exec) in an existing container
const createTerminalInstance = async (containerId) => {
  try {
    console.log(`[Docker] Creating new terminal instance in container ${containerId}`);
    const container = docker.getContainer(containerId);
    
    // Check if container is running
    const containerInfo = await container.inspect();
    if (!containerInfo.State.Running) {
      throw new Error('Container is not running');
    }
    
    // Create exec instance with bash shell
    const exec = await container.exec({
      Cmd: ['/bin/bash'],
      AttachStdin: true,
      AttachStdout: true,
      AttachStderr: true,
      Tty: true,
      Env: ['TERM=xterm-256color', 'COLORTERM=truecolor']
    });
    
    console.log(`[Docker] Terminal instance created with exec ID: ${exec.id}`);
    return exec;
  } catch (error) {
    console.error(`[Docker] Failed to create terminal instance:`, error);
    throw new Error(`Failed to create terminal instance: ${error.message}`);
  }
};

// Start an exec instance and return the stream
const startTerminalInstance = async (exec) => {
  try {
    console.log(`[Docker] Starting exec instance ${exec.id}`);
    const stream = await exec.start({
      hijack: true,
      stdin: true,
      Tty: true
    });
    
    // Resume the stream to start receiving data
    stream.resume();
    
    console.log(`[Docker] Exec instance ${exec.id} started successfully`);
    return stream;
  } catch (error) {
    console.error(`[Docker] Failed to start exec instance:`, error);
    throw new Error(`Failed to start exec instance: ${error.message}`);
  }
};

// Inspect exec instance to get process info
const inspectExecInstance = async (execId) => {
  try {
    const exec = docker.getExec(execId);
    const info = await exec.inspect();
    return {
      running: info.Running,
      exitCode: info.ExitCode,
      pid: info.Pid
    };
  } catch (error) {
    console.error(`[Docker] Failed to inspect exec instance:`, error);
    return null;
  }
};

// Get the Docker client instance
const getDockerClient = () => {
  return docker;
};

// Get container port mappings
const getContainerPorts = async (containerId) => {
  try {
    const container = docker.getContainer(containerId);
    const info = await container.inspect();
    
    // Extract port mappings
    const portMappings = {};
    if (info.NetworkSettings && info.NetworkSettings.Ports) {
      Object.keys(info.NetworkSettings.Ports).forEach(containerPort => {
        const hostBindings = info.NetworkSettings.Ports[containerPort];
        if (hostBindings && hostBindings.length > 0) {
          const internalPort = containerPort.split('/')[0];
          const hostPort = hostBindings[0].HostPort;
          portMappings[internalPort] = hostPort;
        }
      });
    }
    
    return portMappings;
  } catch (error) {
    console.error('[Docker] Failed to get container ports:', error);
    return {};
  }
};

module.exports = {
  startContainer,
  terminateContainer,
  getContainer,
  extractProjectZip,
  checkDockerRunning,
  createTerminalInstance,
  startTerminalInstance,
  inspectExecInstance,
  getDockerClient,
  getContainerPorts,
};
