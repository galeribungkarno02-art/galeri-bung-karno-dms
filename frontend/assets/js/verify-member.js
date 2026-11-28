document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  const token = params.get('token');
  const reg = params.get('registration_number') || params.get('kta');

  if (token) {
    executeVerification({ token });
  } else if (reg) {
    document.getElementById('verifyRegInput').value = reg;
    executeVerification({ registration_number: reg });
  }

  document.getElementById('formManualVerify').addEventListener('submit', (e) => {
    e.preventDefault();
    const regVal = document.getElementById('verifyRegInput').value.trim();
    if (!regVal) return;
    executeVerification({ registration_number: regVal });
  });
});

async function executeVerification(queryObj) {
  const container = document.getElementById('verifyResultContainer');
  container.innerHTML = '<div class="text-center py-4"><div class="spinner-border text-danger" role="status"></div><div class="small mt-2">Memvalidasi keaslian kartu...</div></div>';

  try {
    const qs = new URLSearchParams(queryObj).toString();
    const response = await fetch('/api/member-cards/public/verify?' + qs);
    const result = await response.json();

    if (!response.ok || !result.data) {
      container.innerHTML = '<div class="alert alert-danger mb-0">' +
        '<div class="fw-bold"><i class="fa-solid fa-circle-xmark me-2"></i>VERIFIKASI GAGAL</div>' +
        '<div class="small mt-1">' + (result.message || 'Data tidak ditemukan.') + '</div>' +
        '</div>';
      return;
    }

    const d = result.data;
    const m = d.member;
    const alertClass = result.verified ? 'alert-success' : 'alert-warning';
    const iconClass = result.verified ? 'fa-circle-check text-success' : 'fa-triangle-exclamation text-warning';
    const photoHtml = d.photo_url
      ? '<img src="' + d.photo_url + '" alt="Foto Anggota" style="width:84px;height:112px;object-fit:cover;border-radius:8px;border:2px solid #d4af37;" />'
      : '<div style="width:84px;height:112px;border-radius:8px;background:#7b1113;color:#d4af37;display:flex;align-items:center;justify-content:center;font-weight:800;">GBK</div>';

    container.innerHTML =
      '<div class="alert ' + alertClass + ' py-2 px-3 small fw-bold mb-3">' +
        '<i class="fa-solid ' + iconClass + ' me-2"></i>' + result.message +
      '</div>' +
      '<div class="border rounded p-3 bg-light">' +
        '<div class="d-flex align-items-center gap-3 mb-3 pb-3 border-bottom">' +
          photoHtml +
          '<div>' +
            '<div class="badge mb-1" style="background:#7b1113;">' + m.registration_number + '</div>' +
            '<h2 class="h6 fw-bold mb-1">' + m.full_name + '</h2>' +
            '<div class="small text-muted">' + m.membership_type + '</div>' +
          '</div>' +
        '</div>' +
        '<table class="table table-sm table-borderless small mb-0">' +
          '<tr><th class="text-muted" width="42%">Nomor Kartu KTA</th><td class="fw-bold">' + d.card_number + '</td></tr>' +
          '<tr><th class="text-muted">Status Keanggotaan</th><td><span class="badge ' + (m.status === 'active' ? 'bg-success' : 'bg-secondary') + '">' + m.status.toUpperCase() + '</span></td></tr>' +
          '<tr><th class="text-muted">Status Kartu</th><td><span class="badge ' + (d.card_status === 'active' ? 'bg-success' : 'bg-danger') + '">' + d.card_status.toUpperCase() + '</span></td></tr>' +
          '<tr><th class="text-muted">Tanggal Bergabung</th><td>' + m.joined_date + '</td></tr>' +
          '<tr><th class="text-muted">Berlaku Hingga</th><td>' + (d.expired_date || 'Seumur Hidup') + '</td></tr>' +
        '</table>' +
      '</div>';
  } catch (err) {
    container.innerHTML = '<div class="alert alert-danger small mb-0">Terjadi kesalahan jaringan saat memverifikasi data.</div>';
  }
}
