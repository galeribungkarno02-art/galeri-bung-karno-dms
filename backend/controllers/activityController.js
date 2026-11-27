const { Op } = require('sequelize');
const { Activity, ActivityCommittee, ActivityAttendance, Member, MemberCard } = require('../models');

async function generateActivityCode() {
  const year = new Date().getFullYear();
  const count = await Activity.count({
    where: { activity_date: { [Op.between]: [`${year}-01-01`, `${year}-12-31`] } }
  });
  return `KEG-${year}-${String(count + 1).padStart(4, '0')}`;
}

async function listActivities(req, res) {
  try {
    const { search = '', status = '' } = req.query;
    const where = {};
    if (search.trim()) {
      where[Op.or] = [
        { activity_code: { [Op.like]: `%${search.trim()}%` } },
        { title: { [Op.like]: `%${search.trim()}%` } },
        { location: { [Op.like]: `%${search.trim()}%` } }
      ];
    }
    if (status) where.status = status;

    const activities = await Activity.findAll({
      where,
      order: [['activity_date', 'DESC'], ['created_at', 'DESC']],
      include: [
        { model: ActivityCommittee, as: 'committees', attributes: ['id'] },
        { model: ActivityAttendance, as: 'attendances', attributes: ['id', 'attendance_status'] }
      ]
    });
    return res.status(200).json({ success: true, data: activities });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
}

async function getActivityDetail(req, res) {
  try {
    const activity = await Activity.findByPk(req.params.id, {
      include: [
        {
          model: ActivityCommittee,
          as: 'committees',
          include: [{ model: Member, as: 'member', attributes: ['id', 'registration_number', 'full_name', 'phone_whatsapp'] }]
        },
        {
          model: ActivityAttendance,
          as: 'attendances',
          include: [{ model: Member, as: 'member', attributes: ['id', 'registration_number', 'full_name', 'membership_type'] }]
        }
      ]
    });
    if (!activity) return res.status(404).json({ success: false, message: 'Kegiatan tidak ditemukan.' });
    return res.status(200).json({ success: true, data: activity });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
}

async function createActivity(req, res) {
  try {
    const { title, category, activity_date, start_time, end_time, location, status, description } = req.body;
    if (!title || !activity_date || !location) {
      return res.status(422).json({ success: false, message: 'Nama kegiatan, tanggal, dan lokasi wajib diisi.' });
    }
    const activity_code = await generateActivityCode();
    const record = await Activity.create({
      activity_code,
      title: title.trim(),
      category: category || 'RAPAT',
      activity_date,
      start_time: start_time || null,
      end_time: end_time || null,
      location: location.trim(),
      status: status || 'DIRENCANAKAN',
      description: description || null,
      created_by: req.user.id
    });
    return res.status(201).json({ success: true, message: `Kegiatan "${record.title}" berhasil dijadwalkan (${activity_code}).`, data: record });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
}

async function updateActivityStatus(req, res) {
  try {
    const activity = await Activity.findByPk(req.params.id);
    if (!activity) return res.status(404).json({ success: false, message: 'Kegiatan tidak ditemukan.' });
    await activity.update({ status: req.body.status || activity.status });
    return res.status(200).json({ success: true, message: 'Status kegiatan diperbarui.', data: activity });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
}

async function deleteActivity(req, res) {
  try {
    const activity = await Activity.findByPk(req.params.id);
    if (!activity) return res.status(404).json({ success: false, message: 'Kegiatan tidak ditemukan.' });
    await activity.destroy();
    return res.status(200).json({ success: true, message: 'Kegiatan berhasil dihapus.' });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
}

// --- KEPANITIAAN ---
async function addCommittee(req, res) {
  try {
    const { member_id, role_in_committee, notes } = req.body;
    if (!member_id || !role_in_committee) {
      return res.status(422).json({ success: false, message: 'Anggota dan jabatan kepanitiaan wajib diisi.' });
    }
    const item = await ActivityCommittee.create({
      activity_id: req.params.id,
      member_id,
      role_in_committee: role_in_committee.trim(),
      notes: notes || null
    });
    return res.status(201).json({ success: true, message: 'Panitia berhasil ditambahkan.', data: item });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
}

async function removeCommittee(req, res) {
  try {
    const item = await ActivityCommittee.findByPk(req.params.committeeId);
    if (!item) return res.status(404).json({ success: false, message: 'Data panitia tidak ditemukan.' });
    await item.destroy();
    return res.status(200).json({ success: true, message: 'Panitia dihapus.' });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
}

// --- ABSENSI ANGGOTA & QR CHECK-IN ---
async function recordAttendance(req, res) {
  try {
    const { member_id, qr_or_reg, attendance_status, notes } = req.body;
    let targetMember = null;
    let method = 'MANUAL';

    if (qr_or_reg && qr_or_reg.trim()) {
      method = 'QR_CARD';
      let rawInput = qr_or_reg.trim();
      // Ekstrak token jika hasil scan berupa URL penuh (?token=...)
      if (rawInput.includes('token=')) {
        rawInput = rawInput.split('token=')[1].split('&')[0];
      }

      const card = await MemberCard.findOne({ where: { verification_token: rawInput, status: 'ACTIVE' } });
      if (card) {
        targetMember = await Member.findByPk(card.member_id);
      } else {
        targetMember = await Member.findOne({ where: { registration_number: rawInput } });
      }

      if (!targetMember) {
        return res.status(404).json({ success: false, message: 'Token QR Kartu atau Nomor Registrasi tidak dikenali.' });
      }
    } else if (member_id) {
      targetMember = await Member.findByPk(member_id);
      if (!targetMember) return res.status(404).json({ success: false, message: 'Anggota tidak ditemukan.' });
    } else {
      return res.status(422).json({ success: false, message: 'Pilih anggota atau masukkan Nomor Registrasi / Token QR.' });
    }

    const [att, created] = await ActivityAttendance.findOrCreate({
      where: { activity_id: req.params.id, member_id: targetMember.id },
      defaults: {
        attendance_status: attendance_status || 'HADIR',
        check_in_method: method,
        check_in_time: new Date(),
        notes: notes || null,
        recorded_by: req.user.id
      }
    });

    if (!created) {
      await att.update({
        attendance_status: attendance_status || 'HADIR',
        check_in_method: method,
        check_in_time: new Date(),
        notes: notes || att.notes
      });
    }

    return res.status(200).json({
      success: true,
      message: `Check-in ${targetMember.full_name} (${targetMember.registration_number}) tercatat [${att.attendance_status}].`,
      data: att
    });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
}

module.exports = {
  listActivities, getActivityDetail, createActivity, updateActivityStatus, deleteActivity,
  addCommittee, removeCommittee, recordAttendance
};
