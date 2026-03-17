const express = require('express');
const router = express.Router();
const SoilTestController = require('../controllers/soilTestController');
const { authenticate } = require('../middleware/auth');
const roleAuth = require('../middleware/roleAuth');

// ==================== PUBLIC ROUTES ====================
// Public analytics dashboard (no authentication required)
router.get('/analytics/public', SoilTestController.getPublicAnalytics);

// ==================== FARMER ROUTES ====================
// Submit new soil test application
router.post(
    '/applications',
    authenticate,
    roleAuth('farmer'),
    SoilTestController.submitApplication
);

// Get farmer's applications
router.get(
    '/applications/my',
    authenticate,
    roleAuth('farmer'),
    SoilTestController.getFarmerApplications
);

// Get farmer's published reports
router.get(
    '/reports/my',
    authenticate,
    roleAuth('farmer'),
    SoilTestController.getFarmerReports
);

// Get specific published report (farmer can only see published reports)
router.get(
    '/reports/:application_id',
    authenticate,
    roleAuth('farmer'),
    SoilTestController.getPublishedReport
);

// ==================== LAB/SOIL TESTER ROUTES ====================
// Get lab's assigned applications
router.get(
    '/lab/applications',
    authenticate,
    roleAuth('lab', 'soil_tester'),
    SoilTestController.getLabApplications
);

// View farmer details (read-only for lab)
router.get(
    '/lab/applications/:application_id/details',
    authenticate,
    roleAuth('lab', 'soil_tester'),
    SoilTestController.viewFarmerDetails
);

// Upload test results (lab cannot publish, only upload)
router.post(
    '/lab/applications/:application_id/results',
    authenticate,
    roleAuth('lab', 'soil_tester'),
    SoilTestController.uploadTestResults
);

// Update sample collection status
router.patch(
    '/lab/applications/:application_id/status',
    authenticate,
    roleAuth('lab', 'soil_tester'),
    SoilTestController.updateSampleStatus
);

// ==================== DOCTOR ROUTES ====================
// Get reports for review
router.get(
    '/doctor/reports/pending',
    authenticate,
    roleAuth('doctor', 'agricultural_expert'),
    SoilTestController.getReportsForReview
);

// Add doctor advisory
router.post(
    '/doctor/reports/:application_id/advisory',
    authenticate,
    roleAuth('doctor', 'agricultural_expert'),
    SoilTestController.addAdvisory
);

// Approve and publish report (doctor only)
router.post(
    '/doctor/reports/:application_id/approve',
    authenticate,
    roleAuth('doctor', 'agricultural_expert'),
    SoilTestController.approveReport
);

// ==================== COMMON ROUTES (All authenticated users) ====================
// Get application status history
router.get(
    '/applications/:application_id/history',
    authenticate,
    SoilTestController.getStatusHistory
);

module.exports = router;
