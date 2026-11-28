const { body, validationResult } = require('express-validator');

function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({
      success: false,
      message: 'Validasi input gagal.',
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  return next();
}

const validateLogin = [
  body('identifier').trim().notEmpty().withMessage('Username atau email wajib diisi.'),
  body('password').notEmpty().withMessage('Kata sandi wajib diisi.'),
  handleValidationErrors,
];

const validateChangePassword = [
  body('currentPassword').notEmpty().withMessage('Kata sandi saat ini wajib diisi.'),
  body('newPassword')
    .isLength({ min: 8 }).withMessage('Kata sandi baru minimal 8 karakter.')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage('Wajib mengandung huruf besar, huruf kecil, dan angka.'),
  handleValidationErrors,
];

const validateForgotPassword = [
  body('email').trim().isEmail().withMessage('Format email tidak valid.'),
  handleValidationErrors,
];

const validateResetPassword = [
  body('token').trim().notEmpty().withMessage('Token reset wajib diisi.'),
  body('newPassword')
    .isLength({ min: 8 }).withMessage('Kata sandi baru minimal 8 karakter.')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage('Wajib mengandung huruf besar, huruf kecil, dan angka.'),
  handleValidationErrors,
];

module.exports = { validateLogin, validateChangePassword, validateForgotPassword, validateResetPassword };
