/**
 * VM Service
 * Manages VM lifecycle for terminal sessions
 * Provides VM start, stop, folder attachment, and SSH connection management
 */

const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);
const fs = require('fs').promises;
const fsSync = require('fs');
const path = require('path');
const ssh2 = require('ssh2');
const { v4: uuidv4 } = require('uuid');
const vmConfig = require('../config/vm-config');
const portProxy = require('./portProxy');
const TerminalSession = require('../models/TerminalSession');

// Log VM service initialization
if (vmConfig.backend === 'vm') {
  console.log('[VM Service] Initializing...');
  console.log(`[VM Service] Base Image: ${vmConfig.paths.baseImage}`);
  console.log(`[VM Service] VM Resources: ${vmConfig.vm.memory}MB RAM, ${vmConfig.vm.cpus} CPUs`);
  console.log(`[VM Service] SSH User: ${vmConfig.ssh.username}`);
  console.log('[VM Service] Ready to create terminal VMs');
}

// SSH connection pool: sessionId → SSH Client
const sshConnections = new Map();

// Track active VMs for cleanup
const activeVMs = new Map();

/**
 * Generate unique VM domain name
 * @param {string} sessionId - Session ID
 * @returns {string} VM domain name
 */
function getVMDomainName(sessionId) {
  return `apex-vm-${sessionId}`;
}

/**
 * Generate SSH keypair for session
 * @param {string} sessionId - Session ID
 * @returns {Promise<Object>} { privateKeyPath, publicKeyPath, publicKey }
 */
async function generateSSHKeyPair(sessionId) {
  console.log(`[VM] Generating SSH keypair for ${sessionId}`);
  
  const keyPath = path.join(vmConfig.paths.keys, sessionId);
  
  try {
    // Ensure keys directory exists
    await fs.mkdir(vmConfig.paths.keys, { recursive: true });
    
    // Generate keypair
    await execPromise(
      `ssh-keygen -t ${vmConfig.ssh.keyType} -b ${vmConfig.ssh.keyBits} -f "${keyPath}" -N "" -C "apex-vm-${sessionId}"`
    );
    
    // Set proper permissions
    await fs.chmod(keyPath, 0o600);
    await fs.chmod(`${keyPath}.pub`, 0o644);
    
    // Read public key
    const publicKey = await fs.readFile(`${keyPath}.pub`, 'utf8');
    
    console.log(`[VM] SSH keypair generated for ${sessionId}`);
    
    return {
      privateKeyPath: keyPath,
      publicKeyPath: `${keyPath}.pub`,
      publicKey: publicKey.trim()
    };
  } catch (error) {
    console.error(`[VM] Failed to generate SSH keypair:`, error);
    throw new Error(`SSH keypair generation failed: ${error.message}`);
  }
}

/**
 * Create cloud-init ISO for VM
 * @param {string} sessionId - Session ID
 * @param {string} publicKey - SSH public key
 * @returns {Promise<string>} Path to ISO file
 */
