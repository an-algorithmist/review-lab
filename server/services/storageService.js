const fs = require('fs').promises;
const path = require('path');
const env = require('../config/env');

const directories = {
  root: env.storageRoot,
  projects: path.join(env.storageRoot, 'projects'),
  extracted: path.join(env.storageRoot, 'extracted'),
  backups: path.join(env.storageRoot, 'backups'),
  chat: path.join(env.storageRoot, 'chat'),
  temp: path.join(env.storageRoot, 'temp'),
};

const initializeStorage = async () => {
  await Promise.all(Object.values(directories).map((directory) => fs.mkdir(directory, { recursive: true })));
};

module.exports = {
  directories,
  initializeStorage,
};
