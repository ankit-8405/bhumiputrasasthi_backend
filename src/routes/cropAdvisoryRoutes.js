const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const {
  getCropRecommendations,
  getSoilHealthAdvice,
  getFertilizerAdvice,
  getPestCalendar,
  getSeasonGuide,
  saveCropProfile,
} = require('../controllers/cropAdvisoryController');

router.get('/recommend', getCropRecommendations);        // Public
router.get('/soil-health', getSoilHealthAdvice);         // Public
router.get('/fertilizer', getFertilizerAdvice);          // Public
router.get('/pest-calendar', getPestCalendar);           // Public
router.get('/season-guide', getSeasonGuide);             // Public
router.post('/profile', authenticate, saveCropProfile);  // Auth required

module.exports = router;
