const express = require('express');
const { getDashboardSummary } = require('../controllers/dashboardController');
const { authenticateToken } = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/dashboard/summary
router.get('/summary', authenticateToken, getDashboardSummary);

module.exports = router;
