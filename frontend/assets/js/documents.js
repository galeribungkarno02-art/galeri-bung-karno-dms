document.addEventListener('DOMContentLoaded', async () => {
  const user = await initGbkLayout('documents', 'Arsip Digital (DMS)', ['Administrasi', 'Arsip Digital']);
  if (!user) return;

  document.getElementById('btnFilterDocs').addEventListener('click', loadArchiveDocuments);
  document.getElementById('docSearchInput').addEventListener('keyup', (e) => {
    if (e.key === 'Enter') loadArchiveDocuments();
  });
  document.getElementById('formUploadArchive').addEventListener('submit', handleUploadArchive);

  await loadArchiveDocuments();
});

async function loadArchiveDocuments() {
  const tbody = document.getElementById('tbodyArchiveDocs');
  const qs = new URLSearchParams({
    search: document.getElementById('docSearchInput').value.trim(),
    category: document.getElementById('docCategoryFilter').value,
  });

  try {
    const res = await GbkApi.request('/api/administration/documents?' + qs.toString());
    const rows = res.data || [];

    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4 text-muted">Belum ada dokumen di Arsip Digital.</td></tr>';
      return;
    }

    const accessMap = {
      admin_only: '<span class="badge bg-danger">Admin Only</span>',
      staff_only: '<span class="badge bg-warning text-dark">Staf & Pengurus</span>',
      public_internal: '<span class="badge bg-success">Internal Umum</span>',
    };

    tbody.innerHTML = rows.map((d) => {
      const sizeKb = Math.max(1, Math.round((d.file_size || 0) / 1024)) + ' KB';
      return '<tr>' +
        '<td class="fw-bold" style="color:var(--gbk-maroon);">' + d.document_code + '</td>' +
        '<td><div class="fw-semibold">' + d.title + '</div><small class="text-muted">' + d.file_name + '</small></td>' +
        '<td><span class="badge bg-secondary">' + d.category + '</span></td>' +
        '<td>' + (accessMap[d.access_level] || d.access_level) + '</td>' +
        '<td>' + sizeKb + '</td>' +
        '<td>' + (d.uploader ? d.uploader.full_name : '-') + '</td>' +
        '<td class="text-end text-nowrap">' +
          '<button class="btn btn-outline-dark btn-sm me-1" onclick="openProtectedArchive(\'' + d.id + '\', \'' + d.file_name.replace(/'/g, '') + '\', \'preview\')" title="Pratinjau"><i class="fa-solid fa-eye"></i></button>' +
          '<button class="btn btn-outline-primary btn-sm me-1" onclick="openProtectedArchive(\'' + d.id + '\', \'' + d.file_name.replace(/'/g, '') + '\', \'download\')" title="Unduh"><i class="fa-solid fa-download"></i></button>' +
          '<button class="btn btn-outline-danger btn-sm" onclick="deleteArchiveDoc(\'' + d.id + '\', \'' + d.title.replace(/'/g, '') + '\')" title="Hapus"><i class="fa-solid fa-trash"></i></button>' +
        '</td>' +
        '</tr>';
    }).join('');
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center text-danger py-4">' + err.message + '</td></tr>';
  }
}

async function handleUploadArchive(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  try {
    const res = await GbkApi.request('/api/administration/documents', {
      method: 'POST',
      body: fd,
    });
    bootstrap.Modal.getInstance(document.getElementById('modalUploadDoc'))?.hide();
    e.target.reset();
    Swal.fire({ icon: 'success', title: 'Berhasil Diarsipkan', text: res.message, confirmButtonColor: '#7b1113' });
    await loadArchiveDocuments();
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal Mengunggah', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

async function openProtectedArchive(id, fileName, mode) {
  try {
    const res = await fetch('/api/administration/documents/' + id + '/file?mode=' + mode, {
      headers: { Authorization: 'Bearer ' + GbkApi.getToken() },
    });
    if (!res.ok) throw new Error('Akses dokumen ditolak atau file tidak ditemukan.');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    if (mode === 'preview') {
      window.open(url, '_blank');
    } else {
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
    }
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal Membuka Dokumen', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

async function deleteArchiveDoc(id, title) {
  const confirm = await Swal.fire({
    title: 'Hapus Dokumen Arsip?',
    text: 'Dokumen "' + title + '" akan dihapus permanen dari penyimpanan.',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#7b1113',
    cancelButtonText: 'Batal',
    confirmButtonText: 'Ya, Hapus',
  });
  if (!confirm.isConfirmed) return;
  try {
    const res = await GbkApi.request('/api/administration/documents/' + id, { method: 'DELETE' });
    Swal.fire({ icon: 'success', title: 'Terhapus', text: res.message, confirmButtonColor: '#7b1113' });
    await loadArchiveDocuments();
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal', text: err.message, confirmButtonColor: '#7b1113' });
  }
}
