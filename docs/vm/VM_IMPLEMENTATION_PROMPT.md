# VM Terminal System - Complete Implementation Prompt

Use this prompt to implement the VM-based terminal system that allows students to run full-stack applications with multiple processes (frontend + backend + database simultaneously).

---

## 🎯 OBJECTIVE

Implement a lightweight VM-based terminal system that:
1. **Replaces Docker containers** with VMs (keeping Docker as fallback option)
2. **Maintains exact same frontend UX** - students see no difference
3. **Enables multi-process execution** - systemctl, services, MongoDB, full-stack apps work
4. **Keeps all existing features** - multi-terminal tabs, file editor, preview, chat

---

## 📋 CONTEXT & CURRENT SYSTEM

### Current Architecture (Docker-based)
```
Student opens IDE Terminal
  ↓
POST /api/{role}/terminal/:projectId/start
  ↓
dockerService.startContainer()
  - Extracts project to: uploads/extracted/<projectId>
  - Creates container with bind mount: host folder → /app
  - Returns: { sessionId, containerId }
  ↓
WebSocket connection: io('/terminal')
  - Multiple terminal tabs = multiple Docker exec sessions
  - Each tab: docker exec /bin/bash in same container
  ↓
File editor: Changes in uploads/extracted/ sync via bind mount
  ↓
Preview: Container ports mapped to random host ports
```

**Current Limitation**: Docker exec runs single process. Can't use systemctl or run multiple servers simultaneously.

### Existing Files (DON'T BREAK THESE)
```
server/
├── models/TerminalSession.js      ← Stores session data
├── services/
│   ├── dockerService.js           ← Docker container management
│   └── socketService.js           ← WebSocket terminal I/O
├── routes/
│   ├── adminRoutes.js             ← Admin terminal endpoints
│   └── studentRoutes.js           ← Student terminal endpoints
└── controllers/
    └── terminalController.js      ← Terminal logic

client/
└── src/components/ide/
    └── EnhancedCodeEditor.js      ← Frontend terminal UI (DON'T TOUCH)
```

---

## 🏗️ IMPLEMENTATION REQUIREMENTS

### Phase 1: Create VM Service (NEW FILE)

**File**: `server/services/vmService.js`

**Required Functions**:

