const { sequelize } = require('../config/database');
const Role = require('./Role');
const Permission = require('./Permission');
const User = require('./User');
const LoginAttempt = require('./LoginAttempt');
const PasswordReset = require('./PasswordReset');
const Member = require('./Member');
const MemberDocument = require('./MemberDocument');
const MemberCard = require('./MemberCard');
const OrganizationPosition = require('./OrganizationPosition');
const ManagementBoard = require('./ManagementBoard');
const IncomingLetter = require('./IncomingLetter');
const OutgoingLetter = require('./OutgoingLetter');
const LetterDisposition = require('./LetterDisposition');
const DocumentCategory = require('./DocumentCategory');
const ArchiveDocument = require('./ArchiveDocument');
const Activity = require('./Activity');
const ActivityCommittee = require('./ActivityCommittee');
const ActivityAttendance = require('./ActivityAttendance');
const FinanceCategory = require('./FinanceCategory');
const FinanceTransaction = require('./FinanceTransaction');

Role.hasMany(User, { foreignKey: 'role_id', as: 'users' });
User.belongsTo(Role, { foreignKey: 'role_id', as: 'role' });
Role.belongsToMany(Permission, { through: 'role_permissions', foreignKey: 'role_id', otherKey: 'permission_id', as: 'permissions' });
Permission.belongsToMany(Role, { through: 'role_permissions', foreignKey: 'permission_id', otherKey: 'role_id', as: 'roles' });
User.hasMany(LoginAttempt, { foreignKey: 'user_id', as: 'loginAttempts' });
LoginAttempt.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
User.hasMany(PasswordReset, { foreignKey: 'user_id', as: 'passwordResets' });
PasswordReset.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
User.hasOne(Member, { foreignKey: 'user_id', as: 'memberProfile' });
Member.belongsTo(User, { foreignKey: 'user_id', as: 'userAccount' });
Member.hasMany(MemberDocument, { foreignKey: 'member_id', as: 'documents' });
MemberDocument.belongsTo(Member, { foreignKey: 'member_id', as: 'member' });
Member.hasMany(MemberCard, { foreignKey: 'member_id', as: 'cards' });
MemberCard.belongsTo(Member, { foreignKey: 'member_id', as: 'member' });
OrganizationPosition.hasMany(OrganizationPosition, { foreignKey: 'parent_id', as: 'subPositions' });
OrganizationPosition.belongsTo(OrganizationPosition, { foreignKey: 'parent_id', as: 'parentPosition' });
OrganizationPosition.hasMany(ManagementBoard, { foreignKey: 'position_id', as: 'officials' });
ManagementBoard.belongsTo(OrganizationPosition, { foreignKey: 'position_id', as: 'position' });
Member.hasMany(ManagementBoard, { foreignKey: 'member_id', as: 'boardAssignments' });
ManagementBoard.belongsTo(Member, { foreignKey: 'member_id', as: 'member' });
IncomingLetter.hasMany(LetterDisposition, { foreignKey: 'incoming_letter_id', as: 'dispositions' });
LetterDisposition.belongsTo(IncomingLetter, { foreignKey: 'incoming_letter_id', as: 'incomingLetter' });
ManagementBoard.hasMany(LetterDisposition, { foreignKey: 'assigned_to_board_id', as: 'assignedDispositions' });
LetterDisposition.belongsTo(ManagementBoard, { foreignKey: 'assigned_to_board_id', as: 'assignedBoard' });
DocumentCategory.hasMany(ArchiveDocument, { foreignKey: 'category_id', as: 'documents' });
ArchiveDocument.belongsTo(DocumentCategory, { foreignKey: 'category_id', as: 'category' });
User.hasMany(ArchiveDocument, { foreignKey: 'uploaded_by', as: 'uploadedArchives' });
ArchiveDocument.belongsTo(User, { foreignKey: 'uploaded_by', as: 'uploader' });
Activity.hasMany(ActivityCommittee, { foreignKey: 'activity_id', as: 'committees' });
ActivityCommittee.belongsTo(Activity, { foreignKey: 'activity_id', as: 'activity' });
Member.hasMany(ActivityCommittee, { foreignKey: 'member_id', as: 'committeeAssignments' });
ActivityCommittee.belongsTo(Member, { foreignKey: 'member_id', as: 'member' });
Activity.hasMany(ActivityAttendance, { foreignKey: 'activity_id', as: 'attendances' });
ActivityAttendance.belongsTo(Activity, { foreignKey: 'activity_id', as: 'activity' });
Member.hasMany(ActivityAttendance, { foreignKey: 'member_id', as: 'attendances' });
ActivityAttendance.belongsTo(Member, { foreignKey: 'member_id', as: 'member' });

// Relasi Keuangan
FinanceCategory.hasMany(FinanceTransaction, { foreignKey: 'category_id', as: 'transactions' });
FinanceTransaction.belongsTo(FinanceCategory, { foreignKey: 'category_id', as: 'category' });
Activity.hasMany(FinanceTransaction, { foreignKey: 'activity_id', as: 'expenses' });
FinanceTransaction.belongsTo(Activity, { foreignKey: 'activity_id', as: 'activity' });

module.exports = {
  sequelize, Role, Permission, User, LoginAttempt, PasswordReset,
  Member, MemberDocument, MemberCard, OrganizationPosition, ManagementBoard,
  IncomingLetter, OutgoingLetter, LetterDisposition, DocumentCategory, ArchiveDocument,
  Activity, ActivityCommittee, ActivityAttendance, FinanceCategory, FinanceTransaction
};
