const fs = require('fs');
const path = require('path');
const { Op } = require('sequelize');
const env = require('../config/environment');
const { Management, OrganizationStructure, Member, AuditLog } = require('../models');

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  return forwarded ? String(forwarded).split(',')[0].trim() : req.ip || 'unknown';
}

// ==========================================
// A. MODUL DATA PENGURUS (MANAGEMENT)
// ==========================================

async function listManagement(req, res, next) {
  try {
    const search = String(req.query.search || '').trim();
    const period = String(req.query.period || '').trim();
    const status = String(req.query.status || '').trim();

    const where = {};
    if (search) {
      where[Op.or] = [
        { full_name: { [Op.like]: '%' + search + '%' } },
        { position_title: { [Op.like]: '%' + search + '%' } },
        { division: { [Op.like]: '%' + search + '%' } },
      ];
    }
    if (period) where.period = period;
    if (status) where.status = status;

    const list = await Management.findAll({
      where,
      order: [
        ['period', 'DESC'],
        ['createdAt', 'ASC'],
      ],
      include: [
        { model: Member, as: 'member', attributes: ['id', 'registration_number', 'full_name', 'photo_path'] },
      ],
    });

    const periodsRows = await Management.findAll({
      attributes: ['period'],
      group: ['period'],
      order: [['period', 'DESC']],
    });

    return res.status(200).json({
      success: true,
      total: list.length,
      periods: periodsRows.map((p) => p.period),
      data: list,
    });
  } catch (error) {
    return next(error);
  }
}

async function getManagementDetail(req, res, next) {
  try {
    const item = await Management.findByPk(req.params.id, {
      include: [{ model: Member, as: 'member', attributes: ['id', 'registration_number', 'full_name'] }],
    });
    if (!item) return res.status(404).json({ success: false, message: 'Data pengurus tidak ditemukan.' });
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    return next(error);
  }
}

async function createManagement(req, res, next) {
  try {
    const fullName = String(req.body.full_name || '').trim();
    const positionTitle = String(req.body.position_title || '').trim();
    const period = String(req.body.period || '').trim();

    if (!fullName || !positionTitle || !period) {
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(422).json({ success: false, message: 'Nama lengkap, jabatan, dan periode kepengurusan wajib diisi.' });
    }

    const photoPath = req.file ? path.join('photos', req.file.filename).replace(/\\/g, '/') : null;

    const created = await Management.create({
      member_id: req.body.member_id || null,
      full_name: fullName,
      position_title: positionTitle,
      division: req.body.division ? String(req.body.division).trim() : null,
      period,
      phone: req.body.phone ? String(req.body.phone).trim() : null,
      email: req.body.email ? String(req.body.email).trim().toLowerCase() : null,
      address: req.body.address ? String(req.body.address).trim() : null,
      job_description: req.body.job_description ? String(req.body.job_description).trim() : null,
      photo_path: photoPath,
      status: req.body.status || 'active',
      created_by: req.user.id,
    });

    await AuditLog.create({
      user_id: req.user.id,
      action: 'CREATE_MANAGEMENT',
      module: 'organization',
      target_id: created.id,
      description: 'Menambahkan pengurus: ' + created.full_name + ' (' + created.position_title + ' - ' + created.period + ')',
      ip_address: getClientIp(req),
    });

    return res.status(201).json({
      success: true,
      message: 'Data pengurus berhasil ditambahkan.',
      data: created,
    });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    return next(error);
  }
}

