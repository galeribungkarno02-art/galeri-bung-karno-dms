const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define(
    'MemberCard',
    {
      id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
      member_id: { type: DataTypes.CHAR(36), allowNull: false },
      card_number: { type: DataTypes.STRING(40), allowNull: false, unique: true },
      verification_token: { type: DataTypes.STRING(128), allowNull: false, unique: true },
      issued_date: { type: DataTypes.DATEONLY, allowNull: false },
      expired_date: { type: DataTypes.DATEONLY, allowNull: true },
      status: { type: DataTypes.ENUM('active', 'revoked', 'expired'), defaultValue: 'active' },
      issued_by: { type: DataTypes.CHAR(36), allowNull: true },
    },
    { tableName: 'member_cards', timestamps: true }
  );
};
