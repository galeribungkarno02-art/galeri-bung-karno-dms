const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define(
    'Attendance',
    {
      id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
      activity_id: { type: DataTypes.CHAR(36), allowNull: false },
      participant_id: { type: DataTypes.CHAR(36), allowNull: false },
      attendance_status: { type: DataTypes.ENUM('hadir', 'izin', 'sakit', 'alpha'), defaultValue: 'hadir' },
      check_in_time: { type: DataTypes.DATE, allowNull: true },
      notes: { type: DataTypes.STRING(255), allowNull: true },
      recorded_by: { type: DataTypes.CHAR(36), allowNull: true },
    },
    { tableName: 'attendance', timestamps: true }
  );
};
