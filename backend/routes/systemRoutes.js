const express = require('express');
const {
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
} = require('../controllers/systemController');
const { authenticateToken, authorizePermissions } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/users', authenticateToken, authorizePermissions('users.manage'), listUsersAndRoles);
router.post('/users', authenticateToken, authorizePermissions('users.manage'), createUserAccount);
router.put('/users/:id', authenticateToken, authorizePermissions('users.manage'), updateUserAccount);
router.delete('/users/:id', authenticateToken, authorizePermissions('users.manage'), deleteUserAccount);

router.get('/settings', authenticateToken, authorizePermissions('users.manage'), getSystemSettings);
router.put('/settings', authenticateToken, authorizePermissions('users.manage'), updateSystemSettings);

router.get('/audit-logs', authenticateToken, authorizePermissions('users.manage'), getSystemAuditLogs);

router.get('/backups', authenticateToken, authorizePermissions('system.backup'), listDatabaseBackups);
router.post('/backups', authenticateToken, authorizePermissions('system.backup'), createDatabaseBackup);
router.get('/backups/:id/download', authenticateToken, authorizePermissions('system.backup'), downloadDatabaseBackup);
router.post('/backups/:id/restore', authenticateToken, authorizePermissions('system.backup'), restoreDatabaseBackup);

module.exports = router;