```javascript
// 1. Start a new VM for a project
async function startVM(projectId, userId, userRole)
  Input:
    - projectId: MongoDB ID of the project
    - userId: MongoDB ID of the user
    - userRole: 'admin' or 'student'
  
  Steps:
    1. Generate unique sessionId
    2. Create COW disk from base image:
       qemu-img create -f qcow2 -F qcow2 
       -b /path/to/base.qcow2 
       /vms/disks/session-<sessionId>.qcow2
    
    3. Generate SSH keypair:
       ssh-keygen -t rsa -f /vms/keys/<sessionId> -N ""
    
    4. Create cloud-init ISO with:
       - Username: devuser
       - SSH authorized key: <sessionId>.pub
       - Packages: openssh-server, qemu-guest-agent
    
    5. Generate libvirt XML domain definition:
       - Name: apex-vm-<sessionId>
       - Memory: 2048 MB
       - vCPU: 2
       - Disk: COW disk created in step 2
       - CDROM: cloud-init ISO
       - Network: NAT (libvirt default network)
       - Channel: qemu-guest-agent
    
    6. Start VM: virsh create <domain.xml>
    
    7. Wait for VM IP (max 60s):
       - Use virsh qemu-agent-command to get IP
       - Retry every 2s with exponential backoff
    
    8. Test SSH connection (max 30s):
       - ssh -i /vms/keys/<sessionId> devuser@<vm-ip>
       - Retry until successful
    
    9. Create TerminalSession in database:
       {
         backend: 'vm',
         vmDomain: 'apex-vm-<sessionId>',
         vmIp: '<ip>',
         sshPort: 22,
         sshKeyPath: '/vms/keys/<sessionId>',
         project: projectId,
         [admin|student]: userId,
         userRole: userRole,
         status: 'active',
         shares: [],
         proxies: {}
       }
    
    10. Setup port forwarding for common ports:
        - 5173 (Vite), 3000 (React/Express), 8000 (Django)
        - Create TCP proxies: localhost:random → vmIp:port
        - Store in session.proxies: { '5173': 54321, ... }
  
  Return: { sessionId, vmIp, proxies }
  
  Error Handling:
    - VM boot timeout → cleanup and throw error
    - SSH connection fails → cleanup and throw error
    - Any failure → cleanup partial resources

// 2. Terminate a VM session
async function terminateVM(sessionId)
  Steps:
    1. Get session from database
    2. Close all TCP proxies (from session.proxies)
    3. Disconnect SSH connection if open
    4. Shutdown VM: virsh shutdown <vmDomain> (10s grace period)
    5. If still running: virsh destroy <vmDomain> (force stop)
    6. Delete VM: virsh undefine <vmDomain>
    7. Delete COW disk: rm /vms/disks/session-<sessionId>.qcow2
    8. Delete cloud-init ISO: rm /vms/isos/session-<sessionId>.iso
    9. Delete SSH keys: rm /vms/keys/<sessionId>*
    10. Update session in DB: { status: 'terminated', endTime: now }
  
  Return: { success: true }

// 3. Attach project folder to VM
async function attachFolder(sessionId, hostPath, mountPoint = '/workspace')
  Input:
    - sessionId: Session ID
    - hostPath: Full path to project on host (e.g., uploads/extracted/<projectId>)
    - mountPoint: Path in VM (default: /workspace)
  
  Steps:
    1. Validate hostPath starts with allowed base path
    2. Get session from database
    3. Create virtiofs device XML:
       <filesystem type='mount' accessmode='passthrough'>
         <driver type='virtiofs'/>
         <source dir='<hostPath>'/>
         <target dir='workspace'/>
       </filesystem>
    
    4. Attach device: virsh attach-device <vmDomain> <fs.xml> --live
    
    5. Mount in VM via SSH:
       ssh devuser@<vmIp> 'sudo mkdir -p /workspace && 
                           sudo mount -t virtiofs workspace /workspace'
    
    6. Update session.shares: push { hostPath, mountPoint, attachedAt: now }
  
  Fallback (if virtiofs fails):
    - Use SSHFS from VM to host
    - Requires host SSH accessible from VM
  
  Return: { success: true, mountPoint }

// 4. Get VM port mappings
async function getVMPorts(sessionId)
  Steps:
    1. Get session from database
    2. Return session.proxies
  
  Return: { '5173': 54321, '3000': 54322, ... }

// 5. Get or create SSH connection
async function getSSHConnection(sessionId)
  Steps:
    1. Check if connection already exists in pool
    2. If exists and ready, return it
    3. If not exists:
       - Get session from database
       - Create new SSH client (ssh2 library)
       - Connect using:
         host: session.vmIp
         port: session.sshPort
         username: 'devuser'
         privateKey: fs.readFileSync(session.sshKeyPath)
       - Setup keep-alive (30s interval)
       - Store in connection pool
    4. Return connection
  
  Return: ssh2.Client instance
```

**Dependencies**:
```bash
npm install ssh2 get-port libvirt
```

---

### Phase 2: Create Port Proxy Service (NEW FILE)

**File**: `server/services/portProxy.js`

**Purpose**: Forward localhost ports to VM ports for Preview tab

```javascript
const net = require('net');
const getPort = require('get-port');

// Store active proxies: sessionId → Map<vmPort, {server, hostPort}>
const activeProxies = new Map();

// Create TCP proxy
async function createProxy(sessionId, vmIp, vmPort) {
  Input:
    - sessionId: Session ID
    - vmIp: VM IP address (e.g., 192.168.122.45)
    - vmPort: Port inside VM (e.g., 5173)
  
  Steps:
    1. Get available host port: await getPort()
    
    2. Create TCP server:
       const server = net.createServer((clientSocket) => {
         // Connect to VM
         const vmSocket = net.connect({ host: vmIp, port: vmPort });
         
         // Pipe bidirectionally
         clientSocket.pipe(vmSocket);
         vmSocket.pipe(clientSocket);
         
         // Error handling
         clientSocket.on('error', (err) => log error);
         vmSocket.on('error', (err) => log error);
       });
    
    3. Start listening: server.listen(hostPort, 'localhost')
    
    4. Store proxy:
       if (!activeProxies.has(sessionId)) {
         activeProxies.set(sessionId, new Map());
       }
       activeProxies.get(sessionId).set(vmPort, { server, hostPort });
    
    5. Return hostPort
  
  Return: hostPort (e.g., 54321)

// Setup proxies for multiple ports
async function setupProxies(sessionId, vmIp, vmPorts = [5173, 3000, 8000]) {
  Steps:
    1. For each vmPort:
       - hostPort = await createProxy(sessionId, vmIp, vmPort)
       - proxies[vmPort] = hostPort
    2. Return proxies object
  
  Return: { '5173': 54321, '3000': 54322, ... }

// Cleanup all proxies for a session
async function cleanupProxies(sessionId) {
  Steps:
    1. Get proxies for this session
    2. For each proxy:
       - server.close()
       - Log closure
    3. Remove from activeProxies Map
  
  Return: { success: true }
```

