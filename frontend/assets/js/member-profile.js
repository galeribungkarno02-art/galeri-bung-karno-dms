let currentMemberId = null;

document.addEventListener('DOMContentLoaded', async () => {
  const user = await initGbkLayout('members', 'Profil Anggota Individual', ['Keanggotaan', 'Data Anggota', 'Profil Individual']);
  if (!user) return;

  const params = new URLSearchParams(window.location.search);
  currentMemberId = params.get('id');
  if (!currentMemberId) {
    window.location.replace('/pages/members.html');
    return;
  }

  document.getElementById('formUploadMemberDoc').addEventListener('submit', handleUploadDoc);
  await loadMemberProfile();
});

async function loadMemberProfile() {
  try {
    const res = await GbkApi.request('/api/members/' + currentMemberId);
    const m = res.data;

    document.getElementById('profRegNumber').textContent = m.registration_number;
    document.getElementById('profFullName').textContent = m.full_name;
    document.getElementById('profTypeAndJoin').textContent = m.membership_type + ' • Bergabung sejak ' + m.joined_date;
    document.getElementById('profNik').textContent = m.nik;

    const statusBadge = document.getElementById('profStatusBadge');
    statusBadge.textContent = m.status.toUpperCase();
    statusBadge.className = 'badge px-3 py-2 ' + (m.status === 'active' ? 'bg-success' : 'bg-secondary');

    document.getElementById('profBirth').textContent = m.birth_place + ', ' + m.birth_date;
    document.getElementById('profGender').textContent = m.gender;
    document.getElementById('profMarital').textContent = m.marital_status;
    document.getElementById('profDependents').textContent = m.dependents_count + ' orang';
    document.getElementById('profNationality').textContent = m.nationality;
    document.getElementById('profPhone').textContent = m.phone_whatsapp;
    document.getElementById('profEmail').textContent = m.email || '-';
    document.getElementById('profAddress').textContent = m.address;

    document.getElementById('profEducation').textContent = m.last_education || '-';
    document.getElementById('profProfession').textContent = m.profession || '-';
    document.getElementById('profInstitution').textContent = m.institution || '-';
    document.getElementById('profPosition').textContent = m.position || '-';
    document.getElementById('profBankName').textContent = m.bank_name || '-';
    document.getElementById('profBankNumber').textContent = m.bank_account_number || '-';
    document.getElementById('profBankHolder').textContent = (m.bank_account_holder || '-') + (m.bank_branch ? ' (' + m.bank_branch + ')' : '');
    document.getElementById('profNotes').textContent = m.special_notes || '-';

    // Muat Pas Foto 3x4 terlindungi via Blob URL
    const photoEl = document.getElementById('profPhoto');
    if (m.photo_path) {
      const pRes = await fetch('/api/members/' + m.id + '/photo', {
        headers: { Authorization: 'Bearer ' + GbkApi.getToken() },
      });
      if (pRes.ok) {
        photoEl.src = URL.createObjectURL(await pRes.blob());
      }
    } else {
      photoEl.src = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="160"><rect width="100%" height="100%" fill="#7b1113"/><text x="50%" y="52%" fill="#d4af37" font-family="sans-serif" font-size="16" font-weight="bold" text-anchor="middle">3x4</text></svg>');
    }

    // Render Dokumen Pendukung
    const docBody = document.getElementById('tbodyMemberDocs');
    if (!m.documents || !m.documents.length) {
      docBody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-3">Belum ada dokumen pendukung yang diunggah.</td></tr>';
    } else {
      docBody.innerHTML = m.documents.map((d) => {
        const sizeKb = Math.round((d.file_size || 0) / 1024) + ' KB';
        return '<tr>' +
          '<td><span class="badge bg-secondary">' + d.document_type + '</span></td>' +
          '<td class="fw-semibold">' + d.title + '</td>' +
          '<td>' + d.file_name + '</td>' +
          '<td>' + sizeKb + '</td>' +
          '<td class="text-end"><button class="btn btn-outline-primary btn-sm" onclick="downloadProtectedDoc(\'' + d.id + '\', \'' + d.file_name.replace(/'/g, '') + '\')"><i class="fa-solid fa-download me-1"></i>Unduh</button></td>' +
          '</tr>';
      }).join('');
    }

    // Render Riwayat Perubahan
    const histBody = document.getElementById('tbodyMemberHistory');
    const logs = res.history || [];
    if (!logs.length) {
      histBody.innerHTML = '<tr><td colspan="4" class="text-center text-muted py-3">Belum ada riwayat perubahan.</td></tr>';
    } else {
      histBody.innerHTML = logs.map((h) => '<tr>' +
        '<td><span class="badge" style="background:var(--gbk-maroon);">' + h.action + '</span></td>' +
        '<td>' + (h.description || '-') + '</td>' +
        '<td>' + (h.user ? h.user.full_name : 'Sistem') + '</td>' +
        '<td>' + new Date(h.createdAt).toLocaleString('id-ID') + '</td>' +
        '</tr>').join('');
    }
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal Memuat Profil', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

async function handleUploadDoc(e) {
  e.preventDefault();
  const fd = new FormData();
  fd.append('document_type', document.getElementById('docType').value);
  fd.append('title', document.getElementById('docTitle').value.trim());
  fd.append('document', document.getElementById('docFile').files[0]);

  try {
    const res = await GbkApi.request('/api/members/' + currentMemberId + '/documents', {
      method: 'POST',
      body: fd,
    });
    e.target.reset();
    Swal.fire({ icon: 'success', title: 'Berhasil', text: res.message, confirmButtonColor: '#7b1113' });
    await loadMemberProfile();
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal Mengunggah', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

async function downloadProtectedDoc(docId, fileName) {
  try {
    const res = await fetch('/api/members/' + currentMemberId + '/documents/' + docId + '/download', {
      headers: { Authorization: 'Bearer ' + GbkApi.getToken() },
    });
    if (!res.ok) throw new Error('Gagal mengunduh dokumen.');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Unduhan Gagal', text: err.message, confirmButtonColor: '#7b1113' });
  }
}
