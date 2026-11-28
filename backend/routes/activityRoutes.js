const express = require('express');
const {
  listActivities,
  getActivityDetail,
  createActivity,
  updateActivity,
  deleteActivity,
  getActivityPhoto,
  addActivityParticipant,
  removeActivityParticipant,
  recordParticipantAttendance,
} = require('../controllers/activityController');
const { authenticateToken, authorizePermissions } = require('../middleware/authMiddleware');
const { uploadActivityMedia } = require('../middleware/uploadMiddleware');

const router = express.Router();

const uploadFields = uploadActivityMedia.fields([
  { name: 'photo', maxCount: 1 },
  { name: 'attachment', maxCount: 1 },
]);

router.get('/', authenticateToken, authorizePermissions('activities.manage'), listActivities);
router.get('/:id', authenticateToken, authorizePermissions('activities.manage'), getActivityDetail);
router.get('/:id/photo', authenticateToken, authorizePermissions('activities.manage'), getActivityPhoto);
router.post('/', authenticateToken, authorizePermissions('activities.manage'), uploadFields, createActivity);
router.put('/:id', authenticateToken, authorizePermissions('activities.manage'), uploadFields, updateActivity);
router.delete('/:id', authenticateToken, authorizePermissions('activities.manage'), deleteActivity);

// Peserta & Daftar Kehadiran
router.post('/:id/participants', authenticateToken, authorizePermissions('activities.manage'), addActivityParticipant);
router.delete('/:id/participants/:participantId', authenticateToken, authorizePermissions('activities.manage'), removeActivityParticipant);
router.post('/:id/attendance', authenticateToken, authorizePermissions('activities.manage'), recordParticipantAttendance);

module.exports = router;
