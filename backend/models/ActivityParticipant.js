const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define(
    'ActivityParticipant',
    {
      id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
      activity_id: { type: DataTypes.CHAR(36), allowNull: false },
      member_id: { type: DataTypes.CHAR(36), allowNull: true },
      participant_name: { type: DataTypes.STRING(150), allowNull: false },
      participant_role: { type: DataTypes.STRING(80), defaultValue: 'Peserta' },
      phone: { type: DataTypes.STRING(30), allowNull: true },
      institution: { type: DataTypes.STRING(150), allowNull: true },
      registration_status: { type: DataTypes.ENUM('terdaftar', 'dikonfirmasi', 'batal'), defaultValue: 'terdaftar' },
    },
    { tableName: 'activity_participants', timestamps: true }
  );
};
