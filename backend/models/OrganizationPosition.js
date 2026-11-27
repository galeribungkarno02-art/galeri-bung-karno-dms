const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const OrganizationPosition = sequelize.define('OrganizationPosition', {
  id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
  parent_id: { type: DataTypes.CHAR(36), allowNull: true },
  code: { type: DataTypes.STRING(50), allowNull: false, unique: true },
  title: { type: DataTypes.STRING(150), allowNull: false },
  division: { type: DataTypes.STRING(100), allowNull: true },
  level_order: { type: DataTypes.INTEGER, defaultValue: 1 },
  description: { type: DataTypes.TEXT, allowNull: true }
}, { tableName: 'organization_positions' });

module.exports = OrganizationPosition;
