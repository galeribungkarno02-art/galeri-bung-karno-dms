'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('organization_positions', {
      id: { type: Sequelize.CHAR(36), primaryKey: true, allowNull: false },
      parent_id: {
        type: Sequelize.CHAR(36),
        allowNull: true,
        references: { model: 'organization_positions', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      },
      code: { type: Sequelize.STRING(50), allowNull: false, unique: true },
      title: { type: Sequelize.STRING(150), allowNull: false },
      division: { type: Sequelize.STRING(100), allowNull: true },
      level_order: { type: Sequelize.INTEGER, defaultValue: 1, allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') }
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('organization_positions');
  }
};
