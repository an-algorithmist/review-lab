const path = require('node:path');
const mongoose = require('mongoose');

require('dotenv').config({ path: path.resolve(__dirname, '../.env.local') });
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const env = require('../config/env');
const User = require('../models/User');
const { initializeStorage } = require('../services/storageService');

function getAdminSeed() {
  const admin = {
    username: process.env.SEED_ADMIN_USERNAME?.trim(),
    email: process.env.SEED_ADMIN_EMAIL?.trim(),
    password: process.env.SEED_ADMIN_PASSWORD,
  };
  const configuredValues = Object.values(admin).filter(Boolean).length;

  if (configuredValues === 0) return null;
  if (configuredValues !== Object.keys(admin).length) {
    throw new Error('SEED_ADMIN_USERNAME, SEED_ADMIN_EMAIL, and SEED_ADMIN_PASSWORD must be set together');
  }
  if (admin.password.length < 12) {
    throw new Error('SEED_ADMIN_PASSWORD must contain at least 12 characters');
  }

  return { ...admin, role: 'admin' };
}

async function seedAdmin(admin) {
  if (!admin) {
    console.log('Admin seed skipped; no SEED_ADMIN_* variables were provided');
    return;
  }

  const existing = await User.findOne({
    $or: [{ username: admin.username }, { email: admin.email }],
  });

  if (!existing) {
    await User.create(admin);
    console.log(`Admin user ${admin.username} created`);
    return;
  }

  if (existing.role !== 'admin' || existing.username !== admin.username || existing.email !== admin.email) {
    throw new Error('The configured admin username or email is already assigned to another account');
  }

  console.log(`Admin user ${admin.username} already exists; credentials were not changed`);
}

async function runSetup() {
  const admin = getAdminSeed();

  try {
    await mongoose.connect(env.mongoUri);
    console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
    await initializeStorage();
    await seedAdmin(admin);
    console.log(`Storage initialized at ${env.storageRoot}`);
  } finally {
    await mongoose.disconnect();
  }
}

runSetup().catch((error) => {
  console.error(`Setup failed: ${error.message}`);
  process.exitCode = 1;
});
