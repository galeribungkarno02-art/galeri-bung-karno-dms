const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const { User, Role, Permission, LoginAttempt } = require('../models');

async function listRoles(req, res) {
  try {
    const roles = await Role.findAll({
      order: [['name', 'ASC']],
      include: [{ model: Permission, as: 'permissions', attributes: ['id', 'code', 'module', 'description'], through: { attributes: [] } }]
    });
    return res.status(200).json({ success: true, data: roles });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function listUsers(req, res) {
  try {
    const users = await User.findAll({
      attributes: { exclude: ['password_hash'] },
      order: [['created_at', 'DESC']],
      include: [{ model: Role, as: 'role', attributes: ['id', 'code', 'name'] }]
    });
    return res.status(200).json({ success: true, data: users });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function createUser(req, res) {
  try {
    const { full_name, username, email, phone, password, role_id, is_active } = req.body;
    if (!full_name || !username || !email || !password || !role_id) {
      return res.status(422).json({ success: false, message: 'Nama lengkap, username, email, password, dan peran wajib diisi.' });
    }
    if (password.length < 8) {
      return res.status(422).json({ success: false, message: 'Kata sandi minimal 8 karakter.' });
    }

    const dup = await User.findOne({
      where: { [Op.or]: [{ username: username.trim().toLowerCase() }, { email: email.trim().toLowerCase() }] }
    });
    if (dup) {
      return res.status(409).json({ success: false, message: 'Username atau email sudah terdaftar pada akun lain.' });
    }

    const role = await Role.findByPk(role_id);
    if (!role) return res.status(404).json({ success: false, message: 'Peran (Role) tidak ditemukan.' });

    const password_hash = await bcrypt.hash(password, 12);
    const newUser = await User.create({
      full_name: full_name.trim(),
      username: username.trim().toLowerCase(),
      email: email.trim().toLowerCase(),
      phone: phone ? phone.trim() : null,
      password_hash,
      role_id,
      is_active: is_active !== undefined ? Boolean(is_active) : true
    });

    return res.status(201).json({
      success: true,
      message: `Akun pengguna ${newUser.username} (${role.name}) berhasil dibuat.`,
      data: { id: newUser.id, username: newUser.username, full_name: newUser.full_name }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function updateUser(req, res) {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'Akun pengguna tidak ditemukan.' });

    const { full_name, email, phone, role_id, is_active, new_password } = req.body;
    const updates = {};
    if (full_name) updates.full_name = full_name.trim();
    if (email) updates.email = email.trim().toLowerCase();
    if (phone !== undefined) updates.phone = phone ? phone.trim() : null;
    if (role_id) updates.role_id = role_id;
    if (is_active !== undefined) updates.is_active = Boolean(is_active);
    if (new_password && new_password.trim()) {
      if (new_password.trim().length < 8) {
        return res.status(422).json({ success: false, message: 'Kata sandi baru minimal 8 karakter.' });
      }
      updates.password_hash = await bcrypt.hash(new_password.trim(), 12);
    }

    await user.update(updates);
    return res.status(200).json({ success: true, message: `Data akun ${user.username} berhasil diperbarui.` });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function deleteUser(req, res) {
  try {
    if (req.params.id === req.user.id) {
      return res.status(400).json({ success: false, message: 'Anda tidak dapat menghapus akun yang sedang Anda gunakan.' });
    }
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'Akun tidak ditemukan.' });
    await user.destroy();
    return res.status(200).json({ success: true, message: `Akun ${user.username} berhasil dihapus permanen.` });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function listAuditLogs(req, res) {
  try {
    const logs = await LoginAttempt.findAll({
      limit: 50,
      order: [['created_at', 'DESC']],
      include: [{ model: User, as: 'user', attributes: ['username', 'full_name'] }]
    });
    return res.status(200).json({ success: true, data: logs });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

module.exports = { listRoles, listUsers, createUser, updateUser, deleteUser, listAuditLogs };
