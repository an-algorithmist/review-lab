const { execFile } = require('node:child_process');
const fs = require('node:fs').promises;
const fsSync = require('node:fs');
const path = require('node:path');
const { promisify } = require('node:util');
const { Client } = require('ssh2');
const { randomUUID } = require('node:crypto');
const env = require('../config/env');
const vmConfig = require('../config/vm-config');
const TerminalSession = require('../models/TerminalSession');
const Project = require('../models/Project');
const { activeKeyFor, assertProjectAccess, ownerId } = require('./vmSessionPolicy');
const {
  ensureProjectWorkspace,
  getProjectWorkspacePath,
  validateArchiveEntry,
} = require('./projectWorkspaceService');

const execFileAsync = promisify(execFile);
const sshConnections = new Map();
const sshConnectionPromises = new Map();
const NONTERMINAL_STATES = ['starting', 'active', 'idle', 'stopping', 'cleanup_failed'];
const TERMINAL_STATES = ['terminated', 'failed'];
const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
let capacityQueue = Promise.resolve();

function serviceError(message, statusCode = 500, code) {
  const error = new Error(message);
  error.statusCode = statusCode;
  if (code) error.code = code;
  return error;
}

function getVMDomainName(sessionId) {
  return `apex-vm-${sessionId}`;
}

function getResourcePaths(sessionId) {
  const id = String(sessionId);
  return {
    disk: path.join(env.vm.disksPath, `${id}.qcow2`),
    domainXml: path.join(env.vm.disksPath, `${id}.xml`),
    cloudInitIso: path.join(env.vm.isosPath, `${id}.iso`),
    cloudInitDirectory: path.join(env.vm.isosPath, id),
    privateKey: path.join(env.vm.keysPath, id),
    publicKey: path.join(env.vm.keysPath, `${id}.pub`),
    virtiofsXml: path.join(env.vm.disksPath, `${id}-fs.xml`),
  };
}

function getWorkspacePath(projectId) {
  return getProjectWorkspacePath(projectId);
}

async function runFile(command, args, options = {}) {
  return execFileAsync(command, args, {
    maxBuffer: 4 * 1024 * 1024,
    timeout: env.vm.commandTimeoutSeconds * 1000,
    ...options,
  });
}

async function runVirsh(args) {
  return runFile('virsh', ['-c', env.vm.libvirtUri, ...args]);
}

async function getDomainState(vmDomain) {
  if (!vmDomain) return false;
  try {
    const { stdout } = await runVirsh(['domstate', vmDomain]);
    return stdout.trim().toLowerCase();
  } catch (error) {
    const detail = `${error.message || ''} ${error.stderr || ''}`.toLowerCase();
    if (detail.includes('failed to get domain') || detail.includes('domain not found')) return 'not found';
    throw serviceError(`Unable to query libvirt: ${error.message}`, 503, 'LIBVIRT_UNAVAILABLE');
  }
}

async function isDomainRunning(vmDomain) {
  return (await getDomainState(vmDomain)) === 'running';
}

async function generateSSHKeyPair(sessionId, resourcePaths) {
  await fs.mkdir(env.vm.keysPath, { recursive: true });
  await runFile('ssh-keygen', [
    '-q', '-t', vmConfig.ssh.keyType, '-b', String(vmConfig.ssh.keyBits),
    '-f', resourcePaths.privateKey, '-N', '', '-C', `apex-vm-${sessionId}`,
  ]);
  await fs.chmod(resourcePaths.privateKey, 0o600);
  await fs.chmod(resourcePaths.publicKey, 0o644);
  return (await fs.readFile(resourcePaths.publicKey, 'utf8')).trim();
}

