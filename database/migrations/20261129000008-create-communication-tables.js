'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Tabel announcements
    await queryInterface.createTable('announcements', {
      id: {
        type: Sequelize.CHAR(36),
        primaryKey: true,
        allowNull: false,
      },
      announcement_code: {
        type: Sequelize.STRING(40),
        allowNull: false,
        unique: true,
      },
      title: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      category: {
        type: Sequelize.STRING(80),
        allowNull: false,
        defaultValue: 'Informasi Umum',
      },
      priority: {
        type: Sequelize.ENUM('normal', 'penting', 'mendesak'),
        allowNull: false,
        defaultValue: 'normal',
      },
      target_audience: {
        type: Sequelize.ENUM('all', 'pengurus', 'anggota'),
        allowNull: false,
        defaultValue: 'all',
      },
      content: {
        type: Sequelize.TEXT('long'),
        allowNull: false,
      },
      publish_date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      expired_date: {
        type: Sequelize.DATEONLY,
        allowNull: true,
      },
      attachment_name: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      attachment_path: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      status: {
        type: Sequelize.ENUM('draft', 'published', 'archived'),
        allowNull: false,
        defaultValue: 'published',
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

    await queryInterface.addIndex('announcements', ['status'], { name: 'idx_announcements_status' });
    await queryInterface.addIndex('announcements', ['publish_date'], { name: 'idx_announcements_publish_date' });

    // 2. Tabel notifications
    await queryInterface.createTable('notifications', {
      id: {
        type: Sequelize.CHAR(36),
        primaryKey: true,
        allowNull: false,
      },
      user_id: {
        type: Sequelize.CHAR(36),
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      announcement_id: {
        type: Sequelize.CHAR(36),
        allowNull: true,
        references: { model: 'announcements', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      title: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      message: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      type: {
        type: Sequelize.ENUM('announcement', 'system', 'activity', 'administration'),
        allowNull: false,
        defaultValue: 'announcement',
      },
      link_url: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      is_read: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      read_at: {
        type: Sequelize.DATE,
        allowNull: true,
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

    await queryInterface.addIndex('notifications', ['user_id', 'is_read'], { name: 'idx_notifications_user_read' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('notifications');
    await queryInterface.dropTable('announcements');
  },
};
