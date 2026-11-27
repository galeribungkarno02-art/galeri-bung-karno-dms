'use strict';
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('login_attempts', {
      id: { type: Sequelize.CHAR(36), primaryKey: true, allowNull: false },
      user_id: { type: Sequelize.CHAR(36), allowNull: true, references: { model: 'users', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'SET NULL' },
      username_input: { type: Sequelize.STRING(100), allowNull: false },
      ip_address: { type: Sequelize.STRING(45), allowNull: false },
      user_agent: { type: Sequelize.STRING(255), allowNull: true },
      status: { type: Sequelize.ENUM('SUCCESS', 'FAILED', 'LOCKED'), allowNull: false },
      failure_reason: { type: Sequelize.STRING(150), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') }
    });
  },
  async down(queryInterface) { await queryInterface.dropTable('login_attempts'); }
};
