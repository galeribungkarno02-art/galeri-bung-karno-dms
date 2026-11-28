document.addEventListener('DOMContentLoaded', () => {
  const btnRefresh = document.getElementById('btnCheckHealth');
  if (btnRefresh) btnRefresh.addEventListener('click', checkFoundationHealth);
  checkFoundationHealth();
});

async function checkFoundationHealth() {
  const serverBadge = document.getElementById('serverStatusBadge');
  const dbBadge = document.getElementById('dbStatusBadge');
  const detailBox = document.getElementById('healthDetailJson');
  try {
    const response = await fetch('/api/health');
    const result = await response.json();
    if (response.ok && result.success) {
      serverBadge.className = 'status-pill status-online';
      serverBadge.innerHTML = '<i class="fa-solid fa-circle-check"></i> Server Online (' + result.server.nodeVersion + ')';
      if (result.database.status === 'connected') {
        dbBadge.className = 'status-pill status-online';
        dbBadge.innerHTML = '<i class="fa-solid fa-database"></i> MySQL Terhubung (' + result.database.name + ')';
      } else {
        dbBadge.className = 'status-pill status-error';
        dbBadge.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> MySQL Terputus';
      }
    }
    if (detailBox) detailBox.textContent = JSON.stringify(result, null, 2);
  } catch (err) {
    serverBadge.className = 'status-pill status-error';
    serverBadge.innerHTML = '<i class="fa-solid fa-circle-xmark"></i> Gagal Terhubung ke Server';
    if (detailBox) detailBox.textContent = 'Error: ' + err.message;
  }
}