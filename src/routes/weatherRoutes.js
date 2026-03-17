const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const weatherController = require('../controllers/weatherController');

// Public routes
router.get('/current', weatherController.getCurrentWeather);
router.get('/forecast', weatherController.getForecast);
router.get('/hourly', weatherController.getHourlyForecast);
router.get('/alerts', weatherController.getAlerts);

// Protected routes (with user location)
router.get('/current-auth', authenticate, weatherController.getCurrentWeather);
router.get('/forecast-auth', authenticate, weatherController.getForecast);

module.exports = router;
