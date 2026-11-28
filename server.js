const env = require('./backend/config/environment');
const app = require('./backend/app');
const { testDatabaseConnection } = require('./backend/config/database');

async function startServer() {
  console.log('================================================================');
  console.log(`  ${env.app.name}`);
  console.log('================================================================');
  await testDatabaseConnection();
app.use('/api/v1/attendance', require('./backend/routes/attendanceRoutes'));
app.use('/api/v1/member-portal', require('./backend/routes/memberPortalRoutes'));
  
// gbkSafeQrRedirect
app.get(['/verify', '/verify/:code', '/verify-member', '/verify-member/:code', '/api/verify/:code', '/api/v1/verify/:code'], (req, res) => {
  const codeParam = req.params.code || req.query.code || req.query.id || '';
  return res.redirect(302, codeParam ? '/pages/verify-member.html?code=' + encodeURIComponent(codeParam) : '/pages/verify-member.html');
});




// gbkDirectPiketLogin
app.post(['/api/v1/attendance/piket-login', '/api/attendance/piket-login'], async (req, res) => {
  try {
    let bcryptLib;
    try { bcryptLib = require('./backend/node_modules/bcryptjs'); } catch (e) {
      try { bcryptLib = require('bcryptjs'); } catch (e2) { bcryptLib = require('bcrypt'); }
    }
    let jwtLib;
    try { jwtLib = require('./backend/node_modules/jsonwebtoken'); } catch (e) { jwtLib = require('jsonwebtoken'); }
    const db = require('./backend/models');

    const loginId = String(req.body.email || req.body.username || req.body.login || '').trim();
    const password = String(req.body.password || '').trim();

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
});
// endGbkDirectPiketLogin

// gbkSmartBrowserFallback: Tangkap semua akses browser (termasuk scan QR KTA format apa pun) sebelum 404 JSON
app.use((req, res, next) => {
  if (req.method === 'GET') {
    const accept = String(req.headers.accept || '');
    const isBrowserPage = accept.includes('text/html') || !req.path.startsWith('/api/');
    const isQrLike = /(verify|verifikasi|kta|member|anggota|scan|qr|check|absen|gbk)/i.test(req.path);

    if (isQrLike || isBrowserPage) {
      const segments = req.path.split('/').filter(Boolean);
      const lastSeg = segments[segments.length - 1] || '';
      const rawCode = req.query.code || req.query.id || req.query.kta || req.query.member_code ||
        (!/^(api|v1|pages|verify|verify-member|verifikasi|kta|member|anggota|scan|qr|index\.html)$/i.test(lastSeg) ? lastSeg : '');

      // Jika mengakses halaman HTML yang sudah ada di folder frontend, biarkan lewat ke static middleware
      if (req.path.endsWith('.html') || req.path === '/') {
        return next();
      }

      const target = rawCode
        ? '/pages/verify-member.html?code=' + encodeURIComponent(rawCode)
        : '/pages/verify-member.html';
      return res.redirect(302, target);
    }
  }
  return next();
});

app.listen(env.app.port, () => {
    console.log(`[SERVER] Aplikasi berjalan aktif di ${env.app.url}`);
  });
}
startServer();



