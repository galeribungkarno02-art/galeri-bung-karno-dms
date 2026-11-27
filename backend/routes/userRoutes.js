const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticate, authorizePermission } = require('../middleware/authMiddleware');

router.use(authenticate);
router.use(authorizePermission('users.manage'));

router.get('/roles', userController.listRoles);
router.get('/audit-logs', userController.listAuditLogs);
router.get('/', userController.listUsers);
router.post('/', userController.createUser);
router.put('/:id', userController.updateUser);
router.delete('/:id', userController.deleteUser);

module.exports = router;
