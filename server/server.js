// Load environment variables FIRST - before any other requires
const path = require('path');
const dotenv = require('dotenv');
dotenv.config({ path: path.join(__dirname, '.env') });

// Now load other modules
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const http = require('http');
const socketIo = require('socket.io');
const connectDB = require('./config/db');
const { setupSocketServer } = require('./services/socketService');
const { errorHandler } = require('./middlewares/errorMiddleware');

// Debug: Check if .env is loaded IMMEDIATELY after dotenv.config
console.log('DEBUG: .env file path:', path.join(__dirname, '.env'));
console.log('DEBUG: TERMINAL_BACKEND from env:', process.env.TERMINAL_BACKEND);
console.log('DEBUG: DOCKER_BASE_IMAGE from env:', process.env.DOCKER_BASE_IMAGE);
console.log('DEBUG: NODE_ENV from env:', process.env.NODE_ENV);

// Load VM configuration (this will log VM settings)
const vmConfig = require('./config/vm-config');

// Log VM configuration
console.log(`[VM Config] Backend: ${vmConfig.backend}`);
if (vmConfig.backend === 'vm') {
  console.log(`[VM Config] Base Image: ${vmConfig.paths.baseImage}`);
  console.log(`[VM Config] Memory: ${vmConfig.vm.memory}MB, CPUs: ${vmConfig.vm.cpus}`);
  console.log(`[VM Config] Network: ${vmConfig.network.libvirtNetwork}`);
  console.log(`[VM Config] Port Range: ${vmConfig.network.portRangeStart}-${vmConfig.network.portRangeEnd}`);
}

// Initialize Express app
const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.NODE_ENV === 'production' ? false : ['http://localhost:3000'],
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Connect to MongoDB
connectDB();

// Initialize socket service
setupSocketServer(io);

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Static files
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/projects',require('./routes/projectRoutes'));
app.use('/api/files', require('./routes/fileRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/student', require('./routes/studentRoutes'));
app.use('/api/proxy', require('./routes/proxyRoutes'));
app.use('/api/chat', require('./routes/chatRoutes'));
app.use('/api/ai-chat', require('./routes/aiChatRoutes'));

// Error handling middleware
app.use(errorHandler);

// Start server
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.log(`Error: ${err.message}`);
  // Close server & exit process
  server.close(() => process.exit(1));
});