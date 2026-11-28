const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const env = require('./config/environment');
const apiRoutes = require('./routes/index');

const app = express();


// gbkQrRedirectHandler: Alihkan URL hasil scan QR KTA ke halaman visual verify-member.html
app.get(['/verify', '/verify/:code', '/verify-member', '/verify-member/:code', '/api/v1/verify/:code', '/api/verify/:code'], (req, res) => {
  const codeParam = req.params.code || req.query.code || req.query.id || '';
  const targetUrl = codeParam
    ? '/pages/verify-member.html?code=' + encodeURIComponent(codeParam)
    : '/pages/verify-member.html';
  return res.redirect(302, targetUrl);
});

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: env.app.url, credentials: true }));
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, max: 300 }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

app.use(express.static(path.join(__dirname, '../frontend')));
app.use('/api/v1', apiRoutes);

app.get('/', (req, res) => res.sendFile(path.join(__dirname, '../frontend/index.html')));
app.use((req, res) => res.status(404).json({ success: false, message: 'Endpoint tidak ditemukan.' }));
app.use((err, req, res, next) => {
  console.error('[SERVER ERROR]', err);
  res.status(err.status || 500).json({
    success: false,
    message: env.app.env === 'development' ? err.message : 'Terjadi kesalahan internal pada server.'
  });
});

module.exports = app;