async function createCloudInitISO(sessionId, publicKey) {
  console.log(`[VM] Creating cloud-init ISO for ${sessionId}`);
  
  const isoDir = path.join(vmConfig.paths.isos, sessionId);
  const isoPath = path.join(vmConfig.paths.isos, `${sessionId}.iso`);
  
  try {
    // Create temp directory
    await fs.mkdir(isoDir, { recursive: true });
    
    // Create meta-data
    const metaData = `instance-id: ${sessionId}\nlocal-hostname: apex-vm-${sessionId}\n`;
    await fs.writeFile(path.join(isoDir, 'meta-data'), metaData);
    
    // Create user-data (cloud-init config)
    const userData = `#cloud-config
users:
  - name: ${vmConfig.ssh.username}
    ssh_authorized_keys:
      - ${publicKey}
    sudo: ['ALL=(ALL) NOPASSWD:ALL']
    shell: /bin/bash
    lock_passwd: true
    groups: sudo

# CRITICAL: Resize disk partition and filesystem to use full 40GB
growpart:
  mode: auto
  devices: ['/']
  ignore_growroot_disabled: false

resize_rootfs: true

bootcmd:
  - [ cloud-init-per, instance, growpart, growpart, /dev/sda, 1 ]
  - [ cloud-init-per, instance, resizefs, resize2fs, /dev/sda1 ]

# Essential packages installed immediately
packages:
  - openssh-server
  - qemu-guest-agent
  - fuse3
  - curl
  - wget
  - git
  - vim
  - nano
  - build-essential
  - software-properties-common
  - ca-certificates
  - gnupg
  - lsb-release
  - python3
  - python3-pip
  - python3-venv
  - python3-dev
  - htop
  - tmux
  - screen
  - net-tools
  - iputils-ping
  - unzip
  - zip
  - tree
  - jq

# Commands run after package installation
runcmd:
  - systemctl enable ssh
  - systemctl start ssh
  - systemctl enable qemu-guest-agent
  - systemctl start qemu-guest-agent
  - mkdir -p /workspace
  - chown ${vmConfig.ssh.username}:${vmConfig.ssh.username} /workspace
  - echo 'cd /workspace' >> /home/${vmConfig.ssh.username}/.bashrc
  - echo 'export PS1="\\[\\e[32m\\]apex-terminal\\[\\e[m\\]:\\[\\e[34m\\]\\w\\[\\e[m\\]$ "' >> /home/${vmConfig.ssh.username}/.bashrc
  - chown ${vmConfig.ssh.username}:${vmConfig.ssh.username} /home/${vmConfig.ssh.username}/.bashrc
  # Install Node.js 20.x
  - curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  - apt-get install -y nodejs
  - npm install -g npm@latest yarn pm2
  # Install MySQL
  - apt-get install -y mysql-server
  - systemctl enable mysql
  - systemctl start mysql
  # Install PostgreSQL
  - apt-get install -y postgresql postgresql-contrib
  - systemctl enable postgresql
  - systemctl start postgresql
  # Install MongoDB 7.0
  - curl -fsSL https://www.mongodb.org/static/pgp/server-7.0.asc | gpg --dearmor -o /usr/share/keyrings/mongodb-server-7.0.gpg
  - echo "deb [ signed-by=/usr/share/keyrings/mongodb-server-7.0.gpg ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/7.0 multiverse" > /etc/apt/sources.list.d/mongodb-org-7.0.list
  - apt-get update
  - apt-get install -y mongodb-org
  - systemctl enable mongod
  - systemctl start mongod
  # Upgrade pip and install common Python packages
  - pip3 install --upgrade pip setuptools wheel
  - pip3 install virtualenv pytest flask django fastapi uvicorn
  # Set proper permissions
  - chown -R ${vmConfig.ssh.username}:${vmConfig.ssh.username} /home/${vmConfig.ssh.username}

final_message: "APEX VM is ready with full development environment after $UPTIME seconds"
`;
    
    await fs.writeFile(path.join(isoDir, 'user-data'), userData);
    
    // Generate ISO
    await execPromise(
      `genisoimage -output "${isoPath}" -volid cidata -joliet -rock "${isoDir}/user-data" "${isoDir}/meta-data"`
    );
    
    // Cleanup temp directory
    await fs.rm(isoDir, { recursive: true, force: true });
    
    console.log(`[VM] Cloud-init ISO created: ${isoPath}`);
    return isoPath;
    
  } catch (error) {
    console.error(`[VM] Failed to create cloud-init ISO:`, error);
    // Cleanup on error
    await fs.rm(isoDir, { recursive: true, force: true }).catch(() => {});
    throw new Error(`Cloud-init ISO creation failed: ${error.message}`);
  }
}

/**
 * Create COW disk from base image
 * @param {string} sessionId - Session ID
 * @returns {Promise<string>} Path to COW disk
 */
async function createCOWDisk(sessionId) {
  console.log(`[VM] Creating COW disk for ${sessionId}`);
  
  const diskPath = path.join(vmConfig.paths.disks, `${sessionId}.qcow2`);
  
  try {
    // Ensure disks directory exists
    await fs.mkdir(vmConfig.paths.disks, { recursive: true });
    
    // Check if base image exists
    await fs.access(vmConfig.paths.baseImage);
    
    // Create COW disk
    await execPromise(
      `qemu-img create -f qcow2 -F qcow2 -b "${vmConfig.paths.baseImage}" "${diskPath}"`
    );
    
    console.log(`[VM] COW disk created: ${diskPath}`);
    return diskPath;
    
  } catch (error) {
    console.error(`[VM] Failed to create COW disk:`, error);
    throw new Error(`COW disk creation failed: ${error.message}`);
  }
}

/**
 * Generate libvirt domain XML
 * @param {string} sessionId - Session ID
 * @param {string} diskPath - Path to VM disk
 * @param {string} isoPath - Path to cloud-init ISO
 * @returns {string} XML domain definition
 */
