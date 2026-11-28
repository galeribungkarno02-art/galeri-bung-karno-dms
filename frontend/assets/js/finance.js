let modalTxInst = null;
let allCategories = [];
let cachedTransactions = [];
let cashflowChart = null;
let categoryChart = null;

function formatRp(val) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(val || 0));
}

document.addEventListener('DOMContentLoaded', async () => {
  const user = await initGbkLayout('finance', 'Keuangan Organisasi', ['Kegiatan & Keuangan', 'Keuangan Organisasi']);
  if (!user) return;

  modalTxInst = new bootstrap.Modal(document.getElementById('modalFinanceTx'));

  document.getElementById('btnOpenAddTx').addEventListener('click', () => {
    document.getElementById('formFinanceTx').reset();
    document.getElementById('txId').value = '';
    document.getElementById('tx_date').value = new Date().toISOString().slice(0, 10);
    document.getElementById('modalTxTitle').textContent = 'Catat Transaksi Kas Baru';
    syncCategoryOptionsByType('income');
    modalTxInst.show();
  });

  document.getElementById('tx_type').addEventListener('change', (e) => {
    syncCategoryOptionsByType(e.target.value);
  });

  document.getElementById('btnFilterFinance').addEventListener('click', loadFinanceTransactions);
  document.getElementById('formFinanceTx').addEventListener('submit', handleSaveTransaction);
  document.getElementById('formAddCategory').addEventListener('submit', handleSaveCategory);
  document.getElementById('btnExportFinanceExcel').addEventListener('click', handleExportFinanceExcel);

  await loadFinanceCategories();
  await loadFinanceTransactions();
});

async function loadFinanceCategories() {
  try {
    const res = await GbkApi.request('/api/finance/categories');
    allCategories = res.data || [];

    const filterSel = document.getElementById('finCategoryFilter');
    filterSel.innerHTML = '<option value="">Semua Kategori</option>' +
      allCategories.map((c) => '<option value="' + c.id + '">' + c.name + ' (' + (c.type === 'income' ? 'Masuk' : 'Keluar') + ')</option>').join('');

    syncCategoryOptionsByType('income');
  } catch (_) {}
}

function syncCategoryOptionsByType(type, selectedId = null) {
  const sel = document.getElementById('tx_category_id');
  const filtered = allCategories.filter((c) => c.type === type);
  sel.innerHTML = filtered.map((c) => '<option value="' + c.id + '"' + (String(c.id) === String(selectedId) ? ' selected' : '') + '>' + c.name + '</option>').join('');
}

