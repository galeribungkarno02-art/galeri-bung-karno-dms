const fs = require('fs');
const path = require('path');
const db = require('../models');

const AVATAR_DIR = path.join(__dirname, '../../frontend/uploads/avatars');
if (!fs.existsSync(AVATAR_DIR)) fs.mkdirSync(AVATAR_DIR, { recursive: true });

function getSavedAvatarUrl(userId, member) {
  if (member) {
    const dbPhoto = member.photo_url || member.avatar_url || member.foto || member.photo;
    if (dbPhoto) return dbPhoto;
  }
  for (const ext of ['jpg', 'jpeg', 'png', 'webp']) {
    const fp = path.join(AVATAR_DIR, 'member-' + userId + '.' + ext);
    if (fs.existsSync(fp)) return '/uploads/avatars/member-' + userId + '.' + ext + '?v=' + Math.floor(fs.statSync(fp).mtimeMs);
  }
  return null;
}

exports.getMyPortalData = async (req, res) => {
  try {
    const userId = req.user && (req.user.id || req.user.userId);
    if (!userId) return res.status(401).json({ success: false, message: 'Sesi pengguna tidak valid.' });
    const UserModel = db.User || db.users;
    const MemberModel = db.Member || db.members;
    const EventModel = db.Event || db.events;

    const user = UserModel ? await UserModel.findByPk(userId, { attributes: { exclude: ['password', 'password_hash'] } }) : null;
    if (!user) return res.status(404).json({ success: false, message: 'Data akun tidak ditemukan.' });

    let member = null;
    if (MemberModel) {
      const whereClause = [];
      if (MemberModel.rawAttributes && MemberModel.rawAttributes.user_id) whereClause.push({ user_id: userId });
      if (user.email && MemberModel.rawAttributes && MemberModel.rawAttributes.email) whereClause.push({ email: user.email });
      if (whereClause.length > 0) member = await MemberModel.findOne({ where: { [db.Sequelize.Op.or]: whereClause } });
    }

    let events = [];
    if (EventModel) {
      const orderCol = (EventModel.rawAttributes && EventModel.rawAttributes.event_date) ? 'event_date' : 'id';
      events = await EventModel.findAll({ order: [[orderCol, 'DESC']], limit: 5 });
    }

    return res.json({ success: true, data: { user, member, events, avatar_url: getSavedAvatarUrl(userId, member) } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateMyProfile = async (req, res) => {
  try {
    const userId = req.user && (req.user.id || req.user.userId);
    const { full_name, phone, address, photo_base64 } = req.body;
    const UserModel = db.User || db.users;
    const MemberModel = db.Member || db.members;

    const user = await UserModel.findByPk(userId);
    if (!user) return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });

    let savedPhotoUrl = null;
    if (photo_base64 && typeof photo_base64 === 'string' && photo_base64.startsWith('data:image/')) {
      const matches = photo_base64.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/);
      if (!matches) return res.status(400).json({ success: false, message: 'Format gambar harus JPG, PNG, atau WEBP.' });
      const ext = matches[1] === 'jpeg' ? 'jpg' : matches[1];
      const fileName = 'member-' + userId + '.' + ext;
      fs.writeFileSync(path.join(AVATAR_DIR, fileName), Buffer.from(matches[2], 'base64'));
      savedPhotoUrl = '/uploads/avatars/' + fileName + '?v=' + Date.now();
    }

    if (full_name && UserModel.rawAttributes.full_name) user.full_name = full_name.trim();
    if (savedPhotoUrl && UserModel.rawAttributes.avatar_url) user.avatar_url = savedPhotoUrl;
    await user.save();

    if (MemberModel && user.email) {
      const member = await MemberModel.findOne({ where: { email: user.email } });
      if (member) {
        if (full_name && MemberModel.rawAttributes.full_name) member.full_name = full_name.trim();
        if (phone !== undefined && MemberModel.rawAttributes.phone) member.phone = phone.trim();
        if (address !== undefined && MemberModel.rawAttributes.address) member.address = address.trim();
        if (savedPhotoUrl) {
          if (MemberModel.rawAttributes.photo_url) member.photo_url = savedPhotoUrl;
          else if (MemberModel.rawAttributes.foto) member.foto = savedPhotoUrl;
        }
        await member.save();
      }
    }
    return res.json({ success: true, message: 'Profil dan pas foto berhasil diperbarui.', avatar_url: savedPhotoUrl });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

exports.verifyMemberPublic = async (req, res) => {
  try {
    const rawCode = decodeURIComponent(req.params.code || '').trim();
    if (!rawCode) return res.status(400).json({ success: false, message: 'Kode anggota tidak valid.' });
    const UserModel = db.User || db.users;
    const MemberModel = db.Member || db.members;

    let member = null;
    if (MemberModel) {
      const orConditions = [];
      if (MemberModel.rawAttributes.member_code) orConditions.push({ member_code: rawCode });
      if (MemberModel.rawAttributes.registration_number) orConditions.push({ registration_number: rawCode });
      if (MemberModel.rawAttributes.no_anggota) orConditions.push({ no_anggota: rawCode });
      if (orConditions.length > 0) member = await MemberModel.findOne({ where: { [db.Sequelize.Op.or]: orConditions } });
    }

    let user = null;
    if (!member && UserModel && rawCode.toUpperCase().startsWith('GBK-')) {
      const numericId = parseInt(rawCode.replace(/[^0-9]/g, ''), 10);
      if (!isNaN(numericId)) user = await UserModel.findByPk(numericId, { attributes: ['id', 'username', 'full_name', 'status', 'created_at'] });
    }

    if (!member && !user) return res.status(404).json({ success: false, message: 'Data keanggotaan tidak ditemukan.' });

    const targetId = (member && member.user_id) || (user && user.id) || (member && member.id);
    const displayName = (member && (member.full_name || member.nama_lengkap)) || (user && (user.full_name || user.username)) || 'Anggota Galeri';
    const memberNo = (member && (member.member_code || member.registration_number || member.no_anggota)) || ('GBK-' + String(user.id).padStart(4, '0'));
    const status = ((member && member.status) || (user && user.status) || 'AKTIF').toUpperCase();
    const region = (member && (member.address || member.alamat)) || 'Desa Bumi Jawa, Lampung Timur';

    return res.json({
      success: true,
      data: { member_code: memberNo, full_name: displayName, status, region, avatar_url: targetId ? getSavedAvatarUrl(targetId, member) : null, verified_at: new Date().toISOString() }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Gagal memverifikasi keanggotaan.' });
  }
};


exports.registerMemberPublic = async (req, res) => {
  try {
    const { full_name, nik, email, phone, address, birth_place, birth_date, occupation, password, photo_base64 } = req.body;
    if (!full_name || !email || !phone) {
      return res.status(400).json({ success: false, message: 'Nama lengkap, email, dan nomor WhatsApp wajib diisi.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const UserModel = db.User || db.users;
    const MemberModel = db.Member || db.members;
    const RoleModel = db.Role || db.roles;

    // Cek apakah email sudah terdaftar di User atau Member
    if (UserModel) {
      const existingUser = await UserModel.findOne({ where: { email: cleanEmail } });
      if (existingUser) {
        return res.status(409).json({ success: false, message: 'Email ini sudah terdaftar. Silakan langsung masuk (Login).' });
      }
    }
    if (MemberModel && MemberModel.rawAttributes && MemberModel.rawAttributes.email) {
      const existingMember = await MemberModel.findOne({ where: { email: cleanEmail } });
      if (existingMember) {
        return res.status(409).json({ success: false, message: 'Email ini sudah terdaftar dalam data keanggotaan.' });
      }
    }

    // Buat akun User dengan status pending/active terbatas agar bisa login memantau status
    let createdUser = null;
    if (UserModel) {
      const baseUsername = cleanEmail.split('@')[0].replace(/[^a-z0-9._]/g, '') + '_' + Math.floor(100 + Math.random() * 900);
      const rawPass = (password && password.trim().length >= 6) ? password.trim() : 'GbkAnggota2026';
      let hashedPassword = rawPass;
      try {
        const bcrypt = require('bcryptjs');
        hashedPassword = await bcrypt.hash(rawPass, 10);
      } catch (e) {
        try {
          const bcryptNative = require('bcrypt');
          hashedPassword = await bcryptNative.hash(rawPass, 10);
        } catch (e2) {}
      }

      const userPayload = {
        username: baseUsername,
        email: cleanEmail,
        full_name: full_name.trim(),
        status: 'pending'
      };
      if (UserModel.rawAttributes.password) userPayload.password = hashedPassword;
      if (UserModel.rawAttributes.password_hash) userPayload.password_hash = hashedPassword;

      createdUser = await UserModel.create(userPayload);

      // Kaitkan ke role anggota / viewer non-admin jika tabel Role tersedia
      if (RoleModel && createdUser.addRole) {
        const memberRole = await RoleModel.findOne({
          where: { [db.Sequelize.Op.or]: [{ slug: 'member' }, { slug: 'anggota' }, { slug: 'viewer' }] }
        });
        if (memberRole) await createdUser.addRole(memberRole);
      }
    }

    // Simpan file pas foto ke frontend/uploads/avatars
    let savedPhotoUrl = null;
    const fileKey = createdUser ? ('member-' + createdUser.id) : ('reg-' + Date.now());
    if (photo_base64 && typeof photo_base64 === 'string' && photo_base64.startsWith('data:image/')) {
      const matches = photo_base64.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/);
      if (matches) {
        const ext = matches[1] === 'jpeg' ? 'jpg' : matches[1];
        const fileName = fileKey + '.' + ext;
        fs.writeFileSync(path.join(AVATAR_DIR, fileName), Buffer.from(matches[2], 'base64'));
        savedPhotoUrl = '/uploads/avatars/' + fileName + '?v=' + Date.now();
      }
    }

    if (createdUser && savedPhotoUrl && UserModel.rawAttributes.avatar_url) {
      createdUser.avatar_url = savedPhotoUrl;
      await createdUser.save();
    }

    // Simpan ke tabel Members dengan status pending agar muncul di menu Verifikasi Admin
    const regCode = 'GBK-' + new Date().getFullYear() + '-' + String(createdUser ? createdUser.id : Math.floor(1000 + Math.random() * 9000)).padStart(4, '0');
    if (MemberModel) {
      const attrs = MemberModel.rawAttributes || {};
      const mPayload = {};
      if (attrs.user_id && createdUser) mPayload.user_id = createdUser.id;
      if (attrs.member_code) mPayload.member_code = regCode;
      if (attrs.registration_number) mPayload.registration_number = regCode;
      if (attrs.no_anggota) mPayload.no_anggota = regCode;
      if (attrs.full_name) mPayload.full_name = full_name.trim();
      if (attrs.nama_lengkap) mPayload.nama_lengkap = full_name.trim();
      if (attrs.nik && nik) mPayload.nik = nik.trim();
      if (attrs.email) mPayload.email = cleanEmail;
      if (attrs.phone) mPayload.phone = phone.trim();
      if (attrs.no_hp) mPayload.no_hp = phone.trim();
      if (attrs.address && address) mPayload.address = address.trim();
      if (attrs.alamat && address) mPayload.alamat = address.trim();
      if (attrs.birth_place && birth_place) mPayload.birth_place = birth_place.trim();
      if (attrs.birth_date && birth_date) mPayload.birth_date = birth_date;
      if (attrs.occupation && occupation) mPayload.occupation = occupation.trim();
      if (attrs.status) mPayload.status = 'pending';
      if (savedPhotoUrl) {
        if (attrs.photo_url) mPayload.photo_url = savedPhotoUrl;
        else if (attrs.foto) mPayload.foto = savedPhotoUrl;
      }
      await MemberModel.create(mPayload);
    }

    return res.status(201).json({
      success: true,
      message: 'Pendaftaran berhasil dikirim dan sedang menunggu verifikasi Admin Sekretariat.',
      data: {
        registration_code: regCode,
        full_name: full_name.trim(),
        email: cleanEmail,
        status: 'PENDING'
      }
    });
  } catch (err) {
    console.error('Error registerMemberPublic:', err);
    return res.status(500).json({ success: false, message: 'Gagal memproses pendaftaran: ' + err.message });
  }
};