function generateDomainXML(sessionId, diskPath, isoPath) {
  const vmName = getVMDomainName(sessionId);
  
  return `<domain type='kvm'>
  <name>${vmName}</name>
  <memory unit='MiB'>${vmConfig.vm.memory}</memory>
  <vcpu placement='static'>${vmConfig.vm.cpus}</vcpu>
  
  <os>
    <type arch='x86_64' machine='pc'>hvm</type>
    <boot dev='hd'/>
  </os>
  
  <features>
    <acpi/>
    <apic/>
  </features>
  
  <cpu mode='host-passthrough'/>
  
  <clock offset='utc'/>
  
  <on_poweroff>destroy</on_poweroff>
  <on_reboot>restart</on_reboot>
  <on_crash>destroy</on_crash>
  
  <devices>
    <!-- Boot disk (COW) -->
    <disk type='file' device='disk'>
      <driver name='qemu' type='qcow2' cache='none'/>
      <source file='${diskPath}'/>
      <target dev='vda' bus='virtio'/>
    </disk>
    
    <!-- cloud-init ISO -->
    <disk type='file' device='cdrom'>
      <driver name='qemu' type='raw'/>
      <source file='${isoPath}'/>
      <target dev='hdc' bus='ide'/>
      <readonly/>
    </disk>
    
    <!-- Network (NAT) -->
    <interface type='network'>
      <source network='${vmConfig.network.libvirtNetwork}'/>
      <model type='virtio'/>
    </interface>
    
    <!-- Guest agent channel -->
    <channel type='unix'>
      <target type='virtio' name='org.qemu.guest_agent.0'/>
      <address type='virtio-serial' controller='0' bus='0' port='1'/>
    </channel>
    
    <controller type='virtio-serial' index='0'/>
    
    <!-- Serial console -->
    <serial type='pty'>
      <target type='isa-serial' port='0'>
        <model name='isa-serial'/>
      </target>
    </serial>
    <console type='pty'>
      <target type='serial' port='0'/>
    </console>
    
    <!-- Video and graphics (required) -->
    <video>
      <model type='cirrus'/>
    </video>
    <graphics type='vnc' port='-1' autoport='yes'/>
  </devices>
</domain>`;
}

/**
 * Wait for VM to get IP address
 * @param {string} vmDomain - VM domain name
 * @param {number} timeoutSec - Timeout in seconds
 * @returns {Promise<string>} VM IP address
 */
async function waitForVMIP(vmDomain, timeoutSec = vmConfig.timeouts.ipWait) {
  console.log(`[VM] Waiting for ${vmDomain} to get IP (timeout: ${timeoutSec}s)`);
  
  const startTime = Date.now();
  const endTime = startTime + (timeoutSec * 1000);
  let attempts = 0;
  let lastError = null;
  
  while (Date.now() < endTime) {
    attempts++;
    
    try {
      // First check if VM is running
      const { stdout: stateOut } = await execPromise(`virsh domstate ${vmDomain}`);
      const vmState = stateOut.trim();
      
      if (vmState !== 'running') {
        console.log(`[VM Debug] Attempt ${attempts}: VM not running yet, state: ${vmState}`);
        await new Promise(resolve => setTimeout(resolve, 2000));
        continue;
      }
      
      // Try method 1: Get IP via virsh domifaddr (DHCP lease)
      try {
        const { stdout: ifaddrOut } = await execPromise(`virsh domifaddr ${vmDomain} --source lease`);
        console.log(`[VM Debug] Attempt ${attempts}: domifaddr output:\n${ifaddrOut}`);
        
        // Parse output: "vnet0      52:54:00:xx:xx:xx    ipv4         192.168.122.x/24"
        const lines = ifaddrOut.split('\n');
        for (const line of lines) {
          const match = line.match(/ipv4\s+(\d+\.\d+\.\d+\.\d+)/);
          if (match && !match[1].startsWith('127.')) {
            const ip = match[1];
            console.log(`[VM] Got IP via DHCP for ${vmDomain}: ${ip} (attempt ${attempts})`);
            return ip;
          }
        }
      } catch (dhcpError) {
        console.log(`[VM Debug] Attempt ${attempts}: DHCP method failed: ${dhcpError.message.substring(0, 80)}`);
      }
      
      // Try method 2: Get IP via guest agent (if DHCP didn't work)
      try {
        const { stdout } = await execPromise(
          `virsh qemu-agent-command ${vmDomain} '{"execute":"guest-network-get-interfaces"}' --timeout 3`
        );
        
        const response = JSON.parse(stdout);
        
        if (response && response.return) {
          for (const iface of response.return) {
            if (iface.name !== 'lo' && iface['ip-addresses']) {
              for (const addr of iface['ip-addresses']) {
                if (addr['ip-address-type'] === 'ipv4' && !addr['ip-address'].startsWith('127.')) {
                  const ip = addr['ip-address'];
                  console.log(`[VM] Got IP via guest agent for ${vmDomain}: ${ip} (attempt ${attempts})`);
                  return ip;
                }
              }
            }
          }
        }
      } catch (agentError) {
        console.log(`[VM Debug] Attempt ${attempts}: Guest agent not ready: ${agentError.message.substring(0, 80)}`);
      }
      
      console.log(`[VM Debug] Attempt ${attempts}: No IP found yet, waiting...`);
    } catch (error) {
      lastError = error.message;
      console.log(`[VM Debug] Attempt ${attempts} error: ${error.message.substring(0, 100)}`);
    }
    
    // Wait before next attempt (2-5 seconds)
    const waitTime = Math.min(2000 + (attempts * 500), 5000);
    await new Promise(resolve => setTimeout(resolve, waitTime));
  }
  
  console.error(`[VM Error] Last error: ${lastError}`);
  throw new Error(`Timeout waiting for VM IP after ${timeoutSec}s (${attempts} attempts). Last error: ${lastError}`);
}

