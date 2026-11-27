'use strict';
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const roles = [
      { id: uuidv4(), code: 'SUPER_ADMIN', name: 'Super Administrator', description: 'Akses penuh seluruh sistem, konfigurasi, backup, dan manajemen akun.', status: 'ACTIVE', created_at: now, updated_at: now },
      { id: uuidv4(), code: 'ADMIN', name: 'Administrator', description: 'Mengelola anggota, administrasi surat, kegiatan, dokumen, dan laporan.', status: 'ACTIVE', created_at: now, updated_at: now },
      { id: uuidv4(), code: 'OPERATOR', name: 'Operator Administrasi', description: 'Input dan edit data anggota sesuai izin, unggah dokumen, administrasi harian.', status: 'ACTIVE', created_at: now, updated_at: now },
      { id: uuidv4(), code: 'PENGURUS', name: 'Pengurus Organisasi', description: 'Melihat data organisasi sesuai kewenangan, laporan, dan pemantauan kegiatan.', status: 'ACTIVE', created_at: now, updated_at: now },
      { id: uuidv4(), code: 'ANGGOTA', name: 'Anggota', description: 'Melihat profil pribadi, kartu anggota digital, dan pengumuman resmi.', status: 'ACTIVE', created_at: now, updated_at: now }
    ];
    await queryInterface.bulkInsert('roles', roles);
    const roleMap = {};
    roles.forEach((r) => { roleMap[r.code] = r.id; });

    const permissionsList = [
      { code: 'dashboard.view', module: 'DASHBOARD', description: 'Melihat dashboard statistik' },
      { code: 'members.view', module: 'MEMBERS', description: 'Melihat daftar dan detail anggota' },
      { code: 'members.create', module: 'MEMBERS', description: 'Menambah data anggota baru' },
      { code: 'members.update', module: 'MEMBERS', description: 'Mengubah data anggota' },
      { code: 'members.delete', module: 'MEMBERS', description: 'Menghapus data anggota' },
      { code: 'members.export', module: 'MEMBERS', description: 'Ekspor dan cetak data anggota' },
      { code: 'cards.manage', module: 'CARDS', description: 'Generate dan kelola kartu anggota digital' },
      { code: 'management.manage', module: 'ORGANIZATION', description: 'Mengelola data pengurus dan struktur organisasi' },
      { code: 'letters.manage', module: 'LETTERS', description: 'Mengelola surat masuk, surat keluar, dan disposisi' },
      { code: 'documents.manage', module: 'DOCUMENTS', description: 'Mengelola arsip digital dan dokumen' },
      { code: 'activities.manage', module: 'ACTIVITIES', description: 'Mengelola kegiatan, agenda, dan kehadiran' },
      { code: 'finance.view', module: 'FINANCE', description: 'Melihat laporan dan transaksi keuangan' },
      { code: 'finance.manage', module: 'FINANCE', description: 'Mencatat pemasukan dan pengeluaran organisasi' },
      { code: 'announcements.manage', module: 'INFORMATION', description: 'Mengelola pengumuman dan notifikasi' },
      { code: 'reports.view', module: 'REPORTS', description: 'Melihat dan mencetak laporan organisasi' },
      { code: 'users.manage', module: 'SYSTEM', description: 'Mengelola akun pengguna dan hak akses' },
      { code: 'settings.manage', module: 'SYSTEM', description: 'Mengubah pengaturan aplikasi' },
      { code: 'backups.manage', module: 'SYSTEM', description: 'Melakukan backup dan restore database' },
      { code: 'audit.view', module: 'SYSTEM', description: 'Melihat audit log sistem' }
    ];
    const permissions = permissionsList.map((p) => ({ id: uuidv4(), code: p.code, module: p.module, description: p.description, created_at: now, updated_at: now }));
    await queryInterface.bulkInsert('permissions', permissions);
    const permMap = {};
    permissions.forEach((p) => { permMap[p.code] = p.id; });

    const matrix = {
      SUPER_ADMIN: permissions.map((p) => p.code),
      ADMIN: ['dashboard.view', 'members.view', 'members.create', 'members.update', 'members.export', 'cards.manage', 'management.manage', 'letters.manage', 'documents.manage', 'activities.manage', 'finance.view', 'announcements.manage', 'reports.view'],
      OPERATOR: ['dashboard.view', 'members.view', 'members.create', 'members.update', 'cards.manage', 'letters.manage', 'documents.manage', 'activities.manage'],
      PENGURUS: ['dashboard.view', 'members.view', 'finance.view', 'reports.view'],
      ANGGOTA: ['dashboard.view']
    };
    const rolePermissions = [];
    Object.entries(matrix).forEach(([roleCode, permCodes]) => {
      permCodes.forEach((permCode) => {
        rolePermissions.push({ id: uuidv4(), role_id: roleMap[roleCode], permission_id: permMap[permCode], created_at: now, updated_at: now });
      });
    });
    await queryInterface.bulkInsert('role_permissions', rolePermissions);

    const passwordHash = await bcrypt.hash('GbkAdmin2026', 12);
    await queryInterface.bulkInsert('users', [{
      id: uuidv4(), role_id: roleMap.SUPER_ADMIN, username: 'admin', email: 'galeribungkarno02@gmail.com',
      full_name: 'Super Administrator Galeri Bung Karno', password_hash: passwordHash, status: 'ACTIVE',
      failed_login_count: 0, created_at: now, updated_at: now
    }]);
  },
  async down(queryInterface) {
    await queryInterface.bulkDelete('users', null, {});
    await queryInterface.bulkDelete('role_permissions', null, {});
    await queryInterface.bulkDelete('permissions', null, {});
    await queryInterface.bulkDelete('roles', null, {});
  }
};

