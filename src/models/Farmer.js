const pool = require('../config/database');

class Farmer {
  static async create({ user_id, land_size, land_unit = 'acre', farming_type, primary_crop }) {
    const query = `
      INSERT INTO farmers (user_id, land_size, land_unit, farming_type, primary_crop)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;
    const values = [user_id, land_size, land_unit, farming_type, primary_crop];
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async findByUserId(user_id) {
    const query = `
      SELECT f.*, u.name, u.mobile, u.location, u.state, u.district, u.village
      FROM farmers f
      INNER JOIN users u ON f.user_id = u.id
      WHERE f.user_id = $1
    `;
    const result = await pool.query(query, [user_id]);
    return result.rows[0];
  }

  static async update(user_id, data) {
    const fields = [];
    const values = [];
    let paramCount = 1;

    Object.keys(data).forEach(key => {
      if (data[key] !== undefined) {
        fields.push(`${key} = $${paramCount}`);
        values.push(data[key]);
        paramCount++;
      }
    });

    if (fields.length === 0) return null;

    values.push(user_id);
    const query = `
      UPDATE farmers 
      SET ${fields.join(', ')}
      WHERE user_id = $${paramCount}
      RETURNING *
    `;
    
    const result = await pool.query(query, values);
    return result.rows[0];
  }
}

module.exports = Farmer;
