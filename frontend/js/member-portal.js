document.addEventListener('DOMContentLoaded', function () {
  try { localStorage.removeItem('gbk_member_session'); } catch (_) {}
  // Hero Auto-Slide & Dots
  let slideIdx = 0;
  const slides = document.querySelectorAll('.hero-slide');
  const slideDots = document.querySelectorAll('#heroDotsRow .dot-ind');

  function goHeroSlide(idx) {
    slides.forEach((s, i) => s.classList.toggle('active', i === idx));
    slideDots.forEach((d, i) => d.classList.toggle('active', i === idx));
    slideIdx = idx;
  }

  slideDots.forEach(dot => {
    dot.addEventListener('click', () => goHeroSlide(Number(dot.dataset.slide || 0)));
  });

  if (slides.length > 0) {
    setInterval(() => goHeroSlide((slideIdx + 1) % slides.length), 4500);
  }

  // 4 ViewTab Switcher (Anggota, Kantor, Berita, Pengurus)
  function switchVTab(key) {
    document.querySelectorAll('.m-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('#vtabDotsRow .dot-ind').forEach(d => d.classList.remove('active'));
    document.querySelectorAll('.vt-panel').forEach(p => p.classList.remove('active'));

    const btn = document.getElementById('tab-btn-' + key);
    const dot = document.querySelector('#vtabDotsRow .dot-ind[data-vtab="' + key + '"]');
    const panel = document.getElementById('vpanel-' + key);

    if (btn) btn.classList.add('active');
    if (dot) dot.classList.add('active');
    if (panel) panel.classList.add('active');
  }

  document.querySelectorAll('[data-vtab]').forEach(el => {
    el.addEventListener('click', () => { if (!getSession()) return switchScreen('scr-login'); });
    el.addEventListener('click', () => switchVTab(el.dataset.vtab));
  });

  // Navigasi Layar Utama
  function switchScreen(screenId, navId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(n => n.classList.remove('active'));

    const scr = document.getElementById(screenId);
    const nav = document.getElementById(navId);
    if (scr) scr.classList.add('active');
    if (nav) nav.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  document.querySelectorAll('[data-screen]').forEach(el => {
    el.addEventListener('click', () => {
      switchScreen(el.dataset.screen, el.dataset.nav || 'bn-home');
    });
  });

  // Direktori Anggota & Pengurus
  const directoryData = [
    { name: 'AHMAD KHOIRUDIN', region: 'Wilayah DESA BUMI JAWA, LAMPUNG TIMUR', lvl: 'Pusat', gender: 'Laki-Laki', ini: 'AK' },
    { name: 'PENGURUS SOEKARNO CENTRE', region: 'Wilayah GEDUNG GARUDA, LAMPUNG', lvl: 'Pusat', gender: 'Laki-Laki', ini: 'SC' },
    { name: 'KOORDINATOR GERAKAN DESA', region: 'Wilayah KEC. BATANGHARI NUBAN', lvl: 'Daerah', gender: 'Laki-Laki', ini: 'GD' }
  ];
  let activeLvl = 'Semua';

  function renderDir() {
    const q = (document.getElementById('inpSearchDir')?.value || '').toLowerCase();
    const box = document.getElementById('dirContainer');
    if (!box) return;

    const list = directoryData.filter(d => {
      const okLvl = activeLvl === 'Semua' || d.lvl === activeLvl;
      const okQ = d.name.toLowerCase().includes(q) || d.region.toLowerCase().includes(q);
      return okLvl && okQ;
    });

    box.innerHTML = list.map(d => `
      <div class="member-box">
        <div class="member-top">
          <div class="member-ava">${d.ini}</div>
          <div>
            <div style="font-size:14.5px;font-weight:800;">${d.name}</div>
            <span class="member-badge">${d.region}</span>
          </div>
        </div>
        <div class="member-foot">Jenis Kelamin: ${d.gender} • Status: Aktif</div>
      </div>
    `).join('');
  }

  document.querySelectorAll('.f-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      activeLvl = tab.dataset.lvl || 'Semua';
      document.querySelectorAll('.f-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      renderDir();
    });
  });

  const searchDir = document.getElementById('inpSearchDir');
  if (searchDir) searchDir.addEventListener('input', renderDir);
  renderDir();

  // Toggle Depan / Belakang KTA
  document.querySelectorAll('[data-side]').forEach(btn => {
    btn.addEventListener('click', () => {
      const isFront = btn.dataset.side === 'front';
      document.getElementById('btnFront')?.classList.toggle('active', isFront);
      document.getElementById('btnBack')?.classList.toggle('active', !isFront);
      const frontEl = document.getElementById('ktaSideFront');
      const backEl = document.getElementById('ktaSideBack');
      if (frontEl) frontEl.style.display = isFront ? 'block' : 'none';
      if (backEl) backEl.style.display = isFront ? 'none' : 'block';
    });
  });

  document.getElementById('btnPrintKta')?.addEventListener('click', () => window.print());
  document.getElementById('btnGoAdminDash')?.addEventListener('click', () => {
    window.location.href = '/pages/dashboard.html';
  });

  // Pengiriman Form Pendaftaran
  function fileToBase64(inp) {
    return new Promise(resolve => {
      const f = inp && inp.files && inp.files[0];
      if (!f) return resolve('');
      const r = new FileReader();
      r.onload = () => resolve(r.result || '');
      r.onerror = () => resolve('');
      r.readAsDataURL(f);
    });
  }

  const regForm = document.getElementById('portalAppRegForm');
  if (regForm) {
    regForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('btnAppRegSubmit');
      const msg = document.getElementById('appRegMsg');
      btn.disabled = true;
      btn.textContent = 'Mengunggah Berkas ke Drive...';
      msg.style.color = '#8b1518';
      msg.textContent = 'Sedang memproses pendaftaran & sinkronisasi Google Sheets...';

      try {
        const fd = new FormData(regForm);
        const payload = Object.fromEntries(fd.entries());
        payload.foto_base64 = await fileToBase64(document.getElementById('app_foto'));
        payload.ktp_base64 = await fileToBase64(document.getElementById('app_ktp'));
        payload.kk_base64 = await fileToBase64(document.getElementById('app_kk'));
        payload.npwp_base64 = await fileToBase64(document.getElementById('app_npwp'));
        payload.rekening_base64 = await fileToBase64(document.getElementById('app_rek'));

        const res = await fetch('/api/portal/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (res.ok && data.success) {
          msg.style.color = '#15803d';
          msg.textContent = 'Berhasil terdaftar! No. KTA: ' + data.nomor_kta + ' (Tersimpan di Google Sheets & Drive)';
          regForm.reset();
        } else {
          throw new Error(data.message || 'Gagal mendaftar.');
        }
      } catch (err) {
        msg.style.color = '#b91c1c';
        msg.textContent = 'Error: ' + err.message;
      } finally {
        btn.disabled = false;
        btn.textContent = 'Kirim Pendaftaran & Simpan ke Drive';
      }
    });
  }
});
