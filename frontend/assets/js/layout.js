const GBK_MENU_ITEMS = [
  { id: 'dashboard', label: '1. Dashboard', icon: 'fa-gauge-high', href: '/pages/dashboard.html', section: 'UTAMA', permission: null, ready: true },
  { id: 'members', label: '2. Data Anggota', icon: 'fa-users', href: '/pages/members.html', section: 'KEANGGOTAAN', permission: 'members.view', ready: true },
  { id: 'member-register', label: '3. Pendaftaran Anggota', icon: 'fa-user-plus', href: '/pages/members.html?action=create', section: 'KEANGGOTAAN', permission: 'members.manage', ready: true },
  { id: 'member-card', label: '4. Kartu Anggota Digital', icon: 'fa-id-card', href: '/pages/member-card.html', section: 'KEANGGOTAAN', permission: 'self.profile', ready: true },
  { id: 'management', label: '5. Data Pengurus', icon: 'fa-user-tie', href: '/pages/management.html', section: 'ORGANISASI', permission: 'members.view', ready: true },
  { id: 'organization', label: '6. Struktur Organisasi', icon: 'fa-sitemap', href: '/pages/organization.html', section: 'ORGANISASI', permission: 'members.view', ready: true },
  { id: 'letters-in', label: '7. Surat Masuk', icon: 'fa-envelope-open-text', href: '/pages/letters.html?tab=in', section: 'ADMINISTRASI', permission: 'administration.manage', ready: true },
  { id: 'letters-out', label: '8. Surat Keluar', icon: 'fa-paper-plane', href: '/pages/letters.html?tab=out', section: 'ADMINISTRASI', permission: 'administration.manage', ready: true },
  { id: 'dispositions', label: '9. Disposisi Surat', icon: 'fa-share-nodes', href: '/pages/letters.html?tab=dispositions', section: 'ADMINISTRASI', permission: 'administration.manage', ready: true },
  { id: 'documents', label: '10. Arsip Digital', icon: 'fa-folder-open', href: '/pages/documents.html', section: 'ADMINISTRASI', permission: 'administration.manage', ready: true },
  { id: 'activities', label: '11. Kegiatan dan Agenda', icon: 'fa-calendar-days', href: '/pages/activities.html', section: 'KEGIATAN & KEUANGAN', permission: 'activities.manage', ready: true },
  { id: 'participants', label: '12. Data Peserta Kegiatan', icon: 'fa-clipboard-user', href: '/pages/activities.html?tab=participants', section: 'KEGIATAN & KEUANGAN', permission: 'activities.manage', ready: true },
  { id: 'finance', label: '13. Keuangan Organisasi', icon: 'fa-wallet', href: '/pages/finance.html', section: 'KEGIATAN & KEUANGAN', permission: 'finance.manage', ready: true },
  { id: 'announcements', label: '14. Pengumuman', icon: 'fa-bullhorn', href: '/pages/announcements.html', section: 'INFORMASI & LAPORAN', permission: null, ready: true },
  { id: 'notifications', label: '15. Notifikasi', icon: 'fa-bell', href: '/pages/announcements.html?tab=notifications', section: 'INFORMASI & LAPORAN', permission: null, ready: true },
  { id: 'reports', label: '16. Laporan', icon: 'fa-file-chart-column', href: '/pages/reports.html', section: 'INFORMASI & LAPORAN', permission: 'reports.view', ready: true },
      { section: 'PERSURATAN & ARSIP', label: '7. Surat Masuk', icon: 'fa-sliders', href: '/pages/letters-in.html', roles: ['super_admin', 'admin'] },
      { section: 'PERSURATAN & ARSIP', label: '8. Surat Keluar & Kop Resmi', icon: 'fa-sliders', href: '/pages/letters-out.html', roles: ['super_admin', 'admin'] },
      { section: 'PERSURATAN & ARSIP', label: '9. Disposisi Surat', icon: 'fa-sliders', href: '/pages/dispositions.html', roles: ['super_admin', 'admin'] },
      { section: 'PERSURATAN & ARSIP', label: '10. Arsip Digital DMS', icon: 'fa-sliders', href: '/pages/archives.html', roles: ['super_admin', 'admin'] },
      { section: 'OPERASIONAL & LAPORAN', label: '14. Cetak Massal KTA', icon: 'fa-sliders', href: '/pages/admin-kta-mass-print.html', roles: ['super_admin', 'admin'] },
      { section: 'OPERASIONAL & LAPORAN', label: '15. Pos Absensi & Scan QR', icon: 'fa-sliders', href: '/pages/admin-attendance.html', roles: ['super_admin', 'admin'] },
      { section: 'OPERASIONAL & LAPORAN', label: '16. Laporan Bulanan', icon: 'fa-sliders', href: '/pages/monthly-report.html', roles: ['super_admin', 'admin'] },
  { id: 'users', label: '17. Manajemen Pengguna', icon: 'fa-users-gear', href: '/pages/users.html', section: 'SISTEM & KEAMANAN', permission: 'users.manage', ready: false },      { id: 'settings', label: '18. Pengaturan', icon: 'fa-sliders', href: '/pages/settings.html', section: 'SISTEM & KEAMANAN', permission: 'users.manage', ready: false },
  { id: 'backups', label: '19. Backup Database', icon: 'fa-database', href: '/pages/settings.html#backup', section: 'SISTEM & KEAMANAN', permission: 'system.backup', ready: false },
  { id: 'audit-logs', label: '20. Audit Log', icon: 'fa-shield-halved', href: '/pages/settings.html#audit', section: 'SISTEM & KEAMANAN', permission: 'users.manage', ready: false },
];

