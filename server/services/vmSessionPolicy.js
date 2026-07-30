function policyError(message, statusCode, code) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}

function ownerId(user) {
  return String(user && (user._id || user.id));
}

function activeKeyFor(userId, projectId) {
  return `${userId}:${projectId}`;
}

function assertProjectAccess(project, user, allowAnyProject = false) {
  if (!project) throw policyError('Project not found', 404, 'PROJECT_NOT_FOUND');
  if (!user || !['admin', 'student'].includes(user.role)) {
    throw policyError('Terminal access is not allowed for this user', 403, 'ACCESS_DENIED');
  }
  if (user.role === 'admin') {
    if (!allowAnyProject) throw policyError('Admin project access was not enabled', 403, 'ACCESS_DENIED');
    return;
  }
  if (String(project.student) !== ownerId(user)) {
    throw policyError('You can only access terminals for your own projects', 403, 'ACCESS_DENIED');
  }
}

module.exports = { activeKeyFor, assertProjectAccess, ownerId };
