import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes.js';
import bankingRoutes from './routes/bankingRoutes.js';
import stpeRoutes from './routes/stpeRoutes.js';
import simulationRoutes from './routes/simulationRoutes.js';
import monitoringRoutes from './routes/monitoringRoutes.js';
import { getContract } from './fabric/gateway.js';

import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api', bankingRoutes);
app.use('/api/stpe', stpeRoutes);
app.use('/api/simulation', simulationRoutes);
app.use('/api/monitor', monitoringRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'UP',
    timestamp: new Date().toISOString(),
    service: 'SmartBFT Blockchain Banking API',
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);
  const status = err.statusCode || 500;
  res.status(status).json({
    success: false,
    error: err.message || 'Internal Server Error',
    isStpeBlocked: Boolean(err.isStpeBlocked),
  });
});

// Start Server & Connect to Blockchain Gateway
app.listen(PORT, async () => {
  console.log(`====================================================`);
  console.log(`🚀 SmartBFT Banking Backend running on port ${PORT}`);
  console.log(`📡 REST API: http://localhost:${PORT}/api/health`);
  console.log(`====================================================`);

  try {
    console.log('[Init] Establishing connection to Fabric Gateway...');
    await getContract();
    console.log('[Init] Successfully connected to Fabric Gateway & Channel!');
  } catch (err) {
    console.warn('[Init] Fabric Gateway connection will retry on first request:', err.message);
  }
});
