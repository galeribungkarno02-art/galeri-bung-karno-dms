const { DataTypes } = require('sequelize');
module.exports = (sequelize) => sequelize.define('LoginAttempt', {
  id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
  user_id: { type: DataTypes.CHAR(36), allowNull: true },
  identifier: { type: DataTypes.STRING(120), allowNull: false },
  ip_address: { type: DataTypes.STRING(64), allowNull: true },
  user_agent: { type: DataTypes.STRING(255), allowNull: true },
  is_success: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  failure_reason: { type: DataTypes.STRING(255), allowNull: true },
}, { tableName: 'login_attempts', timestamps: true });
