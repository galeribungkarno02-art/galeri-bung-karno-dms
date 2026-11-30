const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const models = require('../models');

let bcrypt = null;
try { bcrypt = require('bcryptjs'); } catch (e) {
  try { bcrypt = require('bcrypt'); } catch (e2) {}
}

const JWT_SECRET = process.env.JWT_SECRET || 'e07f56c8386f3ea61bdf2a8a8d41a5bb6077c5da61b3c2cc1cd2d50159b4d3c8';

function hashPassword(plain) {
  if (bcrypt) return bcrypt.hashSync(plain, 10);
  return crypto.createHash('sha256').update(plain).digest('hex');
}

function verifyAdmin(req, res, next) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return res.status(401).json({ success: false, message: 'Token autentikasi diperlukan.' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Sesi tidak valid atau kedaluwarsa.' });
  }
}

router.use(verifyAdmin);

// GET /api/users - Ambil daftar seluruh akun admin & staf
router.get('/', async (req, res) => {
  try {
    const include = models.Role ? [{ model: models.Role, as: 'role', required: false }] : [];
    const users = await models.User.findAll({
      include,
      order: [['id', 'ASC']]
    });
    const data = users.map(u => {
      const raw = u.toJSON();
      delete raw.password;
      delete raw.password_hash;
      raw.role_name = raw.role && typeof raw.role === 'object' ? (raw.role.name || raw.role.slug) : (raw.role || 'admin');
      raw.role_slug = raw.role && typeof raw.role === 'object' ? raw.role.slug : (raw.role || 'admin');
      return raw;
    });
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/users/roles - Ambil daftar peran (roles) jika tersedia
router.get('/roles', async (req, res) => {
  try {
    if (!models.Role) {
      return res.json({
        success: true,
        data: [
          { id: 1, slug: 'super_admin', name: 'Super Admin' },
          { id: 2, slug: 'admin', name: 'Admin Operasional' },
          { id: 3, slug: 'staff', name: 'Staf Galeri' }
        ]
      });
    }
    const roles = await models.Role.findAll({ order: [['id', 'ASC']] });
    res.json({ success: true, data: roles });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/users - Tambah akun baru
router.post('/', async (req, res) => {
  try {
    const { full_name, name, username, email, password, role_id, role, is_active } = req.body;
    if (!username || !password) {
      return res.status(400).json({ success: false, message: 'Username dan kata sandi wajib diisi.' });
    }

    const attrs = models.User.rawAttributes || {};
    const payload = {};
    if (attrs.full_name) payload.full_name = full_name || name || username;
    if (attrs.name) payload.name = name || full_name || username;
    if (attrs.username) payload.username = username.trim();
    if (attrs.email) payload.email = (email || (username.trim() + '@galeribungkarno.my.id')).trim();

    const hashed = hashPassword(password);
    if (attrs.password_hash) payload.password_hash = hashed;
    else if (attrs.password) payload.password = hashed;

    if (attrs.role_id) {
      if (role_id) {
        payload.role_id = Number(role_id);
      } else if (models.Role) {
        const r = await models.Role.findOne({ where: { slug: role || 'admin' } }) || await models.Role.findOne();
        if (r) payload.role_id = r.id;
      }
    } else if (attrs.role) {
      payload.role = role || 'admin';
    }

    if (attrs.is_active) payload.is_active = is_active !== undefined ? Boolean(is_active) : true;
    if (attrs.status) payload.status = is_active === false ? 'inactive' : 'active';

    const created = await models.User.create(payload);
    res.status(201).json({ success: true, message: 'Akun berhasil ditambahkan.', data: { id: created.id } });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PUT /api/users/:id - Edit profil, role, status, atau ganti kata sandi
router.put('/:id', async (req, res) => {
  try {
    const user = await models.User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'Akun tidak ditemukan.' });

    const { full_name, name, username, email, password, role_id, role, is_active } = req.body;
    const attrs = models.User.rawAttributes || {};
    const updates = {};

    if (attrs.full_name && (full_name || name)) updates.full_name = full_name || name;
    if (attrs.name && (name || full_name)) updates.name = name || full_name;
    if (attrs.username && username) updates.username = username.trim();
    if (attrs.email && email) updates.email = email.trim();

    if (password && password.trim().length >= 4) {
      const hashed = hashPassword(password.trim());
      if (attrs.password_hash) updates.password_hash = hashed;
      else if (attrs.password) updates.password = hashed;
    }

    if (attrs.role_id && role_id) updates.role_id = Number(role_id);
    else if (attrs.role && role) updates.role = role;

    if (attrs.is_active && is_active !== undefined) updates.is_active = Boolean(is_active);
    if (attrs.status && is_active !== undefined) updates.status = is_active ? 'active' : 'inactive';

    await user.update(updates);
    res.json({ success: true, message: 'Data akun berhasil diperbarui.' });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// DELETE /api/users/:id - Hapus akun
router.delete('/:id', async (req, res) => {
  try {
    const targetId = Number(req.params.id);
    const currentId = Number(req.user.sub || req.user.id || 0);
    if (targetId === currentId) {
      return res.status(400).json({ success: false, message: 'Akun yang sedang digunakan login tidak dapat dihapus.' });
    }
    const user = await models.User.findByPk(targetId);
    if (!user) return res.status(404).json({ success: false, message: 'Akun tidak ditemukan.' });

    await user.destroy();
    res.json({ success: true, message: 'Akun berhasil dihapus permanen.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
