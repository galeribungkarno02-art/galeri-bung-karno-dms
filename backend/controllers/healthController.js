const env = require('../config/environment');
const { sequelize } = require('../config/database');

async function getSystemHealth(req, res, next) {
  try {
    let dbStatus = 'disconnected';
    let dbVersion = null;
    try {
      await sequelize.authenticate();
      const [results] = await sequelize.query('SELECT VERSION() AS version');
      dbStatus = 'connected';
      dbVersion = results && results[0] ? results[0].version : 'MySQL 8';
    } catch (dbErr) {
      dbStatus = `error: ${dbErr.message}`;
    }

    return res.status(200).json({
      success: true,
      application: env.appName,
      phase: 'Phase 1 - Project Foundation',
      environment: env.nodeEnv,
      timestamp: new Date().toISOString(),
      server: {
        status: 'online',
        nodeVersion: process.version,
        uptimeSeconds: Math.floor(process.uptime()),
      },
      database: {
        name: env.db.name,
        host: `${env.db.host}:${env.db.port}`,
        status: dbStatus,
        version: dbVersion,
      },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { getSystemHealth };
