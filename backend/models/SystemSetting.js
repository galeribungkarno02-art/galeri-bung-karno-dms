const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define(
    'SystemSetting',
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      setting_key: { type: DataTypes.STRING(100), allowNull: false, unique: true },
      setting_value: { type: DataTypes.TEXT, allowNull: true },
      setting_group: { type: DataTypes.STRING(50), defaultValue: 'general' },
      description: { type: DataTypes.STRING(255), allowNull: true },
      updated_by: { type: DataTypes.CHAR(36), allowNull: true },
    },
    { tableName: 'system_settings', timestamps: true }
  );
};
