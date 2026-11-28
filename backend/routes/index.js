const express = require('express');
const healthRoutes = require('./healthRoutes');
const authRoutes = require('./authRoutes');
const dashboardRoutes = require('./dashboardRoutes');
const memberRoutes = require('./memberRoutes');
const memberCardRoutes = require('./memberCardRoutes');
const organizationRoutes = require('./organizationRoutes');
const administrationRoutes = require('./administrationRoutes');
const activityRoutes = require('./activityRoutes');
const financeRoutes = require('./financeRoutes');

const router = express.Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/members', memberRoutes);
router.use('/member-cards', memberCardRoutes);
router.use('/organization', organizationRoutes);
router.use('/administration', administrationRoutes);
router.use('/activities', activityRoutes);
router.use('/finance', financeRoutes);

module.exports = router;
