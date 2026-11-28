let nodeModalInstance = null;
let flatStructureNodes = [];

document.addEventListener('DOMContentLoaded', async () => {
  const user = await initGbkLayout('organization', 'Struktur Organisasi', ['Organisasi', 'Struktur Organisasi']);
  if (!user) return;

  nodeModalInstance = new bootstrap.Modal(document.getElementById('modalOrgNode'));

  document.getElementById('btnOpenAddNode').addEventListener('click', () => openNodeModal(null));
  document.getElementById('orgPeriodFilter').addEventListener('change', loadOrganizationChart);
  document.getElementById('formOrgNode').addEventListener('submit', handleNodeSubmit);

  await loadOfficialsForNodeDropdown();
  await loadOrganizationChart();
});

async function loadOfficialsForNodeDropdown() {
  const select = document.getElementById('n_management_id');
  try {
    const res = await GbkApi.request('/api/organization/management');
    const list = res.data || [];
    select.innerHTML = '<option value="">-- Kosong / Belum Ditunjuk --</option>' +
      list.map((m) => '<option value="' + m.id + '">' + m.full_name + ' (' + m.position_title + ' - ' + m.period + ')</option>').join('');
  } catch (_) {}
}

function populateParentDropdown(excludeId = null) {
  const select = document.getElementById('n_parent_id');
  select.innerHTML = '<option value="">-- Puncak Tertinggi (Root / Ketua Umum) --</option>' +
    flatStructureNodes
      .filter((n) => n.id !== excludeId)
      .map((n) => '<option value="' + n.id + '">' + n.position_name + (n.official ? ' – ' + n.official.full_name : '') + ' (' + n.period + ')</option>')
      .join('');
}

function openNodeModal(nodeId = null) {
  document.getElementById('formOrgNode').reset();
  populateParentDropdown(nodeId);

  if (!nodeId) {
    document.getElementById('nodeId').value = '';
    document.getElementById('n_period').value = document.getElementById('orgPeriodFilter').value || '2026-2031';
    document.getElementById('modalOrgNodeTitle').innerHTML = '<i class="fa-solid fa-plus me-2"></i>Tambah Jabatan Struktur Organisasi';
  } else {
    const node = flatStructureNodes.find((n) => n.id === nodeId);
    if (!node) return;
    document.getElementById('nodeId').value = node.id;
    document.getElementById('modalOrgNodeTitle').innerHTML = '<i class="fa-solid fa-pen-to-square me-2"></i>Edit Jabatan Struktur';
    document.getElementById('n_position_name').value = node.position_name || '';
    document.getElementById('n_parent_id').value = node.parent_id || '';
    document.getElementById('n_management_id').value = node.management_id || '';
    document.getElementById('n_department').value = node.department || '';
    document.getElementById('n_period').value = node.period || '';
    document.getElementById('n_level_order').value = node.level_order || 1;
    document.getElementById('n_sort_order').value = node.sort_order || 1;
  }

  nodeModalInstance.show();
}

function renderTreeHtml(nodes) {
  if (!nodes || !nodes.length) return '';
  let html = '<ul>';
  nodes.forEach((node) => {
    const personName = node.official ? node.official.full_name : '<span class="text-muted fst-italic">Belum Ditunjuk</span>';
    const deptHtml = node.department ? '<div class="org-node-dept">' + node.department + '</div>' : '';

    html += '<li>' +
      '<div class="org-node-card">' +
        deptHtml +
        '<div class="org-node-role">' + node.position_name + '</div>' +
        '<div class="org-node-person">' + personName + '</div>' +
        '<div class="org-node-actions">' +
          '<button class="btn btn-outline-primary btn-sm py-0 px-2" onclick="openNodeModal(\'' + node.id + '\')" title="Edit"><i class="fa-solid fa-pen"></i></button>' +
          '<button class="btn btn-outline-danger btn-sm py-0 px-2" onclick="deleteNodeItem(\'' + node.id + '\', \'' + node.position_name.replace(/'/g, '') + '\')" title="Hapus"><i class="fa-solid fa-trash"></i></button>' +
        '</div>' +
      '</div>' +
      renderTreeHtml(node.children) +
    '</li>';
  });
  html += '</ul>';
  return html;
}

async function loadOrganizationChart() {
  const canvas = document.getElementById('orgHierarchyCanvas');
  const periodFilter = document.getElementById('orgPeriodFilter');
  const selectedPeriod = periodFilter.value;

  try {
    const res = await GbkApi.request('/api/organization/structure?period=' + encodeURIComponent(selectedPeriod));
    flatStructureNodes = res.flat || [];

    if (res.periods && res.periods.length) {
      periodFilter.innerHTML = '<option value="">Semua Periode</option>' +
        res.periods.map((p) => '<option value="' + p + '"' + (p === selectedPeriod ? ' selected' : '') + '>' + p + '</option>').join('');
    }

    document.getElementById('orgPeriodSubtitle').textContent = selectedPeriod ? 'Periode Kepengurusan: ' + selectedPeriod : 'Seluruh Periode Terdaftar';

    if (!res.tree || !res.tree.length) {
      canvas.innerHTML = '<div class="text-center text-muted py-5">' +
        '<i class="fa-solid fa-sitemap fa-2x mb-2 text-warning"></i>' +
        '<div>Belum ada simpul struktur organisasi. Klik <strong>Tambah Jabatan Struktur</strong> untuk mulai menyusun hierarki (Ketua Umum, Sekretaris, Bendahara, Bidang).</div>' +
        '</div>';
      return;
    }

    canvas.innerHTML = renderTreeHtml(res.tree);
  } catch (err) {
    canvas.innerHTML = '<div class="alert alert-danger small">' + err.message + '</div>';
  }
}

async function handleNodeSubmit(e) {
  e.preventDefault();
  const id = document.getElementById('nodeId').value;
  const payload = {
    position_name: document.getElementById('n_position_name').value.trim(),
    parent_id: document.getElementById('n_parent_id').value || null,
    management_id: document.getElementById('n_management_id').value || null,
    department: document.getElementById('n_department').value.trim() || null,
    period: document.getElementById('n_period').value.trim(),
    level_order: parseInt(document.getElementById('n_level_order').value, 10) || 1,
    sort_order: parseInt(document.getElementById('n_sort_order').value, 10) || 1,
  };

  try {
    const res = await GbkApi.request(id ? '/api/organization/structure/' + id : '/api/organization/structure', {
      method: id ? 'PUT' : 'POST',
      body: JSON.stringify(payload),
    });
    nodeModalInstance.hide();
    Swal.fire({ icon: 'success', title: 'Berhasil', text: res.message, confirmButtonColor: '#7b1113' });
    await loadOrganizationChart();
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

async function deleteNodeItem(id, name) {
  const confirm = await Swal.fire({
    title: 'Hapus Jabatan Struktur?',
    text: 'Posisi "' + name + '" akan dihapus dari bagan struktur organisasi.',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#7b1113',
    cancelButtonText: 'Batal',
    confirmButtonText: 'Ya, Hapus',
  });
  if (!confirm.isConfirmed) return;

  try {
    const res = await GbkApi.request('/api/organization/structure/' + id, { method: 'DELETE' });
    Swal.fire({ icon: 'success', title: 'Terhapus', text: res.message, confirmButtonColor: '#7b1113' });
    await loadOrganizationChart();
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal', text: err.message, confirmButtonColor: '#7b1113' });
  }
}
