const env = require('./environment');
const dbConfig = {
  username: env.db.user,
  password: env.db.pass,
  database: env.db.name,
  host: env.db.host,
  port: env.db.port,
  dialect: 'mysql',
  timezone: '+07:00'
};
module.exports = { development: dbConfig, test: dbConfig, production: dbConfig };