async function createCloudInitISO(sessionId, publicKey, resourcePaths) {
  await fs.mkdir(resourcePaths.cloudInitDirectory, { recursive: true });
  const metaData = `instance-id: ${sessionId}\nlocal-hostname: ${getVMDomainName(sessionId)}\n`;
  const userData = `#cloud-config
users:
  - name: ${vmConfig.ssh.username}
    ssh_authorized_keys:
      - ${publicKey}
    shell: /bin/bash
    lock_passwd: true
runcmd:
  - |
    set -eu
    target_uid='${env.vm.workspaceUid}'
    target_gid='${env.vm.workspaceGid}'
    owner=$(getent passwd "$target_uid" | cut -d: -f1 || true)
    if [ -n "$owner" ] && [ "$owner" != '${vmConfig.ssh.username}' ]; then
      usermod -u 60000 "$owner"
    fi
    group=$(getent group "$target_gid" | cut -d: -f1 || true)
    if [ -n "$group" ] && [ "$group" != '${vmConfig.ssh.username}' ]; then
      groupmod -g 60000 "$group"
    fi
    if [ "$(id -u ${vmConfig.ssh.username})" != "$target_uid" ]; then
      usermod -u "$target_uid" '${vmConfig.ssh.username}'
    fi
    if [ "$(id -g ${vmConfig.ssh.username})" != "$target_gid" ]; then
      groupmod -g "$target_gid" '${vmConfig.ssh.username}'
    fi
    rm -f '/etc/sudoers.d/${vmConfig.ssh.username}'
    gpasswd -d '${vmConfig.ssh.username}' sudo >/dev/null 2>&1 || true
    usermod -G '' '${vmConfig.ssh.username}'
    mkdir -p /workspace
    mountpoint -q /workspace || mount -t virtiofs 'workspace-${sessionId}' /workspace
    systemctl enable --now ssh
    systemctl enable --now qemu-guest-agent >/dev/null 2>&1 || true
final_message: "APEX VM is ready"
`;
  const userDataPath = path.join(resourcePaths.cloudInitDirectory, 'user-data');
  const metaDataPath = path.join(resourcePaths.cloudInitDirectory, 'meta-data');
  await Promise.all([
    fs.writeFile(userDataPath, userData, { mode: 0o600 }),
    fs.writeFile(metaDataPath, metaData, { mode: 0o600 }),
  ]);
  await runFile('genisoimage', [
    '-quiet', '-output', resourcePaths.cloudInitIso, '-volid', 'cidata',
    '-joliet', '-rock', userDataPath, metaDataPath,
  ]);
  await fs.rm(resourcePaths.cloudInitDirectory, { recursive: true, force: true });
}

async function createCOWDisk(resourcePaths) {
  await fs.mkdir(env.vm.disksPath, { recursive: true });
  await fs.access(env.vm.baseImage);
  await runFile('qemu-img', [
    'create', '-f', 'qcow2', '-F', 'qcow2', '-b', env.vm.baseImage, resourcePaths.disk,
  ]);
  await runFile('qemu-img', ['resize', resourcePaths.disk, `${env.vm.diskSizeGb}G`]);
}

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll("'", '&apos;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function generateVirtiofsXML(sessionId, workspacePath) {
  return `<filesystem type='mount' accessmode='passthrough'>
  <driver type='virtiofs'/>
  <source dir='${escapeXml(workspacePath)}'/>
  <target dir='workspace-${escapeXml(sessionId)}'/>
</filesystem>`;
}

function generateDomainXML(sessionId, workspacePath, resourcePaths) {
  return `<domain type='kvm'>
  <name>${getVMDomainName(sessionId)}</name>
  <memory unit='MiB'>${env.vm.memoryMb}</memory>
  <vcpu placement='static'>${env.vm.cpus}</vcpu>
  <memoryBacking><source type='memfd'/><access mode='shared'/></memoryBacking>
  <os><type arch='x86_64' machine='pc'>hvm</type><boot dev='hd'/></os>
  <features><acpi/><apic/></features>
  <cpu mode='host-passthrough'/>
  <clock offset='utc'/>
  <on_poweroff>destroy</on_poweroff><on_reboot>restart</on_reboot><on_crash>destroy</on_crash>
  <devices>
    <disk type='file' device='disk'>
      <driver name='qemu' type='qcow2' cache='none'/>
      <source file='${escapeXml(resourcePaths.disk)}'/><target dev='vda' bus='virtio'/>
    </disk>
    <disk type='file' device='cdrom'>
      <driver name='qemu' type='raw'/><source file='${escapeXml(resourcePaths.cloudInitIso)}'/>
      <target dev='hdc' bus='ide'/><readonly/>
    </disk>
    <interface type='network'>
      <source network='${escapeXml(env.vm.libvirtNetwork)}'/>
      <model type='virtio'/>
      <port isolated='yes'/>
      <filterref filter='clean-traffic'/>
    </interface>
    <channel type='unix'><target type='virtio' name='org.qemu.guest_agent.0'/></channel>
    <controller type='virtio-serial' index='0'/>
    ${generateVirtiofsXML(sessionId, workspacePath)}
    <serial type='pty'><target type='isa-serial' port='0'/></serial>
    <console type='pty'><target type='serial' port='0'/></console>
    <video><model type='none'/></video>
  </devices>
</domain>`;
}

