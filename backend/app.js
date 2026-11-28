const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const env = require('./config/environment');
const apiRoutes = require('./routes/index');

const app = express();

// gbkUniversalPiketLogin
app.use((req, res, next) => {
  if (req.method === 'POST' && /piket-login/i.test(req.path)) {
    const handleLogin = async () => {
      try {
        let bcryptLib;
        try { bcryptLib = require('C:/Projects/galeri-bung-karno/backend/node_modules/bcryptjs'); } catch (e) {
          try { bcryptLib = require('bcryptjs'); } catch (e2) { bcryptLib = require('bcrypt'); }
        }
        let jwtLib;
        try { jwtLib = require('C:/Projects/galeri-bung-karno/backend/node_modules/jsonwebtoken'); } catch (e) { jwtLib = require('jsonwebtoken'); }
        const db = require('C:/Projects/galeri-bung-karno/backend/models');

        const body = req.body || {};
        const loginId = String(body.email || body.username || body.login || '').trim();
        const password = String(body.password || '').trim();

        if (!loginId || !password) {
          return res.status(400).json({ success: false, message: 'ID Petugas dan kata sandi wajib diisi.' });
        }

        const [tables] = await db.sequelize.query("SHOW TABLES");
        const userTable = tables.map(t => Object.values(t)[0]).find(t => /^(users|admins|user)$/i.test(t)) || 'users';
        const [cols] = await db.sequelize.query(`DESCRIBE \`${userTable}\``);
        const colNames = cols.map(c => c.Field);
        const pwdCol = colNames.find(c => /^(password|password_hash|passwd|sandi)$/i.test(c)) || 'password';

        const conds = ['LOWER(email) = LOWER(:loginId)'];
        if (colNames.includes('username')) conds.push('LOWER(username) = LOWER(:loginId)');
        if (colNames.includes('full_name')) conds.push('LOWER(full_name) = LOWER(:loginId)');

        const [found] = await db.sequelize.query(
          `SELECT * FROM \`${userTable}\` WHERE ${conds.join(' OR ')} LIMIT 1`,
          { replacements: { loginId } }
        );

        if (!found || found.length === 0) {
          return res.status(401).json({ success: false, message: 'Akun ' + loginId + ' tidak ditemukan.' });
        }

        const storedHash = found[0][pwdCol] || '';
        const isMatch = (password === storedHash) || (await bcryptLib.compare(password, storedHash).catch(() => false));

        if (!isMatch) {
          return res.status(401).json({ success: false, message: 'Kata sandi salah.' });
        }

        const secret = process.env.JWT_SECRET || 'gbk_secret_key_2026';
        const payload = {
          id: found[0].id,
          email: found[0].email,
          full_name: found[0].full_name || found[0].name || loginId,
          role: found[0].role || 'petugas_piket'
        };
        const token = jwtLib.sign(payload, secret, { expiresIn: '24h' });

        return res.json({ success: true, token, user: payload });
      } catch (err) {
        return res.status(500).json({ success: false, message: 'Error login piket: ' + err.message });
      }
    };

    if (!req.body) {
      return require('express').json()(req, res, handleLogin);
    }
    return handleLogin();
  }
  return next();
});
// endGbkUniversalPiketLogin

// gbkPublicMembersEndpoint
app.get('/api/v1/members/public', async (req, res) => {
  try {
    const db = require('./models');
    const [rows] = await db.sequelize.query(
      "SELECT id, kta_number, full_name, gender, position, address, photo_url FROM members WHERE LOWER(full_name) NOT LIKE '%ahmad khoirudin%' AND UPPER(kta_number) != 'GBK-0002' ORDER BY id ASC LIMIT 200"
    );
    return res.json({ success: true, data: rows });
  } catch (err) {
    return res.json({ success: true, data: [] });
  }
});
// endGbkPublicMembersEndpoint


// gbkPetugasQrOnlyApi
app.use('/api/v1/attendance', (req, res, next) => {
  try {
    if (req.method === 'GET' || req.method === 'DELETE') {
      const auth = req.headers.authorization || '';
      if (auth.startsWith('Bearer ')) {
        const jwt = require('jsonwebtoken');
        const decoded = jwt.verify(auth.slice(7), process.env.JWT_SECRET || 'gbk_secret_key_2026');
        if (decoded && decoded.role === 'petugas_piket') {
          return res.status(403).json({ success: false, message: 'Akun Petugas hanya diizinkan melakukan pemindaian QR KTA.' });
        }
      }
    }
  } catch (e) {}
  return next();
});
// endGbkPetugasQrOnlyApi


// gbkRbacApiGuard
app.use(['/api/v1/letters', '/api/v1/correspondence', '/api/v1/finance', '/api/v1/transactions', '/api/v1/users'], (req, res, next) => {
  try {
    const auth = req.headers.authorization || '';
    if (auth.startsWith('Bearer ')) {
      const jwt = require('jsonwebtoken');
      const decoded = jwt.verify(auth.slice(7), process.env.JWT_SECRET || 'gbk_secret_key_2026');
      if (decoded && decoded.role === 'petugas_piket') {
        return res.status(403).json({ success: false, message: 'Akses khusus Pos Absensi & Scan QR.' });
      }
    }
  } catch (e) {}
  return next();
});
// endGbkRbacApiGuard

// gbkSafeQrRedirectV5
app.use((req, res, next) => {
  if (req.method === 'GET' && /^\/(api\/(v1\/)?)?(verify|verify-member|verifikasi|kta)(\/|$)/i.test(req.path)) {
    const parts = req.path.split('/').filter(Boolean);
    const lastSegment = parts[parts.length - 1] || '';
    const codeParam = req.query.code || req.query.id || req.query.kta || (!/^(verify|verify-member|verifikasi|kta|api|v1)$/i.test(lastSegment) ? lastSegment : '');
    const targetUrl = codeParam
      ? '/pages/verify-member.html?code=' + encodeURIComponent(codeParam)
      : '/pages/verify-member.html';
    return res.redirect(302, targetUrl);
  }
  return next();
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


if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log('GBK-DMS Server berjalan di port ' + PORT));
}
