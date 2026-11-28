const { DataTypes } = require('sequelize');
module.exports = (sequelize) => sequelize.define('RolePermission', {
  id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
  role_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  permission_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
}, { tableName: 'role_permissions', timestamps: true });
