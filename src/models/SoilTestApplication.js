const pool = require('../config/database');

class SoilTestApplication {
    // Create new soil test application
    static async create(applicationData) {
        const {
            farmer_id,
            full_name,
            mobile,
            email,
            gender,
            state,
            district,
            block,
            village,
            gps_latitude,
            gps_longitude,
            land_ownership,
            land_area,
            land_unit,
            soil_type,
            current_crop,
            planned_crop,
            collection_method,
            soil_photo_url,
            preferred_lab
        } = applicationData;

        const application_id = 'ST' + Date.now().toString().slice(-8);

        const query = `
            INSERT INTO soil_test_applications (
                application_id, farmer_id, full_name, mobile, email, gender,
                state, district, block, village, gps_latitude, gps_longitude,
                land_ownership, land_area, land_unit, soil_type, current_crop,
                planned_crop, collection_method, soil_photo_url, preferred_lab,
                status, created_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, NOW())
            RETURNING *
        `;

        const values = [
            application_id, farmer_id, full_name, mobile, email, gender,
            state, district, block, village, gps_latitude, gps_longitude,
            land_ownership, land_area, land_unit, soil_type, current_crop,
            planned_crop, collection_method, soil_photo_url, preferred_lab,
            'pending'
        ];

        const result = await pool.query(query, values);
        return result.rows[0];
    }

    // Get application by ID
    static async findById(application_id) {
        const query = 'SELECT * FROM soil_test_applications WHERE application_id = $1';
        const result = await pool.query(query, [application_id]);
        return result.rows[0];
    }

    // Get applications by farmer
    static async findByFarmer(farmer_id) {
        const query = `
            SELECT * FROM soil_test_applications 
            WHERE farmer_id = $1 
            ORDER BY created_at DESC
        `;
        const result = await pool.query(query, [farmer_id]);
        return result.rows;
    }

    // Get applications by status
    static async findByStatus(status) {
        const query = `
            SELECT * FROM soil_test_applications 
            WHERE status = $1 
            ORDER BY created_at DESC
        `;
        const result = await pool.query(query, [status]);
        return result.rows;
    }

    // Update application status
    static async updateStatus(application_id, status, updated_by, updated_by_role) {
        const query = `
            UPDATE soil_test_applications 
            SET status = $1, updated_at = NOW()
            WHERE application_id = $2
            RETURNING *
        `;
        const result = await pool.query(query, [status, application_id]);

        // Log status change
        await this.logStatusChange(application_id, status, updated_by, updated_by_role);

        return result.rows[0];
    }

    // Assign lab to application
    static async assignLab(application_id, lab_id, assigned_by) {
        const query = `
            UPDATE soil_test_applications 
            SET assigned_lab_id = $1, status = 'assigned', updated_at = NOW()
            WHERE application_id = $2
            RETURNING *
        `;
        const result = await pool.query(query, [lab_id, application_id]);
        return result.rows[0];
    }

    // Log status changes
    static async logStatusChange(application_id, new_status, updated_by, updated_by_role) {
        const query = `
            INSERT INTO soil_test_status_logs (
                application_id, status, updated_by, updated_by_role, created_at
            ) VALUES ($1, $2, $3, $4, NOW())
        `;
        await pool.query(query, [application_id, new_status, updated_by, updated_by_role]);
    }

    // Get status history
    static async getStatusHistory(application_id) {
        const query = `
            SELECT * FROM soil_test_status_logs 
            WHERE application_id = $1 
            ORDER BY created_at ASC
        `;
        const result = await pool.query(query, [application_id]);
        return result.rows;
    }

    // Get analytics data
    static async getAnalytics() {
        const query = `
            SELECT 
                COUNT(*) as total_applications,
                COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending,
                COUNT(CASE WHEN status = 'assigned' THEN 1 END) as assigned,
                COUNT(CASE WHEN status = 'sample_collected' THEN 1 END) as sample_collected,
                COUNT(CASE WHEN status = 'testing' THEN 1 END) as testing,
                COUNT(CASE WHEN status = 'report_uploaded' THEN 1 END) as report_uploaded,
                COUNT(CASE WHEN status = 'under_review' THEN 1 END) as under_review,
                COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved,
                COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed
            FROM soil_test_applications
        `;
        const result = await pool.query(query);
        return result.rows[0];
    }

    // Get applications for lab (soil tester view)
    static async findByLab(lab_id) {
        const query = `
            SELECT * FROM soil_test_applications 
            WHERE assigned_lab_id = $1 
            ORDER BY created_at DESC
        `;
        const result = await pool.query(query, [lab_id]);
        return result.rows;
    }

    // Get applications for doctor review
    static async findForDoctorReview() {
        const query = `
            SELECT sta.*, str.* 
            FROM soil_test_applications sta
            LEFT JOIN soil_test_reports str ON sta.application_id = str.application_id
            WHERE sta.status IN ('report_uploaded', 'under_review')
            ORDER BY sta.created_at DESC
        `;
        const result = await pool.query(query);
        return result.rows;
    }
}

module.exports = SoilTestApplication;