async function waitForVMIP(vmDomain, timeoutSeconds = env.vm.ipWaitTimeoutSeconds) {
  const deadline = Date.now() + timeoutSeconds * 1000;
  while (Date.now() < deadline) {
    try {
      const { stdout } = await runVirsh(['domifaddr', vmDomain, '--source', 'lease']);
      const match = stdout.match(/ipv4\s+(\d+\.\d+\.\d+\.\d+)/);
      if (match && !match[1].startsWith('127.')) return match[1];
    } catch (error) {
      // The lease may not exist until the guest has completed network setup.
    }
    await sleep(2000);
  }
  throw new Error(`Timed out waiting for ${vmDomain} to receive an IP address`);
}

function connectSSH(vmIp, privateKeyPath, timeoutMilliseconds) {
  return new Promise((resolve, reject) => {
    const connection = new Client();
    let settled = false;
    const finish = (error) => {
      if (settled) return;
      settled = true;
      if (error) {
        connection.end();
        reject(error);
      } else {
        resolve(connection);
      }
    };
    connection.once('ready', () => finish());
    connection.once('error', finish);
    connection.connect({
      host: vmIp,
      port: 22,
      username: vmConfig.ssh.username,
      privateKey: fsSync.readFileSync(privateKeyPath),
      readyTimeout: timeoutMilliseconds,
      keepaliveInterval: 30000,
      keepaliveCountMax: 3,
    });
  });
}

async function waitForSSH(vmIp, privateKeyPath) {
  const deadline = Date.now() + env.vm.sshTimeoutSeconds * 1000;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const connection = await connectSSH(vmIp, privateKeyPath, 5000);
      connection.end();
      return;
    } catch (error) {
      lastError = error;
      await sleep(2000);
    }
  }
  throw new Error(`SSH did not become ready: ${lastError ? lastError.message : 'timeout'}`);
}

function executeSSHCommand(connection, command) {
  return new Promise((resolve, reject) => {
    connection.exec(command, (error, stream) => {
      if (error) return reject(error);
      let stdout = '';
      let stderr = '';
      stream.on('data', (data) => { stdout += data.toString(); });
      stream.stderr.on('data', (data) => { stderr += data.toString(); });
      stream.on('close', (code) => {
        if (code === 0) resolve(stdout);
        else {
          const detail = stderr.trim() || stdout.trim() || command;
          reject(new Error(`Remote command exited with status ${code}: ${detail}`));
        }
      });
    });
  });
}

async function waitForCloudInit(sessionId) {
  const provisioningConnection = await getSSHConnection(sessionId);
  const status = await executeSSHCommand(provisioningConnection, 'cloud-init status --wait --long || true');
  await closeSSHConnection(sessionId);
  const connection = await getSSHConnection(sessionId);
  try {
    await executeSSHCommand(
      connection,
      `uid=$(id -u); gid=$(id -g); groups=$(id -nG); mounted=no; writable=no; mountpoint -q /workspace && mounted=yes; test -w /workspace && writable=yes; if [ "$uid" != "${env.vm.workspaceUid}" ] || [ "$gid" != "${env.vm.workspaceGid}" ] || [ "$mounted" != yes ] || [ "$writable" != yes ]; then echo "uid=$uid gid=$gid groups=$groups mounted=$mounted writable=$writable"; exit 1; fi; case " $groups " in *" sudo "*) echo "devuser remains in sudo group"; exit 1;; esac`,
    );
  } catch (error) {
    const detail = status.replace(/\s+/g, ' ').trim();
    throw new Error(`Guest provisioning checks failed: ${error.message}${detail ? `; ${detail}` : ''}`);
  }
  if (/status:\s*error/i.test(status)) {
    console.warn(`VM ${sessionId} cloud-init reported an error after required provisioning checks passed: ${status.replace(/\s+/g, ' ').trim()}`);
  }
}

