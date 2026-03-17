const AIService = require('../services/aiService');
const pool = require('../config/database');

// Chat with AI
exports.chat = async (req, res) => {
  try {
    const { message, context } = req.body;
    const userId = req.user?.id;

    if (!message) {
      return res.status(400).json({ success: false, message: 'Message is required' });
    }

    // Get user context from database
    const userContext = context || {};
    if (userId) {
      const userQuery = await pool.query(
        'SELECT location, state, district FROM users WHERE id = $1',
        [userId]
      );
      if (userQuery.rows[0]) {
        userContext.location = userQuery.rows[0].location;
        userContext.state = userQuery.rows[0].state;
        userContext.district = userQuery.rows[0].district;
      }
    }

    // Get AI response
    const aiResponse = await AIService.chat(message, userContext);

    // Save conversation to database (optional)
    if (userId) {
      try {
        // Get or create a chat session for this user
        let sessionResult = await pool.query(
          `SELECT id FROM chat_sessions WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1`,
          [userId]
        );
        let sessionId;
        if (sessionResult.rows.length === 0) {
          const newSession = await pool.query(
            `INSERT INTO chat_sessions (user_id, category) VALUES ($1, 'general') RETURNING id`,
            [userId]
          );
          sessionId = newSession.rows[0].id;
        } else {
          sessionId = sessionResult.rows[0].id;
        }
        await pool.query(
          `INSERT INTO ai_chat_messages (session_id, user_id, role, content, created_at)
           VALUES ($1, $2, 'user', $3, NOW())`,
          [sessionId, userId, message]
        );
        await pool.query(
          `INSERT INTO ai_chat_messages (session_id, user_id, role, content, created_at)
           VALUES ($1, $2, 'assistant', $3, NOW())`,
          [sessionId, userId, JSON.stringify(aiResponse)]
        );
      } catch (dbError) {
        console.log('⚠️ Chat history save skipped:', dbError.message);
      }
    }

    res.json({
      success: true,
      response: aiResponse
    });
  } catch (error) {
    console.error('AI Chat Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'AI service error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Analyze image for disease detection
exports.analyzeImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Image is required' });
    }

    const { crop, location, description } = req.body;
    const userId = req.user?.id;

    const context = {
      crop: crop || 'unknown',
      location: location || 'unknown',
      description: description || ''
    };

    console.log('📸 Image Analysis Request:', {
      size: req.file.size,
      type: req.file.mimetype,
      crop: context.crop,
      location: context.location,
      description: context.description
    });

    // Analyze image with AI
    const analysis = await AIService.analyzeImage(req.file.buffer, context);

    console.log('✅ Image Analysis Complete:', analysis);

    // Save detection to database
    if (userId) {
      try {
        await pool.query(
          `INSERT INTO disease_detections (user_id, image_url, confidence, ai_response, created_at)
           VALUES ($1, $2, $3, $4, NOW())`,
          [userId, req.file.filename || 'uploaded-image.jpg', analysis.confidence, JSON.stringify(analysis)]
        );
      } catch (dbError) {
        console.log('⚠️ Database save skipped:', dbError.message);
      }
    }

    res.json({
      success: true,
      analysis
    });
  } catch (error) {
    console.error('❌ Image Analysis Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Image analysis failed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Get daily planner
exports.getDailyPlan = async (req, res) => {
  try {
    const userId = req.user.id;

    // Get farmer data
    const farmerQuery = await pool.query(
      `SELECT u.location, u.state, u.district, f.primary_crop
       FROM users u
       LEFT JOIN farmers f ON u.id = f.user_id
       WHERE u.id = $1`,
      [userId]
    );

    const farmerData = farmerQuery.rows[0] || {};

    // Get current crops
    const cropsQuery = await pool.query(
      `SELECT crop_name, status FROM crops 
       WHERE farmer_id = (SELECT id FROM farmers WHERE user_id = $1)
       AND status = 'active'`,
      [userId]
    );

    farmerData.crops = cropsQuery.rows;

    // TODO: Integrate weather API
    farmerData.weather = {
      temp: 32,
      rain: false
    };

    farmerData.season = exports.getCurrentSeason();

    // Generate daily plan
    const plan = await AIService.generateDailyPlan(farmerData);

    res.json({
      success: true,
      plan
    });
  } catch (error) {
    console.error('Daily Plan Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to generate daily plan' 
    });
  }
};

// Voice to text (for future implementation)
exports.voiceToText = async (req, res) => {
  try {
    // TODO: Implement speech-to-text
    // Can use Google Speech-to-Text API or Web Speech API on frontend
    
    res.json({
      success: true,
      message: 'Voice feature coming soon',
      text: ''
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Voice processing failed' });
  }
};

// Emergency alert
exports.emergencyAlert = async (req, res) => {
  try {
    const { alertType, description, location } = req.body;
    const userId = req.user.id;

    // Get AI emergency response
    const aiResponse = await AIService.chat(
      `EMERGENCY: ${alertType} - ${description}`,
      { location, emergency: true }
    );

    // Save alert
    await pool.query(
      `INSERT INTO notifications (user_id, title, message, type, data, created_at)
       VALUES ($1, $2, $3, $4, $5, NOW())`,
      [
        userId,
        `🚨 Emergency: ${alertType}`,
        aiResponse.message,
        'emergency',
        JSON.stringify(aiResponse)
      ]
    );

    res.json({
      success: true,
      response: aiResponse,
      message: 'Emergency alert processed'
    });
  } catch (error) {
    console.error('Emergency Alert Error:', error);
    res.status(500).json({ success: false, message: 'Emergency processing failed' });
  }
};

// Helper: Get current season
exports.getCurrentSeason = () => {
  const month = new Date().getMonth() + 1;
  if (month >= 3 && month <= 6) return 'garmi'; // Summer
  if (month >= 7 && month <= 10) return 'barish'; // Monsoon
  return 'sardi'; // Winter
};
