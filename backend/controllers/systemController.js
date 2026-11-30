const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const env = require('../config/environment');
const {
  sequelize,
  User,
  Role,
  Permission,
  AuditLog,
  LoginAttempt,
  SystemSetting,
  DatabaseBackup,
} = require('../models');

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  return forwarded ? String(forwarded).split(',')[0].trim() : req.ip || 'unknown';
}

async function listUsersAndRoles(req, res, next) {
  try {
    const [users, roles] = await Promise.all([
      User.findAll({
        order: [['createdAt', 'ASC']],
        include: [{ model: Role, as: 'role', attributes: ['id', 'name', 'slug'] }],
      }),
      Role.findAll({
        order: [['id', 'ASC']],
        include: [{ model: Permission, as: 'permissions', through: { attributes: [] } }],
      }),
    ]);
    return res.status(200).json({ success: true, users, roles });
  } catch (error) {
    return next(error);
  }
}

async function createUserAccount(req, res, next) {
  try {
    const username = String(req.body.username || '').trim().toLowerCase();
    const email = String(req.body.email || '').trim().toLowerCase();
    const fullName = String(req.body.full_name || '').trim();
    const password = String(req.body.password || '');
    const roleId = parseInt(req.body.role_id, 10);

    if (!username || !email || !fullName || password.length < 8 || !roleId) {
      return res.status(422).json({
        success: false,
        message: 'Username, email, nama lengkap, role, dan kata sandi minimal 8 karakter wajib diisi.',
      });
    }

    const exists = await User.findOne({ where: { [Op.or]: [{ username }, { email }] } });
    if (exists) {
      return res.status(409).json({ success: false, message: 'Username atau email sudah terdaftar.' });
    }

    const hash = await bcrypt.hash(password, env.security.bcryptSaltRounds);
    const created = await User.create({
      role_id: roleId,
      username,
      email,
      full_name: fullName,
      password_hash: hash,
      status: req.body.status || 'active',
    });

    await AuditLog.create({
      user_id: req.user.id,
      action: 'CREATE_USER',
      module: 'system',
      target_id: created.id,
      description: 'Membuat akun pengguna baru: ' + username + ' (' + fullName + ')',
      ip_address: getClientIp(req),
    });

    return res.status(201).json({ success: true, message: 'Akun pengguna ' + username + ' berhasil dibuat.' });
  } catch (error) {
    return next(error);
  }
}

async function updateUserAccount(req, res, next) {
  try {
    const target = await User.scope('withSecret').findByPk(req.params.id);
    if (!target) return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });

    const updateData = {};
    if (req.body.full_name) updateData.full_name = String(req.body.full_name).trim();
    if (req.body.email) updateData.email = String(req.body.email).trim().toLowerCase();
    if (req.body.role_id) updateData.role_id = parseInt(req.body.role_id, 10);
    if (req.body.status && ['active', 'inactive', 'locked'].includes(req.body.status)) {
      if (target.id === req.user.id && req.body.status !== 'active') {
        return res.status(400).json({ success: false, message: 'Anda tidak dapat menonaktifkan akun Anda sendiri.' });
      }
      updateData.status = req.body.status;
      if (req.body.status === 'active') {
        updateData.failed_login_count = 0;
        updateData.locked_until = null;
      }
    }
    if (req.body.new_password && String(req.body.new_password).length >= 8) {
      updateData.password_hash = await bcrypt.hash(String(req.body.new_password), env.security.bcryptSaltRounds);
    }

    await target.update(updateData);

    await AuditLog.create({
      user_id: req.user.id,
      action: 'UPDATE_USER',
      module: 'system',
      target_id: target.id,
      description: 'Memperbarui akun pengguna: ' + target.username,
      ip_address: getClientIp(req),
    });

    return res.status(200).json({ success: true, message: 'Data akun pengguna berhasil diperbarui.' });
  } catch (error) {
    return next(error);
  }
}

