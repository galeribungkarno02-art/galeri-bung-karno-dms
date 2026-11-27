const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const env = require('../config/environment');
const { User, Role, Permission, LoginAttempt } = require('../models');

async function login(req, res) {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ success: false, message: 'Username/email dan kata sandi wajib diisi.' });
    }

    const cleanInput = username.trim().toLowerCase();
    const user = await User.findOne({
      where: { [Op.or]: [{ username: cleanInput }, { email: cleanInput }] },
      include: [{
        model: Role,
        as: 'role',
        include: [{ model: Permission, as: 'permissions', through: { attributes: [] } }]
      }]
    });

    const ip = req.ip || req.connection?.remoteAddress || '0.0.0.0';
    const userAgent = req.headers['user-agent'] || null;

    if (!user) {
      await LoginAttempt.create({
        username_input: cleanInput,
        status: 'FAILED',
        ip_address: ip,
        user_agent: userAgent,
        failure_reason: 'Akun tidak ditemukan'
      });
      return res.status(401).json({ success: false, message: 'Username atau kata sandi salah.' });
    }

    const activeFlag = user.getDataValue('is_active'); const statusStr = user.getDataValue('status'); if (activeFlag === false || activeFlag === 0 || activeFlag === '0' || (statusStr && statusStr !== 'ACTIVE')) {
      await LoginAttempt.create({
        user_id: user.id,
        username_input: cleanInput,
        status: 'FAILED',
        ip_address: ip,
        user_agent: userAgent,
        failure_reason: 'Akun nonaktif'
      });
      return res.status(403).json({ success: false, message: 'Akun Anda dinonaktifkan. Hubungi Administrator.' });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      await LoginAttempt.create({
        user_id: user.id,
        username_input: cleanInput,
        status: 'FAILED',
        ip_address: ip,
        user_agent: userAgent,
        failure_reason: 'Kata sandi salah'
      });
      return res.status(401).json({ success: false, message: 'Username atau kata sandi salah.' });
    }

    await user.update({ last_login_at: new Date() });
    await LoginAttempt.create({
      user_id: user.id,
      username_input: cleanInput,
      status: 'SUCCESS',
      ip_address: ip,
      user_agent: userAgent
    });

    const permissions = (user.role?.permissions || []).map((p) => p.code);
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role?.code },
      (env.jwt?.secret || env.jwtSecret || process.env.JWT_SECRET || 'gbk_fallback_secret_key_2026'),
      { expiresIn: (env.jwt?.expiresIn || env.jwtExpiresIn || process.env.JWT_EXPIRES_IN || '8h') }
    );

    return res.status(200).json({
      success: true,
      message: 'Login berhasil.',
      data: {
        token,
        user: {
          id: user.id,
          username: user.username,
          full_name: user.full_name,
          email: user.email,
          phone: user.phone,
          role: user.role?.code,
          role_name: user.role?.name,
          permissions
        }
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function getMe(req, res) {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password_hash'] },
      include: [{
        model: Role,
        as: 'role',
        include: [{ model: Permission, as: 'permissions', through: { attributes: [] } }]
      }]
    });
    if (!user) return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });

    const permissions = (user.role?.permissions || []).map((p) => p.code);
    return res.status(200).json({
      success: true,
      data: {
        id: user.id,
        username: user.username,
        full_name: user.full_name,
        email: user.email,
        phone: user.phone,
        last_login_at: user.last_login_at,
        role: user.role?.code,
        role_name: user.role?.name,
        permissions
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function updateProfile(req, res) {
  try {
    const user = await User.findByPk(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'Akun tidak ditemukan.' });

    const { full_name, email, phone } = req.body;
    if (!full_name || !email) {
      return res.status(422).json({ success: false, message: 'Nama lengkap dan email wajib diisi.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const dupEmail = await User.findOne({ where: { email: cleanEmail, id: { [Op.ne]: user.id } } });
    if (dupEmail) {
      return res.status(409).json({ success: false, message: 'Email tersebut sudah digunakan oleh akun lain.' });
    }

    await user.update({
      full_name: full_name.trim(),
      email: cleanEmail,
      phone: phone ? phone.trim() : null
    });

    return res.status(200).json({
      success: true,
      message: 'Profil akun Anda berhasil diperbarui.',
      data: { id: user.id, full_name: user.full_name, email: user.email, phone: user.phone }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function changePassword(req, res) {
  try {
    const { current_password, new_password, confirm_password } = req.body;
    if (!current_password || !new_password || !confirm_password) {
      return res.status(422).json({ success: false, message: 'Semua kolom kata sandi wajib diisi.' });
    }
    if (new_password.length < 8) {
      return res.status(422).json({ success: false, message: 'Kata sandi baru minimal 8 karakter.' });
    }
    if (new_password !== confirm_password) {
      return res.status(422).json({ success: false, message: 'Konfirmasi kata sandi baru tidak cocok.' });
    }

    const user = await User.findByPk(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'Akun tidak ditemukan.' });

    const isMatch = await bcrypt.compare(current_password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Kata sandi saat ini tidak sesuai.' });
    }

    const newHash = await bcrypt.hash(new_password, 12);
    await user.update({ password_hash: newHash });

    return res.status(200).json({ success: true, message: 'Kata sandi akun berhasil diperbarui.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

module.exports = { login, getMe, updateProfile, changePassword };


