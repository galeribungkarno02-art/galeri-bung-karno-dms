const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const env = require('../config/environment');
const { User, Role, Permission, LoginAttempt, PasswordReset, AuditLog } = require('../models');

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MINUTES = 15;

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  return forwarded ? String(forwarded).split(',')[0].trim() : req.ip || req.connection?.remoteAddress || 'unknown';
}

async function login(req, res, next) {
  try {
    const identifier = String(req.body.identifier || req.body.username || '').trim();
    const password = String(req.body.password || '');
    const ipAddress = getClientIp(req);
    const userAgent = String(req.headers['user-agent'] || '').slice(0, 255);

    const user = await User.scope('withSecret').findOne({
      where: { [Op.or]: [{ username: identifier }, { email: identifier.toLowerCase() }] },
      include: [{ model: Role, as: 'role', include: [{ model: Permission, as: 'permissions', through: { attributes: [] } }] }],
    });

    if (!user) {
      await LoginAttempt.create({ identifier, ip_address: ipAddress, user_agent: userAgent, is_success: false, failure_reason: 'Akun tidak ditemukan' });
      return res.status(401).json({ success: false, message: 'Username/email atau kata sandi salah.' });
    }

    if (user.locked_until && new Date(user.locked_until) > new Date()) {
      await LoginAttempt.create({ user_id: user.id, identifier, ip_address: ipAddress, user_agent: userAgent, is_success: false, failure_reason: 'Akun terkunci sementara' });
      return res.status(423).json({ success: false, message: 'Akun dikunci sementara 15 menit akibat 5 kali gagal login.' });
    }

    if (user.status === 'inactive') {
      return res.status(403).json({ success: false, message: 'Akun dinonaktifkan.' });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      const nextCount = (user.failed_login_count || 0) + 1;
      const updatePayload = { failed_login_count: nextCount };
      if (nextCount >= MAX_FAILED_ATTEMPTS) updatePayload.locked_until = new Date(Date.now() + LOCK_DURATION_MINUTES * 60 * 1000);
      await user.update(updatePayload);
      await LoginAttempt.create({ user_id: user.id, identifier, ip_address: ipAddress, user_agent: userAgent, is_success: false, failure_reason: 'Kata sandi salah' });
      return res.status(401).json({ success: false, message: 'Username/email atau kata sandi salah.' });
    }

    await user.update({ failed_login_count: 0, locked_until: null, status: 'active', last_login_at: new Date() });

    const token = jwt.sign({ sub: user.id, username: user.username, role: user.role.slug }, env.security.jwtSecret, { expiresIn: env.security.jwtExpiresIn });

    await LoginAttempt.create({ user_id: user.id, identifier, ip_address: ipAddress, user_agent: userAgent, is_success: true });
    await AuditLog.create({ user_id: user.id, action: 'LOGIN', module: 'auth', target_id: user.id, description: 'Login berhasil: ' + user.username, ip_address: ipAddress });

    return res.status(200).json({
      success: true,
      message: 'Login berhasil.',
      token,
      expiresIn: env.security.jwtExpiresIn,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        full_name: user.full_name,
        role: user.role.slug,
        roleName: user.role.name,
        permissions: user.role.permissions ? user.role.permissions.map((p) => p.slug) : [],
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function getMe(req, res) {
  return res.status(200).json({ success: true, user: req.user });
}

async function logout(req, res, next) {
  try {
    await AuditLog.create({ user_id: req.user.id, action: 'LOGOUT', module: 'auth', target_id: req.user.id, description: 'Logout: ' + req.user.username, ip_address: getClientIp(req) });
    return res.status(200).json({ success: true, message: 'Logout berhasil.' });
  } catch (error) {
    return next(error);
  }
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.scope('withSecret').findByPk(req.user.id);
    const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isMatch) return res.status(400).json({ success: false, message: 'Kata sandi saat ini tidak sesuai.' });

    const newHash = await bcrypt.hash(newPassword, env.security.bcryptSaltRounds);
    await user.update({ password_hash: newHash });
    await AuditLog.create({ user_id: user.id, action: 'CHANGE_PASSWORD', module: 'auth', target_id: user.id, description: 'Ganti password: ' + user.username, ip_address: getClientIp(req) });
    return res.status(200).json({ success: true, message: 'Kata sandi berhasil diperbarui.' });
  } catch (error) {
    return next(error);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const user = await User.findOne({ where: { email } });
    if (!user) return res.status(200).json({ success: true, message: 'Jika email terdaftar, instruksi reset telah dibuat.' });

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    await PasswordReset.create({ user_id: user.id, token_hash: tokenHash, expires_at: new Date(Date.now() + 30 * 60 * 1000) });
    await AuditLog.create({ user_id: user.id, action: 'FORGOT_PASSWORD_REQUEST', module: 'auth', target_id: user.id, description: 'Permintaan reset password: ' + email, ip_address: getClientIp(req) });

    const response = { success: true, message: 'Jika email terdaftar, instruksi reset telah dibuat.' };
    if (env.nodeEnv === 'development') response.devResetToken = rawToken;
    return res.status(200).json(response);
  } catch (error) {
    return next(error);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { token, newPassword } = req.body;
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const resetRecord = await PasswordReset.findOne({ where: { token_hash: tokenHash, used_at: null, expires_at: { [Op.gt]: new Date() } } });
    if (!resetRecord) return res.status(400).json({ success: false, message: 'Token reset tidak valid atau kedaluwarsa.' });

    const user = await User.scope('withSecret').findByPk(resetRecord.user_id);
    const newHash = await bcrypt.hash(newPassword, env.security.bcryptSaltRounds);
    await user.update({ password_hash: newHash, failed_login_count: 0, locked_until: null });
    await resetRecord.update({ used_at: new Date() });
    await AuditLog.create({ user_id: user.id, action: 'RESET_PASSWORD', module: 'auth', target_id: user.id, description: 'Reset password berhasil: ' + user.username, ip_address: getClientIp(req) });
    return res.status(200).json({ success: true, message: 'Kata sandi berhasil di-reset.' });
  } catch (error) {
    return next(error);
  }
}

async function getLoginHistory(req, res, next) {
  try {
    const history = await LoginAttempt.findAll({
      limit: 50,
      order: [['createdAt', 'DESC']],
      include: [{ model: User, as: 'user', attributes: ['id', 'username', 'full_name'] }],
    });
    return res.status(200).json({ success: true, total: history.length, data: history });
  } catch (error) {
    return next(error);
  }
}

module.exports = { login, getMe, logout, changePassword, forgotPassword, resetPassword, getLoginHistory };
