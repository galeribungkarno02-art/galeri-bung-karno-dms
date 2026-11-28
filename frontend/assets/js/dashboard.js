let roleChartInstance = null;
let financeChartInstance = null;

function formatRupiah(amount) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(amount || 0);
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
