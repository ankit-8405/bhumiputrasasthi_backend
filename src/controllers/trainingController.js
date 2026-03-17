const pool = require('../config/database');

// Training content - YouTube video modules
const TRAINING_MODULES = [
  {
    id: 1, category: 'modern_farming',
    title_hi: 'SRI विधि से धान की खेती', title_en: 'SRI Method Rice Farming',
    youtube_id: 'dQw4w9WgXcQ', duration: '12:30', views: 1200,
    desc_hi: 'कम पानी और कम बीज से ज़्यादा पैदावार', desc_en: 'Higher yield with less water and seeds'
  },
  {
    id: 2, category: 'organic_farming',
    title_hi: 'जैविक खाद कैसे बनाएं', title_en: 'How to Make Organic Fertilizer',
    youtube_id: 'dQw4w9WgXcQ', duration: '08:45', views: 850,
    desc_hi: 'घर पर वर्मीकम्पोस्ट और जीवामृत बनाएं', desc_en: 'Make vermicompost and jeevamrit at home'
  },
  {
    id: 3, category: 'drip_irrigation',
    title_hi: 'ड्रिप सिंचाई कैसे लगाएं', title_en: 'How to Install Drip Irrigation',
    youtube_id: 'dQw4w9WgXcQ', duration: '15:20', views: 2100,
    desc_hi: '60% पानी बचाएं और बेहतर फसल पाएं', desc_en: 'Save 60% water and get better crops'
  },
  {
    id: 4, category: 'pest_management',
    title_hi: 'कीट प्रबंधन - जैविक तरीके', title_en: 'Pest Management - Organic Methods',
    youtube_id: 'dQw4w9WgXcQ', duration: '10:15', views: 1800,
    desc_hi: 'बिना रसायन के कीट नियंत्रण', desc_en: 'Pest control without chemicals'
  },
  {
    id: 5, category: 'govt_schemes',
    title_hi: 'PM किसान सम्मान निधि कैसे लें', title_en: 'How to Get PM Kisan Samman Nidhi',
    youtube_id: 'dQw4w9WgXcQ', duration: '06:30', views: 5200,
    desc_hi: 'सरकारी योजनाओं का लाभ उठाएं', desc_en: 'Take advantage of government schemes'
  },
  {
    id: 6, category: 'market_linkage',
    title_hi: 'FPO से जुड़ें और बेहतर दाम पाएं', title_en: 'Join FPO for Better Prices',
    youtube_id: 'dQw4w9WgXcQ', duration: '09:00', views: 980,
    desc_hi: 'किसान उत्पादक संगठन से लाभ', desc_en: 'Benefits of Farmer Producer Organizations'
  },
  {
    id: 7, category: 'modern_farming',
    title_hi: 'गेहूं की उन्नत खेती', title_en: 'Advanced Wheat Farming',
    youtube_id: 'dQw4w9WgXcQ', duration: '11:00', views: 3200,
    desc_hi: 'उन्नत बीज और आधुनिक तकनीक', desc_en: 'Improved seeds and modern techniques'
  },
  {
    id: 8, category: 'horticulture',
    title_hi: 'सब्जी की खेती में मुनाफा', title_en: 'Profit in Vegetable Farming',
    youtube_id: 'dQw4w9WgXcQ', duration: '14:30', views: 4100,
    desc_hi: 'पॉलीहाउस और संरक्षित खेती', desc_en: 'Polyhouse and protected farming'
  }
];

