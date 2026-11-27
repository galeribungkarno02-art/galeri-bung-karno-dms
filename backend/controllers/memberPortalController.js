const fs = require('fs');
const path = require('path');
const db = require('../models');

const AVATAR_DIR = path.join(__dirname, '../../frontend/uploads/avatars');
const DOC_DIR = path.join(__dirname, '../../frontend/uploads/documents');
if (!fs.existsSync(AVATAR_DIR)) fs.mkdirSync(AVATAR_DIR, { recursive: true });
if (!fs.existsSync(DOC_DIR)) fs.mkdirSync(DOC_DIR, { recursive: true });

const DOC_TYPES = ['ktp', 'npwp', 'kk', 'buku_rekening'];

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

function getSavedDocuments(userId, member) {
  const docs = {};
  for (const type of DOC_TYPES) {
    let foundUrl = null;
    if (member) {
      const col = member[type + '_url'] || member['foto_' + type] || member[type + '_file'];
      if (col) foundUrl = col;
    }
    if (!foundUrl) {
      for (const ext of ['jpg', 'jpeg', 'png', 'webp', 'pdf']) {
        const fp = path.join(DOC_DIR, 'member-' + userId + '-' + type + '.' + ext);
        if (fs.existsSync(fp)) {
          foundUrl = '/uploads/documents/member-' + userId + '-' + type + '.' + ext + '?v=' + Math.floor(fs.statSync(fp).mtimeMs);
          break;
        }
      }
    }
    docs[type] = foundUrl;
  }
  return docs;
}