/**
 * Test SSH connection to VM with retry logic
 * @param {string} vmIp - VM IP address
 * @param {string} privateKeyPath - Path to SSH private key
 * @param {number} timeoutSec - Total timeout in seconds
 * @param {number} maxRetries - Maximum number of retry attempts
 * @returns {Promise<void>}
 */
async function testSSHConnection(vmIp, privateKeyPath, timeoutSec = 60, maxRetries = 12) {
  console.log(`[VM] Testing SSH connection to ${vmIp} (max ${maxRetries} attempts, ${timeoutSec}s total)`);
  
  const startTime = Date.now();
  const endTime = startTime + (timeoutSec * 1000);
  let lastError = null;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    // Check if we've exceeded total timeout
    if (Date.now() > endTime) {
      throw new Error(`SSH connection timeout after ${timeoutSec}s. Last error: ${lastError}`);
    }
    
    try {
      await new Promise((resolve, reject) => {
        const conn = new ssh2.Client();
        const attemptTimeout = setTimeout(() => {
          conn.end();
          reject(new Error('Connection attempt timeout'));
        }, 5000); // 5 second timeout per attempt
        
        conn.on('ready', () => {
          clearTimeout(attemptTimeout);
          console.log(`[VM] SSH connection successful to ${vmIp} (attempt ${attempt})`);
          conn.end();
          resolve();
        });
        
        conn.on('error', (err) => {
          clearTimeout(attemptTimeout);
          reject(err);
        });
        
        try {
          const privateKey = fsSync.readFileSync(privateKeyPath);
          
          conn.connect({
            host: vmIp,
            port: 22,
            username: vmConfig.ssh.username,
            privateKey: privateKey,
            readyTimeout: 5000
          });
        } catch (error) {
          clearTimeout(attemptTimeout);
          reject(error);
        }
      });
      
      // Success! Connection established
      return;
      
    } catch (error) {
      lastError = error.message;
      console.log(`[VM Debug] SSH attempt ${attempt}/${maxRetries} failed: ${error.message.substring(0, 60)}`);
      
      // Don't wait after the last attempt
      if (attempt < maxRetries && Date.now() < endTime) {
        // Wait 5 seconds before next attempt
        await new Promise(resolve => setTimeout(resolve, 5000));
      }
    }
  }
  
  throw new Error(`SSH connection failed after ${maxRetries} attempts. Last error: ${lastError}`);
}

/**
 * Start a new VM for a project
 * @param {string} projectId - Project MongoDB ID
 * @param {string} userId - User MongoDB ID
 * @param {string} userRole - 'admin' or 'student'
 * @returns {Promise<Object>} { sessionId, vmIp, proxies }
 */
