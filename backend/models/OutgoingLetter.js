const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
module.exports = sequelize.define('OutgoingLetter', {
  id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
  letter_number: { type: DataTypes.STRING(100), allowNull: false, unique: true },
  letter_date: { type: DataTypes.DATEONLY, allowNull: false },
  recipient: { type: DataTypes.STRING(150), allowNull: false },
  subject: { type: DataTypes.STRING(255), allowNull: false },
  classification: { type: DataTypes.ENUM('BIASA', 'PENTING', 'RAHASIA', 'UNDANGAN', 'SK'), defaultValue: 'BIASA' },
  status: { type: DataTypes.ENUM('DRAFT', 'MENUNGGU_TTD', 'TERKIRIM', 'DIARSIPKAN'), defaultValue: 'DRAFT' },
  content_summary: { type: DataTypes.TEXT, allowNull: true },
  file_path: { type: DataTypes.STRING(255), allowNull: true },
  original_file_name: { type: DataTypes.STRING(255), allowNull: true },
  created_by: { type: DataTypes.CHAR(36), allowNull: true }
}, { tableName: 'outgoing_letters' });
