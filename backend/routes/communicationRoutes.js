const express = require('express');
const {
  listAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
  downloadAnnouncementAttachment,
  listMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} = require('../controllers/communicationController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');
const { uploadArchiveDocument } = require('../middleware/uploadMiddleware');

const router = express.Router();

// Rute Pengumuman
router.get('/announcements', authenticateToken, listAnnouncements);
router.post('/announcements', authenticateToken, authorizeRoles('SUPER_ADMIN', 'ADMIN', 'OPERATOR'), uploadArchiveDocument.single('attachment'), createAnnouncement);
router.put('/announcements/:id', authenticateToken, authorizeRoles('SUPER_ADMIN', 'ADMIN', 'OPERATOR'), uploadArchiveDocument.single('attachment'), updateAnnouncement);
router.delete('/announcements/:id', authenticateToken, authorizeRoles('SUPER_ADMIN', 'ADMIN'), deleteAnnouncement);
router.get('/announcements/:id/download', authenticateToken, downloadAnnouncementAttachment);

// Rute Notifikasi Pribadi
router.get('/notifications', authenticateToken, listMyNotifications);
router.patch('/notifications/read-all', authenticateToken, markAllNotificationsRead);
router.patch('/notifications/:id/read', authenticateToken, markNotificationRead);

module.exports = router;
