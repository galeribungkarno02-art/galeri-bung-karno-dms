'use strict';
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('activity_attendances', {
      id: { type: Sequelize.CHAR(36), primaryKey: true, allowNull: false },
      activity_id: { type: Sequelize.CHAR(36), allowNull: false, references: { model: 'activities', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE' },
      member_id: { type: Sequelize.CHAR(36), allowNull: false, references: { model: 'members', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE' },
      attendance_status: { type: Sequelize.ENUM('HADIR', 'IZIN', 'SAKIT', 'ALPA'), defaultValue: 'HADIR', allowNull: false },
      check_in_method: { type: Sequelize.ENUM('MANUAL', 'QR_CARD'), defaultValue: 'MANUAL', allowNull: false },
      check_in_time: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      notes: { type: Sequelize.STRING(255), allowNull: true },
      recorded_by: { type: Sequelize.CHAR(36), allowNull: true, references: { model: 'users', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'SET NULL' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') }
    });
    await queryInterface.addIndex('activity_attendances', ['activity_id', 'member_id'], { unique: true });
  },
  async down(queryInterface) { await queryInterface.dropTable('activity_attendances'); }
};
