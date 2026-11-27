const express = require('express');
const router = express.Router();
const memberPortalController = require('../controllers/memberPortalController');
const mw = require('../middleware/authMiddleware');
const authGuard = typeof mw === 'function' ? mw : (mw.auth || mw.authenticateToken || mw.verifyToken || mw.protect || Object.values(mw)[0]);

router.get('/me', authGuard, memberPortalController.getMyPortalData);
router.put('/me', authGuard, memberPortalController.updateMyProfile);

router.get('/verify/:code', memberPortalController.verifyMemberPublic);

router.post('/register', memberPortalController.registerMemberPublic);

router.get('/admin-docs/:memberId', memberPortalController.getMemberDocumentsForAdmin);

router.get('/agenda-notifications', memberPortalController.getAgendaNotifications);

module.exports = router;

