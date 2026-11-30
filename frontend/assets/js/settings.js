let modalUserInst = null;
let cachedUsers = [];
let cachedRoles = [];

document.addEventListener('DOMContentLoaded', async () => {
  const user = await initGbkLayout('settings', 'Pengaturan, Pengguna & Keamanan', ['Sistem & Keamanan', 'Administrasi Sistem']);
  if (!user) return;

  modalUserInst = new bootstrap.Modal(document.getElementById('modalUserForm'));

  const tabParam = new URLSearchParams(window.location.search).get('tab');
  if (tabParam === 'backups') {
    bootstrap.Tab.getOrCreateInstance(document.querySelector('[data-bs-target="#tabBackups"]')).show();
  } else if (tabParam === 'audit') {
    bootstrap.Tab.getOrCreateInstance(document.querySelector('[data-bs-target="#tabAuditLogs"]')).show();
  }

  document.getElementById('btnOpenAddUser').addEventListener('click', openAddUserModal);
  document.getElementById('formSystemUser').addEventListener('submit', handleSaveUser);
  document.getElementById('formSystemSettings').addEventListener('submit', handleSaveSettings);
  document.getElementById('btnCreateBackupNow').addEventListener('click', handleCreateBackup);
  document.getElementById('btnRefreshAudit').addEventListener('click', loadAuditAndSecurityLogs);

  await Promise.all([
    loadUsersAndRoles(),
    loadSystemSettings(),
    loadDatabaseBackups(),
    loadAuditAndSecurityLogs(),
  ]);
});

async function loadUsersAndRoles() {
  const tbody = document.getElementById('tbodySystemUsers');
  try {
    const res = await GbkApi.request('/api/system/users');
    cachedUsers = res.users || [];
    cachedRoles = res.roles || [];

    const roleSel = document.getElementById('u_role_id');
    roleSel.innerHTML = cachedRoles.map((r) => '<option value="' + r.id + '">' + r.name + ' (' + r.slug + ')</option>').join('');

    tbody.innerHTML = cachedUsers.map((u) => {
      const badge = u.status === 'active'
        ? '<span class="badge bg-success">AKTIF</span>'
        : '<span class="badge bg-danger">' + u.status.toUpperCase() + '</span>';
      const lastLogin = u.last_login_at ? new Date(u.last_login_at).toLocaleString('id-ID') : 'Belum pernah';
      return '<tr>' +
        '<td class="fw-semibold">' + u.full_name + '</td>' +
        '<td><code>' + u.username + '</code></td>' +
        '<td>' + u.email + '</td>' +
        '<td><span class="badge bg-dark">' + (u.role ? u.role.name : '-') + '</span></td>' +
        '<td>' + badge + '</td>' +
        '<td class="small text-muted">' + lastLogin + '</td>' +
        '<td class="text-end text-nowrap">' +
          '<button class="btn btn-outline-primary btn-sm me-1" onclick="openEditUserModal(\'' + u.id + '\')" title="Edit Akun"><i class="fa-solid fa-pen"></i></button>' +
          '<button class="btn btn-outline-danger btn-sm" onclick="deleteUserItem(\'' + u.id + '\', \'' + u.username + '\')" title="Hapus Akun"><i class="fa-solid fa-trash"></i></button>' +
        '</td>' +
        '</tr>';
    }).join('');
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center text-danger py-4">' + err.message + '</td></tr>';
  }
}

function openAddUserModal() {
  document.getElementById('formSystemUser').reset();
  document.getElementById('u_id').value = '';
  document.getElementById('u_username').disabled = false;
  document.getElementById('u_password').required = true;
  document.getElementById('u_pass_label').textContent = 'Kata Sandi Awal (Min. 8 Karakter) *';
  document.getElementById('modalUserTitle').textContent = 'Tambah Akun Pengguna Baru';
  modalUserInst.show();
}

function openEditUserModal(id) {
  const u = cachedUsers.find((x) => x.id === id);
  if (!u) return;
  document.getElementById('formSystemUser').reset();
  document.getElementById('u_id').value = u.id;
  document.getElementById('u_full_name').value = u.full_name;
  document.getElementById('u_username').value = u.username;
  document.getElementById('u_username').disabled = true;
  document.getElementById('u_email').value = u.email;
  document.getElementById('u_role_id').value = u.role_id;
  document.getElementById('u_status').value = u.status;
  document.getElementById('u_password').required = false;
  document.getElementById('u_pass_label').textContent = 'Reset Kata Sandi Baru (Kosongkan jika tidak diubah)';
  document.getElementById('modalUserTitle').textContent = 'Edit Pengguna – ' + u.username;
  modalUserInst.show();
}

