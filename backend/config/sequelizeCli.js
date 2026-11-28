const env = require('./environment');
const dbConfig = {
  username: env.db.user,
  password: env.db.pass,
  database: env.db.name,
  host: env.db.host,
  port: env.db.port,
  dialect: env.db.dialect,
  timezone: '+07:00',
  define: { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
};
module.exports = { development: dbConfig, test: dbConfig, production: dbConfig };
