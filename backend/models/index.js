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
};
