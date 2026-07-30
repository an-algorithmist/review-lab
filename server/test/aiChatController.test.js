const test = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'ai-chat-test-secret';

const { _private } = require('../controllers/aiChatController');

test('AI messages allow only supported roles and text content', () => {
  assert.deepEqual(_private.validateMessages([{ role: 'user', content: 'Explain this code' }]), [
    { role: 'user', content: 'Explain this code' },
  ]);
  assert.throws(() => _private.validateMessages([]), /non-empty array/);
  assert.throws(() => _private.validateMessages([{ role: 'tool', content: 'output' }]), /valid role/);
  assert.throws(() => _private.validateMessages([{ role: 'user', content: { prompt: 'unsafe' } }]), /text content/);
});

test('AI messages enforce the configured prompt size', () => {
  const oversized = 'x'.repeat(50001);
  assert.throws(
    () => _private.validateMessages([{ role: 'user', content: oversized }]),
    (error) => error.statusCode === 413,
  );
});
