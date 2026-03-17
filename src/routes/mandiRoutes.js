const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const {
  getMandiPrices, getPriceTrend, getNearbyMandis,
  getMSPData, setPriceAlert, getSellCalculator, getBestMarket, getDashboardPrices,
  getRealtimeStats, getCachedPrices, forceRefresh
} = require('../controllers/mandiController');

router.get('/prices', getMandiPrices);
router.get('/dashboard', getDashboardPrices);  // Optimized for dashboard
router.get('/trend', getPriceTrend);
router.get('/nearby', getNearbyMandis);
router.get('/msp', getMSPData);
router.get('/sell-calculator', getSellCalculator);
router.get('/best-market', getBestMarket);

// Real-time endpoints
router.get('/realtime/stats', getRealtimeStats);
router.get('/realtime/cached', getCachedPrices);
router.post('/realtime/refresh', forceRefresh);

// Protected routes
router.post('/alert', authenticate, setPriceAlert);

module.exports = router;
