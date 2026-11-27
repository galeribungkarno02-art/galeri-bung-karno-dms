'use strict';
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('activity_committees', {
      id: { type: Sequelize.CHAR(36), primaryKey: true, allowNull: false },
      activity_id: { type: Sequelize.CHAR(36), allowNull: false, references: { model: 'activities', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE' },
      member_id: { type: Sequelize.CHAR(36), allowNull: false, references: { model: 'members', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE' },
      role_in_committee: { type: Sequelize.STRING(100), allowNull: false },
      notes: { type: Sequelize.STRING(255), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') }
    });
  },
  async down(queryInterface) { await queryInterface.dropTable('activity_committees'); }
};
