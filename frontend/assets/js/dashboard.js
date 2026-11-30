/* GBK_SAFE_PROXY_START */
(function () {
  function makeZeroSafeProxy(obj) {
    if (!obj || typeof obj !== 'object') return obj;
    return new Proxy(obj, {
      get(target, prop, receiver) {
        if (prop === Symbol.toPrimitive) return () => 0;
        if (prop === 'valueOf') return () => 0;
        if (prop === 'toString') return () => '0';
        if (prop === 'length') return Array.isArray(target) ? target.length : 0;
        if (prop === 'map' && !Array.isArray(target)) return () => [];
        if (prop === 'forEach' && !Array.isArray(target)) return () => {};
        if (prop === 'filter' && !Array.isArray(target)) return () => [];
        if (prop === 'slice' && !Array.isArray(target)) return () => [];
        if (prop === 'reduce' && !Array.isArray(target)) return (_, init) => init;

        const val = Reflect.get(target, prop, receiver);
        if (val === undefined || val === null) {
          if (typeof prop === 'string') {
            // Jika properti berakhiran huruf s / List / Distribution / Logs / Activities, kembalikan array kosong aman
            if (/(List|Distribution|Logs|Activities|Members|Letters|Items|Series|Labels|Datasets)$/i.test(prop)) {
              return [];
            }
            // Jika properti berupa nilai angka/uang/jumlah, kembalikan 0
            if (/^(income|expense|pendapatan|pemasukan|pengeluaran|balance|saldo|total|count|jumlah|active|inactive|today|in|out|incoming|outgoing|dispositions)/i.test(prop)) {
              return 0;
            }
          }
          // Untuk sub-objek bersarang yang tidak terdefinisi, kembalikan Proxy kosong agar akses .income / .total berikutnya tetap aman
          return makeZeroSafeProxy({});
        }
        if (typeof val === 'object' && !Array.isArray(val)) {
          return makeZeroSafeProxy(val);
        }
        return val;
      }
    });
  }

  const origFetch = window.fetch.bind(window);
  window.fetch = async function (input, init) {
    const res = await origFetch(input, init);
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    if (url.includes('/api/dashboard')) {
      const origJson = res.json.bind(res);
      res.json = async function () {
        const raw = await origJson();
        return makeZeroSafeProxy(raw);
      };
    }
    return res;
  };
})();
/* GBK_SAFE_PROXY_END */

let roleChartInstance = null;
let financeChartInstance = null;

function formatRupiah(amount) {
  return new Intl.new new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(amount || 0);
}

document.addEventListener('DOMContentLoaded', async () => {
  const user = await initGbkLayout('dashboard', 'Dashboard Utama', ['Dashboard Utama']);
  if (!user) return;

  const btnRefresh = document.getElementById('btnRefreshDashboard');
  if (btnRefresh) {
    btnRefresh.addEventListener('click', loadDashboardData);
  }

  await loadDashboardData();
});

async function loadDashboardData() {
  try {
    const res = await GbkApi.request('/api/dashboard/summary');
    const s = res.stats;

    // Isi Kartu Statistik Aktual dari Database MySQL
    document.getElementById('statTotalMembers').textContent = s.totalMembers;
    document.getElementById('statActiveMembers').textContent = s.activeMembers;
    document.getElementById('statInactiveMembers').textContent = s.inactiveMembers;
    document.getElementById('statNewMembers').textContent = s.newMembersThisMonth;
    document.getElementById('statTotalManagement').textContent = s.totalManagement;
    document.getElementById('statTotalActivities').textContent = s.totalActivities;
    document.getElementById('statLettersIn').textContent = s.totalLettersIn;
    document.getElementById('statLettersOut').textContent = s.totalLettersOut;
    document.getElementById('statTotalDocuments').textContent = s.totalDocuments;
    document.getElementById('statTotalUsers').textContent = s.totalUsers;
    document.getElementById('statTotalIncome').textContent = formatRupiah(s.totalIncome);
    document.getElementById('statTotalExpense').textContent = formatRupiah(s.totalExpense);

    renderCharts(res.charts);
    renderAuditTable(res.recentActivities);
  } catch (err) {
    Swal.fire({
      icon: 'error',
      title: 'Gagal Memuat Statistik',
      text: err.message,
      confirmButtonColor: '#7b1113',
    });
  }
}

