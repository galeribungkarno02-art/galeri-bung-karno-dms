const express = require('express');
const { getSystemHealth } = require('../controllers/healthController');
const router = express.Router();
router.get('/', getSystemHealth);
module.exports = router;
