const express = require('express');
const router = express.Router();
const { authenticate, authorizeRoles } = require('../middleware/auth');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

// Public routes - Get all doctors
router.get('/', async (req, res) => {
  try {
    const { specialization, location } = req.query;
    const doctors = await User.getAllDoctors(50, 0);

    // Filter by specialization if provided
    let filtered = doctors;
    if (specialization) {
      filtered = doctors.filter(d => 
        d.specialization?.toLowerCase().includes(specialization.toLowerCase())
      );
    }

    res.json({
      success: true,
      doctors: filtered,
      count: filtered.length
    });
  } catch (error) {
    console.error('Get Doctors Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch doctors' 
    });
  }
});

// Get doctor profile
router.get('/:id', async (req, res) => {
  try {
    const doctor = await Doctor.findByUserId(req.params.id);
    
    if (!doctor) {
      return res.status(404).json({ 
        success: false, 
        message: 'Doctor not found' 
      });
    }

    res.json({
      success: true,
      doctor
    });
  } catch (error) {
    console.error('Get Doctor Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch doctor' 
    });
  }
});

// Protected routes - Doctor only
// Note: These routes require doctor role, but we'll check in controller for now

// Update online status
router.put('/status/online', authenticate, async (req, res) => {
  // Check if user is doctor
  if (req.user.role !== 'doctor') {
    return res.status(403).json({ success: false, message: 'Only doctors can update status' });
  }
  try {
    const { is_online } = req.body;
    const doctor = await Doctor.updateOnlineStatus(req.user.id, is_online);

    res.json({
      success: true,
      message: `Status updated to ${is_online ? 'online' : 'offline'}`,
      doctor
    });
  } catch (error) {
    console.error('Update Status Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update status' 
    });
  }
});

// Update doctor profile
router.put('/profile', authenticate, async (req, res) => {
  // Check if user is doctor
  if (req.user.role !== 'doctor') {
    return res.status(403).json({ success: false, message: 'Only doctors can update profile' });
  }
  try {
    const { specialization, experience_years, bio, consultation_fee } = req.body;
    
    // Update user info
    await User.update(req.user.id, {
      name: req.body.name,
      location: req.body.location
    });

    // Update doctor-specific info
    const doctor = await Doctor.findByUserId(req.user.id);
    // TODO: Add Doctor.update method
    
    res.json({
      success: true,
      message: 'Profile updated'
    });
  } catch (error) {
    console.error('Update Profile Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update profile' 
    });
  }
});

module.exports = router;
