const pool = require('../config/database');

class SoilTestReport {
    // Upload test results by lab (soil tester)
    static async uploadTestResults(reportData) {
        const {
            application_id,
            uploaded_by_lab_id,
            ph_value,
            nitrogen,
            phosphorus,
            potassium,
            organic_carbon,
            electrical_conductivity,
            sulfur,
            zinc,
            iron,
            manganese,
            copper,
            boron,
            soil_texture,
            additional_notes
        } = reportData;

        const query = `
            INSERT INTO soil_test_reports (
                application_id, uploaded_by_lab_id, ph_value, nitrogen, phosphorus,
                potassium, organic_carbon, electrical_conductivity, sulfur, zinc,
                iron, manganese, copper, boron, soil_texture, additional_notes,
                is_published, created_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, false, NOW())
            RETURNING *
        `;

        const values = [
            application_id, uploaded_by_lab_id, ph_value, nitrogen, phosphorus,
            potassium, organic_carbon, electrical_conductivity, sulfur, zinc,
            iron, manganese, copper, boron, soil_texture, additional_notes
        ];

        const result = await pool.query(query, values);

        // Update application status
        await pool.query(
            'UPDATE soil_test_applications SET status = $1 WHERE application_id = $2',
            ['report_uploaded', application_id]
        );

        return result.rows[0];
    }

    // Get report by application ID
    static async findByApplicationId(application_id) {
        const query = 'SELECT * FROM soil_test_reports WHERE application_id = $1';
        const result = await pool.query(query, [application_id]);
        return result.rows[0];
    }

    // Add doctor advisory
    static async addDoctorAdvisory(application_id, doctor_id, advisory_data) {
        const {
            soil_health_status,
            nutrient_deficiency,
            recommended_fertilizers,
            recommended_crops,
            irrigation_advice,
            soil_improvement_tips,
            doctor_notes
        } = advisory_data;

        const query = `
            UPDATE soil_test_reports 
            SET 
                reviewed_by_doctor_id = $1,
                soil_health_status = $2,
                nutrient_deficiency = $3,
                recommended_fertilizers = $4,
                recommended_crops = $5,
                irrigation_advice = $6,
                soil_improvement_tips = $7,
                doctor_notes = $8,
                reviewed_at = NOW()
            WHERE application_id = $9
            RETURNING *
        `;

        const values = [
            doctor_id, soil_health_status, nutrient_deficiency,
            recommended_fertilizers, recommended_crops, irrigation_advice,
            soil_improvement_tips, doctor_notes, application_id
        ];

        const result = await pool.query(query, values);

        // Update application status
        await pool.query(
            'UPDATE soil_test_applications SET status = $1 WHERE application_id = $2',
            ['under_review', application_id]
        );

        return result.rows[0];
    }

    // Approve and publish report (doctor only)
    static async approveAndPublish(application_id, doctor_id) {
        const query = `
            UPDATE soil_test_reports 
            SET 
                is_published = true,
                approved_by_doctor_id = $1,
                approved_at = NOW()
            WHERE application_id = $2
            RETURNING *
        `;

        const result = await pool.query(query, [doctor_id, application_id]);

        // Update application status to completed
        await pool.query(
            'UPDATE soil_test_applications SET status = $1 WHERE application_id = $2',
            ['completed', application_id]
        );

        return result.rows[0];
    }

    // Get published report for farmer
    static async getPublishedReport(application_id, farmer_id) {
        const query = `
            SELECT str.*, sta.farmer_id 
            FROM soil_test_reports str
            JOIN soil_test_applications sta ON str.application_id = sta.application_id
            WHERE str.application_id = $1 
            AND sta.farmer_id = $2 
            AND str.is_published = true
        `;
        const result = await pool.query(query, [application_id, farmer_id]);
        return result.rows[0];
    }

    // Get all published reports for farmer
    static async getFarmerReports(farmer_id) {
        const query = `
            SELECT str.*, sta.full_name, sta.village, sta.district, sta.state, sta.created_at as application_date
            FROM soil_test_reports str
            JOIN soil_test_applications sta ON str.application_id = sta.application_id
            WHERE sta.farmer_id = $1 AND str.is_published = true
            ORDER BY str.approved_at DESC
        `;
        const result = await pool.query(query, [farmer_id]);
        return result.rows;
    }
}

module.exports = SoilTestReport;