async function updateManagement(req, res, next) {
  try {
    const item = await Management.findByPk(req.params.id);
    if (!item) {
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(404).json({ success: false, message: 'Data pengurus tidak ditemukan.' });
    }

    let photoPath = item.photo_path;
    if (req.file) {
      if (item.photo_path) {
        const oldFull = path.join(env.storage.basePath, item.photo_path);
        if (fs.existsSync(oldFull)) fs.unlinkSync(oldFull);
      }
      photoPath = path.join('photos', req.file.filename).replace(/\\/g, '/');
    }

    await item.update({
      member_id: req.body.member_id !== undefined ? (req.body.member_id || null) : item.member_id,
      full_name: req.body.full_name ? String(req.body.full_name).trim() : item.full_name,
      position_title: req.body.position_title ? String(req.body.position_title).trim() : item.position_title,
      division: req.body.division !== undefined ? (req.body.division || null) : item.division,
      period: req.body.period ? String(req.body.period).trim() : item.period,
      phone: req.body.phone !== undefined ? (req.body.phone || null) : item.phone,
      email: req.body.email !== undefined ? (req.body.email || null) : item.email,
      address: req.body.address !== undefined ? (req.body.address || null) : item.address,
      job_description: req.body.job_description !== undefined ? (req.body.job_description || null) : item.job_description,
      photo_path: photoPath,
      status: req.body.status || item.status,
    });

    await AuditLog.create({
      user_id: req.user.id,
      action: 'UPDATE_MANAGEMENT',
      module: 'organization',
      target_id: item.id,
      description: 'Memperbarui data pengurus: ' + item.full_name + ' (' + item.position_title + ')',
      ip_address: getClientIp(req),
    });

    return res.status(200).json({ success: true, message: 'Data pengurus berhasil diperbarui.', data: item });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    return next(error);
  }
}

