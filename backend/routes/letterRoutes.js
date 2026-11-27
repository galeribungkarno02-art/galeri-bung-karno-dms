const express = require('express');
const router = express.Router();
const letterController = require('../controllers/letterController');
const { authenticate, authorizePermission } = require('../middleware/authMiddleware');
const { uploadMemberDocument } = require('../middleware/uploadMiddleware');

router.use(authenticate);
router.use(authorizePermission('letters.manage'));

router.get('/incoming', letterController.listIncomingLetters);
router.post('/incoming', uploadMemberDocument.single('file'), letterController.createIncomingLetter);
router.delete('/incoming/:id', letterController.deleteIncomingLetter);
router.get('/outgoing/next-number', letterController.getNextOutgoingNumber);
router.get('/outgoing', letterController.listOutgoingLetters);
router.post('/outgoing', uploadMemberDocument.single('file'), letterController.createOutgoingLetter);
router.delete('/outgoing/:id', letterController.deleteOutgoingLetter);
router.get('/download/:type/:id', letterController.downloadLetterFile);
router.get('/dispositions', letterController.listDispositions);
router.post('/dispositions', letterController.createDisposition);
router.patch('/dispositions/:id', letterController.updateDispositionStatus);

module.exports = router;
