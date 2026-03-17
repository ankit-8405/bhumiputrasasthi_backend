const pool = require('../config/database');

exports.getPlatformStats = async (req, res) => {
  try {
    const [usersResult, consultationsResult, ratingsResult] = await Promise.all([
      pool.query(`
        SELECT
          COUNT(*) FILTER (WHERE role = 'farmer') AS farmers,
          COUNT(*) FILTER (WHERE role = 'doctor') AS doctors,
          COUNT(*) FILTER (WHERE role = 'admin')  AS admins,
          COUNT(*)                                 AS total
        FROM users
      `),
      pool.query(`
        SELECT
          COUNT(*) AS total,
          COUNT(*) FILTER (WHERE status = 'pending')   AS active,
          COUNT(*) FILTER (WHERE status = 'ongoing')   AS in_process,
          COUNT(*) FILTER (WHERE status = 'completed') AS resolved
        FROM consultations
      `),
      pool.query(`
        SELECT ROUND(AVG(rating)::numeric, 1) AS avg_rating
        FROM doctors
        WHERE rating > 0
      `)
    ]);

    const u = usersResult.rows[0];
    const c = consultationsResult.rows[0];
    const avgRating = parseFloat(ratingsResult.rows[0].avg_rating) || 4.7;

    const totalProblems  = parseInt(c.total)      || 0;
    const problemsResolved = parseInt(c.resolved) || 0;
    const resolutionRate = totalProblems > 0
      ? Math.round((problemsResolved / totalProblems) * 100)
      : 0;

    res.json({
      success: true,
      stats: {
        totalVisitors:    parseInt(u.total),
        totalFarmers:     parseInt(u.farmers),
        totalDoctors:     parseInt(u.doctors),
        totalLawyers:     0,
        totalProblems,
        problemsActive:   parseInt(c.active),
        problemsInProcess: parseInt(c.in_process),
        problemsResolved,
        averageRating:    avgRating,
        resolutionRate,
        satisfaction:     avgRating
      }
    });
  } catch (error) {
    console.error('Platform Stats Error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch platform stats' });
  }
};
