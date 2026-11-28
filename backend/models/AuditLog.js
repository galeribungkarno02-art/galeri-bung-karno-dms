const { DataTypes } = require('sequelize');
module.exports = (sequelize) => sequelize.define('AuditLog', {
  id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
  user_id: { type: DataTypes.CHAR(36), allowNull: true },
  action: { type: DataTypes.STRING(80), allowNull: false },
  module: { type: DataTypes.STRING(60), allowNull: false },
  target_id: { type: DataTypes.STRING(80), allowNull: true },
  description: { type: DataTypes.TEXT, allowNull: true },
  ip_address: { type: DataTypes.STRING(64), allowNull: true },
}, { tableName: 'audit_logs', timestamps: true });
