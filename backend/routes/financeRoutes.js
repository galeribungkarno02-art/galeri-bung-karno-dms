const express = require('express');
const {
  listCategories,
  createCategory,
  listTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  getTransactionProof,
  exportFinanceExcel,
} = require('../controllers/financeController');
const { authenticateToken, authorizePermissions } = require('../middleware/authMiddleware');
const { uploadFinanceProof } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.get('/categories', authenticateToken, authorizePermissions('finance.manage'), listCategories);
router.post('/categories', authenticateToken, authorizePermissions('finance.manage'), createCategory);

router.get('/export/excel', authenticateToken, authorizePermissions('finance.manage'), exportFinanceExcel);
router.get('/transactions', authenticateToken, authorizePermissions('finance.manage'), listTransactions);
router.post('/transactions', authenticateToken, authorizePermissions('finance.manage'), uploadFinanceProof.single('proof'), createTransaction);
router.put('/transactions/:id', authenticateToken, authorizePermissions('finance.manage'), uploadFinanceProof.single('proof'), updateTransaction);
router.delete('/transactions/:id', authenticateToken, authorizePermissions('finance.manage'), deleteTransaction);
router.get('/transactions/:id/proof', authenticateToken, authorizePermissions('finance.manage'), getTransactionProof);

module.exports = router;
