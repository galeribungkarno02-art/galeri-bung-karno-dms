let modalActInst = null;
let modalPartInst = null;
let modalRepInst = null;
let cachedActivities = [];
let selectedActivityDetail = null;
let calendarCursor = new Date();

document.addEventListener('DOMContentLoaded', async () => {
  const user = await initGbkLayout('activities', 'Kegiatan, Kalender & Kehadiran', ['Kegiatan & Keuangan', 'Kegiatan dan Agenda']);
  if (!user) return;

  modalActInst = new bootstrap.Modal(document.getElementById('modalActivityForm'));
  modalPartInst = new bootstrap.Modal(document.getElementById('modalAddParticipant'));
  modalRepInst = new bootstrap.Modal(document.getElementById('modalActivityReport'));

  if (new URLSearchParams(window.location.search).get('tab') === 'participants') {
    bootstrap.Tab.getOrCreateInstance(document.querySelector('[data-bs-target="#tabParticipantsAttendance"]')).show();
  }

  document.getElementById('btnOpenAddActivity').addEventListener('click', () => {
    document.getElementById('formActivity').reset();
    document.getElementById('actId').value = '';
    document.getElementById('a_activity_date').value = new Date().toISOString().slice(0, 10);
    document.getElementById('a_person_in_charge').value = user.full_name;
    document.getElementById('modalActTitle').textContent = 'Tambah Kegiatan Baru';
    modalActInst.show();
  });

  document.getElementById('btnFilterAct').addEventListener('click', loadActivities);
  document.getElementById('formActivity').addEventListener('submit', handleSaveActivity);

  document.getElementById('btnPrevMonth').addEventListener('click', () => {
    calendarCursor.setMonth(calendarCursor.getMonth() - 1);
    renderMonthlyCalendar();
  });
  document.getElementById('btnNextMonth').addEventListener('click', () => {
    calendarCursor.setMonth(calendarCursor.getMonth() + 1);
    renderMonthlyCalendar();
  });

  document.getElementById('selectActivityForAttendance').addEventListener('change', (e) => {
    const id = e.target.value;
    document.getElementById('btnOpenRegisterParticipant').disabled = !id;
    document.getElementById('btnOpenActivityReport').disabled = !id;
    if (id) loadActivityParticipants(id);
  });

  document.getElementById('btnOpenRegisterParticipant').addEventListener('click', () => {
    document.getElementById('formAddParticipant').reset();
    modalPartInst.show();
  });

  document.getElementById('p_member_id').addEventListener('change', (e) => {
    const opt = e.target.options[e.target.selectedIndex];
    if (opt && opt.dataset.name) {
      document.getElementById('p_participant_name').value = opt.dataset.name;
      if (opt.dataset.phone) document.getElementById('p_phone').value = opt.dataset.phone;
    }
  });

  document.getElementById('formAddParticipant').addEventListener('submit', handleAddParticipant);
  document.getElementById('btnOpenActivityReport').addEventListener('click', openActivityReportModal);
  document.getElementById('btnDownloadActReportPdf').addEventListener('click', downloadActivityReportPdf);

  await loadMembersDropdownForParticipants();
  await loadActivities();
});

