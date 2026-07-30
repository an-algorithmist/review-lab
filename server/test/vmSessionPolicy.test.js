const test = require('node:test');
const assert = require('node:assert/strict');
const { activeKeyFor, assertProjectAccess } = require('../services/vmSessionPolicy');

test('active keys isolate owners while reusing the same owner and project', () => {
  assert.equal(activeKeyFor('student-a', 'project-1'), activeKeyFor('student-a', 'project-1'));
  assert.notEqual(activeKeyFor('student-a', 'project-1'), activeKeyFor('student-b', 'project-1'));
});

test('students can start only their own project', () => {
  assert.doesNotThrow(() => assertProjectAccess(
    { student: 'student-a' },
    { _id: 'student-a', role: 'student' },
  ));
  assert.throws(
    () => assertProjectAccess({ student: 'student-b' }, { _id: 'student-a', role: 'student' }),
    (error) => error.statusCode === 403 && error.code === 'ACCESS_DENIED',
  );
});

test('admins require the explicit cross-project permission', () => {
  assert.throws(
    () => assertProjectAccess({ student: 'student-a' }, { _id: 'admin-a', role: 'admin' }),
    (error) => error.statusCode === 403,
  );
  assert.doesNotThrow(() => assertProjectAccess(
    { student: 'student-a' },
    { _id: 'admin-a', role: 'admin' },
    true,
  ));
});
