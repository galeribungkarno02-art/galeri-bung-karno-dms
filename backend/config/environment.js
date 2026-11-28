const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  appName: process.env.APP_NAME || 'GALERI BUNG KARNO - DIGITAL MANAGEMENT SYSTEM',
  port: parseInt(process.env.APP_PORT, 10) || 3000,
  appUrl: process.env.APP_URL || 'http://localhost:3000',
  productionDomain: process.env.PRODUCTION_DOMAIN || 'https://galeribungkarno.or.id',
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    name: process.env.DB_NAME || 'db_galeri_bung_karno',
    user: process.env.DB_USER || 'root',
    pass: process.env.DB_PASS || '',
    dialect: process.env.DB_DIALECT || 'mysql',
  },
  security: {
    jwtSecret: process.env.JWT_SECRET || 'default_dev_secret_change_in_production',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
    sessionSecret: process.env.SESSION_SECRET || 'default_session_secret',
    bcryptSaltRounds: parseInt(process.env.BCRYPT_SALT_ROUNDS, 10) || 12,
  },
  storage: {
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE, 10) || 5 * 1024 * 1024,
    basePath: path.resolve(__dirname, '../../', process.env.STORAGE_PATH || 'storage'),
  },
};
