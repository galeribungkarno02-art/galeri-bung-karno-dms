'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Tabel management (Data Pengurus & Periode Kepengurusan)
    await queryInterface.createTable('management', {
      id: {
        type: Sequelize.CHAR(36),
        primaryKey: true,
        allowNull: false,
      },
      member_id: {
        type: Sequelize.CHAR(36),
        allowNull: true,
        references: { model: 'members', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      full_name: {
        type: Sequelize.STRING(150),
        allowNull: false,
      },
      position_title: {
        type: Sequelize.STRING(120),
        allowNull: false,
      },
      division: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      period: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },
      phone: {
        type: Sequelize.STRING(30),
        allowNull: true,
      },
      email: {
        type: Sequelize.STRING(120),
        allowNull: true,
      },
      address: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      job_description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      photo_path: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      status: {
        type: Sequelize.ENUM('active', 'inactive', 'alumni'),
        allowNull: false,
        defaultValue: 'active',
      },
      created_by: {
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

    await queryInterface.addIndex('management', ['period'], { name: 'idx_management_period' });
    await queryInterface.addIndex('management', ['status'], { name: 'idx_management_status' });

    // 2. Tabel organization_structure (Hierarki Bagan Organisasi Dinamis)
    await queryInterface.createTable('organization_structure', {
      id: {
        type: Sequelize.CHAR(36),
        primaryKey: true,
        allowNull: false,
      },
      parent_id: {
        type: Sequelize.CHAR(36),
        allowNull: true,
        references: { model: 'organization_structure', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      management_id: {
        type: Sequelize.CHAR(36),
        allowNull: true,
        references: { model: 'management', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      position_name: {
        type: Sequelize.STRING(120),
        allowNull: false,
      },
      department: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      level_order: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 1,
      },
      sort_order: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 1,
      },
      period: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },
      notes: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      status: {
        type: Sequelize.ENUM('active', 'inactive'),
        allowNull: false,
        defaultValue: 'active',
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

    await queryInterface.addIndex('organization_structure', ['parent_id'], { name: 'idx_org_parent_id' });
    await queryInterface.addIndex('organization_structure', ['period'], { name: 'idx_org_period' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('organization_structure');
    await queryInterface.dropTable('management');
  },
};
