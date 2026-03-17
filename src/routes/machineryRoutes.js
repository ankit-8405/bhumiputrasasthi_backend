const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const {
  getMachinery, getMachineryById, bookMachinery,
  getMyBookings, getNearbyChc, compareCost
} = require('../controllers/machineryController');

router.get('/', getMachinery);
router.get('/chc/nearby', getNearbyChc);
router.get('/cost-compare', compareCost);
router.get('/bookings/my', authenticate, getMyBookings);
router.post('/book', authenticate, bookMachinery);
router.get('/:id', getMachineryById);

module.exports = router;
