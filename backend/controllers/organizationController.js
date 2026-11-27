const { Op } = require('sequelize');
const { OrganizationPosition, ManagementBoard, Member } = require('../models');

/**
 * GET /api/v1/organization/positions
 */
async function listPositions(req, res) {
  try {
    const positions = await OrganizationPosition.findAll({
      order: [['level_order', 'ASC'], ['title', 'ASC']],
      include: [{ model: OrganizationPosition, as: 'parentPosition', attributes: ['id', 'title', 'code'] }]
    });
    return res.status(200).json({ success: true, data: positions });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

/**
 * POST /api/v1/organization/positions
 */
async function createPosition(req, res) {
  try {
    const { code, title, division, parent_id, level_order, description } = req.body;
    if (!code || !title) {
      return res.status(422).json({ success: false, message: 'Kode jabatan dan nama jabatan wajib diisi.' });
    }

    const exists = await OrganizationPosition.findOne({ where: { code: code.trim().toUpperCase() } });
    if (exists) {
      return res.status(409).json({ success: false, message: `Kode jabatan ${code} sudah terdaftar.` });
    }

    const pos = await OrganizationPosition.create({
      code: code.trim().toUpperCase(),
      title: title.trim(),
      division: division || null,
      parent_id: parent_id || null,
      level_order: parseInt(level_order, 10) || 1,
      description: description || null
    });

    return res.status(201).json({ success: true, message: 'Jabatan struktur organisasi berhasil ditambahkan.', data: pos });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

/**
 * DELETE /api/v1/organization/positions/:id
 */
async function deletePosition(req, res) {
  try {
    const pos = await OrganizationPosition.findByPk(req.params.id);
    if (!pos) return res.status(404).json({ success: false, message: 'Jabatan tidak ditemukan.' });
    await pos.destroy();
    return res.status(200).json({ success: true, message: 'Jabatan berhasil dihapus.' });
  } catch (error) {
    return res.status(400).json({ success: false, message: 'Jabatan tidak dapat dihapus karena masih memiliki pengurus aktif.' });
  }
}

/**
 * GET /api/v1/organization/tree (Menyusun pohon struktur organisasi lengkap dengan pejabat aktif)
 */
async function getOrganizationTree(req, res) {
  try {
    const { period = '' } = req.query;
    const boardWhere = { status: 'AKTIF' };
    if (period.trim()) boardWhere.period_label = period.trim();

    const positions = await OrganizationPosition.findAll({
      order: [['level_order', 'ASC'], ['title', 'ASC']],
      include: [{
        model: ManagementBoard,
        as: 'officials',
        where: boardWhere,
        required: false,
        include: [{
          model: Member,
          as: 'member',
          attributes: ['id', 'registration_number', 'full_name', 'phone_whatsapp', 'photo_path']
        }]
      }]
    });

    const nodeMap = {};
    const roots = [];

    positions.forEach((p) => {
      const plain = p.toJSON();
      plain.children = [];
      nodeMap[plain.id] = plain;
    });

    positions.forEach((p) => {
      const node = nodeMap[p.id];
      if (node.parent_id && nodeMap[node.parent_id]) {
        nodeMap[node.parent_id].children.push(node);
      } else {
        roots.push(node);
      }
    });

    return res.status(200).json({ success: true, data: roots });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

/**
 * GET /api/v1/organization/boards
 */
async function listBoards(req, res) {
  try {
    const { period = '', status = '' } = req.query;
    const where = {};
    if (period.trim()) where.period_label = { [Op.like]: `%${period.trim()}%` };
    if (status) where.status = status;

    const boards = await ManagementBoard.findAll({
      where,
      order: [['status', 'ASC'], ['created_at', 'DESC']],
      include: [
        { model: Member, as: 'member', attributes: ['id', 'registration_number', 'full_name', 'phone_whatsapp', 'photo_path'] },
        { model: OrganizationPosition, as: 'position', attributes: ['id', 'code', 'title', 'division', 'level_order'] }
      ]
    });

    return res.status(200).json({ success: true, data: boards });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

/**
 * POST /api/v1/organization/boards
 */
async function createBoard(req, res) {
  try {
    const { member_id, position_id, period_label, sk_number, start_date, end_date, status, notes } = req.body;
    if (!member_id || !position_id || !period_label || !start_date) {
      return res.status(422).json({ success: false, message: 'Anggota, jabatan, periode, dan tanggal mulai wajib diisi.' });
    }

    const member = await Member.findByPk(member_id);
    if (!member) return res.status(404).json({ success: false, message: 'Data anggota tidak ditemukan.' });

    const board = await ManagementBoard.create({
      member_id,
      position_id,
      period_label: period_label.trim(),
      sk_number: sk_number || null,
      start_date,
      end_date: end_date || null,
      status: status || 'AKTIF',
      notes: notes || null
    });

    // Otomatis perbarui tipe anggota menjadi PENGURUS jika penugasan berstatus AKTIF
    if ((status || 'AKTIF') === 'AKTIF' && member.membership_type !== 'PENGURUS') {
      await member.update({ membership_type: 'PENGURUS' });
    }

    return res.status(201).json({ success: true, message: `Pengurus ${member.full_name} berhasil ditetapkan.`, data: board });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

/**
 * PUT /api/v1/organization/boards/:id
 */
async function updateBoard(req, res) {
  try {
    const board = await ManagementBoard.findByPk(req.params.id);
    if (!board) return res.status(404).json({ success: false, message: 'Data pengurus tidak ditemukan.' });
    await board.update(req.body);
    return res.status(200).json({ success: true, message: 'Data pengurus berhasil diperbarui.', data: board });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

/**
 * DELETE /api/v1/organization/boards/:id
 */
async function deleteBoard(req, res) {
  try {
    const board = await ManagementBoard.findByPk(req.params.id);
    if (!board) return res.status(404).json({ success: false, message: 'Data pengurus tidak ditemukan.' });
    await board.destroy();
    return res.status(200).json({ success: true, message: 'Data pengurus berhasil dihapus.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

module.exports = {
  listPositions,
  createPosition,
  deletePosition,
  getOrganizationTree,
  listBoards,
  createBoard,
  updateBoard,
  deleteBoard
};
