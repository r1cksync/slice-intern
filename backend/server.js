const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const http = require('http');
const socketIo = require('socket.io');
const { initializeS3, ensureBucketExists } = require('./config/s3');

// Load environment variables
dotenv.config();

// Import routes
const authRoutes = require('./routes/auth');
const candidateRoutes = require('./routes/candidates');
const interviewRoutes = require('./routes/interviews');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static file serving for uploads
app.use('/uploads', express.static('uploads'));

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('MongoDB connected successfully'))
  .catch(err => console.error('MongoDB connection error:', err));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/candidates', candidateRoutes);
app.use('/api/interviews', interviewRoutes);
app.use('/api/jobs', require('./routes/jobs'));

// Socket.io for real-time communication
io.on('connection', (socket) => {
  console.log('New client connected:', socket.id);

  socket.on('join-interview', (interviewId) => {
    socket.join(interviewId);
    console.log(`Socket ${socket.id} joined interview ${interviewId}`);
  });

  socket.on('interview-update', (data) => {
    socket.to(data.interviewId).emit('interview-updated', data);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    success: false, 
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : {}
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ 
    success: false, 
    message: 'API route not found' 
  });
});

const PORT = process.env.PORT || 5000;

// Initialize services on server start
const initializeServices = async () => {
  try {
    // Initialize S3 configuration - S3 is required
    initializeS3();
    await ensureBucketExists();
    console.log('S3 services initialized successfully');
  } catch (error) {
    console.error('CRITICAL: S3 initialization failed:', error.message);
    console.error('Server cannot start without S3 configuration. Please check your AWS credentials.');
    process.exit(1);
  }
};

server.listen(PORT, async () => {
  console.log(`Server running on port ${PORT}`);
  await initializeServices();
});

module.exports = { app, io };