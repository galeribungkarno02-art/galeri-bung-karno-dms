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