async function deleteUserAccount(req, res, next) {
  try {
    if (req.params.id === req.user.id) {
      return res.status(400).json({ success: false, message: 'Akun yang sedang digunakan tidak dapat dihapus.' });
    }
    const target = await User.findByPk(req.params.id);
    if (!target) return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });

    const uname = target.username;
    const id = target.id;
    await target.destroy();

    await AuditLog.create({
      user_id: req.user.id,
      action: 'DELETE_USER',
      module: 'system',
      target_id: id,
      description: 'Menghapus akun pengguna: ' + uname,
      ip_address: getClientIp(req),
    });

    return res.status(200).json({ success: true, message: 'Akun pengguna ' + uname + ' berhasil dihapus.' });
  } catch (error) {
    return next(error);
  }
}

async function getSystemSettings(req, res, next) {
  try {
    const settings = await SystemSetting.findAll({ order: [['id', 'ASC']] });
    return res.status(200).json({ success: true, data: settings });
  } catch (error) {
    return next(error);
  }
}

async function updateSystemSettings(req, res, next) {
  try {
    const updates = req.body.settings || {};
    const keys = Object.keys(updates);

    for (const key of keys) {
      await SystemSetting.upsert({
        setting_key: key,
        setting_value: String(updates[key] ?? ''),
        updated_by: req.user.id,
      });
    }

    await AuditLog.create({
      user_id: req.user.id,
      action: 'UPDATE_SYSTEM_SETTINGS',
      module: 'system',
      description: 'Memperbarui ' + keys.length + ' parameter konfigurasi sistem.',
      ip_address: getClientIp(req),
    });

    return res.status(200).json({ success: true, message: 'Pengaturan sistem berhasil disimpan.' });
  } catch (error) {
    return next(error);
  }
}

async function getSystemAuditLogs(req, res, next) {
  try {
    const moduleFilter = String(req.query.module || '').trim();
    const search = String(req.query.search || '').trim();
    const where = {};
    if (moduleFilter) where.module = moduleFilter;
    if (search) {
      where[Op.or] = [
        { action: { [Op.like]: '%' + search + '%' } },
        { description: { [Op.like]: '%' + search + '%' } },
      ];
    }

    const [logs, loginAttempts] = await Promise.all([
      AuditLog.findAll({
        where,
        limit: 100,
        order: [['createdAt', 'DESC']],
        include: [{ model: User, as: 'user', attributes: ['id', 'username', 'full_name'] }],
      }),
      LoginAttempt.findAll({
        limit: 50,
        order: [['createdAt', 'DESC']],
      }),
    ]);

    return res.status(200).json({ success: true, logs, loginAttempts });
  } catch (error) {
    return next(error);
  }
}

function escapeSqlValue(val) {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'number') return String(val);
  if (typeof val === 'boolean') return val ? '1' : '0';
  if (val instanceof Date) {
    return "'" + val.toISOString().slice(0, 19).replace('T', ' ') + "'";
  }
  const str = String(val)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r');
  return "'" + str + "'";
}

async function generateSqlDumpBuffer() {
  const [tablesRows] = await sequelize.query('SHOW TABLES');
  const tableNames = tablesRows.map((row) => Object.values(row)[0]).filter((t) => t !== 'SequelizeMeta');

  const lines = [
    '-- ============================================================',
    '-- GALERI BUNG KARNO - DIGITAL MANAGEMENT SYSTEM (GBK-DMS)',
    '-- FULL MYSQL 8 DATABASE BACKUP',
    '-- Generated At: ' + new Date().toISOString(),
    '-- ============================================================',
    'SET FOREIGN_KEY_CHECKS = 0;',
    '',
  ];

  for (const table of tableNames) {
    const [createRows] = await sequelize.query('SHOW CREATE TABLE `' + table + '`');
    const createSql = createRows[0]['Create Table'];
    lines.push('-- Struktur Tabel `' + table + '`');
    lines.push('DROP TABLE IF EXISTS `' + table + '`;');
    lines.push(createSql + ';');
    lines.push('');

    const [dataRows] = await sequelize.query('SELECT * FROM `' + table + '`');
    if (dataRows.length > 0) {
      lines.push('-- Data Tabel `' + table + '` (' + dataRows.length + ' baris)');
      const cols = Object.keys(dataRows[0]).map((c) => '`' + c + '`').join(', ');
      for (const r of dataRows) {
        const vals = Object.values(r).map(escapeSqlValue).join(', ');
        lines.push('INSERT INTO `' + table + '` (' + cols + ') VALUES (' + vals + ');');
      }
      lines.push('');
    }
  }

  lines.push('SET FOREIGN_KEY_CHECKS = 1;');
  return Buffer.from(lines.join('\n'), 'utf8');
}

