const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define(
    'Disposition',
    {
      id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
      letter_in_id: { type: DataTypes.CHAR(36), allowNull: false },
      assigned_to: { type: DataTypes.STRING(150), allowNull: false },
      instruction: { type: DataTypes.TEXT, allowNull: false },
      due_date: { type: DataTypes.DATEONLY, allowNull: true },
      notes: { type: DataTypes.TEXT, allowNull: true },
      status: { type: DataTypes.ENUM('belum_diproses', 'sedang_diproses', 'selesai'), defaultValue: 'belum_diproses' },
      created_by: { type: DataTypes.CHAR(36), allowNull: true },
    },
    { tableName: 'dispositions', timestamps: true }
  );
};
