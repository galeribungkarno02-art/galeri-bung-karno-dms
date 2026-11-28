const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define(
    'Activity',
    {
      id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
      activity_code: { type: DataTypes.STRING(40), allowNull: false, unique: true },
      title: { type: DataTypes.STRING(200), allowNull: false },
      category: { type: DataTypes.STRING(80), defaultValue: 'Kegiatan Organisasi' },
      activity_date: { type: DataTypes.DATEONLY, allowNull: false },
      start_time: { type: DataTypes.STRING(10), allowNull: true },
      end_time: { type: DataTypes.STRING(10), allowNull: true },
      location: { type: DataTypes.STRING(200), allowNull: false },
      person_in_charge: { type: DataTypes.STRING(150), allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: true },
      documentation_photo: { type: DataTypes.STRING(255), allowNull: true },
      attachment_path: { type: DataTypes.STRING(255), allowNull: true },
      attachment_name: { type: DataTypes.STRING(255), allowNull: true },
      status: { type: DataTypes.ENUM('rencana', 'berlangsung', 'selesai', 'dibatalkan'), defaultValue: 'rencana' },
      created_by: { type: DataTypes.CHAR(36), allowNull: true },
    },
    { tableName: 'activities', timestamps: true }
  );
};
