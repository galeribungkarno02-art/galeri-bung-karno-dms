const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');
const { Op } = require('sequelize');
const env = require('../config/environment');
const { sequelize, FinanceCategory, FinanceTransaction, AuditLog, User } = require('../models');

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  return forwarded ? String(forwarded).split(',')[0].trim() : req.ip || 'unknown';
}

async function generateNextTransactionCode(type, transaction) {
  const year = new Date().getFullYear();
  const prefix = type === 'income' ? 'KAS-IN-' : 'KAS-OUT-';
  const count = await FinanceTransaction.count({ where: { type }, transaction });
  return prefix + year + '-' + String(count + 1).padStart(4, '0');
}

/**
 * GET /api/finance/categories
 */
async function listCategories(req, res, next) {
  try {
    const categories = await FinanceCategory.findAll({
      where: { is_active: true },
      order: [['type', 'ASC'], ['id', 'ASC']],
    });
    return res.status(200).json({ success: true, data: categories });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/finance/categories
 */
async function createCategory(req, res, next) {
  try {
    const name = String(req.body.name || '').trim();
    const type = String(req.body.type || '').trim();
    if (!name || !['income', 'expense'].includes(type)) {
      return res.status(422).json({ success: false, message: 'Nama kategori dan jenis (income/expense) wajib diisi.' });
    }
    const created = await FinanceCategory.create({
      name,
      type,
      description: req.body.description || null,
      is_active: true,
    });
    return res.status(201).json({ success: true, message: 'Kategori keuangan berhasil ditambahkan.', data: created });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/finance/transactions (Buku Kas + Saldo Keseluruhan + Statistik Periode)
 */
async function listTransactions(req, res, next) {
  try {
    const search = String(req.query.search || '').trim();
    const type = String(req.query.type || '').trim();
    const categoryId = String(req.query.category_id || '').trim();
    const dateFrom = String(req.query.date_from || '').trim();
    const dateTo = String(req.query.date_to || '').trim();

    const where = {};
    if (search) {
      where[Op.or] = [
        { transaction_code: { [Op.like]: '%' + search + '%' } },
        { title: { [Op.like]: '%' + search + '%' } },
        { payer_or_payee: { [Op.like]: '%' + search + '%' } },
        { reference_number: { [Op.like]: '%' + search + '%' } },
      ];
    }
    if (type && ['income', 'expense'].includes(type)) where.type = type;
    if (categoryId) where.category_id = categoryId;
    if (dateFrom && dateTo) where.transaction_date = { [Op.between]: [dateFrom, dateTo] };
    else if (dateFrom) where.transaction_date = { [Op.gte]: dateFrom };
    else if (dateTo) where.transaction_date = { [Op.lte]: dateTo };

    const [transactions, totalIncomeAll, totalExpenseAll] = await Promise.all([
      FinanceTransaction.findAll({
        where,
        order: [['transaction_date', 'DESC'], ['createdAt', 'DESC']],
        include: [
          { model: FinanceCategory, as: 'category', attributes: ['id', 'name', 'type'] },
          { model: User, as: 'creator', attributes: ['id', 'full_name'] },
        ],
      }),
      FinanceTransaction.sum('income'),
      FinanceTransaction.sum('expense'),
    ]);

    const periodIncome = transactions.reduce((acc, t) => acc + Number(t.income || 0), 0);
    const periodExpense = transactions.reduce((acc, t) => acc + Number(t.expense || 0), 0);
    const allIn = Number(totalIncomeAll || 0);
    const allOut = Number(totalExpenseAll || 0);

    return res.status(200).json({
      success: true,
      summary: {
        totalIncome: allIn,
        totalExpense: allOut,
        balance: allIn - allOut,
        periodIncome,
        periodExpense,
        periodNet: periodIncome - periodExpense,
      },
      total: transactions.length,
      data: transactions,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/finance/transactions (Catat Transaksi Kas dengan Database Transaction ACID)
 */
async function createTransaction(req, res, next) {
  const t = await sequelize.transaction();
  try {
    const type = String(req.body.type || '').trim();
    const categoryId = parseInt(req.body.category_id, 10);
    const transactionDate = req.body.transaction_date;
    const title = String(req.body.title || '').trim();
    const amount = parseFloat(req.body.amount);

    if (!['income', 'expense'].includes(type) || !categoryId || !transactionDate || !title || Number.isNaN(amount) || amount <= 0) {
      await t.rollback();
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(422).json({
        success: false,
        message: 'Jenis transaksi, kategori, tanggal, uraian, dan nominal (> 0) wajib diisi.',
      });
    }

    const category = await FinanceCategory.findByPk(categoryId, { transaction: t });
    if (!category) {
      await t.rollback();
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(404).json({ success: false, message: 'Kategori keuangan tidak ditemukan.' });
    }

    const txCode = await generateNextTransactionCode(type, t);
    const proofPath = req.file ? path.join('finance', req.file.filename).replace(/\\/g, '/') : null;
    const proofName = req.file ? req.file.originalname : null;

    const created = await FinanceTransaction.create({
      transaction_code: txCode,
      category_id: category.id,
      transaction_date: transactionDate,
      type,
      title,
      income: type === 'income' ? amount : 0,
      expense: type === 'expense' ? amount : 0,
      payment_method: req.body.payment_method || 'Tunai',
      reference_number: req.body.reference_number || null,
      payer_or_payee: req.body.payer_or_payee || null,
      notes: req.body.notes || null,
      proof_file_name: proofName,
      proof_file_path: proofPath,
      created_by: req.user.id,
    }, { transaction: t });

    await AuditLog.create({
      user_id: req.user.id,
      action: type === 'income' ? 'CREATE_FINANCE_INCOME' : 'CREATE_FINANCE_EXPENSE',
      module: 'finance',
      target_id: created.id,
      description: 'Mencatat transaksi [' + txCode + '] ' + title + ' sebesar Rp ' + amount.toLocaleString('id-ID'),
      ip_address: getClientIp(req),
    }, { transaction: t });

    await t.commit();

    return res.status(201).json({
      success: true,
      message: 'Transaksi keuangan berhasil dicatat (' + txCode + ').',
      data: created,
    });
  } catch (error) {
    await t.rollback();
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    return next(error);
  }
}

/**
 * PUT /api/finance/transactions/:id (Edit Transaksi Kas dengan Database Transaction ACID)
 */
async function updateTransaction(req, res, next) {
  const t = await sequelize.transaction();
  try {
    const tx = await FinanceTransaction.findByPk(req.params.id, { transaction: t });
    if (!tx) {
      await t.rollback();
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(404).json({ success: false, message: 'Data transaksi tidak ditemukan.' });
    }

    const type = ['income', 'expense'].includes(req.body.type) ? req.body.type : tx.type;
    const amount = req.body.amount !== undefined ? parseFloat(req.body.amount) : Number(tx.type === 'income' ? tx.income : tx.expense);

    if (Number.isNaN(amount) || amount <= 0) {
      await t.rollback();
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(422).json({ success: false, message: 'Nominal transaksi harus lebih dari 0.' });
    }

    let proofPath = tx.proof_file_path;
    let proofName = tx.proof_file_name;
    if (req.file) {
      if (tx.proof_file_path) {
        const old = path.join(env.storage.basePath, tx.proof_file_path);
        if (fs.existsSync(old)) fs.unlinkSync(old);
      }
      proofPath = path.join('finance', req.file.filename).replace(/\\/g, '/');
      proofName = req.file.originalname;
    }

    await tx.update({
      category_id: req.body.category_id ? parseInt(req.body.category_id, 10) : tx.category_id,
      transaction_date: req.body.transaction_date || tx.transaction_date,
      type,
      title: req.body.title ? String(req.body.title).trim() : tx.title,
      income: type === 'income' ? amount : 0,
      expense: type === 'expense' ? amount : 0,
      payment_method: req.body.payment_method || tx.payment_method,
      reference_number: req.body.reference_number !== undefined ? (req.body.reference_number || null) : tx.reference_number,
      payer_or_payee: req.body.payer_or_payee !== undefined ? (req.body.payer_or_payee || null) : tx.payer_or_payee,
      notes: req.body.notes !== undefined ? (req.body.notes || null) : tx.notes,
      proof_file_name: proofName,
      proof_file_path: proofPath,
    }, { transaction: t });

    await AuditLog.create({
      user_id: req.user.id,
      action: 'UPDATE_FINANCE_TRANSACTION',
      module: 'finance',
      target_id: tx.id,
      description: 'Memperbarui transaksi keuangan: ' + tx.transaction_code,
      ip_address: getClientIp(req),
    }, { transaction: t });

    await t.commit();
    return res.status(200).json({ success: true, message: 'Transaksi keuangan berhasil diperbarui.', data: tx });
  } catch (error) {
    await t.rollback();
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    return next(error);
  }
}

/**
 * DELETE /api/finance/transactions/:id (Hapus Transaksi Kas dengan Database Transaction ACID)
 */
async function deleteTransaction(req, res, next) {
  const t = await sequelize.transaction();
  try {
    const tx = await FinanceTransaction.findByPk(req.params.id, { transaction: t });
    if (!tx) {
      await t.rollback();
      return res.status(404).json({ success: false, message: 'Data transaksi tidak ditemukan.' });
    }

    if (tx.proof_file_path) {
      const full = path.join(env.storage.basePath, tx.proof_file_path);
      if (fs.existsSync(full)) fs.unlinkSync(full);
    }

    const label = tx.transaction_code + ' - ' + tx.title;
    const id = tx.id;
    await tx.destroy({ transaction: t });

    await AuditLog.create({
      user_id: req.user.id,
      action: 'DELETE_FINANCE_TRANSACTION',
      module: 'finance',
      target_id: id,
      description: 'Menghapus transaksi keuangan: ' + label,
      ip_address: getClientIp(req),
    }, { transaction: t });

    await t.commit();
    return res.status(200).json({ success: true, message: 'Transaksi ' + label + ' berhasil dihapus.' });
  } catch (error) {
    await t.rollback();
    return next(error);
  }
}

/**
 * GET /api/finance/transactions/:id/proof (Unduh / Pratinjau Bukti Transaksi)
 */
async function getTransactionProof(req, res, next) {
  try {
    const tx = await FinanceTransaction.findByPk(req.params.id);
    if (!tx || !tx.proof_file_path) {
      return res.status(404).json({ success: false, message: 'Bukti transaksi tidak tersedia.' });
    }
    const full = path.join(env.storage.basePath, tx.proof_file_path);
    if (!fs.existsSync(full)) {
      return res.status(404).json({ success: false, message: 'File bukti transaksi tidak ditemukan di server.' });
    }
    return res.download(full, tx.proof_file_name || path.basename(full));
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/finance/export/excel (Ekspor Buku Kas ke .xlsx)
 */
async function exportFinanceExcel(req, res, next) {
  try {
    const txs = await FinanceTransaction.findAll({
      order: [['transaction_date', 'ASC'], ['createdAt', 'ASC']],
      include: [{ model: FinanceCategory, as: 'category', attributes: ['name'] }],
    });

    let runningBalance = 0;
    const rows = txs.map((tx, idx) => {
      const inc = Number(tx.income || 0);
      const exp = Number(tx.expense || 0);
      runningBalance += inc - exp;
      return {
        No: idx + 1,
        'Kode Transaksi': tx.transaction_code,
        Tanggal: tx.transaction_date,
        Kategori: tx.category ? tx.category.name : '-',
        'Uraian Transaksi': tx.title,
        'Pihak Terkait': tx.payer_or_payee || '-',
        'Metode Pembayaran': tx.payment_method,
        'No. Referensi': tx.reference_number || '-',
        'Pemasukan (Rp)': inc,
        'Pengeluaran (Rp)': exp,
        'Saldo Berjalan (Rp)': runningBalance,
      };
    });

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ Informasi: 'Belum ada transaksi kas tercatat.' }]);
    XLSX.utils.book_append_sheet(wb, ws, 'Buku Kas GBK');
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Disposition', 'attachment; filename="Laporan_Keuangan_GBK_' + new Date().toISOString().slice(0, 10) + '.xlsx"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    return res.send(buffer);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listCategories,
  createCategory,
  listTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  getTransactionProof,
  exportFinanceExcel,
};
