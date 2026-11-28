const fs = require('fs');
const path = require('path');
const { Op } = require('sequelize');
const env = require('../config/environment');
const { LetterIn, LetterOut, Disposition, Document, AuditLog, User } = require('../models');

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  return forwarded ? String(forwarded).split(',')[0].trim() : req.ip || 'unknown';
}

function toRomanMonth(monthIndexZeroBased) {
  const romans = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  return romans[monthIndexZeroBased] || 'I';
}

/**
 * Generator Nomor Surat Keluar Otomatis: 001/GBK/XI/2026
 */
async function generateNextLetterOutNumber(dateStr) {
  const dt = dateStr ? new Date(dateStr) : new Date();
  const year = dt.getFullYear();
  const romanMonth = toRomanMonth(dt.getMonth());
  const suffix = '/GBK/' + romanMonth + '/' + year;

  const latest = await LetterOut.findOne({
    where: { letter_number: { [Op.like]: '%/GBK/%/' + year } },
    order: [['createdAt', 'DESC']],
  });

  let nextSeq = 1;
  if (latest && latest.letter_number) {
    const firstPart = parseInt(latest.letter_number.split('/')[0], 10);
    if (!Number.isNaN(firstPart)) nextSeq = firstPart + 1;
  }

  return String(nextSeq).padStart(3, '0') + suffix;
}

// ==========================================
// A. SURAT MASUK (LETTERS IN)
// ==========================================

async function listLettersIn(req, res, next) {
  try {
    const search = String(req.query.search || '').trim();
    const status = String(req.query.status || '').trim();
    const dateFrom = String(req.query.date_from || '').trim();
    const dateTo = String(req.query.date_to || '').trim();

    const where = {};
    if (search) {
      where[Op.or] = [
        { letter_number: { [Op.like]: '%' + search + '%' } },
        { sender: { [Op.like]: '%' + search + '%' } },
        { subject: { [Op.like]: '%' + search + '%' } },
      ];
    }
    if (status) where.status = status;
    if (dateFrom && dateTo) where.letter_date = { [Op.between]: [dateFrom, dateTo] };
    else if (dateFrom) where.letter_date = { [Op.gte]: dateFrom };
    else if (dateTo) where.letter_date = { [Op.lte]: dateTo };

    const rows = await LetterIn.findAll({
      where,
      order: [['received_date', 'DESC'], ['createdAt', 'DESC']],
      include: [
        { model: Disposition, as: 'dispositions' },
        { model: User, as: 'creator', attributes: ['id', 'full_name'] },
      ],
    });

    return res.status(200).json({ success: true, total: rows.length, data: rows });
  } catch (error) {
    return next(error);
  }
}

async function createLetterIn(req, res, next) {
  try {
    const letterNumber = String(req.body.letter_number || '').trim();
    const sender = String(req.body.sender || '').trim();
    const subject = String(req.body.subject || '').trim();
    const letterDate = req.body.letter_date;
    const receivedDate = req.body.received_date || new Date().toISOString().slice(0, 10);

    if (!letterNumber || !sender || !subject || !letterDate) {
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(422).json({ success: false, message: 'Nomor surat, tanggal surat, pengirim, dan perihal wajib diisi.' });
    }

    const attachmentPath = req.file ? path.join('letters', req.file.filename).replace(/\\/g, '/') : null;
    const attachmentName = req.file ? req.file.originalname : null;

    const created = await LetterIn.create({
      letter_number: letterNumber,
      letter_date: letterDate,
      received_date: receivedDate,
      sender,
      subject,
      disposition_target: req.body.disposition_target || null,
      notes: req.body.notes || null,
      attachment_name: attachmentName,
      attachment_path: attachmentPath,
      status: req.body.status || 'baru',
      created_by: req.user.id,
    });

    await AuditLog.create({
      user_id: req.user.id,
      action: 'CREATE_LETTER_IN',
      module: 'administration',
      target_id: created.id,
      description: 'Mencatat surat masuk: ' + created.letter_number + ' dari ' + created.sender,
      ip_address: getClientIp(req),
    });

    return res.status(201).json({ success: true, message: 'Surat masuk berhasil dicatat.', data: created });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    return next(error);
  }
}

