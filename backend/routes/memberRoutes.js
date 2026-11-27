const express = require('express');
const router = express.Router();
const memberController = require('../controllers/memberController');
const { authenticate, authorizePermission } = require('../middleware/authMiddleware');
const { uploadMemberPhoto, uploadMemberDocument } = require('../middleware/uploadMiddleware');

router.use(authenticate);

router.get('/next-number', authorizePermission('members.create'), memberController.getNextNumber);
router.get('/export/excel', authorizePermission('members.export'), memberController.exportExcel);
router.post('/import/excel', authorizePermission('members.create'), uploadMemberDocument.single('file'), memberController.importExcel);
router.get('/documents/:docId/download', authorizePermission('members.view'), memberController.downloadDocument);
router.delete('/documents/:docId', authorizePermission('members.update'), memberController.deleteDocument);

router.get('/', authorizePermission('members.view'), memberController.listMembers);
router.get('/:id', authorizePermission('members.view'), memberController.getMemberById);
router.get('/:id/photo', authorizePermission('members.view'), memberController.getMemberPhoto);
router.post('/', authorizePermission('members.create'), uploadMemberPhoto.single('photo'), memberController.createMember);
router.put('/:id', authorizePermission('members.update'), uploadMemberPhoto.single('photo'), memberController.updateMember);
router.delete('/:id', authorizePermission('members.delete'), memberController.deleteMember);
router.post('/:id/documents', authorizePermission('members.update'), uploadMemberDocument.single('document'), memberController.uploadDocument);

module.exports = router;
