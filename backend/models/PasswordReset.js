const { DataTypes } = require('sequelize');
module.exports = (sequelize) => sequelize.define('PasswordReset', {
  id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
  user_id: { type: DataTypes.CHAR(36), allowNull: false },
  token_hash: { type: DataTypes.STRING(255), allowNull: false },
  expires_at: { type: DataTypes.DATE, allowNull: false },
  used_at: { type: DataTypes.DATE, allowNull: true },
}, { tableName: 'password_resets', timestamps: true });