async function updateLetterIn(req, res, next) {
  try {
    const item = await LetterIn.findByPk(req.params.id);
    if (!item) {
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(404).json({ success: false, message: 'Surat masuk tidak ditemukan.' });
    }

    let attachmentPath = item.attachment_path;
    let attachmentName = item.attachment_name;
    if (req.file) {
      if (item.attachment_path) {
        const old = path.join(env.storage.basePath, item.attachment_path);
        if (fs.existsSync(old)) fs.unlinkSync(old);
      }
      attachmentPath = path.join('letters', req.file.filename).replace(/\\/g, '/');
      attachmentName = req.file.originalname;
    }

    await item.update({
      letter_number: req.body.letter_number ? String(req.body.letter_number).trim() : item.letter_number,
      letter_date: req.body.letter_date || item.letter_date,
      received_date: req.body.received_date || item.received_date,
      sender: req.body.sender ? String(req.body.sender).trim() : item.sender,
      subject: req.body.subject ? String(req.body.subject).trim() : item.subject,
      disposition_target: req.body.disposition_target !== undefined ? (req.body.disposition_target || null) : item.disposition_target,
      notes: req.body.notes !== undefined ? (req.body.notes || null) : item.notes,
      attachment_name: attachmentName,
      attachment_path: attachmentPath,
      status: req.body.status || item.status,
    });

    await AuditLog.create({
      user_id: req.user.id,
      action: 'UPDATE_LETTER_IN',
      module: 'administration',
      target_id: item.id,
      description: 'Memperbarui surat masuk: ' + item.letter_number,
      ip_address: getClientIp(req),
    });

    return res.status(200).json({ success: true, message: 'Surat masuk berhasil diperbarui.', data: item });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    return next(error);
  }
}

