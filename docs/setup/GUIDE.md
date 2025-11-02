# APEX VM Terminal System - Simplified Implementation Guide

## 📋 Problem Statement

**Current Limitation**: Docker containers run as single processes, making it impossible to:
- Run multiple servers simultaneously (frontend + backend + database)
- Use system services (MongoDB via systemctl)
- Execute background jobs and cron tasks
- Simulate real production environments

**Solution**: Replace Docker containers with lightweight VMs that support full multi-process execution while maintaining the exact same user experience.

---

## 🎯 Core Objectives

1. ✅ **Zero Frontend Changes** - Students/reviewers see no difference
2. ✅ **Multi-Process Support** - Run full-stack apps (React + Express + MongoDB)
3. ✅ **Same Terminal UX** - Multiple tabs, same commands, same feel
4. ✅ **Live File Sync** - Editor changes instantly visible in VM
5. ✅ **Preview Works** - View running apps at localhost URLs

---

## 🏗️ Simple Architecture

### Current System (Docker)
```
Frontend → WebSocket → Server → Docker Container
                                    ↓
                         Project Files (bind mount)
                                    ↓
                         Single Process (bash)
```

### New System (VM)
```
Frontend → WebSocket → Server → Lightweight VM
                                    ↓
                         Project Files (shared folder)
                                    ↓
                         Multiple Processes (systemd)
```

**Key Insight**: We're just swapping the backend execution environment. Everything else stays the same!

---

## 🛠️ Technology Choices (Simple Stack)

### 1. VM Platform: **QEMU/KVM**
- **Why**: Native Linux virtualization, fast, well-supported
- **Alternative**: None needed, this is the standard

### 2. Base Image: **Ubuntu 22.04 Cloud Image**
- **Why**: Pre-configured, minimal (~500MB), cloud-init ready
- **Download**: `ubuntu-22.04-server-cloudimg-amd64.img`

### 3. Terminal Connection: **SSH**
- **Why**: Standard, secure, supports multiple sessions
- **Library**: `ssh2` (Node.js)

### 4. Folder Sharing: **virtiofs**
- **Why**: Fast, built-in, hot-pluggable
- **Fallback**: SSHFS if virtiofs unavailable

### 5. Preview Ports: **TCP Proxy**
- **Why**: Simple port forwarding, works with any framework
- **Implementation**: Node.js `net` module

---

## 📦 What We'll Build

### New Files (Only 4 Core Files)
```
server/
├── services/
│   ├── vmService.js           ← VM lifecycle (start/stop/manage)
│   └── portProxy.js           ← TCP proxy for preview
├── scripts/
│   └── vm/
│       └── setup-base-vm.sh   ← One-time VM image setup
└── config/
    └── vm-config.js           ← VM settings (memory, CPU, etc.)
```

### Modified Files (3 Files)
```
server/
├── models/
│   └── TerminalSession.js     ← Add VM fields (vmId, sshKey, etc.)
├── services/
│   └── socketService.js       ← Add SSH channel support
└── routes/
    └── terminalRoutes.js      ← Switch Docker → VM
```

**That's it!** 7 files total to implement the entire system.

---

## 🔄 How It Works (Step-by-Step)

### Part 1: Starting a Terminal Session

**User Action**: Student opens IDE → clicks Terminal tab

**Backend Flow**:
```
1. POST /api/terminal/:projectId/start
   ↓
2. vmService.startVM()
   ├── Create VM disk (instant copy-on-write)
   ├── Generate SSH key for this session
   ├── Boot VM with project folder shared
   ├── Wait for VM to get IP (5-10 seconds)
   └── Connect via SSH
   ↓
3. Save to database:
   {
     backend: 'vm',
     vmId: 'apex-vm-abc123',
     vmIp: '192.168.122.45',
     sshKey: '/path/to/session.key',
     projectFolder: '/workspace'
   }
   ↓
4. Return sessionId to frontend
```

### Part 2: Creating Terminal Tabs

**User Action**: Clicks "New Terminal" button

**Backend Flow**:
```
1. Frontend: socket.connect('/terminal', { sessionId, instanceId })
   ↓
2. socketService.js:
   ├── Get existing SSH connection to VM
   ├── Open new shell channel: conn.shell()
   ├── Wire channel.on('data') → socket.emit('output')
   └── Wire socket.on('input') → channel.write()
   ↓
3. Store in Map: instanceId → { socket, channel }
```

**Key Insight**: One SSH connection, multiple channels = multiple terminal tabs!

### Part 3: File Editing

**User Action**: Edits file in Monaco editor

