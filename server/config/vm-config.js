/**
 * VM Terminal System Configuration
 * Centralized configuration for VM-based terminal backend
 */

// Debug: Log what we're getting from env
console.log('[VM Config Debug] TERMINAL_BACKEND from process.env:', process.env.TERMINAL_BACKEND);

module.exports = {
  // Backend selection - 'docker' or 'vm'
  backend: process.env.TERMINAL_BACKEND || 'docker',
  
  // VM resource limits
  vm: {
    memory: parseInt(process.env.VM_MEMORY_MB) || 2048,
    cpus: parseInt(process.env.VM_CPUS) || 2,
    diskSize: parseInt(process.env.VM_DISK_GB) || 40, // Increased from 20GB to 40GB
    maxVMsPerUser: parseInt(process.env.MAX_VMS_PER_USER) || 3,
    idleTimeout: parseInt(process.env.VM_IDLE_TIMEOUT_HOURS) || 4
  },
  
  // Paths - all VM-related files stored here
  paths: {
    baseImage: process.env.VM_BASE_IMAGE || '/var/lib/apex/vms/base/ubuntu-22.04.qcow2',
    disks: process.env.VM_DISKS_PATH || '/var/lib/apex/vms/disks',
    keys: process.env.VM_KEYS_PATH || '/var/lib/apex/vms/keys',
    isos: process.env.VM_ISOS_PATH || '/var/lib/apex/vms/isos',
    logs: process.env.VM_LOGS_PATH || '/var/lib/apex/vms/logs'
  },
  
  // Network configuration
  network: {
    libvirtNetwork: process.env.LIBVIRT_NETWORK || 'default',
    portRangeStart: parseInt(process.env.PORT_RANGE_START) || 50000,
    portRangeEnd: parseInt(process.env.PORT_RANGE_END) || 60000
  },
  
  // Timeouts in seconds
  timeouts: {
    vmBoot: parseInt(process.env.VM_BOOT_TIMEOUT) || 60,
    sshConnect: parseInt(process.env.SSH_CONNECT_TIMEOUT) || 30,
    vmShutdown: parseInt(process.env.VM_SHUTDOWN_TIMEOUT) || 10,
    ipWait: parseInt(process.env.VM_IP_WAIT_TIMEOUT) || 60
  },
  
  // libvirt configuration
  libvirt: {
    uri: process.env.LIBVIRT_URI || 'qemu:///system'
  },
  
  // Common ports to expose for preview
  previewPorts: [5173, 3000, 3001, 8000, 8080, 4200, 5000],
  
  // SSH configuration
  ssh: {
    username: 'devuser',
    keyType: 'rsa',
    keyBits: 2048
  }
};
