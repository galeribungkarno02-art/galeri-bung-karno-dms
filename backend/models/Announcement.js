const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define(
    'Announcement',
    {
      id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
      announcement_code: { type: DataTypes.STRING(40), allowNull: false, unique: true },
      title: { type: DataTypes.STRING(200), allowNull: false },
      category: { type: DataTypes.STRING(80), defaultValue: 'Informasi Umum' },
      priority: { type: DataTypes.ENUM('normal', 'penting', 'mendesak'), defaultValue: 'normal' },
      target_audience: { type: DataTypes.ENUM('all', 'pengurus', 'anggota'), defaultValue: 'all' },
      content: { type: DataTypes.TEXT('long'), allowNull: false },
      publish_date: { type: DataTypes.DATEONLY, allowNull: false },
      expired_date: { type: DataTypes.DATEONLY, allowNull: true },
      attachment_name: { type: DataTypes.STRING(255), allowNull: true },
      attachment_path: { type: DataTypes.STRING(255), allowNull: true },
      status: { type: DataTypes.ENUM('draft', 'published', 'archived'), defaultValue: 'published' },
      created_by: { type: DataTypes.CHAR(36), allowNull: true },
    },
    { tableName: 'announcements', timestamps: true }
  );
};
