const fs = require('fs');
const path = require('path');
const { Op } = require('sequelize');
const env = require('../config/environment');
const { Activity, ActivityParticipant, Attendance, Member, AuditLog } = require('../models');

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  return forwarded ? String(forwarded).split(',')[0].trim() : req.ip || 'unknown';
}

async function generateNextActivityCode() {
  const year = new Date().getFullYear();
  const count = await Activity.count();
  return 'KEG-GBK-' + year + '-' + String(count + 1).padStart(4, '0');
}

/**
 * GET /api/activities (Daftar Kegiatan + Ringkasan Jumlah Peserta & Kehadiran)
 */
async function listActivities(req, res, next) {
  try {
    const search = String(req.query.search || '').trim();
    const status = String(req.query.status || '').trim();
    const month = String(req.query.month || '').trim(); // Format YYYY-MM

    const where = {};
    if (search) {
      where[Op.or] = [
        { activity_code: { [Op.like]: '%' + search + '%' } },
        { title: { [Op.like]: '%' + search + '%' } },
        { location: { [Op.like]: '%' + search + '%' } },
        { person_in_charge: { [Op.like]: '%' + search + '%' } },
      ];
    }
    if (status) where.status = status;
    if (month && /^\d{4}-\d{2}$/.test(month)) {
      where.activity_date = { [Op.like]: month + '-%' };
    }

    const activities = await Activity.findAll({
      where,
      order: [['activity_date', 'DESC'], ['start_time', 'ASC']],
      include: [
        {
          model: ActivityParticipant,
          as: 'participants',
          include: [{ model: Attendance, as: 'attendanceRecord' }],
        },
      ],
    });

    const formatted = activities.map((act) => {
      const plain = act.get({ plain: true });
      const totalParticipants = plain.participants ? plain.participants.length : 0;
      const totalPresent = plain.participants
        ? plain.participants.filter((p) => p.attendanceRecord && p.attendanceRecord.attendance_status === 'hadir').length
        : 0;
      return {
        ...plain,
        totalParticipants,
        totalPresent,
      };
    });

    return res.status(200).json({ success: true, total: formatted.length, data: formatted });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/activities/:id (Detail Kegiatan + Peserta + Kehadiran untuk Laporan)
 */
async function getActivityDetail(req, res, next) {
  try {
    const act = await Activity.findByPk(req.params.id, {
      include: [
        {
          model: ActivityParticipant,
          as: 'participants',
          order: [['createdAt', 'ASC']],
          include: [
            { model: Member, as: 'member', attributes: ['id', 'registration_number', 'full_name'] },
            { model: Attendance, as: 'attendanceRecord' },
          ],
        },
      ],
    });

    if (!act) return res.status(404).json({ success: false, message: 'Data kegiatan tidak ditemukan.' });
    return res.status(200).json({ success: true, data: act });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/activities (Tambah Kegiatan Baru + Upload Dokumentasi / Lampiran)
 */
async function createActivity(req, res, next) {
  try {
    const title = String(req.body.title || '').trim();
    const activityDate = req.body.activity_date;
    const location = String(req.body.location || '').trim();
    const personInCharge = String(req.body.person_in_charge || '').trim();

    if (!title || !activityDate || !location || !personInCharge) {
      return res.status(422).json({ success: false, message: 'Nama kegiatan, tanggal, lokasi, dan penanggung jawab wajib diisi.' });
    }

    const code = await generateNextActivityCode();
    const photoFile = req.files && req.files.photo ? req.files.photo[0] : null;
    const attachFile = req.files && req.files.attachment ? req.files.attachment[0] : null;

    const created = await Activity.create({
      activity_code: code,
      title,
      category: req.body.category || 'Kegiatan Organisasi',
      activity_date: activityDate,
      start_time: req.body.start_time || null,
      end_time: req.body.end_time || null,
      location,
      person_in_charge: personInCharge,
      description: req.body.description || null,
      documentation_photo: photoFile ? path.join('activities', photoFile.filename).replace(/\\/g, '/') : null,
      attachment_path: attachFile ? path.join('activities', attachFile.filename).replace(/\\/g, '/') : null,
      attachment_name: attachFile ? attachFile.originalname : null,
      status: req.body.status || 'rencana',
      created_by: req.user.id,
    });

    await AuditLog.create({
      user_id: req.user.id,
      action: 'CREATE_ACTIVITY',
      module: 'activities',
      target_id: created.id,
      description: 'Menambahkan kegiatan: [' + code + '] ' + title,
      ip_address: getClientIp(req),
    });

    return res.status(201).json({ success: true, message: 'Kegiatan berhasil ditambahkan (' + code + ').', data: created });
  } catch (error) {
    return next(error);
  }
}

/**
 * PUT /api/activities/:id (Edit Kegiatan & Unggah Dokumentasi Foto)
 */
async function updateActivity(req, res, next) {
  try {
    const act = await Activity.findByPk(req.params.id);
    if (!act) return res.status(404).json({ success: false, message: 'Data kegiatan tidak ditemukan.' });

    const photoFile = req.files && req.files.photo ? req.files.photo[0] : null;
    const attachFile = req.files && req.files.attachment ? req.files.attachment[0] : null;

    let docPhoto = act.documentation_photo;
    if (photoFile) {
      if (act.documentation_photo) {
        const old = path.join(env.storage.basePath, act.documentation_photo);
        if (fs.existsSync(old)) fs.unlinkSync(old);
      }
      docPhoto = path.join('activities', photoFile.filename).replace(/\\/g, '/');
    }

    let attPath = act.attachment_path;
    let attName = act.attachment_name;
    if (attachFile) {
      if (act.attachment_path) {
        const old = path.join(env.storage.basePath, act.attachment_path);
        if (fs.existsSync(old)) fs.unlinkSync(old);
      }
      attPath = path.join('activities', attachFile.filename).replace(/\\/g, '/');
      attName = attachFile.originalname;
    }

    await act.update({
      title: req.body.title ? String(req.body.title).trim() : act.title,
      category: req.body.category || act.category,
      activity_date: req.body.activity_date || act.activity_date,
      start_time: req.body.start_time !== undefined ? (req.body.start_time || null) : act.start_time,
      end_time: req.body.end_time !== undefined ? (req.body.end_time || null) : act.end_time,
      location: req.body.location ? String(req.body.location).trim() : act.location,
      person_in_charge: req.body.person_in_charge ? String(req.body.person_in_charge).trim() : act.person_in_charge,
      description: req.body.description !== undefined ? (req.body.description || null) : act.description,
      documentation_photo: docPhoto,
      attachment_path: attPath,
      attachment_name: attName,
      status: req.body.status || act.status,
    });

    await AuditLog.create({
      user_id: req.user.id,
      action: 'UPDATE_ACTIVITY',
      module: 'activities',
      target_id: act.id,
      description: 'Memperbarui kegiatan: ' + act.title,
      ip_address: getClientIp(req),
    });

    return res.status(200).json({ success: true, message: 'Data kegiatan berhasil diperbarui.', data: act });
  } catch (error) {
    return next(error);
  }
}

/**
 * DELETE /api/activities/:id
 */
async function deleteActivity(req, res, next) {
  try {
    const act = await Activity.findByPk(req.params.id);
    if (!act) return res.status(404).json({ success: false, message: 'Kegiatan tidak ditemukan.' });

    if (act.documentation_photo) {
      const p = path.join(env.storage.basePath, act.documentation_photo);
      if (fs.existsSync(p)) fs.unlinkSync(p);
    }
    if (act.attachment_path) {
      const a = path.join(env.storage.basePath, act.attachment_path);
      if (fs.existsSync(a)) fs.unlinkSync(a);
    }

    const label = act.title;
    const id = act.id;
    await act.destroy();

    await AuditLog.create({
      user_id: req.user.id,
      action: 'DELETE_ACTIVITY',
      module: 'activities',
      target_id: id,
      description: 'Menghapus kegiatan: ' + label,
      ip_address: getClientIp(req),
    });

    return res.status(200).json({ success: true, message: 'Kegiatan "' + label + '" berhasil dihapus.' });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/activities/:id/photo
 */
async function getActivityPhoto(req, res, next) {
  try {
    const act = await Activity.findByPk(req.params.id, { attributes: ['documentation_photo'] });
    if (!act || !act.documentation_photo) return res.status(404).json({ success: false, message: 'Foto dokumentasi tidak tersedia.' });
    const full = path.join(env.storage.basePath, act.documentation_photo);
    if (!fs.existsSync(full)) return res.status(404).json({ success: false, message: 'File foto tidak ditemukan.' });
    return res.sendFile(full);
  } catch (error) {
    return next(error);
  }
}

// ==========================================
// B. PESERTA KEGIATAN & DAFTAR KEHADIRAN
// ==========================================

/**
 * POST /api/activities/:id/participants (Pendaftaran Peserta Kegiatan)
 */
async function addActivityParticipant(req, res, next) {
  try {
    const act = await Activity.findByPk(req.params.id);
    if (!act) return res.status(404).json({ success: false, message: 'Kegiatan tidak ditemukan.' });

    const memberId = req.body.member_id || null;
    let participantName = String(req.body.participant_name || '').trim();
    let phone = req.body.phone ? String(req.body.phone).trim() : null;

    if (memberId) {
      const member = await Member.findByPk(memberId);
      if (member) {
        if (!participantName) participantName = member.full_name;
        if (!phone) phone = member.phone_whatsapp;
      }
      const existing = await ActivityParticipant.findOne({ where: { activity_id: act.id, member_id: memberId } });
      if (existing) {
        return res.status(409).json({ success: false, message: 'Anggota tersebut sudah terdaftar pada kegiatan ini.' });
      }
    }

    if (!participantName) {
      return res.status(422).json({ success: false, message: 'Nama peserta wajib diisi.' });
    }

    const participant = await ActivityParticipant.create({
      activity_id: act.id,
      member_id: memberId,
      participant_name: participantName,
      participant_role: req.body.participant_role || 'Peserta',
      phone,
      institution: req.body.institution || null,
      registration_status: 'terdaftar',
    });

    return res.status(201).json({ success: true, message: 'Peserta berhasil didaftarkan.', data: participant });
  } catch (error) {
    return next(error);
  }
}

/**
 * DELETE /api/activities/:id/participants/:participantId
 */
async function removeActivityParticipant(req, res, next) {
  try {
    const item = await ActivityParticipant.findOne({
      where: { id: req.params.participantId, activity_id: req.params.id },
    });
    if (!item) return res.status(404).json({ success: false, message: 'Peserta tidak ditemukan.' });
    await item.destroy();
    return res.status(200).json({ success: true, message: 'Peserta dihapus dari daftar kegiatan.' });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/activities/:id/attendance (Catat / Perbarui Status Kehadiran Peserta)
 */
async function recordParticipantAttendance(req, res, next) {
  try {
    const activityId = req.params.id;
    const participantId = String(req.body.participant_id || '').trim();
    const status = String(req.body.attendance_status || 'hadir').trim();

    if (!['hadir', 'izin', 'sakit', 'alpha'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status kehadiran tidak valid.' });
    }

    const participant = await ActivityParticipant.findOne({
      where: { id: participantId, activity_id: activityId },
    });
    if (!participant) return res.status(404).json({ success: false, message: 'Peserta tidak ditemukan pada kegiatan ini.' });

    const [record, created] = await Attendance.findOrCreate({
      where: { activity_id: activityId, participant_id: participantId },
      defaults: {
        attendance_status: status,
        check_in_time: status === 'hadir' ? new Date() : null,
        notes: req.body.notes || null,
        recorded_by: req.user.id,
      },
    });

    if (!created) {
      await record.update({
        attendance_status: status,
        check_in_time: status === 'hadir' ? (record.check_in_time || new Date()) : null,
        notes: req.body.notes !== undefined ? req.body.notes : record.notes,
        recorded_by: req.user.id,
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Kehadiran ' + participant.participant_name + ' dicatat: ' + status.toUpperCase(),
      data: record,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listActivities,
  getActivityDetail,
  createActivity,
  updateActivity,
  deleteActivity,
  getActivityPhoto,
  addActivityParticipant,
  removeActivityParticipant,
  recordParticipantAttendance,
};
