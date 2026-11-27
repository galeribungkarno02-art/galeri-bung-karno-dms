const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
module.exports = sequelize.define('FinanceTransaction', {
  id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
  transaction_number: { type: DataTypes.STRING(50), allowNull: false, unique: true },
  category_id: { type: DataTypes.CHAR(36), allowNull: false },
  activity_id: { type: DataTypes.CHAR(36), allowNull: true },
  type: { type: DataTypes.ENUM('INCOME', 'EXPENSE'), allowNull: false },
  transaction_date: { type: DataTypes.DATEONLY, allowNull: false },
  amount: { type: DataTypes.DECIMAL(15, 2), allowNull: false },
  payment_method: { type: DataTypes.ENUM('TUNAI', 'TRANSFER_BANK', 'QRIS', 'LAINNYA'), defaultValue: 'TUNAI' },
  description: { type: DataTypes.STRING(255), allowNull: false },
  notes: { type: DataTypes.TEXT, allowNull: true },
  receipt_path: { type: DataTypes.STRING(255), allowNull: true },
  original_file_name: { type: DataTypes.STRING(255), allowNull: true },
  recorded_by: { type: DataTypes.CHAR(36), allowNull: true }
}, { tableName: 'finance_transactions' });
