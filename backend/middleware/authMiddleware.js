const jwt = require('jsonwebtoken');
const env = require('../config/environment');
const { User, Role, Permission } = require('../models');

async function authenticateToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token) return res.status(401).json({ success: false, message: 'Token autentikasi tidak ditemukan.' });

    let decoded;
    try {
      decoded = jwt.verify(token, env.security.jwtSecret);
    } catch (_) {
      return res.status(401).json({ success: false, message: 'Sesi berakhir atau token tidak valid.' });
    }

    const user = await User.findByPk(decoded.sub, {
      include: [{ model: Role, as: 'role', include: [{ model: Permission, as: 'permissions', through: { attributes: [] } }] }],
    });
    if (!user) return res.status(401).json({ success: false, message: 'Akun pengguna tidak ditemukan.' });
    if (user.status !== 'active') return res.status(403).json({ success: false, message: 'Akun tidak aktif.' });

    req.user = {
      id: user.id,
      username: user.username,
      email: user.email,
      full_name: user.full_name,
      role: user.role ? user.role.slug : null,
      roleName: user.role ? user.role.name : null,
      permissions: user.role && user.role.permissions ? user.role.permissions.map((p) => p.slug) : [],
    };
    return next();
  } catch (error) {
    return next(error);
  }
}

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Hak akses peran tidak mencukupi.' });
    }
    return next();
  };
}

function authorizePermissions(...requiredPermissions) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ success: false, message: 'Autentikasi diperlukan.' });
    if (req.user.role === 'SUPER_ADMIN') return next();
    const hasAll = requiredPermissions.every((perm) => req.user.permissions.includes(perm));
    if (!hasAll) return res.status(403).json({ success: false, message: 'Izin akses modul tidak mencukupi.' });
    return next();
  };
}

module.exports = { authenticateToken, authorizeRoles, authorizePermissions };
