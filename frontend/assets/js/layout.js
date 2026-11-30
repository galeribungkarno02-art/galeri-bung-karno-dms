const GBK_MENU_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'fa-gauge-high', href: '/pages/dashboard.html', section: 'UTAMA', permission: null, ready: true },
  { id: 'members', label: 'Data Anggota', icon: 'fa-users', href: '/pages/members.html', section: 'KEANGGOTAAN', permission: 'members.view', ready: true },
  { id: 'member-register', label: 'Pendaftaran Anggota', icon: 'fa-user-plus', href: '/pages/member-register.html', section: 'KEANGGOTAAN', permission: 'members.manage', ready: true },
  { id: 'member-card', label: 'Kartu Anggota Digital', icon: 'fa-id-card', href: '/pages/member-card.html', section: 'KEANGGOTAAN', permission: 'self.profile', ready: true },
  { id: 'management', label: 'Data Pengurus', icon: 'fa-user-tie', href: '/pages/management.html', section: 'ORGANISASI', permission: 'members.view', ready: true },
  { id: 'organization', label: 'Struktur Organisasi', icon: 'fa-sitemap', href: '/pages/organization.html', section: 'ORGANISASI', permission: 'members.view', ready: true },
  { id: 'letters-in', label: 'Surat Masuk', icon: 'fa-envelope-open-text', href: '/pages/letters.html?tab=in', section: 'ADMINISTRASI', permission: 'administration.manage', ready: true },
  { id: 'letters-out', label: 'Surat Keluar', icon: 'fa-paper-plane', href: '/pages/letters.html?tab=out', section: 'ADMINISTRASI', permission: 'administration.manage', ready: true },
  { id: 'dispositions', label: 'Disposisi Surat', icon: 'fa-share-nodes', href: '/pages/letters.html?tab=dispositions', section: 'ADMINISTRASI', permission: 'administration.manage', ready: true },
  { id: 'documents', label: 'Arsip Digital', icon: 'fa-folder-open', href: '/pages/documents.html', section: 'ADMINISTRASI', permission: 'administration.manage', ready: true },
  { id: 'activities', label: 'Kegiatan dan Agenda', icon: 'fa-calendar-days', href: '/pages/activities.html', section: 'KEGIATAN & KEUANGAN', permission: 'activities.manage', ready: true },
  { id: 'participants', label: 'Data Peserta Kegiatan', icon: 'fa-clipboard-user', href: '/pages/activities.html?tab=participants', section: 'KEGIATAN & KEUANGAN', permission: 'activities.manage', ready: true },
  { id: 'finance', label: 'Keuangan Organisasi', icon: 'fa-wallet', href: '/pages/finance.html', section: 'KEGIATAN & KEUANGAN', permission: 'finance.manage', ready: true },
  { id: 'announcements', label: 'Pengumuman', icon: 'fa-bullhorn', href: '/pages/announcements.html', section: 'INFORMASI & LAPORAN', permission: null, ready: true },
  { id: 'notifications', label: 'Notifikasi', icon: 'fa-bell', href: '/pages/announcements.html?tab=notifications', section: 'INFORMASI & LAPORAN', permission: null, ready: true },
  { id: 'reports', label: 'Laporan', icon: 'fa-file-chart-column', href: '/pages/reports.html', section: 'INFORMASI & LAPORAN', permission: 'reports.view', ready: true },
      
      
      
      
      { section: 'OPERASIONAL & LAPORAN', label: 'Cetak Massal KTA', icon: 'fas fa-id-card', href: '/pages/admin-kta-mass-print.html', roles: ['super_admin', 'admin'] },
      { section: 'OPERASIONAL & LAPORAN', label: 'Pos Absensi & Scan QR', icon: 'fas fa-qrcode', href: '/pages/admin-attendance.html', roles: ['super_admin', 'admin'] },
      { section: 'OPERASIONAL & LAPORAN', label: 'Laporan Bulanan', icon: 'fas fa-chart-line', href: '/pages/monthly-report.html', roles: ['super_admin', 'admin'] },
  { id: 'users', label: 'Manajemen Pengguna', icon: 'fa-users-gear', href: '/pages/users.html', section: 'SISTEM & KEAMANAN', permission: 'users.manage', ready: false },      { id: 'settings', label: 'Pengaturan', icon: 'fa-sliders', href: '/pages/settings.html?tab=general', section: 'SISTEM & KEAMANAN', permission: 'users.manage', ready: false },
  { id: 'backups', label: 'Backup Database', icon: 'fa-database', href: '/pages/settings.html?tab=backup', section: 'SISTEM & KEAMANAN', permission: 'system.backup', ready: false },
  { id: 'audit-logs', label: 'Audit Log', icon: 'fa-shield-halved', href: '/pages/settings.html?tab=audit', section: 'SISTEM & KEAMANAN', permission: 'users.manage', ready: false },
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


