const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define(
    'DatabaseBackup',
    {
      id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
      file_name: { type: DataTypes.STRING(255), allowNull: false },
      file_path: { type: DataTypes.STRING(255), allowNull: false },
      file_size: { type: DataTypes.INTEGER.UNSIGNED, defaultValue: 0 },
      backup_type: { type: DataTypes.ENUM('manual', 'pre_restore'), defaultValue: 'manual' },
      notes: { type: DataTypes.STRING(255), allowNull: true },
      created_by: { type: DataTypes.CHAR(36), allowNull: true },
    },
    { tableName: 'database_backups', timestamps: true }
  );
};
