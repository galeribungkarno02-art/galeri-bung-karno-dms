const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const MemberCard = sequelize.define('MemberCard', {
  id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
  member_id: { type: DataTypes.CHAR(36), allowNull: false },
  card_number: { type: DataTypes.STRING(40), allowNull: false, unique: true },
  verification_token: { type: DataTypes.STRING(128), allowNull: false, unique: true },
  issued_at: { type: DataTypes.DATEONLY, allowNull: false },
  expires_at: { type: DataTypes.DATEONLY, allowNull: true },
  status: { type: DataTypes.ENUM('ACTIVE', 'REVOKED', 'EXPIRED'), defaultValue: 'ACTIVE' },
  issued_by: { type: DataTypes.CHAR(36), allowNull: true }
}, { tableName: 'member_cards' });

module.exports = MemberCard;
