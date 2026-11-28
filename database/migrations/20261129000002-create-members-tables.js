'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Tabel members (25 Field Utama + Metadata)
    await queryInterface.createTable('members', {
      id: {
        type: Sequelize.CHAR(36),
        primaryKey: true,
        allowNull: false,
      },
      user_id: {
        type: Sequelize.CHAR(36),
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      registration_number: {
        type: Sequelize.STRING(30),
        allowNull: false,
        unique: true,
      },
      full_name: {
        type: Sequelize.STRING(150),
        allowNull: false,
      },
      nik: {
        type: Sequelize.STRING(20),
        allowNull: false,
        unique: true,
      },
      gender: {
        type: Sequelize.ENUM('Laki-laki', 'Perempuan'),
        allowNull: false,
      },
      birth_place: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      birth_date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      marital_status: {
        type: Sequelize.ENUM('Belum Kawin', 'Kawin', 'Cerai Hidup', 'Cerai Mati'),
        allowNull: false,
        defaultValue: 'Belum Kawin',
      },
      dependents_count: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      nationality: {
        type: Sequelize.STRING(60),
        allowNull: false,
        defaultValue: 'Indonesia',
      },
      address: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      phone_whatsapp: {
        type: Sequelize.STRING(30),
        allowNull: false,
      },
      email: {
        type: Sequelize.STRING(120),
        allowNull: true,
      },
      last_education: {
        type: Sequelize.STRING(60),
        allowNull: true,
      },
      profession: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      institution: {
        type: Sequelize.STRING(150),
        allowNull: true,
      },
      position: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      bank_name: {
        type: Sequelize.STRING(80),
        allowNull: true,
      },
      bank_account_number: {
        type: Sequelize.STRING(50),
        allowNull: true,
      },
      bank_account_holder: {
        type: Sequelize.STRING(150),
        allowNull: true,
      },
      bank_branch: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      membership_type: {
        type: Sequelize.ENUM('Anggota Biasa', 'Anggota Luar Biasa', 'Anggota Kehormatan', 'Pengurus'),
        allowNull: false,
        defaultValue: 'Anggota Biasa',
      },
      status: {
        type: Sequelize.ENUM('active', 'inactive', 'pending', 'suspended'),
        allowNull: false,
        defaultValue: 'active',
      },
      joined_date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      special_notes: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      photo_path: {
        type: Sequelize.STRING(255),
        allowNull: true,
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

    await queryInterface.addIndex('members', ['full_name'], { name: 'idx_members_full_name' });
    await queryInterface.addIndex('members', ['status'], { name: 'idx_members_status' });
    await queryInterface.addIndex('members', ['membership_type'], { name: 'idx_members_type' });
    await queryInterface.addIndex('members', ['joined_date'], { name: 'idx_members_joined_date' });

    // 2. Tabel member_documents
    await queryInterface.createTable('member_documents', {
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
      document_type: {
        type: Sequelize.ENUM('KTP', 'NPWP', 'Pas Foto', 'Buku Rekening', 'Dokumen Pendukung Lainnya'),
        allowNull: false,
        defaultValue: 'Dokumen Pendukung Lainnya',
      },
      title: {
        type: Sequelize.STRING(150),
        allowNull: false,
      },
      file_name: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      file_path: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      mime_type: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      file_size: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
      },
      uploaded_by: {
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
  },

  async down(queryInterface) {
    await queryInterface.dropTable('member_documents');
    await queryInterface.dropTable('members');
  },
};
