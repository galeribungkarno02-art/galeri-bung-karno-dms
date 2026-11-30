const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const models = require('../models');

const JWT_SECRET = process.env.JWT_SECRET || 'e07f56c8386f3ea61bdf2a8a8d41a5bb6077c5da61b3c2cc1cd2d50159b4d3c8';

function optionalAuth(req, res, next) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (token) {
    try { req.user = jwt.verify(token, JWT_SECRET); } catch (e) {}
  }
  next();
}

async function safeCount(model, where = null) {
  if (!model || typeof model.count !== 'function') return 0;
  if (where) {
    return await model.count({ where }).catch(() => 0);
  }
  return await model.count().catch(() => 0);
}

async function buildFullDashboardStats(req, res) {
  try {
    const { Op } = models.Sequelize || {};
    const now = new Date();
    const todayStr = new Date(now.getTime() + 7 * 3600 * 1000).toISOString().slice(0, 10);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // 1. Statistik Keanggotaan
    const totalMembers = await safeCount(models.Member);
    let activeMembers = await safeCount(models.Member, { status: 'active' });
    if (activeMembers === 0 && totalMembers > 0) {
      activeMembers = await safeCount(models.Member, { status: 'AKTIF' }) || totalMembers;
    }
    const inactiveMembers = Math.max(0, totalMembers - activeMembers);
    const newMembers = Op
      ? await safeCount(models.Member, { createdAt: { [Op.gte]: startOfMonth } })
      : 0;

    // 2. Statistik Pengurus & Pengguna
    const totalManagement = await safeCount(models.Management) || await safeCount(models.Organization);
    const totalUsers = await safeCount(models.User);

    // 3. Statistik Administrasi & Surat
    const totalLettersIn = await safeCount(models.LetterIn) || await safeCount(models.Letter, { type: 'in' }) || await safeCount(models.Letter, { category: 'masuk' });
    const totalLettersOut = await safeCount(models.LetterOut) || await safeCount(models.Letter, { type: 'out' }) || await safeCount(models.Letter, { category: 'keluar' });
    const totalLetters = (totalLettersIn + totalLettersOut) || await safeCount(models.Letter);
    const totalDispositions = await safeCount(models.Disposition);
    const totalDocuments = await safeCount(models.Document) || await safeCount(models.Archive);

    // 4. Statistik Keuangan
    let totalIncome = 0;
    let totalExpense = 0;
    const FinModel = models.Finance || models.Transaction;
    if (FinModel && typeof FinModel.findAll === 'function') {
      const txs = await FinModel.findAll({ raw: true }).catch(() => []);
      for (const t of txs) {
        const amt = Number(t.amount || t.nominal || t.total || 0);
        const kind = String(t.type || t.jenis || t.category || '').toLowerCase();
        if (/in|masuk|income|pemasukan|credit/.test(kind)) totalIncome += amt;
        else if (/out|keluar|expense|pengeluaran|debit/.test(kind)) totalExpense += amt;
      }
    }

    // 5. Statistik Kehadiran Hari Ini
    const todayAttendance = models.Attendance
      ? await safeCount(models.Attendance, { attendance_date: todayStr })
      : 0;

    // 6. Distribusi Peran Pengguna (roleDistribution) untuk Chart.js
    let roleDistribution = [];
    if (models.User && typeof models.User.findAll === 'function') {
      const include = models.Role ? [{ model: models.Role, as: 'role', required: false }] : [];
      const users = await models.User.findAll({ include }).catch(() => models.User.findAll().catch(() => []));
      const roleMap = {};
      for (const u of users) {
        const j = u.toJSON ? u.toJSON() : u;
        const rName = (j.role && typeof j.role === 'object')
          ? (j.role.name || j.role.slug)
          : (j.role_name || j.role || 'Admin');
        const label = String(rName).toUpperCase();
        roleMap[label] = (roleMap[label] || 0) + 1;
      }
      roleDistribution = Object.entries(roleMap).map(([role, count]) => ({
        role,
        name: role,
        label: role,
        count,
        total: count
      }));
    }
    if (!roleDistribution.length) {
      roleDistribution = [
        { role: 'SUPER ADMIN', name: 'SUPER ADMIN', label: 'SUPER ADMIN', count: 1, total: 1 },
        { role: 'ADMIN', name: 'ADMIN', label: 'ADMIN', count: Math.max(0, totalUsers - 1), total: Math.max(0, totalUsers - 1) }
      ];
    }

    // 7. Kegiatan Aktual & Anggota Terbaru
    let recentActivities = [];
    const ActModel = models.Activity || models.AuditLog;
    if (ActModel && typeof ActModel.findAll === 'function') {
      recentActivities = await ActModel.findAll({
        order: [['createdAt', 'DESC']],
        limit: 6,
        raw: true
      }).catch(() => []);
    }

    let recentMembers = [];
    if (models.Member && typeof models.Member.findAll === 'function') {
      recentMembers = await models.Member.findAll({
        order: [['createdAt', 'DESC']],
        limit: 6,
        raw: true
      }).catch(() => []);
    }

    const payload = {
      totalMembers,
      activeMembers,
      inactiveMembers,
      newMembers,
      totalManagement,
      totalPengurus: totalManagement,
      totalUsers,
      totalLetters,
      lettersIn: totalLettersIn,
      lettersOut: totalLettersOut,
      suratMasuk: totalLettersIn,
      suratKeluar: totalLettersOut,
      totalDispositions,
      totalDocuments,
      totalDokumen: totalDocuments,
      totalIncome,
      totalExpense,
      pemasukan: totalIncome,
      pengeluaran: totalExpense,
      balance: totalIncome - totalExpense,
      todayAttendance,
      roleDistribution,
      recentActivities,
      recentMembers,
      charts: {
        roleDistribution,
        memberStatus: [
          { label: 'Aktif', count: activeMembers },
          { label: 'Non-Aktif', count: inactiveMembers }
        ]
      },
      summary: {
        totalMembers,
        activeMembers,
        inactiveMembers,
        newMembers,
        totalManagement,
        totalDocuments,
        lettersIn: totalLettersIn,
        lettersOut: totalLettersOut,
        totalIncome,
        totalExpense
      }
    };

    res.json({
      success: true,
      ...payload,
      stats: payload,
      data: payload
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

router.get('/', optionalAuth, buildFullDashboardStats);
router.get('/stats', optionalAuth, buildFullDashboardStats);
router.get('/summary', optionalAuth, buildFullDashboardStats);

module.exports = router;
