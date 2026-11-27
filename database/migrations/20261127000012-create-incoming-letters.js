'use strict';
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('incoming_letters', {
      id: { type: Sequelize.CHAR(36), primaryKey: true, allowNull: false },
      agenda_number: { type: Sequelize.STRING(50), allowNull: false, unique: true },
      letter_number: { type: Sequelize.STRING(100), allowNull: false },
      letter_date: { type: Sequelize.DATEONLY, allowNull: false },
      received_date: { type: Sequelize.DATEONLY, allowNull: false },
      sender: { type: Sequelize.STRING(150), allowNull: false },
      subject: { type: Sequelize.STRING(255), allowNull: false },
      classification: { type: Sequelize.ENUM('BIASA', 'PENTING', 'RAHASIA', 'UNDANGAN'), defaultValue: 'BIASA', allowNull: false },
      status: { type: Sequelize.ENUM('DITERIMA', 'DIDISPOSISI', 'SELESAI', 'DIARSIPKAN'), defaultValue: 'DITERIMA', allowNull: false },
      summary: { type: Sequelize.TEXT, allowNull: true },
      file_path: { type: Sequelize.STRING(255), allowNull: true },
      original_file_name: { type: Sequelize.STRING(255), allowNull: true },
      created_by: { type: Sequelize.CHAR(36), allowNull: true, references: { model: 'users', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'SET NULL' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') }
    });
  },
  async down(queryInterface) { await queryInterface.dropTable('incoming_letters'); }
};
