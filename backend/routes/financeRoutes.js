const express = require('express');
const router = express.Router();
const financeController = require('../controllers/financeController');
const { authenticate, authorizePermission } = require('../middleware/authMiddleware');
const { uploadMemberDocument } = require('../middleware/uploadMiddleware');

router.use(authenticate);

router.get('/categories', authorizePermission('finance.view'), financeController.listCategories);
router.get('/transactions', authorizePermission('finance.view'), financeController.listTransactions);
router.get('/export/excel', authorizePermission('finance.view'), financeController.exportFinanceExcel);
router.get('/transactions/:id/receipt', authorizePermission('finance.view'), financeController.downloadReceipt);
router.post('/transactions', authorizePermission('finance.manage'), uploadMemberDocument.single('receipt'), financeController.createTransaction);
router.delete('/transactions/:id', authorizePermission('finance.manage'), financeController.deleteTransaction);

module.exports = router;
