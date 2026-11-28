const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define(
    'Notification',
    {
      id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
      user_id: { type: DataTypes.CHAR(36), allowNull: false },
      announcement_id: { type: DataTypes.CHAR(36), allowNull: true },
      title: { type: DataTypes.STRING(200), allowNull: false },
      message: { type: DataTypes.TEXT, allowNull: false },
      type: { type: DataTypes.ENUM('announcement', 'system', 'activity', 'administration'), defaultValue: 'announcement' },
      link_url: { type: DataTypes.STRING(255), allowNull: true },
      is_read: { type: DataTypes.BOOLEAN, defaultValue: false },
      read_at: { type: DataTypes.DATE, allowNull: true },
    },
    { tableName: 'notifications', timestamps: true }
  );
};
