const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const User = sequelize.define('User', {
  id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
  role_id: { type: DataTypes.CHAR(36), allowNull: false },
  username: { type: DataTypes.STRING(50), allowNull: false, unique: true },
  email: { type: DataTypes.STRING(150), allowNull: false, unique: true },
  full_name: { type: DataTypes.STRING(150), allowNull: false },
  password_hash: { type: DataTypes.STRING(255), allowNull: false },
  avatar_path: { type: DataTypes.STRING(255), allowNull: true },
  status: { type: DataTypes.ENUM('ACTIVE', 'SUSPENDED', 'INACTIVE'), defaultValue: 'ACTIVE', allowNull: false },
  failed_login_count: { type: DataTypes.INTEGER, defaultValue: 0 },
  locked_until: { type: DataTypes.DATE, allowNull: true },
  last_login_at: { type: DataTypes.DATE, allowNull: true },
  last_login_ip: { type: DataTypes.STRING(45), allowNull: true }
}, { tableName: 'users' });

module.exports = User;
