const { Sequelize } = require('sequelize');
const env = require('./environment');

const sequelize = new Sequelize(env.db.name, env.db.user, env.db.pass, {
  host: env.db.host,
  port: env.db.port,
  dialect: env.db.dialect,
  logging: env.nodeEnv === 'development' ? (msg) => console.log(`[SQL] ${msg}`) : false,
  timezone: '+07:00',
  define: {
    charset: 'utf8mb4',
    collate: 'utf8mb4_unicode_ci',
    timestamps: true,
    underscored: false,
  },
  pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
});

async function testDatabaseConnection() {
  try {
    await sequelize.authenticate();
    console.log(`[DATABASE] Berhasil terhubung ke MySQL (${env.db.name} @ ${env.db.host}:${env.db.port})`);
    return true;
  } catch (error) {
    console.error('[DATABASE] Gagal terhubung ke MySQL:', error.message);
    return false;
  }
}

module.exports = { sequelize, testDatabaseConnection };
