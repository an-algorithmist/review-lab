const path = require('path');
const dotenv = require('dotenv');
dotenv.config({ path: path.join(__dirname, '.env.local') });
dotenv.config({ path: path.join(__dirname, '.env') });

const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const env = require('./config/env');
const app = require('./app');
const connectDB = require('./config/db');
const { setupSocketServer } = require('./services/socketService');
const { initializeStorage } = require('./services/storageService');
const { closePreviewGateway, setupPreviewWebSocketGateway } = require('./services/previewGateway');
const {
  reconcileSessions,
  startCleanupWorker,
  stopCleanupWorker,
} = require('./services/vmService');

const startServer = async () => {
  await initializeStorage();
  await connectDB();
  await reconcileSessions();
  startCleanupWorker();

  const server = http.createServer(app);
  setupPreviewWebSocketGateway(server);
  const io = new Server(server, {
    cors: {
      origin: env.clientOrigins,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  setupSocketServer(io);

  await new Promise((resolve) => server.listen(env.port, resolve));
  console.log(`APEX server listening on port ${env.port}`);

  const shutdown = async (signal) => {
    console.log(`${signal} received, shutting down`);
    stopCleanupWorker();
    closePreviewGateway();
    io.close();
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    process.exit(0);
  };

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
  return server;
};

if (require.main === module) {
  startServer().catch((error) => {
    console.error(`Server startup failed: ${error.message}`);
    process.exit(1);
  });
}

module.exports = { startServer };
