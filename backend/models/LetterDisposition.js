const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
module.exports = sequelize.define('LetterDisposition', {
  id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
  incoming_letter_id: { type: DataTypes.CHAR(36), allowNull: false },
  assigned_to_board_id: { type: DataTypes.CHAR(36), allowNull: false },
  instruction: { type: DataTypes.TEXT, allowNull: false },
  due_date: { type: DataTypes.DATEONLY, allowNull: true },
  status: { type: DataTypes.ENUM('PENDING', 'DIPROSES', 'SELESAI'), defaultValue: 'PENDING' },
  completion_notes: { type: DataTypes.TEXT, allowNull: true },
  disposed_by: { type: DataTypes.CHAR(36), allowNull: true }
}, { tableName: 'letter_dispositions' });
