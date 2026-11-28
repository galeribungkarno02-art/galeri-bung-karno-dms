const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define(
    'LetterOut',
    {
      id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
      letter_number: { type: DataTypes.STRING(100), allowNull: false, unique: true },
      letter_date: { type: DataTypes.DATEONLY, allowNull: false },
      recipient: { type: DataTypes.STRING(180), allowNull: false },
      subject: { type: DataTypes.STRING(255), allowNull: false },
      content: { type: DataTypes.TEXT('long'), allowNull: false },
      person_in_charge: { type: DataTypes.STRING(150), allowNull: false },
      signer_title: { type: DataTypes.STRING(120), defaultValue: 'Ketua Umum Galeri Bung Karno' },
      attachment_name: { type: DataTypes.STRING(255), allowNull: true },
      attachment_path: { type: DataTypes.STRING(255), allowNull: true },
      status: { type: DataTypes.ENUM('draft', 'menunggu_ttd', 'terkirim', 'diarsipkan'), defaultValue: 'draft' },
      created_by: { type: DataTypes.CHAR(36), allowNull: true },
    },
    { tableName: 'letters_out', timestamps: true }
  );
};