---

### Phase 3: Update Database Model (MODIFY EXISTING)

**File**: `server/models/TerminalSession.js`

**Changes**:

```javascript
// ADD these fields to the schema

backend: {
  type: String,
  enum: ['docker', 'vm'],
  required: true,
  default: 'docker'  // Keep Docker as default for backward compatibility
},

// VM-specific fields (only used when backend='vm')
vmDomain: { 
  type: String,
  index: true
},
vmIp: { 
  type: String 
},
sshPort: { 
  type: Number, 
  default: 22 
},
sshKeyPath: { 
  type: String 
},

// Folder shares (for virtiofs)
shares: [{
  hostPath: { type: String, required: true },
  mountPoint: { type: String, required: true },
  attachedAt: { type: Date, default: Date.now }
}],

// Port mappings (vmPort → hostPort)
proxies: {
  type: Map,
  of: Number,
  default: () => new Map()
}

// Keep all existing fields unchanged:
// - project, admin, student, userRole, instances, status, etc.
```

---

### Phase 4: Update Socket Service (MODIFY EXISTING)

**File**: `server/services/socketService.js`

**Changes**:

```javascript
// 1. Import VM service
const vmService = require('./vmService');

// 2. Modify setupTerminalInstance function
// ADD this new function alongside existing setupDockerTerminalInstance

async function setupVMTerminalInstance(socket, session, instanceId) {
  Steps:
    1. Get SSH connection:
       const sshConn = await vmService.getSSHConnection(session._id);
    
    2. Open shell channel:
       sshConn.shell({
         term: 'xterm-256color',
         cols: 80,
         rows: 24
       }, (err, stream) => {
         if (err) {
           socket.emit('error', { message: err.message });
           return;
         }
         
         // Store stream
         activeInstances.set(instanceId, {
           socket,
           sessionId: session._id,
           stream,
           backend: 'vm',
           sshConn,
           setupInProgress: false
         });
         
         // Disable echo (just like Docker version)
         stream.write('stty -echo\n');
         
         // VM → Frontend (same as Docker)
         stream.on('data', (chunk) => {
           socket.emit('output', chunk.toString());
         });
         
         // Frontend → VM (same as Docker)
         socket.on('terminal-input', (data) => {
           stream.write(data);
         });
         
         // Resize (same concept as Docker)
         socket.on('resize', ({ rows, cols }) => {
           stream.setWindow(rows, cols);
         });
         
         // Close instance
         socket.on('close-instance', async () => {
           stream.end();
           activeInstances.delete(instanceId);
           // Update DB instance status
         });
         
         socket.emit('connected', { 
           instanceId, 
           sessionId: session._id 
         });
       });
  
  Error handling:
    - SSH connection fails → emit error to socket
    - Channel creation fails → emit error to socket

// 3. Modify main setupTerminalInstance to route based on backend
async function setupTerminalInstance(socket, session, instanceId) {
  if (session.backend === 'vm') {
    await setupVMTerminalInstance(socket, session, instanceId);
  } else {
    await setupDockerTerminalInstance(socket, session, instanceId);
  }
}

// 4. Modify cleanup to handle both backends
async function cleanupInstanceResources(instanceId) {
  const instance = activeInstances.get(instanceId);
  
  if (instance.backend === 'vm') {
    // Close SSH stream
    if (instance.stream) {
      instance.stream.end();
    }
    // Note: Don't close SSH connection (shared across instances)
  } else {
    // Existing Docker cleanup
    if (instance.stream) {
      instance.stream.end();
    }
  }
  
  activeInstances.delete(instanceId);
  
  // Update DB
  const session = await TerminalSession.findById(instance.sessionId);
  const inst = session.instances.id(instanceId);
  if (inst) {
    inst.status = 'closed';
    inst.closedAt = new Date();
    await session.save();
  }
  
  // If last instance, terminate session
  const activeCount = session.instances.filter(i => i.status === 'active').length;
  if (activeCount === 0) {
    if (session.backend === 'vm') {
      await vmService.terminateVM(session._id);
    } else {
      // Existing Docker termination
    }
  }
}
```

