const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { allowAttendanceRoles } = require('../middleware/attendanceRoleGuard');

// Ekstrak payload user dari Authorization Bearer token agar req.user selalu terisi
router.use((req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (token) {
      const secret = process.env.JWT_SECRET || 'e07f56c8386f3ea61bdf2a8a8d41a5bb6077c5da61b3c2cc1cd2d50159b4d3c8';
      try {
        req.user = jwt.verify(token, secret);
      } catch (e) {
        const decoded = jwt.decode(token);
        if (decoded && typeof decoded === 'object') req.user = decoded;
      }
    }
  } catch (err) {}
  next();
});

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

    const [updatedRows] = await db.sequelize.query(
      `SELECT * FROM member_attendances WHERE id = :id LIMIT 1`,
      { replacements: { id: row.id } }
    );
    const updated = (updatedRows && updatedRows[0]) || row;

    return res.json({
      success: true,
      message: 'Absensi Pulang berhasil dicatat!',
      checkoutSummary: {
        member_code: updated.member_code || ident.memberCode,
        full_name: updated.full_name || ident.fullName,
        shift_label: updated.shift_label || 'Piket / Tugas 24 Jam',
        check_in_at: updated.check_in_at,
        check_out_at: updated.check_out_at || new Date().toISOString(),
        duration_minutes: updated.duration_minutes || 0,
        notes: updated.notes || ''
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// GET Rekap Absensi 24 Jam untuk Admin
router.get('/admin-list', allowAttendanceRoles('super_admin', 'admin', 'petugas_piket'), async (req, res) => {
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


// POST Absensi Cepat via Scan QR Code Kartu Anggota (24 Jam)
router.post('/qr-scan', allowAttendanceRoles('super_admin', 'admin', 'petugas_piket', 'anggota'), async (req, res) => {
  try {
    await ensureAttendanceTable();
    const rawQr = String(req.body.qr_data || '').trim();
    const shiftLabel = String(req.body.shift_label || 'Scan QR Piket 24 Jam').trim();

    if (!rawQr) {
      return res.status(400).json({ success: false, message: 'Data QR Code kosong.' });
    }

    // Ekstrak kode anggota atau ID dari URL verifikasi QR (misal: ?code=GBK-2026-0001 atau ?id=5)
    let extractedCode = rawQr;
    let extractedId = null;

    if (rawQr.includes('http://') || rawQr.includes('https://') || rawQr.includes('?')) {
      try {
        const u = new URL(rawQr.startsWith('http') ? rawQr : 'https://galeribungkarno.my.id/' + rawQr.replace(/^\/+/, ''));
        extractedCode = u.searchParams.get('code') || u.searchParams.get('reg') || u.searchParams.get('member_code') || u.searchParams.get('no') || '';
        extractedId = u.searchParams.get('id') || u.searchParams.get('member_id') || u.searchParams.get('user_id') || null;
        if (!extractedCode && !extractedId) {
          const parts = u.pathname.split('/').filter(Boolean);
          extractedCode = parts[parts.length - 1] || rawQr;
        }
      } catch (e) {}
    }

    const MemberModel = db.Member || db.members;
    const UserModel = db.User || db.users;
    const Op = db.Sequelize.Op;

    let member = null;
    let user = null;

    if (MemberModel) {
      const attrs = MemberModel.rawAttributes || {};
      const orConds = [];
      if (extractedCode) {
        if (attrs.member_code) orConds.push({ member_code: extractedCode });
        if (attrs.registration_number) orConds.push({ registration_number: extractedCode });
        if (attrs.no_anggota) orConds.push({ no_anggota: extractedCode });
        if (attrs.nik) orConds.push({ nik: extractedCode });
      }
      if (extractedId && !isNaN(Number(extractedId))) {
        orConds.push({ id: Number(extractedId) });
        if (attrs.user_id) orConds.push({ user_id: Number(extractedId) });
      }
      // Tangkap pola GBK-2026-0001 -> ID 1
      const numMatch = String(extractedCode).match(/(\d+)$/);
      if (numMatch) {
        orConds.push({ id: Number(numMatch[1]) });
      }

      if (orConds.length > 0) {
        member = await MemberModel.findOne({ where: { [Op.or]: orConds } });
      }
    }

    if (!member && UserModel) {
      const numMatch = String(extractedCode).match(/(\d+)$/);
      const uid = extractedId ? Number(extractedId) : (numMatch ? Number(numMatch[1]) : null);
      if (uid) user = await UserModel.findByPk(uid);
    }

    if (!member && !user) {
      return res.status(404).json({
        success: false,
        message: 'Kartu anggota dengan kode "' + (extractedCode || rawQr) + '" tidak ditemukan di database.'
      });
    }

    const userId = (member && member.user_id) || (user && user.id) || null;
    const memberId = (member && member.id) || null;
    const memberCode = (member && (member.member_code || member.registration_number || member.no_anggota)) ||
                       (extractedCode || ('GBK-2026-' + String(memberId || userId).padStart(4, '0')));
    const fullName = (member && member.full_name) || (user && user.full_name) || 'Anggota GBK';

    // Cek apakah anggota sedang aktif Check-In (jika aktif -> otomatis Check-Out, jika belum -> Check-In)
    const cond = memberId ? 'member_id = :mid' : 'user_id = :uid';
    const [activeRows] = await db.sequelize.query(
      `SELECT * FROM member_attendances WHERE ${cond} AND status = 'checked_in' ORDER BY check_in_at DESC LIMIT 1`,
      { replacements: { mid: memberId, uid: userId } }
    );

    if (activeRows && activeRows.length > 0) {
      const row = activeRows[0];
      await db.sequelize.query(
        `UPDATE member_attendances
         SET status = 'checked_out',
             check_out_at = NOW(),
             duration_minutes = TIMESTAMPDIFF(MINUTE, check_in_at, NOW())
         WHERE id = :id`,
        { replacements: { id: row.id } }
      );
      return res.json({
        success: true,
        action: 'checked_out',
        member_code: memberCode,
        full_name: fullName,
        message: 'ABSEN PULANG tercatat untuk ' + fullName + ' (' + memberCode + ').'
      });
    } else {
      await db.sequelize.query(
        `INSERT INTO member_attendances (user_id, member_id, member_code, full_name, shift_label, notes, status, check_in_at)
         VALUES (:uid, :mid, :mcode, :fname, :shift, 'Scan QR Kartu Anggota', 'checked_in', NOW())`,
        {
          replacements: {
            uid: userId,
            mid: memberId,
            mcode: memberCode,
            fname: fullName,
            shift: shiftLabel
          }
        }
      );
      return res.status(201).json({
        success: true,
        action: 'checked_in',
        member_code: memberCode,
        full_name: fullName,
        message: 'ABSEN MASUK tercatat untuk ' + fullName + ' (' + memberCode + ').'
      });
    }
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});


// POST Check-Out Paksa / Selesai Manual oleh Admin berdasarkan ID absensi
router.post('/admin-checkout/:id', allowAttendanceRoles('super_admin', 'admin', 'petugas_piket'), async (req, res) => {
  try {
    await ensureAttendanceTable();
    const attId = Number(req.params.id);
    if (!attId) {
      return res.status(400).json({ success: false, message: 'ID absensi tidak valid.' });
    }

    const [rows] = await db.sequelize.query(
      `SELECT * FROM member_attendances WHERE id = :id LIMIT 1`,
      { replacements: { id: attId } }
    );

    if (!rows || rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Data absensi tidak ditemukan.' });
    }

    const row = rows[0];
    if (row.status === 'checked_out') {
      return res.status(400).json({ success: false, message: 'Sesi absensi ini sudah berstatus selesai.' });
    }

    await db.sequelize.query(
      `UPDATE member_attendances
       SET status = 'checked_out',
           check_out_at = NOW(),
           duration_minutes = TIMESTAMPDIFF(MINUTE, check_in_at, NOW()),
           notes = TRIM(CONCAT(COALESCE(notes, ''), IF(COALESCE(notes, '') = '', '', ' | '), 'Check-out manual oleh Admin'))
       WHERE id = :id`,
      { replacements: { id: attId } }
    );

    return res.json({
      success: true,
      message: 'Sesi tugas ' + (row.full_name || 'anggota') + ' berhasil diselesaikan oleh Admin.'
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});


// DELETE log absensi (Khusus Super Admin & Admin Sekretariat)
router.delete('/:id', allowAttendanceRoles('super_admin', 'admin'), async (req, res) => {
  try {
    await ensureAttendanceTable();
    const attId = Number(req.params.id);
    if (!attId) return res.status(400).json({ success: false, message: 'ID absensi tidak valid.' });

    await db.sequelize.query('DELETE FROM member_attendances WHERE id = :id', {
      replacements: { id: attId }
    });
    return res.json({ success: true, message: 'Log absensi berhasil dihapus oleh Admin.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});


// POST Login Khusus Pos Absensi (Mendukung Username "Petugas 1", "Petugas 2", maupun Email Admin)
router.post('/piket-login', async (req, res) => {
  try {
    const bcrypt = require('bcryptjs');
    const loginId = String(req.body.email || req.body.username || '').trim();
    const password = String(req.body.password || '');

    if (!loginId || !password) {
      return res.status(400).json({ success: false, message: 'ID Petugas dan kata sandi wajib diisi.' });
    }

    const [tables] = await db.sequelize.query("SHOW TABLES");
    const tableNames = tables.map(t => Object.values(t)[0]);
    const userTable = tableNames.find(t => /^(users|admins|user)$/i.test(t)) || 'users';
    const [cols] = await db.sequelize.query(`DESCRIBE \`${userTable}\``);
    const colNames = cols.map(c => c.Field);

    const whereClauses = ['LOWER(email) = LOWER(:loginId)'];
    if (colNames.includes('username')) whereClauses.push('LOWER(username) = LOWER(:loginId)');
    if (colNames.includes('full_name')) whereClauses.push('LOWER(full_name) = LOWER(:loginId)');
    if (colNames.includes('name')) whereClauses.push('LOWER(name) = LOWER(:loginId)');

    const [users] = await db.sequelize.query(
      `SELECT * FROM \`${userTable}\` WHERE ${whereClauses.join(' OR ')} LIMIT 1`,
      { replacements: { loginId } }
    );

    if (!users || users.length === 0) {
      return res.status(401).json({ success: false, message: 'Akun "' + loginId + '" tidak ditemukan di database.' });
    }

    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.password || '');
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Kata sandi salah. Gunakan: PetugasGbk' });
    }

    const secret = process.env.JWT_SECRET || 'e07f56c8386f3ea61bdf2a8a8d41a5bb6077c5da61b3c2cc1cd2d50159b4d3c8';
    const payload = {
      id: user.id,
      email: user.email,
      full_name: user.full_name || user.name || loginId,
      role: user.role || 'petugas_piket'
    };
    const token = jwt.sign(payload, secret, { expiresIn: '24h' });

    return res.json({
      success: true,
      token,
      user: payload
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Error login: ' + err.message });
  }
});

module.exports = router;
