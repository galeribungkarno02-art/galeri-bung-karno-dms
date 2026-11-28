'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('member_cards', {
      id: {
        type: Sequelize.CHAR(36),
        primaryKey: true,
        allowNull: false,
      },
      member_id: {
        type: Sequelize.CHAR(36),
        allowNull: false,
        references: { model: 'members', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      card_number: {
        type: Sequelize.STRING(40),
        allowNull: false,
        unique: true,
      },
      verification_token: {
        type: Sequelize.STRING(128),
        allowNull: false,
        unique: true,
      },
      issued_date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      expired_date: {
        type: Sequelize.DATEONLY,
        allowNull: true,
      },
      status: {
        type: Sequelize.ENUM('active', 'revoked', 'expired'),
        allowNull: false,
        defaultValue: 'active',
      },
      issued_by: {
        type: Sequelize.CHAR(36),
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('member_cards', ['member_id'], { name: 'idx_member_cards_member_id' });
    await queryInterface.addIndex('member_cards', ['status'], { name: 'idx_member_cards_status' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('member_cards');
  },
};
