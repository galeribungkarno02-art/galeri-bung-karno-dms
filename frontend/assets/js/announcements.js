let modalAnnInst = null;
let cachedAnnouncements = [];
let currentUserRef = null;

document.addEventListener('DOMContentLoaded', async () => {
  currentUserRef = await initGbkLayout('announcements', 'Pengumuman & Notifikasi', ['Informasi & Laporan', 'Pengumuman']);
  if (!currentUserRef) return;

  modalAnnInst = new bootstrap.Modal(document.getElementById('modalAnnouncementForm'));

  const canManage = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR'].includes(currentUserRef.role);
  if (!canManage) {
    document.getElementById('btnOpenAddAnnouncement').classList.add('d-none');
  }

  if (new URLSearchParams(window.location.search).get('tab') === 'notifications') {
    bootstrap.Tab.getOrCreateInstance(document.querySelector('[data-bs-target="#tabNotifications"]')).show();
  }

  document.getElementById('btnOpenAddAnnouncement').addEventListener('click', () => {
    document.getElementById('formAnnouncement').reset();
    document.getElementById('annId').value = '';
    document.getElementById('an_publish_date').value = new Date().toISOString().slice(0, 10);
    document.getElementById('modalAnnTitle').textContent = 'Terbitkan Pengumuman Baru';
    modalAnnInst.show();
  });

  document.getElementById('btnFilterAnn').addEventListener('click', loadAnnouncements);
  document.getElementById('formAnnouncement').addEventListener('submit', handleSaveAnnouncement);
  document.getElementById('btnMarkAllNotifRead').addEventListener('click', handleMarkAllRead);

  await Promise.all([loadAnnouncements(), loadNotifications()]);
});