async function enforceCapacity(owner) {
  const [ownerCount, activeCount, domainList] = await Promise.all([
    TerminalSession.countDocuments({ owner, status: { $in: NONTERMINAL_STATES } }),
    TerminalSession.countDocuments({ status: { $in: NONTERMINAL_STATES } }),
    runVirsh(['list', '--all', '--name']),
  ]);
  if (ownerCount >= env.vm.maxPerUser) {
    throw serviceError(`VM limit of ${env.vm.maxPerUser} reached for this user`, 429, 'USER_VM_LIMIT');
  }
  const domainCount = domainList.stdout.split('\n').filter((name) => name.trim().startsWith('apex-vm-')).length;
  if (Math.max(activeCount, domainCount) >= env.vm.maxActive) {
    throw serviceError('The host VM capacity has been reached', 503, 'HOST_VM_LIMIT');
  }

  await fs.mkdir(env.vm.disksPath, { recursive: true });
  const stats = await fs.statfs(env.vm.disksPath, { bigint: true });
  const freeBytes = stats.bavail * stats.bsize;
  const minimumBytes = BigInt(env.vm.minimumHostFreeGb) * 1024n * 1024n * 1024n;
  if (freeBytes < minimumBytes) {
    throw serviceError(`Host requires at least ${env.vm.minimumHostFreeGb} GB of free VM storage`, 503, 'HOST_DISK_LIMIT');
  }
}

async function withCapacityLock(callback) {
  const previous = capacityQueue;
  let release;
  capacityQueue = new Promise((resolve) => { release = resolve; });
  await previous;
  try {
    return await callback();
  } finally {
    release();
  }
}

async function assertStartupOwnership(sessionId, lifecycleToken) {
  const session = await TerminalSession.findOne({
    _id: sessionId,
    status: 'starting',
    lifecycleToken,
    cancellationRequested: { $ne: true },
  });
  if (!session) throw serviceError('VM startup was cancelled', 409, 'SESSION_CANCELLED');
  return session;
}

async function waitForSessionReady(sessionId) {
  const timeoutMilliseconds = (
    env.vm.bootTimeoutSeconds + env.vm.ipWaitTimeoutSeconds + env.vm.sshTimeoutSeconds + 60
  ) * 1000;
  const deadline = Date.now() + timeoutMilliseconds;

  while (Date.now() < deadline) {
    const session = await TerminalSession.findById(sessionId);
    if (!session) throw serviceError('VM session disappeared during startup', 500, 'SESSION_UNAVAILABLE');
    if (['active', 'idle'].includes(session.status)) {
      if (await isDomainRunning(session.vmDomain)) return session;
      throw serviceError('VM session is not running', 503, 'VM_NOT_RUNNING');
    }
    if (['failed', 'terminated', 'cleanup_failed'].includes(session.status)) {
      throw serviceError(session.failureReason || 'VM session failed to start', 503, 'VM_START_FAILED');
    }
    await sleep(500);
  }
  throw serviceError('Timed out waiting for the existing VM session to start', 504, 'VM_START_TIMEOUT');
}

