const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');
const models = require('../models');

const JWT_SECRET = process.env.JWT_SECRET || 'e07f56c8386f3ea61bdf2a8a8d41a5bb6077c5da61b3c2cc1cd2d50159b4d3c8';
const SETTINGS_FILE = path.join(__dirname, '..', 'config', 'system-settings.json');
const BACKUP_DIR = path.join(__dirname, '..', '..', 'backups');

function verifyAdmin(req, res, next) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return res.status(401).json({ success: false, message: 'Token autentikasi diperlukan.' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Sesi tidak valid atau kedaluwarsa.' });
  }
}

function readSettings() {
  const defaults = {
    org_name: 'Soekarno Centre & Galeri Bung Karno',
    org_address: 'Desa Bumi Jawa, Kec. Batanghari Nuban, Kab. Lampung Timur, Lampung',
    signatory_name: 'Dewi Ayu Gembirowati Soekarno Putri',
    signatory_title: 'Inisiator & Pengelola Galeri Bung Karno',
    contact_phone: '0812-0000-0000',
    domain_url: 'https://galeribungkarno.my.id',
    auto_backup_time: '23:00 WIB'
  };
  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      return { ...defaults, ...JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8')) };
    }
  } catch (e) {}
  return defaults;
}

router.use(verifyAdmin);

// GET /api/system/settings - Ambil konfigurasi umum & info server
router.get('/settings', async (req, res) => {
  try {
    const modelNames = Object.keys(models).filter(k => !['sequelize', 'Sequelize'].includes(k));
    res.json({
      success: true,
      settings: readSettings(),
      system: {
        node_version: process.version,
        uptime_seconds: Math.floor(process.uptime()),
        total_models: modelNames.length,
        database_name: models.sequelize.config.database || 'galeri-bung-karno'
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/system/settings - Simpan perubahan pengaturan umum
router.post('/settings', (req, res) => {
  try {
    const current = readSettings();
    const updated = { ...current, ...req.body, updated_at: new Date().toISOString() };
    const cfgDir = path.dirname(SETTINGS_FILE);
    if (!fs.existsSync(cfgDir)) fs.mkdirSync(cfgDir, { recursive: true });
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(updated, null, 2), 'utf8');
    res.json({ success: true, message: 'Pengaturan sistem berhasil disimpan.', settings: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/system/backups - Daftar berkas cadangan database
router.get('/backups', (req, res) => {
  try {
    if (!fs.existsSync(BACKUP_DIR)) fs.mkdirSync(BACKUP_DIR, { recursive: true });
    const files = fs.readdirSync(BACKUP_DIR)
      .filter(f => f.endsWith('.json') || f.endsWith('.sql') || f.endsWith('.zip'))
      .map(f => {
        const stat = fs.statSync(path.join(BACKUP_DIR, f));
        return {
          filename: f,
          size_kb: Math.max(1, Math.round(stat.size / 1024)),
          created_at: stat.mtime
        };
      })
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    res.json({ success: true, data: files });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/system/backup-now - Jalankan cadangan penuh seluruh tabel MySQL sekarang
router.post('/backup-now', async (req, res) => {
  try {
    if (!fs.existsSync(BACKUP_DIR)) fs.mkdirSync(BACKUP_DIR, { recursive: true });
    const modelNames = Object.keys(models).filter(k => !['sequelize', 'Sequelize'].includes(k));
    const snapshot = {
      exported_at: new Date().toISOString(),
      database: models.sequelize.config.database || 'galeri-bung-karno',
      tables: {}
    };

    let totalRows = 0;
    for (const name of modelNames) {
      try {
        const rows = await models[name].findAll({ raw: true });
        snapshot.tables[name] = rows;
        totalRows += rows.length;
      } catch (e) {
        snapshot.tables[name] = [];
      }
    }

    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const filename = `gbk_backup_${stamp}.json`;
    fs.writeFileSync(path.join(BACKUP_DIR, filename), JSON.stringify(snapshot, null, 2), 'utf8');

    res.json({
      success: true,
      message: `Backup berhasil dibuat (${modelNames.length} tabel, ${totalRows} baris data).`,
      filename
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/system/backups/download/:filename - Unduh berkas backup
router.get('/backups/download/:filename', (req, res) => {
  const safeName = path.basename(req.params.filename);
  const fullPath = path.join(BACKUP_DIR, safeName);
  if (!fs.existsSync(fullPath)) return res.status(404).json({ success: false, message: 'Berkas tidak ditemukan.' });
  res.download(fullPath, safeName);
});

// GET /api/system/audit-logs - Ambil riwayat aktivitas sistem & login
router.get('/audit-logs', async (req, res) => {
  try {
    const AuditModel = models.AuditLog || models.ActivityLog || models.Log;
    if (AuditModel) {
      const rows = await AuditModel.findAll({ limit: 100, order: [['id', 'DESC']], raw: true });
      const mapped = rows.map(r => ({
        id: r.id,
        timestamp: r.created_at || r.createdAt || r.timestamp || new Date().toISOString(),
        actor: r.username || r.actor || (r.user_id ? 'User #' + r.user_id : 'System'),
        action: r.action || r.event || r.activity || 'AKTIVITAS',
        detail: r.description || r.detail || r.details || r.module || '-',
        ip: r.ip_address || r.ip || '127.0.0.1'
      }));
      return res.json({ success: true, data: mapped });
    }

    // Fallback: gabungkan riwayat terbaru dari tabel Users & Attendance jika tabel AuditLog khusus belum ada
    const logs = [];
    if (models.User) {
      const users = await models.User.findAll({ limit: 20, order: [['id', 'DESC']], raw: true });
      users.forEach(u => {
        logs.push({
          id: 'USR-' + u.id,
          timestamp: u.updatedAt || u.updated_at || u.createdAt || new Date().toISOString(),
          actor: u.username || 'admin',
          action: 'MANAJEMEN_AKUN',
          detail: 'Akun aktif terdaftar: ' + (u.full_name || u.username),
          ip: 'Internal DMS'
        });
      });
    }
    res.json({ success: true, data: logs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
