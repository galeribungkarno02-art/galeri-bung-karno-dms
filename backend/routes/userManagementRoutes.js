const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const models = require('../models');

let bcryptLib = null;
try { bcryptLib = require('bcryptjs'); } catch (e) {
  try { bcryptLib = require('bcrypt'); } catch (e2) {}
}

const JWT_SECRET = process.env.JWT_SECRET || 'e07f56c8386f3ea61bdf2a8a8d41a5bb6077c5da61b3c2cc1cd2d50159b4d3c8';
const HAS_MODEL_HOOK = false;

function preparePassword(rawPassword) {
  const plain = String(rawPassword || '').trim();
  if (HAS_MODEL_HOOK) return plain; // Biarkan Sequelize model hook yang melakukan hashing sekali saja
  if (bcryptLib) return bcryptLib.hashSync(plain, 10);
  return plain;
}

router.use((req, res, next) => {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return res.status(401).json({ success: false, message: 'Token diperlukan.' });
  try { req.user = jwt.verify(token, JWT_SECRET); next(); }
  catch (e) { return res.status(401).json({ success: false, message: 'Sesi tidak valid.' }); }
});

router.get('/', async (req, res) => {
  try {
    const include = models.Role ? [{ model: models.Role, as: 'role', required: false }] : [];
    const users = await models.User.findAll({ include, order: [['createdAt', 'ASC']] }).catch(() => models.User.findAll());
    const data = users.map(u => {
      const r = u.toJSON();
      delete r.password;
      delete r.password_hash;
      r.role_name = (r.role && typeof r.role === 'object') ? (r.role.name || r.role.slug) : (r.role || 'admin');
      return r;
    });
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/roles', async (req, res) => {
  try {
    if (!models.Role) return res.json({ success: true, data: [{ id: 'super_admin', slug: 'super_admin', name: 'Super Admin' }, { id: 'admin', slug: 'admin', name: 'Admin' }] });
    const roles = await models.Role.findAll();
    res.json({ success: true, data: roles });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { full_name, username, email, password, role_id, role } = req.body;
    if (!username || !password) return res.status(400).json({ success: false, message: 'Username dan kata sandi wajib diisi.' });

    const attrs = models.User.rawAttributes || {};
    const payload = {};
    if (attrs.full_name) payload.full_name = (full_name || username).trim();
    if (attrs.name) payload.name = (full_name || username).trim();
    if (attrs.username) payload.username = username.trim();
    if (attrs.email) payload.email = (email || (username.trim() + '@galeribungkarno.my.id')).trim();

    const preparedPwd = preparePassword(password);
    if (attrs.password_hash) payload.password_hash = preparedPwd;
    if (attrs.password) payload.password = preparedPwd;

    if (attrs.role_id && role_id) {
      // Pastikan role_id valid di tabel Role
      if (models.Role) {
        const foundRole = await models.Role.findByPk(role_id).catch(() => null)
          || await models.Role.findOne({ where: { slug: role || 'admin' } }).catch(() => null);
        if (foundRole) payload.role_id = foundRole.id;
      } else {
        payload.role_id = role_id;
      }
    }
    if (attrs.role) payload.role = role || 'admin';
    if (attrs.is_active) payload.is_active = true;
    if (attrs.status) payload.status = 'active';

    const created = await models.User.create(payload);
    res.status(201).json({ success: true, data: { id: created.id } });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const user = await models.User.findByPk(String(req.params.id));
    if (!user) return res.status(404).json({ success: false, message: 'Akun tidak ditemukan.' });

    const { full_name, username, email, password, role_id, role } = req.body;
    const attrs = models.User.rawAttributes || {};
    const updates = {};

    if (attrs.full_name && full_name) updates.full_name = full_name.trim();
    if (attrs.name && full_name) updates.name = full_name.trim();
    if (attrs.username && username) updates.username = username.trim();
    if (attrs.email && email) updates.email = email.trim();

    if (password && password.trim().length >= 4) {
      const preparedPwd = preparePassword(password);
      if (attrs.password_hash) updates.password_hash = preparedPwd;
      if (attrs.password) updates.password = preparedPwd;
    }

    if (attrs.role_id && role_id) {
      if (models.Role) {
        const foundRole = await models.Role.findByPk(role_id).catch(() => null);
        if (foundRole) updates.role_id = foundRole.id;
      } else {
        updates.role_id = role_id;
      }
    }
    if (attrs.role && role) updates.role = role;
    if (attrs.is_active) updates.is_active = true;
    if (attrs.status) updates.status = 'active';

    await user.update(updates);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const targetId = String(req.params.id);
    const currentId = String(req.user.sub || req.user.id || '');
    if (targetId === currentId) return res.status(400).json({ success: false, message: 'Akun yang sedang login tidak dapat dihapus.' });
    const user = await models.User.findByPk(targetId);
    if (!user) return res.status(404).json({ success: false, message: 'Akun tidak ditemukan.' });
    await user.destroy();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
