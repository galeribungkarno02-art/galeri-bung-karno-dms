'use strict';
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('finance_transactions', {
      id: { type: Sequelize.CHAR(36), primaryKey: true, allowNull: false },
      transaction_number: { type: Sequelize.STRING(50), allowNull: false, unique: true },
      category_id: { type: Sequelize.CHAR(36), allowNull: false, references: { model: 'finance_categories', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'RESTRICT' },
      activity_id: { type: Sequelize.CHAR(36), allowNull: true, references: { model: 'activities', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'SET NULL' },
      type: { type: Sequelize.ENUM('INCOME', 'EXPENSE'), allowNull: false },
      transaction_date: { type: Sequelize.DATEONLY, allowNull: false },
      amount: { type: Sequelize.DECIMAL(15, 2), allowNull: false },
      payment_method: { type: Sequelize.ENUM('TUNAI', 'TRANSFER_BANK', 'QRIS', 'LAINNYA'), defaultValue: 'TUNAI', allowNull: false },
      description: { type: Sequelize.STRING(255), allowNull: false },
      notes: { type: Sequelize.TEXT, allowNull: true },
      receipt_path: { type: Sequelize.STRING(255), allowNull: true },
      original_file_name: { type: Sequelize.STRING(255), allowNull: true },
      recorded_by: { type: Sequelize.CHAR(36), allowNull: true, references: { model: 'users', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'SET NULL' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') }
    });
    await queryInterface.addIndex('finance_transactions', ['transaction_date']);
    await queryInterface.addIndex('finance_transactions', ['type']);
  },
  async down(queryInterface) { await queryInterface.dropTable('finance_transactions'); }
};
