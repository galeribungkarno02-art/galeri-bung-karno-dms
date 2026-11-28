let mgmtModalInstance = null;
let mgmtDetailModalInstance = null;
let cachedManagementList = [];

document.addEventListener('DOMContentLoaded', async () => {
  const user = await initGbkLayout('management', 'Manajemen Data Pengurus', ['Organisasi', 'Data Pengurus']);
  if (!user) return;

  mgmtModalInstance = new bootstrap.Modal(document.getElementById('modalManagement'));
  mgmtDetailModalInstance = new bootstrap.Modal(document.getElementById('modalMgmtDetail'));

  document.getElementById('btnOpenAddManagement').addEventListener('click', openAddManagementModal);
  document.getElementById('btnFilterMgmt').addEventListener('click', loadManagementData);
  document.getElementById('formManagement').addEventListener('submit', handleManagementSubmit);

  document.getElementById('m_member_id').addEventListener('change', (e) => {
    const opt = e.target.options[e.target.selectedIndex];
    if (opt && opt.dataset.name) {
      document.getElementById('m_full_name').value = opt.dataset.name;
      if (opt.dataset.phone) document.getElementById('m_phone').value = opt.dataset.phone;
      if (opt.dataset.email) document.getElementById('m_email').value = opt.dataset.email;
      if (opt.dataset.address) document.getElementById('m_address').value = opt.dataset.address;
    }
  });

  await loadMembersForDropdown();
  await loadManagementData();
});

async function loadMembersForDropdown() {
  const select = document.getElementById('m_member_id');
  try {
    const res = await GbkApi.request('/api/members?limit=100');
    const members = res.data || [];
    select.innerHTML = '<option value="">-- Input Manual / Bukan Anggota Terdaftar --</option>' +
      members.map((m) =>
        '<option value="' + m.id + '" data-name="' + m.full_name.replace(/"/g, '') + '" data-phone="' + (m.phone_whatsapp || '') + '" data-email="' + (m.email || '') + '" data-address="' + (m.address || '').replace(/"/g, '') + '">' +
        m.registration_number + ' – ' + m.full_name +
        '</option>'
      ).join('');
  } catch (_) {}
}

function openAddManagementModal() {
  document.getElementById('formManagement').reset();
  document.getElementById('mgmtId').value = '';
  document.getElementById('m_period').value = '2026-2031';
  document.getElementById('modalMgmtTitle').innerHTML = '<i class="fa-solid fa-user-tie me-2"></i>Tambah Data Pengurus';
  mgmtModalInstance.show();
}

function openEditManagementModal(id) {
  const item = cachedManagementList.find((x) => x.id === id);
  if (!item) return;

  document.getElementById('formManagement').reset();
  document.getElementById('mgmtId').value = item.id;
  document.getElementById('modalMgmtTitle').innerHTML = '<i class="fa-solid fa-user-pen me-2"></i>Edit Data Pengurus';

  document.getElementById('m_member_id').value = item.member_id || '';
  document.getElementById('m_full_name').value = item.full_name || '';
  document.getElementById('m_position_title').value = item.position_title || '';
  document.getElementById('m_division').value = item.division || '';
  document.getElementById('m_period').value = item.period || '';
  document.getElementById('m_phone').value = item.phone || '';
  document.getElementById('m_email').value = item.email || '';
  document.getElementById('m_address').value = item.address || '';
  document.getElementById('m_job_description').value = item.job_description || '';
  document.getElementById('m_status').value = item.status || 'active';

  mgmtModalInstance.show();
}

function viewManagementDetail(id) {
  const item = cachedManagementList.find((x) => x.id === id);
  if (!item) return;

  document.getElementById('mgmtDetailBody').innerHTML =
    '<table class="table table-sm table-borderless mb-0">' +
      '<tr><th class="text-muted" width="36%">Nama Lengkap</th><td class="fw-bold">' + item.full_name + '</td></tr>' +
      '<tr><th class="text-muted">Jabatan</th><td><span class="badge" style="background:var(--gbk-maroon);">' + item.position_title + '</span></td></tr>' +
      '<tr><th class="text-muted">Bidang / Divisi</th><td>' + (item.division || '-') + '</td></tr>' +
      '<tr><th class="text-muted">Periode</th><td>' + item.period + '</td></tr>' +
      '<tr><th class="text-muted">Telepon / WA</th><td>' + (item.phone || '-') + '</td></tr>' +
      '<tr><th class="text-muted">Email</th><td>' + (item.email || '-') + '</td></tr>' +
      '<tr><th class="text-muted">Alamat</th><td>' + (item.address || '-') + '</td></tr>' +
      '<tr><th class="text-muted">Status</th><td>' + item.status.toUpperCase() + '</td></tr>' +
      '<tr><th class="text-muted">Deskripsi Tugas</th><td>' + (item.job_description || '-') + '</td></tr>' +
    '</table>';

  mgmtDetailModalInstance.show();
}

