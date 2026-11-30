document.addEventListener('DOMContentLoaded', () => {
  if (!document.querySelector('link[href*="executive-theme.css"]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/assets/css/executive-theme.css';
    document.head.appendChild(link);
  }

  const iconMap = {
    'fa-gauge': '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
    'fa-mobile': '<rect x="6" y="2" width="12" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/>',
    'fa-users': '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    'fa-user-plus': '<path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/>',
    'fa-user-check': '<path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><polyline points="17 11 19 13 23 9"/>',
    'fa-user-xmark': '<path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="18" y1="8" x2="23" y2="13"/><line x1="23" y1="8" x2="18" y2="13"/>',
    'fa-user-tie': '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    'fa-id-card': '<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="12" r="2"/><line x1="14" y1="10" x2="18" y2="10"/><line x1="14" y1="14" x2="18" y2="14"/>',
    'fa-sitemap': '<rect x="9" y="2" width="6" height="5" rx="1"/><rect x="2" y="17" width="6" height="5" rx="1"/><rect x="16" y="17" width="6" height="5" rx="1"/><path d="M12 7v5M5 17v-5h14v5"/>',
    'fa-envelope': '<rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="22,6 12,13 2,6"/>',
    'fa-paper-plane': '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
    'fa-share': '<polyline points="15 14 20 9 15 4"/><path d="M4 20v-7a4 4 0 0 1 4-4h12"/>',
    'fa-folder': '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
    'fa-calendar': '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    'fa-wallet': '<rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/>',
    'fa-bullhorn': '<path d="M3 11l18-5v12L3 13v-2z"/><path d="M11 14v5a2 2 0 0 1-2 2H7"/>',
    'fa-bell': '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
    'fa-file': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>',
    'fa-sliders': '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/>',
    'fa-database': '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
    'fa-shield': '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    'fa-rotate': '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
    'fa-moon': '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    'fa-arrow-trend-up': '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>',
    'fa-arrow-trend-down': '<polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/>',
    'fa-bars': '<line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>'
  };

  const paintIcons = () => {
    const fontReady = document.fonts && document.fonts.check('12px "Font Awesome 6 Free"');
    if (fontReady) return;
    document.querySelectorAll('i[class*="fa-"]').forEach((el) => {
      if (el.dataset.svgDone) return;
      const cls = el.className;
      let svgPath = '<circle cx="12" cy="12" r="4"/>';
      for (const k of Object.keys(iconMap)) {
        if (cls.includes(k)) { svgPath = iconMap[k]; break; }
      }
      el.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;">' + svgPath + '</svg>';
      el.dataset.svgDone = '1';
    });
  };

  paintIcons();
  setTimeout(paintIcons, 500);

  // Widget Verifikasi Pendaftar Portal & Tombol Salin Link Pendaftaran pada Dashboard Admin
  if (window.location.pathname.includes('dashboard.html') && !document.getElementById('gbkPortalVerifyWidget')) {
    const mainArea = document.querySelector('main') || document.querySelector('.content-wrapper') || document.body;
    const panel = document.createElement('div');
    panel.id = 'gbkPortalVerifyWidget';
    panel.className = 'card';
    panel.style.margin = '18px 24px';
    panel.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
        <div>
          <h4 style="margin:0;font-size:16px;font-weight:800;color:#8b1518;">Verifikasi Pendaftaran Anggota Portal & Berkas Persyaratan</h4>
          <div style="font-size:12px;color:#64748b;">Pemeriksaan berkas KTP, KK, NPWP, Buku Rekening, dan pengaktifan status KTA Digital.</div>
        </div>
        <button type="button" id="btnCopyPortalRegLink" class="btn btn-primary">Salin Link Pendaftaran Anggota</button>
      </div>
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
          <thead>
            <tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0;text-align:left;">
              <th style="padding:10px;">No. KTA</th>
              <th style="padding:10px;">Nama & NIK</th>
              <th style="padding:10px;">Wilayah</th>
              <th style="padding:10px;">Berkas Unggahan</th>
              <th style="padding:10px;">Status</th>
              <th style="padding:10px;">Aksi</th>
            </tr>
          </thead>
          <tbody id="portalSubmissionsBody">
            <tr><td colspan="6" style="padding:12px;color:#64748b;">Memuat data pendaftar...</td></tr>
          </tbody>
        </table>
      </div>
    `;
    mainArea.appendChild(panel);

    document.getElementById('btnCopyPortalRegLink').addEventListener('click', async () => {
      const url = window.location.origin + '/portal';
      try {
        await navigator.clipboard.writeText(url);
        alert('Link Portal Pendaftaran Anggota berhasil disalin:\n' + url);
      } catch (_) {
        prompt('Salin link pendaftaran anggota berikut:', url);
      }
    });

    const loadSubmissions = async () => {
      const tbody = document.getElementById('portalSubmissionsBody');
      try {
        const res = await fetch('/api/portal/submissions');
        const json = await res.json();
        const rows = json.data || [];
        if (!rows.length) {
          return;
        }
        tbody.innerHTML = rows.map((r) => {
          const b = r.berkas || {};
          const linkDoc = (url, label) => url
            ? '<a href="' + url + '" target="_blank" style="display:inline-block;margin:2px;padding:3px 7px;background:#fef2f2;color:#8b1518;border:1px solid #fecaca;border-radius:6px;text-decoration:none;font-weight:700;font-size:11px;">' + label + '</a>'
            : '<span style="color:#94a3b8;font-size:11px;margin:2px;">' + label + ' (-)</span>';

          const isActive = r.status === 'active';
          const statusBadge = isActive
            ? '<span style="background:#dcfce7;color:#166534;padding:3px 9px;border-radius:99px;font-weight:800;font-size:11px;">AKTIF</span>'
            : '<span style="background:#fef3c7;color:#92400e;padding:3px 9px;border-radius:99px;font-weight:800;font-size:11px;">PENDING</span>';

          const actionBtn = isActive
            ? ''
            : '<button type="button" data-approve-kta="' + r.nomor_kta + '" class="btn btn-primary" style="padding:5px 11px;font-size:11.5px;">Setujui & Aktifkan</button>';

          return `
            <tr style="border-bottom:1px solid #f1f5f9;">
              <td style="padding:10px;font-family:monospace;font-weight:700;color:#8b1518;">${r.nomor_kta}</td>
              <td style="padding:10px;"><strong>${r.nama_lengkap}</strong><br/><span style="color:#64748b;font-size:11px;">NIK: ${r.nik || '-'} | WA: ${r.no_hp || '-'}</span></td>
              <td style="padding:10px;">${r.desa || ''}, ${r.kabupaten || ''}</td>
              <td style="padding:10px;">
                ${linkDoc(b.pas_foto, 'Foto')}
                ${linkDoc(b.ktp, 'KTP')}
                ${linkDoc(b.kk, 'KK')}
                ${linkDoc(b.npwp, 'NPWP')}
                ${linkDoc(b.buku_rekening, 'Rekening')}
              </td>
              <td style="padding:10px;">${statusBadge}</td>
              <td style="padding:10px;">${actionBtn}</td>
            </tr>
          `;
        }).join('');

        tbody.querySelectorAll('[data-approve-kta]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const kta = btn.getAttribute('data-approve-kta');
            btn.disabled = true;
            btn.textContent = 'Memproses...';
            await fetch('/api/portal/approve/' + encodeURIComponent(kta), { method: 'POST' });
            loadSubmissions();
          });
        });
      } catch (_) {
        tbody.innerHTML = '<tr><td colspan="6" style="padding:12px;color:#b91c1c;">Gagal memuat daftar pendaftar.</td></tr>';
      }
    };
    loadSubmissions();
  }


  // Pengaya Halaman Pengaturan & Backup (settings.html)
  if (window.location.pathname.includes('settings.html')) {
    const params = new URLSearchParams(window.location.search);
    if (params.get('tab') === 'backups') {
      setTimeout(() => {
        const btns = Array.from(document.querySelectorAll('button, a, .nav-link'));
        const backupTab = btns.find((el) => el.textContent && el.textContent.includes('19. Backup'));
        if (backupTab) backupTab.click();
      }, 150);
    }

    const sqlBtn = document.querySelector('button[id*="Backup"], .btn-danger'); const targetContainer = (sqlBtn && sqlBtn.closest('.card, .panel, div[id*="backup"]') && sqlBtn.closest('.card, .panel, div[id*="backup"]').parentElement) || document.querySelector('#tab-backups') || document.querySelector('main') || document.body;
    if (targetContainer && !document.getElementById('gbkGoogleBackupCard')) {
      const card = document.createElement('div');
      card.id = 'gbkGoogleBackupCard';
      card.className = 'card';
      card.style.marginTop = '18px';
      card.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
          <div>
            <h4 style="margin:0;font-size:16px;font-weight:800;color:#8b1518;">Backup Otomatis ke Google Sheets &amp; Google Drive</h4>
            <div style="font-size:12.5px;color:#64748b;">Sinkronisasi seluruh tabel MySQL 8 (Pendaftaran, Anggota, Pengurus, Surat, Keuangan) serta berkas KTP/KK/NPWP/Rekening.</div>
          </div>
          <span id="gbkGoogleStatusBadge" style="padding:4px 10px;border-radius:99px;font-size:11.5px;font-weight:800;background:#fef3c7;color:#92400e;">Memeriksa Koneksi...</span>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
          <input type="url" id="gbkGasWebhookInput" placeholder="Tempel URL Web App Google Apps Script (https://script.google.com/macros/s/.../exec)" style="flex:1;min-width:260px;padding:9px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;" />
          <button type="button" id="btnSaveGasUrl" class="btn btn-outline-secondary" style="font-weight:700;">Simpan URL</button>
          <button type="button" id="btnRunGoogleBackup" class="btn btn-primary" style="font-weight:700;">Backup Sekarang ke Google</button>
        </div>
        <div id="gbkGoogleBackupLog" style="font-size:12.5px;font-weight:600;color:#334155;"></div>
      `;
      targetContainer.appendChild(card);

      const urlInput = document.getElementById('gbkGasWebhookInput');
      const badge = document.getElementById('gbkGoogleStatusBadge');
      const logBox = document.getElementById('gbkGoogleBackupLog');

      fetch('/api/backup/google-config')
        .then((r) => r.json())
        .then((cfg) => {
          if (cfg.webhookUrl) urlInput.value = cfg.webhookUrl;
          if (cfg.configured) {
            badge.style.background = '#dcfce7';
            badge.style.color = '#166534';
            badge.textContent = 'TERHUBUNG KE GOOGLE';
          } else {
            badge.textContent = 'URL APPS SCRIPT BELUM DIISI';
          }
        })
        .catch(() => { badge.textContent = 'SERVER OFFLINE'; });

      document.getElementById('btnSaveGasUrl').addEventListener('click', async () => {
        logBox.style.color = '#8b1518';
        logBox.textContent = 'Menyimpan URL Google Apps Script...';
        const res = await fetch('/api/backup/google-config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ webhookUrl: urlInput.value.trim() })
        });
        const data = await res.json();
        logBox.style.color = data.success ? '#15803d' : '#b91c1c';
        logBox.textContent = data.message;
        if (data.success) {
          badge.style.background = '#dcfce7';
          badge.style.color = '#166534';
          badge.textContent = 'TERHUBUNG KE GOOGLE';
        }
      });

      document.getElementById('btnRunGoogleBackup').addEventListener('click', async () => {
        const btn = document.getElementById('btnRunGoogleBackup');
        btn.disabled = true;
        logBox.style.color = '#8b1518';
        logBox.textContent = 'Mengirim seluruh data MySQL ke Google Sheets & Google Drive...';
        try {
          const res = await fetch('/api/backup/google', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: '{}'
          });
          const data = await res.json();
          logBox.style.color = data.success ? '#15803d' : '#b91c1c';
          logBox.innerHTML = data.success
            ? 'Berhasil! Seluruh tabel database tersimpan di Google Sheets &amp; Drive.'
            : (data.message || 'Gagal menjalankan backup.');
        } catch (err) {
          logBox.style.color = '#b91c1c';
          logBox.textContent = 'Gagal terhubung ke server: ' + err.message;
        } finally {
          btn.disabled = false;
        }
      });
    }
  }

});
