'use strict';
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('activities', {
      id: { type: Sequelize.CHAR(36), primaryKey: true, allowNull: false },
      activity_code: { type: Sequelize.STRING(50), allowNull: false, unique: true },
      title: { type: Sequelize.STRING(255), allowNull: false },
      category: { type: Sequelize.ENUM('RAPAT', 'SEMINAR_DIALOG', 'SOSIAL_BUDAYA', 'PELATIHAN', 'PERINGATAN_NASIONAL', 'LAINNYA'), defaultValue: 'RAPAT', allowNull: false },
      activity_date: { type: Sequelize.DATEONLY, allowNull: false },
      start_time: { type: Sequelize.STRING(10), allowNull: true },
      end_time: { type: Sequelize.STRING(10), allowNull: true },
      location: { type: Sequelize.STRING(255), allowNull: false },
      status: { type: Sequelize.ENUM('DIRENCANAKAN', 'BERLANGSUNG', 'SELESAI', 'DIBATALKAN'), defaultValue: 'DIRENCANAKAN', allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      created_by: { type: Sequelize.CHAR(36), allowNull: true, references: { model: 'users', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'SET NULL' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') }
    });
    await queryInterface.addIndex('activities', ['activity_date']);
    await queryInterface.addIndex('activities', ['status']);
  },
  async down(queryInterface) { await queryInterface.dropTable('activities'); }
};
