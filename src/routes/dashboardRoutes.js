const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { getDashboardSummary, getQuickStats, getPlatformStats } = require('../controllers/dashboardController');

router.get('/platform-stats', getPlatformStats);             // public
router.get('/summary',        authenticate, getDashboardSummary);
router.get('/quick-stats',    authenticate, getQuickStats);

module.exports = router;
