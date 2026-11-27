'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('member_cards', {
      id: { type: Sequelize.CHAR(36), primaryKey: true, allowNull: false },
      member_id: {
        type: Sequelize.CHAR(36),
        allowNull: false,
        references: { model: 'members', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      card_number: { type: Sequelize.STRING(40), allowNull: false, unique: true },
      verification_token: { type: Sequelize.STRING(128), allowNull: false, unique: true },
      issued_at: { type: Sequelize.DATEONLY, allowNull: false },
      expires_at: { type: Sequelize.DATEONLY, allowNull: true },
      status: { type: Sequelize.ENUM('ACTIVE', 'REVOKED', 'EXPIRED'), defaultValue: 'ACTIVE', allowNull: false },
      issued_by: {
        type: Sequelize.CHAR(36),
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') }
    });
    await queryInterface.addIndex('member_cards', ['verification_token']);
  },
  async down(queryInterface) {
    await queryInterface.dropTable('member_cards');
  }
};
