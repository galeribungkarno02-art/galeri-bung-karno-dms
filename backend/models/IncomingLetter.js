const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
module.exports = sequelize.define('IncomingLetter', {
  id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
  agenda_number: { type: DataTypes.STRING(50), allowNull: false, unique: true },
  letter_number: { type: DataTypes.STRING(100), allowNull: false },
  letter_date: { type: DataTypes.DATEONLY, allowNull: false },
  received_date: { type: DataTypes.DATEONLY, allowNull: false },
  sender: { type: DataTypes.STRING(150), allowNull: false },
  subject: { type: DataTypes.STRING(255), allowNull: false },
  classification: { type: DataTypes.ENUM('BIASA', 'PENTING', 'RAHASIA', 'UNDANGAN'), defaultValue: 'BIASA' },
  status: { type: DataTypes.ENUM('DITERIMA', 'DIDISPOSISI', 'SELESAI', 'DIARSIPKAN'), defaultValue: 'DITERIMA' },
  summary: { type: DataTypes.TEXT, allowNull: true },
  file_path: { type: DataTypes.STRING(255), allowNull: true },
  original_file_name: { type: DataTypes.STRING(255), allowNull: true },
  created_by: { type: DataTypes.CHAR(36), allowNull: true }
}, { tableName: 'incoming_letters' });
