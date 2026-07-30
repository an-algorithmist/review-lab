const test = require('node:test');
const assert = require('node:assert/strict');
const state = require('../models/terminalSessionState');
const TerminalSession = require('../models/TerminalSession');

function session(overrides = {}) {
  return {
    status: 'active',
    activeKey: 'owner:project',
    instances: [],
    saveCalls: 0,
    async save() {
      this.saveCalls += 1;
      return this;
    },
    ...overrides,
  };
}

test('instance methods keep independent shells and close only the selected shell', async () => {
  const document = session();
  await state.addInstance.call(document, 'one', 'socket-one');
  await state.addInstance.call(document, 'two', 'socket-two');
  assert.equal(state.getActiveInstancesCount.call(document), 2);

  await state.closeInstance.call(document, 'one');
  assert.equal(state.getActiveInstancesCount.call(document), 1);
  assert.equal(document.instances[0].status, 'closed');
  assert.equal(document.instances[1].status, 'active');
});

test('idle state records activity and a deterministic expiry', () => {
  const document = session();
  const now = new Date('2026-07-30T12:00:00.000Z');
  state.setIdle.call(document, 30 * 60 * 1000, now);

  assert.equal(document.status, 'idle');
  assert.equal(document.idleSince, now);
  assert.equal(document.lastActivityAt, now);
  assert.equal(document.expiresAt.toISOString(), '2026-07-30T12:30:00.000Z');
  assert.equal(document.activeKey, 'owner:project');
});

test('terminal state releases the active key and preserves failure context', () => {
  const document = session({ expiresAt: new Date() });
  state.setTerminal.call(document, 'failed', 'boot failed');

  assert.equal(document.status, 'failed');
  assert.equal(document.activeKey, undefined);
  assert.equal(document.expiresAt, null);
  assert.equal(document.failureReason, 'boot failed');
  assert.throws(() => state.setTerminal.call(document, 'active'), /Invalid terminal state/);
});

test('startup ownership fields persist on the VM session document', () => {
  assert.ok(TerminalSession.schema.path('lifecycleToken'));
  assert.ok(TerminalSession.schema.path('cancellationRequested'));
  assert.equal(TerminalSession.schema.path('instances').schema.path('lifecycleToken'), undefined);
  assert.equal(TerminalSession.schema.path('instances').schema.path('cancellationRequested'), undefined);
});
