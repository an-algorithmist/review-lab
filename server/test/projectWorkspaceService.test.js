const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs').promises;
const os = require('node:os');
const path = require('node:path');

const storageRoot = path.join(os.tmpdir(), `apex-workspace-test-${process.pid}`);
process.env.JWT_SECRET = process.env.JWT_SECRET || 'workspace-test-secret';
process.env.STORAGE_ROOT = storageRoot;

const {
  assertFilesystemContainment,
  getProjectWorkspacePath,
  resolveWorkspacePath,
  validateArchiveEntry,
} = require('../services/projectWorkspaceService');

test.after(async () => {
  await fs.rm(storageRoot, { recursive: true, force: true });
});

test('workspace paths reject traversal and absolute paths', () => {
  assert.throws(() => resolveWorkspacePath('project-1', '../secret'), /escapes the workspace/);
  assert.throws(() => resolveWorkspacePath('project-1', '/etc/passwd'), /Invalid project path/);
  assert.throws(() => resolveWorkspacePath('project-1', 'C:\\secret'), /Invalid project path/);

  const resolved = resolveWorkspacePath('project-1', 'src/index.js');
  assert.equal(resolved.relative, 'src/index.js');
  assert.equal(resolved.target, path.join(storageRoot, 'extracted', 'project-1', 'src', 'index.js'));
});

test('filesystem containment rejects symlink targets and symlink parents', async () => {
  const root = getProjectWorkspacePath('project-2');
  const outside = path.join(storageRoot, 'outside');
  await fs.mkdir(root, { recursive: true });
  await fs.mkdir(outside, { recursive: true });
  await fs.writeFile(path.join(outside, 'secret.txt'), 'secret');
  await fs.symlink(path.join(outside, 'secret.txt'), path.join(root, 'linked-file'));
  await fs.symlink(outside, path.join(root, 'linked-directory'));

  await assert.rejects(
    assertFilesystemContainment(root, path.join(root, 'linked-file')),
    /outside the project workspace/,
  );
  await assert.rejects(
    assertFilesystemContainment(root, path.join(root, 'linked-directory', 'new.txt'), { targetMayNotExist: true }),
    /outside the project workspace/,
  );
});

test('archive validation rejects traversal, absolute paths, and symbolic links', () => {
  const root = getProjectWorkspacePath('project-3');
  const totals = { entries: 0, bytes: 0 };
  assert.throws(
    () => validateArchiveEntry({ fileName: '../secret', uncompressedSize: 1, externalFileAttributes: 0 }, root, totals),
    /escapes the project workspace/,
  );
  assert.throws(
    () => validateArchiveEntry({ fileName: '/etc/passwd', uncompressedSize: 1, externalFileAttributes: 0 }, root, totals),
    /invalid path/,
  );
  assert.throws(
    () => validateArchiveEntry({ fileName: 'link', uncompressedSize: 1, externalFileAttributes: 0o120000 << 16 }, root, totals),
    /symbolic links/,
  );
});
