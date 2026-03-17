const pool = require('../config/database');

class Consultation {
  static async create({ farmer_id, doctor_id, consultation_type, scheduled_at, fee = 0 }) {
    const result = await pool.query(
      `INSERT INTO consultations (farmer_id, doctor_id, consultation_type, scheduled_at, fee, status)
       VALUES ($1, $2, $3, $4, $5, 'pending')
       RETURNING *`,
      [farmer_id, doctor_id, consultation_type, scheduled_at || new Date(), fee]
    );
    return result.rows[0];
  }

  static async findById(id) {
    const result = await pool.query(
      `SELECT c.*,
              f.name AS farmer_name, f.mobile AS farmer_mobile, f.location AS farmer_location,
              d.name AS doctor_name, d.mobile AS doctor_mobile,
              doc.specialization, doc.experience_years
       FROM consultations c
       JOIN users f ON f.id = c.farmer_id
       JOIN users d ON d.id = c.doctor_id
       LEFT JOIN doctors doc ON doc.user_id = c.doctor_id
       WHERE c.id = $1`,
      [id]
    );
    return result.rows[0] || null;
  }

  static async findByFarmer(farmer_id, limit = 20) {
    const result = await pool.query(
      `SELECT c.*, d.name AS doctor_name, doc.specialization
       FROM consultations c
       JOIN users d ON d.id = c.doctor_id
       LEFT JOIN doctors doc ON doc.user_id = c.doctor_id
       WHERE c.farmer_id = $1
       ORDER BY c.created_at DESC LIMIT $2`,
      [farmer_id, limit]
    );
    return result.rows;
  }

  static async findByDoctor(doctor_id, status = null) {
    const params = [doctor_id];
    let where = 'WHERE c.doctor_id = $1';
    if (status) { where += ' AND c.status = $2'; params.push(status); }

    const result = await pool.query(
      `SELECT c.*, f.name AS farmer_name, f.mobile AS farmer_mobile, f.location AS farmer_location
       FROM consultations c
       JOIN users f ON f.id = c.farmer_id
       ${where}
       ORDER BY c.scheduled_at DESC LIMIT 50`,
      params
    );
    return result.rows;
  }

  static async getTodayConsultations(doctor_id) {
    const result = await pool.query(
      `SELECT c.*, f.name AS farmer_name, f.mobile AS farmer_mobile
       FROM consultations c
       JOIN users f ON f.id = c.farmer_id
       WHERE c.doctor_id = $1
         AND c.scheduled_at >= CURRENT_DATE
         AND c.scheduled_at < CURRENT_DATE + INTERVAL '1 day'
         AND c.status IN ('pending', 'ongoing')
       ORDER BY c.scheduled_at ASC`,
      [doctor_id]
    );
    return result.rows;
  }

  static async updateStatus(id, status, notes = null) {
    const updates = ['status = $1'];
    const params = [status];
    let i = 2;

    if (status === 'ongoing') { updates.push(`started_at = NOW()`); }
    if (status === 'completed') { updates.push(`ended_at = NOW()`); }
    if (notes) { updates.push(`notes = $${i}`); params.push(notes); i++; }

    params.push(id);
    const result = await pool.query(
      `UPDATE consultations SET ${updates.join(', ')} WHERE id = $${i} RETURNING *`,
      params
    );
    return result.rows[0] || null;
  }

  static async addPrescription(id, prescription) {
    const result = await pool.query(
      `UPDATE consultations
       SET prescription = $1, status = 'completed', ended_at = NOW()
       WHERE id = $2 RETURNING *`,
      [prescription, id]
    );
    return result.rows[0] || null;
  }

  static async getUpcoming(farmer_id) {
    const result = await pool.query(
      `SELECT c.*, d.name AS doctor_name, doc.specialization
       FROM consultations c
       JOIN users d ON d.id = c.doctor_id
       LEFT JOIN doctors doc ON doc.user_id = c.doctor_id
       WHERE c.farmer_id = $1 AND c.scheduled_at > NOW() AND c.status = 'pending'
       ORDER BY c.scheduled_at ASC LIMIT 5`,
      [farmer_id]
    );
    return result.rows;
  }
}

module.exports = Consultation;
