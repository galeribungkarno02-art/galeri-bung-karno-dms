let currentUserObj = null;

function formatCurrencyIfFinance(reportType, colIdx, val) {
  if (reportType === 'finance' && colIdx >= 6 && typeof val === 'number') {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  }
  return val;
}

document.addEventListener('DOMContentLoaded', async () => {
  currentUserObj = await initGbkLayout('reports', 'Pusat Laporan Organisasi', ['Informasi & Laporan', 'Laporan']);
  if (!currentUserObj) return;

  document.getElementById('repPrintedBy').textContent = '( ' + currentUserObj.full_name + ' )';
  document.getElementById('repSignDate').textContent = 'Lampung Timur, ' + new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

  document.getElementById('btnLoadReport').addEventListener('click', loadOfficialReport);
  document.getElementById('repTypeSelect').addEventListener('change', loadOfficialReport);
  document.getElementById('btnExportCurrentExcel').addEventListener('click', () => triggerExcelDownload(document.getElementById('repTypeSelect').value));
  document.getElementById('btnExportAllSheetsExcel').addEventListener('click', () => triggerExcelDownload('all'));
  document.getElementById('btnDownloadReportPdf').addEventListener('click', downloadOfficialReportPdf);

  await loadOfficialReport();
});

async function loadOfficialReport() {
  const type = document.getElementById('repTypeSelect').value;
  const dateFrom = document.getElementById('repDateFrom').value;
  const dateTo = document.getElementById('repDateTo').value;

  const qs = new URLSearchParams({
    type,
    date_from: dateFrom,
    date_to: dateTo,
  });

  try {
    const res = await GbkApi.request('/api/reports/data?' + qs.toString());

    document.getElementById('repSheetTitle').textContent = res.title;
    document.getElementById('repSheetPeriod').textContent =
      'Periode: ' + (dateFrom || 'Awal Pencatatan') + ' s/d ' + (dateTo || 'Sekarang') + ' • Total Baris: ' + res.rows.length;

    // Render Ringkasan Statistik
    const summaryEntries = Object.entries(res.summary || {}).map(([k, v]) => {
      const label = k.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase());
      const formattedVal = (type === 'finance' && typeof v === 'number')
        ? new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(v)
        : v;
      return '<span class="me-4"><strong>' + label + ':</strong> ' + formattedVal + '</span>';
    });
    document.getElementById('repSummaryBar').innerHTML = summaryEntries.join('') || 'Ringkasan data aktual';

    // Render Header Tabel
    document.getElementById('repTableHead').innerHTML =
      '<tr>' + res.columns.map((col) => '<th>' + col + '</th>').join('') + '</tr>';

    // Render Baris Tabel
    const tbody = document.getElementById('repTableBody');
    if (!res.rows || !res.rows.length) {
      tbody.innerHTML = '<tr><td colspan="' + res.columns.length + '" class="text-center py-4 text-muted">Tidak ada data pada rentang periode yang dipilih.</td></tr>';
      return;
    }

    tbody.innerHTML = res.rows.map((r) =>
      '<tr>' + r.map((cell, idx) => '<td>' + formatCurrencyIfFinance(type, idx, cell) + '</td>').join('') + '</tr>'
    ).join('');
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal Memuat Laporan', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

async function triggerExcelDownload(reportType) {
  const dateFrom = document.getElementById('repDateFrom').value;
  const dateTo = document.getElementById('repDateTo').value;
  const qs = new URLSearchParams({ type: reportType, date_from: dateFrom, date_to: dateTo });

  try {
    const res = await fetch('/api/reports/export/excel?' + qs.toString(), {
      headers: { Authorization: 'Bearer ' + GbkApi.getToken() },
    });
    if (!res.ok) throw new Error('Gagal mengekspor laporan Excel.');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Laporan_GBK_' + reportType.toUpperCase() + '_' + new Date().toISOString().slice(0, 10) + '.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Export Gagal', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

function downloadOfficialReportPdf() {
  const el = document.getElementById('officialReportPrintArea');
  const type = document.getElementById('repTypeSelect').value.toUpperCase();
  html2pdf().set({
    margin: 6,
    filename: 'Laporan_Resmi_GBK_' + type + '_' + new Date().toISOString().slice(0, 10) + '.pdf',
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2 },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' },
  }).from(el).save();
}
