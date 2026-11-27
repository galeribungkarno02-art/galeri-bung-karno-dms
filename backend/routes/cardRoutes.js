const express = require('express');
const router = express.Router();
const cardController = require('../controllers/cardController');
const { authenticate, authorizePermission } = require('../middleware/authMiddleware');

// Endpoint publik untuk pemindaian QR Code & pengecekan nomor registrasi
router.get('/public/verify', cardController.publicVerifyCard);
router.get('/qr/:token', cardController.getCardQrImage);

// Endpoint terproteksi untuk pengelolaan kartu
router.use(authenticate);
router.get('/', authorizePermission('cards.manage'), cardController.listCards);
router.post('/generate', authorizePermission('cards.manage'), cardController.generateCard);
router.patch('/:id/revoke', authorizePermission('cards.manage'), cardController.revokeCard);

module.exports = router;
