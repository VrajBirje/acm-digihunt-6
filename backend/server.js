const express = require('express');
const cors = require('cors');
require('dotenv').config();

const connectDB = require('./config/database');
const wildcardRoutes = require('./routes/wildcardRoutes');
const initializeCodes = require('./utils/initializeCodes');

const app = express();
const PORT = process.env.PORT || 5000;

// Connect MongoDB
connectDB();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api', wildcardRoutes);

// Initialize and start server
app.listen(PORT, async () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
  
  // Initialize valid codes
  await initializeCodes();
});