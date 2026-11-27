const path = require('path');
const fs = require('fs');
const { Op } = require('sequelize');
const env = require('../config/environment');
const { DocumentCategory, ArchiveDocument, User } = require('../models');

const DEFAULT_CATEGORIES = [
  { code: 'SK', name: 'Surat Keputusan (SK)', description: 'SK Pengangkatan, Penetapan, dan Kebijakan Resmi' },
  { code: 'AD_ART', name: 'AD / ART & Legalitas', description: 'Anggaran Dasar, Anggaran Rumah Tangga, Akta & Legalitas' },
  { code: 'NOTULEN', name: 'Notulen Rapat', description: 'Risalah dan Notulensi Rapat Pengurus / Musyawarah' },
  { code: 'PROPOSAL', name: 'Proposal & TOR Kegiatan', description: 'Proposal Program Kerja, Kerangka Acuan Kerja & Kerjasama' },
  { code: 'LAPORAN', name: 'Laporan Pertanggungjawaban', description: 'LPJ Kegiatan, Laporan Tahunan & Evaluasi Program' },
  { code: 'PERATURAN', name: 'SOP & Pedoman Organisasi', description: 'Standar Operasional Prosedur & Tata Tertib' },
  { code: 'LAINNYA', name: 'Dokumen Arsip Lainnya', description: 'Dokumen pendukung kelembagaan lainnya' }
];

async function ensureDefaultCategories() {
  const count = await DocumentCategory.count();
  if (count === 0) {
    await DocumentCategory.bulkCreate(DEFAULT_CATEGORIES);
  }
}

function getAllowedAccessLevels(roleCode) {
  if (roleCode === 'SUPER_ADMIN' || roleCode === 'KETUA' || roleCode === 'SEKRETARIS') {
    return ['PUBLIC', 'MEMBER', 'MANAGEMENT', 'CONFIDENTIAL'];
  }
  if (roleCode === 'BENDAHARA' || roleCode === 'OPERATOR') {
    return ['PUBLIC', 'MEMBER', 'MANAGEMENT'];
  }
  return ['PUBLIC', 'MEMBER'];
}

async function listCategories(req, res) {
  try {
    await ensureDefaultCategories();
    const categories = await DocumentCategory.findAll({ order: [['name', 'ASC']] });
    return res.status(200).json({ success: true, data: categories });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
}

async function listDocuments(req, res) {
  try {
    await ensureDefaultCategories();
    const { search = '', category_id = '', year = '' } = req.query;
    const allowedLevels = getAllowedAccessLevels(req.user.role);

    const where = { access_level: { [Op.in]: allowedLevels } };
    if (category_id) where.category_id = category_id;
    if (year) where.document_year = parseInt(year, 10);
    if (search.trim()) {
      where[Op.or] = [
        { title: { [Op.like]: `%${search.trim()}%` } },
        { document_number: { [Op.like]: `%${search.trim()}%` } },
        { description: { [Op.like]: `%${search.trim()}%` } }
      ];
    }

    const docs = await ArchiveDocument.findAll({
      where,
      order: [['document_date', 'DESC'], ['created_at', 'DESC']],
      include: [
        { model: DocumentCategory, as: 'category', attributes: ['id', 'code', 'name'] },
        { model: User, as: 'uploader', attributes: ['id', 'full_name'] }
      ]
    });

    return res.status(200).json({ success: true, data: docs });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
}

async function uploadArchiveDocument(req, res) {
  try {
    const { category_id, document_number, title, document_date, access_level, description } = req.body;
    if (!category_id || !title || !document_date) {
      return res.status(422).json({ success: false, message: 'Kategori, judul dokumen, dan tanggal dokumen wajib diisi.' });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'File dokumen wajib diunggah.' });
    }

    const level = access_level || 'MANAGEMENT';
    const allowedLevels = getAllowedAccessLevels(req.user.role);
    if (!allowedLevels.includes(level)) {
      if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(403).json({ success: false, message: 'Anda tidak memiliki hak akses untuk menetapkan tingkat kerahasiaan tersebut.' });
    }

    const docYear = new Date(document_date).getFullYear() || new Date().getFullYear();
    const record = await ArchiveDocument.create({
      category_id,
      document_number: document_number ? document_number.trim() : null,
      title: title.trim(),
      document_date,
      document_year: docYear,
      access_level: level,
      description: description || null,
      file_path: `documents/${req.file.filename}`,
      original_file_name: req.file.originalname,
      mime_type: req.file.mimetype,
      file_size: req.file.size,
      uploaded_by: req.user.id
    });

    return res.status(201).json({ success: true, message: `Dokumen "${record.title}" berhasil diarsipkan.`, data: record });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
}

async function downloadArchiveDocument(req, res) {
  try {
    const doc = await ArchiveDocument.findByPk(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Dokumen arsip tidak ditemukan.' });

    const allowedLevels = getAllowedAccessLevels(req.user.role);
    if (!allowedLevels.includes(doc.access_level)) {
      return res.status(403).json({ success: false, message: 'Akses ditolak: Dokumen ini bersifat terbatas/rahasia.' });
    }

    const fullPath = path.join(env.storage.rootPath, doc.file_path);
    if (!fs.existsSync(fullPath)) return res.status(404).json({ success: false, message: 'File fisik tidak ditemukan.' });

    return res.download(fullPath, doc.original_file_name);
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
}

async function deleteArchiveDocument(req, res) {
  try {
    const doc = await ArchiveDocument.findByPk(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Dokumen arsip tidak ditemukan.' });

    const fullPath = path.join(env.storage.rootPath, doc.file_path);
    if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);

    await doc.destroy();
    return res.status(200).json({ success: true, message: `Arsip "${doc.title}" berhasil dihapus permanen.` });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
}

module.exports = {
  listCategories, listDocuments, uploadArchiveDocument, downloadArchiveDocument, deleteArchiveDocument
};
