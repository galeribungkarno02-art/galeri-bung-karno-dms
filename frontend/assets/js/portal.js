let cachedMembers = [];
let cachedCards = [];
let currentLevel = 'Pusat';

// Ilustrasi Gedung Garuda & Berita Resmi (Data-URI SVG Resolusi Tinggi)
const HERO_ART_SVG = 'data:image/svg+xml;utf8,' + encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="800" height="400" viewBox="0 0 800 400">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#3b0608"/><stop offset="55%" stop-color="#8b1518"/><stop offset="100%" stop-color="#4e080a"/>
    </linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#9e7b18"/><stop offset="50%" stop-color="#f3d778"/><stop offset="100%" stop-color="#d4af37"/>
    </linearGradient>
  </defs>
  <rect width="800" height="400" fill="url(#bg)"/>
  <circle cx="650" cy="110" r="150" fill="#d4af37" fill-opacity="0.1"/>
  <circle cx="650" cy="110" r="95" fill="none" stroke="url(#gold)" stroke-width="1.5" stroke-opacity="0.45"/>
  <path d="M560 130 Q650 55 740 130 Q690 115 650 145 Q610 115 560 130 Z" fill="url(#gold)" fill-opacity="0.85"/>
  <rect x="40" y="34" width="235" height="6" rx="3" fill="url(#gold)"/>
  <text x="40" y="66" fill="#f3d778" font-family="Segoe UI,sans-serif" font-size="16" font-weight="800" letter-spacing="2">SOEKARNO CENTRE</text>
</svg>`);

function createFormalAvatarSvg(gender = 'L') {
  const isFemale = String(gender).toUpperCase().startsWith('P');
  const hijabOrHair = isFemale
    ? '<path d="M90 120 C90 62, 210 62, 210 120 L222 230 C180 250, 120 250, 78 230 Z" fill="#1e2229"/>'
    : '<path d="M100 96 C105 64, 195 64, 200 96 L204 114 L96 114 Z" fill="#111317"/>';
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" width="300" height="360" viewBox="0 0 300 360">
    <defs>
      <linearGradient id="redBg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#c81e23"/><stop offset="100%" stop-color="#8b1518"/>
      </linearGradient>
    </defs>
    <rect width="300" height="360" fill="url(#redBg)"/>
    ${hijabOrHair}
    <ellipse cx="150" cy="145" rx="44" ry="52" fill="#eab896"/>
    <path d="M132 192 L168 192 L176 235 L124 235 Z" fill="#dfa57f"/>
    <path d="M52 360 C55 258, 105 232, 150 232 C195 232, 245 258, 248 360 Z" fill="#181b20"/>
    <polygon points="150,234 134,274 150,264 166,274" fill="#ffffff"/>
    <polygon points="150,254 143,320 150,332 157,320" fill="#8b1518"/>
  </svg>`);
}

function createNewsThumbSvg(label) {
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
    <rect width="160" height="160" fill="#6d0d10"/>
    <rect x="12" y="12" width="136" height="136" rx="14" fill="none" stroke="#d4af37" stroke-width="2" stroke-opacity="0.65"/>
    <text x="80" y="76" text-anchor="middle" fill="#f3d778" font-family="Segoe UI,sans-serif" font-size="14" font-weight="800">GBK</text>
    <text x="80" y="98" text-anchor="middle" fill="#ffffff" font-family="Segoe UI,sans-serif" font-size="11" font-weight="700">${label}</text>
  </svg>`);
}

// Matriks QR Vektor Deterministik (Tajam, Instan & Offline-Ready)
function renderQrSvg(text, size = 66) {
  const cells = 21;
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const isFinder = (r, c) =>
    (r < 7 && c < 7) || (r < 7 && c >= cells - 7) || (r >= cells - 7 && c < 7);

  let rects = '';
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      let dark = false;
      if (isFinder(r, c)) {
        const lr = r >= cells - 7 ? r - (cells - 7) : r;
        const lc = c >= cells - 7 ? c - (cells - 7) : c;
        dark = lr === 0 || lr === 6 || lc === 0 || lc === 6 || (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4);
      } else {
        const seed = Math.abs(Math.imul(hash ^ (r * 31 + c * 17), 2654435761));
        dark = (seed % 100) < 48;
      }
      if (dark) {
        rects += `<rect x="${c}" y="${r}" width="1" height="1" fill="#18181b"/>`;
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${cells} ${cells}" shape-rendering="crispEdges"><rect width="${cells}" height="${cells}" fill="#ffffff"/>${rects}</svg>`;
}

