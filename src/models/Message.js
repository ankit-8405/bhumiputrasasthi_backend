const pool = require('../config/database');

class Message {
  static async create({ consultation_id, sender_id, message_type = 'text', content, media_url }) {
    const result = await pool.query(
      `INSERT INTO messages (consultation_id, sender_id, message_type, content, media_url)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [consultation_id, sender_id, message_type, content, media_url || null]
    );
    return result.rows[0];
  }

  static async findByConsultation(consultation_id, limit = 100) {
    const result = await pool.query(
      `SELECT m.*, u.name AS sender_name, u.role AS sender_role
       FROM messages m
       JOIN users u ON u.id = m.sender_id
       WHERE m.consultation_id = $1
       ORDER BY m.created_at ASC LIMIT $2`,
      [consultation_id, limit]
    );
    return result.rows;
  }

  static async markAsRead(consultation_id, user_id) {
    await pool.query(
      `UPDATE messages SET is_read = true
       WHERE consultation_id = $1 AND sender_id != $2 AND is_read = false`,
      [consultation_id, user_id]
    );
  }

  static async getUnreadCount(consultation_id, user_id) {
    const result = await pool.query(
      `SELECT COUNT(*) FROM messages
       WHERE consultation_id = $1 AND sender_id != $2 AND is_read = false`,
      [consultation_id, user_id]
    );
    return parseInt(result.rows[0].count);
  }
}

module.exports = Message;
