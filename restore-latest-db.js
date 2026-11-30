const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const rootDir = __dirname;
const backupDir = path.join(rootDir, 'backups');

if (!fs.existsSync(backupDir)) {
  console.error('[ERROR] Folder backups tidak ditemukan.');
  process.exit(1);
}

const sqlFiles = fs.readdirSync(backupDir)
  .filter(f => f.endsWith('.sql'))
  .map(f => ({ name: f, full: path.join(backupDir, f), mtime: fs.statSync(path.join(backupDir, f)).mtimeMs }))
  .sort((a, b) => b.mtime - a.mtime);

if (!sqlFiles.length) {
  console.error('[ERROR] Tidak ada file backup .sql di folder backups.');
  process.exit(1);
}

const latest = sqlFiles[0];
const envConfig = {};
for (const envPath of [path.join(rootDir, '.env'), path.join(rootDir, 'backend', '.env')]) {
  if (fs.existsSync(envPath)) {
    for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m) envConfig[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    }
  }
}

const dbHost = envConfig.DB_HOST || '127.0.0.1';
const dbPort = envConfig.DB_PORT || '3306';
const dbUser = envConfig.DB_USER || 'root';
const dbPass = envConfig.DB_PASSWORD || envConfig.DB_PASS || '';
const dbName = envConfig.DB_NAME || 'db_galeri_bung_karno';

const mysqlCandidates = [
  'mysql',
  'C:\\xampp\\mysql\\bin\\mysql.exe',
  'C:\\laragon\\bin\\mysql\\current\\bin\\mysql.exe',
  'C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysql.exe'
];
let mysqlBin = null;
for (const c of mysqlCandidates) {
  try {
    if (c === 'mysql') {
      execSync('where mysql', { stdio: 'ignore' });
      mysqlBin = c;
      break;
    } else if (fs.existsSync(c)) {
      mysqlBin = `"${c}"`;
      break;
    }
  } catch (e) {}
}

if (!mysqlBin) {
  console.error('[ERROR] Binary mysql.exe tidak ditemukan.');
  process.exit(1);
}

const passArg = dbPass ? `-p"${dbPass}"` : '';
const cmd = `${mysqlBin} -h ${dbHost} -P ${dbPort} -u ${dbUser} ${passArg} "${dbName}" < "${latest.full}"`;
execSync(cmd, { shell: 'cmd.exe', stdio: 'inherit' });
console.log('[OK] Database berhasil dipulihkan dari:', latest.name);
