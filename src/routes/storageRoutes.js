const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const {
  getStorageTips, getNearbyWarehouses, bookStorage,
  getMarketTiming, getSellVsStore
} = require('../controllers/storageController');

router.get('/tips', getStorageTips);
router.get('/warehouses', getNearbyWarehouses);
router.get('/market-timing', getMarketTiming);
router.get('/sell-vs-store', getSellVsStore);
router.post('/book', authenticate, bookStorage);

module.exports = router;
