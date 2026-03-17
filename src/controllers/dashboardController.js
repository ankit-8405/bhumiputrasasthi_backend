const pool = require('../config/database');
const WeatherService = require('../services/weatherService');
const MandiService = require('../services/mandiService');

/* ─────────────────────────────────────────
   GET /api/dashboard/summary   (auth required)
   Single call — returns everything the
   Dashboard page needs.
───────────────────────────────────────── */
exports.getDashboardSummary = async (req, res) => {
  try {
    const userId = req.user.id;
    const { lat, lon, state } = req.query;

    // 1. User profile + personal stats in parallel
    const [userResult, statsResult] = await Promise.all([
      pool.query(
        'SELECT name, district, state, language FROM users WHERE id = $1',
        [userId]
      ),
      pool.query(
        `SELECT
           (SELECT COUNT(*) FROM consultations          WHERE farmer_id = $1)                        AS total_consultations,
           (SELECT COUNT(*) FROM consultations          WHERE farmer_id = $1 AND status = 'pending') AS pending_consultations,
           (SELECT COUNT(*) FROM disease_detections     WHERE user_id   = $1)                        AS total_detections,
           (SELECT COUNT(*) FROM posts                  WHERE user_id   = $1)                        AS total_posts,
           (SELECT COUNT(*) FROM soil_test_applications WHERE farmer_id = $1)                        AS total_soil_tests,
           (SELECT COUNT(*) FROM training_progress      WHERE user_id   = $1 AND completed = true)   AS completed_trainings,
           (SELECT COUNT(*) FROM notifications          WHERE user_id   = $1 AND is_read   = false)  AS unread_notifications`,
        [userId]
      )
    ]);

    const user  = userResult.rows[0]  || {};
    const stats = statsResult.rows[0] || {};

    // 2. Weather (non-blocking)
    let weather = null;
    try {
      if (lat && lon) {
        weather = await WeatherService.getCurrentWeatherByCoords(
          parseFloat(lat), parseFloat(lon)
        );
      } else if (user.district) {
        weather = await WeatherService.getCurrentWeather(user.district);
      }
    } catch (_) { /* weather is optional */ }

    // 3. Top mandi prices — use optimized dashboard endpoint
    let topPrices = [];
    try {
      const userState = state || user.state || 'Uttar Pradesh';
      const axios = require('axios');
      const mandiResponse = await axios.get(
        `http://localhost:${process.env.PORT || 5000}/api/mandi/dashboard`,
        { params: { state: userState, limit: 3 }, timeout: 3000 }
      );
      if (mandiResponse.data.success) {
        topPrices = mandiResponse.data.data.map(m => ({
          crop_hi:    m.crop_hi,
          crop_en:    m.crop_en,
          price:      m.price,
          trend:      m.trend,
          change:     m.change_percent,
          msp:        m.msp,
          above_msp:  m.above_msp,
          market:     m.market,
          date:       m.date
        }));
      }
    } catch (_) { /* mandi is optional */ }

    // 4. Recent activity — last 6 actions across modules
    let recentActivity = [];
    try {
      const actResult = await pool.query(
        `(SELECT 'detection'        AS type,
                 'रोग पहचान'       AS title_hi,
                 'Disease Detection' AS title_en,
                 created_at
          FROM   disease_detections
          WHERE  user_id = $1)

         UNION ALL

         (SELECT 'consultation',
                 'परामर्श',
                 'Consultation',
                 created_at
          FROM   consultations
          WHERE  farmer_id = $1)

         UNION ALL

         (SELECT 'soil_test',
                 'मिट्टी परीक्षण',
                 'Soil Test',
                 created_at
          FROM   soil_test_applications
          WHERE  farmer_id = $1)

         UNION ALL

         (SELECT 'post',
                 'सामुदायिक पोस्ट',
                 'Community Post',
                 created_at
          FROM   posts
          WHERE  user_id = $1)

         ORDER BY created_at DESC
         LIMIT  6`,
        [userId]
      );
      recentActivity = actResult.rows;
    } catch (_) { /* activity is optional */ }

    return res.json({
      success: true,
      data: {
        user: {
          name:     user.name     || null,
          district: user.district || null,
          state:    user.state    || null
        },
        stats: {
          total_consultations:   parseInt(stats.total_consultations)   || 0,
          pending_consultations: parseInt(stats.pending_consultations) || 0,
          total_detections:      parseInt(stats.total_detections)      || 0,
          total_posts:           parseInt(stats.total_posts)           || 0,
          total_soil_tests:      parseInt(stats.total_soil_tests)      || 0,
          completed_trainings:   parseInt(stats.completed_trainings)   || 0,
          unread_notifications:  parseInt(stats.unread_notifications)  || 0
        },
        weather: weather ? {
          temp:        weather.temp,
          description: weather.description,
          humidity:    weather.humidity,
          location:    weather.location
        } : null,
        top_mandi_prices: topPrices,
        recent_activity:  recentActivity
      }
    });
  } catch (error) {
    console.error('Dashboard summary error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load dashboard' });
  }
};

/* ─────────────────────────────────────────
   GET /api/dashboard/quick-stats  (auth required)
   Lightweight — just notification & pending counts.
───────────────────────────────────────── */
exports.getQuickStats = async (req, res) => {
  try {
    const userId = req.user.id;
    const result = await pool.query(
      `SELECT
         (SELECT COUNT(*) FROM notifications
          WHERE  user_id   = $1 AND is_read = false)                                    AS unread_notifications,
         (SELECT COUNT(*) FROM consultations
          WHERE  farmer_id = $1 AND status  = 'pending')                                AS pending_consultations,
         (SELECT COUNT(*) FROM soil_test_applications
          WHERE  farmer_id = $1 AND status NOT IN ('completed','approved'))             AS active_soil_tests`,
      [userId]
    );
    return res.json({ success: true, stats: result.rows[0] });
  } catch (error) {
    console.error('Quick stats error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch stats' });
  }
};

/* ─────────────────────────────────────────
   GET /api/dashboard/platform-stats  (public)
   Platform-wide counts for the home/landing page.
───────────────────────────────────────── */
exports.getPlatformStats = async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         (SELECT COUNT(*) FROM users)              AS total_farmers,
         (SELECT COUNT(*) FROM posts)              AS total_posts,
         (SELECT COUNT(*) FROM consultations)      AS total_consultations,
         (SELECT COUNT(*) FROM disease_detections) AS total_detections`
    );
    const row = result.rows[0] || {};
    return res.json({
      success: true,
      stats: {
        total_farmers:       parseInt(row.total_farmers)       || 0,
        total_posts:         parseInt(row.total_posts)         || 0,
        total_consultations: parseInt(row.total_consultations) || 0,
        total_detections:    parseInt(row.total_detections)    || 0
      }
    });
  } catch (error) {
    console.error('Platform stats error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch platform stats' });
  }
};
