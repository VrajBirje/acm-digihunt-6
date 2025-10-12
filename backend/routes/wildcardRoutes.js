const express = require('express');
const router = express.Router();
const {
  validateCode,
  getUserStatus,
  // getStats,
  healthCheck
} = require('../controllers/wildcardController');

// API Routes
router.post('/validate-code', validateCode);
router.get('/user-status/:userId', getUserStatus);
// router.get('/stats', getStats);
router.get('/health', healthCheck);

module.exports = router;