const jwt = require('jsonwebtoken');
const env = require('../config/environment');
const { User, Role, Permission } = require('../models');

async function authenticate(req, res, next) {
  if ((req.originalUrl || req.url || '').includes('piket-login')) return next();
  try {
    let token = null;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.gbk_token) {
      token = req.cookies.gbk_token;
    }

    if (!token) {
      return res.status(401).json({ success: false, message: 'Akses ditolak. Silakan login terlebih dahulu.' });
    }

    const decoded = jwt.verify(token, env.security.jwtSecret);
    const user = await User.findByPk(decoded.id, {
      attributes: { exclude: ['password_hash'] },
      include: [{
        model: Role,
        as: 'role',
        include: [{ model: Permission, as: 'permissions', attributes: ['code', 'module'] }]
      }]
    });

    if (!user || user.status !== 'ACTIVE') {
      return res.status(401).json({ success: false, message: 'Akun tidak aktif atau sesi tidak valid.' });
    }

    req.user = {
      id: user.id,
      username: user.username,
      email: user.email,
      full_name: user.full_name,
      avatar_path: user.avatar_path,
      role: user.role ? user.role.code : null,
      role_name: user.role ? user.role.name : null,
      permissions: user.role ? user.role.permissions.map((p) => p.code) : []
    };
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Sesi Anda telah berakhir (timeout). Silakan login kembali.' });
    }
    return res.status(401).json({ success: false, message: 'Token autentikasi tidak valid.' });
  }
}

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Anda tidak memiliki hak akses role untuk tindakan ini.' });
    }
    next();
  };
}

function authorizePermission(requiredPermission) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Autentikasi diperlukan.' });
    }
    if (req.user.role === 'SUPER_ADMIN' || req.user.permissions.includes(requiredPermission)) {
      return next();
    }
    return res.status(403).json({ success: false, message: `Izin ditolak: membutuhkan hak akses '${requiredPermission}'.` });
  };
}

module.exports = { authenticate, authorizeRoles, authorizePermission };

