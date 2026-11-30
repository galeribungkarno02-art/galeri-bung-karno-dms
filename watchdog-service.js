const http = require('http');
const { execSync } = require('child_process');

const req = http.get('http://127.0.0.1:3000/api/dashboard', { timeout: 5000 }, (res) => {
  if (res.statusCode >= 500) {
    execSync('schtasks /Run /TN "GBK_DMS_Node_Server"', { stdio: 'ignore' });
  }
  process.exit(0);
});

req.on('error', () => {
  try {
    execSync('schtasks /Run /TN "GBK_DMS_Node_Server"', { stdio: 'ignore' });
  } catch (e) {}
  process.exit(0);
});

req.on('timeout', () => {
  req.destroy();
});
