const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const trainingController = require('../controllers/trainingController');

// Public routes
router.get('/modules', trainingController.getModules);
router.get('/modules/:moduleId/quiz', trainingController.getQuiz);

// Protected routes
router.get('/progress', authenticate, trainingController.getProgress);
router.post('/modules/:moduleId/complete', authenticate, trainingController.markCompleted);
router.post('/modules/:moduleId/quiz/submit', trainingController.submitQuiz);

module.exports = router;
