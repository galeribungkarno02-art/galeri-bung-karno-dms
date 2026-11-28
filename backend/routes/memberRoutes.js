const express = require('express');
const {
  getNextRegistrationNumber,
  listMembers,
  getMemberDetail,
  createMember,
  updateMember,
  deleteMember,
  getMemberPhoto,
  uploadDocumentForMember,
  downloadMemberDocument,
  exportMembersExcel,
  importMembersExcel,
} = require('../controllers/memberController');
const { authenticateToken, authorizePermissions } = require('../middleware/authMiddleware');
const { uploadMemberPhoto, uploadMemberDocument, uploadExcelImport } = require('../middleware/uploadMiddleware');
const { validateMemberPayload } = require('../validations/memberValidation');

const router = express.Router();

// Rute utilitas & ekspor/impor Excel
router.get('/next-number', authenticateToken, authorizePermissions('members.manage'), getNextRegistrationNumber);
router.get('/export/excel', authenticateToken, authorizePermissions('members.view'), exportMembersExcel);
router.post('/import/excel', authenticateToken, authorizePermissions('members.manage'), uploadExcelImport.single('file'), importMembersExcel);

// CRUD Anggota (25 Field + Pas Foto 3x4)
router.get('/', authenticateToken, authorizePermissions('members.view'), listMembers);
router.get('/:id', authenticateToken, authorizePermissions('members.view'), getMemberDetail);
router.post('/', authenticateToken, authorizePermissions('members.manage'), uploadMemberPhoto.single('photo'), validateMemberPayload, createMember);
router.put('/:id', authenticateToken, authorizePermissions('members.manage'), uploadMemberPhoto.single('photo'), validateMemberPayload, updateMember);
router.delete('/:id', authenticateToken, authorizePermissions('members.manage'), deleteMember);

// Pas Foto & Dokumen Pendukung Anggota (Terlindungi)
router.get('/:id/photo', authenticateToken, authorizePermissions('members.view'), getMemberPhoto);
router.post('/:id/documents', authenticateToken, authorizePermissions('members.manage'), uploadMemberDocument.single('document'), uploadDocumentForMember);
router.get('/:id/documents/:docId/download', authenticateToken, authorizePermissions('members.view'), downloadMemberDocument);

module.exports = router;
