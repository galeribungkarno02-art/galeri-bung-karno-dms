require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const fs = require('fs');
const path = require('path');
const models = require('../backend/models');
const { runFullDatabaseBackupToGoogle } = require('../backend/services/googleBackup');

const logFile = path.join(__dirname, '..', 'backups', 'nightly-backup.log');

function writeLog(status, detail) {
  const ts = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Jakarta' });
  const line = `[${ts} WIB] [${status}] ${detail}\n`;
  fs.appendFileSync(logFile, line, 'utf8');
  console.log(line.trim());
}

(async () => {
  try {
    writeLog('START', 'Memulai pencadangan otomatis 25 tabel MySQL ke Google Sheets & Google Drive...');
    await models.sequelize.authenticate();

    const timeout = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Timeout 60 detik saat mengirim data ke Google Apps Script.')), 60000)
    );

    const res = await Promise.race([runFullDatabaseBackupToGoogle(), timeout]);
    writeLog('SUCCESS', 'Cadangan selesai dikirim: ' + JSON.stringify(res));

    await models.sequelize.close();
    process.exit(0);
  } catch (err) {
    writeLog('ERROR', err.message || String(err));
    try { await models.sequelize.close(); } catch (_) {}
    process.exit(1);
  }
})();
