const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const env = require('../config/environment');

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) fs.mkdirSync(dirPath, { recursive: true });
}

const avatarStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dest = path.join(env.storage.rootPath, 'avatars');
    ensureDir(dest);
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `foto_${uuidv4()}${ext}`);
  }
});

const uploadMemberPhoto = multer({
  storage: avatarStorage,
  limits: { fileSize: env.storage.maxFileSize },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.mimetype)) return cb(new Error('Format pas foto harus JPG, PNG, atau WEBP.'));
    cb(null, true);
  }
});

const documentStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dest = path.join(env.storage.rootPath, 'documents');
    ensureDir(dest);
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `doc_${uuidv4()}${ext}`);
  }
});

const uploadMemberDocument = multer({
  storage: documentStorage,
  limits: { fileSize: env.storage.maxFileSize },
  fileFilter: (req, file, cb) => {
    const allowed = [
      'application/pdf', 'image/jpeg', 'image/jpg', 'image/png',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel'
    ];
    if (!allowed.includes(file.mimetype)) return cb(new Error('Format file tidak diizinkan (hanya PDF, JPG, PNG, atau Excel).'));
    cb(null, true);
  }
});

module.exports = { uploadMemberPhoto, uploadMemberDocument };