async function startSession({ projectId, user, allowAnyProject = false }) {
  const project = await Project.findById(projectId);
  assertProjectAccess(project, user, allowAnyProject);
  const owner = ownerId(user);
  const normalizedProjectId = String(project._id);
  const activeKey = activeKeyFor(owner, normalizedProjectId);

  const existing = await TerminalSession.findOne({ activeKey });
  if (existing) {
    if (existing.status === 'starting') {
      const reusable = await waitForSessionReady(existing._id);
      return { session: reusable, sessionId: String(reusable._id), reused: true };
    }
    if (['active', 'idle'].includes(existing.status) && await isDomainRunning(existing.vmDomain)) {
      const reusable = existing.status === 'idle' ? await touchSession(existing._id) : existing;
      return { session: reusable, sessionId: String(existing._id), reused: true };
    }
    const cleaned = await cleanupSession(existing, 'failed', 'Existing VM session was not healthy');
    if (!cleaned || !TERMINAL_STATES.includes(cleaned.status)) {
      throw serviceError('The previous VM session could not be cleaned up safely', 503, 'VM_CLEANUP_PENDING');
    }
  }

  const lifecycleToken = randomUUID();
  const session = new TerminalSession({
    project: project._id,
    owner,
    ownerRole: user.role,
    status: 'starting',
    activeKey,
    lifecycleToken,
    lastActivityAt: new Date(),
  });
  const sessionId = String(session._id);
  session.vmDomain = getVMDomainName(sessionId);
  session.workspacePath = getWorkspacePath(project._id);
  session.resourcePaths = getResourcePaths(sessionId);

  try {
    await withCapacityLock(async () => {
      await enforceCapacity(owner);
      await session.save();
    });
  } catch (error) {
    if (error && error.code === 11000) {
      const winner = await TerminalSession.findOne({ activeKey });
      if (winner) {
        const ready = winner.status === 'starting' ? await waitForSessionReady(winner._id) : winner;
        return { session: ready, sessionId: String(ready._id), reused: true };
      }
    }
    throw error;
  }

  try {
    await ensureProjectWorkspace(project);
    await assertStartupOwnership(sessionId, lifecycleToken);
    const publicKey = await generateSSHKeyPair(sessionId, session.resourcePaths);
    await assertStartupOwnership(sessionId, lifecycleToken);
    await createCOWDisk(session.resourcePaths);
    await assertStartupOwnership(sessionId, lifecycleToken);
    await createCloudInitISO(sessionId, publicKey, session.resourcePaths);
    await Promise.all([
      fs.writeFile(session.resourcePaths.virtiofsXml, generateVirtiofsXML(sessionId, session.workspacePath)),
      fs.writeFile(session.resourcePaths.domainXml, generateDomainXML(sessionId, session.workspacePath, session.resourcePaths)),
    ]);
    await assertStartupOwnership(sessionId, lifecycleToken);
    await runVirsh(['define', session.resourcePaths.domainXml]);
    await runVirsh(['start', session.vmDomain]);
    session.vmIp = await waitForVMIP(session.vmDomain);
    await TerminalSession.updateOne(
      { _id: sessionId, status: 'starting', lifecycleToken, cancellationRequested: { $ne: true } },
      { $set: { vmIp: session.vmIp } },
    );
    await assertStartupOwnership(sessionId, lifecycleToken);
    await waitForSSH(session.vmIp, session.resourcePaths.privateKey);
    await waitForCloudInit(sessionId);

    const activeSession = await TerminalSession.findOneAndUpdate(
      { _id: sessionId, status: 'starting', lifecycleToken, cancellationRequested: { $ne: true } },
      {
        $set: { status: 'active', lastActivityAt: new Date(), cancellationRequested: false },
        $unset: { idleSince: 1, expiresAt: 1, failureReason: 1 },
      },
      { new: true },
    );
    if (!activeSession) throw serviceError('VM startup was cancelled', 409, 'SESSION_CANCELLED');
    return {
      session: activeSession,
      sessionId,
      vmIp: activeSession.vmIp,
      workspacePath: activeSession.workspacePath,
      reused: false,
    };
  } catch (error) {
    const cancelled = error.code === 'SESSION_CANCELLED';
    await cleanupSession(sessionId, cancelled ? 'terminated' : 'failed', error.message, {
      expectedLifecycleToken: lifecycleToken,
      includeStarting: true,
    });
    throw serviceError(`Failed to start VM session: ${error.message}`, error.statusCode || 500, 'VM_START_FAILED');
  }
}

async function getSSHConnection(sessionId) {
  const id = String(sessionId);
  const existing = sshConnections.get(id);
  if (existing && existing._sock && existing._sock.readable) return existing;
  if (existing) sshConnections.delete(id);
  if (sshConnectionPromises.has(id)) return sshConnectionPromises.get(id);

  const connecting = (async () => {
    const session = await TerminalSession.findById(id);
    if (!session || !['active', 'idle', 'starting'].includes(session.status) || !session.vmIp) {
      throw serviceError('VM session is not available', 404, 'SESSION_UNAVAILABLE');
    }
    const keyPath = getResourcePaths(id).privateKey;
    const connection = await connectSSH(session.vmIp, keyPath, env.vm.sshTimeoutSeconds * 1000);
    if (sshConnectionPromises.get(id) !== connecting) {
      connection.end();
      throw serviceError('VM session connection was closed', 409, 'SESSION_UNAVAILABLE');
    }
    const removeCachedConnection = () => {
      if (sshConnections.get(id) === connection) sshConnections.delete(id);
    };
    connection.on('end', removeCachedConnection);
    connection.on('close', removeCachedConnection);
    sshConnections.set(id, connection);
    return connection;
  })();
  sshConnectionPromises.set(id, connecting);
  try {
    return await connecting;
  } finally {
    if (sshConnectionPromises.get(id) === connecting) sshConnectionPromises.delete(id);
  }
}

async function touchSession(sessionId, instanceId) {
  const now = new Date();
  const update = {
    $set: { status: 'active', lastActivityAt: now },
    $unset: { idleSince: 1, expiresAt: 1 },
  };
  const options = {};
  if (instanceId) {
    update.$set['instances.$[instance].lastActivityAt'] = now;
    options.arrayFilters = [{ 'instance.instanceId': instanceId }];
  }
  return TerminalSession.findOneAndUpdate(
    { _id: sessionId, status: { $in: ['active', 'idle'] } },
    update,
    { new: true, ...options },
  );
}

