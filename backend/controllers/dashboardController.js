const { sequelize, User, Role, AuditLog, LoginAttempt } = require('../models');

/**
 * Menghitung jumlah baris secara aman (mengembalikan 0 jika tabel fase berikutnya belum dimigrasi)
 */
async function safeCount(sqlQuery) {
  try {
    const [rows] = await sequelize.query(sqlQuery);
    return rows && rows[0] ? Number(rows[0].total || 0) : 0;
  } catch (_) {
    return 0;
  }
}

/**
 * GET /api/dashboard/summary
 */
async function getDashboardSummary(req, res, next) {
  try {
    const [
      totalUsers,
      activeUsers,
      totalMembers,
      activeMembers,
      inactiveMembers,
      newMembersThisMonth,
      totalManagement,
      totalActivities,
      totalLettersIn,
      totalLettersOut,
      totalDocuments,
      totalIncomeRow,
      totalExpenseRow,
      recentAudits,
      recentLogins,
      roleDistribution,
    ] = await Promise.all([
      User.count(),
      User.count({ where: { status: 'active' } }),
      safeCount('SELECT COUNT(*) AS total FROM members'),
      safeCount("SELECT COUNT(*) AS total FROM members WHERE status = 'active'"),
      safeCount("SELECT COUNT(*) AS total FROM members WHERE status != 'active'"),
      safeCount('SELECT COUNT(*) AS total FROM members WHERE MONTH(createdAt) = MONTH(CURRENT_DATE()) AND YEAR(createdAt) = YEAR(CURRENT_DATE())'),
      safeCount("SELECT COUNT(*) AS total FROM management WHERE status = 'active'"),
      safeCount('SELECT COUNT(*) AS total FROM activities'),
      safeCount('SELECT COUNT(*) AS total FROM letters_in'),
      safeCount('SELECT COUNT(*) AS total FROM letters_out'),
      safeCount('SELECT COUNT(*) AS total FROM documents'),
      sequelize.query('SELECT COALESCE(SUM(income), 0) AS total FROM finance_transactions').then(([r]) => Number(r[0]?.total || 0)).catch(() => 0),
      sequelize.query('SELECT COALESCE(SUM(expense), 0) AS total FROM finance_transactions').then(([r]) => Number(r[0]?.total || 0)).catch(() => 0),
      AuditLog.findAll({
        limit: 8,
        order: [['createdAt', 'DESC']],
        include: [{ model: User, as: 'user', attributes: ['id', 'username', 'full_name'] }],
      }),
      LoginAttempt.findAll({
        limit: 5,
        order: [['createdAt', 'DESC']],
      }),
      User.findAll({
        attributes: ['role_id', [sequelize.fn('COUNT', sequelize.col('User.id')), 'count']],
        include: [{ model: Role, as: 'role', attributes: ['name', 'slug'] }],
        group: ['role_id', 'role.id'],
      }),
    ]);

    return res.status(200).json({
      success: true,
      timestamp: new Date().toISOString(),
      stats: {
        totalMembers,
        activeMembers,
        inactiveMembers,
        newMembersThisMonth,
        totalManagement,
        totalActivities,
        totalLettersIn,
        totalLettersOut,
        totalDocuments,
        totalIncome: totalIncomeRow,
        totalExpense: totalExpenseRow,
        balance: totalIncomeRow - totalExpenseRow,
        totalUsers,
        activeUsers,
      },
      charts: {
        roleDistribution: roleDistribution.map((r) => ({
          role: r.role ? r.role.name : 'Tidak Diketahui',
          count: Number(r.get('count') || 0),
        })),
        membershipStatus: [
          { label: 'Aktif', value: activeMembers },
          { label: 'Tidak Aktif', value: inactiveMembers },
        ],
        financeSummary: {
          income: totalIncomeRow,
          expense: totalExpenseRow,
        },
        correspondenceSummary: {
          lettersIn: totalLettersIn,
          lettersOut: totalLettersOut,
        },
      },
      recentActivities: recentAudits,
      recentLogins,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { getDashboardSummary };
