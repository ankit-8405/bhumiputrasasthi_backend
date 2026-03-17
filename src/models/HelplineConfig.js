const pool = require('../config/database');

class HelplineConfig {
  static async getAll() {
    const result = await pool.query(
      'SELECT * FROM helplines WHERE is_active = true ORDER BY sort_order ASC'
    );
    return result.rows;
  }

  static async getAllAdmin() {
    const result = await pool.query('SELECT * FROM helplines ORDER BY sort_order ASC');
    return result.rows;
  }

  static async getById(id) {
    const result = await pool.query('SELECT * FROM helplines WHERE id = $1', [id]);
    return result.rows[0] || null;
  }

  static async create({ type, title_hi, title_en, value, description_hi, description_en, icon = '📞', color = '#4CAF50', is_active = true, order: sort_order = 0 }) {
    const result = await pool.query(
      `INSERT INTO helplines (type, title_hi, title_en, value, description_hi, description_en, icon, color, is_active, sort_order)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [type, title_hi, title_en, value, description_hi, description_en, icon, color, is_active, sort_order]
    );
    return result.rows[0];
  }

  static async update(id, data) {
    const allowed = ['type','title_hi','title_en','value','description_hi','description_en','icon','color','is_active','sort_order'];
    const fields = [];
    const values = [];
    let i = 1;
    for (const key of allowed) {
      if (data[key] !== undefined) { fields.push(`${key} = $${i++}`); values.push(data[key]); }
    }
    if (fields.length === 0) return await this.getById(id);
    fields.push(`updated_at = NOW()`);
    values.push(id);
    const result = await pool.query(
      `UPDATE helplines SET ${fields.join(', ')} WHERE id = $${i} RETURNING *`,
      values
    );
    return result.rows[0] || null;
  }

  static async delete(id) {
    const result = await pool.query(
      'UPDATE helplines SET is_active = false, updated_at = NOW() WHERE id = $1 RETURNING id',
      [id]
    );
    return result.rows.length > 0;
  }

  static async hardDelete(id) {
    const result = await pool.query('DELETE FROM helplines WHERE id = $1 RETURNING id', [id]);
    return result.rows.length > 0;
  }

  static async toggleActive(id) {
    const result = await pool.query(
      'UPDATE helplines SET is_active = NOT is_active, updated_at = NOW() WHERE id = $1 RETURNING *',
      [id]
    );
    return result.rows[0] || null;
  }

  static async reorder(orderArray) {
    for (const item of orderArray) {
      await pool.query('UPDATE helplines SET sort_order = $1 WHERE id = $2', [item.order, item.id]);
    }
    return true;
  }
}

module.exports = HelplineConfig;