async function loadMembersDropdownForParticipants() {
  const sel = document.getElementById('p_member_id');
  try {
    const res = await GbkApi.request('/api/members?limit=100');
    const members = res.data || [];
    sel.innerHTML = '<option value="">-- Peserta Umum / Non-Anggota --</option>' +
      members.map((m) => '<option value="' + m.id + '" data-name="' + m.full_name.replace(/"/g, '') + '" data-phone="' + (m.phone_whatsapp || '') + '">' + m.registration_number + ' – ' + m.full_name + '</option>').join('');
  } catch (_) {}
}

async function loadActivities() {
  const tbody = document.getElementById('tbodyActivities');
  const qs = new URLSearchParams({
    search: document.getElementById('actSearchInput').value.trim(),
    status: document.getElementById('actStatusFilter').value,
  });

  try {
    const res = await GbkApi.request('/api/activities?' + qs.toString());
    cachedActivities = res.data || [];

    // Isi dropdown kegiatan pada tab Peserta & Kehadiran
    const actSel = document.getElementById('selectActivityForAttendance');
    const prevSelected = actSel.value;
    actSel.innerHTML = '<option value="">-- Pilih Agenda Kegiatan --</option>' +
      cachedActivities.map((a) => '<option value="' + a.id + '">' + a.activity_code + ' – ' + a.title + ' (' + a.activity_date + ')</option>').join('');

    if (prevSelected && cachedActivities.some((a) => a.id === prevSelected)) {
      actSel.value = prevSelected;
    } else if (cachedActivities.length > 0) {
      actSel.value = cachedActivities[0].id;
      document.getElementById('btnOpenRegisterParticipant').disabled = false;
      document.getElementById('btnOpenActivityReport').disabled = false;
      await loadActivityParticipants(cachedActivities[0].id);
    }

    if (!cachedActivities.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="text-center py-4 text-muted">Belum ada agenda kegiatan terdaftar.</td></tr>';
    } else {
      tbody.innerHTML = cachedActivities.map((a) => {
        const badgeMap = {
          rencana: 'bg-primary',
          berlangsung: 'bg-warning text-dark',
          selesai: 'bg-success',
          dibatalkan: 'bg-danger',
        };
        return '<tr>' +
          '<td class="fw-bold" style="color:var(--gbk-maroon);">' + a.activity_code + '</td>' +
          '<td><div class="fw-semibold">' + a.title + '</div><small class="text-muted">' + a.category + '</small></td>' +
          '<td><div>' + a.activity_date + '</div><small class="text-muted">' + (a.start_time || '--:--') + ' - ' + (a.end_time || '--:--') + '</small></td>' +
          '<td>' + a.location + '</td>' +
          '<td>' + a.person_in_charge + '</td>' +
          '<td><span class="badge bg-dark">' + a.totalPresent + ' / ' + a.totalParticipants + ' Hadir</span></td>' +
          '<td><span class="badge ' + (badgeMap[a.status] || 'bg-secondary') + ' text-uppercase">' + a.status + '</span></td>' +
          '<td class="text-end text-nowrap">' +
            '<button class="btn btn-outline-success btn-sm me-1" onclick="jumpToAttendance(\'' + a.id + '\')" title="Peserta & Absensi"><i class="fa-solid fa-clipboard-check"></i></button>' +
            '<button class="btn btn-outline-primary btn-sm me-1" onclick="editActivity(\'' + a.id + '\')" title="Edit"><i class="fa-solid fa-pen"></i></button>' +
            '<button class="btn btn-outline-danger btn-sm" onclick="deleteActivity(\'' + a.id + '\', \'' + a.title.replace(/'/g, '') + '\')" title="Hapus"><i class="fa-solid fa-trash"></i></button>' +
          '</td>' +
          '</tr>';
      }).join('');
    }

    renderMonthlyCalendar();
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="8" class="text-center text-danger py-4">' + err.message + '</td></tr>';
  }
}

function renderMonthlyCalendar() {
  const year = calendarCursor.getFullYear();
  const month = calendarCursor.getMonth();
  const monthNames = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  document.getElementById('calendarMonthLabel').textContent = monthNames[month] + ' ' + year;

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const grid = document.getElementById('calendarDaysGrid');

  let html = '';
  for (let i = 0; i < firstDay; i++) {
    html += '<div class="cal-cell empty"></div>';
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = year + '-' + String(month + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
    const dayEvents = cachedActivities.filter((a) => a.activity_date === dateStr);
    const pills = dayEvents.map((ev) => '<span class="cal-event-pill" onclick="jumpToAttendance(\'' + ev.id + '\')" title="' + ev.title + '">' + ev.title + '</span>').join('');
    html += '<div class="cal-cell"><div class="fw-bold">' + day + '</div>' + pills + '</div>';
  }

  grid.innerHTML = html;
}

async function jumpToAttendance(activityId) {
  const actSel = document.getElementById('selectActivityForAttendance');
  actSel.value = activityId;
  document.getElementById('btnOpenRegisterParticipant').disabled = false;
  document.getElementById('btnOpenActivityReport').disabled = false;
  bootstrap.Tab.getOrCreateInstance(document.querySelector('[data-bs-target="#tabParticipantsAttendance"]')).show();
  await loadActivityParticipants(activityId);
}

function editActivity(id) {
  const item = cachedActivities.find((x) => x.id === id);
  if (!item) return;
  document.getElementById('actId').value = item.id;
  document.getElementById('modalActTitle').textContent = 'Edit Kegiatan – ' + item.activity_code;
  document.getElementById('a_title').value = item.title;
  document.getElementById('a_category').value = item.category;
  document.getElementById('a_activity_date').value = item.activity_date;
  document.getElementById('a_start_time').value = item.start_time || '';
  document.getElementById('a_end_time').value = item.end_time || '';
  document.getElementById('a_location').value = item.location;
  document.getElementById('a_person_in_charge').value = item.person_in_charge;
  document.getElementById('a_status').value = item.status;
  document.getElementById('a_description').value = item.description || '';
  modalActInst.show();
}

async function handleSaveActivity(e) {
  e.preventDefault();
  const id = document.getElementById('actId').value;
  const fd = new FormData(e.target);
  try {
    const res = await GbkApi.request(id ? '/api/activities/' + id : '/api/activities', {
      method: id ? 'PUT' : 'POST',
      body: fd,
    });
    modalActInst.hide();
    Swal.fire({ icon: 'success', title: 'Berhasil', text: res.message, confirmButtonColor: '#7b1113' });
    await loadActivities();
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

async function deleteActivity(id, title) {
  const confirm = await Swal.fire({
    title: 'Hapus Agenda Kegiatan?',
    text: 'Kegiatan "' + title + '" beserta peserta dan absensinya akan dihapus.',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#7b1113',
    cancelButtonText: 'Batal',
    confirmButtonText: 'Ya, Hapus',
  });
  if (!confirm.isConfirmed) return;
  try {
    const res = await GbkApi.request('/api/activities/' + id, { method: 'DELETE' });
    Swal.fire({ icon: 'success', title: 'Terhapus', text: res.message, confirmButtonColor: '#7b1113' });
    await loadActivities();
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

async function loadActivityParticipants(activityId) {
  const tbody = document.getElementById('tbodyParticipants');
  try {
    const res = await GbkApi.request('/api/activities/' + activityId);
    selectedActivityDetail = res.data;
    const list = res.data.participants || [];

    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4 text-muted">Belum ada peserta terdaftar pada kegiatan ini.</td></tr>';
      return;
    }

    tbody.innerHTML = list.map((p) => {
      const att = p.attendanceRecord;
      const status = att ? att.attendance_status : '';
      const checkInStr = att && att.check_in_time ? new Date(att.check_in_time).toLocaleTimeString('id-ID') : '-';
      return '<tr>' +
        '<td class="fw-semibold">' + p.participant_name + (p.member ? '<div class="small text-muted">' + p.member.registration_number + '</div>' : '') + '</td>' +
        '<td>' + (p.participant_role || 'Peserta') + '</td>' +
        '<td>' + (p.institution || '-') + '</td>' +
        '<td>' + (p.phone || '-') + '</td>' +
        '<td>' +
          '<select class="form-select form-select-sm w-auto" onchange="markAttendance(\'' + activityId + '\', \'' + p.id + '\', this.value)">' +
            '<option value=""' + (!status ? ' selected' : '') + '>-- Belum Dicatat --</option>' +
            '<option value="hadir"' + (status === 'hadir' ? ' selected' : '') + '>Hadir</option>' +
            '<option value="izin"' + (status === 'izin' ? ' selected' : '') + '>Izin</option>' +
            '<option value="sakit"' + (status === 'sakit' ? ' selected' : '') + '>Sakit</option>' +
            '<option value="alpha"' + (status === 'alpha' ? ' selected' : '') + '>Alpha</option>' +
          '</select>' +
        '</td>' +
        '<td>' + checkInStr + '</td>' +
        '<td class="text-end">' +
          '<button class="btn btn-outline-danger btn-sm" onclick="removeParticipant(\'' + activityId + '\', \'' + p.id + '\')" title="Hapus Peserta"><i class="fa-solid fa-trash"></i></button>' +
        '</td>' +
        '</tr>';
    }).join('');
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center text-danger py-4">' + err.message + '</td></tr>';
  }
}

async function handleAddParticipant(e) {
  e.preventDefault();
  const activityId = document.getElementById('selectActivityForAttendance').value;
  if (!activityId) return;

  try {
    const res = await GbkApi.request('/api/activities/' + activityId + '/participants', {
      method: 'POST',
      body: JSON.stringify({
        member_id: document.getElementById('p_member_id').value || null,
        participant_name: document.getElementById('p_participant_name').value.trim(),
        participant_role: document.getElementById('p_participant_role').value.trim(),
        phone: document.getElementById('p_phone').value.trim(),
        institution: document.getElementById('p_institution').value.trim(),
      }),
    });
    modalPartInst.hide();
    Swal.fire({ icon: 'success', title: 'Terdaftar', text: res.message, confirmButtonColor: '#7b1113' });
    await loadActivityParticipants(activityId);
    await loadActivities();
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

async function markAttendance(activityId, participantId, status) {
  if (!status) return;
  try {
    await GbkApi.request('/api/activities/' + activityId + '/attendance', {
      method: 'POST',
      body: JSON.stringify({ participant_id: participantId, attendance_status: status }),
    });
    await loadActivityParticipants(activityId);
    await loadActivities();
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal Mencatat Absensi', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

async function removeParticipant(activityId, participantId) {
  try {
    await GbkApi.request('/api/activities/' + activityId + '/participants/' + participantId, { method: 'DELETE' });
    await loadActivityParticipants(activityId);
    await loadActivities();
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal', text: err.message, confirmButtonColor: '#7b1113' });
  }
}

async function openActivityReportModal() {
  if (!selectedActivityDetail) return;
  const a = selectedActivityDetail;
  const participants = a.participants || [];
  const hadirCount = participants.filter((p) => p.attendanceRecord && p.attendanceRecord.attendance_status === 'hadir').length;

  let photoHtml = '';
  if (a.documentation_photo) {
    const pRes = await fetch('/api/activities/' + a.id + '/photo', {
      headers: { Authorization: 'Bearer ' + GbkApi.getToken() },
    });
    if (pRes.ok) {
      const url = URL.createObjectURL(await pRes.blob());
      photoHtml = '<div style="margin-top:14px;"><strong>Dokumentasi Kegiatan:</strong><br/><img src="' + url + '" style="max-width:340px;max-height:220px;border:1px solid #999;margin-top:6px;" /></div>';
    }
  }

  const rowsHtml = participants.length
    ? participants.map((p, idx) => {
        const st = p.attendanceRecord ? p.attendanceRecord.attendance_status.toUpperCase() : 'BELUM DICATAT';
        return '<tr>' +
          '<td style="border:1px solid #333;padding:5px;text-align:center;">' + (idx + 1) + '</td>' +
          '<td style="border:1px solid #333;padding:5px;">' + p.participant_name + '</td>' +
          '<td style="border:1px solid #333;padding:5px;">' + (p.participant_role || 'Peserta') + '</td>' +
          '<td style="border:1px solid #333;padding:5px;">' + (p.institution || '-') + '</td>' +
          '<td style="border:1px solid #333;padding:5px;text-align:center;font-weight:bold;">' + st + '</td>' +
          '</tr>';
      }).join('')
    : '<tr><td colspan="5" style="border:1px solid #333;padding:8px;text-align:center;">Tidak ada data peserta.</td></tr>';

  document.getElementById('activityReportPrintArea').innerHTML =
    '<div style="text-align:center;border-bottom:3px double #7b1113;padding-bottom:8px;margin-bottom:14px;">' +
      '<h3 style="margin:0;color:#7b1113;">SOEKARNO CENTRE &amp; GALERI BUNG KARNO</h3>' +
      '<div style="font-size:10pt;">LAPORAN PELAKSANAAN KEGIATAN &amp; DAFTAR KEHADIRAN PESERTA</div>' +
    '</div>' +
    '<table style="width:100%;font-size:10.5pt;margin-bottom:12px;">' +
      '<tr><td width="28%"><strong>Kode Kegiatan</strong></td><td>: ' + a.activity_code + '</td></tr>' +
      '<tr><td><strong>Nama Kegiatan</strong></td><td>: ' + a.title + '</td></tr>' +
      '<tr><td><strong>Tanggal &amp; Waktu</strong></td><td>: ' + a.activity_date + ' (' + (a.start_time || '-') + ' s/d ' + (a.end_time || '-') + ')</td></tr>' +
      '<tr><td><strong>Lokasi</strong></td><td>: ' + a.location + '</td></tr>' +
      '<tr><td><strong>Penanggung Jawab</strong></td><td>: ' + a.person_in_charge + '</td></tr>' +
      '<tr><td><strong>Rekap Kehadiran</strong></td><td>: ' + hadirCount + ' Hadir dari ' + participants.length + ' Peserta Terdaftar</td></tr>' +
    '</table>' +
    '<div style="font-size:10.5pt;margin-bottom:12px;"><strong>Uraian Kegiatan:</strong><br/>' + (a.description || '-') + '</div>' +
    '<table style="width:100%;border-collapse:collapse;font-size:10pt;">' +
      '<thead><tr style="background:#f1f5f9;">' +
        '<th style="border:1px solid #333;padding:5px;width:40px;">No</th>' +
        '<th style="border:1px solid #333;padding:5px;">Nama Peserta</th>' +
        '<th style="border:1px solid #333;padding:5px;">Peran</th>' +
        '<th style="border:1px solid #333;padding:5px;">Instansi</th>' +
        '<th style="border:1px solid #333;padding:5px;">Status Kehadiran</th>' +
      '</tr></thead>' +
      '<tbody>' + rowsHtml + '</tbody>' +
    '</table>' +
    photoHtml;

  modalRepInst.show();
}

function downloadActivityReportPdf() {
  const el = document.getElementById('activityReportPrintArea');
  const code = selectedActivityDetail ? selectedActivityDetail.activity_code : 'Laporan_Kegiatan';
  html2pdf().set({
    margin: 8,
    filename: 'Laporan_' + code + '.pdf',
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2 },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
  }).from(el).save();
}
