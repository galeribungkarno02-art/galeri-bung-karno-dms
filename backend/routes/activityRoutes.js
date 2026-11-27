const express = require('express');
const router = express.Router();
const activityController = require('../controllers/activityController');
const { authenticate, authorizePermission } = require('../middleware/authMiddleware');

router.use(authenticate);

router.get('/', authorizePermission('activities.view'), activityController.listActivities);
router.get('/:id', authorizePermission('activities.view'), activityController.getActivityDetail);
router.post('/', authorizePermission('activities.manage'), activityController.createActivity);
router.patch('/:id/status', authorizePermission('activities.manage'), activityController.updateActivityStatus);
router.delete('/:id', authorizePermission('activities.manage'), activityController.deleteActivity);

router.post('/:id/committees', authorizePermission('activities.manage'), activityController.addCommittee);
router.delete('/committees/:committeeId', authorizePermission('activities.manage'), activityController.removeCommittee);

router.post('/:id/attendance', authorizePermission('activities.manage'), activityController.recordAttendance);

module.exports = router;
