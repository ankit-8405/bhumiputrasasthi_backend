const pool = require('../config/database');

class OTP {
  static async create(mobile, otp, expiryMinutes = 10) {
    // Invalidate any existing OTPs for this mobile
    await pool.query(
      'UPDATE otps SET is_used = true WHERE mobile = $1 AND is_used = false',
      [mobile]
    );

    await pool.query(
      `INSERT INTO otps (mobile, otp, expires_at)
       VALUES ($1, $2, NOW() + INTERVAL '${expiryMinutes} minutes')`,
      [mobile, otp]
    );
    return true;
  }

  static async verify(mobile, otp) {
    const result = await pool.query(
      `SELECT id FROM otps
       WHERE mobile = $1 AND otp = $2
         AND is_used = false AND expires_at > NOW()
       ORDER BY created_at DESC LIMIT 1`,
      [mobile, otp]
    );

    if (result.rows.length === 0) return false;

    // Mark as used
    await pool.query(
      'UPDATE otps SET is_used = true WHERE id = $1',
      [result.rows[0].id]
    );
    return true;
  }
}

module.exports = OTP;
