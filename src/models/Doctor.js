const pool = require('../config/database');

class Doctor {
  static async create({ user_id, specialization, experience_years, degree, registration_no, bio, consultation_fee = 0 }) {
    const result = await pool.query(
      `INSERT INTO doctors (user_id, specialization, experience_years, degree, registration_no, bio, consultation_fee, is_approved, is_online)
       VALUES ($1, $2, $3, $4, $5, $6, $7, false, false)
       ON CONFLICT (user_id) DO UPDATE SET
         specialization = EXCLUDED.specialization,
         experience_years = EXCLUDED.experience_years,
         degree = EXCLUDED.degree,
         registration_no = EXCLUDED.registration_no,
         bio = EXCLUDED.bio,
         consultation_fee = EXCLUDED.consultation_fee
       RETURNING *`,
      [user_id, specialization, experience_years, degree, registration_no, bio, consultation_fee]
    );
    return result.rows[0];
  }

  static async findByUserId(user_id) {
    const result = await pool.query(
      `SELECT u.id, u.mobile, u.name, u.role, u.location, u.is_verified, u.created_at,
              d.specialization, d.experience_years, d.degree, d.registration_no,
              d.is_approved, d.rating, d.total_reviews AS reviews,
              d.consultation_fee, d.is_online, d.bio
       FROM users u
       INNER JOIN doctors d ON d.user_id = u.id
       WHERE u.id = $1 AND u.role = 'doctor'`,
      [user_id]
    );
    return result.rows[0] || null;
  }

  static async updateOnlineStatus(user_id, is_online) {
    await pool.query(
      'UPDATE doctors SET is_online = $1 WHERE user_id = $2',
      [is_online, user_id]
    );
    return await this.findByUserId(user_id);
  }

  static async approve(user_id) {
    await pool.query(
      'UPDATE doctors SET is_approved = true WHERE user_id = $1',
      [user_id]
    );
    return await this.findByUserId(user_id);
  }

  static async updateRating(user_id, new_rating) {
    await pool.query(
      `UPDATE doctors
       SET rating = (rating * total_reviews + $1) / (total_reviews + 1),
           total_reviews = total_reviews + 1
       WHERE user_id = $2`,
      [new_rating, user_id]
    );
    return await this.findByUserId(user_id);
  }
}

module.exports = Doctor;
