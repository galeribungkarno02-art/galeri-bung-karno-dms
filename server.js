const env = require('./backend/config/environment');
const app = require('./backend/app');
const { testDatabaseConnection } = require('./backend/config/database');

async function startServer() {
  console.log('==============================================================');
  console.log(` Memulai ${env.appName}`);
  console.log('==============================================================');
  await testDatabaseConnection();
  const server = app.listen(env.port, () => {
    console.log(`[SERVER] Berjalan aktif di ${env.appUrl} (Mode: ${env.nodeEnv})`);
    console.log(`[SERVER] Cek kesehatan API: ${env.appUrl}/api/health`);
  });
  process.on('SIGINT', () => {
    server.close(() => process.exit(0));
  });
}

startServer();
