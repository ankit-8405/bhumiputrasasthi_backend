const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const {
  getAllSchemes, getSchemeById, saveScheme,
  checkEligibility, getDeadlines
} = require('../controllers/govtSchemesController');

router.get('/', getAllSchemes);
router.get('/deadlines', getDeadlines);
router.post('/eligibility-check', checkEligibility);
router.get('/:id', getSchemeById);
router.post('/:id/save', authenticate, saveScheme);

module.exports = router;