async function startVM(projectId, userId, userRole) {
  const sessionId = uuidv4();
  const vmDomain = getVMDomainName(sessionId);
  
  console.log(`[VM] Starting VM for project ${projectId}, session ${sessionId}`);
  
  let diskPath, isoPath, keyPair;
  
  try {
    // 1. Generate SSH keypair
    keyPair = await generateSSHKeyPair(sessionId);
    
    // 2. Create COW disk
    diskPath = await createCOWDisk(sessionId);
    
    // 3. Create cloud-init ISO
    isoPath = await createCloudInitISO(sessionId, keyPair.publicKey);
    
    // 4. Generate domain XML
    const domainXML = generateDomainXML(sessionId, diskPath, isoPath);
    const xmlPath = path.join(vmConfig.paths.disks, `${sessionId}.xml`);
    await fs.writeFile(xmlPath, domainXML);
    
    // 5. Create (define) and start VM
    console.log(`[VM] Creating VM domain ${vmDomain}`);
    await execPromise(`virsh define "${xmlPath}"`);
    console.log(`[VM Debug] VM defined successfully`);
    
    await execPromise(`virsh start ${vmDomain}`);
    console.log(`[VM Debug] VM start command executed`);
    
    // Wait a moment for VM to initialize
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Check VM state
    const { stdout: vmState } = await execPromise(`virsh domstate ${vmDomain}`);
    console.log(`[VM Debug] VM state after start: ${vmState.trim()}`);
    
    // 6. Wait for VM IP
    const vmIp = await waitForVMIP(vmDomain);
    
    // 7. Test SSH connection
    await testSSHConnection(vmIp, keyPair.privateKeyPath);
    
    // 8. Setup port forwarding
    console.log(`[VM] Setting up port proxies for ${sessionId}`);
    const proxies = await portProxy.setupProxies(sessionId, vmIp);
    
    // 9. Create TerminalSession in database
    const session = new TerminalSession({
      backend: 'vm',
      vmDomain,
      vmIp,
      sshPort: 22,
      sshKeyPath: keyPair.privateKeyPath,
      project: projectId,
      [userRole]: userId,
      userRole,
      status: 'active',
      shares: [],
      proxies: proxies,
      instances: []
    });
    
    await session.save();
    
    // Track active VM
    activeVMs.set(sessionId, {
      vmDomain,
      vmIp,
      diskPath,
      isoPath,
      keyPath: keyPair.privateKeyPath,
      xmlPath
    });
    
    console.log(`[VM] VM started successfully: ${sessionId} (${vmIp})`);
    
    return {
      sessionId: session._id.toString(),
      vmIp,
      proxies
    };
    
  } catch (error) {
    console.error(`[VM] Failed to start VM for ${sessionId}:`, error);
    
    // Cleanup on error
    await cleanupVMResources(sessionId, vmDomain, diskPath, isoPath, keyPair?.privateKeyPath).catch(err => {
      console.error(`[VM] Cleanup failed:`, err);
    });
    
    throw new Error(`Failed to start VM: ${error.message}`);
  }
}

/**
 * Cleanup VM resources
 * @param {string} sessionId - Session ID
 * @param {string} vmDomain - VM domain name
 * @param {string} diskPath - Disk path
 * @param {string} isoPath - ISO path
 * @param {string} keyPath - SSH key path
 */
async function cleanupVMResources(sessionId, vmDomain, diskPath, isoPath, keyPath) {
  console.log(`[VM] Cleaning up resources for ${sessionId}`);
  
  const errors = [];
  
  // Close SSH connection
  if (sshConnections.has(sessionId)) {
    try {
      sshConnections.get(sessionId).end();
      sshConnections.delete(sessionId);
    } catch (err) {
      errors.push(`SSH cleanup: ${err.message}`);
    }
  }
  
  // Cleanup port proxies
  try {
    await portProxy.cleanupProxies(sessionId);
  } catch (err) {
    errors.push(`Proxy cleanup: ${err.message}`);
  }
  
  // Stop VM
  if (vmDomain) {
    try {
      await execPromise(`virsh shutdown ${vmDomain} --mode acpi`).catch(() => {});
      await new Promise(resolve => setTimeout(resolve, vmConfig.timeouts.vmShutdown * 1000));
      
      // Force destroy if still running
      try {
        await execPromise(`virsh destroy ${vmDomain}`);
      } catch (err) {
        // Already stopped
      }
      
      // Undefine VM
      await execPromise(`virsh undefine ${vmDomain}`);
    } catch (err) {
      errors.push(`VM shutdown: ${err.message}`);
    }
  }
  
  // Delete files
  const filesToDelete = [
    diskPath,
    isoPath,
    keyPath,
    keyPath ? `${keyPath}.pub` : null,
    diskPath ? diskPath.replace('.qcow2', '.xml') : null
  ].filter(Boolean);
  
  for (const file of filesToDelete) {
    try {
      await fs.unlink(file);
    } catch (err) {
      // File might not exist
    }
  }
  
  // Remove from active VMs
  activeVMs.delete(sessionId);
  
  if (errors.length > 0) {
    console.warn(`[VM] Cleanup completed with errors:`, errors);
  } else {
    console.log(`[VM] Cleanup completed successfully for ${sessionId}`);
  }
}

/**
 * Terminate a VM session
 * @param {string} sessionId - Session ID
 * @returns {Promise<void>}
 */
