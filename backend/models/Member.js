const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define(
    'Member',
    {
      id: { type: DataTypes.CHAR(36), defaultValue: DataTypes.UUIDV4, primaryKey: true },
      user_id: { type: DataTypes.CHAR(36), allowNull: true },
      registration_number: { type: DataTypes.STRING(30), allowNull: false, unique: true },
      full_name: { type: DataTypes.STRING(150), allowNull: false },
      nik: { type: DataTypes.STRING(20), allowNull: false, unique: true },
      gender: { type: DataTypes.ENUM('Laki-laki', 'Perempuan'), allowNull: false },
      birth_place: { type: DataTypes.STRING(100), allowNull: false },
      birth_date: { type: DataTypes.DATEONLY, allowNull: false },
      marital_status: { type: DataTypes.ENUM('Belum Kawin', 'Kawin', 'Cerai Hidup', 'Cerai Mati'), defaultValue: 'Belum Kawin' },
      dependents_count: { type: DataTypes.INTEGER.UNSIGNED, defaultValue: 0 },
      nationality: { type: DataTypes.STRING(60), defaultValue: 'Indonesia' },
      address: { type: DataTypes.TEXT, allowNull: false },
      phone_whatsapp: { type: DataTypes.STRING(30), allowNull: false },
      email: { type: DataTypes.STRING(120), allowNull: true },
      last_education: { type: DataTypes.STRING(60), allowNull: true },
      profession: { type: DataTypes.STRING(100), allowNull: true },
      institution: { type: DataTypes.STRING(150), allowNull: true },
      position: { type: DataTypes.STRING(100), allowNull: true },
      bank_name: { type: DataTypes.STRING(80), allowNull: true },
      bank_account_number: { type: DataTypes.STRING(50), allowNull: true },
      bank_account_holder: { type: DataTypes.STRING(150), allowNull: true },
      bank_branch: { type: DataTypes.STRING(100), allowNull: true },
      membership_type: { type: DataTypes.ENUM('Anggota Biasa', 'Anggota Luar Biasa', 'Anggota Kehormatan', 'Pengurus'), defaultValue: 'Anggota Biasa' },
      status: { type: DataTypes.ENUM('active', 'inactive', 'pending', 'suspended'), defaultValue: 'active' },
      joined_date: { type: DataTypes.DATEONLY, allowNull: false },
      special_notes: { type: DataTypes.TEXT, allowNull: true },
      photo_path: { type: DataTypes.STRING(255), allowNull: true },
      created_by: { type: DataTypes.CHAR(36), allowNull: true },
    },
    { tableName: 'members', timestamps: true }
  );
};
