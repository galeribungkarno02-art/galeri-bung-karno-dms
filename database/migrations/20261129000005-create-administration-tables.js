'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Tabel letters_in (Surat Masuk)
    await queryInterface.createTable('letters_in', {
      id: {
        type: Sequelize.CHAR(36),
        primaryKey: true,
        allowNull: false,
      },
      letter_number: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      letter_date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      received_date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      sender: {
        type: Sequelize.STRING(180),
        allowNull: false,
      },
      subject: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      disposition_target: {
        type: Sequelize.STRING(150),
        allowNull: true,
      },
      notes: {
        type: Sequelize.TEXT,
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
        type: Sequelize.ENUM('baru', 'didisposisi', 'diproses', 'selesai', 'diarsipkan'),
        allowNull: false,
        defaultValue: 'baru',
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

    await queryInterface.addIndex('letters_in', ['letter_date'], { name: 'idx_letters_in_date' });
    await queryInterface.addIndex('letters_in', ['status'], { name: 'idx_letters_in_status' });

    // 2. Tabel letters_out (Surat Keluar)
    await queryInterface.createTable('letters_out', {
      id: {
        type: Sequelize.CHAR(36),
        primaryKey: true,
        allowNull: false,
      },
      letter_number: {
        type: Sequelize.STRING(100),
        allowNull: false,
        unique: true,
      },
      letter_date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      recipient: {
        type: Sequelize.STRING(180),
        allowNull: false,
      },
      subject: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      content: {
        type: Sequelize.TEXT('long'),
        allowNull: false,
      },
      person_in_charge: {
        type: Sequelize.STRING(150),
        allowNull: false,
      },
      signer_title: {
        type: Sequelize.STRING(120),
        allowNull: true,
        defaultValue: 'Ketua Umum Galeri Bung Karno',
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
        type: Sequelize.ENUM('draft', 'menunggu_ttd', 'terkirim', 'diarsipkan'),
        allowNull: false,
        defaultValue: 'draft',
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

    await queryInterface.addIndex('letters_out', ['letter_date'], { name: 'idx_letters_out_date' });
    await queryInterface.addIndex('letters_out', ['status'], { name: 'idx_letters_out_status' });

    // 3. Tabel dispositions (Disposisi Surat Masuk)
    await queryInterface.createTable('dispositions', {
      id: {
        type: Sequelize.CHAR(36),
        primaryKey: true,
        allowNull: false,
      },
      letter_in_id: {
        type: Sequelize.CHAR(36),
        allowNull: false,
        references: { model: 'letters_in', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      assigned_to: {
        type: Sequelize.STRING(150),
        allowNull: false,
      },
      instruction: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      due_date: {
        type: Sequelize.DATEONLY,
        allowNull: true,
      },
      notes: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      status: {
        type: Sequelize.ENUM('belum_diproses', 'sedang_diproses', 'selesai'),
        allowNull: false,
        defaultValue: 'belum_diproses',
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

    // 4. Tabel documents (Arsip Digital / Document Management System)
    await queryInterface.createTable('documents', {
      id: {
        type: Sequelize.CHAR(36),
        primaryKey: true,
        allowNull: false,
      },
      document_code: {
        type: Sequelize.STRING(50),
        allowNull: false,
        unique: true,
      },
      title: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      category: {
        type: Sequelize.ENUM(
          'KTP',
          'NPWP',
          'Pas foto',
          'Buku rekening',
          'Dokumen anggota',
          'SK pengurus',
          'Proposal',
          'Laporan',
          'Surat masuk',
          'Surat keluar',
          'Dokumen organisasi',
          'Dokumen lainnya'
        ),
        allowNull: false,
        defaultValue: 'Dokumen organisasi',
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      tags: {
        type: Sequelize.STRING(255),
        allowNull: true,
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
        type: Sequelize.STRING(120),
        allowNull: false,
      },
      file_size: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
      },
      access_level: {
        type: Sequelize.ENUM('public_internal', 'staff_only', 'admin_only'),
        allowNull: false,
        defaultValue: 'staff_only',
      },
      status: {
        type: Sequelize.ENUM('active', 'archived'),
        allowNull: false,
        defaultValue: 'active',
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

    await queryInterface.addIndex('documents', ['category'], { name: 'idx_documents_category' });
    await queryInterface.addIndex('documents', ['access_level'], { name: 'idx_documents_access' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('documents');
    await queryInterface.dropTable('dispositions');
    await queryInterface.dropTable('letters_out');
    await queryInterface.dropTable('letters_in');
  },
};
