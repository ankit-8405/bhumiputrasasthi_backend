const pool = require('../config/database');

class Notification {
    // Create notification — uses only columns that exist in the notifications table
    static async create(notificationData) {
        const {
            user_id,
            title,
            message,
            type,
            data
        } = notificationData;

        const query = `
            INSERT INTO notifications (user_id, title, message, type, is_read, data, created_at)
            VALUES ($1, $2, $3, $4, false, $5, NOW())
            RETURNING *
        `;

        const values = [
            user_id,
            title,
            message,
            type || 'general',
            data ? JSON.stringify(data) : null
        ];

        const result = await pool.query(query, values);
        return result.rows[0];
    }

    // Get user notifications
    static async findByUser(user_id) {
        const query = `
            SELECT * FROM notifications
            WHERE user_id = $1
            ORDER BY created_at DESC
            LIMIT 50
        `;
        const result = await pool.query(query, [user_id]);
        return result.rows;
    }

    // Mark as read
    static async markAsRead(notification_id) {
        const query = `
            UPDATE notifications
            SET is_read = true
            WHERE id = $1
            RETURNING *
        `;
        const result = await pool.query(query, [notification_id]);
        return result.rows[0];
    }

    // Mark all as read for user
    static async markAllAsRead(user_id) {
        const query = `
            UPDATE notifications
            SET is_read = true
            WHERE user_id = $1 AND is_read = false
        `;
        await pool.query(query, [user_id]);
    }

    // Get unread count
    static async getUnreadCount(user_id) {
        const query = `
            SELECT COUNT(*) as count
            FROM notifications
            WHERE user_id = $1 AND is_read = false
        `;
        const result = await pool.query(query, [user_id]);
        return parseInt(result.rows[0].count);
    }
}

module.exports = Notification;
