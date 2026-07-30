const TERMINAL_STATES = ['terminated', 'failed'];

function addInstance(instanceId, socketId) {
  const existing = this.instances.find((instance) => instance.instanceId === instanceId);
  const now = new Date();
  if (existing) {
    existing.socketId = socketId;
    existing.status = 'active';
    existing.lastActivityAt = now;
    existing.closedAt = null;
  } else {
    this.instances = this.instances.filter((instance) => instance.status === 'active');
    this.instances.push({ instanceId, socketId, status: 'active', createdAt: now, lastActivityAt: now });
  }
  this.status = 'active';
  this.lastActivityAt = now;
  this.idleSince = null;
  this.expiresAt = null;
  return this.save();
}

function updateInstanceActivity(instanceId) {
  const instance = this.instances.find((item) => item.instanceId === instanceId);
  const now = new Date();
  if (instance) instance.lastActivityAt = now;
  this.lastActivityAt = now;
  return this.save();
}

function closeInstance(instanceId) {
  const instance = this.instances.find((item) => item.instanceId === instanceId);
  if (instance && instance.status === 'active') {
    instance.status = 'closed';
    instance.socketId = null;
    instance.closedAt = new Date();
  }
  return this.save();
}

function getActiveInstancesCount() {
  return this.instances.filter((instance) => instance.status === 'active').length;
}

function setIdle(timeoutMs, now = new Date()) {
  this.status = 'idle';
  this.idleSince = now;
  this.lastActivityAt = now;
  this.expiresAt = new Date(now.getTime() + timeoutMs);
}

function setTerminal(status, reason = null) {
  if (!TERMINAL_STATES.includes(status)) throw new Error(`Invalid terminal state: ${status}`);
  this.status = status;
  this.activeKey = undefined;
  this.expiresAt = null;
  this.failureReason = reason;
}

module.exports = {
  addInstance,
  updateInstanceActivity,
  closeInstance,
  getActiveInstancesCount,
  setIdle,
  setTerminal,
};
