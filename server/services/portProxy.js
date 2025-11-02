/**
 * Port Proxy Service
 * Creates TCP proxies to forward localhost ports to VM ports
 * Enables preview functionality for apps running inside VMs
 */

const net = require('net');
const vmConfig = require('../config/vm-config');

// Dynamic import for ESM module get-port
let getPort;
(async () => {
  getPort = (await import('get-port')).default;
})();

// Store active proxies: sessionId → Map<vmPort, {server, hostPort}>
const activeProxies = new Map();

/**
 * Create a TCP proxy from localhost to VM
 * @param {string} sessionId - Terminal session ID
 * @param {string} vmIp - VM IP address (e.g., 192.168.122.45)
 * @param {number} vmPort - Port inside VM (e.g., 5173)
 * @returns {Promise<number>} Host port number
 */
async function createProxy(sessionId, vmIp, vmPort) {
  try {
    // Ensure getPort is loaded (dynamic ESM import)
    if (!getPort) {
      getPort = (await import('get-port')).default;
    }
    
    // Get available port in configured range (get-port v7 expects array)
    const portRange = [];
    for (let p = vmConfig.network.portRangeStart; p <= vmConfig.network.portRangeEnd; p++) {
      portRange.push(p);
    }
    
    const hostPort = await getPort({ port: portRange });
    
    console.log(`[PortProxy] Creating proxy: localhost:${hostPort} → ${vmIp}:${vmPort}`);
    
    // Create TCP server
    const server = net.createServer((clientSocket) => {
      console.log(`[PortProxy] Client connected to ${sessionId} port ${vmPort}`);
      
      // Connect to VM
      const vmSocket = net.connect({
        host: vmIp,
        port: vmPort
      });
      
      // Handle connection to VM
      vmSocket.on('connect', () => {
        console.log(`[PortProxy] Connected to VM ${vmIp}:${vmPort}`);
      });
      
      // Pipe bidirectionally (client ↔ VM)
      clientSocket.pipe(vmSocket);
      vmSocket.pipe(clientSocket);
      
      // Error handling
      clientSocket.on('error', (err) => {
        console.error(`[PortProxy] Client socket error for ${sessionId}:`, err.message);
        vmSocket.destroy();
      });
      
      vmSocket.on('error', (err) => {
        console.error(`[PortProxy] VM socket error for ${sessionId}:`, err.message);
        clientSocket.destroy();
      });
      
      // Cleanup on close
      clientSocket.on('close', () => {
        vmSocket.destroy();
      });
      
      vmSocket.on('close', () => {
        clientSocket.destroy();
      });
    });
    
    // Handle server errors
    server.on('error', (err) => {
      console.error(`[PortProxy] Server error for ${sessionId}:`, err);
    });
    
    // Start listening on localhost only
    await new Promise((resolve, reject) => {
      server.listen(hostPort, 'localhost', (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
    
    // Store proxy info
    if (!activeProxies.has(sessionId)) {
      activeProxies.set(sessionId, new Map());
    }
    activeProxies.get(sessionId).set(vmPort, { server, hostPort });
    
    console.log(`[PortProxy] Proxy created successfully for ${sessionId}: ${hostPort} → ${vmPort}`);
    
    return hostPort;
    
  } catch (error) {
    console.error(`[PortProxy] Failed to create proxy for ${sessionId}:`, error);
    throw new Error(`Failed to create port proxy: ${error.message}`);
  }
}

/**
 * Setup proxies for multiple VM ports
 * @param {string} sessionId - Terminal session ID
 * @param {string} vmIp - VM IP address
 * @param {number[]} vmPorts - Array of VM ports to proxy
 * @returns {Promise<Object>} Object mapping vmPort → hostPort
 */
async function setupProxies(sessionId, vmIp, vmPorts = vmConfig.previewPorts) {
  console.log(`[PortProxy] Setting up proxies for ${sessionId} (${vmPorts.length} ports)`);
  
  const proxies = {};
  const errors = [];
  
  for (const vmPort of vmPorts) {
    try {
      const hostPort = await createProxy(sessionId, vmIp, vmPort);
      proxies[vmPort] = hostPort;
    } catch (error) {
      console.error(`[PortProxy] Failed to create proxy for port ${vmPort}:`, error.message);
      errors.push({ port: vmPort, error: error.message });
    }
  }
  
  if (errors.length > 0) {
    console.warn(`[PortProxy] Some proxies failed for ${sessionId}:`, errors);
  }
  
  console.log(`[PortProxy] Setup complete for ${sessionId}:`, proxies);
  return proxies;
}

/**
 * Cleanup all proxies for a session
 * @param {string} sessionId - Terminal session ID
 * @returns {Promise<void>}
 */
async function cleanupProxies(sessionId) {
  console.log(`[PortProxy] Cleaning up proxies for ${sessionId}`);
  
  const proxies = activeProxies.get(sessionId);
  if (!proxies) {
    console.log(`[PortProxy] No proxies found for ${sessionId}`);
    return;
  }
  
  let cleanedCount = 0;
  for (const [vmPort, { server, hostPort }] of proxies) {
    try {
      // Close server
      await new Promise((resolve) => {
        server.close(() => {
          console.log(`[PortProxy] Closed proxy ${hostPort} → ${vmPort}`);
          resolve();
        });
      });
      cleanedCount++;
    } catch (error) {
      console.error(`[PortProxy] Error closing proxy ${vmPort}:`, error.message);
    }
  }
  
  // Remove from map
  activeProxies.delete(sessionId);
  console.log(`[PortProxy] Cleaned up ${cleanedCount} proxies for ${sessionId}`);
}

/**
 * Get active proxies for a session
 * @param {string} sessionId - Terminal session ID
 * @returns {Object} Object mapping vmPort → hostPort
 */
function getProxies(sessionId) {
  const proxies = activeProxies.get(sessionId);
  if (!proxies) {
    return {};
  }
  
  const result = {};
  for (const [vmPort, { hostPort }] of proxies) {
    result[vmPort] = hostPort;
  }
  return result;
}

/**
 * Get all active sessions with proxies
 * @returns {string[]} Array of session IDs
 */
function getActiveSessions() {
  return Array.from(activeProxies.keys());
}

/**
 * Test if a proxy is working
 * @param {string} sessionId - Terminal session ID
 * @param {number} vmPort - VM port to test
 * @returns {Promise<boolean>} True if proxy is working
 */
async function testProxy(sessionId, vmPort) {
  const proxies = activeProxies.get(sessionId);
  if (!proxies || !proxies.has(vmPort)) {
    return false;
  }
  
  const { hostPort } = proxies.get(vmPort);
  
  return new Promise((resolve) => {
    const socket = net.connect(hostPort, 'localhost');
    
    socket.on('connect', () => {
      socket.destroy();
      resolve(true);
    });
    
    socket.on('error', () => {
      resolve(false);
    });
    
    setTimeout(() => {
      socket.destroy();
      resolve(false);
    }, 1000);
  });
}

module.exports = {
  createProxy,
  setupProxies,
  cleanupProxies,
  getProxies,
  getActiveSessions,
  testProxy
};