async function deleteManagement(req, res, next) {
  try {
    const item = await Management.findByPk(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Data pengurus tidak ditemukan.' });

    if (item.photo_path) {
      const full = path.join(env.storage.basePath, item.photo_path);
      if (fs.existsSync(full)) fs.unlinkSync(full);
    }

    const label = item.full_name + ' (' + item.position_title + ')';
    const id = item.id;
    await item.destroy();

    await AuditLog.create({
      user_id: req.user.id,
      action: 'DELETE_MANAGEMENT',
      module: 'organization',
      target_id: id,
      description: 'Menghapus data pengurus: ' + label,
      ip_address: getClientIp(req),
    });

    return res.status(200).json({ success: true, message: 'Data pengurus ' + label + ' berhasil dihapus.' });
  } catch (error) {
    return next(error);
  }
}

async function getManagementPhoto(req, res, next) {
  try {
    const item = await Management.findByPk(req.params.id, {
      include: [{ model: Member, as: 'member', attributes: ['photo_path'] }],
    });
    if (!item) return res.status(404).json({ success: false, message: 'Pengurus tidak ditemukan.' });

    const relPath = item.photo_path || (item.member ? item.member.photo_path : null);
    if (!relPath) return res.status(404).json({ success: false, message: 'Foto pengurus tidak tersedia.' });

    const fullPath = path.join(env.storage.basePath, relPath);
    if (!fs.existsSync(fullPath)) return res.status(404).json({ success: false, message: 'File foto tidak ditemukan.' });
    return res.sendFile(fullPath);
  } catch (error) {
    return next(error);
  }
}

// ==========================================
// B. MODUL STRUKTUR ORGANISASI DINAMIS
// ==========================================

function buildHierarchyTree(flatNodes) {
  const map = new Map();
  const roots = [];

  flatNodes.forEach((node) => {
    map.set(node.id, { ...node, children: [] });
  });

  flatNodes.forEach((node) => {
    const current = map.get(node.id);
    if (node.parent_id && map.has(node.parent_id)) {
      map.get(node.parent_id).children.push(current);
    } else {
      roots.push(current);
    }
  });

  return roots;
}

async function getOrganizationStructure(req, res, next) {
  try {
    const period = String(req.query.period || '').trim();
    const where = {};
    if (period) where.period = period;

    const nodes = await OrganizationStructure.findAll({
      where,
      order: [
        ['level_order', 'ASC'],
        ['sort_order', 'ASC'],
        ['createdAt', 'ASC'],
      ],
      include: [
        {
          model: Management,
          as: 'official',
          attributes: ['id', 'full_name', 'position_title', 'phone', 'email', 'photo_path', 'member_id'],
        },
      ],
    });

    const plainNodes = nodes.map((n) => n.get({ plain: true }));
    const tree = buildHierarchyTree(plainNodes);

    const periodsRows = await OrganizationStructure.findAll({
      attributes: ['period'],
      group: ['period'],
      order: [['period', 'DESC']],
    });

    return res.status(200).json({
      success: true,
      total: plainNodes.length,
      periods: periodsRows.map((p) => p.period),
      flat: plainNodes,
      tree,
    });
  } catch (error) {
    return next(error);
  }
}

async function createStructureNode(req, res, next) {
  try {
    const positionName = String(req.body.position_name || '').trim();
    const period = String(req.body.period || '').trim();

    if (!positionName || !period) {
      return res.status(422).json({ success: false, message: 'Nama jabatan struktur dan periode wajib diisi.' });
    }

    const node = await OrganizationStructure.create({
      parent_id: req.body.parent_id || null,
      management_id: req.body.management_id || null,
      position_name: positionName,
      department: req.body.department ? String(req.body.department).trim() : null,
      level_order: parseInt(req.body.level_order, 10) || 1,
      sort_order: parseInt(req.body.sort_order, 10) || 1,
      period,
      notes: req.body.notes ? String(req.body.notes).trim() : null,
      status: req.body.status || 'active',
    });

    await AuditLog.create({
      user_id: req.user.id,
      action: 'CREATE_ORG_STRUCTURE',
      module: 'organization',
      target_id: node.id,
      description: 'Menambahkan posisi struktur organisasi: ' + node.position_name + ' (' + node.period + ')',
      ip_address: getClientIp(req),
    });

    return res.status(201).json({
      success: true,
      message: 'Simpul struktur organisasi berhasil ditambahkan.',
      data: node,
    });
  } catch (error) {
    return next(error);
  }
}

async function updateStructureNode(req, res, next) {
  try {
    const node = await OrganizationStructure.findByPk(req.params.id);
    if (!node) return res.status(404).json({ success: false, message: 'Simpul struktur tidak ditemukan.' });

    if (req.body.parent_id && req.body.parent_id === node.id) {
      return res.status(400).json({ success: false, message: 'Jabatan tidak boleh menjadi atasan dirinya sendiri.' });
    }

    await node.update({
      parent_id: req.body.parent_id !== undefined ? (req.body.parent_id || null) : node.parent_id,
      management_id: req.body.management_id !== undefined ? (req.body.management_id || null) : node.management_id,
      position_name: req.body.position_name ? String(req.body.position_name).trim() : node.position_name,
      department: req.body.department !== undefined ? (req.body.department || null) : node.department,
      level_order: req.body.level_order !== undefined ? parseInt(req.body.level_order, 10) || 1 : node.level_order,
      sort_order: req.body.sort_order !== undefined ? parseInt(req.body.sort_order, 10) || 1 : node.sort_order,
      period: req.body.period ? String(req.body.period).trim() : node.period,
      notes: req.body.notes !== undefined ? (req.body.notes || null) : node.notes,
      status: req.body.status || node.status,
    });

    await AuditLog.create({
      user_id: req.user.id,
      action: 'UPDATE_ORG_STRUCTURE',
      module: 'organization',
      target_id: node.id,
      description: 'Memperbarui posisi struktur organisasi: ' + node.position_name,
      ip_address: getClientIp(req),
    });

    return res.status(200).json({ success: true, message: 'Struktur organisasi berhasil diperbarui.', data: node });
  } catch (error) {
    return next(error);
  }
}

async function deleteStructureNode(req, res, next) {
  try {
    const node = await OrganizationStructure.findByPk(req.params.id);
    if (!node) return res.status(404).json({ success: false, message: 'Simpul struktur tidak ditemukan.' });

    const label = node.position_name;
    const id = node.id;
    await node.destroy();

    await AuditLog.create({
      user_id: req.user.id,
      action: 'DELETE_ORG_STRUCTURE',
      module: 'organization',
      target_id: id,
      description: 'Menghapus posisi struktur organisasi: ' + label,
      ip_address: getClientIp(req),
    });

    return res.status(200).json({ success: true, message: 'Posisi struktur ' + label + ' berhasil dihapus.' });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listManagement,
  getManagementDetail,
  createManagement,
  updateManagement,
  deleteManagement,
  getManagementPhoto,
  getOrganizationStructure,
  createStructureNode,
  updateStructureNode,
  deleteStructureNode,
};
