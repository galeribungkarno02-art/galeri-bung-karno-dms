const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define(
    'FinanceTransaction',
    {
      id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
      transaction_code: { type: DataTypes.STRING(40), allowNull: false, unique: true },
      category_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      transaction_date: { type: DataTypes.DATEONLY, allowNull: false },
      type: { type: DataTypes.ENUM('income', 'expense'), allowNull: false },
      title: { type: DataTypes.STRING(200), allowNull: false },
      income: { type: DataTypes.DECIMAL(15, 2), allowNull: false, defaultValue: 0 },
      expense: { type: DataTypes.DECIMAL(15, 2), allowNull: false, defaultValue: 0 },
      payment_method: { type: DataTypes.ENUM('Tunai', 'Transfer Bank', 'QRIS', 'Cek/Giro'), defaultValue: 'Tunai' },
      reference_number: { type: DataTypes.STRING(100), allowNull: true },
      payer_or_payee: { type: DataTypes.STRING(150), allowNull: true },
      notes: { type: DataTypes.TEXT, allowNull: true },
      proof_file_name: { type: DataTypes.STRING(255), allowNull: true },
      proof_file_path: { type: DataTypes.STRING(255), allowNull: true },
      created_by: { type: DataTypes.CHAR(36), allowNull: true },
    },
    { tableName: 'finance_transactions', timestamps: true }
  );
};
