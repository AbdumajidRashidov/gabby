import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import path from 'path';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { createBullBoard } from '@bull-board/api';
import { BullAdapter } from '@bull-board/api/bullAdapter';
import { ExpressAdapter } from '@bull-board/express';

import ordersRouter from './routes/orders';
import shopsRouter from './routes/shops';
import menuRouter from './routes/menu';
import postcodeRouter from './routes/postcode';
import webhooksRouter from './routes/webhooks';
import adminRouter from './routes/admin';
import { errorHandler } from './middleware/errorHandler';
import { orderQueue, printQueue, smsQueue } from './queues';
import logger from './utils/logger';

// Load .env file from the backend directory
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const app = express();
const httpServer = createServer(app);

// Validate required environment variables
const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  logger.error('MONGODB_URI environment variable is required');
  process.exit(1);
}

const DASHBOARD_URL = process.env.DASHBOARD_URL;
if (!DASHBOARD_URL) {
  logger.error('DASHBOARD_URL environment variable is required');
  process.exit(1);
}

const REDIS_URL = process.env.REDIS_URL;
if (!REDIS_URL) {
  logger.error('REDIS_URL environment variable is required');
  process.exit(1);
}

const io = new Server(httpServer, {
  cors: {
    origin: DASHBOARD_URL,
    methods: ['GET', 'POST'],
  },
});

// Make io available globally
export { io };

const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(
  express.json({
    verify: (req, _res, buf) => {
      (req as any).rawBody = buf;
    },
  })
);
app.use(express.urlencoded({ extended: true }));
app.use(morgan('combined'));

// Bull Board for queue monitoring
const serverAdapter = new ExpressAdapter();
serverAdapter.setBasePath('/admin/queues');

createBullBoard({
  queues: [new BullAdapter(orderQueue), new BullAdapter(printQueue), new BullAdapter(smsQueue)],
  serverAdapter: serverAdapter,
});

app.use('/admin/queues', serverAdapter.getRouter());

// Health check
app.get('/health', async (_req, res) => {
  try {
    const mongoStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';

    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      mongodb: mongoStatus,
      uptime: process.uptime(),
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Health check failed',
    });
  }
});

// API Routes
app.use('/api/orders', ordersRouter);
app.use('/api/shops', shopsRouter);
app.use('/api/menu', menuRouter);
app.use('/api/postcode', postcodeRouter);
app.use('/api/admin', adminRouter);
app.use('/webhooks', webhooksRouter);

// Root endpoint
app.get('/', (_req, res) => {
  res.json({
    name: 'Pizza Order Voice Agent API',
    version: '1.0.0',
    status: 'running',
  });
});

// Error handler (must be last)
app.use(errorHandler);

// Database connection
async function connectDatabase() {
  try {
    await mongoose.connect(MONGODB_URI as string);
    logger.info('MongoDB connected', { uri: MONGODB_URI });
  } catch (error) {
    logger.error('MongoDB connection error', { error });
    process.exit(1);
  }
}

// Graceful shutdown
async function gracefulShutdown() {
  logger.info('Shutting down gracefully...');

  try {
    await orderQueue.close();
    await printQueue.close();
    await smsQueue.close();
    await mongoose.connection.close();
    logger.info('All connections closed');
    process.exit(0);
  } catch (error) {
    logger.error('Error during shutdown', { error });
    process.exit(1);
  }
}

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

// Socket.io connection handler
io.on('connection', (socket) => {
  logger.info('Client connected', { socketId: socket.id });

  socket.on('disconnect', () => {
    logger.info('Client disconnected', { socketId: socket.id });
  });

  // Allow clients to join rooms for specific shops
  socket.on('join-shop', (shopId: string) => {
    socket.join(`shop:${shopId}`);
    logger.info('Client joined shop room', { socketId: socket.id, shopId });
  });

  socket.on('leave-shop', (shopId: string) => {
    socket.leave(`shop:${shopId}`);
    logger.info('Client left shop room', { socketId: socket.id, shopId });
  });
});

// Start server
async function startServer() {
  await connectDatabase();

  httpServer.listen(PORT, () => {
    logger.info('Server started', {
      port: PORT,
      environment: process.env.NODE_ENV || 'development',
    });
    console.log(`
╔════════════════════════════════════════╗
║  Pizza Order Voice Agent API           ║
║  Running on http://localhost:${PORT}    ║
║  Bull Board: /admin/queues             ║
║  Socket.io: Real-time updates enabled  ║
╚════════════════════════════════════════╝
    `);
  });
}

startServer().catch((error) => {
  logger.error('Failed to start server', { error });
  process.exit(1);
});
