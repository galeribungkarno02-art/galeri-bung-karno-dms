document.addEventListener('DOMContentLoaded', function () {
  const SESSION_KEY = 'gbk_member_session';
  const PUBLIC_SCREENS = ['scr-login', 'scr-forgot', 'scr-reg'];
  try { localStorage.removeItem(SESSION_KEY); } catch (_) {}

  function getSession() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) { return null; }
  }

  function setTxt(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  
  function maskPhone(hp) {
    const s = String(hp || '').trim();
    if (!s || s === '-') return '+62812***80';
    const digits = s.replace(/[^0-9]/g, '');
    if (digits.length < 7) return s;
    const intl = digits.startsWith('0') ? ('+62' + digits.slice(1)) : ('+' + digits);
    return intl.slice(0, 7) + '***' + intl.slice(-2);
  }

  function applyMemberProfileToUI(member) {
    if (!member) return;
    const name = (member.nama_lengkap || 'ANGGOTA GBK').toUpperCase();
    const parts = name.split(' ').filter(Boolean);
    const initials = parts.length > 1 ? (parts[0][0] + parts[1][0]) : name.slice(0, 2);
    const kta = member.nomor_kta || 'GBK-2026';
    const role = member.jabatan || member.tingkat_kepengurusan || 'Anggota Terdaftar';
    const region = (member.alamat || 'DESA BUMI JAWA, LAMPUNG TIMUR').toUpperCase();

    document.querySelectorAll('.btn-avatar').forEach(function (el) { el.textContent = initials; });
    const avaWrap = document.getElementById('profAvatarWrap');
    if (avaWrap) {
      if (member.foto) {
        avaWrap.innerHTML = '<img src="' + member.foto + '" alt="Foto Profil" />';
      } else {
        avaWrap.innerHTML = '<span id="profAvatarInitials">' + initials + '</span>';
      }
    }

    setTxt('profFullName', name);
    setTxt('profRole', role);
    setTxt('profRegion', region);
    setTxt('profPhone', maskPhone(member.no_hp));

    setTxt('semuaKtaName', member.nama_lengkap || name);
    setTxt('semuaKtaMeta', role.toLowerCase() + ' • ' + kta.toLowerCase());
    setTxt('semuaKtaRegion', region);

    setTxt('ktaCardNo', 'NO. KTA: ' + kta);
    setTxt('ktaCardName', name);
    setTxt('ktaCardRole', role);
    setTxt('ktaCardRegion', region);
    setTxt('detFullName', member.nama_lengkap || name);
    setTxt('detKtaNo', kta);
    setTxt('detNik', member.nik || '-');
    setTxt('detDesa', region);

    setTxt('qrModalName', name);
    setTxt('qrModalKta', 'NO. KTA: ' + kta);
    const qrImg = document.getElementById('qrModalImg');
    if (qrImg) {
      const qrData = encodeURIComponent('GBK-KTA|' + kta + '|' + name);
      qrImg.src = 'https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=' + qrData;
    }

    const editName = document.getElementById('editFullName');
    const editHp = document.getElementById('editPhone');
    const editAddr = document.getElementById('editAddress');
    if (editName) editName.value = member.nama_lengkap || '';
    if (editHp) editHp.value = member.no_hp && member.no_hp !== '-' ? member.no_hp : '';
    if (editAddr) editAddr.value = member.alamat || '';
  }

  const qrBackdrop = document.getElementById('qrModalBackdrop');
  const openQrBtn = document.getElementById('btnOpenQrModal');
  const closeQrBtn = document.getElementById('btnCloseQrModal');
  if (openQrBtn && qrBackdrop) {
    openQrBtn.addEventListener('click', function () { qrBackdrop.classList.add('open'); });
  }
  if (closeQrBtn && qrBackdrop) {
    closeQrBtn.addEventListener('click', function () { qrBackdrop.classList.remove('open'); });
  }
  if (qrBackdrop) {
    qrBackdrop.addEventListener('click', function (e) {
      if (e.target === qrBackdrop) qrBackdrop.classList.remove('open');
    });
  }

  const editForm = document.getElementById('memberEditProfileForm');
  if (editForm) {
    editForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      const cur = getSession();
      if (!cur) return;
      const btn = document.getElementById('btnSaveEditProfile');
      const msg = document.getElementById('editProfileMsg');
      btn.disabled = true;
      btn.textContent = 'Menyimpan ke MySQL...';
      msg.className = 'msg-box';
      try {
        const res = await fetch('/api/portal/update-profile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: cur.id,
            nama_lengkap: document.getElementById('editFullName').value,
            no_hp: document.getElementById('editPhone').value,
            alamat: document.getElementById('editAddress').value,
            new_password: document.getElementById('editNewPass').value
          })
        });
        const data = await res.json();
        if (res.ok && data.success && data.member) {
          sessionStorage.setItem(SESSION_KEY, JSON.stringify(data.member));
          applyMemberProfileToUI(data.member);
          document.getElementById('editNewPass').value = '';
          msg.className = 'msg-box ok';
          msg.textContent = data.message;
          setTimeout(function () { switchScreen('scr-profile', 'bn-profile'); }, 1100);
        } else {
          throw new Error(data.message || 'Gagal memperbarui profil.');
        }
      } catch (err) {
        msg.className = 'msg-box err';
        msg.textContent = err.message;
      } finally {
        btn.disabled = false;
        btn.textContent = 'Simpan Perubahan Profil';
      }
    });
  }


  function switchScreen(screenId, navId) {
    const user = getSession();
    if (!user && !PUBLIC_SCREENS.includes(screenId)) {
      screenId = 'scr-login';
    }
    const isPublic = PUBLIC_SCREENS.includes(screenId);
    const shell = document.getElementById('appShell');
    const bottomNav = document.getElementById('bottomNavBar');
    if (shell) shell.classList.toggle('auth-mode', isPublic && !user);
    if (bottomNav) bottomNav.classList.toggle('visible', Boolean(user) && !['scr-login', 'scr-forgot'].includes(screenId));

    document.querySelectorAll('.screen').forEach(function (s) { s.classList.remove('active'); });
    document.querySelectorAll('.nav-btn').forEach(function (n) { n.classList.remove('active'); });
    const scr = document.getElementById(screenId);
    const nav = document.getElementById(navId);
    if (scr) scr.classList.add('active');
    if (nav) nav.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  document.querySelectorAll('[data-screen]').forEach(function (el) {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      switchScreen(this.getAttribute('data-screen'), this.getAttribute('data-nav') || 'bn-home');
    });
  });

  const backReg = document.getElementById('btnBackFromReg');
  if (backReg) {
    backReg.addEventListener('click', function () {
      if (getSession()) switchScreen('scr-home', 'bn-home');
      else switchScreen('scr-login');
    });
  }

  const loginForm = document.getElementById('memberLoginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      const btn = document.getElementById('btnLoginSubmit');
      const alertBox = document.getElementById('loginAlert');
      btn.disabled = true;
      btn.textContent = 'Memverifikasi Akun...';
      alertBox.className = 'msg-box';
      try {
        const res = await fetch('/api/portal/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            identifier: document.getElementById('loginIdentifier').value,
            password: document.getElementById('loginPassword').value
          })
        });
        const data = await res.json();
        if (res.ok && data.success && data.member) {
          sessionStorage.setItem(SESSION_KEY, JSON.stringify(data.member));
          applyMemberProfileToUI(data.member);
          loginForm.reset();
          switchScreen('scr-home', 'bn-home');
        } else {
          throw new Error(data.message || 'Gagal masuk ke portal anggota.');
        }
      } catch (err) {
        alertBox.className = 'msg-box err';
        alertBox.textContent = err.message;
      } finally {
        btn.disabled = false;
        btn.textContent = 'Masuk ke Beranda Anggota';
      }
    });
  }

  const forgotForm = document.getElementById('memberForgotForm');
  if (forgotForm) {
    forgotForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      const btn = document.getElementById('btnForgotSubmit');
      const alertBox = document.getElementById('forgotAlert');
      btn.disabled = true;
      btn.textContent = 'Memproses Pemulihan...';
      alertBox.className = 'msg-box';
      try {
        const res = await fetch('/api/portal/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            nik: document.getElementById('forgotNik').value,
            no_hp: document.getElementById('forgotPhone').value,
            new_password: document.getElementById('forgotNewPass').value
          })
        });
        const data = await res.json();
        if (res.ok && data.success) {
          alertBox.className = 'msg-box ok';
          alertBox.textContent = data.message;
          forgotForm.reset();
          setTimeout(function () { switchScreen('scr-login'); }, 1500);
        } else {
          throw new Error(data.message || 'Gagal mengatur ulang kata sandi.');
        }
      } catch (err) {
        alertBox.className = 'msg-box err';
        alertBox.textContent = err.message;
      } finally {
        btn.disabled = false;
        btn.textContent = 'Simpan Kata Sandi Baru';
      }
    });
  }

  const logoutBtn = document.getElementById('btnMemberLogout');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', function () {
      sessionStorage.removeItem(SESSION_KEY);
      switchScreen('scr-login');
    });
  }

  let slideIdx = 0;
  const slides = document.querySelectorAll('.hero-slide');
  const slideDots = document.querySelectorAll('#heroDotsRow .dot-ind');
  function goHeroSlide(idx) {
    slides.forEach(function (s, i) { s.classList.toggle('active', i === idx); });
    slideDots.forEach(function (d, i) { d.classList.toggle('active', i === idx); });
    slideIdx = idx;
  }
  slideDots.forEach(function (dot) {
    dot.addEventListener('click', function () { goHeroSlide(Number(dot.getAttribute('data-slide') || 0)); });
  });
  if (slides.length > 0) {
    setInterval(function () { goHeroSlide((slideIdx + 1) % slides.length); }, 4500);
  }

  function switchVTab(key) {
    if (!getSession()) return switchScreen('scr-login');
    document.querySelectorAll('.m-btn').forEach(function (b) { b.classList.remove('active'); });
    document.querySelectorAll('#vtabDotsRow .dot-ind').forEach(function (d) { d.classList.remove('active'); });
    document.querySelectorAll('.vt-panel').forEach(function (p) { p.classList.remove('active'); });
    const b = document.getElementById('tab-btn-' + key);
    const d = document.querySelector('#vtabDotsRow .dot-ind[data-vtab="' + key + '"]');
    const p = document.getElementById('vpanel-' + key);
    if (b) b.classList.add('active');
    if (d) d.classList.add('active');
    if (p) p.classList.add('active');
  }
  document.querySelectorAll('[data-vtab]').forEach(function (el) {
    el.addEventListener('click', function () { switchVTab(el.getAttribute('data-vtab')); });
  });

  let directoryData = [];
  let activeLvl = 'Semua';
  function escHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  async function loadMembersFromMySQL() {
    const box = document.getElementById('dirContainer');
    if (box) box.innerHTML = '<div style="text-align:center;padding:24px;color:#64748b;font-size:13px;">Memuat data anggota dari MySQL...</div>';
    try {
      const res = await fetch('/api/portal/members');
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.members)) {
        directoryData = data.members.map(function (m) {
          const parts = (m.nama_lengkap || 'AG').toUpperCase().split(' ').filter(Boolean);
          const ini = parts.length > 1 ? (parts[0][0] + parts[1][0]) : (m.nama_lengkap || 'AG').slice(0, 2).toUpperCase();
          return {
            name: (m.nama_lengkap || '-').toUpperCase(),
            region: 'Wilayah ' + (m.alamat || 'Lampung Timur').toUpperCase(),
            lvl: m.tingkat || 'Daerah',
            gender: m.jenis_kelamin || 'Laki-laki',
            kta: m.nomor_kta || '-',
            jabatan: m.jabatan || 'Anggota',
            status: m.status || 'active',
            ini: ini
          };
        });
      }
    } catch (_) {}
    renderDir();
  }
  function renderDir() {
    const inp = document.getElementById('inpSearchDir');
    const q = (inp ? inp.value : '').toLowerCase();
    const box = document.getElementById('dirContainer');
    if (!box) return;
    const list = directoryData.filter(function (d) {
      const okLvl = activeLvl === 'Semua' || d.lvl === activeLvl;
      const okQ = d.name.toLowerCase().includes(q) || d.region.toLowerCase().includes(q) || d.kta.toLowerCase().includes(q);
      return okLvl && okQ;
    });
    if (list.length === 0) {
      box.innerHTML = '<div style="text-align:center;padding:24px;color:#64748b;font-size:13px;">Belum ada data anggota yang sesuai pencarian.</div>';
      return;
    }
    box.innerHTML = list.map(function (d) {
      return '<div class="member-box"><div class="member-top"><div class="member-ava">' + escHtml(d.ini) + '</div><div style="flex:1;min-width:0;"><div style="font-size:14.5px;font-weight:800;">' + escHtml(d.name) + '</div><div style="font-size:11px;font-weight:700;color:#64748b;margin-top:2px;">' + escHtml(d.kta) + ' &bull; ' + escHtml(d.jabatan) + '</div><span class="member-badge">' + escHtml(d.region) + '</span></div></div><div class="member-foot">Jenis Kelamin: ' + escHtml(d.gender) + ' &bull; Status: ' + escHtml(d.status.toUpperCase()) + '</div></div>';
    }).join('');
  }
  
  const pBox = document.getElementById('pengurusContainer');
  if (pBox) {
    const pengurusList = directoryData.filter(d => /pengurus|ketua|sekretaris|bendahara|pusat|admin/i.test(d.jabatan));
    const showList = pengurusList.length > 0 ? pengurusList : directoryData;
    if (showList.length === 0) {
      pBox.innerHTML = '<div class="card-white" style="margin:0;text-align:center;color:#64748b;font-size:13px;">Data struktur pengurus sedang disinkronkan dari database MySQL.</div>';
    } else {
      pBox.innerHTML = showList.map(function (d) {
        return '<div class="member-box"><div class="member-top"><div class="member-ava">' + escHtml(d.ini) + '</div><div style="flex:1;min-width:0;"><div style="font-size:14.5px;font-weight:800;">' + escHtml(d.name) + '</div><div style="font-size:11.5px;font-weight:700;color:#9b1c1f;margin-top:2px;">' + escHtml(d.jabatan) + '</div><span class="member-badge">' + escHtml(d.region) + '</span></div></div><div class="member-foot">No. KTA: ' + escHtml(d.kta) + ' &bull; Status: ' + escHtml(d.status.toUpperCase()) + '</div></div>';
      }).join('');
    }
  }

  document.querySelectorAll('.f-tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      activeLvl = tab.getAttribute('data-lvl') || 'Semua';
      document.querySelectorAll('.f-tab').forEach(function (t) { t.classList.remove('active'); });
      tab.classList.add('active');
      renderDir();
    });
  });
  const searchInp = document.getElementById('inpSearchDir');
  if (searchInp) searchInp.addEventListener('input', renderDir);
  loadMembersFromMySQL();

  document.querySelectorAll('[data-side]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const isFront = btn.getAttribute('data-side') === 'front';
      const bf = document.getElementById('btnFront');
      const bb = document.getElementById('btnBack');
      if (bf) bf.classList.toggle('active', isFront);
      if (bb) bb.classList.toggle('active', !isFront);
      const frontEl = document.getElementById('ktaSideFront');
      const backEl = document.getElementById('ktaSideBack');
      if (frontEl) frontEl.style.display = isFront ? 'block' : 'none';
      if (backEl) backEl.style.display = isFront ? 'none' : 'block';
    });
  });
  const printBtn = document.getElementById('btnPrintKta');
  if (printBtn) printBtn.addEventListener('click', function () { window.print(); });

  function fileToBase64(inp) {
    return new Promise(function (resolve) {
      const f = inp && inp.files && inp.files[0];
      if (!f) return resolve('');
      const r = new FileReader();
      r.onload = function () { resolve(r.result || ''); };
      r.onerror = function () { resolve(''); };
      r.readAsDataURL(f);
    });
  }

  const regForm = document.getElementById('portalAppRegForm');
  if (regForm) {
    regForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      const btn = document.getElementById('btnAppRegSubmit');
      const msg = document.getElementById('appRegMsg');
      btn.disabled = true;
      btn.textContent = 'Menyimpan ke Database MySQL...';
      msg.className = 'msg-box';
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
          const memberSession = data.member || {
            nomor_kta: data.nomor_kta,
            nama_lengkap: payload.nama_lengkap,
            nik: payload.nik,
            no_hp: payload.no_hp
          };
          sessionStorage.setItem(SESSION_KEY, JSON.stringify(memberSession));
          applyMemberProfileToUI(memberSession);
          msg.className = 'msg-box ok';
          msg.textContent = 'Pendaftaran berhasil! No. KTA: ' + data.nomor_kta + '. Mengalihkan ke Beranda...';
          regForm.reset();
          setTimeout(function () { switchScreen('scr-home', 'bn-home'); }, 1200);
        } else {
          throw new Error(data.message || 'Gagal mendaftar.');
        }
      } catch (err) {
        msg.className = 'msg-box err';
        msg.textContent = 'Error: ' + err.message;
      } finally {
        btn.disabled = false;
        btn.textContent = 'Daftar & Masuk ke Portal Anggota';
      }
    });
  }

  const activeUser = getSession();
  if (activeUser) {
    applyMemberProfileToUI(activeUser);
    switchScreen('scr-home', 'bn-home');
  } else {
    switchScreen('scr-login');
  }
});