---

### Phase 5: Update Terminal Routes (MODIFY EXISTING)

**File**: `server/routes/adminRoutes.js` and `server/routes/studentRoutes.js`

**Changes**:

```javascript
// 1. Import VM service
const vmService = require('../services/vmService');

// 2. Modify POST /terminal/:projectId/start endpoint
router.post('/terminal/:projectId/start', protect, async (req, res) => {
  try {
    // Get backend type from environment
    const backendType = process.env.TERMINAL_BACKEND || 'docker';
    
    let result;
    
    if (backendType === 'vm') {
      // Start VM
      result = await vmService.startVM(
        req.params.projectId,
        req.user.id,
        req.user.role
      );
      
      // Attach project folder
      const projectPath = path.join(
        process.env.UPLOAD_PATH,
        'extracted',
        req.params.projectId
      );
      await vmService.attachFolder(result.sessionId, projectPath, '/workspace');
      
    } else {
      // Existing Docker path
      result = await dockerService.startContainer(
        req.params.projectId,
        req.user.id,
        req.user.role
      );
    }
    
    res.json({ 
      success: true, 
      data: result 
    });
    
  } catch (error) {
    console.error('Terminal start error:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// 3. Modify POST /terminal/:sessionId/terminate endpoint
router.post('/terminal/:sessionId/terminate', protect, async (req, res) => {
  try {
    const session = await TerminalSession.findById(req.params.sessionId);
    
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }
    
    // Authorization check
    if (req.user.role === 'admin' && !session.admin.equals(req.user.id)) {
      return res.status(403).json({ message: 'Unauthorized' });
    }
    if (req.user.role === 'student' && !session.student.equals(req.user.id)) {
      return res.status(403).json({ message: 'Unauthorized' });
    }
    
    // Terminate based on backend
    if (session.backend === 'vm') {
      await vmService.terminateVM(session._id);
    } else {
      // Existing Docker termination
      await dockerService.terminateContainer(session.containerId);
    }
    
    res.json({ success: true });
    
  } catch (error) {
    console.error('Terminal terminate error:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// 4. Modify GET /terminal/:sessionId/ports endpoint
router.get('/terminal/:sessionId/ports', protect, async (req, res) => {
  try {
    const session = await TerminalSession.findById(req.params.sessionId);
    
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }
    
    let ports = {};
    
    if (session.backend === 'vm') {
      ports = await vmService.getVMPorts(session._id);
    } else {
      // Existing Docker port logic
      ports = await dockerService.getContainerPorts(session.containerId);
    }
    
    res.json({ 
      success: true, 
      ports 
    });
    
  } catch (error) {
    console.error('Get ports error:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// Make same changes to studentRoutes.js
```

---

### Phase 6: Configuration (NEW FILE)

**File**: `server/config/vm-config.js`

```javascript
module.exports = {
  // Backend selection
  backend: process.env.TERMINAL_BACKEND || 'docker',
  
  // VM resource limits
  vm: {
    memory: parseInt(process.env.VM_MEMORY_MB) || 2048,
    cpus: parseInt(process.env.VM_CPUS) || 2,
    diskSize: parseInt(process.env.VM_DISK_GB) || 20,
  },
  
  // Paths
  paths: {
    baseImage: process.env.VM_BASE_IMAGE || '/var/lib/apex/vms/base/ubuntu-22.04.qcow2',
    disks: process.env.VM_DISKS_PATH || '/var/lib/apex/vms/disks',
    keys: process.env.VM_KEYS_PATH || '/var/lib/apex/vms/keys',
    isos: process.env.VM_ISOS_PATH || '/var/lib/apex/vms/isos'
  },
  
  // Network
  network: {
    libvirtNetwork: process.env.LIBVIRT_NETWORK || 'default',
    portRangeStart: parseInt(process.env.PORT_RANGE_START) || 50000,
    portRangeEnd: parseInt(process.env.PORT_RANGE_END) || 60000
  },
  
  // Timeouts (seconds)
  timeouts: {
    vmBoot: parseInt(process.env.VM_BOOT_TIMEOUT) || 60,
    sshConnect: parseInt(process.env.SSH_CONNECT_TIMEOUT) || 30,
    vmShutdown: parseInt(process.env.VM_SHUTDOWN_TIMEOUT) || 10
  },
  
  // libvirt
  libvirt: {
    uri: process.env.LIBVIRT_URI || 'qemu:///system'
  }
};
```