async function deleteLetterIn(req, res, next) {
  try {
    const item = await LetterIn.findByPk(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Surat masuk tidak ditemukan.' });

    if (item.attachment_path) {
      const full = path.join(env.storage.basePath, item.attachment_path);
      if (fs.existsSync(full)) fs.unlinkSync(full);
    }

    const label = item.letter_number;
    const id = item.id;
    await item.destroy();

    await AuditLog.create({
      user_id: req.user.id,
      action: 'DELETE_LETTER_IN',
      module: 'administration',
      target_id: id,
      description: 'Menghapus surat masuk: ' + label,
      ip_address: getClientIp(req),
    });

    return res.status(200).json({ success: true, message: 'Surat masuk ' + label + ' berhasil dihapus.' });
  } catch (error) {
    return next(error);
  }
}

async function downloadLetterInAttachment(req, res, next) {
  try {
    const item = await LetterIn.findByPk(req.params.id);
    if (!item || !item.attachment_path) return res.status(404).json({ success: false, message: 'Lampiran surat tidak tersedia.' });
    const fullPath = path.join(env.storage.basePath, item.attachment_path);
    if (!fs.existsSync(fullPath)) return res.status(404).json({ success: false, message: 'File lampiran tidak ditemukan.' });
    return res.download(fullPath, item.attachment_name || path.basename(fullPath));
  } catch (error) {
    return next(error);
  }
}

// ==========================================
// B. SURAT KELUAR (LETTERS OUT + KOP RESMI)
// ==========================================

async function getNextLetterOutNo(req, res, next) {
  try {
    const nextNo = await generateNextLetterOutNumber(req.query.date);
    return res.status(200).json({ success: true, letter_number: nextNo });
  } catch (error) {
    return next(error);
  }
}

async function listLettersOut(req, res, next) {
  try {
    const search = String(req.query.search || '').trim();
    const status = String(req.query.status || '').trim();
    const dateFrom = String(req.query.date_from || '').trim();
    const dateTo = String(req.query.date_to || '').trim();

    const where = {};
    if (search) {
      where[Op.or] = [
        { letter_number: { [Op.like]: '%' + search + '%' } },
        { recipient: { [Op.like]: '%' + search + '%' } },
        { subject: { [Op.like]: '%' + search + '%' } },
      ];
    }
    if (status) where.status = status;
    if (dateFrom && dateTo) where.letter_date = { [Op.between]: [dateFrom, dateTo] };
    else if (dateFrom) where.letter_date = { [Op.gte]: dateFrom };
    else if (dateTo) where.letter_date = { [Op.lte]: dateTo };

    const rows = await LetterOut.findAll({
      where,
      order: [['letter_date', 'DESC'], ['createdAt', 'DESC']],
      include: [{ model: User, as: 'creator', attributes: ['id', 'full_name'] }],
    });

    return res.status(200).json({ success: true, total: rows.length, data: rows });
  } catch (error) {
    return next(error);
  }
}

async function createLetterOut(req, res, next) {
  try {
    const letterDate = req.body.letter_date || new Date().toISOString().slice(0, 10);
    const recipient = String(req.body.recipient || '').trim();
    const subject = String(req.body.subject || '').trim();
    const content = String(req.body.content || '').trim();
    const personInCharge = String(req.body.person_in_charge || '').trim();

    if (!recipient || !subject || !content || !personInCharge) {
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(422).json({ success: false, message: 'Tujuan surat, perihal, isi surat, dan penanggung jawab wajib diisi.' });
    }

    let letterNumber = String(req.body.letter_number || '').trim();
    if (!letterNumber) {
      letterNumber = await generateNextLetterOutNumber(letterDate);
    }

    const duplicate = await LetterOut.findOne({ where: { letter_number: letterNumber } });
    if (duplicate) {
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(409).json({ success: false, message: 'Nomor surat keluar ' + letterNumber + ' sudah digunakan.' });
    }

    const attachmentPath = req.file ? path.join('letters', req.file.filename).replace(/\\/g, '/') : null;
    const attachmentName = req.file ? req.file.originalname : null;

    const created = await LetterOut.create({
      letter_number: letterNumber,
      letter_date: letterDate,
      recipient,
      subject,
      content,
      person_in_charge: personInCharge,
      signer_title: req.body.signer_title || 'Ketua Umum Galeri Bung Karno',
      attachment_name: attachmentName,
      attachment_path: attachmentPath,
      status: req.body.status || 'draft',
      created_by: req.user.id,
    });

    await AuditLog.create({
      user_id: req.user.id,
      action: 'CREATE_LETTER_OUT',
      module: 'administration',
      target_id: created.id,
      description: 'Membuat surat keluar: ' + created.letter_number + ' tujuan ' + created.recipient,
      ip_address: getClientIp(req),
    });

    return res.status(201).json({ success: true, message: 'Surat keluar berhasil dibuat.', data: created });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    return next(error);
  }
}

async function updateLetterOut(req, res, next) {
  try {
    const item = await LetterOut.findByPk(req.params.id);
    if (!item) {
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(404).json({ success: false, message: 'Surat keluar tidak ditemukan.' });
    }

    let attachmentPath = item.attachment_path;
    let attachmentName = item.attachment_name;
    if (req.file) {
      if (item.attachment_path) {
        const old = path.join(env.storage.basePath, item.attachment_path);
        if (fs.existsSync(old)) fs.unlinkSync(old);
      }
      attachmentPath = path.join('letters', req.file.filename).replace(/\\/g, '/');
      attachmentName = req.file.originalname;
    }

    await item.update({
      letter_number: req.body.letter_number ? String(req.body.letter_number).trim() : item.letter_number,
      letter_date: req.body.letter_date || item.letter_date,
      recipient: req.body.recipient ? String(req.body.recipient).trim() : item.recipient,
      subject: req.body.subject ? String(req.body.subject).trim() : item.subject,
      content: req.body.content ? String(req.body.content).trim() : item.content,
      person_in_charge: req.body.person_in_charge ? String(req.body.person_in_charge).trim() : item.person_in_charge,
      signer_title: req.body.signer_title || item.signer_title,
      attachment_name: attachmentName,
      attachment_path: attachmentPath,
      status: req.body.status || item.status,
    });

    await AuditLog.create({
      user_id: req.user.id,
      action: 'UPDATE_LETTER_OUT',
      module: 'administration',
      target_id: item.id,
      description: 'Memperbarui surat keluar: ' + item.letter_number,
      ip_address: getClientIp(req),
    });

    return res.status(200).json({ success: true, message: 'Surat keluar berhasil diperbarui.', data: item });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    return next(error);
  }
}

async function deleteLetterOut(req, res, next) {
  try {
    const item = await LetterOut.findByPk(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Surat keluar tidak ditemukan.' });

    if (item.attachment_path) {
      const full = path.join(env.storage.basePath, item.attachment_path);
      if (fs.existsSync(full)) fs.unlinkSync(full);
    }

    const label = item.letter_number;
    const id = item.id;
    await item.destroy();

    await AuditLog.create({
      user_id: req.user.id,
      action: 'DELETE_LETTER_OUT',
      module: 'administration',
      target_id: id,
      description: 'Menghapus surat keluar: ' + label,
      ip_address: getClientIp(req),
    });

    return res.status(200).json({ success: true, message: 'Surat keluar ' + label + ' berhasil dihapus.' });
  } catch (error) {
    return next(error);
  }
}

async function downloadLetterOutAttachment(req, res, next) {
  try {
    const item = await LetterOut.findByPk(req.params.id);
    if (!item || !item.attachment_path) return res.status(404).json({ success: false, message: 'Lampiran surat tidak tersedia.' });
    const fullPath = path.join(env.storage.basePath, item.attachment_path);
    if (!fs.existsSync(fullPath)) return res.status(404).json({ success: false, message: 'File lampiran tidak ditemukan.' });
    return res.download(fullPath, item.attachment_name || path.basename(fullPath));
  } catch (error) {
    return next(error);
  }
}

// ==========================================
// C. DISPOSISI SURAT (DISPOSITIONS)
// ==========================================

async function listDispositions(req, res, next) {
  try {
    const rows = await Disposition.findAll({
      order: [['createdAt', 'DESC']],
      include: [
        { model: LetterIn, as: 'letterIn', attributes: ['id', 'letter_number', 'sender', 'subject', 'letter_date'] },
        { model: User, as: 'creator', attributes: ['id', 'full_name'] },
      ],
    });
    return res.status(200).json({ success: true, total: rows.length, data: rows });
  } catch (error) {
    return next(error);
  }
}

async function createDisposition(req, res, next) {
  try {
    const letterInId = String(req.body.letter_in_id || '').trim();
    const assignedTo = String(req.body.assigned_to || '').trim();
    const instruction = String(req.body.instruction || '').trim();

    if (!letterInId || !assignedTo || !instruction) {
      return res.status(422).json({ success: false, message: 'Surat masuk, tujuan disposisi, dan isi instruksi wajib diisi.' });
    }

    const letterIn = await LetterIn.findByPk(letterInId);
    if (!letterIn) return res.status(404).json({ success: false, message: 'Surat masuk tujuan tidak ditemukan.' });

    const disp = await Disposition.create({
      letter_in_id: letterIn.id,
      assigned_to: assignedTo,
      instruction,
      due_date: req.body.due_date || null,
      notes: req.body.notes || null,
      status: req.body.status || 'belum_diproses',
      created_by: req.user.id,
    });

    await letterIn.update({
      disposition_target: assignedTo,
      status: disp.status === 'selesai' ? 'selesai' : 'didisposisi',
    });

    await AuditLog.create({
      user_id: req.user.id,
      action: 'CREATE_DISPOSITION',
      module: 'administration',
      target_id: disp.id,
      description: 'Membuat disposisi surat ' + letterIn.letter_number + ' kepada ' + assignedTo,
      ip_address: getClientIp(req),
    });

    return res.status(201).json({ success: true, message: 'Disposisi surat berhasil dibuat.', data: disp });
  } catch (error) {
    return next(error);
  }
}

async function updateDispositionStatus(req, res, next) {
  try {
    const disp = await Disposition.findByPk(req.params.id, {
      include: [{ model: LetterIn, as: 'letterIn' }],
    });
    if (!disp) return res.status(404).json({ success: false, message: 'Data disposisi tidak ditemukan.' });

    const nextStatus = req.body.status || disp.status;
    await disp.update({
      status: nextStatus,
      notes: req.body.notes !== undefined ? req.body.notes : disp.notes,
    });

    if (disp.letterIn) {
      await disp.letterIn.update({
        status: nextStatus === 'selesai' ? 'selesai' : 'diproses',
      });
    }

    return res.status(200).json({ success: true, message: 'Status tindak lanjut disposisi diperbarui.', data: disp });
  } catch (error) {
    return next(error);
  }
}

// ==========================================
// D. ARSIP DIGITAL (DOCUMENT MANAGEMENT SYSTEM)
// ==========================================

async function generateNextDocCode() {
  const year = new Date().getFullYear();
  const count = await Document.count();
  return 'ARS-GBK-' + year + '-' + String(count + 1).padStart(4, '0');
}

function canUserAccessDocument(user, doc) {
  if (!user) return false;
  if (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN') return true;
  if (doc.access_level === 'admin_only') return false;
  if (doc.access_level === 'staff_only') return ['OPERATOR', 'PENGURUS'].includes(user.role);
  return true; // public_internal
}

async function listDocuments(req, res, next) {
  try {
    const search = String(req.query.search || '').trim();
    const category = String(req.query.category || '').trim();

    const where = {};
    if (search) {
      where[Op.or] = [
        { document_code: { [Op.like]: '%' + search + '%' } },
        { title: { [Op.like]: '%' + search + '%' } },
        { tags: { [Op.like]: '%' + search + '%' } },
        { file_name: { [Op.like]: '%' + search + '%' } },
      ];
    }
    if (category) where.category = category;

    // Pembatasan hak akses berdasarkan peran
    if (req.user.role !== 'SUPER_ADMIN' && req.user.role !== 'ADMIN') {
      where.access_level = ['OPERATOR', 'PENGURUS'].includes(req.user.role)
        ? { [Op.in]: ['public_internal', 'staff_only'] }
        : 'public_internal';
    }

    const docs = await Document.findAll({
      where,
      order: [['createdAt', 'DESC']],
      include: [{ model: User, as: 'uploader', attributes: ['id', 'full_name', 'username'] }],
    });

    return res.status(200).json({ success: true, total: docs.length, data: docs });
  } catch (error) {
    return next(error);
  }
}

async function uploadDocument(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Pilih file dokumen untuk diunggah ke Arsip Digital.' });
    }

    const title = String(req.body.title || req.file.originalname).trim();
    const category = req.body.category || 'Dokumen organisasi';
    const docCode = await generateNextDocCode();
    const relPath = path.join('documents', req.file.filename).replace(/\\/g, '/');

    const doc = await Document.create({
      document_code: docCode,
      title,
      category,
      description: req.body.description || null,
      tags: req.body.tags || null,
      file_name: req.file.originalname,
      file_path: relPath,
      mime_type: req.file.mimetype,
      file_size: req.file.size,
      access_level: req.body.access_level || 'staff_only',
      status: 'active',
      uploaded_by: req.user.id,
    });

    await AuditLog.create({
      user_id: req.user.id,
      action: 'UPLOAD_ARCHIVE_DOCUMENT',
      module: 'documents',
      target_id: doc.id,
      description: 'Mengunggah arsip [' + doc.document_code + '] ' + doc.title + ' (' + doc.category + ')',
      ip_address: getClientIp(req),
    });

    return res.status(201).json({ success: true, message: 'Dokumen berhasil diarsipkan (' + docCode + ').', data: doc });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    return next(error);
  }
}

async function downloadOrPreviewDocument(req, res, next) {
  try {
    const doc = await Document.findByPk(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Dokumen arsip tidak ditemukan.' });

    if (!canUserAccessDocument(req.user, doc)) {
      return res.status(403).json({ success: false, message: 'Anda tidak memiliki hak akses untuk membuka dokumen rahasia ini.' });
    }

    const fullPath = path.join(env.storage.basePath, doc.file_path);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ success: false, message: 'Berkas fisik tidak ditemukan di penyimpanan server.' });
    }

    if (req.query.mode === 'preview') {
      res.setHeader('Content-Type', doc.mime_type);
      res.setHeader('Content-Disposition', 'inline; filename="' + doc.file_name + '"');
      return res.sendFile(fullPath);
    }

    return res.download(fullPath, doc.file_name);
  } catch (error) {
    return next(error);
  }
}