async function terminateVM(sessionId) {
  console.log(`[VM] Terminating VM for session ${sessionId}`);
  
  try {
    // Get session from database
    const session = await TerminalSession.findById(sessionId);
    if (!session || session.backend !== 'vm') {
      throw new Error(`VM session not found: ${sessionId}`);
    }
    
    // Get VM info
    const vmInfo = activeVMs.get(sessionId) || {
      vmDomain: session.vmDomain,
      diskPath: path.join(vmConfig.paths.disks, `${sessionId}.qcow2`),
      isoPath: path.join(vmConfig.paths.isos, `${sessionId}.iso`),
      keyPath: session.sshKeyPath,
      xmlPath: path.join(vmConfig.paths.disks, `${sessionId}.xml`)
    };
    
    // Cleanup all resources
    await cleanupVMResources(
      sessionId,
      vmInfo.vmDomain,
      vmInfo.diskPath,
      vmInfo.isoPath,
      vmInfo.keyPath
    );
    
    // Update session in database
    session.status = 'terminated';
    session.endTime = new Date();
    await session.save();
    
    console.log(`[VM] VM terminated successfully: ${sessionId}`);
    
  } catch (error) {
    console.error(`[VM] Failed to terminate VM ${sessionId}:`, error);
    throw new Error(`Failed to terminate VM: ${error.message}`);
  }
}

/**
 * Attach project folder to VM
 * @param {string} sessionId - Session ID
 * @param {string} hostPath - Full path on host
 * @param {string} mountPoint - Mount point in VM (default: /workspace)
 * @returns {Promise<Object>} { success: true, mountPoint }
 */
async function attachFolder(sessionId, hostPath, mountPoint = '/workspace') {
  console.log(`[VM] Attaching folder for ${sessionId}: ${hostPath} → ${mountPoint}`);
  
  try {
    // Get session
    const session = await TerminalSession.findById(sessionId);
    if (!session || session.backend !== 'vm') {
      throw new Error(`VM session not found: ${sessionId}`);
    }
    
    console.log(`[VM Debug] Session found: ${session.vmDomain} (${session.vmIp})`);
    
    // Validate host path (security check)
    // Note: uploads folder is in parent directory (APEX/uploads, not APEX/server/uploads)
    const allowedBase = path.join(process.cwd(), '..', 'uploads', 'extracted');
    const normalizedPath = path.normalize(hostPath);
    console.log(`[VM Debug] process.cwd(): ${process.cwd()}`);
    console.log(`[VM Debug] Normalized path: ${normalizedPath}`);
    console.log(`[VM Debug] Allowed base: ${allowedBase}`);
    
    if (!normalizedPath.startsWith(allowedBase)) {
      throw new Error(`Path not allowed: ${hostPath}`);
    }
    
    // Check if path exists
    try {
      await fs.access(normalizedPath);
      const stats = await fs.stat(normalizedPath);
      console.log(`[VM Debug] Host path exists: ${normalizedPath} (${stats.isDirectory() ? 'directory' : 'file'})`);
    } catch (accessErr) {
      console.error(`[VM Debug] Host path does not exist: ${normalizedPath}`);
      throw new Error(`Host path does not exist: ${hostPath}`);
    }
    
    // Try virtiofs first
    console.log(`[VM Debug] Attempting virtiofs attachment...`);
    try {
      await attachViaVirtiofs(session.vmDomain, sessionId, normalizedPath, mountPoint, session.vmIp, session.sshKeyPath);
      
      // Update session
      session.shares.push({
        hostPath: normalizedPath,
        mountPoint,
        attachedAt: new Date()
      });
      await session.save();
      
      console.log(`[VM] Folder attached via virtiofs: ${sessionId}`);
      return { success: true, mountPoint, method: 'virtiofs' };
      
    } catch (virtiofErr) {
      console.error(`[VM Debug] virtiofs failed:`, virtiofErr);
      console.warn(`[VM] virtiofs failed, trying SSHFS fallback:`, virtiofErr.message);
      
      // Fallback to SSHFS
      console.log(`[VM Debug] Attempting SSHFS fallback...`);
      try {
        await attachViaSSHFS(session.vmIp, session.sshKeyPath, normalizedPath, mountPoint, sessionId);
        
        // Update session
        session.shares.push({
          hostPath: normalizedPath,
          mountPoint,
          attachedAt: new Date()
        });
        await session.save();
        
        console.log(`[VM] Folder attached via SSHFS: ${sessionId}`);
        return { success: true, mountPoint, method: 'sshfs' };
      } catch (sshfsErr) {
        console.error(`[VM Debug] SSHFS also failed:`, sshfsErr);
        throw sshfsErr;
      }
    }
    
  } catch (error) {
    console.error(`[VM] Failed to attach folder for ${sessionId}:`, error);
    throw new Error(`Failed to attach folder: ${error.message}`);
  }
}

/**
 * Attach folder via virtiofs
 */
