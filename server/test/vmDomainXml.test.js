const test = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'vm-domain-test-secret';

const { _private } = require('../services/vmService');

test('VM domain XML isolates guests and exposes no remote display', () => {
  const resources = _private.getResourcePaths('session-1');
  const xml = _private.generateDomainXML('session-1', '/tmp/apex/project-1', resources);

  assert.match(xml, /<port isolated='yes'\/>/);
  assert.match(xml, /<filterref filter='clean-traffic'\/>/);
  assert.match(xml, /<video><model type='none'\/><\/video>/);
  assert.doesNotMatch(xml, /<graphics/);
});
