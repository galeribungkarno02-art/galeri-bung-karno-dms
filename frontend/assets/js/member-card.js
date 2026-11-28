let activeCardBundle = null;

const PLACEHOLDER_PHOTO = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="160"><rect width="100%" height="100%" fill="#f1f5f9"/><text x="50%" y="52%" fill="#7b1113" font-family="sans-serif" font-size="14" font-weight="bold" text-anchor="middle">FOTO 3x4</text></svg>'
);

const PLACEHOLDER_QR = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="100%" height="100%" fill="#ffffff"/><text x="50%" y="52%" fill="#0f2537" font-family="sans-serif" font-size="11" font-weight="bold" text-anchor="middle">QR CODE</text></svg>'
);

document.addEventListener('DOMContentLoaded', async () => {
  const user = await initGbkLayout('member-card', 'Kartu Anggota Digital', ['Keanggotaan', 'Kartu Anggota Digital']);
  if (!user) return;

  document.getElementById('cardPreviewPhoto').src = PLACEHOLDER_PHOTO;
  document.getElementById('cardPreviewQr').src = PLACEHOLDER_QR;

  await loadMembersDropdown();
  await loadIssuedCards();

  document.getElementById('formGenerateCard').addEventListener('submit', handleGenerateCard);
  document.getElementById('btnPrintCard').addEventListener('click', () => window.print());
  document.getElementById('btnDownloadCardPdf').addEventListener('click', handleDownloadPdf);
  document.getElementById('searchCardInput').addEventListener('keyup', (e) => {
    if (e.key === 'Enter') loadIssuedCards();
  });
});

async function loadMembersDropdown() {
  const select = document.getElementById('selectMemberForCard');
  try {
    const res = await GbkApi.request('/api/members?limit=100');
    const members = res.data || [];
    if (!members.length) {
      select.innerHTML = '<option value="">Belum ada data anggota (tambahkan di Phase 4)</option>';
      return;
    }
    select.innerHTML = '<option value="">-- Pilih Anggota --</option>' +
      members.map((m) => '<option value="' + m.id + '">' + m.registration_number + ' – ' + m.full_name + ' (' + m.status.toUpperCase() + ')</option>').join('');
  } catch (err) {
    select.innerHTML = '<option value="">Gagal memuat daftar anggota</option>';
  }
}

async function handleGenerateCard(e) {
  e.preventDefault();
  const memberId = document.getElementById('selectMemberForCard').value;
  const expiredDate = document.getElementById('cardExpiredDate').value;
  if (!memberId) return;

  const btn = document.getElementById('btnGenerateCard');
  btn.disabled = true;

  try {
    const res = await GbkApi.request('/api/member-cards/generate', {
      method: 'POST',
      body: JSON.stringify({ member_id: memberId, expired_date: expiredDate || null }),
    });

    await applyCardToPreview(res.data);
    await loadIssuedCards();
    Swal.fire({ icon: 'success', title: 'KTA Digital Diterbitkan', text: res.message, confirmButtonColor: '#7b1113' });
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal Menerbitkan KTA', text: err.message, confirmButtonColor: '#7b1113' });
  } finally {
    btn.disabled = false;
  }
}

