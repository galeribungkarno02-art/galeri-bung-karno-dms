const express = require('express');
const router = express.Router();
const { sequelize } = require('../config/database');
const env = require('../config/environment');
const authRoutes = require('./authRoutes');
const memberRoutes = require('./memberRoutes');
const cardRoutes = require('./cardRoutes');
const organizationRoutes = require('./organizationRoutes');
const dashboardRoutes = require('./dashboardRoutes');
const letterRoutes = require('./letterRoutes');
const archiveRoutes = require('./archiveRoutes');
const activityRoutes = require('./activityRoutes');
const financeRoutes = require('./financeRoutes');
const userRoutes = require('./userRoutes');

router.get('/health', async (req, res) => {
  try {
    await sequelize.authenticate();
    res.status(200).json({
      success: true, application: env.app.name, environment: env.app.env,
      database: { status: 'CONNECTED', name: env.db.name, host: env.db.host },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(503).json({
      success: false, application: env.app.name,
      database: { status: 'DISCONNECTED', error: error.message },
      timestamp: new Date().toISOString()
    });
  }
});

router.use('/auth', authRoutes);
router.use('/members', memberRoutes);
router.use('/cards', cardRoutes);
router.use('/organization', organizationRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/letters', letterRoutes);
router.use('/archives', archiveRoutes);
router.use('/activities', activityRoutes);
router.use('/finance', financeRoutes);
router.use('/users', userRoutes);

module.exports = router;

