'use strict';
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('users', {
      id: { type: Sequelize.CHAR(36), primaryKey: true, allowNull: false },
      role_id: { type: Sequelize.CHAR(36), allowNull: false, references: { model: 'roles', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'RESTRICT' },
      username: { type: Sequelize.STRING(50), allowNull: false, unique: true },
      email: { type: Sequelize.STRING(150), allowNull: false, unique: true },
      full_name: { type: Sequelize.STRING(150), allowNull: false },
      password_hash: { type: Sequelize.STRING(255), allowNull: false },
      avatar_path: { type: Sequelize.STRING(255), allowNull: true },
      status: { type: Sequelize.ENUM('ACTIVE', 'SUSPENDED', 'INACTIVE'), defaultValue: 'ACTIVE', allowNull: false },
      failed_login_count: { type: Sequelize.INTEGER, defaultValue: 0, allowNull: false },
      locked_until: { type: Sequelize.DATE, allowNull: true },
      last_login_at: { type: Sequelize.DATE, allowNull: true },
      last_login_ip: { type: Sequelize.STRING(45), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') }
    });
  },
  async down(queryInterface) { await queryInterface.dropTable('users'); }
};