---

### Phase 7: Setup Script (NEW FILE)

**File**: `server/scripts/vm/setup-base-image.sh`

```bash
#!/bin/bash
set -e

# This script downloads and prepares the base VM image
# Run once during initial setup

echo "=== APEX VM Base Image Setup ==="

# Configuration
BASE_DIR="/var/lib/apex/vms"
BASE_IMAGE_URL="https://cloud-images.ubuntu.com/releases/22.04/release/ubuntu-22.04-server-cloudimg-amd64.img"
BASE_IMAGE_NAME="ubuntu-22.04.qcow2"

# Create directories
echo "Creating directories..."
sudo mkdir -p $BASE_DIR/{base,disks,keys,isos}
sudo chown -R $USER:$USER $BASE_DIR

# Download base image
echo "Downloading Ubuntu 22.04 cloud image..."
cd $BASE_DIR/base
if [ ! -f "$BASE_IMAGE_NAME" ]; then
  wget -O $BASE_IMAGE_NAME $BASE_IMAGE_URL
  echo "Download complete"
else
  echo "Base image already exists, skipping download"
fi

# Customize base image
echo "Customizing base image..."
sudo virt-customize -a $BASE_IMAGE_NAME \
  --install openssh-server,qemu-guest-agent,curl,wget,git,vim \
  --install nodejs,npm,python3,python3-pip,build-essential \
  --install postgresql-client,redis-tools \
  --run-command 'curl -fsSL https://deb.nodesource.com/setup_18.x | bash -' \
  --run-command 'apt-get install -y nodejs' \
  --run-command 'npm install -g pm2 pnpm yarn' \
  --run-command 'systemctl enable ssh' \
  --run-command 'systemctl enable qemu-guest-agent' \
  --run-command 'useradd -m -s /bin/bash devuser' \
  --run-command 'usermod -aG sudo devuser' \
  --run-command 'echo "devuser ALL=(ALL) NOPASSWD:ALL" >> /etc/sudoers'

echo "Base image setup complete!"
echo "Location: $BASE_DIR/base/$BASE_IMAGE_NAME"
echo ""
echo "Next steps:"
echo "1. Update server/.env with VM paths"
echo "2. Set TERMINAL_BACKEND=vm"
echo "3. Start the server"
```

---

### Phase 8: Environment Variables (UPDATE EXISTING)

**File**: `server/.env`

```bash
# Add these new variables

# Backend selection (docker or vm)
TERMINAL_BACKEND=vm

# VM Configuration
VM_MEMORY_MB=2048
VM_CPUS=2
VM_DISK_GB=20

# VM Paths
VM_BASE_IMAGE=/var/lib/apex/vms/base/ubuntu-22.04.qcow2
VM_DISKS_PATH=/var/lib/apex/vms/disks
VM_KEYS_PATH=/var/lib/apex/vms/keys
VM_ISOS_PATH=/var/lib/apex/vms/isos

# Network
LIBVIRT_NETWORK=default
LIBVIRT_URI=qemu:///system
PORT_RANGE_START=50000
PORT_RANGE_END=60000

# Timeouts (seconds)
VM_BOOT_TIMEOUT=60
SSH_CONNECT_TIMEOUT=30
VM_SHUTDOWN_TIMEOUT=10
```

---

## ✅ TESTING REQUIREMENTS

### Test 1: Basic VM Boot
```bash
# Test manually before integration
node -e "
const vmService = require('./server/services/vmService');
vmService.startVM('test-project-id', 'test-user-id', 'student')
  .then(result => console.log('Success:', result))
  .catch(err => console.error('Failed:', err));
"
```

