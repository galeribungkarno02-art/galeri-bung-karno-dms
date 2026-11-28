const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

try { require('dotenv').config({ path: path.join(__dirname, 'backend', '.env') }); } catch (e) {}
try { require('dotenv').config({ path: path.join(__dirname, '.env') }); } catch (e) {}

const db = require('./backend/models');

function formatSqlValue(val) {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  if (val instanceof Date) {
    if (isNaN(val.getTime())) return 'NULL';
    return `'${val.toISOString().slice(0, 19).replace('T', ' ')}'`;
  }
  if (Buffer.isBuffer(val)) return `X'${val.toString('hex')}'`;
  const escaped = String(val)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\x00/g, '\\0');
  return `'${escaped}'`;
}

(async () => {
  try {
    await db.sequelize.authenticate();
    const dbName = db.sequelize.config.database || process.env.DB_NAME || 'gbk_dms';
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}`;

    const backupDir = path.join(__dirname, 'backups');
    if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });

    let dump = `-- Backup Database GBK-DMS (${dbName})\nSET FOREIGN_KEY_CHECKS=0;\n\n`;
    const [tables] = await db.sequelize.query('SHOW TABLES');
    const tableNames = tables.map((row) => Object.values(row)[0]);

    for (const table of tableNames) {
      const [createRows] = await db.sequelize.query(`SHOW CREATE TABLE \`${table}\``);
      dump += `DROP TABLE IF EXISTS \`${table}\`;\n${createRows[0]['Create Table']};\n\n`;

      const [rows] = await db.sequelize.query(`SELECT * FROM \`${table}\``);
      if (rows && rows.length > 0) {
        const cols = Object.keys(rows[0]).map((c) => `\`${c}\``).join(', ');
        const vals = rows.map((r) => `(${Object.values(r).map(formatSqlValue).join(', ')})`);
        dump += `INSERT INTO \`${table}\` (${cols}) VALUES\n${vals.join(',\n')};\n\n`;
      }
    }

    dump += `SET FOREIGN_KEY_CHECKS=1;\n`;

    const fileName = `gbk_dms_${stamp}.sql.gz`;
    const localFile = path.join(backupDir, fileName);
    const gzBuffer = zlib.gzipSync(Buffer.from(dump, 'utf8'));
    fs.writeFileSync(localFile, gzBuffer);
    console.log('Backup lokal berhasil:', localFile);

    const gasUrl = process.env.BACKUP_GAS_WEBHOOK_URL;
    const gasSecret = process.env.BACKUP_GAS_SECRET || 'GBK_BACKUP_SECRET_2026';

    if (gasUrl && gasUrl.startsWith('https://script.google.com/')) {
      const resp = await fetch(gasUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          secret: gasSecret,
          fileName: fileName,
          base64Data: gzBuffer.toString('base64')
        })
      });
      const result = await resp.json();
      if (result.success) {
        console.log('Unggah Google Drive berhasil:', result.fileName, '| Folder:', result.folderUrl);
      } else {
        console.error('Gagal unggah ke Google Drive:', result.message);
      }
    } else {
      console.log('Info: BACKUP_GAS_WEBHOOK_URL belum diisi di .env.');
    }

    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
    for (const f of fs.readdirSync(backupDir)) {
      if (f.endsWith('.sql.gz') && fs.statSync(path.join(backupDir, f)).mtimeMs < cutoff) {
        fs.unlinkSync(path.join(backupDir, f));
      }
    }
    process.exit(0);
  } catch (err) {
    console.error('GAGAL BACKUP:', err.message);
    process.exit(1);
  }
})();