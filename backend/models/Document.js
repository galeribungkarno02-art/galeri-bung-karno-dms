const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define(
    'Document',
    {
      id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
      document_code: { type: DataTypes.STRING(50), allowNull: false, unique: true },
      title: { type: DataTypes.STRING(200), allowNull: false },
      category: {
        type: DataTypes.ENUM(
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
        defaultValue: 'Dokumen organisasi',
      },
      description: { type: DataTypes.TEXT, allowNull: true },
      tags: { type: DataTypes.STRING(255), allowNull: true },
      file_name: { type: DataTypes.STRING(255), allowNull: false },
      file_path: { type: DataTypes.STRING(255), allowNull: false },
      mime_type: { type: DataTypes.STRING(120), allowNull: false },
      file_size: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      access_level: { type: DataTypes.ENUM('public_internal', 'staff_only', 'admin_only'), defaultValue: 'staff_only' },
      status: { type: DataTypes.ENUM('active', 'archived'), defaultValue: 'active' },
      uploaded_by: { type: DataTypes.CHAR(36), allowNull: true },
    },
    { tableName: 'documents', timestamps: true }
  );
};
