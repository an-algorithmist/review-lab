const env = require('./env');

module.exports = {
  backend: 'vm',
  vm: {
    memory: env.vm.memoryMb,
    cpus: env.vm.cpus,
    diskSize: env.vm.diskSizeGb,
    maxVMsPerUser: env.vm.maxPerUser,
    idleTimeout: env.vm.idleTimeoutMinutes
  },
  paths: {
    baseImage: env.vm.baseImage,
    disks: env.vm.disksPath,
    keys: env.vm.keysPath,
    isos: env.vm.isosPath,
    logs: env.vm.logsPath
  },
  network: {
    libvirtNetwork: env.vm.libvirtNetwork
  },
  timeouts: {
    vmBoot: env.vm.bootTimeoutSeconds,
    sshConnect: env.vm.sshTimeoutSeconds,
    vmShutdown: env.vm.shutdownTimeoutSeconds,
    ipWait: env.vm.ipWaitTimeoutSeconds
  },
  libvirt: {
    uri: env.vm.libvirtUri
  },
  previewPorts: env.vm.previewPorts,
  ssh: {
    username: 'devuser',
    keyType: 'rsa',
    keyBits: 2048
  }
};