async function attachViaVirtiofs(vmDomain, sessionId, hostPath, mountPoint, vmIp, sshKeyPath) {
  console.log(`[VM Debug] virtiofs: Creating filesystem device XML`);
  
  // Create filesystem device XML
  const fsXML = `<filesystem type='mount' accessmode='passthrough'>
  <driver type='virtiofs'/>
  <source dir='${hostPath}'/>
  <target dir='workspace-${sessionId}'/>
</filesystem>`;
  
  const fsXMLPath = path.join(vmConfig.paths.disks, `${sessionId}-fs.xml`);
  await fs.writeFile(fsXMLPath, fsXML);
  console.log(`[VM Debug] virtiofs: XML written to ${fsXMLPath}`);
  
  // Attach device
  console.log(`[VM Debug] virtiofs: Attaching device to ${vmDomain}`);
  const { stdout, stderr } = await execPromise(`virsh attach-device ${vmDomain} "${fsXMLPath}" --live`);
  console.log(`[VM Debug] virtiofs attach stdout:`, stdout);
  if (stderr) console.log(`[VM Debug] virtiofs attach stderr:`, stderr);
  
  // Mount in VM via SSH
  console.log(`[VM Debug] virtiofs: Getting SSH connection`);
  const conn = await getSSHConnection(sessionId);
  
  console.log(`[VM Debug] virtiofs: Creating mount point ${mountPoint}`);
  await executeSSHCommand(conn, `sudo mkdir -p ${mountPoint}`);
  
  console.log(`[VM Debug] virtiofs: Mounting workspace-${sessionId} to ${mountPoint}`);
  await executeSSHCommand(conn, `sudo mount -t virtiofs workspace-${sessionId} ${mountPoint}`);
  
  console.log(`[VM Debug] virtiofs: Changing ownership to ${vmConfig.ssh.username}`);
  await executeSSHCommand(conn, `sudo chown -R ${vmConfig.ssh.username}:${vmConfig.ssh.username} ${mountPoint}`);
}

/**
 * Attach folder via SCP (copy files into VM) - Simple and reliable fallback
 */
async function attachViaSSHFS(vmIp, sshKeyPath, hostPath, mountPoint, sessionId) {
  console.log(`[VM Debug] SCP: Copying files from ${hostPath} to VM ${vmIp}:${mountPoint}`);
  
  // First, ensure mount point exists in VM
  const mkdirCmd = `ssh -i ${sshKeyPath} -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null ${vmConfig.ssh.username}@${vmIp} "mkdir -p ${mountPoint}"`;
  try {
    await execPromise(mkdirCmd);
    console.log(`[VM Debug] SCP: Mount point ${mountPoint} created`);
  } catch (mkdirErr) {
    console.warn(`[VM Debug] SCP: mkdir warning:`, mkdirErr.message);
  }
  
  try {
    // Use rsync over SSH for efficient transfer
    const rsyncCmd = `rsync -avz -e "ssh -i ${sshKeyPath} -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null" ${hostPath}/ ${vmConfig.ssh.username}@${vmIp}:${mountPoint}/`;
    console.log(`[VM Debug] SCP: Running rsync command`);
    
    const { stdout, stderr } = await execPromise(rsyncCmd);
    console.log(`[VM Debug] SCP rsync stdout:`, stdout.substring(0, 500));
    if (stderr) console.log(`[VM Debug] SCP rsync stderr:`, stderr);
    
    console.log(`[VM Debug] SCP: Files copied successfully via rsync`);
  } catch (rsyncErr) {
    console.warn(`[VM Debug] rsync failed, trying scp fallback:`, rsyncErr.message);
    
    // Fallback to plain scp if rsync not available
    const scpCmd = `scp -r -i ${sshKeyPath} -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null ${hostPath}/* ${vmConfig.ssh.username}@${vmIp}:${mountPoint}/`;
    console.log(`[VM Debug] SCP: Running scp command`);
    
    const { stdout, stderr } = await execPromise(scpCmd);
    console.log(`[VM Debug] SCP scp stdout:`, stdout);
    if (stderr) console.log(`[VM Debug] SCP scp stderr:`, stderr);
    
    console.log(`[VM Debug] SCP: Files copied successfully via scp`);
  }
  
  // Verify files were copied by listing directory contents
  console.log(`[VM Debug] SCP: Verifying files in ${mountPoint}`);
  const verifyCmd = `ssh -i ${sshKeyPath} -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null ${vmConfig.ssh.username}@${vmIp} "ls -la ${mountPoint} | head -20"`;
  try {
    const { stdout } = await execPromise(verifyCmd);
    console.log(`[VM Debug] SCP: Directory listing:\n${stdout}`);
  } catch (verifyErr) {
    console.warn(`[VM Debug] SCP: Verification failed:`, verifyErr.message);
  }
}

