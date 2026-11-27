const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const ManagementBoard = sequelize.define('ManagementBoard', {
  id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
  member_id: { type: DataTypes.CHAR(36), allowNull: false },
  position_id: { type: DataTypes.CHAR(36), allowNull: false },
  period_label: { type: DataTypes.STRING(50), allowNull: false },
  sk_number: { type: DataTypes.STRING(100), allowNull: true },
  start_date: { type: DataTypes.DATEONLY, allowNull: false },
  end_date: { type: DataTypes.DATEONLY, allowNull: true },
  status: { type: DataTypes.ENUM('AKTIF', 'DEMISIONER', 'NONAKTIF'), defaultValue: 'AKTIF' },
  notes: { type: DataTypes.TEXT, allowNull: true }
}, { tableName: 'management_boards' });

module.exports = ManagementBoard;