async function touchPreviewSession(sessionId) {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + env.vm.idleTimeoutMinutes * 60 * 1000);
  const idle = await TerminalSession.findOneAndUpdate(
    { _id: sessionId, status: 'idle' },
    { $set: { lastActivityAt: now, idleSince: now, expiresAt } },
    { new: true },
  );
  if (idle) return idle;
  return TerminalSession.findOneAndUpdate(
    { _id: sessionId, status: 'active' },
    { $set: { lastActivityAt: now } },
    { new: true },
  );
}

async function addTerminalInstance(sessionId, instanceId, socketId) {
  const now = new Date();
  await TerminalSession.updateOne(
    { _id: sessionId },
    { $pull: { instances: { status: { $ne: 'active' } } } },
  );
  const session = await TerminalSession.findOneAndUpdate(
    {
      _id: sessionId,
      status: { $in: ['active', 'idle'] },
      instances: { $not: { $elemMatch: { instanceId, status: 'active' } } },
      $expr: {
        $lt: [
          { $size: { $filter: { input: '$instances', as: 'instance', cond: { $eq: ['$$instance.status', 'active'] } } } },
          5,
        ],
      },
    },
    {
      $push: { instances: { instanceId, socketId, status: 'active', createdAt: now, lastActivityAt: now } },
      $set: { status: 'active', lastActivityAt: now },
      $unset: { idleSince: 1, expiresAt: 1 },
    },
    { new: true },
  );
  if (!session) throw serviceError('Terminal instance limit reached or session unavailable', 409, 'INSTANCE_UNAVAILABLE');
  return session;
}

async function closeTerminalInstance(sessionId, instanceId) {
  const now = new Date();
  await TerminalSession.updateOne(
    { _id: sessionId, instances: { $elemMatch: { instanceId, status: 'active' } } },
    {
      $set: {
        'instances.$[instance].status': 'closed',
        'instances.$[instance].socketId': null,
        'instances.$[instance].closedAt': now,
      },
    },
    { arrayFilters: [{ 'instance.instanceId': instanceId, 'instance.status': 'active' }] },
  );
  return markSessionIdle(sessionId);
}

async function markSessionIdle(sessionId) {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + env.vm.idleTimeoutMinutes * 60 * 1000);
  return TerminalSession.findOneAndUpdate(
    {
      _id: sessionId,
      status: 'active',
      instances: { $not: { $elemMatch: { status: 'active' } } },
    },
    { $set: { status: 'idle', idleSince: now, lastActivityAt: now, expiresAt } },
    { new: true },
  );
}

async function closeSSHConnection(sessionId) {
  const id = String(sessionId);
  const connection = sshConnections.get(id);
  sshConnections.delete(id);
  const connecting = sshConnectionPromises.get(id);
  sshConnectionPromises.delete(id);
  if (connection) connection.end();
  if (connecting) await connecting.then((pendingConnection) => pendingConnection.end()).catch(() => {});
}

async function removeResourceFiles(sessionId) {
  const resources = getResourcePaths(sessionId);
  const files = [
    resources.disk,
    resources.domainXml,
    resources.cloudInitIso,
    resources.privateKey,
    resources.publicKey,
    resources.virtiofsXml,
  ];
  const errors = [];
  await fs.rm(resources.cloudInitDirectory, { recursive: true, force: true }).catch((error) => errors.push(error.message));
  for (const file of files) {
    await fs.rm(file, { force: true }).catch((error) => errors.push(error.message));
  }
  return errors;
}

async function recordCleanupFailure(sessionId, lifecycleToken, reason, errors) {
  const failureReason = [reason, ...errors].filter(Boolean).join('; ') || 'VM cleanup could not be verified';
  const retryAt = new Date(Date.now() + env.vm.cleanupIntervalSeconds * 1000);
  await TerminalSession.updateOne(
    { _id: sessionId, status: 'stopping', lifecycleToken },
    { $set: { status: 'cleanup_failed', failureReason, expiresAt: retryAt } },
  );
  return TerminalSession.findById(sessionId);
}

