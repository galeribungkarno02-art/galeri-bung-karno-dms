const path = require('path');
const fs = require('fs');
const XLSX = require('xlsx');
const { Op } = require('sequelize');
const env = require('../config/environment');
const { Member, MemberDocument, sequelize } = require('../models');

async function generateRegistrationNumber() {
  const year = new Date().getFullYear();
  const prefix = `GBK-${year}-`;
  const lastMember = await Member.findOne({
    where: { registration_number: { [Op.like]: `${prefix}%` } },
    order: [['registration_number', 'DESC']]
  });
  let nextSeq = 1;
  if (lastMember && lastMember.registration_number) {
    const parts = lastMember.registration_number.split('-');
    const lastNum = parseInt(parts[2], 10);
    if (!isNaN(lastNum)) nextSeq = lastNum + 1;
  }
  return `${prefix}${String(nextSeq).padStart(4, '0')}`;
}

async function getNextNumber(req, res) {
  try {
    const nextNumber = await generateRegistrationNumber();
    return res.status(200).json({ success: true, data: { registration_number: nextNumber } });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function listMembers(req, res) {
  try {
    const { search = '', status = '', type = '', date_from = '', date_to = '', page = 1, limit = 20 } = req.query;
    const where = {};
    if (search.trim()) {
      where[Op.or] = [
        { full_name: { [Op.like]: `%${search.trim()}%` } },
        { registration_number: { [Op.like]: `%${search.trim()}%` } },
        { nik: { [Op.like]: `%${search.trim()}%` } },
        { phone_whatsapp: { [Op.like]: `%${search.trim()}%` } }
      ];
    }
    if (status) where.membership_status = status;
    if (type) where.membership_type = type;
    if (date_from || date_to) {
      where.join_date = {};
      if (date_from) where.join_date[Op.gte] = date_from;
      if (date_to) where.join_date[Op.lte] = date_to;
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const offset = (pageNum - 1) * pageSize;

    const { count, rows } = await Member.findAndCountAll({ where, limit: pageSize, offset, order: [['created_at', 'DESC']] });
    const [totalAll, totalAktif, totalTidakAktif] = await Promise.all([
      Member.count(),
      Member.count({ where: { membership_status: 'AKTIF' } }),
      Member.count({ where: { membership_status: { [Op.ne]: 'AKTIF' } } })
    ]);

    return res.status(200).json({
      success: true,
      summary: { total: totalAll, active: totalAktif, inactive: totalTidakAktif },
      pagination: { total: count, page: pageNum, limit: pageSize, total_pages: Math.ceil(count / pageSize) },
      data: rows
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Gagal mengambil data anggota.' });
  }
}

async function getMemberById(req, res) {
  try {
    const member = await Member.findByPk(req.params.id, { include: [{ model: MemberDocument, as: 'documents' }] });
    if (!member) return res.status(404).json({ success: false, message: 'Data anggota tidak ditemukan.' });
    return res.status(200).json({ success: true, data: member });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function createMember(req, res) {
  try {
    const payload = { ...req.body };
    if (!payload.full_name || !payload.nik || !payload.gender || !payload.birth_place || !payload.birth_date || !payload.marital_status || !payload.full_address || !payload.phone_whatsapp || !payload.join_date) {
      return res.status(422).json({ success: false, message: 'Field wajib harus diisi.' });
    }
    if (!/^\d{16}$/.test(payload.nik.trim())) {
      return res.status(422).json({ success: false, message: 'NIK harus terdiri dari tepat 16 digit angka.' });
    }
    const existingNik = await Member.findOne({ where: { nik: payload.nik.trim() } });
    if (existingNik) {
      return res.status(409).json({ success: false, message: `NIK ${payload.nik} sudah terdaftar atas nama ${existingNik.full_name}.` });
    }
    if (!payload.registration_number || !payload.registration_number.trim()) {
      payload.registration_number = await generateRegistrationNumber();
    } else {
      const existingReg = await Member.findOne({ where: { registration_number: payload.registration_number.trim() } });
      if (existingReg) return res.status(409).json({ success: false, message: `Nomor registrasi ${payload.registration_number} sudah digunakan.` });
    }
    if (req.file) payload.photo_path = `avatars/${req.file.filename}`;
    payload.dependents_count = parseInt(payload.dependents_count, 10) || 0;
    payload.created_by = req.user.id;

    const newMember = await Member.create(payload);
    return res.status(201).json({ success: true, message: `Anggota ${newMember.full_name} berhasil didaftarkan (${newMember.registration_number}).`, data: newMember });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function updateMember(req, res) {
  try {
    const member = await Member.findByPk(req.params.id);
    if (!member) return res.status(404).json({ success: false, message: 'Data anggota tidak ditemukan.' });
    const payload = { ...req.body };
    if (payload.nik && payload.nik.trim() !== member.nik) {
      if (!/^\d{16}$/.test(payload.nik.trim())) return res.status(422).json({ success: false, message: 'NIK harus 16 digit angka.' });
      const dupNik = await Member.findOne({ where: { nik: payload.nik.trim(), id: { [Op.ne]: member.id } } });
      if (dupNik) return res.status(409).json({ success: false, message: `NIK ${payload.nik} sudah terdaftar.` });
    }
    if (req.file) {
      if (member.photo_path) {
        const oldFullPath = path.join(env.storage.rootPath, member.photo_path);
        if (fs.existsSync(oldFullPath)) fs.unlinkSync(oldFullPath);
      }
      payload.photo_path = `avatars/${req.file.filename}`;
    }
    if (payload.dependents_count !== undefined) payload.dependents_count = parseInt(payload.dependents_count, 10) || 0;
    await member.update(payload);
    return res.status(200).json({ success: true, message: 'Data anggota berhasil diperbarui.', data: member });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function deleteMember(req, res) {
  try {
    const member = await Member.findByPk(req.params.id);
    if (!member) return res.status(404).json({ success: false, message: 'Data anggota tidak ditemukan.' });
    if (member.photo_path) {
      const fullPath = path.join(env.storage.rootPath, member.photo_path);
      if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    }
    await member.destroy();
    return res.status(200).json({ success: true, message: 'Data anggota berhasil dihapus permanen.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function getMemberPhoto(req, res) {
  try {
    const member = await Member.findByPk(req.params.id);
    if (!member || !member.photo_path) return res.status(404).json({ success: false, message: 'Pas foto tidak tersedia.' });
    const fullPath = path.join(env.storage.rootPath, member.photo_path);
    if (!fs.existsSync(fullPath)) return res.status(404).json({ success: false, message: 'File foto tidak ditemukan.' });
    return res.sendFile(fullPath);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function uploadDocument(req, res) {
  try {
    const member = await Member.findByPk(req.params.id);
    if (!member) return res.status(404).json({ success: false, message: 'Data anggota tidak ditemukan.' });
    if (!req.file) return res.status(400).json({ success: false, message: 'File dokumen wajib diunggah.' });
    const docRecord = await MemberDocument.create({
      member_id: member.id,
      document_type: req.body.document_type || 'DOKUMEN_PENDUKUNG',
      original_name: req.file.originalname,
      stored_path: `documents/${req.file.filename}`,
      mime_type: req.file.mimetype,
      file_size: req.file.size,
      uploaded_by: req.user.id
    });
    return res.status(201).json({ success: true, message: 'Dokumen anggota berhasil diunggah.', data: docRecord });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function downloadDocument(req, res) {
  try {
    const doc = await MemberDocument.findByPk(req.params.docId);
    if (!doc) return res.status(404).json({ success: false, message: 'Dokumen tidak ditemukan.' });
    const fullPath = path.join(env.storage.rootPath, doc.stored_path);
    if (!fs.existsSync(fullPath)) return res.status(404).json({ success: false, message: 'File fisik tidak ditemukan.' });
    return res.download(fullPath, doc.original_name);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function deleteDocument(req, res) {
  try {
    const doc = await MemberDocument.findByPk(req.params.docId);
    if (!doc) return res.status(404).json({ success: false, message: 'Dokumen tidak ditemukan.' });
    const fullPath = path.join(env.storage.rootPath, doc.stored_path);
    if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    await doc.destroy();
    return res.status(200).json({ success: true, message: `Dokumen "${doc.original_name}" berhasil dihapus permanen.` });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Gagal menghapus dokumen: ' + error.message });
  }
}

async function exportExcel(req, res) {
  try {
    const members = await Member.findAll({ order: [['registration_number', 'ASC']] });
    const rows = members.map((m, idx) => ({
      No: idx + 1,
      'Nomor Registrasi': m.registration_number,
      'Nama Lengkap': m.full_name,
      NIK: m.nik,
      'Jenis Kelamin': m.gender,
      'Tempat Lahir': m.birth_place,
      'Tanggal Lahir': m.birth_date,
      'Status Perkawinan': m.marital_status,
      'Jumlah Tanggungan': m.dependents_count,
      Kewarganegaraan: m.nationality,
      'Alamat Lengkap': m.full_address,
      'Nomor WhatsApp': m.phone_whatsapp,
      Email: m.email || '-',
      'Pendidikan Terakhir': m.last_education || '-',
      Pekerjaan: m.occupation || '-',
      Instansi: m.institution_company || '-',
      Jabatan: m.position_title || '-',
      'Nama Bank': m.bank_name || '-',
      'Nomor Rekening': m.bank_account_number || '-',
      'Atas Nama Rekening': m.bank_account_holder || '-',
      'Cabang Bank': m.bank_branch || '-',
      'Jenis Keanggotaan': m.membership_type,
      'Status Keanggotaan': m.membership_status,
      'Tanggal Bergabung': m.join_date,
      'Catatan Khusus': m.special_notes || '-'
    }));
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Data Anggota GBK');
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Disposition', 'attachment; filename="Data_Anggota_Galeri_Bung_Karno.xlsx"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    return res.send(buffer);
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Gagal mengekspor Excel: ' + error.message });
  }
}

async function importExcel(req, res) {
  if (!req.file) return res.status(400).json({ success: false, message: 'File Excel (.xlsx) wajib diunggah.' });
  const t = await sequelize.transaction();
  try {
    const workbook = XLSX.readFile(req.file.path);
    const records = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);
    let importedCount = 0;
    let skippedCount = 0;

    for (const row of records) {
      const nik = String(row['NIK'] || '').trim();
      const fullName = String(row['Nama Lengkap'] || '').trim();
      if (!nik || !fullName || !/^\d{16}$/.test(nik)) { skippedCount++; continue; }
      const exists = await Member.findOne({ where: { nik }, transaction: t });
      if (exists) { skippedCount++; continue; }

      const regNum = await generateRegistrationNumber();
      await Member.create({
        registration_number: regNum,
        full_name: fullName,
        nik,
        gender: String(row['Jenis Kelamin'] || 'LAKI-LAKI').toUpperCase() === 'PEREMPUAN' ? 'PEREMPUAN' : 'LAKI-LAKI',
        birth_place: String(row['Tempat Lahir'] || '-'),
        birth_date: row['Tanggal Lahir'] || '1990-01-01',
        marital_status: ['BELUM KAWIN', 'KAWIN', 'CERAI HIDUP', 'CERAI MATI'].includes(String(row['Status Perkawinan'] || '').toUpperCase()) ? String(row['Status Perkawinan']).toUpperCase() : 'BELUM KAWIN',
        dependents_count: parseInt(row['Jumlah Tanggungan'], 10) || 0,
        nationality: String(row['Kewarganegaraan'] || 'Indonesia'),
        full_address: String(row['Alamat Lengkap'] || '-'),
        phone_whatsapp: String(row['Nomor WhatsApp'] || '-'),
        email: row['Email'] && row['Email'] !== '-' ? String(row['Email']) : null,
        last_education: row['Pendidikan Terakhir'] && row['Pendidikan Terakhir'] !== '-' ? String(row['Pendidikan Terakhir']) : null,
        occupation: row['Pekerjaan'] && row['Pekerjaan'] !== '-' ? String(row['Pekerjaan']) : null,
        institution_company: row['Instansi'] && row['Instansi'] !== '-' ? String(row['Instansi']) : null,
        position_title: row['Jabatan'] && row['Jabatan'] !== '-' ? String(row['Jabatan']) : null,
        bank_name: row['Nama Bank'] && row['Nama Bank'] !== '-' ? String(row['Nama Bank']) : null,
        bank_account_number: row['Nomor Rekening'] && row['Nomor Rekening'] !== '-' ? String(row['Nomor Rekening']) : null,
        bank_account_holder: row['Atas Nama Rekening'] && row['Atas Nama Rekening'] !== '-' ? String(row['Atas Nama Rekening']) : null,
        bank_branch: row['Cabang Bank'] && row['Cabang Bank'] !== '-' ? String(row['Cabang Bank']) : null,
        membership_type: 'BIASA',
        membership_status: 'AKTIF',
        join_date: row['Tanggal Bergabung'] || new Date().toISOString().split('T')[0],
        special_notes: row['Catatan Khusus'] && row['Catatan Khusus'] !== '-' ? String(row['Catatan Khusus']) : null,
        created_by: req.user.id
      }, { transaction: t });
      importedCount++;
    }
    await t.commit();
    if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    return res.status(200).json({ success: true, message: `Impor selesai: ${importedCount} anggota ditambahkan, ${skippedCount} baris dilewati.` });
  } catch (error) {
    await t.rollback();
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    return res.status(500).json({ success: false, message: 'Gagal mengimpor Excel: ' + error.message });
  }
}

module.exports = {
  getNextNumber, listMembers, getMemberById, createMember, updateMember,
  deleteMember, getMemberPhoto, uploadDocument, downloadDocument, deleteDocument,
  exportExcel, importExcel
};
