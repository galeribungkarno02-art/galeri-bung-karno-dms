const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
module.exports = sequelize.define('ArchiveDocument', {
  id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
  category_id: { type: DataTypes.CHAR(36), allowNull: false },
  document_number: { type: DataTypes.STRING(100), allowNull: true },
  title: { type: DataTypes.STRING(255), allowNull: false },
  document_date: { type: DataTypes.DATEONLY, allowNull: false },
  document_year: { type: DataTypes.INTEGER, allowNull: false },
  access_level: { type: DataTypes.ENUM('PUBLIC', 'MEMBER', 'MANAGEMENT', 'CONFIDENTIAL'), defaultValue: 'MANAGEMENT' },
  description: { type: DataTypes.TEXT, allowNull: true },
  file_path: { type: DataTypes.STRING(255), allowNull: false },
  original_file_name: { type: DataTypes.STRING(255), allowNull: false },
  mime_type: { type: DataTypes.STRING(100), allowNull: false },
  file_size: { type: DataTypes.INTEGER, allowNull: false },
  uploaded_by: { type: DataTypes.CHAR(36), allowNull: true }
}, { tableName: 'archive_documents' });