function saveBase64File(targetDir, baseName, dataUri) {
  if (!dataUri || typeof dataUri !== 'string') return null;
  const matches = dataUri.match(/^data:(image\/(?:png|jpeg|jpg|webp)|application\/pdf);base64,(.+)$/);
  if (!matches) return null;
  const mime = matches[1];
  let ext = 'jpg';
  if (mime === 'application/pdf') ext = 'pdf';
  else if (mime.includes('png')) ext = 'png';
  else if (mime.includes('webp')) ext = 'webp';

  const fileName = baseName + '.' + ext;
  fs.writeFileSync(path.join(targetDir, fileName), Buffer.from(matches[2], 'base64'));
  return fileName + '?v=' + Date.now();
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
    
    // register_documents_saved
    const savedDocs = {};
    if (documents_base64 && typeof documents_base64 === 'object') {
      for (const type of DOC_TYPES) {
        if (documents_base64[type]) {
          const savedDocName = saveBase64File(DOC_DIR, 'member-' + newUser.id + '-' + type, documents_base64[type]);
          if (savedDocName) savedDocs[type] = '/uploads/documents/' + savedDocName;
        }
      }
    }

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

    return res.json({
      success: true,
      data: {
        user,
        member,
        events,
        avatar_url: getSavedAvatarUrl(userId, member),
        documents: getSavedDocuments(userId, member)
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateMyProfile = async (req, res) => {
  try {
    const userId = req.user && (req.user.id || req.user.userId);
    const { full_name, phone, address, photo_base64, documents_base64 } = req.body;
    const UserModel = db.User || db.users;
    const MemberModel = db.Member || db.members;

    const user = await UserModel.findByPk(userId);
    if (!user) return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });

    let savedPhotoUrl = null;
    if (photo_base64) {
      const savedAvatar = saveBase64File(AVATAR_DIR, 'member-' + userId, photo_base64);
      if (savedAvatar) savedPhotoUrl = '/uploads/avatars/' + savedAvatar;
    }

    const savedDocs = {};
    if (documents_base64 && typeof documents_base64 === 'object') {
      for (const type of DOC_TYPES) {
        if (documents_base64[type]) {
          const savedDocName = saveBase64File(DOC_DIR, 'member-' + userId + '-' + type, documents_base64[type]);
          if (savedDocName) savedDocs[type] = '/uploads/documents/' + savedDocName;
        }
      }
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
        for (const type of DOC_TYPES) {
          if (savedDocs[type]) {
            if (MemberModel.rawAttributes[type + '_url']) member[type + '_url'] = savedDocs[type];
            else if (MemberModel.rawAttributes['foto_' + type]) member['foto_' + type] = savedDocs[type];
          }
        }
        await member.save();
      }
    }

    return res.json({
      success: true,
      message: 'Profil, pas foto, dan berkas dokumen berhasil diperbarui.',
      avatar_url: savedPhotoUrl,
      documents: savedDocs
    });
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
    const { full_name, email, phone, address, password, photo_base64, documents_base64 } = req.body;
    if (!full_name || !email || !phone || !password) {
      return res.status(400).json({ success: false, message: 'Nama lengkap, email, nomor WhatsApp, dan kata sandi wajib diisi.' });
    }

    const UserModel = db.User || db.users;
    const MemberModel = db.Member || db.members;
    const RoleModel = db.Role || db.roles;

    const cleanEmail = email.trim().toLowerCase();
    const existingUser = UserModel ? await UserModel.findOne({ where: { email: cleanEmail } }) : null;
    if (existingUser) {
      return res.status(409).json({ success: false, message: 'Email sudah terdaftar. Silakan gunakan halaman Masuk (Login).' });
    }

    let hashedPassword = password;
    try {
      const bcrypt = require('bcryptjs');
      hashedPassword = await bcrypt.hash(password, 10);
    } catch (e1) {
      try {
        const bcrypt = require('bcrypt');
        hashedPassword = await bcrypt.hash(password, 10);
      } catch (e2) {}
    }

    let memberRoleId = null;
    if (RoleModel) {
      const mRole = await RoleModel.findOne({
        where: {
          [db.Sequelize.Op.or]: [
            ...(RoleModel.rawAttributes.slug ? [{ slug: 'anggota' }, { slug: 'member' }] : []),
            ...(RoleModel.rawAttributes.name ? [{ name: 'Anggota' }, { name: 'Member' }] : [])
          ]
        }
      });
      if (mRole) memberRoleId = mRole.id;
    }

    const userPayload = {
      username: cleanEmail.split('@')[0] + '_' + Math.floor(100 + Math.random() * 900),
      email: cleanEmail,
      full_name: full_name.trim(),
      status: 'pending'
    };
    if (UserModel.rawAttributes.password_hash) userPayload.password_hash = hashedPassword;
    if (UserModel.rawAttributes.password) userPayload.password = hashedPassword;
    if (memberRoleId && UserModel.rawAttributes.role_id) userPayload.role_id = memberRoleId;
    if (UserModel.rawAttributes.role) userPayload.role = 'anggota';

    const newUser = await UserModel.create(userPayload);
    const regCode = 'GBK-2026-' + String(newUser.id).padStart(4, '0');

    let savedPhotoUrl = null;
    if (photo_base64) {
      const savedAvatar = saveBase64File(AVATAR_DIR, 'member-' + newUser.id, photo_base64);
      if (savedAvatar) savedPhotoUrl = '/uploads/avatars/' + savedAvatar;
    }

    if (savedPhotoUrl && UserModel.rawAttributes.avatar_url) {
      newUser.avatar_url = savedPhotoUrl;
      await newUser.save();
    }

    if (MemberModel) {
      const memberPayload = {
        user_id: newUser.id,
        full_name: full_name.trim(),
        email: cleanEmail,
        phone: phone.trim(),
        address: (address || '').trim(),
        status: 'pending'
      };
      if (MemberModel.rawAttributes.member_code) memberPayload.member_code = regCode;
      if (MemberModel.rawAttributes.registration_number) memberPayload.registration_number = regCode;
      if (MemberModel.rawAttributes.no_anggota) memberPayload.no_anggota = regCode;
      if (savedPhotoUrl) {
        if (MemberModel.rawAttributes.photo_url) memberPayload.photo_url = savedPhotoUrl;
        else if (MemberModel.rawAttributes.foto) memberPayload.foto = savedPhotoUrl;
      }
      
      for (const type of DOC_TYPES) {
        if (savedDocs[type]) {
          if (MemberModel.rawAttributes[type + '_url']) memberPayload[type + '_url'] = savedDocs[type];
          else if (MemberModel.rawAttributes['foto_' + type]) memberPayload['foto_' + type] = savedDocs[type];
        }
      }

      await MemberModel.create(memberPayload);
    }

    return res.status(201).json({
      success: true,
      message: 'Pendaftaran berhasil dikirim.',
      data: { registration_code: regCode, email: cleanEmail }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};


exports.getMemberDocumentsForAdmin = async (req, res) => {
  try {
    const memberId = parseInt(req.params.memberId, 10);
    if (isNaN(memberId)) {
      return res.status(400).json({ success: false, message: 'ID Anggota tidak valid.' });
    }

    const MemberModel = db.Member || db.members;
    const UserModel = db.User || db.users;

    const member = MemberModel ? await MemberModel.findByPk(memberId) : null;
    let userId = member && member.user_id ? member.user_id : null;

    if (!userId && member && member.email && UserModel) {
      const u = await UserModel.findOne({ where: { email: member.email } });
      if (u) userId = u.id;
    }

    const idsToCheck = [userId, memberId].filter(Boolean);
    const docs = { ktp: null, npwp: null, kk: null, buku_rekening: null };

    for (const type of DOC_TYPES) {
      if (member) {
        const col = member[type + '_url'] || member['foto_' + type] || member[type + '_file'];
        if (col) {
          docs[type] = col;
          continue;
        }
      }
      for (const idVal of idsToCheck) {
        let found = false;
        for (const ext of ['jpg', 'jpeg', 'png', 'webp', 'pdf']) {
          const fp = path.join(DOC_DIR, 'member-' + idVal + '-' + type + '.' + ext);
          if (fs.existsSync(fp)) {
            docs[type] = '/uploads/documents/member-' + idVal + '-' + type + '.' + ext + '?v=' + Math.floor(fs.statSync(fp).mtimeMs);
            found = true;
            break;
          }
        }
        if (found) break;
      }
    }

    return res.json({ success: true, data: docs });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};


exports.getAgendaNotifications = async (req, res) => {
  try {
    // Cari model agenda/event/kegiatan secara dinamis di db
    const modelKey = Object.keys(db).find(k =>
      /agenda|event|kegiatan|schedule|acara/i.test(k) &&
      db[k] && typeof db[k].findAll === 'function'
    );

    if (!modelKey) {
      return res.json({ success: true, data: [] });
    }

    const AgendaModel = db[modelKey];
    const attrs = AgendaModel.rawAttributes || {};

    // Filter hanya agenda yang aktif/dipublikasikan jika ada kolom status
    const whereClause = {};
    if (attrs.status) {
      whereClause[db.Sequelize.Op.or] = [
        { status: { [db.Sequelize.Op.notIn]: ['cancelled', 'dibatalkan', 'draft'] } },
        { status: null }
      ];
    }

    const orderCol = attrs.created_at ? 'created_at' : (attrs.createdAt ? 'createdAt' : 'id');
    const items = await AgendaModel.findAll({
      where: whereClause,
      order: [[orderCol, 'DESC']],
      limit: 15
    });

    const formatted = items.map(row => {
      const r = row.toJSON ? row.toJSON() : row;
      return {
        id: r.id,
        title: r.title || r.judul || r.nama_agenda || r.nama_kegiatan || r.event_name || 'Agenda Kegiatan Baru',
        description: r.description || r.deskripsi || r.keterangan || r.catatan || '',
        date: r.event_date || r.tanggal || r.start_date || r.date || r.waktu_mulai || r.created_at || '',
        time: r.time || r.waktu || r.jam || '',
        location: r.location || r.lokasi || r.tempat || 'Soekarno Centre / Galeri Bung Karno',
        status: r.status || 'aktif',
        created_at: r.created_at || r.createdAt || new Date().toISOString()
      };
    });

    return res.json({ success: true, data: formatted });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
