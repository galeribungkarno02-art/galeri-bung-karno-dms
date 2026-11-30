const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const rootDir = __dirname;
const backupDir = path.join(rootDir, 'backups');
if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });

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

const stamp = new Date(Date.now() + 7 * 3600 * 1000).toISOString().replace(/[:.]/g, '-').slice(0, 19);
const sqlFile = path.join(backupDir, `${dbName}_auto_${stamp}.sql`);
const jsonFile = path.join(backupDir, `${dbName}_auto_${stamp}.json`);

const dumpCandidates = [
  'mysqldump',
  'C:\\xampp\\mysql\\bin\\mysqldump.exe',
  'C:\\laragon\\bin\\mysql\\current\\bin\\mysqldump.exe',
  'C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysqldump.exe'
];
let dumpBin = null;
for (const c of dumpCandidates) {
  try {
    if (c === 'mysqldump') {
      execSync('where mysqldump', { stdio: 'ignore' });
      dumpBin = c;
      break;
    } else if (fs.existsSync(c)) {
      dumpBin = `"${c}"`;
      break;
    }
  } catch (e) {}
}

if (dumpBin) {
  const passArg = dbPass ? `-p"${dbPass}"` : '';
  const cmd = `${dumpBin} -h ${dbHost} -P ${dbPort} -u ${dbUser} ${passArg} --routines --triggers --single-transaction "${dbName}" > "${sqlFile}"`;
  execSync(cmd, { shell: 'cmd.exe', stdio: 'ignore' });
}

(async () => {
  try {
    const models = require(path.join(rootDir, 'backend', 'models'));
    const snapshot = { created_at: new Date().toISOString(), database: dbName, tables: {} };
    for (const key of Object.keys(models)) {
      if (['sequelize', 'Sequelize'].includes(key)) continue;
      const m = models[key];
      if (m && typeof m.findAll === 'function') {
        snapshot.tables[key] = await m.findAll({ raw: true }).catch(() => []);
      }
    }
    fs.writeFileSync(jsonFile, JSON.stringify(snapshot, null, 2), 'utf8');
  } catch (e) {}

  // Hapus file backup yang berusia lebih dari 30 hari agar penyimpanan tetap lega
  const maxAgeMs = 30 * 24 * 60 * 60 * 1000;
  for (const f of fs.readdirSync(backupDir)) {
    const fp = path.join(backupDir, f);
    const stat = fs.statSync(fp);
    if (stat.isFile() && (Date.now() - stat.mtimeMs) > maxAgeMs) {
      fs.unlinkSync(fp);
    }
  }
  console.log('[OK] Backup otomatis selesai:', stamp);
  process.exit(0);
})();
