'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Tabel activities (Kegiatan dan Agenda)
    await queryInterface.createTable('activities', {
      id: {
        type: Sequelize.CHAR(36),
        primaryKey: true,
        allowNull: false,
      },
      activity_code: {
        type: Sequelize.STRING(40),
        allowNull: false,
        unique: true,
      },
      title: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      category: {
        type: Sequelize.STRING(80),
        allowNull: false,
        defaultValue: 'Kegiatan Organisasi',
      },
      activity_date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      start_time: {
        type: Sequelize.STRING(10),
        allowNull: true,
      },
      end_time: {
        type: Sequelize.STRING(10),
        allowNull: true,
      },
      location: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      person_in_charge: {
        type: Sequelize.STRING(150),
        allowNull: false,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      documentation_photo: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      attachment_path: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      attachment_name: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      status: {
        type: Sequelize.ENUM('rencana', 'berlangsung', 'selesai', 'dibatalkan'),
        allowNull: false,
        defaultValue: 'rencana',
      },
      created_by: {
        type: Sequelize.CHAR(36),
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('activities', ['activity_date'], { name: 'idx_activities_date' });
    await queryInterface.addIndex('activities', ['status'], { name: 'idx_activities_status' });

    // 2. Tabel activity_participants (Data Peserta Kegiatan)
    await queryInterface.createTable('activity_participants', {
      id: {
        type: Sequelize.CHAR(36),
        primaryKey: true,
        allowNull: false,
      },
      activity_id: {
        type: Sequelize.CHAR(36),
        allowNull: false,
        references: { model: 'activities', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      member_id: {
        type: Sequelize.CHAR(36),
        allowNull: true,
        references: { model: 'members', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      participant_name: {
        type: Sequelize.STRING(150),
        allowNull: false,
      },
      participant_role: {
        type: Sequelize.STRING(80),
        allowNull: true,
        defaultValue: 'Peserta',
      },
      phone: {
        type: Sequelize.STRING(30),
        allowNull: true,
      },
      institution: {
        type: Sequelize.STRING(150),
        allowNull: true,
      },
      registration_status: {
        type: Sequelize.ENUM('terdaftar', 'dikonfirmasi', 'batal'),
        allowNull: false,
        defaultValue: 'terdaftar',
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('activity_participants', ['activity_id'], { name: 'idx_participants_activity' });

    // 3. Tabel attendance (Daftar Kehadiran Peserta)
    await queryInterface.createTable('attendance', {
      id: {
        type: Sequelize.CHAR(36),
        primaryKey: true,
        allowNull: false,
      },
      activity_id: {
        type: Sequelize.CHAR(36),
        allowNull: false,
        references: { model: 'activities', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      participant_id: {
        type: Sequelize.CHAR(36),
        allowNull: false,
        references: { model: 'activity_participants', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      attendance_status: {
        type: Sequelize.ENUM('hadir', 'izin', 'sakit', 'alpha'),
        allowNull: false,
        defaultValue: 'hadir',
      },
      check_in_time: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      notes: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      recorded_by: {
        type: Sequelize.CHAR(36),
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addConstraint('attendance', {
      fields: ['activity_id', 'participant_id'],
      type: 'unique',
      name: 'uq_activity_participant_attendance',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('attendance');
    await queryInterface.dropTable('activity_participants');
    await queryInterface.dropTable('activities');
  },
};
