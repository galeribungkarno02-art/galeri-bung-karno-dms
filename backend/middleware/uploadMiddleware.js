const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const env = require('../config/environment');

const photosDir = path.join(env.storage.basePath, 'photos');
const docsDir = path.join(env.storage.basePath, 'documents');
const lettersDir = path.join(env.storage.basePath, 'letters');
const activitiesDir = path.join(env.storage.basePath, 'activities');
const financeDir = path.join(env.storage.basePath, 'finance');
fs.mkdirSync(photosDir, { recursive: true });
fs.mkdirSync(docsDir, { recursive: true });
fs.mkdirSync(lettersDir, { recursive: true });
fs.mkdirSync(activitiesDir, { recursive: true });
fs.mkdirSync(financeDir, { recursive: true });

const photoStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, photosDir),
  filename: (req, file, cb) => cb(null, 'photo_' + uuidv4() + path.extname(file.originalname).toLowerCase()),
});

const documentStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, docsDir),
  filename: (req, file, cb) => cb(null, 'doc_' + uuidv4() + path.extname(file.originalname).toLowerCase()),
});

const letterStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, lettersDir),
  filename: (req, file, cb) => cb(null, 'ltr_' + uuidv4() + path.extname(file.originalname).toLowerCase()),
});

const activityStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, activitiesDir),
  filename: (req, file, cb) => cb(null, 'act_' + uuidv4() + path.extname(file.originalname).toLowerCase()),
});

const financeStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, financeDir),
  filename: (req, file, cb) => cb(null, 'fin_' + uuidv4() + path.extname(file.originalname).toLowerCase()),
});

const uploadMemberPhoto = multer({
  storage: photoStorage,
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.mimetype)) return cb(new Error('Pas foto wajib berformat JPG, PNG, atau WEBP.'));
    return cb(null, true);
  },
});

const uploadMemberDocument = multer({
  storage: documentStorage,
  limits: { fileSize: env.storage.maxFileSize },
  fileFilter: (req, file, cb) => {
    const allowed = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    if (!allowed.includes(file.mimetype)) return cb(new Error('Dokumen pendukung wajib berformat PDF, JPG, atau PNG.'));
    return cb(null, true);
  },
});

const uploadArchiveDocument = multer({
  storage: documentStorage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedExt = ['.pdf', '.jpg', '.jpeg', '.png', '.doc', '.docx', '.xls', '.xlsx'];
    if (!allowedExt.includes(path.extname(file.originalname).toLowerCase())) {
      return cb(new Error('Format dokumen arsip harus PDF, JPG, PNG, DOC/DOCX, atau XLS/XLSX.'));
    }
    return cb(null, true);
  },
});

const uploadLetterAttachment = multer({
  storage: letterStorage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedExt = ['.pdf', '.jpg', '.jpeg', '.png', '.doc', '.docx'];
    if (!allowedExt.includes(path.extname(file.originalname).toLowerCase())) {
      return cb(new Error('Lampiran surat wajib berformat PDF, JPG, PNG, atau DOC/DOCX.'));
    }
    return cb(null, true);
  },
});

const uploadActivityMedia = multer({
  storage: activityStorage,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedExt = ['.jpg', '.jpeg', '.png', '.webp', '.pdf', '.doc', '.docx'];
    if (!allowedExt.includes(path.extname(file.originalname).toLowerCase())) {
      return cb(new Error('File dokumentasi/lampiran kegiatan harus JPG, PNG, WEBP, PDF, atau DOCX.'));
    }
    return cb(null, true);
  },
});

const uploadFinanceProof = multer({
  storage: financeStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedExt = ['.pdf', '.jpg', '.jpeg', '.png', '.webp'];
    if (!allowedExt.includes(path.extname(file.originalname).toLowerCase())) {
      return cb(new Error('Bukti transaksi wajib berformat PDF, JPG, PNG, atau WEBP.'));
    }
    return cb(null, true);
  },
});

const uploadExcelImport = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!['.xlsx', '.xls', '.csv'].includes(ext)) return cb(new Error('File impor wajib berformat .xlsx, .xls, atau .csv.'));
    return cb(null, true);
  },
});

module.exports = {
  uploadMemberPhoto,
  uploadMemberDocument,
  uploadArchiveDocument,
  uploadLetterAttachment,
  uploadActivityMedia,
  uploadFinanceProof,
  uploadExcelImport,
};
