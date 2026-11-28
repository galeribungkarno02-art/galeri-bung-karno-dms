const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define(
    'MemberDocument',
    {
      id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
      member_id: { type: DataTypes.CHAR(36), allowNull: false },
      document_type: {
        type: DataTypes.ENUM('KTP', 'NPWP', 'Pas Foto', 'Buku Rekening', 'Dokumen Pendukung Lainnya'),
        defaultValue: 'Dokumen Pendukung Lainnya',
      },
      title: { type: DataTypes.STRING(150), allowNull: false },
      file_name: { type: DataTypes.STRING(255), allowNull: false },
      file_path: { type: DataTypes.STRING(255), allowNull: false },
      mime_type: { type: DataTypes.STRING(100), allowNull: false },
      file_size: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      uploaded_by: { type: DataTypes.CHAR(36), allowNull: true },
    },
    { tableName: 'member_documents', timestamps: true }
  );
};
