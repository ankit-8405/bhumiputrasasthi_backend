-- Soil Test Application System Database Schema

-- Labs/Testing Centers Table
CREATE TABLE IF NOT EXISTS labs (
    lab_id SERIAL PRIMARY KEY,
    lab_name VARCHAR(255) NOT NULL,
    lab_type VARCHAR(50) NOT NULL, -- 'government', 'private', 'research'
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
);

-- Soil Test Applications Table
CREATE TABLE IF NOT EXISTS soil_test_applications (
    id SERIAL PRIMARY KEY,
    application_id VARCHAR(50) UNIQUE NOT NULL,
    farmer_id INTEGER REFERENCES users(user_id),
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
    land_ownership VARCHAR(50), -- 'own', 'lease'
    land_area DECIMAL(10, 2),
    land_unit VARCHAR(20), -- 'acre', 'bigha', 'hectare'
    soil_type VARCHAR(100),
    current_crop VARCHAR(100),
    planned_crop VARCHAR(100),
    collection_method VARCHAR(50), -- 'pickup', 'self'
    soil_photo_url TEXT,
    preferred_lab VARCHAR(50), -- 'govt', 'auto'
    assigned_lab_id INTEGER REFERENCES labs(lab_id),
    status VARCHAR(50) DEFAULT 'pending', 
    -- Status flow: pending -> assigned -> sample_collected -> testing -> report_uploaded -> under_review -> approved -> completed
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Soil Test Reports Table
CREATE TABLE IF NOT EXISTS soil_test_reports (
    report_id SERIAL PRIMARY KEY,
    application_id VARCHAR(50) UNIQUE REFERENCES soil_test_applications(application_id),
    uploaded_by_lab_id INTEGER REFERENCES labs(lab_id),
    
    -- Test Results (uploaded by lab)
    ph_value DECIMAL(4, 2),
    nitrogen DECIMAL(10, 2), -- kg/ha
    phosphorus DECIMAL(10, 2), -- kg/ha
    potassium DECIMAL(10, 2), -- kg/ha
    organic_carbon DECIMAL(10, 2), -- %
    electrical_conductivity DECIMAL(10, 2), -- dS/m
    sulfur DECIMAL(10, 2), -- ppm
    zinc DECIMAL(10, 2), -- ppm
    iron DECIMAL(10, 2), -- ppm
    manganese DECIMAL(10, 2), -- ppm
    copper DECIMAL(10, 2), -- ppm
    boron DECIMAL(10, 2), -- ppm
    soil_texture VARCHAR(100), -- 'sandy', 'loamy', 'clayey'
    additional_notes TEXT,
    
    -- Doctor Advisory (added by doctor)
    reviewed_by_doctor_id INTEGER REFERENCES users(user_id),
    soil_health_status VARCHAR(50), -- 'excellent', 'good', 'moderate', 'poor'
    nutrient_deficiency TEXT, -- JSON array of deficient nutrients
    recommended_fertilizers TEXT, -- JSON array
    recommended_crops TEXT, -- JSON array
    irrigation_advice TEXT,
    soil_improvement_tips TEXT,
    doctor_notes TEXT,
    reviewed_at TIMESTAMP,
    
    -- Publication Control
    is_published BOOLEAN DEFAULT false,
    approved_by_doctor_id INTEGER REFERENCES users(user_id),
    approved_at TIMESTAMP,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Status Change Logs Table
CREATE TABLE IF NOT EXISTS soil_test_status_logs (
    log_id SERIAL PRIMARY KEY,
    application_id VARCHAR(50) REFERENCES soil_test_applications(application_id),
    status VARCHAR(50) NOT NULL,
    updated_by INTEGER, -- user_id or lab_id
    updated_by_role VARCHAR(50), -- 'farmer', 'lab', 'doctor', 'admin'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
    notification_id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    user_role VARCHAR(50) NOT NULL, -- 'farmer', 'lab', 'doctor'
    application_id VARCHAR(50),
    notification_type VARCHAR(100) NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    channels JSONB, -- ['app', 'whatsapp', 'sms', 'ivr', 'email']
    is_read BOOLEAN DEFAULT false,
    read_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for better performance
CREATE INDEX IF NOT EXISTS idx_applications_farmer ON soil_test_applications(farmer_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON soil_test_applications(status);
CREATE INDEX IF NOT EXISTS idx_applications_lab ON soil_test_applications(assigned_lab_id);
CREATE INDEX IF NOT EXISTS idx_reports_published ON soil_test_reports(is_published);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, user_role);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(user_id, is_read);

-- Sample data for labs
INSERT INTO labs (lab_name, lab_type, contact_person, mobile, email, state, district, is_active) VALUES
('Government Soil Testing Lab - Patna', 'government', 'Dr. Rajesh Kumar', '9876543210', 'lab.patna@gov.in', 'Bihar', 'Patna', true),
('Agricultural Research Center - Muzaffarpur', 'research', 'Dr. Priya Singh', '9876543211', 'arc.muz@research.in', 'Bihar', 'Muzaffarpur', true),
('Krishi Vigyan Kendra - Gaya', 'government', 'Dr. Amit Sharma', '9876543212', 'kvk.gaya@gov.in', 'Bihar', 'Gaya', true),
('Private Soil Lab - Bhagalpur', 'private', 'Mr. Suresh Yadav', '9876543213', 'lab.bhagalpur@private.com', 'Bihar', 'Bhagalpur', true)
ON CONFLICT DO NOTHING;

-- Add role column to users table if not exists
ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(50) DEFAULT 'farmer';
-- Possible roles: 'farmer', 'lab', 'soil_tester', 'doctor', 'agricultural_expert', 'admin'

-- Add lab_id to users table for lab users
ALTER TABLE users ADD COLUMN IF NOT EXISTS lab_id INTEGER REFERENCES labs(lab_id);

-- Add language preference
ALTER TABLE users ADD COLUMN IF NOT EXISTS language VARCHAR(10) DEFAULT 'hi';
