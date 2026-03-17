const Consultation = require('../models/Consultation');
const Message = require('../models/Message');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

// Book a consultation
exports.bookConsultation = async (req, res) => {
  try {
    const farmer_id = req.user.id;
    const { doctor_id, consultation_type, scheduled_at, notes } = req.body;

    if (!doctor_id || !consultation_type) {
      return res.status(400).json({ 
        success: false, 
        message: 'Doctor ID and consultation type required' 
      });
    }

    // Check if doctor exists and is approved
    const doctor = await Doctor.findByUserId(doctor_id);
    if (!doctor || !doctor.is_approved) {
      return res.status(400).json({ 
        success: false, 
        message: 'Doctor not available' 
      });
    }

    // Create consultation
    const consultation = await Consultation.create({
      farmer_id,
      doctor_id,
      consultation_type,
      scheduled_at: scheduled_at || new Date(),
      fee: doctor.consultation_fee || 0
    });

    // Send initial message if notes provided
    if (notes) {
      await Message.create({
        consultation_id: consultation.id,
        sender_id: farmer_id,
        message_type: 'text',
        content: notes
      });
    }

    res.json({
      success: true,
      message: 'Consultation booked successfully',
      consultation
    });
  } catch (error) {
    console.error('Book Consultation Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to book consultation' 
    });
  }
};

// Get consultation details
exports.getConsultation = async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user.id;

    const consultation = await Consultation.findById(id);

    if (!consultation) {
      return res.status(404).json({ 
        success: false, 
        message: 'Consultation not found' 
      });
    }

    // Check if user is part of this consultation
    if (consultation.farmer_id !== user_id && consultation.doctor_id !== user_id) {
      return res.status(403).json({ 
        success: false, 
        message: 'Access denied' 
      });
    }

    // Get messages
    const messages = await Message.findByConsultation(id);

    // Mark messages as read
    await Message.markAsRead(id, user_id);

    res.json({
      success: true,
      consultation,
      messages
    });
  } catch (error) {
    console.error('Get Consultation Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch consultation' 
    });
  }
};

// Get farmer's consultations
exports.getFarmerConsultations = async (req, res) => {
  try {
    const farmer_id = req.user.id;
    const consultations = await Consultation.findByFarmer(farmer_id);

    res.json({
      success: true,
      consultations
    });
  } catch (error) {
    console.error('Get Farmer Consultations Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch consultations' 
    });
  }
};

// Get doctor's consultations
exports.getDoctorConsultations = async (req, res) => {
  try {
    const doctor_id = req.user.id;
    const { status } = req.query;

    const consultations = await Consultation.findByDoctor(doctor_id, status);

    res.json({
      success: true,
      consultations
    });
  } catch (error) {
    console.error('Get Doctor Consultations Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch consultations' 
    });
  }
};

// Get today's consultations (for doctor)
exports.getTodayConsultations = async (req, res) => {
  try {
    const doctor_id = req.user.id;
    const consultations = await Consultation.getTodayConsultations(doctor_id);

    res.json({
      success: true,
      consultations,
      count: consultations.length
    });
  } catch (error) {
    console.error('Get Today Consultations Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch today consultations' 
    });
  }
};

// Update consultation status
exports.updateConsultationStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;
    const user_id = req.user.id;

    const consultation = await Consultation.findById(id);

    if (!consultation) {
      return res.status(404).json({ 
        success: false, 
        message: 'Consultation not found' 
      });
    }

    // Only doctor can update status
    if (consultation.doctor_id !== user_id) {
      return res.status(403).json({ 
        success: false, 
        message: 'Only doctor can update status' 
      });
    }

    const updated = await Consultation.updateStatus(id, status, notes);

    res.json({
      success: true,
      message: 'Status updated',
      consultation: updated
    });
  } catch (error) {
    console.error('Update Status Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update status' 
    });
  }
};

// Add prescription
exports.addPrescription = async (req, res) => {
  try {
    const { id } = req.params;
    const { prescription } = req.body;
    const user_id = req.user.id;

    const consultation = await Consultation.findById(id);

    if (!consultation) {
      return res.status(404).json({ 
        success: false, 
        message: 'Consultation not found' 
      });
    }

    if (consultation.doctor_id !== user_id) {
      return res.status(403).json({ 
        success: false, 
        message: 'Only doctor can add prescription' 
      });
    }

    const updated = await Consultation.addPrescription(id, prescription);

    res.json({
      success: true,
      message: 'Prescription added',
      consultation: updated
    });
  } catch (error) {
    console.error('Add Prescription Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to add prescription' 
    });
  }
};

// Send message
exports.sendMessage = async (req, res) => {
  try {
    const { consultation_id } = req.params;
    const { content, message_type = 'text', media_url } = req.body;
    const sender_id = req.user.id;

    if (!content && !media_url) {
      return res.status(400).json({ 
        success: false, 
        message: 'Content or media required' 
      });
    }

    // Verify user is part of consultation
    const consultation = await Consultation.findById(consultation_id);
    if (!consultation) {
      return res.status(404).json({ 
        success: false, 
        message: 'Consultation not found' 
      });
    }

    if (consultation.farmer_id !== sender_id && consultation.doctor_id !== sender_id) {
      return res.status(403).json({ 
        success: false, 
        message: 'Access denied' 
      });
    }

    const message = await Message.create({
      consultation_id,
      sender_id,
      message_type,
      content,
      media_url
    });

    res.json({
      success: true,
      message
    });
  } catch (error) {
    console.error('Send Message Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to send message' 
    });
  }
};

// Get messages
exports.getMessages = async (req, res) => {
  try {
    const { consultation_id } = req.params;
    const user_id = req.user.id;

    // Verify access
    const consultation = await Consultation.findById(consultation_id);
    if (!consultation) {
      return res.status(404).json({ 
        success: false, 
        message: 'Consultation not found' 
      });
    }

    if (consultation.farmer_id !== user_id && consultation.doctor_id !== user_id) {
      return res.status(403).json({ 
        success: false, 
        message: 'Access denied' 
      });
    }

    const messages = await Message.findByConsultation(consultation_id);
    await Message.markAsRead(consultation_id, user_id);

    res.json({
      success: true,
      messages
    });
  } catch (error) {
    console.error('Get Messages Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch messages' 
    });
  }
};

module.exports = exports;
