const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');
const models = require('../models');

const JWT_SECRET = process.env.JWT_SECRET || 'e07f56c8386f3ea61bdf2a8a8d41a5bb6077c5da61b3c2cc1cd2d50159b4d3c8';
const configFile = path.join(__dirname, '..', 'gbk-system-settings.json');

const defaultSettings = {
  org_name: 'Soekarno Centre & Galeri Bung Karno',
  public_domain: 'https://galeribungkarno.my.id',
  signatory_name: 'Dewi Ayu Gembirowati Soekarno Putri',
  signatory_title: 'Inisiator & Pengelola Galeri Bung Karno',
  secretariat_phone: '0812-0000-0000',
  backup_schedule: '23:00 WIB',
  secretariat_address: 'Jl. Nusantara Raya, RT.020/RW.006, Desa Bumi Jawa, Kec. Batanghari Nuban, Kab. Lampung Timur, Lampung 34372'
};

function readSettings() {
  try {
    if (fs.existsSync(configFile)) {
      return Object.assign({}, defaultSettings, JSON.parse(fs.readFileSync(configFile, 'utf8')));
    }
  } catch (e) {}
  return Object.assign({}, defaultSettings);
}

function requireAuth(req, res, next) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return res.status(401).json({ success: false, message: 'Token diperlukan.' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (e) {
    return res.status(401).json({ success: false, message: 'Sesi tidak valid.' });
  }
}

// GET /api/settings
router.get('/', requireAuth, async (req, res) => {
  try {
    const dbName = (models.sequelize && models.sequelize.config && models.sequelize.config.database) || 'db_galeri_bung_karno';
    let tableCount = Object.keys(models).filter(k => !['sequelize', 'Sequelize'].includes(k)).length;
    if (models.sequelize) {
      const [rows] = await models.sequelize.query('SHOW TABLES').catch(() => [[]]);
      if (rows && rows.length) tableCount = rows.length;
    }
    res.json({
      success: true,
      db_info: { database: dbName, tables: tableCount },
      data: readSettings()
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/settings
router.put('/', requireAuth, async (req, res) => {
  try {
    const current = readSettings();
    const updated = Object.assign({}, current, req.body || {}, { updated_at: new Date().toISOString() });
    fs.writeFileSync(configFile, JSON.stringify(updated, null, 2), 'utf8');
    res.json({ success: true, message: 'Pengaturan sistem berhasil disimpan.', data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/settings/backup -> Ekspor snapshot JSON seluruh tabel MySQL
router.get('/backup', requireAuth, async (req, res) => {
  try {
    const dump = {
      exported_at: new Date().toISOString(),
      exported_by: req.user.username || req.user.email || 'admin',
      settings: readSettings(),
      tables: {}
    };
    for (const key of Object.keys(models)) {
      if (['sequelize', 'Sequelize'].includes(key)) continue;
      const m = models[key];
      if (m && typeof m.findAll === 'function') {
        const rows = await m.findAll({ raw: true }).catch(() => []);
        dump.tables[key] = rows.map(r => {
          const copy = Object.assign({}, r);
          delete copy.password;
          delete copy.password_hash;
          return copy;
        });
      }
    }
    res.json({ success: true, data: dump });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/settings/audit-logs
router.get('/audit-logs', requireAuth, async (req, res) => {
  try {
    const AuditModel = models.AuditLog || models.ActivityLog;
    if (AuditModel && typeof AuditModel.findAll === 'function') {
      const logs = await AuditModel.findAll({ order: [['createdAt', 'DESC']], limit: 100 }).catch(() => []);
      return res.json({ success: true, data: logs });
    }
    res.json({
      success: true,
      data: [
        { createdAt: new Date().toISOString(), actor: req.user.username || 'superadmin', action: 'LOGIN_SESSION', detail: 'Sesi administrator aktif pada GBK-DMS' }
      ]
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
