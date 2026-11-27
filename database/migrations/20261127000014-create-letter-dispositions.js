'use strict';
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('letter_dispositions', {
      id: { type: Sequelize.CHAR(36), primaryKey: true, allowNull: false },
      incoming_letter_id: { type: Sequelize.CHAR(36), allowNull: false, references: { model: 'incoming_letters', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE' },
      assigned_to_board_id: { type: Sequelize.CHAR(36), allowNull: false, references: { model: 'management_boards', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'RESTRICT' },
      instruction: { type: Sequelize.TEXT, allowNull: false },
      due_date: { type: Sequelize.DATEONLY, allowNull: true },
      status: { type: Sequelize.ENUM('PENDING', 'DIPROSES', 'SELESAI'), defaultValue: 'PENDING', allowNull: false },
      completion_notes: { type: Sequelize.TEXT, allowNull: true },
      disposed_by: { type: Sequelize.CHAR(36), allowNull: true, references: { model: 'users', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'SET NULL' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') }
    });
  },
  async down(queryInterface) { await queryInterface.dropTable('letter_dispositions'); }
};