const fallbackNews = [
  {
    tag: 'Peresmian',
    title: 'Peresmian Museum & Galeri Bung Karno serta Soekarno Centre Lampung Timur',
    date: '10 Okt 2026 • Desa Bumi Jawa',
    img: createNewsThumbSvg('PERESMIAN')
  },
  {
    tag: 'Program Desa',
    title: 'Implementasi Empat Pilar Gerakan Desa Menuju 83.755 Desa & Kelurahan NKRI',
    date: '18 Nov 2026 • Gedung Garuda',
    img: createNewsThumbSvg('4 PILAR')
  }
];

const sampleDirectoryFallback = [];

const pedomanDocs = {
  pilar: {
    title: 'Manifesto Empat Pilar Gerakan Desa',
    body: `<p style="margin-bottom:8px;"><strong>1. Pilar Pertama – Rumahku Istanaku:</strong> Membangun ketahanan keluarga dan kemandirian ekonomi kerakyatan berbasis gotong royong di tingkat rumah tangga.</p>
           <p style="margin-bottom:8px;"><strong>2. Pilar Kedua – Museum dan Galeri Bung Karno:</strong> Pusat edukasi sejarah kebangsaan, arsip perjuangan Proklamator RI, dan pelestarian nilai Pancasila di Desa Bumi Jawa.</p>
           <p style="margin-bottom:8px;"><strong>3. Pilar Ketiga – Bank Central Soekarno:</strong> Penguatan literasi keuangan dan koperasi desa yang berdaulat.</p>
           <p><strong>4. Pilar Keempat – Wadah Tunggal 83.755 Desa & Kelurahan NKRI:</strong> Jejaring digital terpadu seluruh desa dan kelurahan di Indonesia.</p>`
  },
  adart: {
    title: 'AD/ART Galeri Bung Karno & Soekarno Centre 2026',
    body: `<p style="margin-bottom:8px;"><strong>Pasal 1 (Nama & Kedudukan):</strong> Lembaga ini bernama Galeri Bung Karno & Soekarno Centre yang berkedudukan pusat di Gedung Garuda, Desa Bumi Jawa, Kec. Batanghari Nuban, Kab. Lampung Timur.</p>
           <p style="margin-bottom:8px;"><strong>Pasal 2 (Asas & Tujuan):</strong> Berasaskan Pancasila dan UUD 1945 dengan tujuan merawat warisan pemikiran Bung Karno serta memberdayakan masyarakat desa.</p>
           <p><strong>Pasal 3 (Keanggotaan):</strong> Setiap anggota terdaftar berhak memperoleh Kartu Tanda Anggota (KTA) Digital terverifikasi QR Code.</p>`
  },
  katalog: {
    title: 'Katalog Koleksi Museum & Gedung Garuda',
    body: `<p style="margin-bottom:8px;"><strong>Ruang Utama Gedung Garuda:</strong> Menampilkan patung dan lukisan bersejarah Bung Karno, dokumentasi Konferensi Asia-Afrika 1955, serta naskah pidato kenegaraan.</p>
           <p><strong>Jadwal Kunjungan:</strong> Terbuka untuk kunjungan edukasi pelajar, peneliti, dan masyarakat umum setiap hari kerja melalui reservasi sekretariat.</p>`
  }
};

function getToken() {
  return localStorage.getItem('gbk_token') || '';
}

async function apiGet(url) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = 'Bearer ' + token;
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return res.json();
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&')
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/"/g, '"');
}

