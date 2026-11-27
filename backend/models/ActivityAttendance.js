const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
module.exports = sequelize.define('ActivityAttendance', {
  id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
  activity_id: { type: DataTypes.CHAR(36), allowNull: false },
  member_id: { type: DataTypes.CHAR(36), allowNull: false },
  attendance_status: { type: DataTypes.ENUM('HADIR', 'IZIN', 'SAKIT', 'ALPA'), defaultValue: 'HADIR' },
  check_in_method: { type: DataTypes.ENUM('MANUAL', 'QR_CARD'), defaultValue: 'MANUAL' },
  check_in_time: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  notes: { type: DataTypes.STRING(255), allowNull: true },
  recorded_by: { type: DataTypes.CHAR(36), allowNull: true }
}, { tableName: 'activity_attendances' });
