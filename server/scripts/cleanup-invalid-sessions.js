#!/usr/bin/env node

/**
 * Script to clean up invalid terminal sessions from the database
 * Run this with: node server/scripts/cleanup-invalid-sessions.js
 */

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const TerminalSession = require('../models/TerminalSession');

async function cleanupInvalidSessions() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✓ Connected to MongoDB');

    // Find all sessions with undefined or null containerId
    const invalidSessions = await TerminalSession.find({
      $or: [
        { containerId: { $exists: false } },
        { containerId: null },
        { containerId: '' },
        { containerId: 'undefined' }
      ]
    });

    console.log(`\nFound ${invalidSessions.length} invalid session(s) with missing/invalid containerId`);

    if (invalidSessions.length === 0) {
      console.log('✓ No invalid sessions found. Database is clean.');
      process.exit(0);
    }

    // Show details
    invalidSessions.forEach((session, index) => {
      console.log(`\n${index + 1}. Session ID: ${session._id}`);
      console.log(`   Project: ${session.project}`);
      console.log(`   Status: ${session.status}`);
      console.log(`   ContainerId: ${session.containerId}`);
      console.log(`   Created: ${session.createdAt}`);
    });

    // Mark them as terminated
    console.log('\n----------------------------------------');
    console.log('Marking invalid sessions as terminated...');
    
    const result = await TerminalSession.updateMany(
      {
        $or: [
          { containerId: { $exists: false } },
          { containerId: null },
          { containerId: '' },
          { containerId: 'undefined' }
        ]
      },
      {
        $set: {
          status: 'terminated',
          endTime: new Date()
        }
      }
    );

    console.log(`✓ Updated ${result.modifiedCount} session(s)`);
    console.log('\n✓ Cleanup completed successfully');

  } catch (error) {
    console.error('✗ Error during cleanup:', error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('✓ Database connection closed');
    process.exit(0);
  }
}

// Run the cleanup
console.log('===========================================');
console.log('Terminal Session Cleanup Script');
console.log('===========================================\n');
cleanupInvalidSessions();
