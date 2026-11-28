const express = require('express');
const {
  listLettersIn,
  createLetterIn,
  updateLetterIn,
  deleteLetterIn,
  downloadLetterInAttachment,
  getNextLetterOutNo,
  listLettersOut,
  createLetterOut,
  updateLetterOut,
  deleteLetterOut,
  downloadLetterOutAttachment,
  listDispositions,
  createDisposition,
  updateDispositionStatus,
  listDocuments,
  uploadDocument,
  downloadOrPreviewDocument,
  deleteDocument,
} = require('../controllers/administrationController');
const { authenticateToken, authorizePermissions } = require('../middleware/authMiddleware');
const { uploadLetterAttachment, uploadArchiveDocument } = require('../middleware/uploadMiddleware');

const router = express.Router();

// Rute Surat Masuk
router.get('/letters-in', authenticateToken, authorizePermissions('administration.manage'), listLettersIn);
router.post('/letters-in', authenticateToken, authorizePermissions('administration.manage'), uploadLetterAttachment.single('attachment'), createLetterIn);
router.put('/letters-in/:id', authenticateToken, authorizePermissions('administration.manage'), uploadLetterAttachment.single('attachment'), updateLetterIn);
router.delete('/letters-in/:id', authenticateToken, authorizePermissions('administration.manage'), deleteLetterIn);
router.get('/letters-in/:id/download', authenticateToken, authorizePermissions('administration.manage'), downloadLetterInAttachment);

// Rute Surat Keluar
router.get('/letters-out/next-number', authenticateToken, authorizePermissions('administration.manage'), getNextLetterOutNo);
router.get('/letters-out', authenticateToken, authorizePermissions('administration.manage'), listLettersOut);
router.post('/letters-out', authenticateToken, authorizePermissions('administration.manage'), uploadLetterAttachment.single('attachment'), createLetterOut);
router.put('/letters-out/:id', authenticateToken, authorizePermissions('administration.manage'), uploadLetterAttachment.single('attachment'), updateLetterOut);
router.delete('/letters-out/:id', authenticateToken, authorizePermissions('administration.manage'), deleteLetterOut);
router.get('/letters-out/:id/download', authenticateToken, authorizePermissions('administration.manage'), downloadLetterOutAttachment);

// Rute Disposisi Surat
router.get('/dispositions', authenticateToken, authorizePermissions('administration.manage'), listDispositions);
router.post('/dispositions', authenticateToken, authorizePermissions('administration.manage'), createDisposition);
router.patch('/dispositions/:id/status', authenticateToken, authorizePermissions('administration.manage'), updateDispositionStatus);

// Rute Arsip Digital (DMS)
router.get('/documents', authenticateToken, authorizePermissions('administration.manage'), listDocuments);
router.post('/documents', authenticateToken, authorizePermissions('administration.manage'), uploadArchiveDocument.single('file'), uploadDocument);
router.get('/documents/:id/file', authenticateToken, authorizePermissions('administration.manage'), downloadOrPreviewDocument);
router.delete('/documents/:id', authenticateToken, authorizePermissions('administration.manage'), deleteDocument);

module.exports = router;
