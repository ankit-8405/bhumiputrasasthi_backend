const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const {
  getIrrigationAdvice, calculateWaterNeed, getCropList,
  calculateSubsidy, saveSchedule, getMethods, getTips
} = require('../controllers/irrigationController');

router.get('/crops', getCropList);
router.get('/methods', getMethods);
router.get('/tips', getTips);
router.get('/advice', getIrrigationAdvice);
router.get('/calculate', calculateWaterNeed);
router.get('/subsidy', calculateSubsidy);
router.post('/schedule', authenticate, saveSchedule);

module.exports = router;
