const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { authenticate, authorizePermission } = require('../middleware/authMiddleware');

router.use(authenticate);
router.get('/summary', authorizePermission('dashboard.view'), dashboardController.getDashboardSummary);

module.exports = router;
