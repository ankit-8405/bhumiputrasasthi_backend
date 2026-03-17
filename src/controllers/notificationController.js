const pool = require('../config/database');

// Get user notifications
exports.getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const result = await pool.query(
      `SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50`,
      [userId]
    );
    const unreadCount = result.rows.filter(n => !n.is_read).length;
    res.json({ success: true, notifications: result.rows, unreadCount });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch notifications' });
  }
};

// Mark notification as read
exports.markRead = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    await pool.query(
      'UPDATE notifications SET is_read = true WHERE id = $1 AND user_id = $2',
      [id, userId]
    );
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to mark as read' });
  }
};

// Mark all as read
exports.markAllRead = async (req, res) => {
  try {
    const userId = req.user.id;
    await pool.query('UPDATE notifications SET is_read = true WHERE user_id = $1', [userId]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to mark all as read' });
  }
};

// Create notification (internal use)
exports.createNotification = async (userId, title, message, type = 'general', data = null) => {
  try {
    await pool.query(
      `INSERT INTO notifications (user_id, title, message, type, data) VALUES ($1, $2, $3, $4, $5)`,
      [userId, title, message, type, data ? JSON.stringify(data) : null]
    );
  } catch (error) {
    if (process.env.NODE_ENV === 'development') console.error('Create Notification Error:', error);
  }
};
