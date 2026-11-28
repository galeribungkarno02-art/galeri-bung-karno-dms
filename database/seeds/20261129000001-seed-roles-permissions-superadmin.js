'use strict';
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    await queryInterface.bulkInsert('roles', [
      { id: 1, name: 'SUPER ADMIN', slug: 'SUPER_ADMIN', description: 'Akses penuh seluruh modul, konfigurasi, akun, dan backup.', createdAt: now, updatedAt: now },
      { id: 2, name: 'ADMIN', slug: 'ADMIN', description: 'Mengelola anggota, administrasi, kegiatan, dokumen, dan laporan.', createdAt: now, updatedAt: now },
      { id: 3, name: 'OPERATOR', slug: 'OPERATOR', description: 'Input/edit data anggota sesuai izin, upload dokumen, administrasi harian.', createdAt: now, updatedAt: now },
      { id: 4, name: 'PENGURUS', slug: 'PENGURUS', description: 'Melihat data organisasi, laporan, dan memantau kegiatan.', createdAt: now, updatedAt: now },
      { id: 5, name: 'ANGGOTA', slug: 'ANGGOTA', description: 'Melihat profil sendiri, kartu anggota digital, dan informasi organisasi.', createdAt: now, updatedAt: now },
    ], { ignoreDuplicates: true });

    await queryInterface.bulkInsert('permissions', [
      { id: 1, name: 'Kelola Pengguna & Role', slug: 'users.manage', module: 'users', description: 'CRUD akun pengguna dan pengaturan hak akses', createdAt: now, updatedAt: now },
      { id: 2, name: 'Kelola Data Anggota', slug: 'members.manage', module: 'members', description: 'CRUD data anggota dan verifikasi', createdAt: now, updatedAt: now },
      { id: 3, name: 'Lihat Data Anggota', slug: 'members.view', module: 'members', description: 'Melihat direktori dan detail anggota', createdAt: now, updatedAt: now },
      { id: 4, name: 'Kelola Persuratan & Arsip', slug: 'administration.manage', module: 'administration', description: 'CRUD surat masuk/keluar, disposisi, dan arsip digital', createdAt: now, updatedAt: now },
      { id: 5, name: 'Kelola Kegiatan', slug: 'activities.manage', module: 'activities', description: 'CRUD agenda kegiatan dan absensi', createdAt: now, updatedAt: now },
      { id: 6, name: 'Kelola Keuangan', slug: 'finance.manage', module: 'finance', description: 'Pencatatan pemasukan, pengeluaran, dan laporan kas', createdAt: now, updatedAt: now },
      { id: 7, name: 'Lihat Laporan Organisasi', slug: 'reports.view', module: 'reports', description: 'Mengakses laporan statistik dan ekspor PDF/Excel', createdAt: now, updatedAt: now },
      { id: 8, name: 'Backup & Konfigurasi Sistem', slug: 'system.backup', module: 'system', description: 'Backup/restore database dan pengaturan aplikasi', createdAt: now, updatedAt: now },
      { id: 9, name: 'Akses Profil & KTA Pribadi', slug: 'self.profile', module: 'profile', description: 'Melihat profil dan kartu anggota sendiri', createdAt: now, updatedAt: now },
    ], { ignoreDuplicates: true });

    const rolePermPairs = [
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((pid) => ({ role_id: 1, permission_id: pid, createdAt: now, updatedAt: now })),
      ...[2, 3, 4, 5, 6, 7, 9].map((pid) => ({ role_id: 2, permission_id: pid, createdAt: now, updatedAt: now })),
      ...[2, 3, 4, 5, 9].map((pid) => ({ role_id: 3, permission_id: pid, createdAt: now, updatedAt: now })),
      ...[3, 7, 9].map((pid) => ({ role_id: 4, permission_id: pid, createdAt: now, updatedAt: now })),
      { role_id: 5, permission_id: 9, createdAt: now, updatedAt: now },
    ];
    await queryInterface.bulkInsert('role_permissions', rolePermPairs, { ignoreDuplicates: true });

    const passwordHash = await bcrypt.hash('AdminGbk@2026', 12);
    await queryInterface.bulkInsert('users', [{
      id: uuidv4(),
      role_id: 1,
      username: 'superadmin',
      email: 'admin@galeribungkarno.or.id',
      full_name: 'Super Admin Galeri Bung Karno',
      password_hash: passwordHash,
      status: 'active',
      failed_login_count: 0,
      createdAt: now,
      updatedAt: now,
    }], { ignoreDuplicates: true });
  },
  async down(queryInterface) {
    await queryInterface.bulkDelete('users', { username: 'superadmin' }, {});
    await queryInterface.bulkDelete('role_permissions', null, {});
    await queryInterface.bulkDelete('permissions', null, {});
    await queryInterface.bulkDelete('roles', null, {});
  },
};