**Backend Flow**:
```
1. PUT /api/projects/:id/files/:path
   ↓
2. Save to: uploads/extracted/<projectId>/src/App.js
   ↓
3. virtiofs automatically syncs to VM
   ↓
4. VM sees change at: /workspace/src/App.js
```

**No extra code needed!** virtiofs handles sync automatically.

### Part 4: Preview

**User Action**: Runs `npm run dev` in terminal, switches to Preview tab

**Backend Flow**:
```
1. In VM: npm run dev → Server starts on port 5173
   ↓
2. TCP Proxy on host: localhost:54321 → 192.168.122.45:5173
   ↓
3. GET /api/terminal/:sessionId/ports
   Returns: { '5173': '54321' }
   ↓
4. Frontend: <iframe src="http://localhost:54321" />
```

---

## 💾 Database Schema Changes

### Before (Docker)
```javascript
{
  _id: sessionId,
  containerId: 'docker123',
  status: 'active'
}
```

### After (VM + Docker Support)
```javascript
{
  _id: sessionId,
  backend: 'vm',           // NEW: 'docker' or 'vm'
  
  // Docker fields (only if backend='docker')
  containerId: 'docker123',
  
  // VM fields (only if backend='vm')
  vmId: 'apex-vm-abc123',  // NEW
  vmIp: '192.168.122.45',  // NEW
  sshKey: '/path/key',     // NEW
  proxies: {               // NEW: { vmPort → hostPort }
    '5173': 54321,
    '3000': 54322
  },
  
  status: 'active'
}
```

---

## 🚀 Implementation Plan (4 Weeks)

### Week 1: Foundation
**Goal**: Boot a VM and SSH into it

**Tasks**:
1. Install libvirt/QEMU on server: `apt install qemu-kvm libvirt-daemon`
2. Download Ubuntu cloud image
3. Write `vmService.js`:
   - `startVM()`: Boot VM with cloud-init
   - `getVMIp()`: Wait for IP address
   - `connectSSH()`: Establish SSH connection
4. Test: Boot VM, SSH manually with generated key

**Success Criteria**: Can boot VM and run `ssh devuser@<vm-ip>` successfully

### Week 2: Terminal Integration
**Goal**: Connect frontend terminal to VM shell

**Tasks**:
1. Modify `socketService.js`:
   - Add `setupSSHChannel()` function
   - Wire SSH stream to socket
2. Test single terminal tab
3. Test multiple terminal tabs
4. Test special keys (Ctrl+C, resize)

**Success Criteria**: Can open IDE terminal, create tabs, run commands, see output

### Week 3: File Sharing
**Goal**: Project files visible in VM

**Tasks**:
1. Configure virtiofs in VM XML
2. Test file changes: Edit in Monaco → See in VM
3. Add fallback to SSHFS if virtiofs fails
4. Test with real project (React app)

**Success Criteria**: Edit `App.js` in IDE, run `cat App.js` in terminal, see changes

### Week 4: Preview & Polish
**Goal**: View running apps in Preview tab

**Tasks**:
1. Write `portProxy.js`: TCP forwarding
2. Add `GET /ports` endpoint
3. Test Vite dev server preview
4. Test cleanup (VM shutdown, key deletion)
5. Write setup documentation

**Success Criteria**: Run `npm run dev` in terminal, see app in Preview tab

---

## 📝 Code Examples (Simplified)

### 1. Starting a VM (vmService.js)

```javascript
const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);

async function startVM(projectId) {
  // 1. Create session ID
  const sessionId = generateId();
  
  // 2. Create VM disk (copy-on-write, instant)
  await execPromise(`
    qemu-img create -f qcow2 
    -F qcow2 
    -b /path/to/base-image.qcow2 
    /vms/${sessionId}.qcow2
  `);
  
  // 3. Generate SSH key
  await execPromise(`ssh-keygen -t rsa -f /keys/${sessionId}.key -N ""`);
  
  // 4. Create cloud-init config
  const cloudInit = {
    users: [{
      name: 'devuser',
      ssh_authorized_keys: [readPublicKey(`/keys/${sessionId}.key.pub`)]
    }]
  };
  writeCloudInitISO(sessionId, cloudInit);
  
  // 5. Start VM
  await execPromise(`
    virsh create /path/to/vm-${sessionId}.xml
  `);
  
  // 6. Wait for IP
  const vmIp = await waitForIP(sessionId, 30); // 30s timeout
  
  // 7. Test SSH
  await testSSH(vmIp, `/keys/${sessionId}.key`);
  
  return { sessionId, vmIp };
}
```

### 2. SSH Channel for Terminal (socketService.js)

