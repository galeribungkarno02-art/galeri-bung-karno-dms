const { DataTypes } = require('sequelize');
module.exports = (sequelize) => sequelize.define('User', {
  id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
  role_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  username: { type: DataTypes.STRING(50), allowNull: false, unique: true },
  email: { type: DataTypes.STRING(120), allowNull: false, unique: true },
  full_name: { type: DataTypes.STRING(150), allowNull: false },
  password_hash: { type: DataTypes.STRING(255), allowNull: false },
  status: { type: DataTypes.ENUM('active', 'inactive', 'locked'), defaultValue: 'active' },
  failed_login_count: { type: DataTypes.INTEGER.UNSIGNED, defaultValue: 0 },
  locked_until: { type: DataTypes.DATE, allowNull: true },
  last_login_at: { type: DataTypes.DATE, allowNull: true },
}, {
  tableName: 'users',
  timestamps: true,
  defaultScope: { attributes: { exclude: ['password_hash'] } },
  scopes: { withSecret: { attributes: {} } },
});
