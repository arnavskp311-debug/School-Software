import express from 'express';
import http from 'http';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from root or local
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

import { initSocketIO } from './lib/socket';
import authRoutes from './routes/auth';
import menuRoutes from './routes/menu';
import ordersRoutes from './routes/orders';
import adminRoutes from './routes/admin';

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 5000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:3000';

// Middleware
app.use(
  cors({
    origin: [CORS_ORIGIN, 'http://localhost:3000', 'http://127.0.0.1:3000'],
    credentials: true,
  })
);
app.use(express.json());

// Initialize Socket.IO Server
initSocketIO(server, CORS_ORIGIN);

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/admin', adminRoutes);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'QR-RMS API Backend',
    timestamp: new Date().toISOString(),
  });
});

server.listen(PORT, () => {
  console.log(`🚀 [API] QR-RMS Backend Server running on http://localhost:${PORT}`);
  console.log(`⚡ [Socket.IO] Real-time engine ready on port ${PORT}`);
});