async function deleteDocument(req, res, next) {
  try {
    const doc = await Document.findByPk(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Dokumen arsip tidak ditemukan.' });

    if (!canUserAccessDocument(req.user, doc)) {
      return res.status(403).json({ success: false, message: 'Hak akses tidak mencukupi untuk menghapus dokumen ini.' });
    }

    const fullPath = path.join(env.storage.basePath, doc.file_path);
    if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);

    const label = doc.document_code + ' - ' + doc.title;
    const id = doc.id;
    await doc.destroy();

    await AuditLog.create({
      user_id: req.user.id,
      action: 'DELETE_ARCHIVE_DOCUMENT',
      module: 'documents',
      target_id: id,
      description: 'Menghapus arsip digital: ' + label,
      ip_address: getClientIp(req),
    });

    return res.status(200).json({ success: true, message: 'Arsip ' + label + ' berhasil dihapus.' });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listLettersIn,
  createLetterIn,
  updateLetterIn,
  deleteLetterIn,
  downloadLetterInAttachment,
  getNextLetterOutNo,
  listLettersOut,
  createLetterOut,
  updateLetterOut,
  deleteLetterOut,
  downloadLetterOutAttachment,
  listDispositions,
  createDisposition,
  updateDispositionStatus,
  listDocuments,
  uploadDocument,
  downloadOrPreviewDocument,
  deleteDocument,
};