```javascript
const ssh2 = require('ssh2');

// Store one SSH connection per session
const sshConnections = new Map();

async function setupSSHChannel(socket, sessionId, instanceId) {
  // Get or create SSH connection
  let conn = sshConnections.get(sessionId);
  if (!conn) {
    const session = await TerminalSession.findById(sessionId);
    conn = new ssh2.Client();
    await new Promise((resolve, reject) => {
      conn.on('ready', resolve);
      conn.on('error', reject);
      conn.connect({
        host: session.vmIp,
        username: 'devuser',
        privateKey: fs.readFileSync(session.sshKey)
      });
    });
    sshConnections.set(sessionId, conn);
  }
  
  // Open shell channel
  conn.shell({ term: 'xterm-256color', cols: 80, rows: 24 }, (err, channel) => {
    // Disable echo
    channel.write('stty -echo\n');
    
    // VM → Frontend
    channel.on('data', (data) => {
      socket.emit('output', data.toString());
    });
    
    // Frontend → VM
    socket.on('terminal-input', (data) => {
      channel.write(data);
    });
    
    // Resize
    socket.on('resize', ({ rows, cols }) => {
      channel.setWindow(rows, cols);
    });
  });
}
```

### 3. Port Proxy (portProxy.js)

```javascript
const net = require('net');

async function createProxy(vmIp, vmPort) {
  const hostPort = await getAvailablePort(); // Random free port
  
  const server = net.createServer((clientSocket) => {
    // Connect to VM
    const vmSocket = net.connect(vmPort, vmIp);
    
    // Pipe bidirectionally
    clientSocket.pipe(vmSocket);
    vmSocket.pipe(clientSocket);
  });
  
  server.listen(hostPort, 'localhost');
  
  return hostPort;
}
```

---

## 🔧 Configuration (Simple .env)

```bash
# Choose backend
TERMINAL_BACKEND=vm              # or 'docker'

# VM Settings
VM_BASE_IMAGE=/path/to/base-image.qcow2
VM_MEMORY=2048                   # MB
VM_CPUS=2
VM_DISK_SIZE=20                  # GB

# Paths
VM_DISKS_PATH=/var/lib/apex/vms/disks
VM_KEYS_PATH=/var/lib/apex/vms/keys
```

---

## 🎬 Migration Strategy (Zero Downtime)

### Phase 1: Deploy (No Impact)
```bash
# 1. Deploy VM service alongside Docker service
git pull
npm install
pm2 restart apex-server

# 2. Backend defaults to Docker (existing behavior)
TERMINAL_BACKEND=docker  # Keep this for now
```

### Phase 2: Test (Staging Only)
```bash
# 3. Test VM backend in staging environment
TERMINAL_BACKEND=vm      # Only in staging
```

### Phase 3: Gradual Rollout (Safe)
```bash
# 4. Enable for 10% of users (feature flag)
# 5. Monitor for 24 hours
# 6. Increase to 50%
# 7. Monitor for 24 hours
# 8. Enable for 100%
```

### Phase 4: Cleanup (After 1 Week)
```bash
# 9. All sessions now use VMs
# 10. Old Docker sessions expired naturally
# 11. Remove Docker service code (optional)
```

---

## ✅ Testing Checklist

### Basic Functionality
- [ ] Start terminal session (VM boots in <10s)
- [ ] Open terminal tab, see prompt
- [ ] Type commands, see output
- [ ] Create second tab, run different command
- [ ] Edit file in Monaco, see change in terminal
- [ ] Run `ls`, see edited file

### Multi-Process (The Point!)
```bash
# Terminal 1
sudo systemctl start mongodb
sudo systemctl status mongodb  # Should show 'active'

# Terminal 2
npm run backend  # Express server on port 3001

# Terminal 3  
npm run frontend  # Vite on port 5173

# Terminal 4
npm test  # Tests pass while servers run
```

### Preview
- [ ] Run `npm run dev`
- [ ] Switch to Preview tab
- [ ] Select port 5173
- [ ] See Vite app running
- [ ] Edit component, see hot reload

### Cleanup
- [ ] Close terminal tabs (VM stays running)
- [ ] Close IDE (VM shuts down gracefully)
- [ ] Verify: `virsh list` shows no VMs
- [ ] Verify: SSH keys deleted

---

## 🔍 Debugging Guide

### VM Won't Boot
```bash
# Check VM status
virsh list --all
virsh dominfo apex-vm-<sessionId>

# View console
virsh console apex-vm-<sessionId>

# Check logs
tail -f /var/log/libvirt/qemu/apex-vm-<sessionId>.log
```

### Can't SSH to VM
```bash
# Test manually
ssh -i /keys/<sessionId>.key devuser@<vm-ip>

# Check if SSH is running in VM
virsh domifaddr apex-vm-<sessionId>  # Get IP
ping <vm-ip>  # Test connectivity
```

