let modalInInst = null;
let modalOutInst = null;
let modalKopInst = null;
let modalDispInst = null;
let cachedLettersIn = [];
let cachedLettersOut = [];
let activeKopLetter = null;

document.addEventListener('DOMContentLoaded', async () => {
  const user = await initGbkLayout('letters-in', 'Administrasi Surat & Disposisi', ['Administrasi', 'Persuratan']);
  if (!user) return;

  modalInInst = new bootstrap.Modal(document.getElementById('modalLetterIn'));
  modalOutInst = new bootstrap.Modal(document.getElementById('modalLetterOut'));
  modalKopInst = new bootstrap.Modal(document.getElementById('modalPrintKopSurat'));
  modalDispInst = new bootstrap.Modal(document.getElementById('modalDisposition'));

  // Aktifkan tab sesuai parameter URL (?tab=out atau ?tab=dispositions)
  const tabParam = new URLSearchParams(window.location.search).get('tab');
  if (tabParam === 'out') {
    bootstrap.Tab.getOrCreateInstance(document.querySelector('[data-bs-target="#tabSuratKeluar"]')).show();
  } else if (tabParam === 'dispositions') {
    bootstrap.Tab.getOrCreateInstance(document.querySelector('[data-bs-target="#tabDisposisi"]')).show();
  }

  document.getElementById('btnOpenAddIn').addEventListener('click', () => {
    document.getElementById('formLetterIn').reset();
    document.getElementById('inId').value = '';
    const today = new Date().toISOString().slice(0, 10);
    document.getElementById('in_letter_date').value = today;
    document.getElementById('in_received_date').value = today;
    document.getElementById('modalInTitle').textContent = 'Catat Surat Masuk Baru';
    modalInInst.show();
  });

  document.getElementById('btnOpenAddOut').addEventListener('click', async () => {
    document.getElementById('formLetterOut').reset();
    document.getElementById('outId').value = '';
    const today = new Date().toISOString().slice(0, 10);
    document.getElementById('out_letter_date').value = today;
    document.getElementById('out_person_in_charge').value = user.full_name;
    document.getElementById('modalOutTitle').textContent = 'Buat Surat Keluar Baru';
    try {
      const res = await GbkApi.request('/api/administration/letters-out/next-number?date=' + today);
      document.getElementById('out_letter_number').value = res.letter_number;
    } catch (_) {}
    modalOutInst.show();
  });

  document.getElementById('btnOpenAddDisp').addEventListener('click', () => {
    document.getElementById('formDisposition').reset();
    const sel = document.getElementById('disp_letter_in_id');
    sel.innerHTML = cachedLettersIn.length
      ? cachedLettersIn.map((l) => '<option value="' + l.id + '">' + l.letter_number + ' – ' + l.subject + ' (' + l.sender + ')</option>').join('')
      : '<option value="">Belum ada data surat masuk</option>';
    modalDispInst.show();
  });

  document.getElementById('btnFilterIn').addEventListener('click', loadLettersIn);
  document.getElementById('btnFilterOut').addEventListener('click', loadLettersOut);
  document.getElementById('formLetterIn').addEventListener('submit', handleSaveLetterIn);
  document.getElementById('formLetterOut').addEventListener('submit', handleSaveLetterOut);
  document.getElementById('formDisposition').addEventListener('submit', handleSaveDisposition);
  document.getElementById('btnDownloadLetterPdf').addEventListener('click', downloadOfficialLetterPdf);

  await Promise.all([loadLettersIn(), loadLettersOut(), loadDispositions()]);
});

