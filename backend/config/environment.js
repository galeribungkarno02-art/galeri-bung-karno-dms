const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

module.exports = {
  app: {
    name: process.env.APP_NAME || 'GALERI BUNG KARNO - DIGITAL MANAGEMENT SYSTEM',
    env: process.env.NODE_ENV || 'development',
    port: parseInt(process.env.PORT, 10) || 3000,
    url: process.env.APP_URL || 'http://localhost:3000'
  },
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    name: process.env.DB_NAME || 'db_galeri_bung_karno',
    user: process.env.DB_USER || 'root',
    pass: process.env.DB_PASS || ''
  },
  security: {
    jwtSecret: process.env.JWT_SECRET,
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
    sessionSecret: process.env.SESSION_SECRET,
    sessionMaxAge: parseInt(process.env.SESSION_MAX_AGE, 10) || 28800000
  },
  storage: {
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE, 10) || 5242880,
    rootPath: path.resolve(__dirname, '../../storage')
  }
};
