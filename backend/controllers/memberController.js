const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');
const { Op } = require('sequelize');
const env = require('../config/environment');
const { sequelize, Member, MemberDocument, AuditLog, User } = require('../models');

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  return forwarded ? String(forwarded).split(',')[0].trim() : req.ip || 'unknown';
}

/**
 * Generator Nomor Registrasi Otomatis: GBK-2026-0001
 */
async function generateNextRegistrationNumber(prefix = 'GBK', year = new Date().getFullYear()) {
  const pattern = prefix + '-' + year + '-%';
  const latest = await Member.findOne({
    where: { registration_number: { [Op.like]: pattern } },
    order: [['registration_number', 'DESC']],
    attributes: ['registration_number'],
  });

  let nextSeq = 1;
  if (latest && latest.registration_number) {
    const parts = latest.registration_number.split('-');
    const lastNum = parseInt(parts[parts.length - 1], 10);
    if (!Number.isNaN(lastNum)) nextSeq = lastNum + 1;
  }

  return prefix + '-' + year + '-' + String(nextSeq).padStart(4, '0');
}

/**
 * GET /api/members/next-number
 */
async function getNextRegistrationNumber(req, res, next) {
  try {
    const prefix = String(req.query.prefix || 'GBK').toUpperCase().replace(/[^A-Z0-9]/g, '') || 'GBK';
    const year = parseInt(req.query.year, 10) || new Date().getFullYear();
    const nextNumber = await generateNextRegistrationNumber(prefix, year);
    return res.status(200).json({ success: true, registration_number: nextNumber });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/members (Pencarian, Filter Status/Jenis/Tanggal, & Pagination)
 */
async function listMembers(req, res, next) {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    const offset = (page - 1) * limit;

    const search = String(req.query.search || '').trim();
    const status = String(req.query.status || '').trim();
    const membershipType = String(req.query.membership_type || '').trim();
    const dateFrom = String(req.query.date_from || '').trim();
    const dateTo = String(req.query.date_to || '').trim();

    const where = {};
    if (search) {
      where[Op.or] = [
        { full_name: { [Op.like]: '%' + search + '%' } },
        { registration_number: { [Op.like]: '%' + search + '%' } },
        { nik: { [Op.like]: '%' + search + '%' } },
        { phone_whatsapp: { [Op.like]: '%' + search + '%' } },
      ];
    }
    if (status) where.status = status;
    if (membershipType) where.membership_type = membershipType;
    if (dateFrom && dateTo) {
      where.joined_date = { [Op.between]: [dateFrom, dateTo] };
    } else if (dateFrom) {
      where.joined_date = { [Op.gte]: dateFrom };
    } else if (dateTo) {
      where.joined_date = { [Op.lte]: dateTo };
    }

    const { count, rows } = await Member.findAndCountAll({
      where,
      limit,
      offset,
      order: [['createdAt', 'DESC']],
    });

    return res.status(200).json({
      success: true,
      data: rows,
      pagination: {
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit) || 1,
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/members/:id (Detail Anggota + Dokumen Pendukung + Riwayat Perubahan)
 */
async function getMemberDetail(req, res, next) {
  try {
    const member = await Member.findByPk(req.params.id, {
      include: [
        { model: MemberDocument, as: 'documents', order: [['createdAt', 'DESC']] },
        { model: User, as: 'creator', attributes: ['id', 'username', 'full_name'] },
      ],
    });

    if (!member) {
      return res.status(404).json({ success: false, message: 'Data anggota tidak ditemukan.' });
    }

    const history = await AuditLog.findAll({
      where: { module: 'members', target_id: member.id },
      order: [['createdAt', 'DESC']],
      limit: 20,
      include: [{ model: User, as: 'user', attributes: ['id', 'username', 'full_name'] }],
    });

    return res.status(200).json({
      success: true,
      data: member,
      history,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/members (Tambah Anggota + Cek Duplikasi NIK & No Registrasi + Upload Pas Foto 3x4)
 */
async function createMember(req, res, next) {
  try {
    const nik = String(req.body.nik || '').trim();
    const existingNik = await Member.findOne({ where: { nik } });
    if (existingNik) {
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(409).json({
        success: false,
        message: 'NIK ' + nik + ' sudah terdaftar atas nama ' + existingNik.full_name + ' (' + existingNik.registration_number + ').',
      });
    }

    let regNumber = String(req.body.registration_number || '').trim().toUpperCase();
    if (!regNumber) {
      regNumber = await generateNextRegistrationNumber('GBK', new Date().getFullYear());
    } else {
      const existingReg = await Member.findOne({ where: { registration_number: regNumber } });
      if (existingReg) {
        if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        return res.status(409).json({
          success: false,
          message: 'Nomor registrasi ' + regNumber + ' sudah digunakan.',
        });
      }
    }

    const photoPath = req.file ? path.join('photos', req.file.filename).replace(/\\/g, '/') : null;

    const newMember = await Member.create({
      registration_number: regNumber,
      full_name: String(req.body.full_name).trim(),
      nik,
      gender: req.body.gender,
      birth_place: String(req.body.birth_place).trim(),
      birth_date: req.body.birth_date,
      marital_status: req.body.marital_status || 'Belum Kawin',
      dependents_count: parseInt(req.body.dependents_count, 10) || 0,
      nationality: String(req.body.nationality || 'Indonesia').trim(),
      address: String(req.body.address).trim(),
      phone_whatsapp: String(req.body.phone_whatsapp).trim(),
      email: req.body.email ? String(req.body.email).trim().toLowerCase() : null,
      last_education: req.body.last_education || null,
      profession: req.body.profession || null,
      institution: req.body.institution || null,
      position: req.body.position || null,
      bank_name: req.body.bank_name || null,
      bank_account_number: req.body.bank_account_number || null,
      bank_account_holder: req.body.bank_account_holder || null,
      bank_branch: req.body.bank_branch || null,
      membership_type: req.body.membership_type || 'Anggota Biasa',
      status: req.body.status || 'active',
      joined_date: req.body.joined_date,
      special_notes: req.body.special_notes || null,
      photo_path: photoPath,
      created_by: req.user.id,
    });

    await AuditLog.create({
      user_id: req.user.id,
      action: 'CREATE_MEMBER',
      module: 'members',
      target_id: newMember.id,
      description: 'Mendaftarkan anggota baru: ' + newMember.full_name + ' (' + newMember.registration_number + ')',
      ip_address: getClientIp(req),
    });

    return res.status(201).json({
      success: true,
      message: 'Anggota ' + newMember.full_name + ' (' + newMember.registration_number + ') berhasil didaftarkan.',
      data: newMember,
    });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    return next(error);
  }
}

/**
 * PUT /api/members/:id (Edit Data Anggota)
 */
async function updateMember(req, res, next) {
  try {
    const member = await Member.findByPk(req.params.id);
    if (!member) {
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(404).json({ success: false, message: 'Data anggota tidak ditemukan.' });
    }

    const nik = String(req.body.nik || '').trim();
    const duplicateNik = await Member.findOne({
      where: { nik, id: { [Op.ne]: member.id } },
    });
    if (duplicateNik) {
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(409).json({
        success: false,
        message: 'NIK ' + nik + ' sudah terdaftar pada anggota lain (' + duplicateNik.full_name + ').',
      });
    }

    const regNumber = String(req.body.registration_number || member.registration_number).trim().toUpperCase();
    const duplicateReg = await Member.findOne({
      where: { registration_number: regNumber, id: { [Op.ne]: member.id } },
    });
    if (duplicateReg) {
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(409).json({
        success: false,
        message: 'Nomor registrasi ' + regNumber + ' sudah dipakai anggota lain.',
      });
    }

    let photoPath = member.photo_path;
    if (req.file) {
      if (member.photo_path) {
        const oldFull = path.join(env.storage.basePath, member.photo_path);
        if (fs.existsSync(oldFull)) fs.unlinkSync(oldFull);
      }
      photoPath = path.join('photos', req.file.filename).replace(/\\/g, '/');
    }

    await member.update({
      registration_number: regNumber,
      full_name: String(req.body.full_name).trim(),
      nik,
      gender: req.body.gender,
      birth_place: String(req.body.birth_place).trim(),
      birth_date: req.body.birth_date,
      marital_status: req.body.marital_status || member.marital_status,
      dependents_count: parseInt(req.body.dependents_count, 10) || 0,
      nationality: String(req.body.nationality || 'Indonesia').trim(),
      address: String(req.body.address).trim(),
      phone_whatsapp: String(req.body.phone_whatsapp).trim(),
      email: req.body.email ? String(req.body.email).trim().toLowerCase() : null,
      last_education: req.body.last_education || null,
      profession: req.body.profession || null,
      institution: req.body.institution || null,
      position: req.body.position || null,
      bank_name: req.body.bank_name || null,
      bank_account_number: req.body.bank_account_number || null,
      bank_account_holder: req.body.bank_account_holder || null,
      bank_branch: req.body.bank_branch || null,
      membership_type: req.body.membership_type || member.membership_type,
      status: req.body.status || member.status,
      joined_date: req.body.joined_date,
      special_notes: req.body.special_notes || null,
      photo_path: photoPath,
    });

    await AuditLog.create({
      user_id: req.user.id,
      action: 'UPDATE_MEMBER',
      module: 'members',
      target_id: member.id,
      description: 'Memperbarui data anggota: ' + member.full_name + ' (' + member.registration_number + ')',
      ip_address: getClientIp(req),
    });

    return res.status(200).json({
      success: true,
      message: 'Data anggota berhasil diperbarui.',
      data: member,
    });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    return next(error);
  }
}

/**
 * DELETE /api/members/:id (Hapus Anggota)
 */
async function deleteMember(req, res, next) {
  try {
    const member = await Member.findByPk(req.params.id, {
      include: [{ model: MemberDocument, as: 'documents' }],
    });
    if (!member) {
      return res.status(404).json({ success: false, message: 'Data anggota tidak ditemukan.' });
    }

    // Hapus file foto & dokumen dari storage
    if (member.photo_path) {
      const p = path.join(env.storage.basePath, member.photo_path);
      if (fs.existsSync(p)) fs.unlinkSync(p);
    }
    if (member.documents && member.documents.length > 0) {
      member.documents.forEach((doc) => {
        const dp = path.join(env.storage.basePath, doc.file_path);
        if (fs.existsSync(dp)) fs.unlinkSync(dp);
      });
    }

    const label = member.full_name + ' (' + member.registration_number + ')';
    const memberId = member.id;
    await member.destroy();

    await AuditLog.create({
      user_id: req.user.id,
      action: 'DELETE_MEMBER',
      module: 'members',
      target_id: memberId,
      description: 'Menghapus data anggota: ' + label,
      ip_address: getClientIp(req),
    });

    return res.status(200).json({ success: true, message: 'Data anggota ' + label + ' berhasil dihapus.' });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/members/:id/photo (Menyajikan Pas Foto 3x4 dari storage terlindungi)
 */
async function getMemberPhoto(req, res, next) {
  try {
    const member = await Member.findByPk(req.params.id, { attributes: ['id', 'photo_path'] });
    if (!member || !member.photo_path) {
      return res.status(404).json({ success: false, message: 'Pas foto tidak tersedia.' });
    }
    const fullPath = path.join(env.storage.basePath, member.photo_path);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ success: false, message: 'Berkas pas foto tidak ditemukan di server.' });
    }
    return res.sendFile(fullPath);
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/members/:id/documents (Unggah Dokumen Pendukung Anggota)
 */
async function uploadDocumentForMember(req, res, next) {
  try {
    const member = await Member.findByPk(req.params.id);
    if (!member) {
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(404).json({ success: false, message: 'Anggota tidak ditemukan.' });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Pilih berkas dokumen terlebih dahulu.' });
    }

    const relPath = path.join('documents', req.file.filename).replace(/\\/g, '/');
    const doc = await MemberDocument.create({
      member_id: member.id,
      document_type: req.body.document_type || 'Dokumen Pendukung Lainnya',
      title: String(req.body.title || req.file.originalname).trim(),
      file_name: req.file.originalname,
      file_path: relPath,
      mime_type: req.file.mimetype,
      file_size: req.file.size,
      uploaded_by: req.user.id,
    });

    await AuditLog.create({
      user_id: req.user.id,
      action: 'UPLOAD_MEMBER_DOCUMENT',
      module: 'members',
      target_id: member.id,
      description: 'Mengunggah dokumen (' + doc.document_type + ': ' + doc.title + ') untuk ' + member.full_name,
      ip_address: getClientIp(req),
    });

    return res.status(201).json({
      success: true,
      message: 'Dokumen pendukung berhasil diunggah.',
      data: doc,
    });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    return next(error);
  }
}

/**
 * GET /api/members/:id/documents/:docId/download (Unduh Dokumen Terproteksi JWT)
 */
async function downloadMemberDocument(req, res, next) {
  try {
    const doc = await MemberDocument.findOne({
      where: { id: req.params.docId, member_id: req.params.id },
    });
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Dokumen tidak ditemukan.' });
    }
    const fullPath = path.join(env.storage.basePath, doc.file_path);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ success: false, message: 'File fisik tidak ditemukan di penyimpanan.' });
    }
    return res.download(fullPath, doc.file_name);
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/members/export/excel (Ekspor seluruh data anggota terfilter ke .xlsx)
 */
async function exportMembersExcel(req, res, next) {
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
      'Alamat Lengkap': m.address,
      'Nomor WhatsApp': m.phone_whatsapp,
      Email: m.email || '',
      'Pendidikan Terakhir': m.last_education || '',
      Profesi: m.profession || '',
      Instansi: m.institution || '',
      Jabatan: m.position || '',
      'Nama Bank': m.bank_name || '',
      'Nomor Rekening': m.bank_account_number || '',
      'Atas Nama Rekening': m.bank_account_holder || '',
      'Cabang Bank': m.bank_branch || '',
      'Jenis Keanggotaan': m.membership_type,
      'Status Keanggotaan': m.status,
      'Tanggal Bergabung': m.joined_date,
      'Catatan Khusus': m.special_notes || '',
    }));

    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(rows.length ? rows : [{
      'Nomor Registrasi': 'GBK-2026-0001',
      'Nama Lengkap': '',
      NIK: '',
      'Jenis Kelamin': 'Laki-laki',
      'Tempat Lahir': '',
      'Tanggal Lahir': '1990-01-01',
      'Status Perkawinan': 'Belum Kawin',
      'Jumlah Tanggungan': 0,
      Kewarganegaraan: 'Indonesia',
      'Alamat Lengkap': '',
      'Nomor WhatsApp': '',
      Email: '',
      'Pendidikan Terakhir': '',
      Profesi: '',
      Instansi: '',
      Jabatan: '',
      'Nama Bank': '',
      'Nomor Rekening': '',
      'Atas Nama Rekening': '',
      'Cabang Bank': '',
      'Jenis Keanggotaan': 'Anggota Biasa',
      'Status Keanggotaan': 'active',
      'Tanggal Bergabung': new Date().toISOString().slice(0, 10),
      'Catatan Khusus': '',
    }]);

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Data Anggota GBK');
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    await AuditLog.create({
      user_id: req.user.id,
      action: 'EXPORT_MEMBERS_EXCEL',
      module: 'members',
      description: 'Mengekspor ' + members.length + ' data anggota ke Excel (.xlsx)',
      ip_address: getClientIp(req),
    });

    res.setHeader('Content-Disposition', 'attachment; filename="Data_Anggota_GBK_' + new Date().toISOString().slice(0, 10) + '.xlsx"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    return res.send(buffer);
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/members/import/excel (Impor Massal Anggota dari Excel dengan Validasi Anti-Duplikasi)
 */
async function importMembersExcel(req, res, next) {
  const t = await sequelize.transaction();
  try {
    if (!req.file) {
      await t.rollback();
      return res.status(400).json({ success: false, message: 'Silakan unggah file Excel (.xlsx).' });
    }

    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const records = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: '' });

    if (!records.length) {
      await t.rollback();
      return res.status(400).json({ success: false, message: 'Lembar kerja Excel kosong.' });
    }

    let importedCount = 0;
    const skippedRows = [];

    for (let i = 0; i < records.length; i++) {
      const row = records[i];
      const fullName = String(row['Nama Lengkap'] || row.full_name || '').trim();
      const nik = String(row['NIK'] || row.nik || '').replace(/\D/g, '');

      if (!fullName || nik.length !== 16) {
        skippedRows.push({ row: i + 2, reason: 'Nama kosong atau NIK tidak 16 digit' });
        continue;
      }

      const exists = await Member.findOne({ where: { nik }, transaction: t });
      if (exists) {
        skippedRows.push({ row: i + 2, reason: 'NIK ' + nik + ' sudah terdaftar' });
        continue;
      }

      let regNum = String(row['Nomor Registrasi'] || row.registration_number || '').trim().toUpperCase();
      if (!regNum || (await Member.findOne({ where: { registration_number: regNum }, transaction: t }))) {
        regNum = await generateNextRegistrationNumber('GBK', new Date().getFullYear());
      }

      await Member.create({
        registration_number: regNum,
        full_name: fullName,
        nik,
        gender: String(row['Jenis Kelamin'] || '').includes('Perempuan') ? 'Perempuan' : 'Laki-laki',
        birth_place: String(row['Tempat Lahir'] || 'Indonesia').trim(),
        birth_date: String(row['Tanggal Lahir'] || '1990-01-01').slice(0, 10),
        marital_status: ['Belum Kawin', 'Kawin', 'Cerai Hidup', 'Cerai Mati'].includes(row['Status Perkawinan'])
          ? row['Status Perkawinan']
          : 'Belum Kawin',
        dependents_count: parseInt(row['Jumlah Tanggungan'], 10) || 0,
        nationality: String(row['Kewarganegaraan'] || 'Indonesia').trim(),
        address: String(row['Alamat Lengkap'] || '-').trim(),
        phone_whatsapp: String(row['Nomor WhatsApp'] || '-').trim(),
        email: row['Email'] ? String(row['Email']).trim().toLowerCase() : null,
        last_education: row['Pendidikan Terakhir'] || null,
        profession: row['Profesi'] || null,
        institution: row['Instansi'] || null,
        position: row['Jabatan'] || null,
        bank_name: row['Nama Bank'] || null,
        bank_account_number: row['Nomor Rekening'] ? String(row['Nomor Rekening']) : null,
        bank_account_holder: row['Atas Nama Rekening'] || null,
        bank_branch: row['Cabang Bank'] || null,
        membership_type: ['Anggota Biasa', 'Anggota Luar Biasa', 'Anggota Kehormatan', 'Pengurus'].includes(row['Jenis Keanggotaan'])
          ? row['Jenis Keanggotaan']
          : 'Anggota Biasa',
        status: ['active', 'inactive', 'pending', 'suspended'].includes(row['Status Keanggotaan'])
          ? row['Status Keanggotaan']
          : 'active',
        joined_date: String(row['Tanggal Bergabung'] || new Date().toISOString().slice(0, 10)).slice(0, 10),
        special_notes: row['Catatan Khusus'] || null,
        created_by: req.user.id,
      }, { transaction: t });

      importedCount++;
    }

    await t.commit();

    await AuditLog.create({
      user_id: req.user.id,
      action: 'IMPORT_MEMBERS_EXCEL',
      module: 'members',
      description: 'Mengimpor ' + importedCount + ' anggota dari Excel (' + skippedRows.length + ' baris dilewati).',
      ip_address: getClientIp(req),
    });

    return res.status(200).json({
      success: true,
      message: 'Impor selesai: ' + importedCount + ' anggota berhasil disimpan, ' + skippedRows.length + ' baris dilewati.',
      importedCount,
      skippedRows,
    });
  } catch (error) {
    await t.rollback();
    return next(error);
  }
}

module.exports = {
  getNextRegistrationNumber,
  listMembers,
  getMemberDetail,
  createMember,
  updateMember,
  deleteMember,
  getMemberPhoto,
  uploadDocumentForMember,
  downloadMemberDocument,
  exportMembersExcel,
  importMembersExcel,
};
