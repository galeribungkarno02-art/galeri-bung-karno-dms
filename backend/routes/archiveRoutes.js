const express = require('express');
const router = express.Router();
const archiveController = require('../controllers/archiveController');
const { authenticate, authorizePermission } = require('../middleware/authMiddleware');
const { uploadMemberDocument } = require('../middleware/uploadMiddleware');

router.use(authenticate);

router.get('/categories', authorizePermission('archives.view'), archiveController.listCategories);
router.get('/', authorizePermission('archives.view'), archiveController.listDocuments);
router.post('/', authorizePermission('archives.manage'), uploadMemberDocument.single('file'), archiveController.uploadArchiveDocument);
router.get('/:id/download', authorizePermission('archives.view'), archiveController.downloadArchiveDocument);
router.delete('/:id', authorizePermission('archives.manage'), archiveController.deleteArchiveDocument);

module.exports = router;
