require('dotenv').config();

const http = require('http');
const cors = require('cors');
const express = require('express');
const mongoose = require('mongoose');
const { Server } = require('socket.io');

const connectDatabase = require('./src/config/db');
const { connectRedis, disconnectRedis } = require('./src/config/redis');
const createFeedRoutes = require('./src/routes/feedRoutes');

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 5000;
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:3000')
  .split(',')
  .map((origin) => origin.trim());

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST']
  }
});

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '1mb' }));

app.get('/', (req, res) => {
  res.json({
    message: 'SYNCUP feed API is running',
    feed: '/feed',
    health: '/health'
  });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/feed', createFeedRoutes(io));

io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  socket.on('disconnect', (reason) => {
    console.log(`Socket disconnected: ${socket.id} (${reason})`);
  });
});

async function startServer() {
  try {
    await connectDatabase();
    await connectRedis();

    server.listen(PORT, () => {
      console.log(`API running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Server failed to start:', error.message);
    process.exit(1);
  }
}

async function shutdown() {
  await disconnectRedis();
  await mongoose.connection.close();

  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

startServer();