### Files Not Syncing
```bash
# Inside VM
ssh devuser@<vm-ip>
ls -la /workspace  # Should see project files

# Check virtiofs mount
mount | grep workspace
```

### Preview Not Working
```bash
# Test proxy manually
curl http://localhost:<host-port>

# Check if app is running in VM
ssh devuser@<vm-ip> 'netstat -tlnp | grep 5173'
```

---

## 🎯 Success Metrics

### Performance
- ⏱️ VM boot time: **< 10 seconds**
- ⚡ Terminal latency: **< 50ms**
- 📁 File sync delay: **< 100ms**
- 🌐 Preview load time: **Same as Docker**

### Reliability
- ✅ Cleanup success rate: **100%** (no orphaned VMs)
- 🔄 Uptime: **Same as current system**
- 💾 Memory per session: **~1GB** (vs ~100MB Docker)

### User Experience
- 👥 **Zero complaints** about new system
- 📈 **Increased usage** of full-stack projects
- ⭐ **Positive feedback** on systemctl working

---

## 🚨 Rollback Plan (If Needed)

### Immediate Rollback (< 1 Minute)
```bash
# 1. Change environment variable
export TERMINAL_BACKEND=docker

# 2. Restart server
pm2 restart apex-server

# 3. Done! All new sessions use Docker again
```

### Cleanup VMs
```bash
# 4. Stop all running VMs
virsh list --name | xargs -I {} virsh destroy {}

# 5. Delete VM disks
rm -rf /var/lib/apex/vms/disks/*
rm -rf /var/lib/apex/vms/keys/*
```

---

## 📚 Key Advantages (Why Bother?)

### For Students
- ✅ **Run real full-stack apps** (React + Express + MongoDB)
- ✅ **Learn production skills** (systemctl, services, logs)
- ✅ **Debug like pros** (multiple terminals for different processes)
- ✅ **No weird workarounds** (everything just works)

### For Reviewers
- ✅ **See complete projects** (not just frontend OR backend)
- ✅ **Test like production** (multiple services running)
- ✅ **Better feedback** (can review architecture, not just code)

### For Platform
- ✅ **Differentiation** (most code review platforms can't do this)
- ✅ **Higher engagement** (students build better projects)
- ✅ **Future-proof** (VMs can run anything)

---

## 🤔 FAQ

### Q: Why not just improve Docker?
**A**: Docker is designed for single-process apps. Adding systemd to Docker defeats its purpose and adds complexity. VMs are the right tool for multi-process needs.

### Q: Won't VMs be slow?
**A**: Modern VMs (KVM) have ~5% overhead. Boot time is 5-10s with our optimized setup. Once running, performance is nearly native.

### Q: What about cost (memory)?
**A**: Docker: 100MB/session. VM: 1GB/session. For 100 simultaneous sessions:
- Docker: 10GB
- VM: 100GB

Most servers have 128GB+ RAM, so this is fine. We can also add VM pooling to optimize.

### Q: Can we run both Docker and VM?
**A**: Yes! The `backend` field in TerminalSession lets us support both. Docker for simple apps, VM for full-stack. User sees no difference.

### Q: What if virtiofs doesn't work?
**A**: We have SSHFS as fallback. Performance is slightly lower (60% vs 90% of native) but still usable. Code automatically tries virtiofs first, falls back to SSHFS.

---

## 🎓 Learning Resources

### For Developers
- [libvirt Documentation](https://libvirt.org/docs.html)
- [cloud-init Examples](https://cloudinit.readthedocs.io/)
- [ssh2 Node.js Library](https://github.com/mscdex/ssh2)

### For System Admins
- [KVM Installation Guide](https://help.ubuntu.com/community/KVM/Installation)
- [virtiofs Setup](https://libvirt.org/kbase/virtiofs.html)

---

## 📞 Support

### Issues? Try This Order:
1. Check this guide's debugging section
2. Check logs: `/var/log/libvirt/qemu/*.log`
3. Ask in team Slack: #apex-dev
4. Create GitHub issue with logs

---

## ✨ Summary (TL;DR)

**Problem**: Docker can't run multiple processes (systemd, services)  
**Solution**: Use VMs instead (fast, full Linux, same UX)  
**Implementation**: 7 files, 4 weeks, simple architecture  
**Result**: Students can run real full-stack apps!

**Key Insight**: We're not changing how users interact with terminals. We're just making the backend powerful enough to run anything.

---

**Ready to Start?** Begin with Week 1: Boot your first VM! 🚀

---

*Last Updated*: 2025-11-02  
*Version*: 1.0 - Simplified  
*Status*: Ready for Implementation