**Success Criteria**:
- VM boots in < 10 seconds
- SSH connection successful
- Can run `ssh devuser@<vm-ip>` manually
- VM shows in `virsh list`

### Test 2: Terminal Connection
```bash
# Open IDE, click Terminal tab
# Should see bash prompt within 10 seconds
```

**Success Criteria**:
- Terminal connects and shows prompt
- Can type commands and see output
- Can create multiple terminal tabs (5 max)
- Each tab runs independently

### Test 3: Multi-Process (THE KEY TEST!)
```bash
# Terminal 1
sudo systemctl start mongodb
sudo systemctl status mongodb  # Should show "active (running)"

# Terminal 2  
npm run backend  # Express server starts

# Terminal 3
npm run frontend  # Vite dev server starts

# Terminal 4
npm test  # Tests run while servers are running
```

**Success Criteria**:
- All commands work without errors
- All processes run simultaneously
- No "single process" restrictions
- systemctl commands work properly

### Test 4: File Sync
```bash
# In IDE: Edit src/App.js, save
# In Terminal: cat src/App.js
# Should see updated content immediately
```

**Success Criteria**:
- File changes visible in < 100ms
- Changes persist across terminals
- Large files sync correctly

### Test 5: Preview
```bash
# Terminal: npm run dev (Vite on port 5173)
# Preview tab: Select port 5173
# Should see running app
```

**Success Criteria**:
- App displays in iframe
- Hot reload works
- Multiple ports can preview simultaneously

### Test 6: Cleanup
```bash
# Close all terminal tabs
# Close IDE
# Check: virsh list (should show no VMs)
# Check: ls /var/lib/apex/vms/disks (should be empty)
```

**Success Criteria**:
- VM shuts down gracefully
- All resources cleaned up
- No orphaned processes
- Database session marked terminated

---

## 🚨 CRITICAL REQUIREMENTS

### 1. Error Handling
- **VM boot fails** → Cleanup partial resources, return clear error
- **SSH connection fails** → Retry 3 times, then fail gracefully
- **Folder mount fails** → Try fallback (SSHFS), log error
- **Any exception** → Log full stack trace, cleanup resources

### 2. Security
- **SSH keys**: 600 permissions, deleted on cleanup
- **Folder sharing**: Only allow paths under `uploads/extracted/`
- **Port access**: Only bind to localhost, not 0.0.0.0
- **VM isolation**: Use NAT network, no bridged mode

### 3. Resource Management
- **Max VMs per user**: 3 simultaneous
- **Idle timeout**: 4 hours, then auto-shutdown
- **Memory limit**: 2GB per VM
- **Disk cleanup**: Delete COW disks immediately on terminate

### 4. Logging
Log these events:
- VM start/stop (with sessionId, userId, projectId)
- SSH connection establish/close
- Folder attach/detach
- Port proxy create/destroy
- All errors with full stack traces

### 5. Backward Compatibility
- **Don't break Docker**: Keep all Docker code functional
- **Environment switch**: Can toggle TERMINAL_BACKEND without code changes
- **Database migration**: Existing Docker sessions continue working
- **Frontend unchanged**: Zero changes to client code

---

## 📦 DEPENDENCIES TO INSTALL

```bash
cd server
npm install ssh2 get-port
```

**System requirements**:
```bash
# Ubuntu/Debian
sudo apt-get install qemu-kvm libvirt-daemon libvirt-clients bridge-utils virt-manager

# Enable and start libvirt
sudo systemctl enable libvirtd
sudo systemctl start libvirtd

# Add user to libvirt group
sudo usermod -aG libvirt $USER
newgrp libvirt

# Verify installation
virsh list --all
```

---

## 🎯 SUCCESS CRITERIA

### Functional Requirements
- ✅ Can start VM session in < 10 seconds
- ✅ Can create 5 terminal tabs
- ✅ Can run multiple processes (MongoDB + Express + React simultaneously)
- ✅ systemctl commands work
- ✅ File editor changes sync to VM instantly
- ✅ Preview shows running apps correctly
- ✅ Cleanup removes all VM resources
- ✅ Docker backend still works (backward compatible)

### Performance Requirements
- ✅ VM boot time: < 10 seconds
- ✅ SSH connection: < 5 seconds
- ✅ Terminal input latency: < 50ms
- ✅ File sync delay: < 100ms
- ✅ Port proxy throughput: > 50 Mbps

