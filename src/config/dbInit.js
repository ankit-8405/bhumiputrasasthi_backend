require('dotenv').config({ path: __dirname + '/../../.env' });
const pool = require('./database');

const createTables = async () => {
  try {
    console.log('🔄 Creating database tables...');

    // Users Table (Farmers + Doctors)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        mobile VARCHAR(15) UNIQUE NOT NULL,
        name VARCHAR(100),
        email VARCHAR(100),
        role VARCHAR(20) DEFAULT 'farmer' CHECK (role IN ('farmer', 'doctor', 'admin')),
        aadhaar_last4 VARCHAR(4),
        is_verified BOOLEAN DEFAULT false,
        profile_pic TEXT,
        location VARCHAR(200),
        state VARCHAR(50),
        district VARCHAR(50),
        village VARCHAR(100),
        language VARCHAR(10) DEFAULT 'hi',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Doctor Details Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS doctors (
        id SERIAL PRIMARY KEY,
        user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE CASCADE,
        specialization VARCHAR(100),
        experience_years INTEGER,
        degree VARCHAR(200),
        registration_no VARCHAR(100),
        degree_certificate TEXT,
        is_approved BOOLEAN DEFAULT false,
        rating DECIMAL(2,1) DEFAULT 0.0,
        total_reviews INTEGER DEFAULT 0,
        consultation_fee INTEGER DEFAULT 0,
        is_online BOOLEAN DEFAULT false,
        bio TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Farmer Details Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS farmers (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        land_size DECIMAL(10,2),
        land_unit VARCHAR(20) DEFAULT 'acre',
        farming_type VARCHAR(50),
        primary_crop VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Crops Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS crops (
        id SERIAL PRIMARY KEY,
        farmer_id INTEGER REFERENCES farmers(id) ON DELETE CASCADE,
        crop_name VARCHAR(100) NOT NULL,
        crop_type VARCHAR(50),
        sowing_date DATE,
        expected_harvest DATE,
        land_area DECIMAL(10,2),
        status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'harvested', 'failed')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Diseases Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS diseases (
        id SERIAL PRIMARY KEY,
        name VARCHAR(200) NOT NULL,
        category VARCHAR(50),
        symptoms TEXT,
        treatment TEXT,
        prevention TEXT,
        severity VARCHAR(20) CHECK (severity IN ('low', 'medium', 'high')),
        affected_crops TEXT[],
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Disease Detection History
    await pool.query(`
      CREATE TABLE IF NOT EXISTS disease_detections (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        crop_id INTEGER REFERENCES crops(id),
        disease_id INTEGER REFERENCES diseases(id),
        image_url TEXT,
        confidence DECIMAL(5,2),
        ai_response JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Consultations Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS consultations (
        id SERIAL PRIMARY KEY,
        farmer_id INTEGER REFERENCES users(id),
        doctor_id INTEGER REFERENCES users(id),
        consultation_type VARCHAR(20) CHECK (consultation_type IN ('chat', 'audio', 'video')),
        status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'ongoing', 'completed', 'cancelled')),
        scheduled_at TIMESTAMP,
        started_at TIMESTAMP,
        ended_at TIMESTAMP,
        fee INTEGER,
        payment_status VARCHAR(20) DEFAULT 'pending',
        notes TEXT,
        prescription TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Chat Messages
    await pool.query(`
      CREATE TABLE IF NOT EXISTS messages (
        id SERIAL PRIMARY KEY,
        consultation_id INTEGER REFERENCES consultations(id),
        sender_id INTEGER REFERENCES users(id),
        message_type VARCHAR(20) DEFAULT 'text' CHECK (message_type IN ('text', 'image', 'audio', 'video')),
        content TEXT,
        media_url TEXT,
        is_read BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Community Posts
    await pool.query(`
      CREATE TABLE IF NOT EXISTS posts (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        title VARCHAR(200),
        content TEXT,
        media_url TEXT,
        media_type VARCHAR(20),
        category VARCHAR(50),
        likes_count INTEGER DEFAULT 0,
        comments_count INTEGER DEFAULT 0,
        is_verified BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Post Comments
    await pool.query(`
      CREATE TABLE IF NOT EXISTS comments (
        id SERIAL PRIMARY KEY,
        post_id INTEGER REFERENCES posts(id) ON DELETE CASCADE,
        user_id INTEGER REFERENCES users(id),
        content TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Post Likes
    await pool.query(`
      CREATE TABLE IF NOT EXISTS post_likes (
        id SERIAL PRIMARY KEY,
        post_id INTEGER REFERENCES posts(id) ON DELETE CASCADE,
        user_id INTEGER REFERENCES users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(post_id, user_id)
      )
    `);

    // Training Content
    await pool.query(`
      CREATE TABLE IF NOT EXISTS training_content (
        id SERIAL PRIMARY KEY,
        title VARCHAR(200) NOT NULL,
        description TEXT,
        content_type VARCHAR(20) CHECK (content_type IN ('video', 'article', 'pdf')),
        content_url TEXT,
        thumbnail_url TEXT,
        category VARCHAR(50),
        duration INTEGER,
        views_count INTEGER DEFAULT 0,
        is_featured BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Mandi Prices
    await pool.query(`
      CREATE TABLE IF NOT EXISTS mandi_prices (
        id SERIAL PRIMARY KEY,
        commodity VARCHAR(100) NOT NULL,
        market_name VARCHAR(200),
        state VARCHAR(50),
        district VARCHAR(50),
        min_price DECIMAL(10,2),
        max_price DECIMAL(10,2),
        modal_price DECIMAL(10,2),
        price_date DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Weather Alerts
    await pool.query(`
      CREATE TABLE IF NOT EXISTS weather_alerts (
        id SERIAL PRIMARY KEY,
        alert_type VARCHAR(50),
        severity VARCHAR(20) CHECK (severity IN ('low', 'medium', 'high', 'critical')),
        title VARCHAR(200),
        description TEXT,
        affected_areas TEXT[],
        valid_from TIMESTAMP,
        valid_until TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // OTP Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS otps (
        id SERIAL PRIMARY KEY,
        mobile VARCHAR(15) NOT NULL,
        otp VARCHAR(6) NOT NULL,
        expires_at TIMESTAMP NOT NULL,
        is_used BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Notifications
    await pool.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        title VARCHAR(200),
        message TEXT,
        type VARCHAR(50),
        is_read BOOLEAN DEFAULT false,
        data JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Labs/Testing Centers Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS labs (
        lab_id SERIAL PRIMARY KEY,
        lab_name VARCHAR(255) NOT NULL,
        lab_type VARCHAR(50) NOT NULL,
        contact_person VARCHAR(255),
        mobile VARCHAR(15) NOT NULL,
        email VARCHAR(255),
        address TEXT,
        state VARCHAR(100),
        district VARCHAR(100),
        pincode VARCHAR(10),
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Soil Test Applications Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS soil_test_applications (
        id SERIAL PRIMARY KEY,
        application_id VARCHAR(50) UNIQUE NOT NULL,
        farmer_id INTEGER REFERENCES users(id),
        full_name VARCHAR(255) NOT NULL,
        mobile VARCHAR(15) NOT NULL,
        email VARCHAR(255),
        gender VARCHAR(20),
        state VARCHAR(100) NOT NULL,
        district VARCHAR(100) NOT NULL,
        block VARCHAR(100) NOT NULL,
        village VARCHAR(100) NOT NULL,
        gps_latitude DECIMAL(10, 8),
        gps_longitude DECIMAL(11, 8),
        land_ownership VARCHAR(50),
        land_area DECIMAL(10, 2),
        land_unit VARCHAR(20),
        soil_type VARCHAR(100),
        current_crop VARCHAR(100),
        planned_crop VARCHAR(100),
        collection_method VARCHAR(50),
        soil_photo_url TEXT,
        preferred_lab VARCHAR(50),
        assigned_lab_id INTEGER REFERENCES labs(lab_id),
        status VARCHAR(50) DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Soil Test Reports Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS soil_test_reports (
        report_id SERIAL PRIMARY KEY,
        application_id VARCHAR(50) UNIQUE REFERENCES soil_test_applications(application_id),
        uploaded_by_lab_id INTEGER REFERENCES labs(lab_id),
        ph_value DECIMAL(4, 2),
        nitrogen DECIMAL(10, 2),
        phosphorus DECIMAL(10, 2),
        potassium DECIMAL(10, 2),
        organic_carbon DECIMAL(10, 2),
        electrical_conductivity DECIMAL(10, 2),
        sulfur DECIMAL(10, 2),
        zinc DECIMAL(10, 2),
        iron DECIMAL(10, 2),
        manganese DECIMAL(10, 2),
        copper DECIMAL(10, 2),
        boron DECIMAL(10, 2),
        soil_texture VARCHAR(100),
        additional_notes TEXT,
        reviewed_by_doctor_id INTEGER REFERENCES users(id),
        soil_health_status VARCHAR(50),
        nutrient_deficiency TEXT,
        recommended_fertilizers TEXT,
        recommended_crops TEXT,
        irrigation_advice TEXT,
        soil_improvement_tips TEXT,
        doctor_notes TEXT,
        reviewed_at TIMESTAMP,
        is_published BOOLEAN DEFAULT false,
        approved_by_doctor_id INTEGER REFERENCES users(id),
        approved_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Soil Test Status Logs Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS soil_test_status_logs (
        log_id SERIAL PRIMARY KEY,
        application_id VARCHAR(50) REFERENCES soil_test_applications(application_id),
        status VARCHAR(50) NOT NULL,
        updated_by INTEGER,
        updated_by_role VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Helplines
    await pool.query(`
      CREATE TABLE IF NOT EXISTS helplines (
        id SERIAL PRIMARY KEY,
        type VARCHAR(30) NOT NULL,
        title_hi VARCHAR(200) NOT NULL,
        title_en VARCHAR(200) NOT NULL,
        value VARCHAR(300) NOT NULL,
        description_hi TEXT,
        description_en TEXT,
        icon VARCHAR(10) DEFAULT '📞',
        color VARCHAR(20) DEFAULT '#4CAF50',
        is_active BOOLEAN DEFAULT true,
        sort_order INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Seed helplines only if table is empty
    const hlCount = await pool.query('SELECT COUNT(*) FROM helplines');
    if (parseInt(hlCount.rows[0].count) === 0) {
      await pool.query(`
        INSERT INTO helplines (type, title_hi, title_en, value, description_hi, description_en, icon, color, sort_order) VALUES
        ('phone',    'टोल-फ्री कॉल',          'Toll-Free Call',           '1800-180-1551',                             '24x7 उपलब्ध | निःशुल्क कॉल',   '24x7 Available | Free Call',      '📞', '#4CAF50', 1),
        ('sms',      'SMS भेजें',              'Send SMS',                  '51969',                                     'अपनी समस्या SMS करें',          'SMS your problem',                '💬', '#2196F3', 2),
        ('email',    'ईमेल भेजें',             'Send Email',                'helpdesk@krishi.gov.in',                   'विस्तृत शिकायत के लिए',          'For detailed complaints',         '📧', '#FF9800', 3),
        ('whatsapp', 'WhatsApp पर संपर्क करें', 'Contact on WhatsApp',       '+919876543210',                            'तुरंत जवाब पाएं',               'Get instant response',            '💚', '#25D366', 4),
        ('portal',   'ऑनलाइन शिकायत पोर्टल',   'Online Complaint Portal',   'https://pgportal.gov.in',                  'ट्रैकिंग नंबर के साथ',           'With tracking number',            '🌐', '#9C27B0', 5),
        ('app',      'Kisan Suvidha App',       'Kisan Suvidha App',         'https://play.google.com/store/apps/details?id=com.negd.ksapp', 'Play Store से डाउनलोड करें', 'Download from Play Store', '📱', '#E91E63', 6)
      `);
    }

    // Training Progress
    await pool.query(`
      CREATE TABLE IF NOT EXISTS training_progress (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        module_id INTEGER NOT NULL,
        completed BOOLEAN DEFAULT false,
        score INTEGER DEFAULT 0,
        completed_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, module_id)
      )
    `);

    // Chat Sessions (for AI chat history)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS chat_sessions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        category VARCHAR(50) DEFAULT 'general',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Chat Messages (for AI chat history)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS ai_chat_messages (
        id SERIAL PRIMARY KEY,
        session_id INTEGER REFERENCES chat_sessions(id) ON DELETE CASCADE,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        role VARCHAR(10) CHECK (role IN ('user', 'assistant')),
        content TEXT,
        image_url TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Machinery Bookings
    await pool.query(`
      CREATE TABLE IF NOT EXISTS machinery_bookings (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        machinery_id INTEGER NOT NULL,
        machinery_name VARCHAR(200),
        booking_date DATE NOT NULL,
        duration_hours INTEGER NOT NULL,
        total_cost DECIMAL(10,2),
        contact_mobile VARCHAR(15),
        location VARCHAR(200),
        status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending','confirmed','completed','cancelled')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Storage Bookings
    await pool.query(`
      CREATE TABLE IF NOT EXISTS storage_bookings (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        warehouse_id INTEGER NOT NULL,
        crop VARCHAR(100) NOT NULL,
        quantity_mt DECIMAL(10,2) NOT NULL,
        from_date DATE NOT NULL,
        to_date DATE,
        contact_mobile VARCHAR(15),
        status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending','confirmed','completed','cancelled')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Saved Schemes
    await pool.query(`
      CREATE TABLE IF NOT EXISTS saved_schemes (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        scheme_id INTEGER NOT NULL,
        saved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, scheme_id)
      )
    `);

    // Price Alerts (used by mandiController.setPriceAlert)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS price_alerts (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        commodity VARCHAR(100) NOT NULL,
        target_price DECIMAL(10,2) NOT NULL,
        alert_type VARCHAR(10) NOT NULL CHECK (alert_type IN ('above','below')),
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, commodity, alert_type)
      )
    `);

    // Irrigation Schedules (used by irrigationController.saveSchedule)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS irrigation_schedules (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE UNIQUE,
        crop VARCHAR(100),
        area DECIMAL(10,2),
        soil_type VARCHAR(50),
        method VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log('✅ All tables created successfully!');
  } catch (error) {
    console.error('❌ Error creating tables:', error);
    throw error;
  }
};

module.exports = { createTables };

// Run if called directly
if (require.main === module) {
  createTables()
    .then(() => {
      console.log('Database initialization completed.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Database initialization failed:', err);
      process.exit(1);
    });
}
