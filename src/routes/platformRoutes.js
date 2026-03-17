const express = require('express');
const router = express.Router();
const platformController = require('../controllers/platformController');

// Get platform statistics
router.get('/stats', platformController.getPlatformStats);

module.exports = router;
