'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('members', {
      id: { type: Sequelize.CHAR(36), primaryKey: true, allowNull: false },
      user_id: { type: Sequelize.CHAR(36), allowNull: true, references: { model: 'users', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'SET NULL' },
      registration_number: { type: Sequelize.STRING(30), allowNull: false, unique: true },
      full_name: { type: Sequelize.STRING(150), allowNull: false },
      nik: { type: Sequelize.STRING(20), allowNull: false, unique: true },
      gender: { type: Sequelize.ENUM('LAKI-LAKI', 'PEREMPUAN'), allowNull: false },
      birth_place: { type: Sequelize.STRING(100), allowNull: false },
      birth_date: { type: Sequelize.DATEONLY, allowNull: false },
      marital_status: { type: Sequelize.ENUM('BELUM KAWIN', 'KAWIN', 'CERAI HIDUP', 'CERAI MATI'), allowNull: false },
      dependents_count: { type: Sequelize.INTEGER, defaultValue: 0, allowNull: false },
      nationality: { type: Sequelize.STRING(60), defaultValue: 'Indonesia', allowNull: false },
      full_address: { type: Sequelize.TEXT, allowNull: false },
      phone_whatsapp: { type: Sequelize.STRING(25), allowNull: false },
      email: { type: Sequelize.STRING(150), allowNull: true },
      last_education: { type: Sequelize.STRING(60), allowNull: true },
      occupation: { type: Sequelize.STRING(100), allowNull: true },
      institution_company: { type: Sequelize.STRING(150), allowNull: true },
      position_title: { type: Sequelize.STRING(100), allowNull: true },
      bank_name: { type: Sequelize.STRING(80), allowNull: true },
      bank_account_number: { type: Sequelize.STRING(50), allowNull: true },
      bank_account_holder: { type: Sequelize.STRING(150), allowNull: true },
      bank_branch: { type: Sequelize.STRING(100), allowNull: true },
      membership_type: { type: Sequelize.ENUM('BIASA', 'LUAR BIASA', 'KEHORMATAN', 'PENGURUS', 'SIMPATISAN'), defaultValue: 'BIASA', allowNull: false },
      membership_status: { type: Sequelize.ENUM('AKTIF', 'TIDAK AKTIF', 'PENDING', 'DIBEKUKAN'), defaultValue: 'AKTIF', allowNull: false },
      join_date: { type: Sequelize.DATEONLY, allowNull: false },
      special_notes: { type: Sequelize.TEXT, allowNull: true },
      photo_path: { type: Sequelize.STRING(255), allowNull: true },
      created_by: { type: Sequelize.CHAR(36), allowNull: true, references: { model: 'users', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'SET NULL' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') }
    });
    await queryInterface.addIndex('members', ['full_name']);
    await queryInterface.addIndex('members', ['membership_status']);
    await queryInterface.addIndex('members', ['membership_type']);
  },
  async down(queryInterface) { await queryInterface.dropTable('members'); }
};