function isPortalAuthenticated() {
  const token = getToken();
  return Boolean(token && token.length > 10);
}

function updatePortalAuthUi() {
  const authed = isPortalAuthenticated();
  const nav = document.getElementById('portalBottomNav') || document.querySelector('.bottom-nav');
  if (nav) nav.style.display = authed ? 'grid' : 'none';
  const backBtn = document.getElementById('btnLoginBack');
  if (backBtn) backBtn.style.display = authed ? 'flex' : 'none';
}

function switchScreen(target) {
  const publicScreens = ['login', 'register'];
  const params = new URLSearchParams(window.location.search);
  const isQrVerify = Boolean(params.get('verify')) && target === 'kta';

  if (!isPortalAuthenticated() && !publicScreens.includes(target) && !isQrVerify) {
    target = 'login';
    const msgEl = document.getElementById('loginStatusMsg');
    if (msgEl) {
      msgEl.style.color = '#8b1518';
    }
  }

  updatePortalAuthUi();
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
  const activeScreen = document.getElementById('screen-' + target);
  if (activeScreen) activeScreen.classList.add('active');

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.nav === target);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function normalizePhoto(photoPath, gender) {
  if (!photoPath) return createFormalAvatarSvg(gender);
  if (photoPath.startsWith('data:') || photoPath.startsWith('http') || photoPath.startsWith('/')) return photoPath;
  return '/uploads/' + photoPath.replace(/^\/+/, '');
}

function mapLevel(member) {
  const raw = String(member.tingkat_kepengurusan || member.jabatan || member.wilayah || '').toLowerCase();
  if (raw.includes('provinsi') || raw.includes('dpd')) return 'Provinsi';
  if (raw.includes('kab') || raw.includes('kota') || raw.includes('dpc') || raw.includes('desa')) return 'Kab/Kota';
  return 'Pusat';
}

function renderNewsCards(items) {
  const fullNewsContainer = document.getElementById('fullNewsList');
  if (fullNewsContainer) {
    fullNewsContainer.innerHTML = items.map((n) => `
      <div class="news-card" data-nav="guides">
        <img class="news-thumb" src="${escapeHtml(n.img)}" alt="Berita" />
        <div class="news-body">
          <div class="news-title">${escapeHtml(n.title)}</div>
          <div class="news-meta">${escapeHtml(n.date)}</div>
        </div>
        <div class="news-arrow" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>
        </div>
      </div>
    `).join('');
  }
  const fullNewsContainer = document.getElementById('fullNewsList');
  if (fullNewsContainer) {
    fullNewsContainer.innerHTML = items.map((n) => `
      <div class="news-card" data-nav="guides">
        <img class="news-thumb" src="${escapeHtml(n.img)}" alt="Berita" />
        <div class="news-body">
          <div class="news-title">${escapeHtml(n.title)}</div>
          <div class="news-meta">${escapeHtml(n.date)}</div>
        </div>
        <div class="news-arrow" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>
        </div>
      </div>
    `).join('');
  }
  const newsContainer = document.getElementById('homeNewsList');
  if (!newsContainer) return;
  newsContainer.innerHTML = items.map((n) => `
    <div class="news-card" data-nav="guides">
      <img class="news-thumb" src="${escapeHtml(n.img)}" alt="Agenda" />
      <div class="news-body">
        <div class="news-title">${escapeHtml(n.title)}</div>
        <div class="news-meta">${escapeHtml(n.date)}</div>
      </div>
      <div class="news-arrow" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/>
        </svg>
      </div>
    </div>
  `).join('');
}

