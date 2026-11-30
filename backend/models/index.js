const { Sequelize } = require('sequelize');
const { sequelize } = require('../config/database');

const Role = require('./Role')(sequelize);
const Permission = require('./Permission')(sequelize);
const RolePermission = require('./RolePermission')(sequelize);
const User = require('./User')(sequelize);
const LoginAttempt = require('./LoginAttempt')(sequelize);
const PasswordReset = require('./PasswordReset')(sequelize);
const AuditLog = require('./AuditLog')(sequelize);
const Member = require('./Member')(sequelize);
const MemberDocument = require('./MemberDocument')(sequelize);
const MemberCard = require('./MemberCard')(sequelize);
const Management = require('./Management')(sequelize);
const OrganizationStructure = require('./OrganizationStructure')(sequelize);
const LetterIn = require('./LetterIn')(sequelize);
const LetterOut = require('./LetterOut')(sequelize);
const Disposition = require('./Disposition')(sequelize);
const Document = require('./Document')(sequelize);
const Activity = require('./Activity')(sequelize);
const ActivityParticipant = require('./ActivityParticipant')(sequelize);
const Attendance = require('./Attendance')(sequelize);
const FinanceCategory = require('./FinanceCategory')(sequelize);
const FinanceTransaction = require('./FinanceTransaction')(sequelize);
const Announcement = require('./Announcement')(sequelize);
const Notification = require('./Notification')(sequelize);

Role.hasMany(User, { foreignKey: 'role_id', as: 'users' });
User.belongsTo(Role, { foreignKey: 'role_id', as: 'role' });

Role.belongsToMany(Permission, { through: RolePermission, foreignKey: 'role_id', otherKey: 'permission_id', as: 'permissions' });
Permission.belongsToMany(Role, { through: RolePermission, foreignKey: 'permission_id', otherKey: 'role_id', as: 'roles' });

User.hasMany(LoginAttempt, { foreignKey: 'user_id', as: 'loginAttempts' });
LoginAttempt.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

User.hasMany(PasswordReset, { foreignKey: 'user_id', as: 'passwordResets' });
PasswordReset.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

User.hasMany(AuditLog, { foreignKey: 'user_id', as: 'auditLogs' });
AuditLog.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

User.hasOne(Member, { foreignKey: 'user_id', as: 'memberProfile' });
Member.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
Member.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });

Member.hasMany(MemberDocument, { foreignKey: 'member_id', as: 'documents' });
MemberDocument.belongsTo(Member, { foreignKey: 'member_id', as: 'member' });

Member.hasMany(MemberCard, { foreignKey: 'member_id', as: 'cards' });
MemberCard.belongsTo(Member, { foreignKey: 'member_id', as: 'member' });
MemberCard.belongsTo(User, { foreignKey: 'issued_by', as: 'issuer' });

Member.hasMany(Management, { foreignKey: 'member_id', as: 'managementRecords' });
Management.belongsTo(Member, { foreignKey: 'member_id', as: 'member' });
Management.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });

Management.hasMany(OrganizationStructure, { foreignKey: 'management_id', as: 'structureNodes' });
OrganizationStructure.belongsTo(Management, { foreignKey: 'management_id', as: 'official' });
OrganizationStructure.belongsTo(OrganizationStructure, { foreignKey: 'parent_id', as: 'parent' });
OrganizationStructure.hasMany(OrganizationStructure, { foreignKey: 'parent_id', as: 'children' });

LetterIn.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });
LetterIn.hasMany(Disposition, { foreignKey: 'letter_in_id', as: 'dispositions' });
Disposition.belongsTo(LetterIn, { foreignKey: 'letter_in_id', as: 'letterIn' });
Disposition.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });

LetterOut.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });
Document.belongsTo(User, { foreignKey: 'uploaded_by', as: 'uploader' });

Activity.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });
Activity.hasMany(ActivityParticipant, { foreignKey: 'activity_id', as: 'participants' });
ActivityParticipant.belongsTo(Activity, { foreignKey: 'activity_id', as: 'activity' });
ActivityParticipant.belongsTo(Member, { foreignKey: 'member_id', as: 'member' });

Activity.hasMany(Attendance, { foreignKey: 'activity_id', as: 'attendances' });
Attendance.belongsTo(Activity, { foreignKey: 'activity_id', as: 'activity' });
ActivityParticipant.hasOne(Attendance, { foreignKey: 'participant_id', as: 'attendanceRecord' });
Attendance.belongsTo(ActivityParticipant, { foreignKey: 'participant_id', as: 'participant' });

FinanceCategory.hasMany(FinanceTransaction, { foreignKey: 'category_id', as: 'transactions' });
FinanceTransaction.belongsTo(FinanceCategory, { foreignKey: 'category_id', as: 'category' });
FinanceTransaction.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });

Announcement.belongsTo(User, { foreignKey: 'created_by', as: 'author' });
Announcement.hasMany(Notification, { foreignKey: 'announcement_id', as: 'notifications' });
Notification.belongsTo(Announcement, { foreignKey: 'announcement_id', as: 'announcement' });
Notification.belongsTo(User, { foreignKey: 'user_id', as: 'recipient' });

const SystemSetting = require('./SystemSetting')(sequelize);
const DatabaseBackup = require('./DatabaseBackup')(sequelize);

module.exports = {
  Sequelize,
  sequelize,
  Role,
  Permission,
  RolePermission,
  User,
  LoginAttempt,
  PasswordReset,
  AuditLog,
  Member,
  MemberDocument,
  MemberCard,
  Management,
  OrganizationStructure,
  LetterIn,
  LetterOut,
  Disposition,
  Document,
  Activity,
  ActivityParticipant,
  Attendance,
  FinanceCategory,
  FinanceTransaction,
  Announcement,
  Notification,
  SystemSetting,
  DatabaseBackup,
};

// Asosiasi tunggal DatabaseBackup -> User
if (module.exports.DatabaseBackup && module.exports.User) {
  module.exports.DatabaseBackup.belongsTo(module.exports.User, { foreignKey: 'created_by', as: 'creator' });
}
