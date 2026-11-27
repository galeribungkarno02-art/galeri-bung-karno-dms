(function enforceMemberPortalGuard() {
  try {
    const isMemberOnly = (function isRegularMember() {
  try {
    const raw = localStorage.getItem('gbk_user') || localStorage.getItem('user') || localStorage.getItem('userData') || '{}';
    const u = JSON.parse(raw);
    const roleStr = [
      u.role, u.role_name, u.slug, u.level, u.jabatan,
      ...(Array.isArray(u.roles) ? u.roles.map(r => (typeof r === 'string' ? r : (r.slug || r.name || ''))) : [])
    ].filter(Boolean).join(' ').toLowerCase();

    if (!roleStr) return false;
    if (roleStr.includes('admin') || roleStr.includes('super') || roleStr.includes('staff') || roleStr.includes('sekretaris') || roleStr.includes('bendahara')) {
      return false;
    }
    return roleStr.includes('anggota') || roleStr.includes('member') || roleStr.includes('viewer');
  } catch (e) {
    return false;
  }
})();
    if (isMemberOnly && !window.location.pathname.includes('member-portal.html')) {
      window.location.replace('/pages/member-portal.html');
    }
  } catch (e) {}
})();

const GBK_LAYOUT = {
  hasPermission(user, permCode) {
    if (!user) return false;
    if (user.role === 'SUPER_ADMIN') return true;
    if (!permCode) return true;
    return Array.isArray(user.permissions) && user.permissions.includes(permCode);
  },

  async init(activeKey, pageTitle, breadcrumbs = []) {
    const loader = document.getElementById('gbk-global-loader');
    const token = GBK_API.getToken();

    if (!token) {
      window.location.href = '/pages/login.html';
      return null;
    }

    try {
      const res = await GBK_API.request('/auth/me');
      const user = res.data;

      this.renderSidebar(user, activeKey);
      this.renderNavbar(user, pageTitle, breadcrumbs);
      this.bindEvents();

      if (loader) {
        loader.style.opacity = '0';
        setTimeout(() => { loader.style.display = 'none'; }, 200);
      }
      return user;
    } catch (error) {
      GBK_API.clearToken();
      window.location.href = '/pages/login.html';
      return null;
    }
  },

  renderSidebar(user, activeKey) {
    const container = document.getElementById('gbk-sidebar-container');
    if (!container) return;

    const menuSections = [
      {
        heading: 'UTAMA',
        items: [
          { key: 'dashboard', label: 'Dashboard Utama', icon: 'fa-gauge-high', href: '/pages/dashboard.html', perm: 'dashboard.view' }
        ]
      },
      {
        heading: 'KEANGGOTAAN & ORGANISASI',
        items: [
          { key: 'members', label: 'Data Anggota', icon: 'fa-users', href: '/pages/members.html', perm: 'members.view' },
          { key: 'member-card', label: 'Kartu Anggota Digital', icon: 'fa-id-card', href: '/pages/member-card.html', perm: 'cards.manage' },
          { key: 'management', label: 'Data Pengurus', icon: 'fa-user-tie', href: '/pages/management.html', perm: 'management.manage' },
          { key: 'organization', label: 'Struktur Organisasi', icon: 'fa-sitemap', href: '/pages/organization.html', perm: 'management.manage' }
        ]
      },
      {
        heading: 'ADMINISTRASI & ARSIP',
        items: [
          { key: 'letters-in', label: 'Surat Masuk', icon: 'fa-envelope-open-text', href: '/pages/letters.html', perm: 'letters.manage' },
          { key: 'letters-out', label: 'Surat Keluar', icon: 'fa-paper-plane', href: '/pages/letters.html?tab=out', perm: 'letters.manage' },
          { key: 'dispositions', label: 'Disposisi Surat', icon: 'fa-share-nodes', href: '/pages/letters.html?tab=disposition', perm: 'letters.manage' },
          { key: 'archives', label: 'Arsip Dokumen', icon: 'fa-folder-open', href: '/pages/archives.html', perm: 'archives.view' }
        ]
      },
      {
        heading: 'PROGRAM & KEUANGAN',
        items: [
          { key: 'activities', label: 'Kegiatan & Absensi', icon: 'fa-calendar-check', href: '/pages/activities.html', perm: 'activities.view' },
          { key: 'finance', label: 'Keuangan & Kas', icon: 'fa-wallet', href: '/pages/finance.html', perm: 'finance.view' }
        ]
      },
      {
        heading: 'PENGATURAN SISTEM',
        items: [
          { key: 'users', label: 'Pengguna & Role', icon: 'fa-users-gear', href: '/pages/users.html', perm: 'users.manage' },
          { key: 'profile', label: 'Profil Akun Saya', icon: 'fa-user-circle', href: '/pages/profile.html', perm: null }
        ]
      }
    ];

    const navHtml = menuSections.map((sec) => {
      const visibleItems = sec.items.filter((item) => this.hasPermission(user, item.perm));
      if (!visibleItems.length) return '';

      const links = visibleItems.map((item) => {
        const isActive = item.key === activeKey ? 'active' : '';
        return `
          <a href="${item.href}" class="gbk-nav-link ${isActive}">
            <i class="fa-solid ${item.icon} fa-fw"></i>
            <span>${item.label}</span>
          </a>
        `;
      }).join('');

      return `
        <div class="gbk-nav-heading">${sec.heading}</div>
        ${links}
      `;
    }).join('');

    container.innerHTML = `
      <aside class="gbk-sidebar" id="gbk-sidebar">
        <div class="gbk-sidebar-brand">
          <div class="gbk-brand-emblem">GBK</div>
          <div>
            <div class="fw-bold text-white" style="font-size:0.9rem;line-height:1.15;">GALERI BUNG KARNO</div>
            <div style="font-size:0.65rem;color:var(--gbk-gold);letter-spacing:0.05em;">DIGITAL MANAGEMENT</div>
          </div>
        </div>
        <nav class="gbk-sidebar-nav">
          ${navHtml}
          <div class="gbk-nav-heading">PORTAL PUBLIK</div>
          <a href="/pages/verify-card.html" target="_blank" class="gbk-nav-link">
            <i class="fa-solid fa-qrcode fa-fw"></i>
            <span>Verifikasi KTA Publik</span>
          </a>
        </nav>
      </aside>
      <div class="gbk-sidebar-backdrop" id="gbk-sidebar-backdrop"></div>
    `;
  },

  renderNavbar(user, pageTitle, breadcrumbs) {
    const container = document.getElementById('gbk-navbar-container');
    if (!container) return;

    const initial = (user.full_name || user.username || 'U').charAt(0).toUpperCase();
    const crumbHtml = breadcrumbs.length
      ? `<nav aria-label="breadcrumb"><ol class="breadcrumb mb-0 small" style="font-size:0.75rem;">
          <li class="breadcrumb-item"><a href="/pages/dashboard.html" class="text-decoration-none text-muted">Beranda</a></li>
          ${breadcrumbs.map((b, idx) => idx === breadcrumbs.length - 1
            ? `<li class="breadcrumb-item active fw-semibold">${b}</li>`
            : `<li class="breadcrumb-item text-muted">${b}</li>`
          ).join('')}
        </ol></nav>`
      : '';

    container.innerHTML = `
      <header class="gbk-navbar">
        <div class="d-flex align-items-center gap-3">
          <button class="btn btn-sm btn-outline-secondary d-lg-none" id="gbk-sidebar-toggle" type="button">
            <i class="fa-solid fa-bars"></i>
          </button>
          <div>
            <h1 class="h6 fw-bold mb-0" style="color: var(--gbk-maroon);">${pageTitle}</h1>
            ${crumbHtml}
          </div>
        </div>

        <div class="dropdown">
          <button class="btn btn-sm btn-light border dropdown-toggle d-flex align-items-center gap-2" type="button" data-bs-toggle="dropdown">
            <span class="rounded-circle text-white fw-bold d-inline-flex align-items-center justify-content-center" style="width:26px;height:26px;background:var(--gbk-maroon);font-size:0.75rem;">${initial}</span>
            <span class="d-none d-sm-inline fw-semibold small">${user.full_name}</span>
          </button>
          <ul class="dropdown-menu dropdown-menu-end shadow-sm small">
            <li class="px-3 py-2 border-bottom">
              <div class="fw-bold">${user.full_name}</div>
              <div class="text-muted" style="font-size:0.75rem;">${user.role_name || user.role}</div>
            </li>
            <li>
              <a class="dropdown-item py-2" href="/pages/profile.html">
                <i class="fa-solid fa-user-circle me-2 text-secondary"></i>Profil Akun Saya
              </a>
            </li>
            ${this.hasPermission(user, 'users.manage') ? `
            <li>
              <a class="dropdown-item py-2" href="/pages/users.html">
                <i class="fa-solid fa-users-gear me-2 text-secondary"></i>Manajemen Pengguna & Role
              </a>
            </li>` : ''}
            <li><hr class="dropdown-divider my-1" /></li>
            <li>
              <button class="dropdown-item py-2 text-danger fw-semibold" id="gbk-btn-logout" type="button">
                <i class="fa-solid fa-right-from-bracket me-2"></i>Keluar (Logout)
              </button>
            </li>
          </ul>
        </div>
      </header>
    `;
  },

  bindEvents() {
    const toggleBtn = document.getElementById('gbk-sidebar-toggle');
    const sidebar = document.getElementById('gbk-sidebar');
    const backdrop = document.getElementById('gbk-sidebar-backdrop');

    if (toggleBtn && sidebar && backdrop) {
      toggleBtn.addEventListener('click', () => {
        sidebar.classList.toggle('show');
        backdrop.classList.toggle('show');
      });
      backdrop.addEventListener('click', () => {
        sidebar.classList.remove('show');
        backdrop.classList.remove('show');
      });
    }

    const logoutBtn = document.getElementById('gbk-btn-logout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        GBK_API.clearToken();
        window.location.href = '/pages/login.html';
      });
    }
  }
};

