const fs = require('fs');
const path = require('path');
const { Op } = require('sequelize');
const env = require('../config/environment');
const { Announcement, Notification, User, Role, AuditLog } = require('../models');

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  return forwarded ? String(forwarded).split(',')[0].trim() : req.ip || 'unknown';
}

async function generateAnnouncementCode() {
  const year = new Date().getFullYear();
  const count = await Announcement.count();
  return 'PNG-GBK-' + year + '-' + String(count + 1).padStart(4, '0');
}

async function broadcastAnnouncementNotifications(announcement) {
  if (announcement.status !== 'published') return 0;

  let roleSlugs = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'PENGURUS', 'ANGGOTA'];
  if (announcement.target_audience === 'pengurus') {
    roleSlugs = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'PENGURUS'];
  } else if (announcement.target_audience === 'anggota') {
    roleSlugs = ['ANGGOTA'];
  }

  const users = await User.findAll({
    where: { status: 'active' },
    include: [{ model: Role, as: 'role', where: { slug: { [Op.in]: roleSlugs } }, attributes: [] }],
    attributes: ['id'],
  });

  if (!users.length) return 0;

  const previewText = announcement.content.length > 160
    ? announcement.content.slice(0, 157) + '...'
    : announcement.content;

  const records = users.map((u) => ({
    user_id: u.id,
    announcement_id: announcement.id,
    title: '[' + announcement.priority.toUpperCase() + '] ' + announcement.title,
    message: previewText,
    type: 'announcement',
    link_url: '/pages/announcements.html',
    is_read: false,
  }));

  await Notification.bulkCreate(records);
  return records.length;
}

// ==========================================
// A. PENGUMUMAN (ANNOUNCEMENTS)
// ==========================================

async function listAnnouncements(req, res, next) {
  try {
    const search = String(req.query.search || '').trim();
    const status = String(req.query.status || '').trim();
    const priority = String(req.query.priority || '').trim();

    const where = {};
    if (search) {
      where[Op.or] = [
        { announcement_code: { [Op.like]: '%' + search + '%' } },
        { title: { [Op.like]: '%' + search + '%' } },
        { content: { [Op.like]: '%' + search + '%' } },
      ];
    }
    if (status) where.status = status;
    if (priority) where.priority = priority;

    // Non-admin hanya melihat pengumuman berstatus published sesuai target audiens
    if (!['SUPER_ADMIN', 'ADMIN', 'OPERATOR'].includes(req.user.role)) {
      where.status = 'published';
      where.target_audience = req.user.role === 'ANGGOTA'
        ? { [Op.in]: ['all', 'anggota'] }
        : { [Op.in]: ['all', 'pengurus'] };
    }

    const rows = await Announcement.findAll({
      where,
      order: [['publish_date', 'DESC'], ['createdAt', 'DESC']],
      include: [{ model: User, as: 'author', attributes: ['id', 'full_name', 'username'] }],
    });

    return res.status(200).json({ success: true, total: rows.length, data: rows });
  } catch (error) {
    return next(error);
  }
}

async function createAnnouncement(req, res, next) {
  try {
    const title = String(req.body.title || '').trim();
    const content = String(req.body.content || '').trim();
    const publishDate = req.body.publish_date || new Date().toISOString().slice(0, 10);

    if (!title || !content) {
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(422).json({ success: false, message: 'Judul dan isi pengumuman wajib diisi.' });
    }

    const code = await generateAnnouncementCode();
    const attachmentPath = req.file ? path.join('documents', req.file.filename).replace(/\\/g, '/') : null;
    const attachmentName = req.file ? req.file.originalname : null;

    const created = await Announcement.create({
      announcement_code: code,
      title,
      category: req.body.category || 'Informasi Umum',
      priority: req.body.priority || 'normal',
      target_audience: req.body.target_audience || 'all',
      content,
      publish_date: publishDate,
      expired_date: req.body.expired_date || null,
      attachment_name: attachmentName,
      attachment_path: attachmentPath,
      status: req.body.status || 'published',
      created_by: req.user.id,
    });

    const sentCount = await broadcastAnnouncementNotifications(created);

    await AuditLog.create({
      user_id: req.user.id,
      action: 'CREATE_ANNOUNCEMENT',
      module: 'communication',
      target_id: created.id,
      description: 'Menerbitkan pengumuman [' + code + '] ' + title + ' (Notifikasi terkirim ke ' + sentCount + ' akun)',
      ip_address: getClientIp(req),
    });

    return res.status(201).json({
      success: true,
      message: 'Pengumuman berhasil disimpan' + (sentCount > 0 ? ' dan notifikasi dikirim ke ' + sentCount + ' pengguna.' : '.'),
      data: created,
    });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    return next(error);
  }
}

