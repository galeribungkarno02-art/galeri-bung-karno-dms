'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('member_documents', {
      id: { type: Sequelize.CHAR(36), primaryKey: true, allowNull: false },
      member_id: { type: Sequelize.CHAR(36), allowNull: false, references: { model: 'members', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE' },
      document_type: { type: Sequelize.ENUM('KTP', 'NPWP', 'PAS_FOTO', 'BUKU_REKENING', 'DOKUMEN_PENDUKUNG'), allowNull: false },
      original_name: { type: Sequelize.STRING(255), allowNull: false },
      stored_path: { type: Sequelize.STRING(255), allowNull: false },
      mime_type: { type: Sequelize.STRING(100), allowNull: false },
      file_size: { type: Sequelize.INTEGER, allowNull: false },
      uploaded_by: { type: Sequelize.CHAR(36), allowNull: true, references: { model: 'users', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'SET NULL' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') }
    });
  },
  async down(queryInterface) { await queryInterface.dropTable('member_documents'); }
};
