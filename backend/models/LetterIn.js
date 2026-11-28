const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define(
    'LetterIn',
    {
      id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
      letter_number: { type: DataTypes.STRING(100), allowNull: false },
      letter_date: { type: DataTypes.DATEONLY, allowNull: false },
      received_date: { type: DataTypes.DATEONLY, allowNull: false },
      sender: { type: DataTypes.STRING(180), allowNull: false },
      subject: { type: DataTypes.STRING(255), allowNull: false },
      disposition_target: { type: DataTypes.STRING(150), allowNull: true },
      notes: { type: DataTypes.TEXT, allowNull: true },
      attachment_name: { type: DataTypes.STRING(255), allowNull: true },
      attachment_path: { type: DataTypes.STRING(255), allowNull: true },
      status: { type: DataTypes.ENUM('baru', 'didisposisi', 'diproses', 'selesai', 'diarsipkan'), defaultValue: 'baru' },
      created_by: { type: DataTypes.CHAR(36), allowNull: true },
    },
    { tableName: 'letters_in', timestamps: true }
  );
};
