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

app.listen(env.app.port, () => {
    console.log(`[SERVER] Aplikasi berjalan aktif di ${env.app.url}`);
  });
}
startServer();