async function handleSaveUser(e) {
  e.preventDefault();
  const id = document.getElementById('u_id').value;
  const payload = {
    full_name: document.getElementById('u_full_name').value.trim(),
    username: document.getElementById('u_username').value.trim(),
    email: document.getElementById('u_email').value.trim(),
    role_id: document.getElementById('u_role_id').value,
    status: document.getElementById('u_status').value,
  };
  const pwd = document.getElementById('u_password').value;
  if (id) {
    if (pwd) payload.new_password = pwd;
  } else {
    payload.password = pwd;
  }

  try {
    const res = await GbkApi.request(id ? '/api/system/users/' + id : '/api/system/users', {
      method: id ? 'PUT' : 'POST',
      body: JSON.stringify(payload),
    });
    modalUserInst.hide();
    Swal.fire({ icon: 'success', title: 'Berhasil', text: res.message, confirmButtonColor: '#7b1113' });
    await loadUsersAndRoles();
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

async function deleteUserItem(id, username) {
  const confirm = await Swal.fire({
    title: 'Hapus Akun Pengguna?',
    text: 'Akun @' + username + ' akan dihapus dari sistem.',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#7b1113',
    cancelButtonText: 'Batal',
    confirmButtonText: 'Ya, Hapus',
  });
  if (!confirm.isConfirmed) return;
  try {
    const res = await GbkApi.request('/api/system/users/' + id, { method: 'DELETE' });
    Swal.fire({ icon: 'success', title: 'Terhapus', text: res.message, confirmButtonColor: '#7b1113' });
    await loadUsersAndRoles();
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

async function loadSystemSettings() {
  const grid = document.getElementById('settingsFormGrid');
  try {
    const res = await GbkApi.request('/api/system/settings');
    const items = res.data || [];
    grid.innerHTML = items.map((s) =>
      '<div class="col-md-6">' +
        '<label class="form-label small fw-semibold">' + (s.description || s.setting_key) + '</label>' +
        '<input type="text" class="form-control form-control-sm setting-input" data-key="' + s.setting_key + '" value="' + (s.setting_value || '').replace(/"/g, '"') + '" />' +
      '</div>'
    ).join('');
  } catch (err) {
    grid.innerHTML = '<div class="col-12 text-danger small">' + err.message + '</div>';
  }
}

async function handleSaveSettings(e) {
  e.preventDefault();
  const settings = {};
  document.querySelectorAll('.setting-input').forEach((inp) => {
    settings[inp.dataset.key] = inp.value;
  });
  try {
    const res = await GbkApi.request('/api/system/settings', {
      method: 'PUT',
      body: JSON.stringify({ settings }),
    });
    Swal.fire({ icon: 'success', title: 'Tersimpan', text: res.message, confirmButtonColor: '#7b1113' });
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

async function loadDatabaseBackups() {
  const tbody = document.getElementById('tbodyDatabaseBackups');
  try {
    const res = await GbkApi.request('/api/system/backups');
    const rows = res.data || [];
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="text-center py-4 text-muted">Belum ada arsip backup database. Klik tombol <strong>Buat Backup Database Sekarang</strong>.</td></tr>';
      return;
    }
    tbody.innerHTML = rows.map((b) => {
      const sizeKb = Math.max(1, Math.round((b.file_size || 0) / 1024)) + ' KB';
      return '<tr>' +
        '<td class="fw-bold" style="color:var(--gbk-maroon);">' + b.file_name + '</td>' +
        '<td>' + sizeKb + '</td>' +
        '<td>' + (b.notes || '-') + '</td>' +
        '<td>' + (b.creator ? b.creator.full_name : 'System') + '</td>' +
        '<td class="small text-muted">' + new Date(b.createdAt).toLocaleString('id-ID') + '</td>' +
        '<td class="text-end text-nowrap">' +
          '<button class="btn btn-outline-primary btn-sm me-1" onclick="downloadSqlBackup(\'' + b.id + '\', \'' + b.file_name + '\')" title="Unduh File .SQL"><i class="fa-solid fa-download me-1"></i>Unduh</button>' +
          '<button class="btn btn-outline-warning btn-sm text-dark" onclick="restoreSqlBackup(\'' + b.id + '\', \'' + b.file_name + '\')" title="Pulihkan Database"><i class="fa-solid fa-rotate-left me-1"></i>Restore</button>' +
        '</td>' +
        '</tr>';
    }).join('');
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="6" class="text-center text-danger py-4">' + err.message + '</td></tr>';
  }
}

async function handleCreateBackup() {
  try {
    const res = await GbkApi.request('/api/system/backups', {
      method: 'POST',
      body: JSON.stringify({ notes: 'Backup manual administrator GBK-DMS' }),
    });
    Swal.fire({ icon: 'success', title: 'Backup Selesai', text: res.message, confirmButtonColor: '#7b1113' });
    await loadDatabaseBackups();
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Backup Gagal', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

async function downloadSqlBackup(id, fileName) {
  const res = await fetch('/api/system/backups/' + id + '/download', {
    headers: { Authorization: 'Bearer ' + GbkApi.getToken() },
  });
  if (!res.ok) return;
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

async function restoreSqlBackup(id, fileName) {
  const confirm = await Swal.fire({
    title: 'Pulihkan (Restore) Database?',
    text: 'Seluruh tabel akan dikembalikan ke kondisi cadangan "' + fileName + '". Lanjutkan?',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#7b1113',
    cancelButtonText: 'Batal',
    confirmButtonText: 'Ya, Restore Sekarang',
  });
  if (!confirm.isConfirmed) return;

  try {
    const res = await GbkApi.request('/api/system/backups/' + id + '/restore', { method: 'POST' });
    Swal.fire({ icon: 'success', title: 'Restore Berhasil', text: res.message, confirmButtonColor: '#7b1113' });
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Restore Gagal', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

async function loadAuditAndSecurityLogs() {
  const tbodyAudit = document.getElementById('tbodyFullAuditLogs');
  const tbodyLogin = document.getElementById('tbodyLoginAttempts');
  const search = document.getElementById('auditSearchInput').value.trim();

  try {
    const res = await GbkApi.request('/api/system/audit-logs?search=' + encodeURIComponent(search));
    const logs = res.logs || [];
    const logins = res.loginAttempts || [];

    tbodyAudit.innerHTML = logs.length
      ? logs.map((l) => '<tr>' +
          '<td class="text-nowrap small text-muted">' + new Date(l.createdAt).toLocaleString('id-ID') + '</td>' +
          '<td>' + (l.user ? l.user.username : 'system') + '</td>' +
          '<td>' + l.module + '</td>' +
          '<td><span class="badge" style="background:var(--gbk-maroon);">' + l.action + '</span></td>' +
          '<td>' + (l.description || '-') + '</td>' +
          '<td class="small text-muted">' + (l.ip_address || '-') + '</td>' +
        '</tr>').join('')
      : '<tr><td colspan="6" class="text-center text-muted py-3">Tidak ada log audit.</td></tr>';

    tbodyLogin.innerHTML = logins.length
      ? logins.map((a) => '<tr>' +
          '<td class="text-nowrap small text-muted">' + new Date(a.createdAt).toLocaleString('id-ID') + '</td>' +
          '<td><code>' + a.identifier + '</code></td>' +
          '<td>' + (a.is_success ? '<span class="badge bg-success">BERHASIL</span>' : '<span class="badge bg-danger">GAGAL</span>') + '</td>' +
          '<td>' + (a.failure_reason || 'Autentikasi valid') + '</td>' +
          '<td class="small text-muted">' + (a.ip_address || '-') + '</td>' +
        '</tr>').join('')
      : '<tr><td colspan="5" class="text-center text-muted py-3">Belum ada riwayat login.</td></tr>';
  } catch (err) {
    tbodyAudit.innerHTML = '<tr><td colspan="6" class="text-center text-danger">' + err.message + '</td></tr>';
  }
}


document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  if (action === 'edit-user') openEditUserModal(btn.dataset.id);
  if (action === 'delete-user') deleteUserItem(btn.dataset.id, btn.dataset.username);
  if (action === 'download-backup') downloadSqlBackup(btn.dataset.id, btn.dataset.filename);
  if (action === 'restore-backup') restoreSqlBackup(btn.dataset.id, btn.dataset.filename);
});
