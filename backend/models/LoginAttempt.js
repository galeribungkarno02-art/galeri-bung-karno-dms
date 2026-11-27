const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const LoginAttempt = sequelize.define('LoginAttempt', {
  id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
  user_id: { type: DataTypes.CHAR(36), allowNull: true },
  username_input: { type: DataTypes.STRING(100), allowNull: false },
  ip_address: { type: DataTypes.STRING(45), allowNull: false },
  user_agent: { type: DataTypes.STRING(255), allowNull: true },
  status: { type: DataTypes.ENUM('SUCCESS', 'FAILED', 'LOCKED'), allowNull: false },
  failure_reason: { type: DataTypes.STRING(150), allowNull: true }
}, { tableName: 'login_attempts' });

module.exports = LoginAttempt;
