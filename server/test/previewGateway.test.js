const test = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'preview-gateway-test-secret';
process.env.PREVIEW_SECRET = 'preview-gateway-purpose-secret';
process.env.PREVIEW_BASE_DOMAIN = 'localhost';

const { _private } = require('../services/previewGateway');

test('preview access tokens are scoped and single use', () => {
  const sessionId = '0123456789abcdef01234567';
  const access = _private.issueAccessToken({ _id: sessionId }, 5173, 'owner-1');
  const exchanged = _private.exchangeAccessToken(access, sessionId, 5173);
  const cookie = _private.verify(exchanged.cookie, 'cookie');

  assert.equal(cookie.sessionId, sessionId);
  assert.equal(cookie.owner, 'owner-1');
  assert.equal(cookie.port, 5173);
  assert.throws(() => _private.exchangeAccessToken(access, sessionId, 5173), /Invalid preview authorization/);
});

test('preview tokens cannot be exchanged for another port', () => {
  const sessionId = '1123456789abcdef01234567';
  const access = _private.issueAccessToken({ _id: sessionId }, 3000, 'owner-2');
  assert.throws(() => _private.exchangeAccessToken(access, sessionId, 5173), /Invalid preview authorization/);
});

test('preview host parsing accepts only allow-listed session hosts', () => {
  assert.deepEqual(_private.parsePreviewHost('2123456789abcdef01234567-5173.localhost:5000'), {
    sessionId: '2123456789abcdef01234567',
    port: 5173,
  });
  assert.equal(_private.parsePreviewHost('2123456789abcdef01234567-22.localhost:5000'), null);
  assert.equal(_private.parsePreviewHost('attacker.example.com'), null);
});

test('gateway cookies are not forwarded to preview applications', () => {
  assert.equal(
    _private.withoutGatewayCookie('theme=dark; apex_preview=secret; app_session=guest'),
    'theme=dark; app_session=guest',
  );
});

test('preview cookies support authenticated third-party iframe storage', () => {
  const cookie = _private.serializeCookie('signed-value');
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=None/);
  assert.match(cookie, /Secure/);
  assert.match(cookie, /Partitioned/);
});
