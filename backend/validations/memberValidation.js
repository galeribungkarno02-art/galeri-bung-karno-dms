const { body, validationResult } = require('express-validator');

function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({
      success: false,
      message: 'Validasi data anggota gagal: ' + errors.array()[0].msg,
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  return next();
}

const validateMemberPayload = [
  body('full_name').trim().notEmpty().withMessage('Nama lengkap wajib diisi.'),
  body('nik')
    .trim()
    .matches(/^\d{16}$/)
    .withMessage('NIK wajib terdiri dari tepat 16 digit angka.'),
  body('gender')
    .isIn(['Laki-laki', 'Perempuan'])
    .withMessage('Jenis kelamin harus Laki-laki atau Perempuan.'),
  body('birth_place').trim().notEmpty().withMessage('Tempat lahir wajib diisi.'),
  body('birth_date').isISO8601().withMessage('Format tanggal lahir tidak valid.'),
  body('address').trim().notEmpty().withMessage('Alamat lengkap wajib diisi.'),
  body('phone_whatsapp').trim().notEmpty().withMessage('Nomor WhatsApp/HP wajib diisi.'),
  body('email').optional({ checkFalsy: true }).trim().isEmail().withMessage('Format email tidak valid.'),
  body('dependents_count').optional({ checkFalsy: true }).isInt({ min: 0 }).withMessage('Jumlah tanggungan harus angka >= 0.'),
  body('joined_date').isISO8601().withMessage('Format tanggal bergabung tidak valid.'),
  handleValidationErrors,
];

module.exports = { validateMemberPayload };
