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
      select.innerHTML = '<option value="">Belum ada anggota terdaftar</option>';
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






;(function setupKtaMultiFormatExport() {
  function getJwtToken() {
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

  async function hydrateMemberDropdown() {
    const selectEl = document.querySelector('#memberSelect, #selectMember, select[id*="member" i], select');
    if (!selectEl) return;
    const firstText = selectEl.options[0] ? selectEl.options[0].textContent : '';
    if (selectEl.options.length <= 1 || /Phase 4|Memuat/i.test(firstText)) {
      try {
        const res = await fetch('/api/members', {
          headers: { 'Authorization': 'Bearer ' + getJwtToken() }
        });
        const json = await res.json();
        const list = Array.isArray(json) ? json : (json.data || json.members || []);
        if (list.length > 0) {
          selectEl.innerHTML = '<option value="">-- Pilih Anggota Terdaftar (' + list.length + ' Anggota) --</option>' +
            list.map(m => {
              const reg = m.registration_number || m.reg_number || m.no_registrasi || ('ID-' + m.id);
              const nama = m.full_name || m.name || m.nama_lengkap || 'Tanpa Nama';
              return '<option value="' + m.id + '">' + reg + ' — ' + nama + '</option>';
            }).join('');
        } else {
          selectEl.innerHTML = '<option value="">Belum ada anggota terdaftar (silakan tambah di Menu 3)</option>';
        }
      } catch (e) {}
    }
  }

  function findCardFaces() {
    const stage = document.getElementById('ktaPrintArea') ||
      Array.from(document.querySelectorAll('div')).find(el =>
        (el.textContent || '').includes('KARTU TANDA ANGGOTA RESMI') &&
        (el.textContent || '').includes('VERIFIKASI KEASLIAN KARTU ANGGOTA')
      );
    if (!stage) return { stage: null, front: null, back: null };
    stage.classList.add('gbk-kta-stage');
    if (!stage.id) stage.id = 'ktaPrintArea';

    const allDivs = Array.from(stage.querySelectorAll('div'));
    const frontCandidates = allDivs.filter(d =>
      (d.textContent || '').includes('KARTU TANDA ANGGOTA RESMI') &&
      !(d.textContent || '').includes('VERIFIKASI KEASLIAN KARTU ANGGOTA')
    );
    const front = frontCandidates.sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width)[0] || null;

    const backCandidates = allDivs.filter(d =>
      (d.textContent || '').includes('VERIFIKASI KEASLIAN KARTU ANGGOTA') &&
      !(d.textContent || '').includes('KARTU TANDA ANGGOTA RESMI')
    );
    const back = backCandidates.sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width)[0] || null;

    return { stage, front, back };
  }

  function getRegCode(frontCard, fallbackCard) {
    const src = frontCard || fallbackCard;
    const node = Array.from(src.querySelectorAll('*')).find(n =>
      n.children.length === 0 && /^GBK-\d+-\d+/.test((n.textContent || '').trim())
    );
    return node ? node.textContent.trim() : 'GBK-2026-0000';
  }

  function prepareCleanClone(targetCard) {
    const rect = targetCard.getBoundingClientRect();
    const clone = targetCard.cloneNode(true);
    clone.style.margin = '0';
    clone.style.boxShadow = 'none';
    clone.style.borderRadius = '0';
    clone.style.width = rect.width + 'px';
    clone.style.height = rect.height + 'px';

    const holder = document.createElement('div');
    holder.style.position = 'fixed';
    holder.style.left = '-9999px';
    holder.style.top = '0';
    holder.style.background = '#ffffff';
    holder.appendChild(clone);
    document.body.appendChild(holder);
    return { clone, holder };
  }

  async function exportKtaAsset(side, format) {
    const { front, back } = findCardFaces();
    const targetCard = side === 'front' ? front : back;
    if (!targetCard) {
      alert('Elemen pratinjau kartu ' + (side === 'front' ? 'depan' : 'belakang') + ' tidak ditemukan.');
      return;
    }

    const regCode = getRegCode(front, targetCard);
    const sideLabel = side === 'front' ? 'Depan' : 'Belakang';
    const baseName = 'KTA_' + sideLabel + '_' + regCode + '_85.6x54mm';
    const { clone, holder } = prepareCleanClone(targetCard);

    try {
      if (format === 'pdf') {
        if (typeof html2pdf === 'undefined') {
          window.print();
          return;
        }
        await html2pdf().set({
          margin: 0,
          filename: baseName + '.pdf',
          image: { type: 'jpeg', quality: 0.99 },
          html2canvas: { scale: 4, useCORS: true, backgroundColor: '#ffffff' },
          jsPDF: { unit: 'mm', format: [85.6, 54.0], orientation: 'landscape' }
        }).from(clone).save();
        return;
      }

      // Ekspor PNG / JPG ukuran siap cetak ISO ID-1 (1011 x 638 px = 85.6mm x 54mm @ 300 DPI)
      if (typeof html2canvas === 'undefined') {
        alert('Library html2canvas belum termuat. Silakan muat ulang halaman (Ctrl+Shift+R).');
        return;
      }

      const renderedCanvas = await html2canvas(clone, {
        scale: 4,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false
      });

      // Skala presisi ke kanvas 300 DPI standar ID card (1011 x 638 px)
      const printCanvas = document.createElement('canvas');
      printCanvas.width = 1011;
      printCanvas.height = 638;
      const ctx = printCanvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 1011, 638);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(renderedCanvas, 0, 0, 1011, 638);

      const mime = format === 'png' ? 'image/png' : 'image/jpeg';
      const ext = format === 'png' ? '.png' : '.jpg';
      const dataUrl = printCanvas.toDataURL(mime, 0.98);

      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = baseName + ext;
      document.body.appendChild(link);
      link.click();
      link.remove();
    } finally {
      holder.remove();
    }
  }

  function buildExportToolbar() {
    document.querySelectorAll('.card, .panel, [class*="card"]').forEach(el => {
      const txt = el.textContent || '';
      if (txt.includes('Terbitkan / Buat KTA Baru') || txt.includes('Pratinjau KTA Bolak-Balik')) {
        el.classList.add('gbk-kta-panel');
      }
    });

    findCardFaces();

    const printBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Cetak Kartu'));
    if (printBtn) {
      printBtn.classList.add('btn-print-kta');
      printBtn.removeAttribute('disabled');
      if (!printBtn.dataset.boundPrint) {
        printBtn.dataset.boundPrint = '1';
        printBtn.addEventListener('click', function (e) {
          e.preventDefault();
          window.print();
        });
      }
    }

    // Cari kontainer header panel kanan tempat tombol Cetak Kartu / Unduh PDF berada
    const anchorBtn = printBtn || Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Unduh PDF'));
    if (!anchorBtn || !anchorBtn.parentElement) return;

    const headerActionArea = anchorBtn.parentElement;
    // Hapus tombol Unduh PDF lama jika masih ada
    Array.from(headerActionArea.querySelectorAll('button')).forEach(b => {
      if (/Unduh PDF/i.test(b.textContent || '') && !b.classList.contains('gbk-btn-exp')) {
        b.remove();
      }
    });

    if (headerActionArea.parentElement && !headerActionArea.parentElement.querySelector('.gbk-export-toolbar')) {
      const toolbar = document.createElement('div');
      toolbar.className = 'gbk-export-toolbar';

      const buttons = [
        { cls: 'btn-pdf-front', text: 'PDF Depan', side: 'front', fmt: 'pdf' },
        { cls: 'btn-pdf-back', text: 'PDF Belakang', side: 'back', fmt: 'pdf' },
        { cls: 'btn-png-front', text: 'PNG Depan (300 DPI)', side: 'front', fmt: 'png' },
        { cls: 'btn-png-back', text: 'PNG Belakang (300 DPI)', side: 'back', fmt: 'png' },
        { cls: 'btn-jpg-front', text: 'JPG Depan (Siap Cetak)', side: 'front', fmt: 'jpg' },
        { cls: 'btn-jpg-back', text: 'JPG Belakang (Siap Cetak)', side: 'back', fmt: 'jpg' }
      ];

      buttons.forEach(cfg => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'gbk-btn-exp ' + cfg.cls;
        btn.textContent = cfg.text;
        btn.addEventListener('click', function (e) {
          e.preventDefault();
          exportKtaAsset(cfg.side, cfg.fmt);
        });
        toolbar.appendChild(btn);
      });

      headerActionArea.parentElement.insertAdjacentElement('afterend', toolbar);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    buildExportToolbar();
    hydrateMemberDropdown();
  });
  setTimeout(buildExportToolbar, 250);
})();