async function listDatabaseBackups(req, res, next) {
  try {
    const backups = await DatabaseBackup.findAll({
      order: [['createdAt', 'DESC']],
      include: [{ model: User, as: 'creator', attributes: ['id', 'full_name', 'username'] }],
    });
    return res.status(200).json({ success: true, data: backups });
  } catch (error) {
    return next(error);
  }
}

async function createDatabaseBackup(req, res, next) {
  try {
    const backupDir = path.join(env.storage.basePath, 'backups');
    fs.mkdirSync(backupDir, { recursive: true });

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const fileName = 'backup_gbk_dms_' + timestamp + '.sql';
    const relPath = path.join('backups', fileName).replace(/\\/g, '/');
    const fullPath = path.join(env.storage.basePath, relPath);

    const sqlBuffer = await generateSqlDumpBuffer();
    fs.writeFileSync(fullPath, sqlBuffer);

    const record = await DatabaseBackup.create({
      file_name: fileName,
      file_path: relPath,
      file_size: sqlBuffer.length,
      backup_type: 'manual',
      notes: req.body.notes || 'Backup penuh database MySQL 8',
      created_by: req.user.id,
    });

    await AuditLog.create({
      user_id: req.user.id,
      action: 'CREATE_DB_BACKUP',
      module: 'system',
      target_id: record.id,
      description: 'Membuat backup database MySQL: ' + fileName,
      ip_address: getClientIp(req),
    });

    return res.status(201).json({
      success: true,
      message: 'Backup database berhasil dibuat (' + fileName + ').',
      data: record,
    });
  } catch (error) {
    return next(error);
  }
}

async function downloadDatabaseBackup(req, res, next) {
  try {
    const item = await DatabaseBackup.findByPk(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Arsip backup tidak ditemukan.' });
    const fullPath = path.join(env.storage.basePath, item.file_path);
    if (!fs.existsSync(fullPath)) return res.status(404).json({ success: false, message: 'File .sql tidak ditemukan di server.' });
    return res.download(fullPath, item.file_name);
  } catch (error) {
    return next(error);
  }
}

async function restoreDatabaseBackup(req, res, next) {
  try {
    const item = await DatabaseBackup.findByPk(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Arsip backup tidak ditemukan.' });
    const fullPath = path.join(env.storage.basePath, item.file_path);
    if (!fs.existsSync(fullPath)) return res.status(404).json({ success: false, message: 'File .sql tidak ditemukan di server.' });

    const sqlContent = fs.readFileSync(fullPath, 'utf8');
    const statements = sqlContent
      .split(/;\r?\n/)
      .map((s) => s.trim())
      .filter((s) => s && !s.startsWith('--'));

    for (const stmt of statements) {
      await sequelize.query(stmt);
    }

    await AuditLog.create({
      user_id: req.user.id,
      action: 'RESTORE_DB_BACKUP',
      module: 'system',
      target_id: item.id,
      description: 'Memulihkan database MySQL dari file backup: ' + item.file_name,
      ip_address: getClientIp(req),
    });

    return res.status(200).json({
      success: true,
      message: 'Database berhasil dipulihkan (restore) dari ' + item.file_name + '.',
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listUsersAndRoles,
  createUserAccount,
  updateUserAccount,
  deleteUserAccount,
  getSystemSettings,
  updateSystemSettings,
  getSystemAuditLogs,
  listDatabaseBackups,
  createDatabaseBackup,
  downloadDatabaseBackup,
  restoreDatabaseBackup,
};
