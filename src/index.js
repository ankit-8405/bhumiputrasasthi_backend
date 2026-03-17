require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const rateLimit = require('express-rate-limit');
const path = require('path');
const { createTables } = require('./config/dbInit');
const pool = require('./config/database');

const app = express();
const server = http.createServer(app);

// Socket.io setup
const io = new Server(server, {
  cors: {
    origin: ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:3000'],
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Export io for use in controllers
app.set('io', io);

// Initialize real-time mandi service
const MandiRealtimeService = require('./services/mandiRealtimeService');
const mandiRealtimeService = new MandiRealtimeService(io);
app.set('mandiRealtimeService', mandiRealtimeService);

const PORT = process.env.PORT || 5000;

// CORS
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:3000'],
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static files for uploads
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: { success: false, message: 'Too many requests, please try again later.' }
});
app.use('/api/', limiter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), version: '1.0.0' });
});

app.get('/', (req, res) => {
  res.json({ success: true, message: 'BhumiPutraSathi Server is Running', version: '1.0.0' });
});

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/ai', require('./routes/aiRoutes'));
app.use('/api/weather', require('./routes/weatherRoutes'));
app.use('/api/mandi', require('./routes/mandiRoutes'));
app.use('/api/doctors', require('./routes/doctorRoutes'));
app.use('/api/consultations', require('./routes/consultationRoutes'));
app.use('/api/chat', require('./routes/chatRoutes'));
app.use('/api/platform', require('./routes/platformRoutes'));
app.use('/api/helpline', require('./routes/helplineRoutes'));
app.use('/api/soil-test', require('./routes/soilTestRoutes'));
app.use('/api/community', require('./routes/communityRoutes'));
app.use('/api/training', require('./routes/trainingRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));
app.use('/api/govt-schemes', require('./routes/govtSchemesRoutes'));
app.use('/api/irrigation', require('./routes/irrigationRoutes'));
app.use('/api/machinery', require('./routes/machineryRoutes'));
app.use('/api/storage', require('./routes/storageRoutes'));
app.use('/api/crop-advisory', require('./routes/cropAdvisoryRoutes'));

// Socket.io events
io.on('connection', (socket) => {
  if (process.env.NODE_ENV === 'development') console.log('Socket connected:', socket.id);

  socket.on('join', (userId) => {
    socket.join(`user_${userId}`);
    if (process.env.NODE_ENV === 'development') console.log(`User ${userId} joined room`);
  });

  socket.on('leave', (userId) => {
    socket.leave(`user_${userId}`);
  });

  // Mandi real-time subscriptions
  socket.on('mandi:subscribe', (data) => {
    const { userId, crops, state } = data;
    if (userId && crops && state) {
      mandiRealtimeService.subscribeUser(userId, crops, state);
      socket.join(`mandi_${state}`);
      
      // Send current cached prices immediately
      const cachedPrices = mandiRealtimeService.getCachedPrices(state);
      socket.emit('mandi:initial_data', {
        prices: cachedPrices,
        timestamp: new Date().toISOString()
      });
    }
  });

  socket.on('mandi:unsubscribe', (data) => {
    const { userId, state } = data;
    if (userId) mandiRealtimeService.unsubscribeUser(userId);
    if (state) socket.leave(`mandi_${state}`);
  });

  socket.on('mandi:force_refresh', async (data) => {
    const { crop, state } = data;
    if (crop && state) {
      const priceData = await mandiRealtimeService.forceRefresh(crop, state);
      socket.emit('mandi:refresh_complete', priceData);
    }
  });

  socket.on('consultation:message', (data) => {
    const { consultationId, message } = data;
    io.to(`consultation_${consultationId}`).emit('consultation:message', message);
  });

  socket.on('join:consultation', (consultationId) => {
    socket.join(`consultation_${consultationId}`);
  });

  socket.on('disconnect', () => {
    if (process.env.NODE_ENV === 'development') console.log('Socket disconnected:', socket.id);
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  if (process.env.NODE_ENV === 'development') console.error('Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// Initialize database and start server
const startServer = async () => {
  try {
    if (process.env.NODE_ENV === 'development') console.log('🔄 Initializing database...');
    try {
      await createTables();
      console.log('✅ Database initialized successfully');
    } catch (dbError) {
      console.warn('⚠️  Database connection failed. Running in degraded mode.');
      if (process.env.NODE_ENV === 'development') console.warn('Error:', dbError.message);
    }

    // Create uploads directory if not exists
    const fs = require('fs');
    const uploadsDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

    server.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      if (process.env.NODE_ENV === 'development') console.log(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
      
      // Start real-time mandi price updates
      mandiRealtimeService.startRealtimeUpdates();
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

process.on('SIGTERM', async () => {
  console.log('SIGTERM received, closing server...');
  mandiRealtimeService.stopRealtimeUpdates();
  await pool.end();
  process.exit(0);
});

startServer();
