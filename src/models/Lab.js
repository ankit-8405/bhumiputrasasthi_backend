const pool = require('../config/database');

class Lab {
    // Create new lab
    static async create(labData) {
        const {
            lab_name,
            lab_type,
            contact_person,
            mobile,
            email,
            address,
            state,
            district,
            pincode,
            is_active
        } = labData;

        const query = `
            INSERT INTO labs (
                lab_name, lab_type, contact_person, mobile, email,
                address, state, district, pincode, is_active, created_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())
            RETURNING *
        `;

        const values = [
            lab_name, lab_type, contact_person, mobile, email,
            address, state, district, pincode, is_active !== false
        ];

        const result = await pool.query(query, values);
        return result.rows[0];
    }

    // Find lab by ID
    static async findById(lab_id) {
        const query = 'SELECT * FROM labs WHERE lab_id = $1';
        const result = await pool.query(query, [lab_id]);
        return result.rows[0];
    }

    // Find labs by district
    static async findByDistrict(district) {
        const query = 'SELECT * FROM labs WHERE district = $1 AND is_active = true';
        const result = await pool.query(query, [district]);
        return result.rows;
    }

    // Get all active labs
    static async findAllActive() {
        const query = 'SELECT * FROM labs WHERE is_active = true ORDER BY lab_name';
        const result = await pool.query(query);
        return result.rows;
    }

    // Update lab
    static async update(lab_id, updateData) {
        const fields = [];
        const values = [];
        let paramCount = 1;

        Object.keys(updateData).forEach(key => {
            fields.push(`${key} = $${paramCount}`);
            values.push(updateData[key]);
            paramCount++;
        });

        values.push(lab_id);

        const query = `
            UPDATE labs 
            SET ${fields.join(', ')}, updated_at = NOW()
            WHERE lab_id = $${paramCount}
            RETURNING *
        `;

        const result = await pool.query(query, values);
        return result.rows[0];
    }
}

module.exports = Lab;
