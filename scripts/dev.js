const { spawn } = require('node:child_process');

const spawnOptions = {
  stdio: 'inherit',
  detached: process.platform !== 'win32',
};

const children = [
  spawn('npm', ['run', 'dev', '--prefix', 'server'], spawnOptions),
  spawn('npm', ['run', 'dev', '--prefix', 'client'], spawnOptions),
];

let shuttingDown = false;
function shutdown(signal = 'SIGTERM') {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (child.killed) continue;
    try {
      if (process.platform === 'win32') child.kill(signal);
      else process.kill(-child.pid, signal);
    } catch (error) {
      if (error.code !== 'ESRCH') console.error(`Failed to stop development process: ${error.message}`);
    }
  }
}

for (const child of children) {
  child.once('error', (error) => {
    console.error(`Development process failed: ${error.message}`);
    shutdown();
    process.exitCode = 1;
  });
  child.once('exit', (code, signal) => {
    if (!shuttingDown && (code !== 0 || signal)) {
      process.exitCode = code || 1;
      shutdown();
    }
  });
}

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));