async function updateAnnouncement(req, res, next) {
  try {
    const item = await Announcement.findByPk(req.params.id);
    if (!item) {
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(404).json({ success: false, message: 'Pengumuman tidak ditemukan.' });
    }

    const wasNotPublished = item.status !== 'published';
    let attachmentPath = item.attachment_path;
    let attachmentName = item.attachment_name;

    if (req.file) {
      if (item.attachment_path) {
        const old = path.join(env.storage.basePath, item.attachment_path);
        if (fs.existsSync(old)) fs.unlinkSync(old);
      }
      attachmentPath = path.join('documents', req.file.filename).replace(/\\/g, '/');
      attachmentName = req.file.originalname;
    }

    await item.update({
      title: req.body.title ? String(req.body.title).trim() : item.title,
      category: req.body.category || item.category,
      priority: req.body.priority || item.priority,
      target_audience: req.body.target_audience || item.target_audience,
      content: req.body.content ? String(req.body.content).trim() : item.content,
      publish_date: req.body.publish_date || item.publish_date,
      expired_date: req.body.expired_date !== undefined ? (req.body.expired_date || null) : item.expired_date,
      attachment_name: attachmentName,
      attachment_path: attachmentPath,
      status: req.body.status || item.status,
    });

    if (wasNotPublished && item.status === 'published') {
      await broadcastAnnouncementNotifications(item);
    }

    await AuditLog.create({
      user_id: req.user.id,
      action: 'UPDATE_ANNOUNCEMENT',
      module: 'communication',
      target_id: item.id,
      description: 'Memperbarui pengumuman: ' + item.announcement_code,
      ip_address: getClientIp(req),
    });

    return res.status(200).json({ success: true, message: 'Pengumuman berhasil diperbarui.', data: item });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    return next(error);
  }
}

async function deleteAnnouncement(req, res, next) {
  try {
    const item = await Announcement.findByPk(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Pengumuman tidak ditemukan.' });

    if (item.attachment_path) {
      const full = path.join(env.storage.basePath, item.attachment_path);
      if (fs.existsSync(full)) fs.unlinkSync(full);
    }

    const label = item.announcement_code + ' - ' + item.title;
    const id = item.id;
    await item.destroy();

    await AuditLog.create({
      user_id: req.user.id,
      action: 'DELETE_ANNOUNCEMENT',
      module: 'communication',
      target_id: id,
      description: 'Menghapus pengumuman: ' + label,
      ip_address: getClientIp(req),
    });

    return res.status(200).json({ success: true, message: 'Pengumuman berhasil dihapus.' });
  } catch (error) {
    return next(error);
  }
}

async function downloadAnnouncementAttachment(req, res, next) {
  try {
    const item = await Announcement.findByPk(req.params.id);
    if (!item || !item.attachment_path) return res.status(404).json({ success: false, message: 'Lampiran pengumuman tidak tersedia.' });
    const full = path.join(env.storage.basePath, item.attachment_path);
    if (!fs.existsSync(full)) return res.status(404).json({ success: false, message: 'Berkas fisik tidak ditemukan.' });
    return res.download(full, item.attachment_name || path.basename(full));
  } catch (error) {
    return next(error);
  }
}

// ==========================================
// B. NOTIFIKASI PENGGUNA (NOTIFICATIONS)
// ==========================================

async function listMyNotifications(req, res, next) {
  try {
    const [items, unreadCount] = await Promise.all([
      Notification.findAll({
        where: { user_id: req.user.id },
        order: [['createdAt', 'DESC']],
        limit: 50,
      }),
      Notification.count({
        where: { user_id: req.user.id, is_read: false },
      }),
    ]);

    return res.status(200).json({
      success: true,
      unreadCount,
      total: items.length,
      data: items,
    });
  } catch (error) {
    return next(error);
  }
}

async function markNotificationRead(req, res, next) {
  try {
    const notif = await Notification.findOne({
      where: { id: req.params.id, user_id: req.user.id },
    });
    if (!notif) return res.status(404).json({ success: false, message: 'Notifikasi tidak ditemukan.' });

    await notif.update({ is_read: true, read_at: new Date() });
    return res.status(200).json({ success: true, message: 'Notifikasi ditandai sudah dibaca.' });
  } catch (error) {
    return next(error);
  }
}

async function markAllNotificationsRead(req, res, next) {
  try {
    await Notification.update(
      { is_read: true, read_at: new Date() },
      { where: { user_id: req.user.id, is_read: false } }
    );
    return res.status(200).json({ success: true, message: 'Seluruh notifikasi ditandai sudah dibaca.' });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
  downloadAnnouncementAttachment,
  listMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};
