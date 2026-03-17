const SoilTestApplication = require('../models/SoilTestApplication');
const SoilTestReport = require('../models/SoilTestReport');
const Lab = require('../models/Lab');
const NotificationService = require('../services/notificationService');

class SoilTestController {
    // ==================== FARMER ENDPOINTS ====================
    
    // Submit new soil test application
    static async submitApplication(req, res) {
        try {
            const farmer_id = req.user.id;
            const applicationData = {
                ...req.body,
                farmer_id
            };

            const application = await SoilTestApplication.create(applicationData);

            // Send notification to farmer
            await NotificationService.sendTemplateNotification(
                'application_submitted',
                {
                    user_id: farmer_id,
                    role: 'farmer',
                    mobile: req.body.mobile,
                    language: req.user.language || 'hi'
                },
                { application_id: application.application_id },
                ['app', 'sms', 'whatsapp']
            );

            res.status(201).json({
                success: true,
                message: 'Application submitted successfully',
                application
            });
        } catch (error) {
            console.error('Submit application error:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to submit application',
                error: error.message
            });
        }
    }

    // Get farmer's applications
    static async getFarmerApplications(req, res) {
        try {
            const farmer_id = req.user.id;
            const applications = await SoilTestApplication.findByFarmer(farmer_id);

            res.json({
                success: true,
                applications
            });
        } catch (error) {
            console.error('Get farmer applications error:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to fetch applications',
                error: error.message
            });
        }
    }

    // Get farmer's published reports
    static async getFarmerReports(req, res) {
        try {
            const farmer_id = req.user.id;
            const reports = await SoilTestReport.getFarmerReports(farmer_id);

            res.json({
                success: true,
                reports
            });
        } catch (error) {
            console.error('Get farmer reports error:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to fetch reports',
                error: error.message
            });
        }
    }

    // Get specific published report
    static async getPublishedReport(req, res) {
        try {
            const { application_id } = req.params;
            const farmer_id = req.user.id;

            const report = await SoilTestReport.getPublishedReport(application_id, farmer_id);

            if (!report) {
                return res.status(404).json({
                    success: false,
                    message: 'Report not found or not yet published'
                });
            }

            res.json({
                success: true,
                report
            });
        } catch (error) {
            console.error('Get published report error:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to fetch report',
                error: error.message
            });
        }
    }

    // ==================== LAB/SOIL TESTER ENDPOINTS ====================

    // Get lab's assigned applications
    static async getLabApplications(req, res) {
        try {
            const lab_id = req.user.id;
            const applications = await SoilTestApplication.findByLab(lab_id);

            res.json({
                success: true,
                applications
            });
        } catch (error) {
            console.error('Get lab applications error:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to fetch applications',
                error: error.message
            });
        }
    }

    // View farmer details (lab can view but not modify)
    static async viewFarmerDetails(req, res) {
        try {
            const { application_id } = req.params;
            const lab_id = req.user.id;

            const application = await SoilTestApplication.findById(application_id);

            if (!application) {
                return res.status(404).json({
                    success: false,
                    message: 'Application not found'
                });
            }

            // Verify lab is assigned to this application
            if (application.assigned_lab_id !== lab_id) {
                return res.status(403).json({
                    success: false,
                    message: 'Access denied: Application not assigned to your lab'
                });
            }

            res.json({
                success: true,
                application
            });
        } catch (error) {
            console.error('View farmer details error:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to fetch details',
                error: error.message
            });
        }
    }

    // Upload test results (lab cannot publish)
    static async uploadTestResults(req, res) {
        try {
            const { application_id } = req.params;
            const lab_id = req.user.id;

            // Verify lab is assigned
            const application = await SoilTestApplication.findById(application_id);
            if (application.assigned_lab_id !== lab_id) {
                return res.status(403).json({
                    success: false,
                    message: 'Access denied: Application not assigned to your lab'
                });
            }

            const reportData = {
                ...req.body,
                application_id,
                uploaded_by_lab_id: lab_id
            };

            const report = await SoilTestReport.uploadTestResults(reportData);

            // Notify farmer about report upload
            await NotificationService.sendTemplateNotification(
                'report_uploaded',
                {
                    user_id: application.farmer_id,
                    role: 'farmer',
                    mobile: application.mobile,
                    language: 'hi'
                },
                { application_id },
                ['app', 'sms']
            );

            // Notify doctors about new report for review
            // TODO: Get list of available doctors and notify them

            res.status(201).json({
                success: true,
                message: 'Test results uploaded successfully. Awaiting doctor review.',
                report
            });
        } catch (error) {
            console.error('Upload test results error:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to upload test results',
                error: error.message
            });
        }
    }

    // Update sample collection status
    static async updateSampleStatus(req, res) {
        try {
            const { application_id } = req.params;
            const { status } = req.body; // 'sample_collected', 'testing'
            const lab_id = req.user.id;

            const application = await SoilTestApplication.findById(application_id);
            if (application.assigned_lab_id !== lab_id) {
                return res.status(403).json({
                    success: false,
                    message: 'Access denied'
                });
            }

            await SoilTestApplication.updateStatus(application_id, status, lab_id, 'lab');

            // Notify farmer
            if (status === 'sample_collected') {
                await NotificationService.sendTemplateNotification(
                    'sample_collected',
                    {
                        user_id: application.farmer_id,
                        role: 'farmer',
                        mobile: application.mobile,
                        language: 'hi'
                    },
                    { application_id },
                    ['app', 'sms', 'whatsapp']
                );
            }

            res.json({
                success: true,
                message: 'Status updated successfully'
            });
        } catch (error) {
            console.error('Update sample status error:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to update status',
                error: error.message
            });
        }
    }

    // ==================== DOCTOR ENDPOINTS ====================

    // Get reports for review
    static async getReportsForReview(req, res) {
        try {
            const reports = await SoilTestApplication.findForDoctorReview();

            res.json({
                success: true,
                reports
            });
        } catch (error) {
            console.error('Get reports for review error:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to fetch reports',
                error: error.message
            });
        }
    }

    // Add doctor advisory
    static async addAdvisory(req, res) {
        try {
            const { application_id } = req.params;
            const doctor_id = req.user.id;

            const advisoryData = req.body;

            const report = await SoilTestReport.addDoctorAdvisory(
                application_id,
                doctor_id,
                advisoryData
            );

            res.json({
                success: true,
                message: 'Advisory added successfully',
                report
            });
        } catch (error) {
            console.error('Add advisory error:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to add advisory',
                error: error.message
            });
        }
    }

    // Approve and publish report (doctor only)
    static async approveReport(req, res) {
        try {
            const { application_id } = req.params;
            const doctor_id = req.user.id;

            const report = await SoilTestReport.approveAndPublish(application_id, doctor_id);
            const application = await SoilTestApplication.findById(application_id);

            // Send multi-channel notification to farmer
            await NotificationService.sendTemplateNotification(
                'report_approved',
                {
                    user_id: application.farmer_id,
                    role: 'farmer',
                    mobile: application.mobile,
                    language: 'hi'
                },
                { application_id },
                ['app', 'sms', 'whatsapp', 'ivr'] // All channels for important notification
            );

            res.json({
                success: true,
                message: 'Report approved and published successfully',
                report
            });
        } catch (error) {
            console.error('Approve report error:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to approve report',
                error: error.message
            });
        }
    }

    // ==================== ADMIN/ANALYTICS ENDPOINTS ====================

    // Get public analytics (no personal data)
    static async getPublicAnalytics(req, res) {
        try {
            const analytics = await SoilTestApplication.getAnalytics();

            // Calculate derived metrics
            const inProcess = parseInt(analytics.assigned) + 
                            parseInt(analytics.sample_collected) + 
                            parseInt(analytics.testing) + 
                            parseInt(analytics.report_uploaded) + 
                            parseInt(analytics.under_review);

            res.json({
                success: true,
                analytics: {
                    total_applications: parseInt(analytics.total_applications),
                    pending: parseInt(analytics.pending),
                    in_process: inProcess,
                    completed: parseInt(analytics.completed),
                    breakdown: {
                        pending: parseInt(analytics.pending),
                        assigned: parseInt(analytics.assigned),
                        sample_collected: parseInt(analytics.sample_collected),
                        testing: parseInt(analytics.testing),
                        report_uploaded: parseInt(analytics.report_uploaded),
                        under_review: parseInt(analytics.under_review),
                        approved: parseInt(analytics.approved),
                        completed: parseInt(analytics.completed)
                    }
                }
            });
        } catch (error) {
            console.error('Get analytics error:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to fetch analytics',
                error: error.message
            });
        }
    }

    // Get application status history
    static async getStatusHistory(req, res) {
        try {
            const { application_id } = req.params;
            const history = await SoilTestApplication.getStatusHistory(application_id);

            res.json({
                success: true,
                history
            });
        } catch (error) {
            console.error('Get status history error:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to fetch history',
                error: error.message
            });
        }
    }
}

module.exports = SoilTestController;
