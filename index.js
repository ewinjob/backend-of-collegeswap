// 1. Load environment variables from .env
require('dotenv').config();

// 2. Import Express & CORS
const express = require('express');
const cors = require('cors');
const path = require('path');

// 3. Connect to Database & Seed Initial Products if empty
require('./db/connection');
const mongoose = require('mongoose');
const seedInitialProducts = require('./db/seedProducts');
const seedInitialColleges = require('./db/seedColleges');
mongoose.connection.once('open', () => {
  seedInitialProducts();
  seedInitialColleges();
});

// 4. Import Router
const router = require('./routes/router');

// 5. Create Express Server Instance
const server = express();

// 6. Apply Middlewares — Allow frontend origins (localhost dev + deployed)
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:3000',
  process.env.FRONTEND_URL,
].filter(Boolean);

server.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (Postman, curl) or whitelisted origins
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`CORS blocked: origin ${origin} not allowed`));
    }
  },
  credentials: true,
}));

server.use(express.json({ limit: '10mb' })); // Parse JSON request bodies (supports base64 image uploads)
server.use(express.urlencoded({ limit: '10mb', extended: true }));
const uploadsDirectory = process.env.UPLOADS_DIR
  ? path.resolve(process.env.UPLOADS_DIR)
  : path.join(__dirname, 'uploads');
server.use('/uploads', express.static(uploadsDirectory, {
  acceptRanges: true,
  maxAge: '1d',
  setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
}));

// 7. Mount Application Routes — only under /api (removes duplicate root mount)
server.use('/api', router);

// 8. Health Check Route
server.get('/', (req, res) => {
  res.send(`
    <div style="font-family: sans-serif; text-align: center; padding: 50px;">
      <h1 style="color: #0284c7;">🎓 CollegeSwap Kerala Server is Live!</h1>
      <p style="color: #64748b;">MERN Stack Backend running smoothly.</p>
      <p><a href="/api/products" style="color: #0284c7;">View API Products JSON</a></p>
    </div>
  `);
});

// 9. 404 handler for unknown API routes
server.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found` });
});

// 10. Global error handler
server.use((err, req, res, next) => {
  console.error('Unhandled server error:', err.message);
  res.status(500).json({ error: 'Internal server error', details: err.message });
});

// 11. Define Port & Start Server
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`🚀 CollegeSwap server running at http://localhost:${PORT}`);
  console.log(`📦 Allowed frontend origins: ${allowedOrigins.join(', ')}`);
});
