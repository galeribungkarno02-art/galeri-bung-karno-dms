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

app.listen(env.app.port, () => {
    console.log(`[SERVER] Aplikasi berjalan aktif di ${env.app.url}`);
  });
}
startServer();