/**
 * Get or create SSH connection for session
 * @param {string} sessionId - Session ID
 * @returns {Promise<ssh2.Client>} SSH client
 */
async function getSSHConnection(sessionId) {
  // Check if connection exists
  if (sshConnections.has(sessionId)) {
    const conn = sshConnections.get(sessionId);
    // Check if still connected
    if (conn._sock && conn._sock.readable) {
      return conn;
    } else {
      sshConnections.delete(sessionId);
    }
  }
  
  // Get session from database
  const session = await TerminalSession.findById(sessionId);
  if (!session || session.backend !== 'vm') {
    throw new Error(`VM session not found: ${sessionId}`);
  }
  
  console.log(`[VM] Creating SSH connection for ${sessionId} to ${session.vmIp}`);
  
  // Create new connection
  const conn = new ssh2.Client();
  
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      conn.end();
      reject(new Error('SSH connection timeout'));
    }, vmConfig.timeouts.sshConnect * 1000);
    
    conn.on('ready', () => {
      clearTimeout(timeout);
      console.log(`[VM] SSH connection established for ${sessionId}`);
      
      // Setup keep-alive
      conn.on('end', () => {
        console.log(`[VM] SSH connection ended for ${sessionId}`);
        sshConnections.delete(sessionId);
      });
      
      sshConnections.set(sessionId, conn);
      resolve(conn);
    });
    
    conn.on('error', (err) => {
      clearTimeout(timeout);
      console.error(`[VM] SSH connection error for ${sessionId}:`, err);
      reject(err);
    });
    
    try {
      const privateKey = fsSync.readFileSync(session.sshKeyPath);
      
      conn.connect({
        host: session.vmIp,
        port: session.sshPort,
        username: vmConfig.ssh.username,
        privateKey: privateKey,
        keepaliveInterval: 30000,
        keepaliveCountMax: 3,
        readyTimeout: vmConfig.timeouts.sshConnect * 1000
      });
    } catch (error) {
      clearTimeout(timeout);
      reject(error);
    }
  });
}

/**
 * Execute command via SSH
 * @param {ssh2.Client} conn - SSH connection
 * @param {string} command - Command to execute
 * @returns {Promise<string>} Command output
 */
function executeSSHCommand(conn, command) {
  return new Promise((resolve, reject) => {
    console.log(`[VM Debug] SSH Exec: ${command.substring(0, 100)}`);
    
    conn.exec(command, (err, stream) => {
      if (err) {
        console.error(`[VM Debug] SSH Exec error:`, err);
        return reject(err);
      }
      
      let output = '';
      let errorOutput = '';
      
      stream.on('data', (data) => {
        output += data.toString();
      });
      
      stream.stderr.on('data', (data) => {
        errorOutput += data.toString();
      });
      
      stream.on('close', (code) => {
        if (code !== 0) {
          console.error(`[VM Debug] SSH command failed (code ${code}):`, errorOutput || output);
          reject(new Error(`Command failed (code ${code}): ${errorOutput || output}`));
        } else {
          console.log(`[VM Debug] SSH command success (${output.length} bytes)`);
          if (errorOutput) {
            console.log(`[VM Debug] SSH stderr:`, errorOutput);
          }
          // Show first 200 chars of output for debugging
          if (output.length > 0 && output.length < 500) {
            console.log(`[VM Debug] SSH output:`, output);
          } else if (output.length > 0) {
            console.log(`[VM Debug] SSH output (truncated):`, output.substring(0, 200) + '...');
          }
          resolve(output);
        }
      });
    });
  });
}

/**
 * Get VM port mappings
 * @param {string} sessionId - Session ID
 * @returns {Promise<Object>} Port mappings
 */
async function getVMPorts(sessionId) {
  const session = await TerminalSession.findById(sessionId);
  if (!session || session.backend !== 'vm') {
    throw new Error(`VM session not found: ${sessionId}`);
  }
  
  // Convert Map to object if needed
  if (session.proxies instanceof Map) {
    return Object.fromEntries(session.proxies);
  }
  
  return session.proxies || {};
}

/**
 * Get all active VMs
 * @returns {Array} Array of VM info
 */
function getActiveVMs() {
  return Array.from(activeVMs.entries()).map(([sessionId, info]) => ({
    sessionId,
    ...info
  }));
}

module.exports = {
  startVM,
  terminateVM,
  attachFolder,
  getSSHConnection,
  getVMPorts,
  getActiveVMs,
  executeSSHCommand
};
