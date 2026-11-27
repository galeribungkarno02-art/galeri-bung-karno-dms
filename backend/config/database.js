const { Sequelize } = require('sequelize');
const env = require('./environment');

const sequelize = new Sequelize(env.db.name, env.db.user, env.db.pass, {
  host: env.db.host,
  port: env.db.port,
  dialect: 'mysql',
  timezone: '+07:00',
  logging: env.app.env === 'development' ? (msg) => console.log(`[SQL] ${msg}`) : false,
  pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
  define: { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci', timestamps: true, underscored: true }
});

async function testDatabaseConnection() {
  try {
    await sequelize.authenticate();
    console.log(`[DATABASE] Berhasil terhubung ke MySQL (${env.db.name} @ ${env.db.host}:${env.db.port})`);
    return true;
  } catch (error) {
    console.error('[DATABASE ERROR] Gagal terhubung ke MySQL:', error.message);
    return false;
  }
}

module.exports = { sequelize, testDatabaseConnection };
