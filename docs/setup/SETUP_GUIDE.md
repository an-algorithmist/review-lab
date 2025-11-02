# APEX VM Terminal System - Setup Guide

## Overview

This guide will help you set up the VM-based terminal system for APEX. The VM backend replaces Docker containers with QEMU/KVM virtual machines, enabling multi-process execution (systemctl, background services, full-stack applications) while maintaining the exact same user experience.

## Table of Contents

1. [System Requirements](#system-requirements)
2. [Prerequisites Installation](#prerequisites-installation)
3. [VM Base Image Setup](#vm-base-image-setup)
4. [APEX Configuration](#apex-configuration)
5. [Testing & Verification](#testing--verification)
6. [Troubleshooting](#troubleshooting)
7. [Architecture Overview](#architecture-overview)

---

## System Requirements

### Hardware Requirements
- **CPU**: x86_64 processor with virtualization support (Intel VT-x or AMD-V)
- **RAM**: Minimum 8GB (16GB+ recommended for multiple concurrent VMs)
- **Storage**: 50GB+ available disk space
- **Network**: Internet connection for base image download

### Software Requirements
- **OS**: Ubuntu 20.04+, Debian 11+, or compatible Linux distribution
- **Kernel**: Linux kernel 4.20+ with KVM support
- **Node.js**: v16.x or higher
- **MongoDB**: v4.4 or higher

---

## Prerequisites Installation

### 1. Check CPU Virtualization Support

```bash
# Check if your CPU supports virtualization
egrep -c '(vmx|svm)' /proc/cpuinfo
# Output should be > 0

# Verify KVM kernel modules
lsmod | grep kvm
# Should show kvm_intel or kvm_amd
```

If no output, enable virtualization in BIOS/UEFI settings.

### 2. Install QEMU/KVM and LibVirt

```bash
# Update package list
sudo apt update

# Install virtualization packages
sudo apt install -y \
    qemu-kvm \
    libvirt-daemon-system \
    libvirt-clients \
    bridge-utils \
    virtinst \
    virt-manager \
    libguestfs-tools \
    genisoimage

# Verify installation
sudo systemctl status libvirtd
# Should show "active (running)"
```

### 3. Configure User Permissions

```bash
# Add your user to libvirt groups
sudo usermod -aG libvirt $(whoami)
sudo usermod -aG kvm $(whoami)

# Apply group changes (logout/login or run)
newgrp libvirt

# Verify permissions
groups
# Should include 'libvirt' and 'kvm'
```

### 4. Configure LibVirt Default Network

```bash
# Check if default network exists
sudo virsh net-list --all

# If not present, define it
sudo virsh net-define /usr/share/libvirt/networks/default.xml

# Start and autostart default network
sudo virsh net-start default
sudo virsh net-autostart default

# Verify network is active
sudo virsh net-list
# Should show 'default' with State: active
```

### 5. Install Node.js Dependencies

```bash
# Navigate to server directory
cd /path/to/APEX/server

# Install new dependencies for VM support
npm install ssh2 get-port uuid

# Verify installation
npm list ssh2 get-port uuid
```

---

## VM Base Image Setup

### 1. Run the Setup Script

The base image contains Ubuntu 22.04 with pre-installed development tools.

```bash
# Navigate to scripts directory
cd /path/to/APEX/server/scripts/vm

# Run setup script (requires root)
sudo ./setup-base-image.sh
```

**What the script does:**
- Downloads Ubuntu 22.04 Cloud Image (~700MB)
- Installs development tools: Node.js, Python, Java, Docker
- Installs frameworks: npm, pip, Maven, Gradle
- Installs utilities: Git, Vim, Nano, tmux, htop
- Creates `devuser` with sudo access
- Configures SSH and QEMU guest agent
- Saves to `/var/lib/apex/vms/base/ubuntu-22.04-base.qcow2`

**Estimated time:** 5-10 minutes depending on network speed.

### 2. Verify Base Image

```bash
# Check image exists
ls -lh /var/lib/apex/vms/base/ubuntu-22.04-base.qcow2

# Verify image integrity
qemu-img info /var/lib/apex/vms/base/ubuntu-22.04-base.qcow2
```

---

## APEX Configuration

### 1. Environment Variables

Create or update `server/.env` file:

```bash
# MongoDB Configuration
MONGO_URI=mongodb://localhost:27017/apex
# Or use MongoDB Atlas:
# MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/apex

# JWT Secret
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# Terminal Backend Selection
TERMINAL_BACKEND=vm

# VM Configuration (optional - defaults provided)
VM_BASE_IMAGE=/var/lib/apex/vms/base/ubuntu-22.04-base.qcow2
VM_MEMORY=2048
VM_CPUS=2
VM_DISK_SIZE=20G
VM_NETWORK=default
VM_PORT_RANGE_START=50000
VM_PORT_RANGE_END=60000

# Server Configuration
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:3000
```

### 2. Create Required Directories

```bash
# Create VM working directories
sudo mkdir -p /var/lib/apex/vms/{base,disks,keys,isos,logs}

# Set permissions
sudo chown -R $(whoami):libvirt /var/lib/apex/vms
sudo chmod -R 755 /var/lib/apex/vms

# Create uploads directory for project files
mkdir -p /path/to/APEX/uploads/extracted
```

### 3. Update Package.json Scripts (Optional)

Add helpful scripts to `server/package.json`:

```json
{
  "scripts": {
    "dev": "nodemon server.js",
    "start": "node server.js",
    "vm:setup": "sudo ./scripts/vm/setup-base-image.sh",
    "vm:list": "sudo virsh list --all",
    "vm:cleanup": "sudo virsh list --all | grep apex- | awk '{print $2}' | xargs -r sudo virsh destroy",
    "vm:clean-disks": "sudo rm -f /var/lib/apex/vms/disks/*.qcow2"
  }
}
```

---

## Testing & Verification

### 1. Test LibVirt Connection

```bash
# Test virsh connectivity
virsh -c qemu:///system list --all
# Should return empty list (no VMs yet)

# Check default network
virsh -c qemu:///system net-info default
# Should show active network with bridge
```

### 2. Test SSH Key Generation

```bash
# Test SSH key generation (used by VM service)
ssh-keygen -t rsa -b 2048 -f /tmp/test_key -N "" -C "test@apex"
ls -lh /tmp/test_key*
rm /tmp/test_key*
```

### 3. Start APEX Server

```bash
cd /path/to/APEX/server

# Start server in development mode
npm run dev

# Or production mode
npm start
```

Watch for startup logs:
```
[VM Config] Backend: vm
[VM Config] Base Image: /var/lib/apex/vms/base/ubuntu-22.04-base.qcow2
[VM Config] Memory: 2048MB, CPUs: 2
[VM Service] Initialized successfully
Server running on port 5000
```

### 4. Test Terminal Creation

**Via Frontend:**
1. Login as admin or student
2. Navigate to a project
3. Click "Launch Terminal"
4. Wait 30-60 seconds for VM boot
5. Terminal should connect and show prompt: `apex-terminal:/workspace$`

**Via API (curl):**
```bash
# Login and get token
TOKEN=$(curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}' \
  | jq -r '.token')

# Start terminal session
SESSION=$(curl -X POST http://localhost:5000/api/admin/terminal/PROJECT_ID/start \
  -H "Authorization: Bearer $TOKEN" \
  | jq -r '.data.sessionId')

echo "Session ID: $SESSION"

# Check VM status
sudo virsh list
# Should show VM with name like "apex-vm-SESSION_ID"
```

### 5. Test Terminal Functionality

In the web terminal, run:

```bash
# Check OS
cat /etc/os-release

# Check Node.js
node --version

# Check Python
python3 --version

# Check Java
java -version

# Test systemctl (Docker can't do this!)
sudo systemctl status ssh

# Create a simple web server
echo "console.log('Hello from VM!')" > test.js
node test.js

# Test port forwarding
npm install -g http-server
http-server -p 3000 &
# Access via Preview tab
```

### 6. Monitor VM Resources

```bash
# List running VMs
sudo virsh list

# Check VM details
sudo virsh dominfo apex-vm-SESSION_ID

# Monitor VM CPU/Memory
sudo virt-top

# Check network connections
sudo virsh net-dhcp-leases default

# View VM logs
sudo tail -f /var/lib/apex/vms/logs/SESSION_ID.log
```

---

## Troubleshooting

### Issue: "libvirtd is not running"

```bash
# Start libvirt service
sudo systemctl start libvirtd

# Enable autostart
sudo systemctl enable libvirtd

# Check status
sudo systemctl status libvirtd
```

### Issue: "Permission denied" when creating VM

```bash
# Verify user groups
groups
# Should include 'libvirt' and 'kvm'

# If not, add user and logout/login
sudo usermod -aG libvirt,kvm $(whoami)

# Force group refresh
newgrp libvirt

# Check virsh permissions
virsh -c qemu:///system list
# Should work without sudo
```

### Issue: "Default network not found"

```bash
# Define default network
sudo virsh net-define /usr/share/libvirt/networks/default.xml

# Start network
sudo virsh net-start default
sudo virsh net-autostart default

# Verify
sudo virsh net-list --all
```

### Issue: "Base image not found"

```bash
# Check if image exists
ls -lh /var/lib/apex/vms/base/ubuntu-22.04-base.qcow2

# If missing, run setup script again
cd /path/to/APEX/server/scripts/vm
sudo ./setup-base-image.sh

# Or specify custom path in .env
VM_BASE_IMAGE=/your/custom/path/base.qcow2
```

### Issue: "VM boot timeout"

```bash
# Check if qemu-guest-agent is installed in base image
sudo virt-customize -a /var/lib/apex/vms/base/ubuntu-22.04-base.qcow2 \
  --install qemu-guest-agent \
  --run-command 'systemctl enable qemu-guest-agent'

# Increase timeout in vm-config.js
# Edit server/config/vm-config.js:
# vmBoot: 120000 (increase from 60000 to 120000ms)
```

### Issue: "SSH connection failed"

```bash
# Check SSH keys
ls -lh /var/lib/apex/vms/keys/
# Should show .pub and private key files

# Verify key permissions
chmod 600 /var/lib/apex/vms/keys/*_id_rsa
chmod 644 /var/lib/apex/vms/keys/*_id_rsa.pub

# Test SSH manually (after VM starts)
VM_IP=$(sudo virsh domifaddr apex-vm-SESSION_ID | grep ipv4 | awk '{print $4}' | cut -d'/' -f1)
ssh -i /var/lib/apex/vms/keys/SESSION_ID_id_rsa devuser@$VM_IP
```

### Issue: "Port already in use"

```bash
# Check port usage
sudo netstat -tlnp | grep 50000

# Adjust port range in .env
VM_PORT_RANGE_START=55000
VM_PORT_RANGE_END=65000

# Or kill conflicting process
sudo kill -9 PID
```

### Issue: Orphaned VMs after crash

```bash
# List all VMs
sudo virsh list --all

# Destroy and undefine orphaned VMs
sudo virsh destroy apex-vm-OLD_SESSION_ID
sudo virsh undefine apex-vm-OLD_SESSION_ID

# Clean up disk files
sudo rm -f /var/lib/apex/vms/disks/apex-vm-OLD_SESSION_ID.qcow2

# Clean up ISOs
sudo rm -f /var/lib/apex/vms/isos/apex-vm-OLD_SESSION_ID-cloud-init.iso

# Clean up SSH keys
sudo rm -f /var/lib/apex/vms/keys/OLD_SESSION_ID*
```

### Issue: High disk usage

```bash
# Check disk usage
du -sh /var/lib/apex/vms/*

# Clean up old session files
find /var/lib/apex/vms/disks -name "*.qcow2" -mtime +7 -delete
find /var/lib/apex/vms/isos -name "*.iso" -mtime +7 -delete
find /var/lib/apex/vms/keys -name "*_id_rsa*" -mtime +7 -delete

# Compact qcow2 images (if needed)
sudo qemu-img convert -O qcow2 old.qcow2 new.qcow2
```

### Issue: VM performance issues

```bash
# Check host resources
htop

# Adjust VM resources in .env
VM_MEMORY=4096  # Increase to 4GB
VM_CPUS=4       # Increase to 4 CPUs

# Check VM CPU usage
sudo virt-top

# Limit concurrent VMs
# Edit server/config/vm-config.js:
# Add: maxConcurrentVMs: 5
```

### Debug Mode

Enable verbose logging:

```bash
# Add to server/.env
DEBUG=vm:*,ssh:*

# Or set in code (server/config/vm-config.js)
module.exports = {
  ...existing,
  debug: true
}

# Check logs
tail -f /var/lib/apex/vms/logs/vm-service.log
```

---

## Architecture Overview

### Component Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                        APEX Frontend                         │
│                   (React + Socket.IO Client)                 │
└────────────────────────┬────────────────────────────────────┘
                         │ WebSocket (terminal I/O)
                         ↓
┌─────────────────────────────────────────────────────────────┐
│                      APEX Backend Server                      │
│                     (Node.js + Express)                       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ Socket.IO    │  │ VM Service   │  │ Port Proxy   │      │
│  │ Handler      │→ │ (SSH Shell)  │→ │ (TCP Forward)│      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└────────────────────────┬────────────────────────────────────┘
                         │ SSH (port 22)
                         │ TCP Proxy (ports 50000-60000)
                         ↓
┌─────────────────────────────────────────────────────────────┐
│                    LibVirt / QEMU-KVM                        │
│  ┌────────────────────────────────────────────────────┐     │
│  │              Ubuntu 22.04 VM (2GB RAM, 2 CPU)      │     │
│  │                                                     │     │
│  │  ┌─────────────┐  ┌─────────────┐  ┌──────────┐  │     │
│  │  │ Bash Shell  │  │  Node.js    │  │  Python  │  │     │
│  │  │   (PTY)     │  │  Express    │  │  Flask   │  │     │
│  │  └─────────────┘  └─────────────┘  └──────────┘  │     │
│  │                                                     │     │
│  │  ┌──────────────────────────────────────────────┐ │     │
│  │  │  /workspace (virtiofs shared folder)         │ │     │
│  │  │  - Project files from uploads/extracted/     │ │     │
│  │  └──────────────────────────────────────────────┘ │     │
│  └────────────────────────────────────────────────────┘     │
└─────────────────────────────────────────────────────────────┘
```

### Data Flow

**Terminal Session Creation:**
1. User clicks "Launch Terminal" → Frontend sends API request
2. Backend checks `TERMINAL_BACKEND` env var → Selects VM service
3. VM service generates SSH keypair (RSA 2048-bit)
4. Creates COW disk from base image (instant copy)
5. Generates cloud-init ISO with keypair and user config
6. Creates libvirt XML definition (2GB RAM, 2 CPUs, virtio devices)
7. Boots VM via `virsh define` + `virsh start`
8. Waits for IP via qemu-guest-agent (max 60s)
9. Tests SSH connection with private key
10. Sets up TCP proxies for preview ports (3000, 5173, 8080, etc.)
11. Saves TerminalSession to MongoDB with backend='vm'
12. Returns sessionId to frontend

**Terminal I/O:**
1. Frontend connects via WebSocket: `socket.emit('join-terminal', {sessionId, instanceId})`
2. Backend retrieves SSH connection from pool
3. Opens SSH shell channel: `conn.shell({term: 'xterm-256color', cols: 80, rows: 24})`
4. Pipes SSH stream data → Socket: `stream.on('data') → socket.emit('output')`
5. Pipes Socket input → SSH stream: `socket.on('terminal-input') → stream.write()`
6. Handles resize: `socket.on('resize') → stream.setWindow(rows, cols)`

**Port Forwarding (Preview Tab):**
1. VM runs web server on port 3000
2. Port proxy service creates TCP server on host port (e.g., 52341)
3. Proxies localhost:52341 → VM_IP:3000 bidirectionally
4. Frontend accesses http://localhost:52341
5. User sees their app running in VM

**Session Termination:**
1. User clicks "Close Terminal" or last tab closes
2. Backend closes SSH shell channel
3. Cleans up TCP proxy servers
4. Shuts down VM: `virsh shutdown` → `virsh destroy` → `virsh undefine`
5. Deletes COW disk, ISO, SSH keys, XML files
6. Updates TerminalSession: status='terminated', endTime=now

### File Structure

```
/var/lib/apex/vms/
├── base/
│   └── ubuntu-22.04-base.qcow2          # Base image (shared, read-only)
├── disks/
│   ├── apex-vm-SESSION1.qcow2           # COW disk (per session)
│   └── apex-vm-SESSION2.qcow2
├── keys/
│   ├── SESSION1_id_rsa                  # Private key (per session)
│   ├── SESSION1_id_rsa.pub              # Public key
│   ├── SESSION2_id_rsa
│   └── SESSION2_id_rsa.pub
├── isos/
│   ├── apex-vm-SESSION1-cloud-init.iso  # Cloud-init (per session)
│   └── apex-vm-SESSION2-cloud-init.iso
└── logs/
    ├── SESSION1.log                      # VM logs (per session)
    └── SESSION2.log
```

### Key Technologies

- **QEMU/KVM**: Hardware virtualization hypervisor
- **LibVirt**: VM lifecycle management API
- **Cloud-Init**: VM provisioning and user setup
- **SSH2 (Node.js)**: Terminal shell communication via SSH
- **COW (Copy-on-Write)**: Instant VM disk creation from base
- **VirtioFS**: High-performance folder sharing (host ↔ VM)
- **TCP Proxy**: Port forwarding for preview tabs
- **PTY (Pseudo-TTY)**: Terminal emulation in SSH shell

---

## Production Considerations

### Security

1. **Isolate VMs**: Use separate libvirt network for VMs
2. **Firewall**: Restrict VM outbound traffic if needed
3. **SSH Keys**: Rotate keys periodically, use ed25519 instead of RSA
4. **Resource Limits**: Set CPU and memory quotas per user
5. **Audit Logging**: Log all VM creation/termination events

### Performance

1. **Resource Allocation**:
   - Development: 2GB RAM, 2 CPUs per VM
   - Production: 4GB RAM, 4 CPUs per VM
   
2. **Concurrent VMs**:
   - Calculate: `(Total RAM - 4GB) / VM_MEMORY`
   - Example: 32GB host → (32-4)/2 = 14 concurrent VMs

3. **Storage**:
   - Use SSD for `/var/lib/apex/vms/disks/`
   - Enable qcow2 compression: `qemu-img create -o compression_type=zstd`

4. **Network**:
   - Use virtio network drivers (already configured)
   - Consider SR-IOV for high-throughput scenarios

### Monitoring

```bash
# Monitor all VMs
watch -n 5 'sudo virsh list && sudo virsh net-dhcp-leases default'

# Check resource usage
virt-top

# Database monitoring
mongo
> use apex
> db.terminalsessions.find({status: 'active'}).count()

# Cleanup script (cron job)
0 2 * * * /path/to/APEX/server/scripts/vm/cleanup-orphaned-vms.sh
```

---

## Switching Between Docker and VM

You can switch backends without code changes:

```bash
# Use Docker backend
TERMINAL_BACKEND=docker

# Use VM backend
TERMINAL_BACKEND=vm

# Restart server to apply
```

Both backends are fully compatible with the same frontend!

---

## Support & Resources

- **LibVirt Documentation**: https://libvirt.org/docs.html
- **QEMU Documentation**: https://www.qemu.org/docs/master/
- **Cloud-Init Examples**: https://cloudinit.readthedocs.io/
- **SSH2 Node.js**: https://github.com/mscdex/ssh2

For issues, check:
1. Server logs: `server/logs/`
2. VM logs: `/var/lib/apex/vms/logs/`
3. LibVirt logs: `sudo journalctl -u libvirtd`
4. QEMU logs: `/var/log/libvirt/qemu/`

---

## Quick Reference Commands

```bash
# VM Management
virsh list                              # List running VMs
virsh destroy VM_NAME                   # Force stop VM
virsh undefine VM_NAME                  # Delete VM definition
virsh dominfo VM_NAME                   # VM details
virsh console VM_NAME                   # Connect to VM console

# Network Management
virsh net-list                          # List networks
virsh net-dhcp-leases default           # Show DHCP leases (VM IPs)
virsh net-info default                  # Network details

# Storage Management
qemu-img info FILE.qcow2                # Image info
qemu-img check FILE.qcow2               # Verify image integrity
qemu-img convert -O qcow2 IN OUT        # Convert/compact image

# Debugging
virsh qemu-agent-command VM '{"execute":"guest-ping"}'  # Test guest agent
ssh -vvv -i KEY devuser@VM_IP                            # Debug SSH
sudo tcpdump -i virbr0                                   # Monitor VM network
```

---

**Setup Complete! 🎉**

Your APEX VM terminal system is now ready. Launch a terminal session and enjoy the power of full VMs with the simplicity of containers!
