const express = require('express');
const router = express.Router();
const db = require('../models');

let tableReady = false;
async function ensureAttendanceTable() {
  if (tableReady) return;
  await db.sequelize.query(`
    CREATE TABLE IF NOT EXISTS member_attendances (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NULL,
      member_id INT NULL,
      member_code VARCHAR(64) NULL,
      full_name VARCHAR(150) NOT NULL,
      shift_label VARCHAR(64) DEFAULT 'Piket 24 Jam',
      notes VARCHAR(255) NULL,
      status ENUM('checked_in', 'checked_out') NOT NULL DEFAULT 'checked_in',
      check_in_at DATETIME NOT NULL,
      check_out_at DATETIME NULL,
      duration_minutes INT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  tableReady = true;
}

function getUserFromToken(req) {
  try {
    const auth = req.headers.authorization || '';
    const token = auth.replace(/^Bearer\s+/i, '').trim();
    if (!token) return null;
    const jwt = require('jsonwebtoken');
    return jwt.decode(token);
  } catch (e) {
    return null;
  }
}

async function resolveMemberIdentity(req) {
  const decoded = getUserFromToken(req) || {};
  const qUserId = req.body.user_id || req.query.user_id || decoded.id || decoded.userId || null;
  const qEmail = req.body.email || req.query.email || decoded.email || null;

  const UserModel = db.User || db.users;
  const MemberModel = db.Member || db.members;

  let user = null;
  let member = null;

  if (qUserId && UserModel) user = await UserModel.findByPk(qUserId);
  if (!user && qEmail && UserModel) user = await UserModel.findOne({ where: { email: qEmail } });

  if (MemberModel) {
    if (user) member = await MemberModel.findOne({ where: { user_id: user.id } });
    if (!member && qEmail) member = await MemberModel.findOne({ where: { email: qEmail } });
    if (!member && req.body.member_id) member = await MemberModel.findByPk(req.body.member_id);
  }

  return {
    userId: user ? user.id : (qUserId || null),
    memberId: member ? member.id : null,
    memberCode: (member && (member.member_code || member.registration_number || member.no_anggota)) || (user ? 'GBK-2026-' + String(user.id).padStart(4, '0') : '-'),
    fullName: (member && member.full_name) || (user && user.full_name) || req.body.full_name || 'Anggota GBK'
  };
}

// GET status absensi aktif & riwayat 24 jam milik anggota
router.get('/my-status', async (req, res) => {
  try {
    await ensureAttendanceTable();
    const ident = await resolveMemberIdentity(req);
    if (!ident.userId && !ident.memberId) {
      return res.json({ success: true, activeSession: null, history: [] });
    }

    const cond = ident.userId ? 'user_id = :uid' : 'member_id = :mid';
    const replacements = { uid: ident.userId, mid: ident.memberId };

    const [activeRows] = await db.sequelize.query(
      `SELECT * FROM member_attendances WHERE ${cond} AND status = 'checked_in' ORDER BY check_in_at DESC LIMIT 1`,
      { replacements }
    );

    const [historyRows] = await db.sequelize.query(
      `SELECT * FROM member_attendances WHERE ${cond} ORDER BY check_in_at DESC LIMIT 20`,
      { replacements }
    );

    return res.json({
      success: true,
      activeSession: activeRows[0] || null,
      history: historyRows || []
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// POST Absen Masuk 24 Jam (Check-In)
router.post('/check-in', async (req, res) => {
  try {
    await ensureAttendanceTable();
    const ident = await resolveMemberIdentity(req);
    const shiftLabel = (req.body.shift_label || 'Piket / Tugas 24 Jam').trim();
    const notes = (req.body.notes || '').trim();

    if (ident.userId || ident.memberId) {
      const cond = ident.userId ? 'user_id = :uid' : 'member_id = :mid';
      const [existing] = await db.sequelize.query(
        `SELECT id FROM member_attendances WHERE ${cond} AND status = 'checked_in' LIMIT 1`,
        { replacements: { uid: ident.userId, mid: ident.memberId } }
      );
      if (existing && existing.length > 0) {
        return res.status(400).json({ success: false, message: 'Anda masih memiliki sesi absensi masuk yang aktif. Silakan klik Absen Pulang terlebih dahulu.' });
      }
    }

    await db.sequelize.query(
      `INSERT INTO member_attendances (user_id, member_id, member_code, full_name, shift_label, notes, status, check_in_at)
       VALUES (:uid, :mid, :mcode, :fname, :shift, :notes, 'checked_in', NOW())`,
      {
        replacements: {
          uid: ident.userId,
          mid: ident.memberId,
          mcode: ident.memberCode,
          fname: ident.fullName,
          shift: shiftLabel,
          notes: notes
        }
      }
    );

    return res.status(201).json({ success: true, message: 'Absensi Masuk 24 Jam berhasil dicatat!' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// POST Absen Pulang / Selesai Tugas (Check-Out)
router.post('/check-out', async (req, res) => {
  try {
    await ensureAttendanceTable();
    const ident = await resolveMemberIdentity(req);
    const cond = ident.userId ? 'user_id = :uid' : 'member_id = :mid';

    const [activeRows] = await db.sequelize.query(
      `SELECT * FROM member_attendances WHERE ${cond} AND status = 'checked_in' ORDER BY check_in_at DESC LIMIT 1`,
      { replacements: { uid: ident.userId, mid: ident.memberId } }
    );

    if (!activeRows || activeRows.length === 0) {
      return res.status(400).json({ success: false, message: 'Tidak ditemukan sesi absensi masuk yang aktif.' });
    }

    const row = activeRows[0];
    await db.sequelize.query(
      `UPDATE member_attendances
       SET status = 'checked_out',
           check_out_at = NOW(),
           duration_minutes = TIMESTAMPDIFF(MINUTE, check_in_at, NOW())
       WHERE id = :id`,
      { replacements: { id: row.id } }
    );

    return res.json({ success: true, message: 'Absensi Pulang berhasil dicatat!' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// GET Rekap Absensi 24 Jam untuk Admin
router.get('/admin-list', async (req, res) => {
  try {
    await ensureAttendanceTable();
    const [rows] = await db.sequelize.query(
      `SELECT * FROM member_attendances ORDER BY check_in_at DESC LIMIT 200`
    );
    return res.json({ success: true, data: rows || [] });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