async function initGbkLayout(activeMenuId, pageTitle, breadcrumbItems = []) {
  const token = GbkApi.getToken();
  if (!token) {
    window.location.replace('/pages/login.html');
    return null;
  }

  // Terapkan tema tersimpan
  const savedTheme = localStorage.getItem('gbk_theme') || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);

  // Verifikasi sesi aktif ke server
  let currentUser = GbkApi.getUser();
  try {
    const meRes = await GbkApi.request('/api/auth/me');
    currentUser = meRes.user;
    localStorage.setItem('gbk_current_user', JSON.stringify(currentUser));
  } catch (_) {
    return null;
  }

  const userPermissions = currentUser.permissions || [];
  const isSuperAdmin = currentUser.role === 'SUPER_ADMIN';

  // Filter menu sesuai RBAC
  const allowedMenus = GBK_MENU_ITEMS.filter((item) => {
    if (!item.permission || isSuperAdmin) return true;
    return userPermissions.includes(item.permission);
  });

  // Render Sidebar
  const sidebarNav = document.getElementById('gbkSidebarMenu');
  if (sidebarNav) {
    let lastSection = '';
    let html = '';
    allowedMenus.forEach((item) => {
      if (item.section !== lastSection) {
        html += '<div class="sidebar-section-label">' + item.section + '</div>';
        lastSection = item.section;
      }
      const isActive = item.id === activeMenuId ? ' active' : '';
      const badge = item.ready ? '' : '<span class="sidebar-badge-soon">' + item.phase + '</span>';
      html += '<a href="' + item.href + '" class="sidebar-link' + isActive + '" data-ready="' + item.ready + '" data-phase="' + (item.phase || '') + '" data-label="' + item.label + '">' +
        '<i class="fa-solid ' + item.icon + '"></i>' +
        '<span>' + item.label + '</span>' +
        badge +
        '</a>';
    });
    sidebarNav.innerHTML = html;

    sidebarNav.querySelectorAll('a[data-ready="false"]').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        /* roadmap popup disabled */
      });
    });
  }

  // Render Info Pengguna di Topbar
  const userNameEl = document.getElementById('topbarUserName');
  const userRoleEl = document.getElementById('topbarUserRole');
  if (userNameEl) userNameEl.textContent = currentUser.full_name;
  if (userRoleEl) userRoleEl.textContent = currentUser.roleName || currentUser.role;

  // Render Breadcrumb
  const bcEl = document.getElementById('gbkBreadcrumb');
  if (bcEl) {
    const items = ['<li class="breadcrumb-item"><a href="/pages/dashboard.html" class="text-decoration-none" style="color:var(--gbk-maroon);">GBK-DMS</a></li>'];
    breadcrumbItems.forEach((bc, idx) => {
      if (idx === breadcrumbItems.length - 1) {
        items.push('<li class="breadcrumb-item active" aria-current="page">' + bc + '</li>');
      } else {
        items.push('<li class="breadcrumb-item">' + bc + '</li>');
      }
    });
    bcEl.innerHTML = items.join('');
  }

  // Toggle Sidebar Mobile
  const sidebarEl = document.getElementById('gbkSidebar');
  const backdropEl = document.getElementById('gbkSidebarBackdrop');
  const btnToggle = document.getElementById('btnToggleSidebar');
  if (btnToggle && sidebarEl && backdropEl) {
    btnToggle.addEventListener('click', () => {
      sidebarEl.classList.toggle('show');
      backdropEl.classList.toggle('show');
    });
    backdropEl.addEventListener('click', () => {
      sidebarEl.classList.remove('show');
      backdropEl.classList.remove('show');
    });
  }

  // Toggle Dark Mode
  const btnTheme = document.getElementById('btnToggleTheme');
  if (btnTheme) {
    const updateThemeIcon = () => {
      const current = document.documentElement.getAttribute('data-theme');
      btnTheme.innerHTML = current === 'dark' ? '<i class="fa-solid fa-sun text-warning"></i>' : '<i class="fa-solid fa-moon"></i>';
    };
    updateThemeIcon();
    btnTheme.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('gbk_theme', next);
      updateThemeIcon();
    });
  }

  // Tombol Logout
  const btnLogout = document.getElementById('btnLogoutApp');
  if (btnLogout) {
    btnLogout.addEventListener('click', async (e) => {
      e.preventDefault();
      const confirm = await Swal.fire({
        title: 'Keluar dari Sistem?',
        text: 'Sesi Anda akan diakhiri dan dicatat pada Audit Log.',
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#7b1113',
        cancelButtonText: 'Batal',
        confirmButtonText: 'Ya, Keluar',
      });
      if (confirm.isConfirmed) {
        await GbkApi.logout();
      }
    });
  }

  // Form Ganti Password Modal
  const formChangePass = document.getElementById('formChangePassword');
  if (formChangePass) {
    formChangePass.addEventListener('submit', async (e) => {
      e.preventDefault();
      const currentPassword = document.getElementById('cpCurrentPassword').value;
      const newPassword = document.getElementById('cpNewPassword').value;
      const confirmPassword = document.getElementById('cpConfirmPassword').value;

      if (newPassword !== confirmPassword) {
        Swal.fire({ icon: 'error', title: 'Tidak Cocok', text: 'Konfirmasi kata sandi baru tidak sama.', confirmButtonColor: '#7b1113' });
        return;
      }

      try {
        const res = await GbkApi.request('/api/auth/change-password', {
          method: 'POST',
          body: JSON.stringify({ currentPassword, newPassword }),
        });
        formChangePass.reset();
        const modalEl = document.getElementById('modalChangePassword');
        bootstrap.Modal.getInstance(modalEl)?.hide();
        Swal.fire({ icon: 'success', title: 'Berhasil', text: res.message, confirmButtonColor: '#7b1113' });
      } catch (err) {
        Swal.fire({ icon: 'error', title: 'Gagal Mengubah Kata Sandi', text: err.message, confirmButtonColor: '#7b1113' });
      }
    });
  }

  
  // Muat badge jumlah notifikasi belum dibaca di Topbar
  const themeBtn = document.getElementById('btnToggleTheme');
  if (themeBtn && !document.getElementById('btnTopbarNotifBell')) {
    const bellLink = document.createElement('a');
    bellLink.id = 'btnTopbarNotifBell';
    bellLink.href = '/pages/announcements.html?tab=notifications';
    bellLink.className = 'btn btn-outline-secondary btn-sm position-relative';
    bellLink.title = 'Notifikasi Sistem';
    bellLink.innerHTML = '<i class="fa-solid fa-bell"></i><span id="topbarNotifCount" class="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger d-none" style="font-size:0.6rem;">0</span>';
    themeBtn.parentNode.insertBefore(bellLink, themeBtn);

    GbkApi.request('/api/communication/notifications').then((nRes) => {
      const badge = document.getElementById('topbarNotifCount');
      if (badge && nRes.unreadCount > 0) {
        badge.textContent = nRes.unreadCount > 99 ? '99+' : String(nRes.unreadCount);
        badge.classList.remove('d-none');
      }
    }).catch(() => {});
  }
  
  return currentUser;
}


;(function () {
  function cleanPhaseBadges() {
    document.querySelectorAll('.sidebar span, .nav-sidebar span, aside span, .badge').forEach(function (el) {
      if (/^\s*Phase\s*\d+\s*$/i.test(el.textContent || '')) {
        el.style.display = 'none';
      }
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', cleanPhaseBadges);
  } else {
    cleanPhaseBadges();
  }
})();


;(function () {
  function stripUndefinedBadges() {
    document.querySelectorAll('aside span, .sidebar span, nav span').forEach(function (el) {
      if (/^\s*undefined\s*$/i.test(el.textContent || '')) {
        el.remove();
      }
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', stripUndefinedBadges);
  } else {
    stripUndefinedBadges();
  }
})();
