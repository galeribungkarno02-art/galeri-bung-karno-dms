let currentPage = 1;
let memberModalInstance = null;

document.addEventListener('DOMContentLoaded', async () => {
  const user = await initGbkLayout('members', 'Manajemen Data Anggota', ['Keanggotaan', 'Data Anggota']);
  if (!user) return;

  memberModalInstance = new bootstrap.Modal(document.getElementById('modalMemberForm'));

  (function(__el){ if (__el) (() => { const _el = __el; if (_el) _el.addEventListener( })(document.getElementById('btnOpenAddMember')'click', openCreateMemberModal); })();
  (function(__el){ if (__el) __el.addEventListener( })(document.getElementById('btnApplyFilter')'click', () => loadMembers(1));
  (function(__el){ if (__el) __el.addEventListener( })(document.getElementById('btnResetFilter')'click', () => {
    document.getElementById('filterSearch').value = '';
    document.getElementById('filterStatus').value = '';
    document.getElementById('filterType').value = '';
    document.getElementById('filterDateFrom').value = '';
    loadMembers(1);
  });

  (function(__el){ if (__el) __el.addEventListener( })(document.getElementById('filterSearch')'keyup', (e) => {
    if (e.key === 'Enter') loadMembers(1);
  });

  (function(__el){ if (__el) __el.addEventListener( })(document.getElementById('formMember25')'submit', handleMemberSubmit);
  (function(__el){ if (__el) __el.addEventListener( })(document.getElementById('btnExportExcel')'click', handleExportExcel);
  (function(__el){ if (__el) __el.addEventListener( })(document.getElementById('formImportExcel')'submit', handleImportExcel);

  await loadMembers(1);

  // Jika dibuka langsung dari menu "3. Pendaftaran Anggota" (?action=create)
  const params = new URLSearchParams(window.location.search);
  if (params.get('action') === 'create') {
    openCreateMemberModal();
  }
});

async function openCreateMemberModal() {
  document.getElementById('formMember25').reset();
  document.getElementById('memberId').value = '';
  document.getElementById('modalMemberTitle').innerHTML = '<i class="fa-solid fa-user-plus me-2"></i>Pendaftaran Anggota Baru (25 Field)';
  document.getElementById('f_joined_date').value = new Date().toISOString().slice(0, 10);
  document.getElementById('f_nationality').value = 'Indonesia';

  try {
    const res = await GbkApi.request('/api/members/next-number');
    document.getElementById('f_registration_number').value = res.registration_number;
  } catch (_) {}

  memberModalInstance.show();
}

async function openEditMemberModal(id) {
  try {
    const res = await GbkApi.request('/api/members/' + id);
    const m = res.data;

    document.getElementById('formMember25').reset();
    document.getElementById('memberId').value = m.id;
    document.getElementById('modalMemberTitle').innerHTML = '<i class="fa-solid fa-user-pen me-2"></i>Edit Data Anggota – ' + m.registration_number;

    const fields = [
      'registration_number', 'full_name', 'nik', 'gender', 'birth_place', 'birth_date',
      'marital_status', 'dependents_count', 'nationality', 'address', 'phone_whatsapp',
      'email', 'last_education', 'profession', 'institution', 'position', 'bank_name',
      'bank_account_number', 'bank_account_holder', 'bank_branch', 'membership_type',
      'status', 'joined_date', 'special_notes'
    ];
    fields.forEach((f) => {
      const el = document.getElementById('f_' + f);
      if (el) el.value = m[f] !== null && m[f] !== undefined ? m[f] : '';
    });

    memberModalInstance.show();
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal Memuat Detail', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

async function loadMembers(page = 1) {
  currentPage = page;
  const tbody = document.getElementById('tbodyMembers');

  const query = new URLSearchParams({
    page: String(page),
    limit: '10',
    search: document.getElementById('filterSearch').value.trim(),
    status: document.getElementById('filterStatus').value,
    membership_type: document.getElementById('filterType').value,
    date_from: document.getElementById('filterDateFrom').value,
  });

  try {
    const res = await GbkApi.request('/api/members?' + query.toString());
    const rows = res.data || [];
    const pg = res.pagination;

    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="text-center py-4 text-muted">Tidak ada data anggota yang sesuai.</td></tr>';
    } else {
      tbody.innerHTML = rows.map((m) => {
        const statusMap = {
          active: '<span class="badge bg-success">Aktif</span>',
          inactive: '<span class="badge bg-secondary">Tidak Aktif</span>',
          pending: '<span class="badge bg-warning text-dark">Pending</span>',
          suspended: '<span class="badge bg-danger">Ditangguhkan</span>',
        };
        return '<tr>' +
          '<td class="fw-bold" style="color:var(--gbk-maroon);">' + m.registration_number + '</td>' +
          '<td class="fw-semibold">' + m.full_name + '</td>' +
          '<td><code>' + m.nik + '</code></td>' +
          '<td>' + m.phone_whatsapp + '</td>' +
          '<td>' + m.membership_type + '</td>' +
          '<td>' + m.joined_date + '</td>' +
          '<td>' + (statusMap[m.status] || m.status) + '</td>' +
          '<td class="text-end text-nowrap">' +
            '<a href="/pages/member-profile.html?id=' + m.id + '" class="btn btn-outline-dark btn-sm me-1" title="Profil & Cetak PDF"><i class="fa-solid fa-id-card"></i></a>' +
            '<button class="btn btn-outline-primary btn-sm me-1" onclick="openEditMemberModal(\'' + m.id + '\')" title="Edit"><i class="fa-solid fa-pen-to-square"></i></button>' +
            '<button class="btn btn-outline-danger btn-sm" onclick="deleteMemberItem(\'' + m.id + '\', \'' + m.full_name.replace(/'/g, '') + '\')" title="Hapus"><i class="fa-solid fa-trash"></i></button>' +
          '</td>' +
          '</tr>';
      }).join('');
    }

    document.getElementById('paginationInfo').textContent = 'Total ' + pg.total + ' anggota (Halaman ' + pg.page + ' dari ' + pg.totalPages + ')';
    renderPagination(pg);
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="8" class="text-center text-danger py-4">' + err.message + '</td></tr>';
  }
}

function renderPagination(pg) {
  const ul = document.getElementById('paginationControls');
  let html = '';
  for (let p = 1; p <= pg.totalPages; p++) {
    html += '<li class="page-item' + (p === pg.page ? ' active' : '') + '">' +
      '<button class="page-link" onclick="loadMembers(' + p + ')">' + p + '</button>' +
      '</li>';
  }
  ul.innerHTML = html;
}

async function handleMemberSubmit(e) {
  e.preventDefault();
  const btn = document.getElementById('btnSaveMember');
  const memberId = document.getElementById('memberId').value;
  const formData = new FormData(e.target);

  btn.disabled = true;
  try {
    const endpoint = memberId ? '/api/members/' + memberId : '/api/members';
    const method = memberId ? 'PUT' : 'POST';
    const res = await GbkApi.request(endpoint, { method, body: formData });

    memberModalInstance.hide();
    Swal.fire({ icon: 'success', title: 'Berhasil', text: res.message, confirmButtonColor: '#7b1113' });
    await loadMembers(currentPage);
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal Menyimpan', text: err.message, confirmButtonColor: '#7b1113' });
  } finally {
    btn.disabled = false;
  }
}

async function deleteMemberItem(id, name) {
  const confirm = await Swal.fire({
    title: 'Hapus Data Anggota?',
    text: 'Data ' + name + ' beserta foto dan dokumennya akan dihapus permanen.',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#7b1113',
    cancelButtonText: 'Batal',
    confirmButtonText: 'Ya, Hapus',
  });
  if (!confirm.isConfirmed) return;

  try {
    const res = await GbkApi.request('/api/members/' + id, { method: 'DELETE' });
    Swal.fire({ icon: 'success', title: 'Terhapus', text: res.message, confirmButtonColor: '#7b1113' });
    await loadMembers(currentPage);
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal Menghapus', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

async function handleExportExcel() {
  try {
    const response = await fetch('/api/members/export/excel', {
      headers: { Authorization: 'Bearer ' + GbkApi.getToken() },
    });
    if (!response.ok) throw new Error('Gagal mengekspor file Excel.');
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Data_Anggota_GBK_' + new Date().toISOString().slice(0, 10) + '.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Export Gagal', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

async function handleImportExcel(e) {
  e.preventDefault();
  const fileInput = document.getElementById('excelFileInput');
  if (!fileInput.files.length) return;

  const fd = new FormData();
  fd.append('file', fileInput.files[0]);

  try {
    const res = await GbkApi.request('/api/members/import/excel', { method: 'POST', body: fd });
    bootstrap.Modal.getInstance(document.getElementById('modalImportExcel'))?.hide();
    e.target.reset();
    Swal.fire({ icon: 'success', title: 'Import Excel Selesai', text: res.message, confirmButtonColor: '#7b1113' });
    await loadMembers(1);
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Import Gagal', text: err.message, confirmButtonColor: '#7b1113' });
  }
}




