function renderCharts(charts) {
  const ctxRole = document.getElementById('chartUserRoles');
  if (ctxRole) {
    if (roleChartInstance) roleChartInstance.destroy();
    const labels = charts.roleDistribution.map((r) => r.role);
    const values = charts.roleDistribution.map((r) => r.count);

    roleChartInstance = new Chart(ctxRole, {
      type: 'doughnut',
      data: {
        labels: labels.length ? labels : ['Belum Ada Data'],
        datasets: [{
          data: values.length ? values : [0],
          backgroundColor: ['#7b1113', '#d4af37', '#0f2537', '#2563eb', '#64748b'],
          borderWidth: 2,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' },
        },
      },
    });
  }

  const ctxFin = document.getElementById('chartFinanceSummary');
  if (ctxFin) {
    if (financeChartInstance) financeChartInstance.destroy();
    financeChartInstance = new Chart(ctxFin, {
      type: 'bar',
      data: {
        labels: ['Pemasukan', 'Pengeluaran', 'Surat Masuk', 'Surat Keluar'],
        datasets: [{
          label: 'Data Aktual MySQL',
          data: [
            charts.financeSummary.income,
            charts.financeSummary.expense,
            charts.correspondenceSummary.lettersIn,
            charts.correspondenceSummary.lettersOut,
          ],
          backgroundColor: ['#166534', '#991b1b', '#0f2537', '#d4af37'],
          borderRadius: 6,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true } },
      },
    });
  }
}

function renderAuditTable(activities) {
  const tbody = document.getElementById('tbodyRecentActivities');
  if (!tbody) return;

  if (!activities || activities.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-4">Belum ada catatan aktivitas sistem.</td></tr>';
    return;
  }

  tbody.innerHTML = activities.map((act) => {
    const actor = act.user ? act.user.full_name + ' (@' + act.user.username + ')' : 'Sistem';
    const timeStr = new Date(act.createdAt).toLocaleString('id-ID');
    return '<tr>' +
      '<td><span class="badge" style="background-color:var(--gbk-maroon);">' + act.action + '</span></td>' +
      '<td>' + act.module + '</td>' +
      '<td>' + actor + '</td>' +
      '<td>' + (act.description || '-') + '</td>' +
      '<td class="text-nowrap small text-muted">' + timeStr + '</td>' +
      '</tr>';
  }).join('');
}






;(function hydrateDashboardSafe() {
  function getToken() {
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

  async function safeGetJson(url) {
    try {
      const res = await fetch(url, {
        headers: { 'Authorization': 'Bearer ' + getToken() }
      });
      if (!res.ok) return null;
      return await res.json();
    } catch (e) {
      return null;
    }
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  async function hydrateAllDashboardWidgets() {
    const [dashRes, membersRes, attRes, usersRes] = await Promise.all([
      safeGetJson('/api/dashboard'),
      safeGetJson('/api/members'),
      safeGetJson('/api/attendance'),
      safeGetJson('/api/users')
    ]);

    const dStats = (dashRes && (dashRes.stats || dashRes.data)) || {};
    const memberList = Array.isArray(membersRes)
      ? membersRes
      : (membersRes && (membersRes.data || membersRes.members)) || dStats.recentMembers || [];
    const attToday = (attRes && attRes.stats && attRes.stats.todayCount) ?? dStats.todayAttendance ?? 0;
    const userList = (usersRes && usersRes.data) || [];

    const counts = {
      members: memberList.length || dStats.totalMembers || 0,
      attendance: attToday,
      users: userList.length || dStats.totalUsers || 0,
      letters: dStats.totalLetters || 0,
      activities: dStats.totalActivities || 0,
      documents: dStats.totalDocuments || 0
    };

    // 1. Isi elemen berdasarkan ID umum
    const setIds = (ids, val) => {
      ids.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = String(val);
      });
    };
    setIds(['totalMembers', 'statMembers', 'countMembers', 'memberCount', 'kpiMembers'], counts.members);
    setIds(['todayAttendance', 'statAttendance', 'countAttendance', 'attendanceCount', 'kpiAttendance'], counts.attendance);
    setIds(['totalUsers', 'statUsers', 'countUsers', 'kpiUsers'], counts.users);
    setIds(['totalLetters', 'statLetters', 'countLetters', 'kpiLetters'], counts.letters);
    setIds(['totalActivities', 'statActivities', 'countActivities', 'kpiActivities'], counts.activities);
    setIds(['totalDocuments', 'statDocuments', 'countDocuments', 'kpiDocuments'], counts.documents);

    // 2. Isi kartu statistik yang masih bernilai "Memuat..." atau "-" berdasarkan teks label kartu
    document.querySelectorAll('.card, .stat-card, .kpi-card, [class*="card"]').forEach(card => {
      const txt = (card.textContent || '').toLowerCase();
      const target = Array.from(card.querySelectorAll('h1, h2, h3, h4, .stat-value, .kpi-value, .count, strong, span, div')).find(n =>
        n.children.length === 0 && /^\s*(Memuat\.\.\.|Loading\.\.\.|-|\?)\s*$/i.test(n.textContent || '')
      );
      if (!target) return;

      if (txt.includes('anggota') || txt.includes('member')) target.textContent = String(counts.members);
      else if (txt.includes('absensi') || txt.includes('hadir') || txt.includes('kehadiran')) target.textContent = String(counts.attendance);
      else if (txt.includes('pengguna') || txt.includes('admin') || txt.includes('user')) target.textContent = String(counts.users);
      else if (txt.includes('surat') || txt.includes('letter')) target.textContent = String(counts.letters);
      else if (txt.includes('kegiatan') || txt.includes('agenda')) target.textContent = String(counts.activities);
      else if (txt.includes('arsip') || txt.includes('dokumen')) target.textContent = String(counts.documents);
    });

    // 3. Isi tabel dashboard yang masih stuck pada baris "Memuat..."
    document.querySelectorAll('tbody').forEach(tbody => {
      if (!/Memuat...|Loading.../i.test(tbody.textContent || '')) return;
      const cols = tbody.closest('table')?.querySelectorAll('th').length || 4;
      if (memberList.length > 0) {
        tbody.innerHTML = memberList.slice(0, 5).map(m => {
          const reg = esc(m.registration_number || m.reg_number || m.no_registrasi || '-');
          const nama = esc(m.full_name || m.name || m.nama_lengkap || '-');
          const status = esc(m.status || 'Aktif');
          return '<tr><td><strong>' + reg + '</strong></td><td>' + nama + '</td><td>' + status + '</td></tr>';
        }).join('');
      } else {
        tbody.innerHTML = '<tr><td colspan="' + cols + '" style="text-align:center;color:#64748b;padding:16px;">Belum ada data terbaru.</td></tr>';
      }
    });

    // 4. Perbaiki tautan tombol pintasan lama
    document.querySelectorAll('a[href*="action=create"]').forEach(a => {
      a.setAttribute('href', '/pages/member-register.html');
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', hydrateAllDashboardWidgets);
  } else {
    hydrateAllDashboardWidgets();
  }
  setTimeout(hydrateAllDashboardWidgets, 350);
})();
