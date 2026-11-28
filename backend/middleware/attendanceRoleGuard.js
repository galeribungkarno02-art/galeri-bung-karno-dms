// Middleware Matriks Hak Akses Modul Absensi 24 Jam GBK-DMS
function allowAttendanceRoles(...allowedRoles) {
  return (req, res, next) => {
    const user = req.user || {};
    const rawRole = String(user.role || user.member_type || user.jabatan || 'anggota').toLowerCase();

    let normalizedRole = 'anggota';
    if (/(super|pimpinan|presiden|ketua)/.test(rawRole)) {
      normalizedRole = 'super_admin';
    } else if (/(admin|sekretariat|operator|pengurus)/.test(rawRole)) {
      normalizedRole = 'admin';
    } else if (/(piket|pos|petugas|keamanan)/.test(rawRole)) {
      normalizedRole = 'petugas_piket';
    }

    if (allowedRoles.includes(normalizedRole) || allowedRoles.includes('*')) {
      req.attendanceRole = normalizedRole;
      return next();
    }

    return res.status(403).json({
      success: false,
      message: 'Akses ditolak: Role Anda (' + normalizedRole + ') tidak memiliki izin pada fitur Absensi 24 Jam ini.'
    });
  };
}

module.exports = { allowAttendanceRoles };