### Code Quality Requirements
- ✅ No errors in terminal (npm run dev)
- ✅ All new code has error handling
- ✅ All resources cleaned up on shutdown
- ✅ Comprehensive logging added
- ✅ No breaking changes to frontend

---

## 🔍 DEBUGGING CHECKLIST

If VM won't boot:
```bash
virsh list --all                              # Check VM status
virsh dominfo apex-vm-<sessionId>            # Check VM details  
virsh console apex-vm-<sessionId>            # View console
tail -f /var/log/libvirt/qemu/*.log          # Check logs
```

If SSH fails:
```bash
ssh -vvv -i /vms/keys/<sessionId> devuser@<ip>  # Verbose SSH
virsh qemu-agent-command <vm> '{"execute":"guest-ping"}'  # Check agent
```

If files not syncing:
```bash
virsh dumpxml apex-vm-<sessionId> | grep filesystem  # Check mount
ssh devuser@<ip> 'mount | grep workspace'           # Check mount in VM
ssh devuser@<ip> 'ls -la /workspace'                 # List files
```

If preview doesn't work:
```bash
curl http://localhost:<host-port>              # Test proxy
ssh devuser@<ip> 'netstat -tlnp | grep 5173'  # Check VM service
```

---

## 📝 IMPLEMENTATION ORDER

Follow this exact order:

1. **Setup environment**:
   - Install libvirt/QEMU
   - Run setup-base-image.sh
   - Create directory structure

2. **Create vmService.js**:
   - Implement startVM()
   - Test VM boot manually
   - Implement terminateVM()
   - Test cleanup manually

3. **Create portProxy.js**:
   - Implement createProxy()
   - Test TCP forwarding manually

4. **Update TerminalSession model**:
   - Add new fields
   - Test database save/retrieve

5. **Update socketService.js**:
   - Add setupVMTerminalInstance()
   - Test single terminal tab
   - Test multiple tabs

6. **Update terminal routes**:
   - Modify start endpoint
   - Modify terminate endpoint
   - Modify ports endpoint

7. **Integration testing**:
   - Test complete flow end-to-end
   - Test multi-process scenario
   - Test cleanup

8. **Documentation**:
   - Update README with VM setup
   - Document new environment variables
   - Create troubleshooting guide

---

## 🎓 ADDITIONAL NOTES

### Why VM Instead of Improving Docker?
Docker is fundamentally designed for single-process apps. Adding systemd to Docker defeats its purpose and adds complexity. VMs are the right tool for multi-process environments.

### Performance Impact
- Docker: 100MB RAM per session
- VM: 1GB RAM per session
For 100 simultaneous sessions: Docker = 10GB, VM = 100GB. Most servers have 128GB+ RAM, so this is acceptable.

### Can Both Coexist?
Yes! The `backend` field lets us run Docker for simple projects and VM for full-stack projects. Frontend never knows the difference.

### Migration Strategy
1. Deploy with TERMINAL_BACKEND=docker (no change)
2. Test VM in staging (TERMINAL_BACKEND=vm)
3. Enable VM in production
4. Monitor for 1 week
5. Both backends continue working

---

## 🚀 FINAL CHECKLIST BEFORE STARTING

Before you begin implementation, verify:

- [ ] libvirt/QEMU installed and running
- [ ] Base Ubuntu image downloaded (via setup script)
- [ ] Directory structure created (/var/lib/apex/vms/*)
- [ ] User added to libvirt group
- [ ] Can run `virsh list` successfully
- [ ] Node.js dependencies installed (ssh2, get-port)
- [ ] Environment variables configured in .env
- [ ] Read GUIDE.md completely
- [ ] Understand existing Docker flow
- [ ] Have test project ready for testing

---

## 💡 IMPLEMENTATION TIPS

1. **Start small**: Get VM boot working first, then add features
2. **Test incrementally**: Test each function before moving to next
3. **Use existing patterns**: Follow socketService.js Docker patterns
4. **Log everything**: Add console.log for every major step
5. **Clean up always**: Every error path should cleanup resources
6. **Keep Docker working**: Never break existing Docker functionality
7. **Ask for help**: If stuck > 30 minutes, ask for guidance

---

**Ready?** Start with Phase 1: Create vmService.js!

Good luck! 🚀
