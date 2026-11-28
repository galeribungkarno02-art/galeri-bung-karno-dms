const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const env = require('../config/environment');

const photosDir = path.join(env.storage.basePath, 'photos');
const docsDir = path.join(env.storage.basePath, 'documents');
const lettersDir = path.join(env.storage.basePath, 'letters');
fs.mkdirSync(photosDir, { recursive: true });
fs.mkdirSync(docsDir, { recursive: true });
fs.mkdirSync(lettersDir, { recursive: true });

const photoStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, photosDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, 'photo_' + uuidv4() + ext);
  },
});

const documentStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, docsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, 'doc_' + uuidv4() + ext);
  },
});

const letterStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, lettersDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, 'ltr_' + uuidv4() + ext);
  },
});

const uploadMemberPhoto = multer({
  storage: photoStorage,
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.mimetype)) {
      return cb(new Error('Pas foto wajib berformat JPG, PNG, atau WEBP.'));
    }
    return cb(null, true);
  },
});

const uploadMemberDocument = multer({
  storage: documentStorage,
  limits: { fileSize: env.storage.maxFileSize },
  fileFilter: (req, file, cb) => {
    const allowed = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    if (!allowed.includes(file.mimetype)) {
      return cb(new Error('Dokumen pendukung wajib berformat PDF, JPG, atau PNG.'));
    }
    return cb(null, true);
  },
});

const uploadArchiveDocument = multer({
  storage: documentStorage,
  limits: { fileSize: 10 * 1024 * 1024 }, // Maks 10 MB untuk Arsip Digital
  fileFilter: (req, file, cb) => {
    const allowedExt = ['.pdf', '.jpg', '.jpeg', '.png', '.doc', '.docx', '.xls', '.xlsx'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowedExt.includes(ext)) {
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
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowedExt.includes(ext)) {
      return cb(new Error('Lampiran surat wajib berformat PDF, JPG, PNG, atau DOC/DOCX.'));
    }
    return cb(null, true);
  },
});

const uploadExcelImport = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!['.xlsx', '.xls', '.csv'].includes(ext)) {
      return cb(new Error('File impor wajib berformat .xlsx, .xls, atau .csv.'));
    }
    return cb(null, true);
  },
});

module.exports = {
  uploadMemberPhoto,
  uploadMemberDocument,
  uploadArchiveDocument,
  uploadLetterAttachment,
  uploadExcelImport,
};
