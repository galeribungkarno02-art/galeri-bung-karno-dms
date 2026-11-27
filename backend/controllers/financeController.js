const path = require('path');
const fs = require('fs');
const XLSX = require('xlsx');
const { Op } = require('sequelize');
const env = require('../config/environment');
const { FinanceCategory, FinanceTransaction, Activity } = require('../models');

const DEFAULT_FINANCE_CATEGORIES = [
  { code: 'IURAN_ANGGOTA', name: 'Iuran & Kontribusi Anggota', type: 'INCOME' },
  { code: 'DONASI_HIBAH', name: 'Donasi, Sumbangan & Hibah', type: 'INCOME' },
  { code: 'SPONSORSHIP', name: 'Sponsorship & Kerjasama Program', type: 'INCOME' },
  { code: 'PEMASUKAN_LAIN', name: 'Pemasukan Kas Lainnya', type: 'INCOME' },
  { code: 'OPERASIONAL_KANTOR', name: 'Operasional Sekretariat & Galeri', type: 'EXPENSE' },
  { code: 'LOGISTIK_KEGIATAN', name: 'Penyelenggaraan Kegiatan & Acara', type: 'EXPENSE' },
  { code: 'KONSUMSI_AKOMODASI', name: 'Konsumsi, Transportasi & Akomodasi', type: 'EXPENSE' },
  { code: 'CETAK_PUBLIKASI', name: 'Percetakan KTA, ATK & Publikasi', type: 'EXPENSE' }
];

async function ensureDefaultFinanceCategories() {
  const count = await FinanceCategory.count();
  if (count === 0) await FinanceCategory.bulkCreate(DEFAULT_FINANCE_CATEGORIES);
}

async function generateTransactionNumber(type = 'INCOME') {
  const year = new Date().getFullYear();
  const prefix = type === 'INCOME' ? `KM-${year}-` : `KK-${year}-`;
  const count = await FinanceTransaction.count({
    where: { transaction_number: { [Op.like]: `${prefix}%` } }
  });
  return `${prefix}${String(count + 1).padStart(4, '0')}`;
}

async function listCategories(req, res) {
  try {
    await ensureDefaultFinanceCategories();
    const categories = await FinanceCategory.findAll({ order: [['type', 'ASC'], ['name', 'ASC']] });
    return res.status(200).json({ success: true, data: categories });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
}

async function listTransactions(req, res) {
  try {
    await ensureDefaultFinanceCategories();
    const { type = '', search = '', date_from = '', date_to = '' } = req.query;
    const where = {};
    if (type) where.type = type;
    if (search.trim()) {
      where[Op.or] = [
        { transaction_number: { [Op.like]: `%${search.trim()}%` } },
        { description: { [Op.like]: `%${search.trim()}%` } }
      ];
    }
    if (date_from || date_to) {
      where.transaction_date = {};
      if (date_from) where.transaction_date[Op.gte] = date_from;
      if (date_to) where.transaction_date[Op.lte] = date_to;
    }

    const transactions = await FinanceTransaction.findAll({
      where,
      order: [['transaction_date', 'DESC'], ['created_at', 'DESC']],
      include: [
        { model: FinanceCategory, as: 'category', attributes: ['id', 'code', 'name'] },
        { model: Activity, as: 'activity', attributes: ['id', 'activity_code', 'title'] }
      ]
    });

    const [sumIncomeRaw, sumExpenseRaw] = await Promise.all([
      FinanceTransaction.sum('amount', { where: { type: 'INCOME' } }),
      FinanceTransaction.sum('amount', { where: { type: 'EXPENSE' } })
    ]);

    const totalIncome = parseFloat(sumIncomeRaw) || 0;
    const totalExpense = parseFloat(sumExpenseRaw) || 0;

    return res.status(200).json({
      success: true,
      summary: {
        total_income: totalIncome,
        total_expense: totalExpense,
        balance: totalIncome - totalExpense
      },
      data: transactions
    });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
}

async function createTransaction(req, res) {
  try {
    const { category_id, activity_id, type, transaction_date, amount, payment_method, description, notes } = req.body;
    if (!category_id || !type || !transaction_date || !amount || !description) {
      return res.status(422).json({ success: false, message: 'Jenis, kategori, tanggal, nominal, dan uraian transaksi wajib diisi.' });
    }

    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      return res.status(422).json({ success: false, message: 'Nominal transaksi harus lebih dari 0.' });
    }

    const trxNumber = await generateTransactionNumber(type);
    const record = await FinanceTransaction.create({
      transaction_number: trxNumber,
      category_id,
      activity_id: activity_id || null,
      type,
      transaction_date,
      amount: numericAmount,
      payment_method: payment_method || 'TUNAI',
      description: description.trim(),
      notes: notes || null,
      receipt_path: req.file ? `documents/${req.file.filename}` : null,
      original_file_name: req.file ? req.file.originalname : null,
      recorded_by: req.user.id
    });

    return res.status(201).json({ success: true, message: `Transaksi kas berhasil dicatat (${trxNumber}).`, data: record });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
}

async function downloadReceipt(req, res) {
  try {
    const trx = await FinanceTransaction.findByPk(req.params.id);
    if (!trx || !trx.receipt_path) return res.status(404).json({ success: false, message: 'Bukti transaksi tidak tersedia.' });
    const fullPath = path.join(env.storage.rootPath, trx.receipt_path);
    if (!fs.existsSync(fullPath)) return res.status(404).json({ success: false, message: 'File bukti tidak ditemukan.' });
    return res.download(fullPath, trx.original_file_name || 'Bukti_Transaksi.pdf');
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
}

async function deleteTransaction(req, res) {
  try {
    const trx = await FinanceTransaction.findByPk(req.params.id);
    if (!trx) return res.status(404).json({ success: false, message: 'Transaksi tidak ditemukan.' });
    if (trx.receipt_path) {
      const fullPath = path.join(env.storage.rootPath, trx.receipt_path);
      if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    }
    await trx.destroy();
    return res.status(200).json({ success: true, message: 'Catatan transaksi berhasil dihapus.' });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
}

async function exportFinanceExcel(req, res) {
  try {
    const transactions = await FinanceTransaction.findAll({
      order: [['transaction_date', 'ASC'], ['created_at', 'ASC']],
      include: [{ model: FinanceCategory, as: 'category', attributes: ['name'] }]
    });

    let runningBalance = 0;
    const rows = transactions.map((t, idx) => {
      const val = parseFloat(t.amount) || 0;
      const income = t.type === 'INCOME' ? val : 0;
      const expense = t.type === 'EXPENSE' ? val : 0;
      runningBalance += (income - expense);
      return {
        No: idx + 1,
        'No. Bukti': t.transaction_number,
        Tanggal: t.transaction_date,
        Kategori: t.category ? t.category.name : '-',
        Uraian: t.description,
        Metode: t.payment_method,
        'Pemasukan (Rp)': income,
        'Pengeluaran (Rp)': expense,
        'Saldo Kas (Rp)': runningBalance
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Buku Kas Galeri Bung Karno');
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Disposition', 'attachment; filename="Laporan_Keuangan_Galeri_Bung_Karno.xlsx"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    return res.send(buffer);
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
}

module.exports = {
  listCategories, listTransactions, createTransaction, downloadReceipt, deleteTransaction, exportFinanceExcel
};
