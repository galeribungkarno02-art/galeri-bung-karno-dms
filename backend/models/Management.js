const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define(
    'Management',
    {
      id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
      member_id: { type: DataTypes.CHAR(36), allowNull: true },
      full_name: { type: DataTypes.STRING(150), allowNull: false },
      position_title: { type: DataTypes.STRING(120), allowNull: false },
      division: { type: DataTypes.STRING(100), allowNull: true },
      period: { type: DataTypes.STRING(50), allowNull: false },
      phone: { type: DataTypes.STRING(30), allowNull: true },
      email: { type: DataTypes.STRING(120), allowNull: true },
      address: { type: DataTypes.TEXT, allowNull: true },
      job_description: { type: DataTypes.TEXT, allowNull: true },
      photo_path: { type: DataTypes.STRING(255), allowNull: true },
      status: { type: DataTypes.ENUM('active', 'inactive', 'alumni'), defaultValue: 'active' },
      created_by: { type: DataTypes.CHAR(36), allowNull: true },
    },
    { tableName: 'management', timestamps: true }
  );
};
