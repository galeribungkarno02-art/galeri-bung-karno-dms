const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const models = require('../models');

const JWT_SECRET = process.env.JWT_SECRET || 'e07f56c8386f3ea61bdf2a8a8d41a5bb6077c5da61b3c2cc1cd2d50159b4d3c8';

// Pastikan tabel Attendance tersedia di MySQL (auto-create jika belum ada)
let AttendanceModel = models.Attendance;
if (!AttendanceModel && models.sequelize) {
  const { DataTypes } = models.Sequelize;
  AttendanceModel = models.sequelize.define('Attendance', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    member_id: { type: DataTypes.STRING(64), allowNull: true },
    registration_number: { type: DataTypes.STRING(64), allowNull: false },
    member_name: { type: DataTypes.STRING(150), allowNull: false },
    shift_name: { type: DataTypes.STRING(100), defaultValue: 'Piket Harian 24 Jam' },
    attendance_date: { type: DataTypes.STRING(20), allowNull: false },
    check_in: { type: DataTypes.DATE, allowNull: false },
    check_out: { type: DataTypes.DATE, allowNull: true },
    status: { type: DataTypes.STRING(30), defaultValue: 'HADIR' }
  }, { tableName: 'attendances', timestamps: true });
  AttendanceModel.sync().catch(() => {});
} else if (AttendanceModel) {
  AttendanceModel.sync().catch(() => {});
}

function optionalAuth(req, res, next) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (token) {
    try { req.user = jwt.verify(token, JWT_SECRET); } catch (e) {}
  }
  next();
}

function getTodayStr() {
  const now = new Date(Date.now() + 7 * 3600 * 1000); // WIB UTC+7
  return now.toISOString().slice(0, 10);
}

function extractRegCode(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  try {
    if (/^https?:\/\//i.test(s)) {
      const u = new URL(s);
      return u.searchParams.get('reg') || u.searchParams.get('code') || u.searchParams.get('token') || u.pathname.split('/').filter(Boolean).pop() || s;
    }
  } catch (e) {}
  return s;
}

// GET /api/attendance -> Ambil statistik & daftar log kehadiran
router.get('/', optionalAuth, async (req, res) => {
  try {
    const today = getTodayStr();
    const allLogs = await AttendanceModel.findAll({ order: [['created_at', 'DESC']], limit: 500 });
    const todayLogs = allLogs.filter(r => r.attendance_date === today);

    const activeCount = todayLogs.filter(r => !r.check_out).length;
    const todayCount = todayLogs.length;
    const checkoutCount = todayLogs.filter(r => Boolean(r.check_out)).length;
    const totalCount = allLogs.length;

    res.json({
      success: true,
      stats: { activeCount, todayCount, checkoutCount, totalCount },
      data: allLogs
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/attendance/scan -> Auto Check-In / Check-Out berdasarkan No. KTA atau Token QR
router.post('/scan', optionalAuth, async (req, res) => {
  try {
    const rawCode = req.body.code || req.body.qr_code || req.body.registration_number || '';
    const shiftName = req.body.shift_name || 'Piket Harian 24 Jam';
    const cleanCode = extractRegCode(rawCode);

    if (!cleanCode) {
      return res.status(400).json({ success: false, message: 'Kode QR / Nomor KTA tidak terbaca.' });
    }

    // Cari anggota di tabel Member
    let member = null;
    if (models.Member) {
      const { Op } = models.Sequelize;
      const attrs = models.Member.rawAttributes || {};
      const conds = [];
      if (attrs.registration_number) conds.push({ registration_number: cleanCode });
      if (attrs.reg_number) conds.push({ reg_number: cleanCode });
      if (attrs.no_registrasi) conds.push({ no_registrasi: cleanCode });
      if (attrs.qr_token) conds.push({ qr_token: cleanCode });
      if (attrs.nik) conds.push({ nik: cleanCode });
      if (conds.length) {
        member = await models.Member.findOne({ where: { [Op.or]: conds } }).catch(() => null);
      }
    }

    const regNumber = member
      ? (member.registration_number || member.reg_number || member.no_registrasi || cleanCode)
      : cleanCode.toUpperCase();
    const memberName = member
      ? (member.full_name || member.name || member.nama_lengkap || 'Anggota Terdaftar')
      : ('Anggota (' + regNumber + ')');

    const today = getTodayStr();
    const now = new Date();

    // Cek apakah anggota sudah Check-In hari ini dan belum Check-Out
    const openSession = await AttendanceModel.findOne({
      where: { registration_number: regNumber, attendance_date: today, check_out: null },
      order: [['created_at', 'DESC']]
    });

    if (openSession) {
      // Cegah double-scan tidak sengaja dalam 10 detik pertama
      if ((now.getTime() - new Date(openSession.check_in).getTime()) < 10000) {
        return res.json({
          success: true,
          action: 'IGNORED_DUPLICATE',
          message: memberName + ' baru saja melakukan Check-In.',
          data: openSession
        });
      }
      await openSession.update({ check_out: now, status: 'SELESAI' });
      return res.json({
        success: true,
        action: 'CHECK_OUT',
        message: 'Check-Out (Pulang) tercatat untuk ' + memberName,
        data: openSession
      });
    }

    const created = await AttendanceModel.create({
      member_id: member ? String(member.id) : null,
      registration_number: regNumber,
      member_name: memberName,
      shift_name: shiftName,
      attendance_date: today,
      check_in: now,
      check_out: null,
      status: 'HADIR'
    });

    return res.status(201).json({
      success: true,
      action: 'CHECK_IN',
      message: 'Check-In (Masuk) tercatat untuk ' + memberName,
      data: created
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/attendance/:id/checkout -> Manual check-out dari tombol aksi tabel
router.put('/:id/checkout', optionalAuth, async (req, res) => {
  try {
    const rec = await AttendanceModel.findByPk(req.params.id);
    if (!rec) return res.status(404).json({ success: false, message: 'Data tidak ditemukan.' });
    await rec.update({ check_out: new Date(), status: 'SELESAI' });
    res.json({ success: true, data: rec });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/attendance/:id -> Hapus rekaman absensi
router.delete('/:id', optionalAuth, async (req, res) => {
  try {
    const rec = await AttendanceModel.findByPk(req.params.id);
    if (!rec) return res.status(404).json({ success: false, message: 'Data tidak ditemukan.' });
    await rec.destroy();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
