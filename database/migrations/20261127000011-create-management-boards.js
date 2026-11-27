'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('management_boards', {
      id: { type: Sequelize.CHAR(36), primaryKey: true, allowNull: false },
      member_id: {
        type: Sequelize.CHAR(36),
        allowNull: false,
        references: { model: 'members', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      position_id: {
        type: Sequelize.CHAR(36),
        allowNull: false,
        references: { model: 'organization_positions', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT'
      },
      period_label: { type: Sequelize.STRING(50), allowNull: false },
      sk_number: { type: Sequelize.STRING(100), allowNull: true },
      start_date: { type: Sequelize.DATEONLY, allowNull: false },
      end_date: { type: Sequelize.DATEONLY, allowNull: true },
      status: { type: Sequelize.ENUM('AKTIF', 'DEMISIONER', 'NONAKTIF'), defaultValue: 'AKTIF', allowNull: false },
      notes: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') }
    });
    await queryInterface.addIndex('management_boards', ['period_label']);
    await queryInterface.addIndex('management_boards', ['status']);
  },
  async down(queryInterface) {
    await queryInterface.dropTable('management_boards');
  }
};