async function loadLettersIn() {
  const tbody = document.getElementById('tbodyLettersIn');
  const qs = new URLSearchParams({
    search: document.getElementById('searchInInput').value.trim(),
    status: document.getElementById('statusInFilter').value,
  });
  try {
    const res = await GbkApi.request('/api/administration/letters-in?' + qs.toString());
    cachedLettersIn = res.data || [];
    if (!cachedLettersIn.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4 text-muted">Belum ada catatan surat masuk.</td></tr>';
      return;
    }
    tbody.innerHTML = cachedLettersIn.map((l) => {
      const dlBtn = l.attachment_path
        ? '<button class="btn btn-outline-success btn-sm me-1" onclick="downloadLetterFile(\'letters-in\', \'' + l.id + '\', \'' + (l.attachment_name || 'surat-masuk.pdf').replace(/'/g, '') + '\')" title="Unduh Scan"><i class="fa-solid fa-download"></i></button>'
        : '';
      return '<tr>' +
        '<td class="fw-bold" style="color:var(--gbk-maroon);">' + l.letter_number + '</td>' +
        '<td><div>' + l.letter_date + '</div><small class="text-muted">Terima: ' + l.received_date + '</small></td>' +
        '<td class="fw-semibold">' + l.sender + '</td>' +
        '<td>' + l.subject + '</td>' +
        '<td>' + (l.disposition_target || '-') + '</td>' +
        '<td><span class="badge bg-info text-dark text-uppercase">' + l.status + '</span></td>' +
        '<td class="text-end text-nowrap">' +
          dlBtn +
          '<button class="btn btn-outline-primary btn-sm me-1" onclick="editLetterIn(\'' + l.id + '\')" title="Edit"><i class="fa-solid fa-pen"></i></button>' +
          '<button class="btn btn-outline-danger btn-sm" onclick="deleteLetterItem(\'letters-in\', \'' + l.id + '\')" title="Hapus"><i class="fa-solid fa-trash"></i></button>' +
        '</td>' +
        '</tr>';
    }).join('');
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center text-danger py-4">' + err.message + '</td></tr>';
  }
}

function editLetterIn(id) {
  const item = cachedLettersIn.find((x) => x.id === id);
  if (!item) return;
  document.getElementById('inId').value = item.id;
  document.getElementById('modalInTitle').textContent = 'Edit Surat Masuk';
  document.getElementById('in_letter_number').value = item.letter_number;
  document.getElementById('in_letter_date').value = item.letter_date;
  document.getElementById('in_received_date').value = item.received_date;
  document.getElementById('in_sender').value = item.sender;
  document.getElementById('in_disposition_target').value = item.disposition_target || '';
  document.getElementById('in_subject').value = item.subject;
  document.getElementById('in_status').value = item.status;
  document.getElementById('in_notes').value = item.notes || '';
  modalInInst.show();
}

async function handleSaveLetterIn(e) {
  e.preventDefault();
  const id = document.getElementById('inId').value;
  const fd = new FormData(e.target);
  try {
    const res = await GbkApi.request(id ? '/api/administration/letters-in/' + id : '/api/administration/letters-in', {
      method: id ? 'PUT' : 'POST',
      body: fd,
    });
    modalInInst.hide();
    Swal.fire({ icon: 'success', title: 'Berhasil', text: res.message, confirmButtonColor: '#7b1113' });
    await loadLettersIn();
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

async function loadLettersOut() {
  const tbody = document.getElementById('tbodyLettersOut');
  const qs = new URLSearchParams({
    search: document.getElementById('searchOutInput').value.trim(),
    status: document.getElementById('statusOutFilter').value,
  });
  try {
    const res = await GbkApi.request('/api/administration/letters-out?' + qs.toString());
    cachedLettersOut = res.data || [];
    if (!cachedLettersOut.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4 text-muted">Belum ada catatan surat keluar.</td></tr>';
      return;
    }
    tbody.innerHTML = cachedLettersOut.map((l) => {
      return '<tr>' +
        '<td class="fw-bold" style="color:var(--gbk-maroon);">' + l.letter_number + '</td>' +
        '<td>' + l.letter_date + '</td>' +
        '<td class="fw-semibold">' + l.recipient + '</td>' +
        '<td>' + l.subject + '</td>' +
        '<td>' + l.person_in_charge + '</td>' +
        '<td><span class="badge bg-success text-uppercase">' + l.status + '</span></td>' +
        '<td class="text-end text-nowrap">' +
          '<button class="btn btn-outline-warning btn-sm me-1 text-dark" onclick="openKopSuratPreview(\'' + l.id + '\')" title="Kop Resmi & PDF"><i class="fa-solid fa-file-pdf"></i></button>' +
          '<button class="btn btn-outline-primary btn-sm me-1" onclick="editLetterOut(\'' + l.id + '\')" title="Edit"><i class="fa-solid fa-pen"></i></button>' +
          '<button class="btn btn-outline-danger btn-sm" onclick="deleteLetterItem(\'letters-out\', \'' + l.id + '\')" title="Hapus"><i class="fa-solid fa-trash"></i></button>' +
        '</td>' +
        '</tr>';
    }).join('');
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center text-danger py-4">' + err.message + '</td></tr>';
  }
}

function editLetterOut(id) {
  const item = cachedLettersOut.find((x) => x.id === id);
  if (!item) return;
  document.getElementById('outId').value = item.id;
  document.getElementById('modalOutTitle').textContent = 'Edit Surat Keluar';
  document.getElementById('out_letter_number').value = item.letter_number;
  document.getElementById('out_letter_date').value = item.letter_date;
  document.getElementById('out_status').value = item.status;
  document.getElementById('out_recipient').value = item.recipient;
  document.getElementById('out_subject').value = item.subject;
  document.getElementById('out_content').value = item.content;
  document.getElementById('out_person_in_charge').value = item.person_in_charge;
  document.getElementById('out_signer_title').value = item.signer_title || 'Ketua Umum Galeri Bung Karno';
  modalOutInst.show();
}

async function handleSaveLetterOut(e) {
  e.preventDefault();
  const id = document.getElementById('outId').value;
  const fd = new FormData(e.target);
  try {
    const res = await GbkApi.request(id ? '/api/administration/letters-out/' + id : '/api/administration/letters-out', {
      method: id ? 'PUT' : 'POST',
      body: fd,
    });
    modalOutInst.hide();
    Swal.fire({ icon: 'success', title: 'Berhasil', text: res.message, confirmButtonColor: '#7b1113' });
    await loadLettersOut();
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

function openKopSuratPreview(id) {
  const item = cachedLettersOut.find((x) => x.id === id);
  if (!item) return;
  activeKopLetter = item;

  document.getElementById('kopNumber').textContent = item.letter_number;
  document.getElementById('kopSubject').textContent = item.subject;
  document.getElementById('kopDate').textContent = 'Lampung Timur, ' + new Date(item.letter_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  document.getElementById('kopRecipient').textContent = item.recipient;
  document.getElementById('kopBodyContent').textContent = item.content;
  document.getElementById('kopSignerTitle').textContent = item.signer_title || 'Ketua Umum Galeri Bung Karno';
  document.getElementById('kopSignerName').textContent = item.person_in_charge;

  modalKopInst.show();
}

function downloadOfficialLetterPdf() {
  const el = document.getElementById('officialLetterPrintCanvas');
  const safeName = activeKopLetter ? activeKopLetter.letter_number.replace(/[^a-zA-Z0-9_-]/g, '_') : 'Surat_Resmi_GBK';
  html2pdf().set({
    margin: 5,
    filename: safeName + '.pdf',
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2 },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
  }).from(el).save();
}

async function loadDispositions() {
  const tbody = document.getElementById('tbodyDispositions');
  try {
    const res = await GbkApi.request('/api/administration/dispositions');
    const rows = res.data || [];
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="text-center py-4 text-muted">Belum ada data disposisi surat.</td></tr>';
      return;
    }
    tbody.innerHTML = rows.map((d) => {
      const ltr = d.letterIn || {};
      return '<tr>' +
        '<td><strong>' + (ltr.letter_number || '-') + '</strong><div class="small text-muted">' + (ltr.subject || '') + '</div></td>' +
        '<td class="fw-semibold">' + d.assigned_to + '</td>' +
        '<td>' + d.instruction + '</td>' +
        '<td>' + (d.due_date || '-') + '</td>' +
        '<td><span class="badge bg-warning text-dark text-uppercase">' + d.status.replace('_', ' ') + '</span></td>' +
        '<td class="text-end">' +
          '<select class="form-select form-select-sm d-inline-block w-auto" onchange="changeDispStatus(\'' + d.id + '\', this.value)">' +
            '<option value="belum_diproses"' + (d.status === 'belum_diproses' ? ' selected' : '') + '>Belum Diproses</option>' +
            '<option value="sedang_diproses"' + (d.status === 'sedang_diproses' ? ' selected' : '') + '>Sedang Diproses</option>' +
            '<option value="selesai"' + (d.status === 'selesai' ? ' selected' : '') + '>Selesai</option>' +
          '</select>' +
        '</td>' +
        '</tr>';
    }).join('');
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="6" class="text-center text-danger py-4">' + err.message + '</td></tr>';
  }
}

async function handleSaveDisposition(e) {
  e.preventDefault();
  try {
    const res = await GbkApi.request('/api/administration/dispositions', {
      method: 'POST',
      body: JSON.stringify({
        letter_in_id: document.getElementById('disp_letter_in_id').value,
        assigned_to: document.getElementById('disp_assigned_to').value.trim(),
        instruction: document.getElementById('disp_instruction').value.trim(),
        due_date: document.getElementById('disp_due_date').value || null,
      }),
    });
    modalDispInst.hide();
    Swal.fire({ icon: 'success', title: 'Berhasil', text: res.message, confirmButtonColor: '#7b1113' });
    await Promise.all([loadDispositions(), loadLettersIn()]);
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

async function changeDispStatus(id, status) {
  try {
    await GbkApi.request('/api/administration/dispositions/' + id + '/status', {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await Promise.all([loadDispositions(), loadLettersIn()]);
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

async function deleteLetterItem(type, id) {
  const confirm = await Swal.fire({
    title: 'Hapus Data Surat?',
    text: 'Data surat dan lampirannya akan dihapus permanen.',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#7b1113',
    cancelButtonText: 'Batal',
    confirmButtonText: 'Ya, Hapus',
  });
  if (!confirm.isConfirmed) return;
  try {
    const res = await GbkApi.request('/api/administration/' + type + '/' + id, { method: 'DELETE' });
    Swal.fire({ icon: 'success', title: 'Terhapus', text: res.message, confirmButtonColor: '#7b1113' });
    await Promise.all([loadLettersIn(), loadLettersOut()]);
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

async function downloadLetterFile(type, id, fileName) {
  const res = await fetch('/api/administration/' + type + '/' + id + '/download', {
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
