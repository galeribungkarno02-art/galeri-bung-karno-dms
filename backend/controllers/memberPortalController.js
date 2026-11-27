const db = require('../models');

exports.getMyPortalData = async (req, res) => {
  try {
    const userId = req.user && (req.user.id || req.user.userId);
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Sesi pengguna tidak valid.' });
    }

    const UserModel = db.User || db.users;
    const MemberModel = db.Member || db.members;
    const EventModel = db.Event || db.events;

    let user = null;
    if (UserModel) {
      user = await UserModel.findByPk(userId, {
        attributes: { exclude: ['password', 'password_hash'] }
      });
    }

    if (!user) {
      return res.status(404).json({ success: false, message: 'Data akun tidak ditemukan.' });
    }

    let member = null;
    if (MemberModel) {
      const whereClause = [];
      if (MemberModel.rawAttributes && MemberModel.rawAttributes.user_id) {
        whereClause.push({ user_id: userId });
      }
      if (user.email && MemberModel.rawAttributes && MemberModel.rawAttributes.email) {
        whereClause.push({ email: user.email });
      }
      if (whereClause.length > 0) {
        member = await MemberModel.findOne({
          where: { [db.Sequelize.Op.or]: whereClause }
        });
      }
    }

    let events = [];
    if (EventModel) {
      const orderCol = (EventModel.rawAttributes && EventModel.rawAttributes.event_date) ? 'event_date' : 'id';
      events = await EventModel.findAll({
        order: [[orderCol, 'DESC']],
        limit: 5
      });
    }

    return res.json({
      success: true,
      data: { user, member, events }
    });
  } catch (err) {
    console.error('Error getMyPortalData:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateMyProfile = async (req, res) => {
  try {
    const userId = req.user && (req.user.id || req.user.userId);
    const { full_name, phone, address } = req.body;
    const UserModel = db.User || db.users;
    const MemberModel = db.Member || db.members;

    const user = await UserModel.findByPk(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    }

    if (full_name && UserModel.rawAttributes.full_name) {
      user.full_name = full_name.trim();
      await user.save();
    }

    if (MemberModel && user.email) {
      const member = await MemberModel.findOne({ where: { email: user.email } });
      if (member) {
        if (full_name && MemberModel.rawAttributes.full_name) member.full_name = full_name.trim();
        if (phone !== undefined && MemberModel.rawAttributes.phone) member.phone = phone.trim();
        if (address !== undefined && MemberModel.rawAttributes.address) member.address = address.trim();
        await member.save();
      }
    }

    return res.json({ success: true, message: 'Profil anggota berhasil diperbarui.' });
  } catch (err) {
    console.error('Error updateMyProfile:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};