const QUIZ_QUESTIONS = {
  1: [
    { q: 'SRI विधि में बीज की कितनी मात्रा लगती है?', options: ['5 kg/acre', '2 kg/acre', '10 kg/acre', '15 kg/acre'], ans: 1 },
    { q: 'SRI विधि में रोपाई की उम्र कितनी होनी चाहिए?', options: ['25-30 दिन', '8-12 दिन', '40 दिन', '15 दिन'], ans: 1 },
    { q: 'SRI से पैदावार कितनी बढ़ती है?', options: ['10-20%', '50-100%', '200%', '5%'], ans: 1 }
  ],
  2: [
    { q: 'वर्मीकम्पोस्ट बनाने में कितने दिन लगते हैं?', options: ['10 दिन', '45-60 दिन', '6 महीने', '1 साल'], ans: 1 },
    { q: 'जीवामृत में क्या नहीं होता?', options: ['गाय का गोबर', 'यूरिया', 'बेसन', 'गुड़'], ans: 1 },
    { q: 'जैविक खाद का मुख्य फायदा क्या है?', options: ['सस्ता है', 'मिट्टी की सेहत सुधरती है', 'जल्दी असर', 'कम मेहनत'], ans: 1 }
  ]
};

// Get all training modules
exports.getModules = async (req, res) => {
  try {
    const { category } = req.query;
    let modules = TRAINING_MODULES;
    if (category && category !== 'all') {
      modules = modules.filter(m => m.category === category);
    }
    res.json({ success: true, modules, count: modules.length });
  } catch (error) {
    if (process.env.NODE_ENV === 'development') console.error('Training Modules Error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch training modules' });
  }
};

// Get user's training progress
exports.getProgress = async (req, res) => {
  try {
    const userId = req.user.id;
    const result = await pool.query(
      'SELECT * FROM training_progress WHERE user_id = $1',
      [userId]
    );
    const progress = {};
    result.rows.forEach(row => { progress[row.module_id] = row; });
    res.json({ success: true, progress });
  } catch (error) {
    if (process.env.NODE_ENV === 'development') console.error('Training Progress Error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch progress' });
  }
};

// Mark module as completed
exports.markCompleted = async (req, res) => {
  try {
    const { moduleId } = req.params;
    const { score } = req.body;
    const userId = req.user.id;

    await pool.query(
      `INSERT INTO training_progress (user_id, module_id, completed, score, completed_at)
       VALUES ($1, $2, true, $3, NOW())
       ON CONFLICT (user_id, module_id) DO UPDATE SET completed = true, score = $3, completed_at = NOW()`,
      [userId, parseInt(moduleId), score || 0]
    );

    res.json({ success: true, message: 'Progress saved' });
  } catch (error) {
    if (process.env.NODE_ENV === 'development') console.error('Mark Completed Error:', error);
    res.status(500).json({ success: false, message: 'Failed to save progress' });
  }
};

// Get quiz for a module
exports.getQuiz = async (req, res) => {
  try {
    const { moduleId } = req.params;
    const questions = QUIZ_QUESTIONS[parseInt(moduleId)];
    if (!questions) {
      return res.json({ success: true, questions: [], hasQuiz: false });
    }
    // Return questions without answers
    const sanitized = questions.map(({ q, options }) => ({ q, options }));
    res.json({ success: true, questions: sanitized, hasQuiz: true });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch quiz' });
  }
};

// Submit quiz answers
exports.submitQuiz = async (req, res) => {
  try {
    const { moduleId } = req.params;
    const { answers } = req.body; // array of selected indices
    const userId = req.user?.id;

    const questions = QUIZ_QUESTIONS[parseInt(moduleId)];
    if (!questions) return res.json({ success: true, score: 100, correct: 0, total: 0 });

    let correct = 0;
    questions.forEach((q, i) => {
      if (answers[i] === q.ans) correct++;
    });
    const score = Math.round((correct / questions.length) * 100);

    // Save progress if authenticated
    if (userId && score >= 60) {
      await pool.query(
        `INSERT INTO training_progress (user_id, module_id, completed, score, completed_at)
         VALUES ($1, $2, $3, $4, NOW())
         ON CONFLICT (user_id, module_id) DO UPDATE SET completed = $3, score = GREATEST(training_progress.score, $4), completed_at = NOW()`,
        [userId, parseInt(moduleId), score >= 60, score]
      );
    }

    res.json({ success: true, score, correct, total: questions.length, passed: score >= 60 });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to submit quiz' });
  }
};
