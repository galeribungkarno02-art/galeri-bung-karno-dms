const XLSX = require('xlsx');
const { Op } = require('sequelize');
const {
  Member,
  Management,
  LetterIn,
  LetterOut,
  Activity,
  ActivityParticipant,
  Attendance,
  FinanceCategory,
  FinanceTransaction,
  AuditLog,
} = require('../models');

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  return forwarded ? String(forwarded).split(',')[0].trim() : req.ip || 'unknown';
}

function buildDateRangeFilter(fieldName, dateFrom, dateTo) {
  if (dateFrom && dateTo) return { [fieldName]: { [Op.between]: [dateFrom, dateTo] } };
  if (dateFrom) return { [fieldName]: { [Op.gte]: dateFrom } };
  if (dateTo) return { [fieldName]: { [Op.lte]: dateTo } };
  return {};
}

async function fetchReportDataset(reportType, dateFrom, dateTo, statusFilter) {
  switch (reportType) {
    case 'members': {
      const where = { ...buildDateRangeFilter('joined_date', dateFrom, dateTo) };
      if (statusFilter) where.status = statusFilter;
      const rows = await Member.findAll({ where, order: [['registration_number', 'ASC']] });
      return {
        title: 'LAPORAN DATA KEANGGOTAAN GALERI BUNG KARNO',
        summary: {
          total: rows.length,
          aktif: rows.filter((r) => r.status === 'active').length,
          nonaktif: rows.filter((r) => r.status !== 'active').length,
        },
        columns: ['No', 'No. Registrasi', 'Nama Lengkap', 'NIK', 'L/P', 'No. WhatsApp', 'Jenis Anggota', 'Tgl Bergabung', 'Status'],
        rows: rows.map((m, i) => [
          i + 1,
          m.registration_number,
          m.full_name,
          m.nik,
          m.gender,
          m.phone_whatsapp,
          m.membership_type,
          m.joined_date,
          m.status.toUpperCase(),
        ]),
      };
    }

    case 'management': {
      const where = {};
      if (statusFilter) where.status = statusFilter;
      const rows = await Management.findAll({ where, order: [['period', 'DESC'], ['createdAt', 'ASC']] });
      return {
        title: 'LAPORAN DATA PENGURUS ORGANISASI',
        summary: {
          total: rows.length,
          aktif: rows.filter((r) => r.status === 'active').length,
        },
        columns: ['No', 'Nama Lengkap', 'Jabatan', 'Bidang / Divisi', 'Periode', 'Telepon / WA', 'Email', 'Status'],
        rows: rows.map((m, i) => [
          i + 1,
          m.full_name,
          m.position_title,
          m.division || '-',
          m.period,
          m.phone || '-',
          m.email || '-',
          m.status.toUpperCase(),
        ]),
      };
    }

    case 'letters': {
      const [lettersIn, lettersOut] = await Promise.all([
        LetterIn.findAll({ where: buildDateRangeFilter('letter_date', dateFrom, dateTo), order: [['letter_date', 'DESC']] }),
        LetterOut.findAll({ where: buildDateRangeFilter('letter_date', dateFrom, dateTo), order: [['letter_date', 'DESC']] }),
      ]);

      const combined = [
        ...lettersIn.map((l) => ({
          jenis: 'SURAT MASUK',
          nomor: l.letter_number,
          tanggal: l.letter_date,
          pihak: 'Dari: ' + l.sender,
          perihal: l.subject,
          status: l.status.toUpperCase(),
        })),
        ...lettersOut.map((l) => ({
          jenis: 'SURAT KELUAR',
          nomor: l.letter_number,
          tanggal: l.letter_date,
          pihak: 'Kepada: ' + l.recipient,
          perihal: l.subject,
          status: l.status.toUpperCase(),
        })),
      ].sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal)));

      return {
        title: 'LAPORAN REKAPITULASI SURAT MASUK & SURAT KELUAR',
        summary: {
          totalSuratMasuk: lettersIn.length,
          totalSuratKeluar: lettersOut.length,
          totalKeseluruhan: combined.length,
        },
        columns: ['No', 'Jenis Surat', 'Nomor Surat', 'Tanggal', 'Pengirim / Tujuan', 'Perihal', 'Status'],
        rows: combined.map((c, i) => [i + 1, c.jenis, c.nomor, c.tanggal, c.pihak, c.perihal, c.status]),
      };
    }

    case 'activities': {
      const where = { ...buildDateRangeFilter('activity_date', dateFrom, dateTo) };
      if (statusFilter) where.status = statusFilter;
      const rows = await Activity.findAll({
        where,
        order: [['activity_date', 'DESC']],
        include: [
          {
            model: ActivityParticipant,
            as: 'participants',
            include: [{ model: Attendance, as: 'attendanceRecord' }],
          },
        ],
      });

      return {
        title: 'LAPORAN KEGIATAN, AGENDA & REKAP KEHADIRAN',
        summary: {
          totalKegiatan: rows.length,
          selesai: rows.filter((r) => r.status === 'selesai').length,
        },
        columns: ['No', 'Kode Kegiatan', 'Nama Kegiatan', 'Tanggal', 'Lokasi', 'Penanggung Jawab', 'Peserta / Hadir', 'Status'],
        rows: rows.map((a, i) => {
          const totalP = a.participants ? a.participants.length : 0;
          const totalH = a.participants
            ? a.participants.filter((p) => p.attendanceRecord && p.attendanceRecord.attendance_status === 'hadir').length
            : 0;
          return [
            i + 1,
            a.activity_code,
            a.title,
            a.activity_date,
            a.location,
            a.person_in_charge,
            totalH + ' / ' + totalP + ' Hadir',
            a.status.toUpperCase(),
          ];
        }),
      };
    }

    case 'finance':
    default: {
      const where = { ...buildDateRangeFilter('transaction_date', dateFrom, dateTo) };
      if (statusFilter && ['income', 'expense'].includes(statusFilter)) where.type = statusFilter;
      const rows = await FinanceTransaction.findAll({
        where,
        order: [['transaction_date', 'ASC'], ['createdAt', 'ASC']],
        include: [{ model: FinanceCategory, as: 'category', attributes: ['name'] }],
      });

      let runningBalance = 0;
      let totalIn = 0;
      let totalOut = 0;

      const mappedRows = rows.map((tx, i) => {
        const inc = Number(tx.income || 0);
        const exp = Number(tx.expense || 0);
        totalIn += inc;
        totalOut += exp;
        runningBalance += inc - exp;
        return [
          i + 1,
          tx.transaction_code,
          tx.transaction_date,
          tx.category ? tx.category.name : '-',
          tx.title,
          tx.payment_method,
          inc,
          exp,
          runningBalance,
        ];
      });

      return {
        title: 'LAPORAN KEUANGAN & BUKU KAS ORGANISASI',
        summary: {
          totalPemasukan: totalIn,
          totalPengeluaran: totalOut,
          saldoPeriode: totalIn - totalOut,
        },
        columns: ['No', 'Kode Transaksi', 'Tanggal', 'Kategori', 'Uraian Transaksi', 'Metode', 'Pemasukan (Rp)', 'Pengeluaran (Rp)', 'Saldo (Rp)'],
        rows: mappedRows,
      };
    }
  }
}