async function previewExistingCard(cardId) {
  try {
    const res = await GbkApi.request('/api/member-cards/' + cardId);
    await applyCardToPreview(res.data);
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal Memuat KTA', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

async function applyCardToPreview(bundle) {
  activeCardBundle = bundle;
  const { card, member, verifyUrl, qrDataUrl } = bundle;

  document.getElementById('cardPreviewName').textContent = member.full_name.toUpperCase();
  document.getElementById('cardPreviewReg').textContent = member.registration_number;
  document.getElementById('cardPreviewType').textContent = member.membership_type;
  document.getElementById('cardPreviewStatus').textContent = member.status.toUpperCase();
  document.getElementById('cardPreviewExpiry').textContent = card.expired_date || 'Seumur Hidup';
  document.getElementById('cardPreviewCardNo').textContent = card.card_number;
  document.getElementById('cardPreviewIssued').textContent = card.issued_date;
  document.getElementById('cardPreviewQr').src = qrDataUrl;

  const photoEl = document.getElementById('cardPreviewPhoto');
  if (member.has_photo) {
    const pRes = await fetch('/api/members/' + member.id + '/photo', {
      headers: { Authorization: 'Bearer ' + GbkApi.getToken() },
    });
    photoEl.src = pRes.ok ? URL.createObjectURL(await pRes.blob()) : PLACEHOLDER_PHOTO;
  } else {
    photoEl.src = PLACEHOLDER_PHOTO;
  }

  document.getElementById('cardVerifyLinkInfo').innerHTML =
    '<i class="fa-solid fa-link me-1 text-success"></i>Tautan Verifikasi QR Publik: <a href="' + verifyUrl + '" target="_blank">' + verifyUrl + '</a>';

  document.getElementById('btnPrintCard').disabled = false;
  document.getElementById('btnDownloadCardPdf').disabled = false;
}

function handleDownloadPdf() {
  if (!activeCardBundle) return;
  const element = document.getElementById('ktaPrintArea');
  const opt = {
    margin: 10,
    filename: activeCardBundle.card.card_number + '.pdf',
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 3, useCORS: true },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
  };
  html2pdf().set(opt).from(element).save();
}

async function loadIssuedCards() {
  const tbody = document.getElementById('tbodyMemberCards');
  const search = document.getElementById('searchCardInput').value.trim();
  try {
    const res = await GbkApi.request('/api/member-cards?search=' + encodeURIComponent(search));
    const rows = res.data || [];

    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4 text-muted">Belum ada kartu anggota digital yang diterbitkan.</td></tr>';
      return;
    }

    tbody.innerHTML = rows.map((c) => {
      const m = c.member || {};
      const badge = c.status === 'active'
        ? '<span class="badge bg-success">AKTIF</span>'
        : '<span class="badge bg-danger">' + c.status.toUpperCase() + '</span>';
      const toggleBtn = c.status === 'active'
        ? '<button class="btn btn-outline-danger btn-sm" onclick="toggleCardStatus(\'' + c.id + '\', \'revoked\')" title="Cabut Kartu"><i class="fa-solid fa-ban"></i></button>'
        : '<button class="btn btn-outline-success btn-sm" onclick="toggleCardStatus(\'' + c.id + '\', \'active\')" title="Aktifkan Kembali"><i class="fa-solid fa-check"></i></button>';

      return '<tr>' +
        '<td class="fw-bold" style="color:var(--gbk-maroon);">' + c.card_number + '</td>' +
        '<td>' + (m.registration_number || '-') + '</td>' +
        '<td class="fw-semibold">' + (m.full_name || '-') + '</td>' +
        '<td>' + c.issued_date + '</td>' +
        '<td>' + (c.expired_date || 'Seumur Hidup') + '</td>' +
        '<td>' + badge + '</td>' +
        '<td class="text-end text-nowrap">' +
          '<button class="btn btn-outline-primary btn-sm me-1" onclick="previewExistingCard(\'' + c.id + '\')" title="Pratinjau & Cetak"><i class="fa-solid fa-eye"></i></button>' +
          toggleBtn +
        '</td>' +
        '</tr>';
    }).join('');

    if (!activeCardBundle && rows.length > 0) {
      await previewExistingCard(rows[0].id);
    }
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center text-danger py-4">' + err.message + '</td></tr>';
  }
}

async function toggleCardStatus(cardId, nextStatus) {
  try {
    const res = await GbkApi.request('/api/member-cards/' + cardId + '/status', {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    Swal.fire({ icon: 'success', title: 'Status Diperbarui', text: res.message, confirmButtonColor: '#7b1113' });
    await loadIssuedCards();
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal', text: err.message, confirmButtonColor: '#7b1113' });
  }
}
