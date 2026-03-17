const express = require('express');
const router = express.Router();
const multer = require('multer');
const { authenticate } = require('../middleware/auth');
const aiController = require('../controllers/aiController');

// Configure multer for image upload
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only images are allowed'));
    }
  }
});

// Public routes (can work without login for demo)
router.post('/chat', aiController.chat);
router.post('/analyze-image', upload.single('image'), aiController.analyzeImage);

// Protected routes (require authentication)
router.post('/chat-auth', authenticate, aiController.chat);
router.post('/analyze-image-auth', authenticate, upload.single('image'), aiController.analyzeImage);
router.get('/daily-plan', authenticate, aiController.getDailyPlan);
router.post('/emergency', authenticate, aiController.emergencyAlert);
router.post('/voice-to-text', authenticate, aiController.voiceToText);

module.exports = router;
