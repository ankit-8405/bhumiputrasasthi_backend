const User = require('../models/User');
const OTP = require('../models/OTP');
const { generateToken } = require('../utils/jwt');
const { generateOTP, sendOTP } = require('../utils/otp');
const pool = require('../config/database');

// Send OTP
exports.sendOtp = async (req, res) => {
  try {
    const { mobile } = req.body;
    
    if (!mobile || mobile.length < 10) {
      return res.status(400).json({ success: false, message: 'Invalid mobile number' });
    }

    // Generate 4-digit OTP
    const otp = generateOTP(4);
    
    // Save OTP to database
    await OTP.create(mobile, otp, 10); // 10 minutes expiry

    // Send OTP via SMS
    await sendOTP(mobile, otp);

    res.json({ 
      success: true, 
      message: 'OTP sent successfully',
      // Only in development
      otp: process.env.NODE_ENV === 'development' ? otp : undefined
    });
  } catch (error) {
    console.error('Send OTP Error:', error);
    res.status(500).json({ success: false, message: 'Failed to send OTP' });
  }
};

// Verify OTP and Login
exports.verifyOtp = async (req, res) => {
  try {
    const { mobile, otp, name, role = 'farmer' } = req.body;

    if (!mobile || !otp) {
      return res.status(400).json({ success: false, message: 'Mobile and OTP required' });
    }

    // Verify OTP
    const isValid = await OTP.verify(mobile, otp);

    if (!isValid) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
    }

    // Check if user exists
    let user = await User.findByMobile(mobile);

    // If new user, create account
    if (!user) {
      user = await User.create({ 
        mobile, 
        name: name || 'Kisan', 
        role 
      });
    }

    // Generate JWT token
    const token = generateToken(user.id, user.role);

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        mobile: user.mobile,
        name: user.name,
        role: user.role,
        location: user.location,
        is_verified: user.is_verified
      }
    });
  } catch (error) {
    console.error('Verify OTP Error:', error);
    res.status(500).json({ success: false, message: 'Login failed' });
  }
};

// Get current user profile
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Fetch user stats safely
    const stats = { posts: 0, consultations: 0, detections: 0, soilTests: 0 };
    try {
      const [postsRes, consultRes, detectRes] = await Promise.allSettled([
        pool.query('SELECT COUNT(*) FROM posts WHERE user_id = $1', [user.id]),
        pool.query('SELECT COUNT(*) FROM consultations WHERE farmer_id = $1', [user.id]),
        pool.query("SELECT COUNT(*) FROM ai_chat_messages WHERE session_id IN (SELECT id FROM chat_sessions WHERE user_id = $1) AND role = 'user'", [user.id]),
      ]);
      if (postsRes.status === 'fulfilled') stats.posts = parseInt(postsRes.value.rows[0].count) || 0;
      if (consultRes.status === 'fulfilled') stats.consultations = parseInt(consultRes.value.rows[0].count) || 0;
      if (detectRes.status === 'fulfilled') stats.detections = parseInt(detectRes.value.rows[0].count) || 0;
    } catch (e) {}

    res.json({ success: true, user, stats });
  } catch (error) {
    console.error('Get Profile Error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch profile' });
  }
};

// Update user profile
exports.updateProfile = async (req, res) => {
  try {
    const { name, location, state, district, village, language } = req.body;
    
    const updatedUser = await User.update(req.user.id, {
      name,
      location,
      state,
      district,
      village,
      language
    });

    res.json({ success: true, message: 'Profile updated', user: updatedUser });
  } catch (error) {
    console.error('Update Profile Error:', error);
    res.status(500).json({ success: false, message: 'Failed to update profile' });
  }
};
