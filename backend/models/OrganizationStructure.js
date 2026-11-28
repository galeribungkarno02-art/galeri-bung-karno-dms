const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define(
    'OrganizationStructure',
    {
      id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
      parent_id: { type: DataTypes.CHAR(36), allowNull: true },
      management_id: { type: DataTypes.CHAR(36), allowNull: true },
      position_name: { type: DataTypes.STRING(120), allowNull: false },
      department: { type: DataTypes.STRING(100), allowNull: true },
      level_order: { type: DataTypes.INTEGER.UNSIGNED, defaultValue: 1 },
      sort_order: { type: DataTypes.INTEGER.UNSIGNED, defaultValue: 1 },
      period: { type: DataTypes.STRING(50), allowNull: false },
      notes: { type: DataTypes.TEXT, allowNull: true },
      status: { type: DataTypes.ENUM('active', 'inactive'), defaultValue: 'active' },
    },
    { tableName: 'organization_structure', timestamps: true }
  );
};