/**
 * GET /api/reports/data?type=members|management|letters|activities|finance
 */
async function getReportData(req, res, next) {
  try {
    const type = String(req.query.type || 'members').trim();
    const dateFrom = String(req.query.date_from || '').trim();
    const dateTo = String(req.query.date_to || '').trim();
    const status = String(req.query.status || '').trim();

    const report = await fetchReportDataset(type, dateFrom, dateTo, status);

    return res.status(200).json({
      success: true,
      reportType: type,
      period: { dateFrom: dateFrom || 'Awal', dateTo: dateTo || 'Sekarang' },
      generatedAt: new Date().toISOString(),
      ...report,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/reports/export/excel?type=... (Ekspor 1 Modul atau Semua Modul Multi-Sheet)
 */
async function exportReportExcel(req, res, next) {
  try {
    const type = String(req.query.type || 'all').trim();
    const dateFrom = String(req.query.date_from || '').trim();
    const dateTo = String(req.query.date_to || '').trim();
    const status = String(req.query.status || '').trim();

    const wb = XLSX.utils.book_new();
    const typesToExport = type === 'all'
      ? ['members', 'management', 'letters', 'activities', 'finance']
      : [type];

    const sheetLabels = {
      members: 'Laporan Anggota',
      management: 'Laporan Pengurus',
      letters: 'Laporan Persuratan',
      activities: 'Laporan Kegiatan',
      finance: 'Laporan Keuangan',
    };

    for (const t of typesToExport) {
      const ds = await fetchReportDataset(t, dateFrom, dateTo, type === 'all' ? '' : status);
      const aoa = [
        ['SOEKARNO CENTRE & GALERI BUNG KARNO'],
        [ds.title],
        ['Periode: ' + (dateFrom || 'Awal') + ' s/d ' + (dateTo || 'Sekarang')],
        [],
        ds.columns,
        ...ds.rows,
      ];
      const ws = XLSX.utils.aoa_to_sheet(aoa);
      XLSX.utils.book_append_sheet(wb, ws, sheetLabels[t] || t);
    }

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    await AuditLog.create({
      user_id: req.user.id,
      action: 'EXPORT_OFFICIAL_REPORT',
      module: 'reports',
      description: 'Mengekspor laporan Excel tipe: ' + type,
      ip_address: getClientIp(req),
    });

    const filename = 'Laporan_GBK_' + type.toUpperCase() + '_' + new Date().toISOString().slice(0, 10) + '.xlsx';
    res.setHeader('Content-Disposition', 'attachment; filename="' + filename + '"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    return res.send(buffer);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getReportData,
  exportReportExcel,
};
