const express = require('express');
const { getReportData, exportReportExcel } = require('../controllers/reportController');
const { authenticateToken, authorizePermissions } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/data', authenticateToken, authorizePermissions('reports.view'), getReportData);
router.get('/export/excel', authenticateToken, authorizePermissions('reports.view'), exportReportExcel);

module.exports = router;
