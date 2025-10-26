const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

console.log('🔍 Testing MongoDB Atlas Connection...\n');
console.log('Connection String (password hidden):');
const safeUri = process.env.MONGO_URI ? process.env.MONGO_URI.replace(/:[^:@]+@/, ':****@') : 'NOT FOUND';
console.log(safeUri);
console.log('');

if (!process.env.MONGO_URI) {
  console.log('❌ ERROR: MONGO_URI not found in .env file');
  process.exit(1);
}

mongoose.set('strictQuery', false);

console.log('⏳ Connecting to MongoDB Atlas...\n');

mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
  serverSelectionTimeoutMS: 10000, // 10 second timeout
})
.then(() => {
  console.log('✅ SUCCESS! MongoDB Atlas Connected!\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('📍 Host:', mongoose.connection.host);
  console.log('📊 Database:', mongoose.connection.name);
  console.log('🔌 Connection State:', mongoose.connection.readyState === 1 ? 'Connected ✓' : 'Not Connected ✗');
  console.log('🌍 Atlas Cluster: apex-dev.d5mxtzb.mongodb.net');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log('🎉 Your APEX project is now connected to MongoDB Atlas!');
  console.log('✅ You can now run: node server/scripts/setup.js\n');
  
  mongoose.connection.close();
  process.exit(0);
})
.catch((err) => {
  console.log('❌ CONNECTION FAILED!\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('Error Type:', err.name);
  console.log('Error Message:', err.message);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  
  console.log('🔧 Troubleshooting:\n');
  
  if (err.message.includes('authentication failed') || err.message.includes('bad auth')) {
    console.log('❌ Authentication Failed - Check your credentials:');
    console.log('   1. Verify username: apexadmin');
    console.log('   2. Verify password in .env file');
    console.log('   3. Check special characters are URL encoded:');
    console.log('      @ → %40, # → %23, $ → %24, % → %25');
    console.log('   4. Reset password in MongoDB Atlas if needed\n');
  } else if (err.message.includes('ENOTFOUND') || err.message.includes('getaddrinfo')) {
    console.log('❌ Cannot Find Server:');
    console.log('   1. Check your internet connection');
    console.log('   2. Verify cluster address is correct');
    console.log('   3. Try: ping apex-dev.d5mxtzb.mongodb.net\n');
  } else if (err.message.includes('timeout') || err.message.includes('ETIMEDOUT')) {
    console.log('❌ Connection Timeout:');
    console.log('   1. Go to MongoDB Atlas → Network Access');
    console.log('   2. Click "Add IP Address"');
    console.log('   3. Click "Allow Access from Anywhere" (0.0.0.0/0)');
    console.log('   4. Wait for status to become "Active"');
    console.log('   5. Try connecting again\n');
  } else {
    console.log('❌ Unknown Error:');
    console.log('   1. Check MONGODB_ATLAS_SETUP_GUIDE.md');
    console.log('   2. Verify all setup steps completed');
    console.log('   3. Check MongoDB Atlas status\n');
  }
  
  console.log('📚 For detailed help, see:');
  console.log('   • MONGODB_ATLAS_QUICK_START.md');
  console.log('   • MONGODB_ATLAS_SETUP_GUIDE.md (Troubleshooting section)\n');
  
  process.exit(1);
});