async function loadAnnouncements() {
  const container = document.getElementById('announcementsFeedContainer');
  const qs = new URLSearchParams({
    search: document.getElementById('annSearchInput').value.trim(),
    priority: document.getElementById('annPriorityFilter').value,
  });

  try {
    const res = await GbkApi.request('/api/communication/announcements?' + qs.toString());
    cachedAnnouncements = res.data || [];

    if (!cachedAnnouncements.length) {
      container.innerHTML = '<div class="col-12"><div class="gbk-card p-5 text-center text-muted">Belum ada pengumuman yang dipublikasikan.</div></div>';
      return;
    }

    const canManage = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR'].includes(currentUserRef.role);
    const prioBadge = {
      normal: '<span class="badge bg-secondary">NORMAL</span>',
      penting: '<span class="badge bg-warning text-dark">PENTING</span>',
      mendesak: '<span class="badge bg-danger">MENDESAK</span>',
    };

    container.innerHTML = cachedAnnouncements.map((a) => {
      const attachBtn = a.attachment_path
        ? '<button class="btn btn-outline-primary btn-sm" onclick="downloadAnnFile(\'' + a.id + '\', \'' + (a.attachment_name || 'lampiran.pdf').replace(/'/g, '') + '\')"><i class="fa-solid fa-paperclip me-1"></i>' + (a.attachment_name || 'Unduh Lampiran') + '</button>'
        : '';
      const adminActions = canManage
        ? '<div class="d-flex gap-1">' +
            '<button class="btn btn-outline-primary btn-sm py-0 px-2" onclick="editAnnouncement(\'' + a.id + '\')" title="Edit"><i class="fa-solid fa-pen"></i></button>' +
            '<button class="btn btn-outline-danger btn-sm py-0 px-2" onclick="deleteAnnouncement(\'' + a.id + '\', \'' + a.title.replace(/'/g, '') + '\')" title="Hapus"><i class="fa-solid fa-trash"></i></button>' +
          '</div>'
        : '';

      return '<div class="col-12">' +
        '<div class="gbk-card gbk-card-accent p-3">' +
          '<div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">' +
            '<div>' +
              '<div class="d-flex align-items-center gap-2 mb-1">' +
                (prioBadge[a.priority] || '') +
                '<span class="badge bg-light text-dark border">' + a.category + '</span>' +
                '<small class="text-muted">' + a.announcement_code + ' &bull; ' + a.publish_date + '</small>' +
              '</div>' +
              '<h2 class="h6 fw-bold mb-0">' + a.title + '</h2>' +
            '</div>' +
            adminActions +
          '</div>' +
          '<p class="small mb-3" style="white-space:pre-line;">' + a.content + '</p>' +
          '<div class="d-flex flex-wrap justify-content-between align-items-center pt-2 border-top small text-muted">' +
            '<span>Diterbitkan oleh: <strong>' + (a.author ? a.author.full_name : 'Admin') + '</strong></span>' +
            attachBtn +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('');
  } catch (err) {
    container.innerHTML = '<div class="col-12"><div class="alert alert-danger small">' + err.message + '</div></div>';
  }
}

function editAnnouncement(id) {
  const item = cachedAnnouncements.find((x) => x.id === id);
  if (!item) return;
  document.getElementById('annId').value = item.id;
  document.getElementById('modalAnnTitle').textContent = 'Edit Pengumuman – ' + item.announcement_code;
  document.getElementById('an_title').value = item.title;
  document.getElementById('an_category').value = item.category;
  document.getElementById('an_priority').value = item.priority;
  document.getElementById('an_target_audience').value = item.target_audience;
  document.getElementById('an_status').value = item.status;
  document.getElementById('an_publish_date').value = item.publish_date;
  document.getElementById('an_expired_date').value = item.expired_date || '';
  document.getElementById('an_content').value = item.content;
  modalAnnInst.show();
}

async function handleSaveAnnouncement(e) {
  e.preventDefault();
  const id = document.getElementById('annId').value;
  const fd = new FormData(e.target);
  try {
    const res = await GbkApi.request(id ? '/api/communication/announcements/' + id : '/api/communication/announcements', {
      method: id ? 'PUT' : 'POST',
      body: fd,
    });
    modalAnnInst.hide();
    Swal.fire({ icon: 'success', title: 'Berhasil', text: res.message, confirmButtonColor: '#7b1113' });
    await Promise.all([loadAnnouncements(), loadNotifications()]);
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

async function deleteAnnouncement(id, title) {
  const confirm = await Swal.fire({
    title: 'Hapus Pengumuman?',
    text: 'Pengumuman "' + title + '" akan dihapus permanen.',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#7b1113',
    cancelButtonText: 'Batal',
    confirmButtonText: 'Ya, Hapus',
  });
  if (!confirm.isConfirmed) return;
  try {
    const res = await GbkApi.request('/api/communication/announcements/' + id, { method: 'DELETE' });
    Swal.fire({ icon: 'success', title: 'Terhapus', text: res.message, confirmButtonColor: '#7b1113' });
    await loadAnnouncements();
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

async function downloadAnnFile(id, fileName) {
  const res = await fetch('/api/communication/announcements/' + id + '/download', {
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

async function loadNotifications() {
  const listEl = document.getElementById('notificationsListGroup');
  try {
    const res = await GbkApi.request('/api/communication/notifications');
    const items = res.data || [];
    const tabBadge = document.getElementById('tabNotifBadge');
    const topBadge = document.getElementById('topbarNotifCount');

    if (res.unreadCount > 0) {
      if (tabBadge) { tabBadge.textContent = res.unreadCount; tabBadge.classList.remove('d-none'); }
      if (topBadge) { topBadge.textContent = res.unreadCount; topBadge.classList.remove('d-none'); }
    } else {
      if (tabBadge) tabBadge.classList.add('d-none');
      if (topBadge) topBadge.classList.add('d-none');
    }

    if (!items.length) {
      listEl.innerHTML = '<div class="text-center text-muted py-4 small">Belum ada notifikasi untuk akun Anda.</div>';
      return;
    }

    listEl.innerHTML = items.map((n) => {
      const unreadStyle = !n.is_read ? 'border-start border-4 border-danger bg-light' : '';
      const readBtn = !n.is_read
        ? '<button class="btn btn-outline-success btn-sm py-0 px-2" onclick="markOneNotifRead(\'' + n.id + '\')">Tandai Dibaca</button>'
        : '<span class="badge bg-secondary">Sudah Dibaca</span>';
      return '<div class="list-group-item ' + unreadStyle + '">' +
        '<div class="d-flex justify-content-between align-items-start gap-2">' +
          '<div>' +
            '<div class="fw-bold small">' + n.title + '</div>' +
            '<div class="small text-muted mt-1">' + n.message + '</div>' +
            '<small class="text-muted">' + new Date(n.createdAt).toLocaleString('id-ID') + '</small>' +
          '</div>' +
          readBtn +
        '</div>' +
      '</div>';
    }).join('');
  } catch (err) {
    listEl.innerHTML = '<div class="alert alert-danger small">' + err.message + '</div>';
  }
}

async function markOneNotifRead(id) {
  await GbkApi.request('/api/communication/notifications/' + id + '/read', { method: 'PATCH' });
  await loadNotifications();
}

async function handleMarkAllRead() {
  await GbkApi.request('/api/communication/notifications/read-all', { method: 'PATCH' });
  await loadNotifications();
}
