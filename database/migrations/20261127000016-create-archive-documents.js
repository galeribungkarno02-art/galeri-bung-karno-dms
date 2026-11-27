'use strict';
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('archive_documents', {
      id: { type: Sequelize.CHAR(36), primaryKey: true, allowNull: false },
      category_id: { type: Sequelize.CHAR(36), allowNull: false, references: { model: 'document_categories', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'RESTRICT' },
      document_number: { type: Sequelize.STRING(100), allowNull: true },
      title: { type: Sequelize.STRING(255), allowNull: false },
      document_date: { type: Sequelize.DATEONLY, allowNull: false },
      document_year: { type: Sequelize.INTEGER, allowNull: false },
      access_level: { type: Sequelize.ENUM('PUBLIC', 'MEMBER', 'MANAGEMENT', 'CONFIDENTIAL'), defaultValue: 'MANAGEMENT', allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      file_path: { type: Sequelize.STRING(255), allowNull: false },
      original_file_name: { type: Sequelize.STRING(255), allowNull: false },
      mime_type: { type: Sequelize.STRING(100), allowNull: false },
      file_size: { type: Sequelize.INTEGER, allowNull: false },
      uploaded_by: { type: Sequelize.CHAR(36), allowNull: true, references: { model: 'users', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'SET NULL' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') }
    });
    await queryInterface.addIndex('archive_documents', ['document_year']);
    await queryInterface.addIndex('archive_documents', ['access_level']);
  },
  async down(queryInterface) { await queryInterface.dropTable('archive_documents'); }
};
