const express = require('express');
const {
  listMemberCards,
  generateMemberCard,
  getMemberCardDetail,
  updateMemberCardStatus,
  publicVerifyCard,
  publicGetCardPhoto,
} = require('../controllers/memberCardController');
const { authenticateToken, authorizePermissions } = require('../middleware/authMiddleware');

const router = express.Router();

// Endpoint Publik Verifikasi QR Code (Tanpa Login & Tanpa Mengekspos NIK/Rekening)
router.get('/public/verify', publicVerifyCard);
router.get('/public/photo/:regNumber', publicGetCardPhoto);

// Endpoint Terproteksi Manajemen KTA Digital
router.get('/', authenticateToken, authorizePermissions('members.view'), listMemberCards);
router.post('/generate', authenticateToken, authorizePermissions('members.manage'), generateMemberCard);
router.get('/:id', authenticateToken, authorizePermissions('self.profile'), getMemberCardDetail);
router.patch('/:id/status', authenticateToken, authorizePermissions('members.manage'), updateMemberCardStatus);

module.exports = router;
