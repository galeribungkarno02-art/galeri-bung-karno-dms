'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('system_settings', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      setting_key: { type: Sequelize.STRING(100), allowNull: false, unique: true },
      setting_value: { type: Sequelize.TEXT, allowNull: true },
      setting_group: { type: Sequelize.STRING(50), defaultValue: 'general' },
      description: { type: Sequelize.STRING(255), allowNull: true },
      updated_by: { type: Sequelize.CHAR(36), allowNull: true },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
    });

    await queryInterface.createTable('database_backups', {
      id: { type: Sequelize.CHAR(36), primaryKey: true },
      file_name: { type: Sequelize.STRING(255), allowNull: false },
      file_path: { type: Sequelize.STRING(255), allowNull: false },
      file_size: { type: Sequelize.INTEGER.UNSIGNED, defaultValue: 0 },
      backup_type: { type: Sequelize.ENUM('manual', 'pre_restore'), defaultValue: 'manual' },
      notes: { type: Sequelize.STRING(255), allowNull: true },
      created_by: { type: Sequelize.CHAR(36), allowNull: true },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
    });

    const now = new Date();
    await queryInterface.bulkInsert('system_settings', [
      { setting_key: 'org_name', setting_value: 'Galeri Bung Karno & Soekarno Centre', setting_group: 'general', description: 'Nama Instansi / Lembaga', createdAt: now, updatedAt: now },
      { setting_key: 'org_address', setting_value: 'Desa Bumi Jawa, Kec. Batanghari Nuban, Kab. Lampung Timur', setting_group: 'general', description: 'Alamat Lengkap', createdAt: now, updatedAt: now },
      { setting_key: 'org_phone', setting_value: '-', setting_group: 'general', description: 'Nomor Telepon / WhatsApp Resmi', createdAt: now, updatedAt: now },
      { setting_key: 'org_email', setting_value: 'admin@galeribungkarno.id', setting_group: 'general', description: 'Email Resmi Lembaga', createdAt: now, updatedAt: now },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('database_backups');
    await queryInterface.dropTable('system_settings');
  },
};