async function cleanupSession(sessionOrId, finalStatus = 'terminated', reason = null, options = {}) {
  const sessionId = String(sessionOrId && sessionOrId._id ? sessionOrId._id : sessionOrId);
  const current = await TerminalSession.findById(sessionId);
  if (!current) return null;
  if (TERMINAL_STATES.includes(current.status)) return current;

  const allowedStatuses = options.expectedStatus
    ? [options.expectedStatus]
    : ['active', 'idle', 'cleanup_failed'];
  if (options.includeStarting) allowedStatuses.push('starting');
  if (options.reconcile) allowedStatuses.push('stopping');
  const lifecycleToken = randomUUID();
  const claim = {
    _id: sessionId,
    status: { $in: allowedStatuses },
  };
  if (options.expectedLifecycleToken) claim.lifecycleToken = options.expectedLifecycleToken;
  if (options.expectedExpiresAt) claim.expiresAt = options.expectedExpiresAt;

  const session = await TerminalSession.findOneAndUpdate(
    claim,
    { $set: { status: 'stopping', lifecycleToken } },
    { new: true },
  );
  if (!session) return TerminalSession.findById(sessionId);

  const vmDomain = getVMDomainName(sessionId);
  const errors = [];

  await closeSSHConnection(sessionId).catch((error) => errors.push(error.message));
  let domainState;
  try {
    domainState = await getDomainState(vmDomain);
    if (!['not found', 'shut off', 'shutoff'].includes(domainState)) {
      await runVirsh(['destroy', vmDomain]);
      domainState = await getDomainState(vmDomain);
      if (!['not found', 'shut off', 'shutoff'].includes(domainState)) {
        throw new Error(`VM remained in state ${domainState} after destroy`);
      }
    }

    if (domainState !== 'not found') {
      try {
        await runVirsh(['undefine', vmDomain, '--nvram']);
      } catch (error) {
        const stateAfterFailure = await getDomainState(vmDomain);
        if (stateAfterFailure !== 'not found') await runVirsh(['undefine', vmDomain]);
      }
      if (await getDomainState(vmDomain) !== 'not found') {
        throw new Error('VM domain still exists after undefine');
      }
    }
  } catch (error) {
    errors.push(error.message);
    return recordCleanupFailure(sessionId, lifecycleToken, reason, errors);
  }

  errors.push(...await removeResourceFiles(sessionId));
  if (errors.length) return recordCleanupFailure(sessionId, lifecycleToken, reason, errors);

  const failureReason = [reason, ...errors].filter(Boolean).join('; ') || null;
  const result = await TerminalSession.findOneAndUpdate(
    { _id: sessionId, status: 'stopping', lifecycleToken },
    {
      $set: {
        status: finalStatus,
        failureReason: finalStatus === 'failed' ? failureReason : (errors.length ? failureReason : null),
        instances: [],
        cancellationRequested: false,
      },
      $unset: { activeKey: 1, expiresAt: 1, idleSince: 1, lifecycleToken: 1 },
    },
    { new: true },
  );
  return result || TerminalSession.findById(sessionId);
}

async function terminateSession(sessionId) {
  const session = await TerminalSession.findById(sessionId);
  if (!session) return null;
  if (session.status === 'starting') {
    return TerminalSession.findOneAndUpdate(
      { _id: sessionId, status: 'starting' },
      { $set: { cancellationRequested: true } },
      { new: true },
    );
  }
  if (session.status === 'stopping') return session;
  return cleanupSession(session, 'terminated');
}

async function cleanupExpiredSessions() {
  const expired = await TerminalSession.find({
    status: { $in: ['idle', 'cleanup_failed'] },
    expiresAt: { $lte: new Date() },
  });
  const results = [];
  for (const session of expired) {
    const finalStatus = session.status === 'cleanup_failed' ? 'failed' : 'terminated';
    results.push(await cleanupSession(session, finalStatus, null, {
      expectedStatus: session.status,
      expectedExpiresAt: session.expiresAt,
    }));
  }
  return results.length;
}

async function markUnattendedSessionsIdle() {
  const quietSeconds = Math.max(60, env.vm.cleanupIntervalSeconds * 2);
  const cutoff = new Date(Date.now() - quietSeconds * 1000);
  const sessions = await TerminalSession.find({
    status: 'active',
    lastActivityAt: { $lte: cutoff },
    instances: { $not: { $elemMatch: { status: 'active' } } },
  }).select('_id lastActivityAt');
  let updated = 0;
  for (const session of sessions) {
    const now = new Date();
    const result = await TerminalSession.updateOne(
      {
        _id: session._id,
        status: 'active',
        lastActivityAt: session.lastActivityAt,
        instances: { $not: { $elemMatch: { status: 'active' } } },
      },
      {
        $set: {
          status: 'idle',
          idleSince: now,
          lastActivityAt: now,
          expiresAt: new Date(now.getTime() + env.vm.idleTimeoutMinutes * 60 * 1000),
        },
      },
    );
    updated += result.modifiedCount;
  }
  return updated;
}

