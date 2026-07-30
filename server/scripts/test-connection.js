const path = require('node:path');
const mongoose = require('mongoose');

require('dotenv').config({ path: path.resolve(__dirname, '../.env.local') });
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/apex';

async function testConnection() {
  try {
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 });
    console.log(`MongoDB connection successful: ${mongoose.connection.host}/${mongoose.connection.name}`);
  } finally {
    await mongoose.disconnect();
  }
}

testConnection().catch((error) => {
  console.error(`MongoDB connection failed: ${error.message}`);
  process.exitCode = 1;
});
