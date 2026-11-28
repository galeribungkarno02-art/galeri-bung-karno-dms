const express = require('express');
const { login, getMe, logout, changePassword, forgotPassword, resetPassword, getLoginHistory } = require('../controllers/authController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');
const { loginRateLimiter } = require('../middleware/rateLimiter');
const { validateLogin, validateChangePassword, validateForgotPassword, validateResetPassword } = require('../validations/authValidation');

const router = express.Router();
router.post('/login', loginRateLimiter, validateLogin, login);
router.post('/forgot-password', loginRateLimiter, validateForgotPassword, forgotPassword);
router.post('/reset-password', loginRateLimiter, validateResetPassword, resetPassword);
router.get('/me', authenticateToken, getMe);
router.post('/logout', authenticateToken, logout);
router.post('/change-password', authenticateToken, validateChangePassword, changePassword);
router.get('/login-history', authenticateToken, authorizeRoles('SUPER_ADMIN', 'ADMIN'), getLoginHistory);
module.exports = router;
