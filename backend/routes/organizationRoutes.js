const express = require('express');
const router = express.Router();
const orgController = require('../controllers/organizationController');
const { authenticate, authorizePermission } = require('../middleware/authMiddleware');

router.use(authenticate);

router.get('/positions', authorizePermission('management.manage'), orgController.listPositions);
router.post('/positions', authorizePermission('management.manage'), orgController.createPosition);
router.delete('/positions/:id', authorizePermission('management.manage'), orgController.deletePosition);

router.get('/tree', authorizePermission('management.manage'), orgController.getOrganizationTree);

router.get('/boards', authorizePermission('management.manage'), orgController.listBoards);
router.post('/boards', authorizePermission('management.manage'), orgController.createBoard);
router.put('/boards/:id', authorizePermission('management.manage'), orgController.updateBoard);
router.delete('/boards/:id', authorizePermission('management.manage'), orgController.deleteBoard);

module.exports = router;