;(function enableSystemMenus() {
  const targets = [
    { key: 'Manajemen Pengguna', url: '/pages/users.html' },
    { key: 'Pengaturan', url: '/pages/settings.html?tab=general' },
    { key: 'Backup Database', url: '/pages/settings.html?tab=backup' },
    { key: 'Audit Log', url: '/pages/settings.html?tab=audit' }
  ];

  function patchNodes() {
    const sidebar = document.querySelector('aside, .sidebar, #sidebar, nav') || document.body;
    const candidates = sidebar.querySelectorAll('a, button, li, .nav-item, .menu-item, [data-route], [data-href]');

    candidates.forEach(function (el) {
      // Abaikan kontainer besar yang membungkus banyak menu sekaligus
      if (el.querySelectorAll('a, li').length > 1) return;

      const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
      const hit = targets.find(function (t) { return txt.includes(t.key); });
      if (!hit) return;

      el.style.pointerEvents = 'auto';
      el.style.cursor = 'pointer';
      el.style.opacity = '1';
      el.removeAttribute('disabled');
      el.classList.remove('disabled', 'coming-soon', 'roadmap-item');

      const a = el.tagName === 'A' ? el : el.querySelector('a');
      if (a) {
        a.setAttribute('href', hit.url);
        a.style.pointerEvents = 'auto';
        a.style.cursor = 'pointer';
        a.removeAttribute('disabled');
        a.onclick = null;
      }

      if (!el.dataset.gbkSysReady) {
        el.dataset.gbkSysReady = '1';
        el.addEventListener('click', function (ev) {
          ev.preventDefault();
          ev.stopImmediatePropagation();
          window.location.assign(hit.url);
        }, true);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', patchNodes);
  } else {
    patchNodes();
  }
  setTimeout(patchNodes, 200);
  setTimeout(patchNodes, 800);
})();


;(function autoHydrateSidebarAndHeader() {
  async function hydrateShell() {
    try {
      if (typeof renderLayout === 'function') renderLayout();
      else if (typeof initLayout === 'function') initLayout();
    } catch (e) {}

    // Isi nama & role di pojok kanan atas jika masih tertulis "Memuat..."
    const topArea = document.querySelector('header, .topbar, .navbar, .header-right') || document.body;
    if ((topArea.textContent || '').includes('Memuat...')) {
      const keys = ['gbk_token', 'token', 'accessToken', 'auth_token'];
      let tok = '';
      for (const k of keys) {
        const v = localStorage.getItem(k) || sessionStorage.getItem(k);
        if (v && v.split('.').length === 3) { tok = v.replace(/^"|"$/g, ''); break; }
      }
      if (tok) {
        try {
          const res = await fetch('/api/auth/me', { headers: { Authorization: 'Bearer ' + tok } });
          const json = await res.json();
          const u = json.user || json.data || json;
          if (u && (u.full_name || u.username)) {
            document.querySelectorAll('*').forEach(function (el) {
              if (el.children.length === 0 && (el.textContent || '').trim() === 'Memuat...') {
                el.textContent = u.full_name || u.username;
              }
              if (el.children.length === 0 && (el.textContent || '').trim() === 'ROLE') {
                const roleText = (u.role && typeof u.role === 'object') ? (u.role.name || u.role.slug) : (u.role || 'SUPER ADMIN');
                el.textContent = String(roleText).toUpperCase();
              }
            });
          }
        } catch (e) {}
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', hydrateShell);
  } else {
    hydrateShell();
  }
  setTimeout(hydrateShell, 250);
})();


;(function ensureSidebarMenuPopulated() {
  function populateIfEmpty() {
    const aside = document.querySelector('aside, .sidebar, #sidebar');
    if (!aside) return;

    // Cari sub-kontainer menu di dalam aside (selain header logo merah di atas)
    const navContainer = aside.querySelector('#sidebar-menu, #sidebarMenu, #nav-menu, .sidebar-menu, .sidebar-nav, nav, ul') || aside;
    const existingLinks = aside.querySelectorAll('a[href*="/pages/"]');
    if (existingLinks.length >= 5) return; // Sudah terisi oleh layout.js utama

    // Paksa panggil fungsi layout bawaan jika tersedia
    try {
      if (typeof buildSidebar === 'function') buildSidebar();
      else if (typeof renderSidebar === 'function') renderSidebar();
      else if (typeof loadSidebar === 'function') loadSidebar();
    } catch (e) {}

    if (aside.querySelectorAll('a[href*="/pages/"]').length >= 5) return;

    // Jika masih kosong karena halaman baru belum terdaftar di whitelist layout.js, render menu lengkap 1-20
    const groups = [
      {
        title: 'UTAMA',
        items: [
          { label: 'Dashboard Utama', href: '/pages/dashboard.html', icon: '📊' },
          { label: 'Profil & Sambutan', href: '/pages/organization.html', icon: '🏛️' }
        ]
      },
      {
        title: 'KEANGGOTAAN & KEGIATAN',
        items: [
          { label: 'Data Anggota', href: '/pages/members.html', icon: '👥' },
          { label: 'Struktur Pengurus', href: '/pages/management.html', icon: '🎖️' },
          { label: 'Agenda Kegiatan', href: '/pages/activities.html', icon: '📅' },
          { label: 'Pengumuman', href: '/pages/announcements.html', icon: '📢' }
        ]
      },
      {
        title: 'ADMINISTRASI',
        items: [
          { label: 'Surat Masuk', href: '/pages/letters.html?tab=in', icon: '📥' },
          { label: 'Surat Keluar', href: '/pages/letters.html?tab=out', icon: '📤' },
          { label: 'Disposisi Surat', href: '/pages/letters.html?tab=disp', icon: '🔀' },
          { label: 'Arsip Digital', href: '/pages/documents.html', icon: '📁' }
        ]
      },
      {
        title: 'KEUANGAN & ASET',
        items: [
          { label: 'Kas & Keuangan', href: '/pages/finance.html', icon: '💰' },
          { label: 'Inventaris Aset', href: '/pages/finance.html?tab=assets', icon: '📦' },
          { label: 'Laporan Keuangan', href: '/pages/finance.html?tab=report', icon: '📑' }
        ]
      },
      {
        title: 'OPERASIONAL & LAPORAN',
        items: [
          { label: 'Cetak Massal KTA', href: '/pages/admin-kta-mass-print.html', icon: 'fas fa-id-card' },
          { label: 'Pos Absensi & Scan QR', href: '/pages/admin-attendance.html', icon: 'fas fa-qrcode' },
          { label: 'Laporan Bulanan', href: '/pages/monthly-report.html', icon: 'fas fa-chart-line' }
        ]
      },
      {
        title: 'SISTEM & KEAMANAN',
        items: [
          { label: 'Manajemen Pengguna', href: '/pages/users.html', icon: '👤' },
          { label: 'Pengaturan', href: '/pages/settings.html?tab=general', icon: '⚙️' },
          { label: 'Backup Database', href: '/pages/settings.html?tab=backup', icon: '🗄️' },
          { label: 'Audit Log', href: '/pages/settings.html?tab=audit', icon: '🛡️' }
        ]
      }
    ];

    const curPath = window.location.pathname + window.location.search;
    const html = groups.map(g => {
      const links = g.items.map(it => {
        const isAct = curPath === it.href || (it.href === '/pages/users.html' && window.location.pathname.endsWith('/users.html'));
        const bg = isAct ? 'background:#8b1d1d;color:#fff;border-left:3px solid #facc15;' : 'color:#e2e8f0;';
        return '<a href="' + it.href + '" style="display:flex;align-items:center;gap:10px;padding:10px 16px;margin:2px 8px;border-radius:8px;text-decoration:none;font-size:13.5px;font-weight:500;' + bg + '">' +
          '<span>' + it.icon + '</span><span>' + it.label + '</span></a>';
      }).join('');
      return '<div style="margin-top:14px;"><div style="padding:4px 18px;font-size:11px;font-weight:700;letter-spacing:.06em;color:#facc15;">' + g.title + '</div>' + links + '</div>';
    }).join('');

    const wrapper = document.createElement('div');
    wrapper.id = 'gbk-fallback-nav';
    wrapper.style.cssText = 'padding:8px 0 24px;overflow-y:auto;';
    wrapper.innerHTML = html;
    if (navContainer !== aside && navContainer.children.length === 0) {
      navContainer.appendChild(wrapper);
    } else {
      aside.appendChild(wrapper);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', populateIfEmpty);
  } else {
    populateIfEmpty();
  }
  setTimeout(populateIfEmpty, 200);
})();




;(function syncSeparateMemberMenus() {
  function applyMenuLinks() {
    const pathNow = window.location.pathname;
    const sidebar = document.querySelector('aside, .sidebar, #sidebar, nav');
    if (!sidebar) return;

    sidebar.querySelectorAll('a, li, .nav-item, .menu-item').forEach(function (el) {
      if (el.querySelectorAll('a, li').length > 1) return;
      const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
      const a = el.tagName === 'A' ? el : el.querySelector('a');

      if (txt.includes('Data Anggota')) {
        if (a) a.setAttribute('href', '/pages/members.html');
        const active = pathNow.endsWith('/members.html');
        el.classList.toggle('active', active);
        if (a) a.classList.toggle('active', active);
      } else if (txt.includes('Pendaftaran Anggota')) {
        if (a) a.setAttribute('href', '/pages/member-register.html');
        const active = pathNow.endsWith('/member-register.html');
        el.classList.toggle('active', active);
        if (a) a.classList.toggle('active', active);
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', applyMenuLinks);
  else applyMenuLinks();
  setTimeout(applyMenuLinks, 200);
})();


;(function upgradeSidebarProfessionalUI() {
  // Suntikkan stylesheet khusus sidebar modern
  if (!document.getElementById('gbk-pro-sidebar-css')) {
    const style = document.createElement('style');
    style.id = 'gbk-pro-sidebar-css';
    style.textContent = `
      aside, .sidebar, #sidebar {
        background: linear-gradient(180deg, #0b1324 0%, #0f172a 100%) !important;
        border-right: 1px solid rgba(212, 175, 55, 0.22) !important;
        box-shadow: 4px 0 24px rgba(2, 6, 23, 0.28) !important;
        scrollbar-width: thin !important;
        scrollbar-color: rgba(212, 175, 55, 0.45) transparent !important;
      }
      aside::-webkit-scrollbar, .sidebar::-webkit-scrollbar, #sidebar::-webkit-scrollbar {
        width: 5px !important;
      }
      aside::-webkit-scrollbar-thumb, .sidebar::-webkit-scrollbar-thumb, #sidebar::-webkit-scrollbar-thumb {
        background: rgba(212, 175, 55, 0.45) !important;
        border-radius: 99px !important;
      }

      /* Judul kategori grup (UTAMA, KEANGGOTAAN, ORGANISASI, dll.) */
      aside .nav-section-title,
      aside .menu-header,
      .sidebar .nav-section-title,
      .gbk-nav-group-label {
        font-size: 10.5px !important;
        font-weight: 800 !important;
        letter-spacing: 0.1em !important;
        text-transform: uppercase !important;
        color: #eab308 !important;
        padding: 16px 18px 6px 18px !important;
        margin-top: 4px !important;
        border-top: 1px solid rgba(148, 163, 184, 0.08) !important;
        display: block !important;
      }
      aside .nav-section-title:first-of-type,
      .gbk-nav-group-label:first-of-type {
        border-top: none !important;
        padding-top: 12px !important;
      }

      /* Item navigasi menu */
      aside a[href*="/pages/"],
      .sidebar a[href*="/pages/"],
      aside .nav-item > a,
      aside .menu-item {
        display: flex !important;
        align-items: center !important;
        gap: 11px !important;
        margin: 3px 10px !important;
        padding: 10px 14px !important;
        border-radius: 10px !important;
        font-size: 13.5px !important;
        font-weight: 500 !important;
        color: #cbd5e1 !important;
        text-decoration: none !important;
        border-left: 3px solid transparent !important;
        transition: all 0.18s cubic-bezier(0.4, 0, 0.2, 1) !important;
      }

      /* Efek hover elegan */
      aside a[href*="/pages/"]:hover,
      .sidebar a[href*="/pages/"]:hover,
      aside .nav-item > a:hover,
      aside .menu-item:hover {
        background: rgba(255, 255, 255, 0.07) !important;
        color: #ffffff !important;
        transform: translateX(3px) !important;
      }

      /* Status menu aktif merah marun beraksen emas */
      aside a[href*="/pages/"].active,
      aside .nav-item.active > a,
      aside .menu-item.active,
      .sidebar a.active {
        background: linear-gradient(90deg, #8b1d1d 0%, #7f1d1d 100%) !important;
        color: #ffffff !important;
        font-weight: 700 !important;
        border-left: 3.5px solid #facc15 !important;
        box-shadow: 0 4px 12px rgba(127, 29, 29, 0.38) !important;
        transform: none !important;
      }
    `;
    document.head.appendChild(style);
  }

  function stripNumbersAndPolish() {
    const sidebar = document.querySelector('aside, .sidebar, #sidebar, nav');
    if (!sidebar) return;

    // Hapus angka "1. " - "20. " pada node teks di dalam sidebar
    const walker = document.createTreeWalker(sidebar, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      if (/^s*(?:[1-9]|1[0-9]|20).s+/.test(node.nodeValue || '')) {
        node.nodeValue = node.nodeValue.replace(/^s*(?:[1-9]|1[0-9]|20).s+/, '');
      }
    }

    // Tandai label kategori grup huruf kapital (UTAMA, KEANGGOTAAN, dll.)
    sidebar.querySelectorAll('div, span, p, li').forEach(el => {
      if (el.children.length === 0) {
        const t = (el.textContent || '').trim();
        if (/^(UTAMA|KEANGGOTAAN|ORGANISASI|ADMINISTRASI|KEGIATAN & KEUANGAN|OPERASIONAL & LAPORAN|SISTEM & KEAMANAN)$/.test(t)) {
          el.classList.add('gbk-nav-group-label');
        }
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', stripNumbersAndPolish);
  } else {
    stripNumbersAndPolish();
  }
  setTimeout(stripNumbersAndPolish, 150);
  setTimeout(stripNumbersAndPolish, 500);
})();


;(function purgePersuratanAndUndefined() {
  function cleanNow() {
    const sidebar = document.querySelector('aside, .sidebar, #sidebar, nav');
    if (!sidebar) return;

    // 1. Hapus semua badge/elemen yang bertuliskan "undefined"
    sidebar.querySelectorAll('span, small, div, b, i').forEach(function (el) {
      if (el.children.length === 0 && /^\s*undefined\s*$/i.test(el.textContent || '')) {
        el.remove();
      }
    });

    // 2. Hapus header "PERSURATAN & ARSIP" beserta item duplikat di bawahnya
    const dupTitles = ['Surat Masuk', 'Surat Keluar & Kop Resmi', 'Disposisi Surat', 'Arsip Digital DMS'];
    const allNodes = Array.from(sidebar.querySelectorAll('*'));

    allNodes.forEach(function (el) {
      if (el.children.length !== 0) return;
      const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();

      if (/^PERSURATAN\s*&\s*ARSIP$/i.test(txt)) {
        const groupBox = el.closest('.nav-section, .menu-group, ul');
        if (groupBox && !groupBox.textContent.includes('ADMINISTRASI')) {
          groupBox.remove();
          return;
        }
        // Hapus 4 sibling menu tepat di bawah header PERSURATAN & ARSIP
        let sib = el.nextElementSibling;
        let count = 0;
        while (sib && count < 4) {
          const nextSib = sib.nextElementSibling;
          const sibTxt = (sib.textContent || '').replace(/\s+/g, ' ').trim();
          if (dupTitles.some(t => sibTxt.includes(t))) {
            sib.remove();
            count++;
            sib = nextSib;
          } else {
            break;
          }
        }
        el.remove();
      }
    });

    // 3. Hapus sisa item spesifik "Surat Keluar & Kop Resmi" atau "Arsip Digital DMS" jika masih tertinggal
    sidebar.querySelectorAll('a, li, .nav-item, .menu-item').forEach(function (item) {
      if (item.querySelectorAll('a, li').length > 1) return;
      const t = (item.textContent || '').replace(/\s+/g, ' ').trim();
      if (t.includes('Surat Keluar & Kop Resmi') || t.includes('Arsip Digital DMS')) {
        item.remove();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', cleanNow);
  } else {
    cleanNow();
  }
  setTimeout(cleanNow, 100);
  setTimeout(cleanNow, 400);
  setTimeout(cleanNow, 1000);
})();


;(function upgradeSidebarIconsPro() {
  if (!document.getElementById('gbk-sidebar-icon-pro-css')) {
    const st = document.createElement('style');
    st.id = 'gbk-sidebar-icon-pro-css';
    st.textContent = `
      aside a[href*="/pages/"] i,
      aside a[href*="/pages/"] svg,
      aside .nav-item i,
      aside .nav-item svg,
      aside .menu-item i,
      aside .menu-item svg {
        width: 18px !important;
        height: 18px !important;
        min-width: 18px !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        color: #eab308 !important;
        fill: currentColor !important;
        font-size: 15px !important;
        flex-shrink: 0 !important;
        transition: transform 0.18s ease, color 0.18s ease !important;
      }
      aside a[href*="/pages/"].active i,
      aside a[href*="/pages/"].active svg,
      aside a[href*="/pages/"]:hover i,
      aside a[href*="/pages/"]:hover svg {
        color: #fef08a !important;
        transform: scale(1.08) !important;
      }
    `;
    document.head.appendChild(st);
  }

  // Ikon SVG presisi (senada dengan gaya ikon solid emas Backup Database & Audit Log)
  const customSvgIcons = {
    'Cetak Massal KTA': '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 14H4V6h16v12zM6 10h4v4H6v-4zm6 0h6v1.5h-6V10zm0 2.5h4V14h-4v-1.5z"/></svg>',
    'Pos Absensi & Scan QR': '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M3 3h6v2H5v4H3V3zm12 0h6v6h-2V5h-4V3zM3 15h2v4h4v2H3v-6zm16 4h-4v2h6v-6h-2v4zM7 7h4v4H7V7zm6 0h4v4h-4V7zM7 13h4v4H7v-4zm6 0h2v2h-2v-2zm2 2h2v2h-2v-2zm-2 2h2v2h-2v-2z"/></svg>',
    'Laporan Bulanan': '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z"/></svg>'
  };

  function applyIcons() {
    const sidebar = document.querySelector('aside, .sidebar, #sidebar, nav');
    if (!sidebar) return;

    sidebar.querySelectorAll('a, li, .nav-item, .menu-item').forEach(el => {
      if (el.querySelectorAll('a, li').length > 1) return;
      const label = (el.textContent || '').replace(/\s+/g, ' ').trim();
      const matchedKey = Object.keys(customSvgIcons).find(k => label.includes(k));
      if (!matchedKey) return;

      const iconHolder = el.querySelector('i, svg, .icon, .nav-icon');
      if (iconHolder && !iconHolder.dataset.gbkIconFixed) {
        const wrapper = document.createElement('span');
        wrapper.dataset.gbkIconFixed = '1';
        wrapper.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;flex-shrink:0;color:#eab308;';
        wrapper.innerHTML = customSvgIcons[matchedKey];
        iconHolder.replaceWith(wrapper);
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', applyIcons);
  else applyIcons();
  setTimeout(applyIcons, 150);
  setTimeout(applyIcons, 500);
})();


;(function syncAttendanceMenuLink() {
  function bindAttendanceMenu() {
    const sidebar = document.querySelector('aside, .sidebar, #sidebar, nav');
    if (!sidebar) return;
    const isAttPage = window.location.pathname.endsWith('/admin-attendance.html');

    sidebar.querySelectorAll('a, li, .nav-item, .menu-item').forEach(function (el) {
      if (el.querySelectorAll('a, li').length > 1) return;
      const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!txt.includes('Pos Absensi & Scan QR')) return;

      const a = el.tagName === 'A' ? el : el.querySelector('a');
      if (a) a.setAttribute('href', '/pages/admin-attendance.html');
      el.style.cursor = 'pointer';

      if (!el.dataset.attNavBound) {
        el.dataset.attNavBound = '1';
        el.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopImmediatePropagation();
          window.location.href = '/pages/admin-attendance.html';
        }, true);
      }

      if (isAttPage) {
        el.classList.add('active');
        if (a) a.classList.add('active');
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindAttendanceMenu);
  else bindAttendanceMenu();
  setTimeout(bindAttendanceMenu, 200);
})();


;(function bindSettingsSidebarTabs() {
  function syncSettingsLinks() {
    const sidebar = document.querySelector('aside, .sidebar, #sidebar, nav');
    if (!sidebar) return;
    const isSettings = window.location.pathname.endsWith('/settings.html');
    const tabNow = new URLSearchParams(window.location.search).get('tab') || 'general';

    sidebar.querySelectorAll('a, li, .nav-item, .menu-item').forEach(el => {
      if (el.querySelectorAll('a, li').length > 1) return;
      const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
      const a = el.tagName === 'A' ? el : el.querySelector('a');
      let targetUrl = null;
      let matchActive = false;

      if (txt === 'Pengaturan') {
        targetUrl = '/pages/settings.html?tab=general';
        matchActive = isSettings && tabNow === 'general';
      } else if (txt === 'Backup Database') {
        targetUrl = '/pages/settings.html?tab=backup';
        matchActive = isSettings && tabNow === 'backup';
      } else if (txt === 'Audit Log') {
        targetUrl = '/pages/settings.html?tab=audit';
        matchActive = isSettings && tabNow === 'audit';
      }

      if (targetUrl) {
        if (a) a.setAttribute('href', targetUrl);
        if (!el.dataset.sysTabBound) {
          el.dataset.sysTabBound = '1';
          el.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopImmediatePropagation();
            window.location.href = targetUrl;
          }, true);
        }
        if (isSettings) {
          el.classList.toggle('active', matchActive);
          if (a) a.classList.toggle('active', matchActive);
        }
      }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncSettingsLinks);
  else syncSettingsLinks();
  setTimeout(syncSettingsLinks, 200);
})();


;(function globalProfileAndSidebarGuard() {
  function readJwtToken() {
    const keys = ['gbk_token', 'token', 'accessToken', 'auth_token', 'jwt'];
    for (const k of keys) {
      const v = localStorage.getItem(k) || sessionStorage.getItem(k);
      if (v && v.split('.').length === 3) return v.replace(/^"|"$/g, '');
    }
    for (let i = 0; i < localStorage.length; i++) {
      const val = localStorage.getItem(localStorage.key(i)) || '';
      if (val.startsWith('eyJ') && val.split('.').length === 3) return val.replace(/^"|"$/g, '');
    }
    return '';
  }

  function decodeJwtPayload(token) {
    try {
      const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(decodeURIComponent(escape(atob(base64))));
    } catch (e) {
      return null;
    }
  }

  function applyProfileText(nameText, roleText) {
    document.querySelectorAll('*').forEach(el => {
      if (el.children.length === 0) {
        const t = (el.textContent || '').trim();
        if (t === 'Memuat...' && nameText) el.textContent = nameText;
        if (t === 'ROLE' && roleText) el.textContent = String(roleText).toUpperCase();
      }
    });
  }

  async function hydrateGlobalTopProfile() {
    const token = readJwtToken();
    if (!token) return;

    // 1. Isi instan dari payload JWT agar tidak berkedip "Memuat... / ROLE"
    const claims = decodeJwtPayload(token);
    if (claims) {
      const instantName = claims.full_name || claims.name || claims.username || claims.email;
      const instantRole = claims.role_name || claims.role || 'ADMIN';
      applyProfileText(instantName, instantRole);
    }

    // 2. Sinkronkan data terbaru dari /api/auth/me
    try {
      const res = await fetch('/api/auth/me', {
        headers: { 'Authorization': 'Bearer ' + token }
      });
      const json = await res.json();
      const u = json.user || json.data || json;
      if (!u) return;
      const finalName = u.full_name || u.name || u.username || 'Administrator';
      const roleObj = u.role;
      const finalRole = (roleObj && typeof roleObj === 'object')
        ? (roleObj.name || roleObj.slug)
        : (u.role_name || roleObj || 'ADMIN');
      applyProfileText(finalName, finalRole);
    } catch (e) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', hydrateGlobalTopProfile);
  } else {
    hydrateGlobalTopProfile();
  }
  setTimeout(hydrateGlobalTopProfile, 250);
})();
