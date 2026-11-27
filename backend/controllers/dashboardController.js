const { Op } = require('sequelize');
const { Member, ManagementBoard, IncomingLetter, OutgoingLetter, Activity, FinanceTransaction } = require('../models');

async function getDashboardSummary(req, res) {
  try {
    const currentYear = new Date().getFullYear();
    const [totalMembers, activeMembers, inactiveMembers, activeManagement, incomingCount, outgoingCount, totalActivities, sumIncome, sumExpense, yearlyMembers] = await Promise.all([
      Member.count(),
      Member.count({ where: { membership_status: 'AKTIF' } }),
      Member.count({ where: { membership_status: { [Op.ne]: 'AKTIF' } } }),
      ManagementBoard.count({ where: { status: 'AKTIF' } }),
      IncomingLetter.count(),
      OutgoingLetter.count(),
      Activity.count(),
      FinanceTransaction.sum('amount', { where: { type: 'INCOME' } }),
      FinanceTransaction.sum('amount', { where: { type: 'EXPENSE' } }),
      Member.findAll({ attributes: ['join_date'], where: { join_date: { [Op.between]: [`${currentYear}-01-01`, `${currentYear}-12-31`] } } })
    ]);
    const monthlyRegistrations = new Array(12).fill(0);
    yearlyMembers.forEach((m) => {
      if (!m.join_date) return;
      const monthIdx = new Date(m.join_date).getMonth();
      if (!isNaN(monthIdx) && monthIdx >= 0 && monthIdx < 12) monthlyRegistrations[monthIdx] += 1;
    });
    const incomeVal = parseFloat(sumIncome) || 0;
    const expenseVal = parseFloat(sumExpense) || 0;
    return res.status(200).json({
      success: true,
      data: {
        year: currentYear,
        members: { total: totalMembers, active: activeMembers, inactive: inactiveMembers },
        management: { active: activeManagement },
        letters: { incoming: incomingCount, outgoing: outgoingCount },
        activities: { total: totalActivities },
        finance: { income: incomeVal, expense: expenseVal, balance: incomeVal - expenseVal },
        charts: { monthly_registrations: monthlyRegistrations }
      }
    });
  } catch (error) { return res.status(500).json({ success: false, message: 'Gagal memuat statistik dashboard.' }); }
}
module.exports = { getDashboardSummary };
