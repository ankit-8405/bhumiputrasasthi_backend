const pool = require('../config/database');

class User {
  static async findByMobile(mobile) {
    const result = await pool.query(
      `SELECT u.*, d.specialization, d.experience_years, d.degree, d.registration_no,
              d.is_approved, d.rating, d.total_reviews, d.consultation_fee, d.is_online, d.bio
       FROM users u
       LEFT JOIN doctors d ON d.user_id = u.id
       WHERE u.mobile = $1`,
      [mobile]
    );
    return result.rows[0] || null;
  }

  static async findById(id) {
    const result = await pool.query(
      `SELECT u.*, d.specialization, d.experience_years, d.degree, d.registration_no,
              d.is_approved, d.rating, d.total_reviews, d.consultation_fee, d.is_online, d.bio
       FROM users u
       LEFT JOIN doctors d ON d.user_id = u.id
       WHERE u.id = $1`,
      [id]
    );
    return result.rows[0] || null;
  }

  static async create({ mobile, name = 'Kisan', role = 'farmer', language = 'hi' }) {
    const result = await pool.query(
      `INSERT INTO users (mobile, name, role, language, is_verified)
       VALUES ($1, $2, $3, $4, true)
       RETURNING *`,
      [mobile, name, role, language]
    );
    return result.rows[0];
  }

  static async update(id, updates) {
    const allowed = ['name', 'email', 'location', 'state', 'district', 'village', 'language', 'profile_pic'];
    const fields = [];
    const values = [];
    let i = 1;

    for (const key of allowed) {
      if (updates[key] !== undefined) {
        fields.push(`${key} = $${i++}`);
        values.push(updates[key]);
      }
    }

    if (fields.length === 0) {
      return await this.findById(id);
    }

    fields.push(`updated_at = NOW()`);
    values.push(id);

    const result = await pool.query(
      `UPDATE users SET ${fields.join(', ')} WHERE id = $${i} RETURNING *`,
      values
    );
    return result.rows[0] || null;
  }

  static async getAllDoctors(limit = 50, offset = 0) {
    const result = await pool.query(
      `SELECT u.id, u.mobile, u.name, u.role, u.location, u.is_verified, u.created_at,
              d.specialization, d.experience_years, d.is_approved, d.rating,
              d.total_reviews AS reviews, d.consultation_fee, d.is_online, d.bio
       FROM users u
       INNER JOIN doctors d ON d.user_id = u.id
       WHERE u.role = 'doctor' AND d.is_approved = true
       ORDER BY d.rating DESC, d.total_reviews DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    return result.rows;
  }

  static async countByRole(role) {
    const result = await pool.query(
      'SELECT COUNT(*) FROM users WHERE role = $1',
      [role]
    );
    return parseInt(result.rows[0].count);
  }
}

module.exports = User;