async function loadFinanceTransactions() {
  const tbody = document.getElementById('tbodyTransactions');
  const qs = new URLSearchParams({
    search: document.getElementById('finSearch').value.trim(),
    type: document.getElementById('finTypeFilter').value,
    category_id: document.getElementById('finCategoryFilter').value,
    date_from: document.getElementById('finDateFrom').value,
  });

  try {
    const res = await GbkApi.request('/api/finance/transactions?' + qs.toString());
    cachedTransactions = res.data || [];
    const s = res.summary;

    document.getElementById('finTotalIncome').textContent = formatRp(s.totalIncome);
    document.getElementById('finTotalExpense').textContent = formatRp(s.totalExpense);
    document.getElementById('finCurrentBalance').textContent = formatRp(s.balance);

    renderFinanceCharts(s, cachedTransactions);

    if (!cachedTransactions.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="text-center py-4 text-muted">Belum ada transaksi kas tercatat.</td></tr>';
      return;
    }

    tbody.innerHTML = cachedTransactions.map((tx) => {
      const proofBtn = tx.proof_file_path
        ? '<button class="btn btn-outline-success btn-sm me-1" onclick="downloadProofFile(\'' + tx.id + '\', \'' + (tx.proof_file_name || 'bukti.pdf').replace(/'/g, '') + '\')" title="Unduh Bukti"><i class="fa-solid fa-receipt"></i></button>'
        : '';
      return '<tr>' +
        '<td class="fw-bold" style="color:var(--gbk-maroon);">' + tx.transaction_code + '</td>' +
        '<td>' + tx.transaction_date + '</td>' +
        '<td><span class="badge bg-secondary">' + (tx.category ? tx.category.name : '-') + '</span></td>' +
        '<td><div class="fw-semibold">' + tx.title + '</div><small class="text-muted">' + (tx.payer_or_payee || '') + '</small></td>' +
        '<td>' + tx.payment_method + '</td>' +
        '<td class="text-end fw-semibold text-success">' + (Number(tx.income) > 0 ? formatRp(tx.income) : '-') + '</td>' +
        '<td class="text-end fw-semibold text-danger">' + (Number(tx.expense) > 0 ? formatRp(tx.expense) : '-') + '</td>' +
        '<td class="text-end text-nowrap no-print">' +
          proofBtn +
          '<button class="btn btn-outline-primary btn-sm me-1" onclick="editTransaction(\'' + tx.id + '\')" title="Edit"><i class="fa-solid fa-pen"></i></button>' +
          '<button class="btn btn-outline-danger btn-sm" onclick="deleteTransaction(\'' + tx.id + '\', \'' + tx.transaction_code + '\')" title="Hapus"><i class="fa-solid fa-trash"></i></button>' +
        '</td>' +
        '</tr>';
    }).join('');
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="8" class="text-center text-danger py-4">' + err.message + '</td></tr>';
  }
}

function renderFinanceCharts(summary, txs) {
  const ctx1 = document.getElementById('chartCashflowCompare');
  if (ctx1) {
    if (cashflowChart) cashflowChart.destroy();
    cashflowChart = new Chart(ctx1, {
      type: 'bar',
      data: {
        labels: ['Total Pemasukan', 'Total Pengeluaran', 'Saldo Aktual'],
        datasets: [{
          data: [summary.totalIncome, summary.totalExpense, summary.balance],
          backgroundColor: ['#166534', '#991b1b', '#d4af37'],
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

  const ctx2 = document.getElementById('chartCategoryBreakdown');
  if (ctx2) {
    if (categoryChart) categoryChart.destroy();
    const catTotals = {};
    txs.forEach((t) => {
      const name = t.category ? t.category.name : 'Lainnya';
      const val = Number(t.income || 0) + Number(t.expense || 0);
      catTotals[name] = (catTotals[name] || 0) + val;
    });
    const labels = Object.keys(catTotals);
    const values = Object.values(catTotals);

    categoryChart = new Chart(ctx2, {
      type: 'doughnut',
      data: {
        labels: labels.length ? labels : ['Belum Ada Transaksi'],
        datasets: [{
          data: values.length ? values : [0],
          backgroundColor: ['#7b1113', '#d4af37', '#0f2537', '#166534', '#2563eb', '#9333ea', '#64748b'],
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom' } },
      },
    });
  }
}

function editTransaction(id) {
  const tx = cachedTransactions.find((x) => x.id === id);
  if (!tx) return;
  document.getElementById('txId').value = tx.id;
  document.getElementById('modalTxTitle').textContent = 'Edit Transaksi – ' + tx.transaction_code;
  document.getElementById('tx_type').value = tx.type;
  syncCategoryOptionsByType(tx.type, tx.category_id);
  document.getElementById('tx_date').value = tx.transaction_date;
  document.getElementById('tx_title').value = tx.title;
  document.getElementById('tx_amount').value = tx.type === 'income' ? Number(tx.income) : Number(tx.expense);
  document.getElementById('tx_payment_method').value = tx.payment_method;
  document.getElementById('tx_payer_or_payee').value = tx.payer_or_payee || '';
  document.getElementById('tx_reference_number').value = tx.reference_number || '';
  document.getElementById('tx_notes').value = tx.notes || '';
  modalTxInst.show();
}

async function handleSaveTransaction(e) {
  e.preventDefault();
  const id = document.getElementById('txId').value;
  const fd = new FormData(e.target);
  try {
    const res = await GbkApi.request(id ? '/api/finance/transactions/' + id : '/api/finance/transactions', {
      method: id ? 'PUT' : 'POST',
      body: fd,
    });
    modalTxInst.hide();
    Swal.fire({ icon: 'success', title: 'Berhasil', text: res.message, confirmButtonColor: '#7b1113' });
    await loadFinanceTransactions();
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

async function deleteTransaction(id, code) {
  const confirm = await Swal.fire({
    title: 'Hapus Transaksi Kas?',
    text: 'Transaksi ' + code + ' akan dihapus dan saldo kas otomatis dihitung ulang.',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#7b1113',
    cancelButtonText: 'Batal',
    confirmButtonText: 'Ya, Hapus',
  });
  if (!confirm.isConfirmed) return;
  try {
    const res = await GbkApi.request('/api/finance/transactions/' + id, { method: 'DELETE' });
    Swal.fire({ icon: 'success', title: 'Terhapus', text: res.message, confirmButtonColor: '#7b1113' });
    await loadFinanceTransactions();
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

async function handleSaveCategory(e) {
  e.preventDefault();
  try {
    const res = await GbkApi.request('/api/finance/categories', {
      method: 'POST',
      body: JSON.stringify({
        type: document.getElementById('cat_type').value,
        name: document.getElementById('cat_name').value.trim(),
        description: document.getElementById('cat_desc').value.trim(),
      }),
    });
    bootstrap.Modal.getInstance(document.getElementById('modalAddCategory'))?.hide();
    e.target.reset();
    Swal.fire({ icon: 'success', title: 'Berhasil', text: res.message, confirmButtonColor: '#7b1113' });
    await loadFinanceCategories();
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

async function downloadProofFile(id, fileName) {
  const res = await fetch('/api/finance/transactions/' + id + '/proof', {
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

async function handleExportFinanceExcel() {
  const res = await fetch('/api/finance/export/excel', {
    headers: { Authorization: 'Bearer ' + GbkApi.getToken() },
  });
  if (!res.ok) return;
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Laporan_Keuangan_GBK_' + new Date().toISOString().slice(0, 10) + '.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}