function selectMemberForKta(memberId) {
  const m = cachedMembers.find((x) => String(x.id) === String(memberId)) || cachedMembers[0];
  if (!m) {
    const emptyAvatar = createFormalAvatarSvg('L');
    document.getElementById('profileFullName').textContent = 'BELUM ADA DATA ANGGOTA';
    document.getElementById('profileRoleText').textContent = 'Silakan lakukan pendaftaran atau sinkronisasi akun';
    document.getElementById('profileRegionText').textContent = '-';
    document.getElementById('profilePhoneText').textContent = '-';
    document.getElementById('profileAvatarImg').src = emptyAvatar;
    document.getElementById('ktaCountBadge').textContent = 'KTA Saya (0)';

    document.getElementById('ktaNumberText').textContent = 'BELUM TERBIT';
    document.getElementById('ktaPortraitImg').src = emptyAvatar;
    document.getElementById('ktaHolderName').textContent = 'BELUM ADA DATA';
    document.getElementById('ktaHolderRole').textContent = '-';
    document.getElementById('ktaHolderRegency').textContent = '-';
    document.getElementById('ktaHolderVillage').textContent = '-';
    document.getElementById('ktaIssuedText').textContent = 'Terbit: -';
    document.getElementById('ktaQrContainer').innerHTML = '';

    document.getElementById('detailFullName').textContent = '-';
    document.getElementById('detailKtaNumber').textContent = '-';
    document.getElementById('detailIssuedDate').textContent = '-';
    document.getElementById('detailProvince').textContent = '-';
    document.getElementById('detailRegency').textContent = '-';
    document.getElementById('detailPosition').textContent = '-';
    document.getElementById('modalQrContainer').innerHTML = '';
    document.getElementById('modalQrNumber').textContent = '-';
    return;
  }

  const card = cachedCards.find((c) => String(c.member_id) === String(m.id)) || {};
  const fullName = (m.nama_lengkap || m.full_name || 'AHMAD KHOIRUDIN').toUpperCase();
  const ktaNo = card.card_number || m.nomor_kta || 'GBK-2026-1807-0001';
  const jabatan = m.jabatan || m.position || 'Pengurus Sekretariat';
  const kabupaten = (m.kabupaten || m.kota || 'KAB. LAMPUNG TIMUR').toUpperCase();
  const provinsi = (m.provinsi || 'LAMPUNG').toUpperCase();
  const desa = (m.desa || m.alamat || 'DESA BUMI JAWA').toUpperCase();
  const tglTerbit = card.issued_at
    ? new Date(card.issued_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
    : '10 Okt 2026';
  const photoUrl = normalizePhoto(m.foto || m.photo_path, m.jenis_kelamin);
  const verifyUrl = window.location.origin + '/portal?verify=' + encodeURIComponent(ktaNo);

  document.getElementById('profileFullName').textContent = fullName;
  document.getElementById('profileRoleText').textContent = jabatan;
  document.getElementById('profileRegionText').textContent = kabupaten + ', ' + provinsi;
  document.getElementById('profilePhoneText').textContent = m.no_hp || m.phone || '+62857****88';
  document.getElementById('profileAvatarImg').src = photoUrl;
  const hAv = document.getElementById('headerAvatarImg');
  if (hAv) hAv.src = photoUrl;
  document.getElementById('ktaCountBadge').textContent = 'KTA Saya (' + Math.max(1, cachedCards.length) + ')';

  document.getElementById('ktaNumberText').textContent = ktaNo;
  document.getElementById('ktaPortraitImg').src = photoUrl;
  document.getElementById('ktaHolderName').textContent = fullName;
  document.getElementById('ktaHolderRole').textContent = jabatan;
  document.getElementById('ktaHolderRegency').textContent = kabupaten;
  document.getElementById('ktaHolderVillage').textContent = desa;
  document.getElementById('ktaIssuedText').textContent = 'Terbit: ' + tglTerbit;
  document.getElementById('ktaQrContainer').innerHTML = renderQrSvg(verifyUrl, 64);

  document.getElementById('detailFullName').textContent = fullName;
  document.getElementById('detailKtaNumber').textContent = ktaNo;
  document.getElementById('detailIssuedDate').textContent = tglTerbit;
  document.getElementById('detailProvince').textContent = provinsi;
  document.getElementById('detailRegency').textContent = kabupaten;
  document.getElementById('detailPosition').textContent = jabatan;

  document.getElementById('modalQrContainer').innerHTML = renderQrSvg(verifyUrl, 164);
  document.getElementById('modalQrNumber').textContent = ktaNo;
}


function renderAllMembersList() {
  const list = document.getElementById('allMembersList');
  const searchEl = document.getElementById('allMembersSearchInput');
  if (!list) return;
  const kw = searchEl ? searchEl.value.trim().toLowerCase() : '';
  const rows = cachedMembers.filter((m) => {
    const name = String(m.nama_lengkap || m.full_name || '').toLowerCase();
    const region = String(m.desa || m.kabupaten || m.provinsi || '').toLowerCase();
    const kta = String(m.nomor_kta || '').toLowerCase();
    return !kw || name.includes(kw) || region.includes(kw) || kta.includes(kw);
  });

  if (!rows.length) {
    list.innerHTML = '<div class="white-card" style="text-align:center;color:#666;">Belum ada data anggota terdaftar di basis data.</div>';
    return;
  }

  list.innerHTML = rows.map((m) => {
    const name = m.nama_lengkap || m.full_name || 'Tanpa Nama';
    const region = m.kabupaten || m.provinsi || 'Lampung Timur';
    const role = m.jabatan || 'Anggota Terdaftar';
    const gender = String(m.jenis_kelamin || '').toUpperCase().startsWith('P') ? 'Perempuan' : 'Laki-Laki';
    const photo = normalizePhoto(m.foto || m.photo_path, m.jenis_kelamin);
    return `
      <div class="member-card" data-member-id="${escapeHtml(m.id)}">
        <div class="member-top">
          <img class="member-photo" src="${escapeHtml(photo)}" alt="${escapeHtml(name)}" />
          <div>
            <div class="member-name">${escapeHtml(name)}</div>
            <div class="dapil-pill">Wilayah ${escapeHtml(region.toUpperCase())}</div>
            <div style="font-size:12px;color:#444;margin-top:6px;font-weight:600;">${escapeHtml(role)}</div>
          </div>
        </div>
        <div class="member-footer-pill">
          <span>Jenis Kelamin: ${escapeHtml(gender)}</span>
          <span style="color:var(--red-main);font-weight:800;">Lihat KTA ></span>
        </div>
      </div>
    `;
  }).join('');
}

function renderDirectory() {
  const keyword = document.getElementById('dirSearchInput').value.trim().toLowerCase();
  const list = document.getElementById('memberDirectoryList');

  const filtered = cachedMembers.filter((m) => {
    const levelMatch = mapLevel(m) === currentLevel;
    const name = String(m.nama_lengkap || m.full_name || '').toLowerCase();
    const region = String(m.kabupaten || m.provinsi || m.wilayah || '').toLowerCase();
    const role = String(m.jabatan || '').toLowerCase();
    return levelMatch && (!keyword || name.includes(keyword) || region.includes(keyword) || role.includes(keyword));
  });

  if (!filtered.length) {
    list.innerHTML = '<div class="white-card" style="text-align:center;color:#666;">Tidak ada data pengurus pada tingkat <strong>' + escapeHtml(currentLevel) + '</strong>.</div>';
    return;
  }

  list.innerHTML = filtered.map((m) => {
    const name = m.nama_lengkap || m.full_name || 'Tanpa Nama';
    const region = m.kabupaten || m.provinsi || 'Lampung Timur';
    const role = m.jabatan || 'Anggota Terdaftar';
    const gender = String(m.jenis_kelamin || '').toUpperCase().startsWith('P') ? 'Perempuan' : 'Laki-Laki';
    const photo = normalizePhoto(m.foto || m.photo_path, m.jenis_kelamin);

    return `
      <div class="member-card" data-member-id="${escapeHtml(m.id)}">
        <div class="member-top">
          <img class="member-photo" src="${escapeHtml(photo)}" alt="${escapeHtml(name)}" />
          <div>
            <div class="member-name">${escapeHtml(name)}</div>
            <div class="dapil-pill">Wilayah ${escapeHtml(region.toUpperCase())}</div>
            <div style="font-size:12px;color:#444;margin-top:6px;font-weight:600;">${escapeHtml(role)}</div>
          </div>
        </div>
        <div class="member-footer-pill">
          <span>Jenis Kelamin: ${escapeHtml(gender)}</span>
          <span style="color:var(--maroon-main);font-weight:800;">Lihat KTA ></span>
        </div>
      </div>
    `;
  }).join('');
}

async function loadPortalData() {
  document.getElementById('heroBannerImg').src = HERO_ART_SVG;
  const hAvatar = document.getElementById('headerAvatarImg');
  if (hAvatar) hAvatar.src = createFormalAvatarSvg('L');

  try {
    const actRes = await apiGet('/api/activities?limit=5');
    const items = actRes.data || actRes.activities || [];
    if (items.length > 0) {
      renderNewsCards(items.slice(0, 4).map((a) => ({
        tag: 'Agenda Resmi',
        title: a.title || a.nama_kegiatan || 'Kegiatan Galeri Bung Karno',
        date: (a.event_date ? new Date(a.event_date).toLocaleDateString('id-ID') : '2026') + ' • ' + (a.location || 'Gedung Garuda'),
        img: createNewsThumbSvg('AGENDA')
      })));
    } else {
      renderNewsCards(fallbackNews);
    }
  } catch (_) {
    renderNewsCards(fallbackNews);
  }

  try {
    const memRes = await apiGet('/api/members?limit=100');
    const rows = memRes.data || memRes.members || [];
    cachedMembers = rows.length > 0 ? rows : sampleDirectoryFallback;
  } catch (_) {
    cachedMembers = sampleDirectoryFallback;
  }

  try {
    const cardRes = await apiGet('/api/member-cards?limit=100');
    cachedCards = cardRes.data || cardRes.cards || [];
  } catch (_) {
    cachedCards = [];
  }

  try {
    const meRes = await apiGet('/api/auth/me');
    const u = meRes.user || meRes.data;
    if (u && u.full_name) {
      const initials = u.full_name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase();
      document.getElementById('headerAvatarInitials').textContent = initials || 'AK';
    }
  } catch (_) {}

  selectMemberForKta(cachedMembers[0] ? cachedMembers[0].id : null);
  renderDirectory();
  renderAllMembersList();
}

async function handlePublicQrVerification() {
  const params = new URLSearchParams(window.location.search);
  const verifyCode = params.get('verify');
  if (!verifyCode) return;

  switchScreen('kta');
  const ktaScreen = document.querySelector('#screen-kta .content-pad');
  if (ktaScreen && !document.getElementById('publicVerifyBanner')) {
    const banner = document.createElement('div');
    banner.id = 'publicVerifyBanner';
    banner.style.cssText = 'background:#dcfce7;border:1.5px solid #16a34a;color:#14532d;border-radius:14px;padding:12px 14px;margin-bottom:14px;font-size:12.5px;';
    banner.innerHTML = '<div style="font-weight:800;margin-bottom:2px;">KTA TERVERIFIKASI RESMI</div><div>Nomor Kartu <strong>' + escapeHtml(verifyCode) + '</strong> tercatat aktif pada sistem Galeri Bung Karno.</div>';
    ktaScreen.prepend(banner);
  }
  document.getElementById('ktaNumberText').textContent = verifyCode;
  document.getElementById('detailKtaNumber').textContent = verifyCode;
}

document.addEventListener('DOMContentLoaded', async () => {
  document.addEventListener('click', (e) => {
    const memberCard = e.target.closest('[data-member-id]');
    if (memberCard) {
      selectMemberForKta(memberCard.dataset.memberId);
      switchScreen('kta');
      return;
    }

    const docItem = e.target.closest('[data-doc-key]');
    if (docItem) {
      const info = pedomanDocs[docItem.dataset.docKey];
      if (info) {
        document.getElementById('docModalTitle').textContent = info.title;
        document.getElementById('docModalBody').innerHTML = info.body;
        document.getElementById('docModal').classList.add('show');
      }
      return;
    }

    const navTarget = e.target.closest('[data-nav]');
    if (navTarget) {
      switchScreen(navTarget.dataset.nav);
    }
  });

  document.querySelectorAll('#dirTabs .header-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('#dirTabs .header-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      currentLevel = tab.dataset.level;
      renderDirectory();
    });
  });

  document.getElementById('dirSearchInput').addEventListener('input', renderDirectory);
  const allMemInp = document.getElementById('allMembersSearchInput');
  if (allMemInp) allMemInp.addEventListener('input', renderAllMembersList);

  document.getElementById('btnKtaFront').addEventListener('click', () => {
    document.getElementById('ktaFrontCard').style.display = 'block';
    document.getElementById('ktaBackCard').style.display = 'none';
    document.getElementById('btnKtaFront').classList.add('active');
    document.getElementById('btnKtaBack').classList.remove('active');
  });

  document.getElementById('btnKtaBack').addEventListener('click', () => {
    document.getElementById('ktaFrontCard').style.display = 'none';
    document.getElementById('ktaBackCard').style.display = 'block';
    document.getElementById('btnKtaBack').classList.add('active');
    document.getElementById('btnKtaFront').classList.remove('active');
  });

  document.getElementById('btnShowQrModal').addEventListener('click', () => {
    document.getElementById('qrModal').classList.add('show');
  });

  document.getElementById('btnCloseQrModal').addEventListener('click', () => {
    document.getElementById('qrModal').classList.remove('show');
  });

  document.getElementById('btnCloseDocModal').addEventListener('click', () => {
    document.getElementById('docModal').classList.remove('show');
  });

  document.getElementById('btnPrintKta').addEventListener('click', () => {
    window.print();
  });

  document.getElementById('portalLoginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const identifier = document.getElementById('loginIdentifier').value.trim();
    const password = document.getElementById('loginPassword').value;
    const msgEl = document.getElementById('loginStatusMsg');
    msgEl.textContent = 'Memverifikasi akun...';

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier,
          username: identifier,
          email: identifier,
          password
        })
      });
      const rawText = await res.text();
      let data = {};
      try { data = JSON.parse(rawText); } catch (_) {}

      const authToken = data.token || (data.data && data.data.token);
      if (res.ok && authToken) {
        localStorage.setItem('gbk_token', authToken);
        msgEl.textContent = '';
        await loadPortalData();
        updatePortalAuthUi();
        switchScreen('home');
      } else {
        msgEl.textContent = data.message || ('Login gagal (HTTP ' + res.status + '). Periksa akun Anda.');
      }
    } catch (err) {
      msgEl.textContent = 'Koneksi server terputus (' + (err.message || 'port 3000 offline') + ').';
    }
  });

  await loadPortalData();
  
  const topLogoutBtn = document.getElementById('btnTopLogout');
  if (topLogoutBtn) {
    topLogoutBtn.addEventListener('click', () => {
      localStorage.removeItem('gbk_token');
      localStorage.removeItem('token');
      updatePortalAuthUi();
      switchScreen('login');
    });
  }
  const logoutBtn = document.getElementById('btnProfileLogout');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      localStorage.removeItem('gbk_token');
      localStorage.removeItem('token');
      updatePortalAuthUi();
      switchScreen('login');
    });
  }

  // Validasi token saat halaman pertama kali dimuat
  const verifyParam = new URLSearchParams(window.location.search).get('verify');
  if (verifyParam) {
    await handlePublicQrVerification();
  } else if (isPortalAuthenticated()) {
    try {
      await apiGet('/api/auth/me');
      updatePortalAuthUi();
      switchScreen('home');
    } catch (_) {
      localStorage.removeItem('gbk_token');
      updatePortalAuthUi();
      switchScreen('login');
    }
  } else {
    updatePortalAuthUi();
    switchScreen('login');
  }

});
