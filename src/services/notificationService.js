const Notification = require('../models/Notification');

class NotificationService {
    // Send multi-channel notification
    static async sendNotification(notificationData) {
        const {
            user_id,
            user_role,
            application_id,
            notification_type,
            title,
            message,
            channels = ['app'], // Default to app only
            mobile,
            email
        } = notificationData;

        // Save to database (App notification)
        const notification = await Notification.create({
            user_id,
            title,
            message,
            type: notification_type || 'general',
            data: { application_id, user_role, channels }
        });

        // Send through different channels
        const promises = [];

        if (channels.includes('whatsapp') && mobile) {
            promises.push(this.sendWhatsApp(mobile, message));
        }

        if (channels.includes('sms') && mobile) {
            promises.push(this.sendSMS(mobile, message));
        }

        if (channels.includes('ivr') && mobile) {
            promises.push(this.sendIVR(mobile, message));
        }

        if (channels.includes('email') && email) {
            promises.push(this.sendEmail(email, title, message));
        }

        // Execute all channel notifications in parallel
        await Promise.allSettled(promises);

        return notification;
    }

    // WhatsApp notification (Mock - integrate with WhatsApp Business API)
    static async sendWhatsApp(mobile, message) {
        console.log(`[WhatsApp] Sending to ${mobile}: ${message}`);
        
        // TODO: Integrate with WhatsApp Business API
        // Example: Twilio, MessageBird, or direct WhatsApp Business API
        
        return {
            channel: 'whatsapp',
            status: 'sent',
            mobile,
            timestamp: new Date()
        };
    }

    // SMS notification (Mock - integrate with SMS gateway)
    static async sendSMS(mobile, message) {
        console.log(`[SMS] Sending to ${mobile}: ${message}`);
        
        // TODO: Integrate with SMS gateway
        // Example: Twilio, MSG91, AWS SNS
        
        return {
            channel: 'sms',
            status: 'sent',
            mobile,
            timestamp: new Date()
        };
    }

    // IVR call notification (Mock - integrate with IVR service)
    static async sendIVR(mobile, message) {
        console.log(`[IVR] Calling ${mobile} with message: ${message}`);
        
        // TODO: Integrate with IVR service
        // Example: Twilio Voice, Exotel, Knowlarity
        
        return {
            channel: 'ivr',
            status: 'initiated',
            mobile,
            timestamp: new Date()
        };
    }

    // Email notification (Mock - integrate with email service)
    static async sendEmail(email, subject, body) {
        console.log(`[Email] Sending to ${email}: ${subject}`);
        
        // TODO: Integrate with email service
        // Example: SendGrid, AWS SES, Nodemailer
        
        return {
            channel: 'email',
            status: 'sent',
            email,
            timestamp: new Date()
        };
    }

    // Notification templates for different events
    static getNotificationTemplate(event, data, lang = 'hi') {
        const templates = {
            application_submitted: {
                hi: {
                    title: 'आवेदन प्राप्त हुआ',
                    message: `आपका मिट्टी परीक्षण आवेदन ${data.application_id} सफलतापूर्वक जमा हो गया है। हम जल्द ही आपसे संपर्क करेंगे।`
                },
                en: {
                    title: 'Application Received',
                    message: `Your soil test application ${data.application_id} has been submitted successfully. We will contact you soon.`
                }
            },
            lab_assigned: {
                hi: {
                    title: 'लैब आवंटित',
                    message: `आपके आवेदन ${data.application_id} के लिए ${data.lab_name} लैब आवंटित की गई है।`
                },
                en: {
                    title: 'Lab Assigned',
                    message: `${data.lab_name} lab has been assigned for your application ${data.application_id}.`
                }
            },
            sample_collected: {
                hi: {
                    title: 'नमूना संग्रहित',
                    message: `आपके खेत से मिट्टी का नमूना सफलतापूर्वक संग्रहित कर लिया गया है। परीक्षण शुरू हो गया है।`
                },
                en: {
                    title: 'Sample Collected',
                    message: `Soil sample has been collected from your farm successfully. Testing has started.`
                }
            },
            report_uploaded: {
                hi: {
                    title: 'रिपोर्ट अपलोड हुई',
                    message: `आपके आवेदन ${data.application_id} की परीक्षण रिपोर्ट अपलोड हो गई है। डॉक्टर द्वारा समीक्षा की जा रही है।`
                },
                en: {
                    title: 'Report Uploaded',
                    message: `Test report for your application ${data.application_id} has been uploaded. Doctor is reviewing it.`
                }
            },
            report_approved: {
                hi: {
                    title: 'रिपोर्ट तैयार है! 🎉',
                    message: `आपकी मिट्टी परीक्षण रिपोर्ट ${data.application_id} तैयार है। कृपया ऐप में देखें और सिफारिशें पढ़ें।`
                },
                en: {
                    title: 'Report Ready! 🎉',
                    message: `Your soil test report ${data.application_id} is ready. Please check the app and read recommendations.`
                }
            },
            new_application_for_lab: {
                hi: {
                    title: 'नया आवेदन',
                    message: `नया मिट्टी परीक्षण आवेदन ${data.application_id} आपकी लैब को आवंटित किया गया है।`
                },
                en: {
                    title: 'New Application',
                    message: `New soil test application ${data.application_id} has been assigned to your lab.`
                }
            },
            new_report_for_doctor: {
                hi: {
                    title: 'समीक्षा के लिए रिपोर्ट',
                    message: `आवेदन ${data.application_id} की रिपोर्ट आपकी समीक्षा के लिए तैयार है।`
                },
                en: {
                    title: 'Report for Review',
                    message: `Report for application ${data.application_id} is ready for your review.`
                }
            }
        };

        return templates[event]?.[lang] || templates[event]?.['hi'];
    }

    // Send notification with template
    static async sendTemplateNotification(event, userData, data, channels = ['app']) {
        const template = this.getNotificationTemplate(event, data, userData.language || 'hi');
        
        return await this.sendNotification({
            user_id: userData.user_id,
            user_role: userData.role,
            application_id: data.application_id,
            notification_type: event,
            title: template.title,
            message: template.message,
            channels,
            mobile: userData.mobile,
            email: userData.email
        });
    }
}

module.exports = NotificationService;
