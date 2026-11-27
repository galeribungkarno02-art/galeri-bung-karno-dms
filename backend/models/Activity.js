const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
module.exports = sequelize.define('Activity', {
  id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
  activity_code: { type: DataTypes.STRING(50), allowNull: false, unique: true },
  title: { type: DataTypes.STRING(255), allowNull: false },
  category: { type: DataTypes.ENUM('RAPAT', 'SEMINAR_DIALOG', 'SOSIAL_BUDAYA', 'PELATIHAN', 'PERINGATAN_NASIONAL', 'LAINNYA'), defaultValue: 'RAPAT' },
  activity_date: { type: DataTypes.DATEONLY, allowNull: false },
  start_time: { type: DataTypes.STRING(10), allowNull: true },
  end_time: { type: DataTypes.STRING(10), allowNull: true },
  location: { type: DataTypes.STRING(255), allowNull: false },
  status: { type: DataTypes.ENUM('DIRENCANAKAN', 'BERLANGSUNG', 'SELESAI', 'DIBATALKAN'), defaultValue: 'DIRENCANAKAN' },
  description: { type: DataTypes.TEXT, allowNull: true },
  created_by: { type: DataTypes.CHAR(36), allowNull: true }
}, { tableName: 'activities' });
