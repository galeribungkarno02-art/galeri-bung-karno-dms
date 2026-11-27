const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const MemberDocument = sequelize.define('MemberDocument', {
  id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
  member_id: { type: DataTypes.CHAR(36), allowNull: false },
  document_type: { type: DataTypes.ENUM('KTP', 'NPWP', 'PAS_FOTO', 'BUKU_REKENING', 'DOKUMEN_PENDUKUNG'), allowNull: false },
  original_name: { type: DataTypes.STRING(255), allowNull: false },
  stored_path: { type: DataTypes.STRING(255), allowNull: false },
  mime_type: { type: DataTypes.STRING(100), allowNull: false },
  file_size: { type: DataTypes.INTEGER, allowNull: false },
  uploaded_by: { type: DataTypes.CHAR(36), allowNull: true }
}, { tableName: 'member_documents' });

module.exports = MemberDocument;