async function loadManagementData() {
  const tbody = document.getElementById('tbodyManagement');
  const qs = new URLSearchParams({
    search: document.getElementById('mgmtSearch').value.trim(),
    period: document.getElementById('mgmtPeriodFilter').value,
    status: document.getElementById('mgmtStatusFilter').value,
  });

  try {
    const res = await GbkApi.request('/api/organization/management?' + qs.toString());
    cachedManagementList = res.data || [];

    // Isi dropdown periode dinamis
    const periodSel = document.getElementById('mgmtPeriodFilter');
    const currentPeriod = periodSel.value;
    if (res.periods && res.periods.length) {
      periodSel.innerHTML = '<option value="">Semua Periode</option>' +
        res.periods.map((p) => '<option value="' + p + '"' + (p === currentPeriod ? ' selected' : '') + '>' + p + '</option>').join('');
    }

    if (!cachedManagementList.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4 text-muted">Belum ada data pengurus terdaftar.</td></tr>';
      return;
    }

    tbody.innerHTML = cachedManagementList.map((m) => {
      const statusBadge = m.status === 'active'
        ? '<span class="badge bg-success">Aktif</span>'
        : m.status === 'alumni'
          ? '<span class="badge bg-info text-dark">Riwayat / Demisioner</span>'
          : '<span class="badge bg-secondary">Nonaktif</span>';

      return '<tr>' +
        '<td class="fw-semibold">' + m.full_name + (m.member ? '<div class="small text-muted">' + m.member.registration_number + '</div>' : '') + '</td>' +
        '<td class="fw-bold" style="color:var(--gbk-maroon);">' + m.position_title + '</td>' +
        '<td>' + (m.division || '-') + '</td>' +
        '<td><span class="badge bg-dark">' + m.period + '</span></td>' +
        '<td>' + (m.phone || m.email || '-') + '</td>' +
        '<td>' + statusBadge + '</td>' +
        '<td class="text-end text-nowrap">' +
          '<button class="btn btn-outline-dark btn-sm me-1" onclick="viewManagementDetail(\'' + m.id + '\')" title="Detail Tupoksi"><i class="fa-solid fa-eye"></i></button>' +
          '<button class="btn btn-outline-primary btn-sm me-1" onclick="openEditManagementModal(\'' + m.id + '\')" title="Edit"><i class="fa-solid fa-pen-to-square"></i></button>' +
          '<button class="btn btn-outline-danger btn-sm" onclick="deleteManagementItem(\'' + m.id + '\', \'' + m.full_name.replace(/'/g, '') + '\')" title="Hapus"><i class="fa-solid fa-trash"></i></button>' +
        '</td>' +
        '</tr>';
    }).join('');
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center text-danger py-4">' + err.message + '</td></tr>';
  }
}

async function handleManagementSubmit(e) {
  e.preventDefault();
  const id = document.getElementById('mgmtId').value;
  const fd = new FormData(e.target);

  try {
    const res = await GbkApi.request(id ? '/api/organization/management/' + id : '/api/organization/management', {
      method: id ? 'PUT' : 'POST',
      body: fd,
    });
    mgmtModalInstance.hide();
    Swal.fire({ icon: 'success', title: 'Berhasil', text: res.message, confirmButtonColor: '#7b1113' });
    await loadManagementData();
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal Menyimpan', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

async function deleteManagementItem(id, name) {
  const confirm = await Swal.fire({
    title: 'Hapus Data Pengurus?',
    text: 'Data pengurus ' + name + ' akan dihapus dari basis data.',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#7b1113',
    cancelButtonText: 'Batal',
    confirmButtonText: 'Ya, Hapus',
  });
  if (!confirm.isConfirmed) return;

  try {
    const res = await GbkApi.request('/api/organization/management/' + id, { method: 'DELETE' });
    Swal.fire({ icon: 'success', title: 'Terhapus', text: res.message, confirmButtonColor: '#7b1113' });
    await loadManagementData();
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal', text: err.message, confirmButtonColor: '#7b1113' });
  }
}