async function reconcileSessions() {
  const sessions = await TerminalSession.find({ status: { $in: NONTERMINAL_STATES } });
  for (const session of sessions) {
    const sessionId = String(session._id);
    if (['stopping', 'cleanup_failed'].includes(session.status)) {
      await cleanupSession(session, session.status === 'stopping' ? 'terminated' : 'failed', 'Retried interrupted shutdown', {
        reconcile: true,
      });
      continue;
    }

    if (session.status === 'starting' && session.cancellationRequested) {
      await cleanupSession(session, 'terminated', 'Completed requested startup cancellation', {
        includeStarting: true,
        expectedLifecycleToken: session.lifecycleToken,
      });
      continue;
    }

    try {
      if (!await isDomainRunning(getVMDomainName(sessionId))) {
        await cleanupSession(session, 'failed', 'VM domain was not running during startup reconciliation', {
          includeStarting: true,
          expectedLifecycleToken: session.lifecycleToken,
        });
        continue;
      }
      session.vmDomain = getVMDomainName(sessionId);
      session.resourcePaths = getResourcePaths(sessionId);
      session.workspacePath = getWorkspacePath(session.project);
      if (!session.vmIp) session.vmIp = await waitForVMIP(session.vmDomain);
      await session.save();
      await waitForSSH(session.vmIp, session.resourcePaths.privateKey);
      await waitForCloudInit(sessionId);
      session.instances = [];
      session.activeKey = activeKeyFor(String(session.owner), String(session.project));
      session.setIdle(env.vm.idleTimeoutMinutes * 60 * 1000);
      await session.save();
    } catch (error) {
      if (error.code === 'LIBVIRT_UNAVAILABLE') {
        console.error(`VM reconciliation deferred: ${error.message}`);
        continue;
      }
      await cleanupSession(session, 'failed', `Startup reconciliation failed: ${error.message}`, {
        includeStarting: true,
        expectedLifecycleToken: session.lifecycleToken,
      });
    }
  }
  return sessions.length;
}

let cleanupTimer = null;
let cleanupInProgress = false;

function startCleanupWorker() {
  if (cleanupTimer) return;
  cleanupTimer = setInterval(async () => {
    if (cleanupInProgress) return;
    cleanupInProgress = true;
    try {
      await markUnattendedSessionsIdle();
      await cleanupExpiredSessions();
    } catch (error) {
      console.error(`VM cleanup worker failed: ${error.message}`);
    } finally {
      cleanupInProgress = false;
    }
  }, env.vm.cleanupIntervalSeconds * 1000);
  cleanupTimer.unref();
}

function stopCleanupWorker() {
  if (cleanupTimer) clearInterval(cleanupTimer);
  cleanupTimer = null;
}

async function getVMPorts(sessionId) {
  const session = await TerminalSession.findOne({ _id: sessionId, status: { $in: ['active', 'idle'] } });
  if (!session) throw serviceError('VM session not found', 404, 'SESSION_NOT_FOUND');
  return env.vm.previewPorts;
}

// Compatibility for callers that previously attached after start; workspaces are now mounted at boot.
async function attachFolder(sessionId, hostPath, mountPoint = '/workspace') {
  const session = await TerminalSession.findById(sessionId);
  if (!session || path.resolve(hostPath) !== path.resolve(session.workspacePath) || mountPoint !== '/workspace') {
    throw serviceError('The requested workspace is not part of this VM session', 400, 'INVALID_WORKSPACE');
  }
  return { success: true, mountPoint, method: 'virtiofs' };
}

module.exports = {
  startSession,
  touchSession,
  touchPreviewSession,
  markSessionIdle,
  terminateSession,
  reconcileSessions,
  cleanupExpiredSessions,
  markUnattendedSessionsIdle,
  startCleanupWorker,
  stopCleanupWorker,
  addTerminalInstance,
  closeTerminalInstance,
  getSSHConnection,
  executeSSHCommand,
  getVMPorts,
  attachFolder,
  isDomainRunning,
  _private: {
    activeKeyFor,
    assertProjectAccess,
    getResourcePaths,
    getVMDomainName,
    getWorkspacePath,
    validateArchiveEntry,
    generateDomainXML,
  },
};
