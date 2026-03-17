const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const consultationController = require('../controllers/consultationController');

// All routes require authentication
router.use(authenticate);

// Farmer routes
router.post('/book', consultationController.bookConsultation);
router.get('/my-consultations', consultationController.getFarmerConsultations);

// Doctor routes (role check in controller)
router.get('/doctor/consultations', consultationController.getDoctorConsultations);
router.get('/doctor/today', consultationController.getTodayConsultations);
router.put('/:id/status', consultationController.updateConsultationStatus);
router.post('/:id/prescription', consultationController.addPrescription);

// Common routes (farmer + doctor)
router.get('/:id', consultationController.getConsultation);
router.post('/:consultation_id/messages', consultationController.sendMessage);
router.get('/:consultation_id/messages', consultationController.getMessages);

module.exports = router;
