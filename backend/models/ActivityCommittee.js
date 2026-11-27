const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
module.exports = sequelize.define('ActivityCommittee', {
  id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
  activity_id: { type: DataTypes.CHAR(36), allowNull: false },
  member_id: { type: DataTypes.CHAR(36), allowNull: false },
  role_in_committee: { type: DataTypes.STRING(100), allowNull: false },
  notes: { type: DataTypes.STRING(255), allowNull: true }
}, { tableName: 'activity_committees' });
