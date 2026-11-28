'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Tabel finance_categories
    await queryInterface.createTable('finance_categories', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        autoIncrement: true,
        primaryKey: true,
      },
      name: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      type: {
        type: Sequelize.ENUM('income', 'expense'),
        allowNull: false,
      },
      description: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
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

    // 2. Tabel finance_transactions
    await queryInterface.createTable('finance_transactions', {
      id: {
        type: Sequelize.CHAR(36),
        primaryKey: true,
        allowNull: false,
      },
      transaction_code: {
        type: Sequelize.STRING(40),
        allowNull: false,
        unique: true,
      },
      category_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'finance_categories', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      transaction_date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      type: {
        type: Sequelize.ENUM('income', 'expense'),
        allowNull: false,
      },
      title: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      income: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
      },
      expense: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
      },
      payment_method: {
        type: Sequelize.ENUM('Tunai', 'Transfer Bank', 'QRIS', 'Cek/Giro'),
        allowNull: false,
        defaultValue: 'Tunai',
      },
      reference_number: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      payer_or_payee: {
        type: Sequelize.STRING(150),
        allowNull: true,
      },
      notes: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      proof_file_name: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      proof_file_path: {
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

    await queryInterface.addIndex('finance_transactions', ['transaction_date'], { name: 'idx_finance_tx_date' });
    await queryInterface.addIndex('finance_transactions', ['type'], { name: 'idx_finance_tx_type' });

    // Seed Kategori Keuangan Standar Organisasi
    const now = new Date();
    await queryInterface.bulkInsert('finance_categories', [
      { id: 1, name: 'Iuran Wajib & Pokok Anggota', type: 'income', description: 'Penerimaan iuran keanggotaan', is_active: true, createdAt: now, updatedAt: now },
      { id: 2, name: 'Donasi & Sumbangan Tidak Mengikat', type: 'income', description: 'Bantuan dan donasi kegiatan galeri', is_active: true, createdAt: now, updatedAt: now },
      { id: 3, name: 'Hibah & Sponsorship Program', type: 'income', description: 'Dukungan mitra untuk kegiatan kebangsaan', is_active: true, createdAt: now, updatedAt: now },
      { id: 4, name: 'Pemasukan Lain-lain', type: 'income', description: 'Penerimaan kas sah lainnya', is_active: true, createdAt: now, updatedAt: now },
      { id: 5, name: 'Operasional Sekretariat & ATK', type: 'expense', description: 'Biaya listrik, internet, alat tulis, dan cetak', is_active: true, createdAt: now, updatedAt: now },
      { id: 6, name: 'Penyelenggaraan Kegiatan & Acara', type: 'expense', description: 'Anggaran seminar, dialog kebangsaan, dan pameran', is_active: true, createdAt: now, updatedAt: now },
      { id: 7, name: 'Perawatan Gedung & Koleksi Galeri', type: 'expense', description: 'Pemeliharaan Gedung Garuda dan arsip sejarah', is_active: true, createdAt: now, updatedAt: now },
      { id: 8, name: 'Konsumsi & Transportasi Rapat', type: 'expense', description: 'Akomodasi rapat pengurus dan tamu', is_active: true, createdAt: now, updatedAt: now },
      { id: 9, name: 'Pengeluaran Lain-lain', type: 'expense', description: 'Pengeluaran operasional lainnya', is_active: true, createdAt: now, updatedAt: now },
    ], { ignoreDuplicates: true });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('finance_transactions');
    await queryInterface.dropTable('finance_categories');
  },
};
