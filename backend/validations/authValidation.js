const { body, validationResult } = require('express-validator');

const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({
      success: false,
      message: 'Validasi input gagal.',
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg }))
    });
  }
  next();
};

const loginValidation = [
  body('username').trim().notEmpty().withMessage('Username atau email wajib diisi.'),
  body('password').notEmpty().withMessage('Password wajib diisi.'),
  handleValidation
];

const changePasswordValidation = [
  body('current_password').notEmpty().withMessage('Password saat ini wajib diisi.'),
  body('new_password')
    .isLength({ min: 8 }).withMessage('Password baru minimal 8 karakter.')
    .matches(/[A-Z]/).withMessage('Password baru harus mengandung minimal 1 huruf besar.')
    .matches(/[0-9]/).withMessage('Password baru harus mengandung minimal 1 angka.'),
  handleValidation
];

const forgotPasswordValidation = [
  body('email').trim().isEmail().withMessage('Format email tidak valid.'),
  handleValidation
];

const resetPasswordValidation = [
  body('token').trim().notEmpty().withMessage('Token reset password wajib diisi.'),
  body('new_password')
    .isLength({ min: 8 }).withMessage('Password baru minimal 8 karakter.')
    .matches(/[A-Z]/).withMessage('Password baru harus mengandung minimal 1 huruf besar.')
    .matches(/[0-9]/).withMessage('Password baru harus mengandung minimal 1 angka.'),
  handleValidation
];

module.exports = { loginValidation, changePasswordValidation, forgotPasswordValidation, resetPasswordValidation };
