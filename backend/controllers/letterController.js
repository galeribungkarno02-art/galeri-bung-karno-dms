const path = require('path');
const fs = require('fs');
const { Op } = require('sequelize');
const env = require('../config/environment');
const { IncomingLetter, OutgoingLetter, LetterDisposition, ManagementBoard, Member, OrganizationPosition } = require('../models');

const ROMAN_MONTHS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

async function generateNextOutgoingNumber(classification = 'BIASA') {
  const now = new Date();
  const year = now.getFullYear();
  const romanMonth = ROMAN_MONTHS[now.getMonth()];
  const prefixCode = classification === 'SK' ? 'SK-GBK' : 'SEK-GBK';
  const countThisYear = await OutgoingLetter.count({
    where: { letter_date: { [Op.between]: [`${year}-01-01`, `${year}-12-31`] } }
  });
  return `${String(countThisYear + 1).padStart(3, '0')}/${prefixCode}/${romanMonth}/${year}`;
}

async function generateNextAgendaNumber() {
  const year = new Date().getFullYear();
  const countThisYear = await IncomingLetter.count({
    where: { received_date: { [Op.between]: [`${year}-01-01`, `${year}-12-31`] } }
  });
  return `AGD-${year}-${String(countThisYear + 1).padStart(4, '0')}`;
}

async function listIncomingLetters(req, res) {
  try {
    const { search = '', status = '' } = req.query;
    const where = {};
    if (search.trim()) {
      where[Op.or] = [
        { agenda_number: { [Op.like]: `%${search.trim()}%` } },
        { letter_number: { [Op.like]: `%${search.trim()}%` } },
        { sender: { [Op.like]: `%${search.trim()}%` } },
        { subject: { [Op.like]: `%${search.trim()}%` } }
      ];
    }
    if (status) where.status = status;
    const letters = await IncomingLetter.findAll({
      where,
      order: [['received_date', 'DESC'], ['created_at', 'DESC']],
      include: [{
        model: LetterDisposition,
        as: 'dispositions',
        include: [{
          model: ManagementBoard,
          as: 'assignedBoard',
          include: [
            { model: Member, as: 'member', attributes: ['full_name'] },
            { model: OrganizationPosition, as: 'position', attributes: ['title'] }
          ]
        }]
      }]
    });
    return res.status(200).json({ success: true, data: letters });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
}

async function createIncomingLetter(req, res) {
  try {
    const { letter_number, letter_date, received_date, sender, subject, classification, summary } = req.body;
    if (!letter_number || !letter_date || !received_date || !sender || !subject) {
      return res.status(422).json({ success: false, message: 'Nomor surat, tanggal surat, tanggal terima, pengirim, dan perihal wajib diisi.' });
    }
    const agenda_number = await generateNextAgendaNumber();
    const record = await IncomingLetter.create({
      agenda_number,
      letter_number: letter_number.trim(),
      letter_date,
      received_date,
      sender: sender.trim(),
      subject: subject.trim(),
      classification: classification || 'BIASA',
      summary: summary || null,
      file_path: req.file ? `documents/${req.file.filename}` : null,
      original_file_name: req.file ? req.file.originalname : null,
      created_by: req.user.id
    });
    return res.status(201).json({ success: true, message: `Surat masuk berhasil diagendakan (${agenda_number}).`, data: record });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
}

async function deleteIncomingLetter(req, res) {
  try {
    const letter = await IncomingLetter.findByPk(req.params.id);
    if (!letter) return res.status(404).json({ success: false, message: 'Surat masuk tidak ditemukan.' });
    if (letter.file_path) {
      const fullPath = path.join(env.storage.rootPath, letter.file_path);
      if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    }
    await letter.destroy();
    return res.status(200).json({ success: true, message: 'Arsip surat masuk berhasil dihapus.' });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
}

async function getNextOutgoingNumber(req, res) {
  try {
    const number = await generateNextOutgoingNumber(req.query.classification || 'BIASA');
    return res.status(200).json({ success: true, data: { letter_number: number } });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
}

async function listOutgoingLetters(req, res) {
  try {
    const { search = '', status = '' } = req.query;
    const where = {};
    if (search.trim()) {
      where[Op.or] = [
        { letter_number: { [Op.like]: `%${search.trim()}%` } },
        { recipient: { [Op.like]: `%${search.trim()}%` } },
        { subject: { [Op.like]: `%${search.trim()}%` } }
      ];
    }
    if (status) where.status = status;
    const letters = await OutgoingLetter.findAll({ where, order: [['letter_date', 'DESC'], ['created_at', 'DESC']] });
    return res.status(200).json({ success: true, data: letters });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
}

async function createOutgoingLetter(req, res) {
  try {
    let { letter_number, letter_date, recipient, subject, classification, status, content_summary } = req.body;
    if (!letter_date || !recipient || !subject) {
      return res.status(422).json({ success: false, message: 'Tanggal surat, tujuan penerima, dan perihal wajib diisi.' });
    }
    if (!letter_number || !letter_number.trim()) {
      letter_number = await generateNextOutgoingNumber(classification || 'BIASA');
    }
    const record = await OutgoingLetter.create({
      letter_number: letter_number.trim(),
      letter_date,
      recipient: recipient.trim(),
      subject: subject.trim(),
      classification: classification || 'BIASA',
      status: status || 'TERKIRIM',
      content_summary: content_summary || null,
      file_path: req.file ? `documents/${req.file.filename}` : null,
      original_file_name: req.file ? req.file.originalname : null,
      created_by: req.user.id
    });
    return res.status(201).json({ success: true, message: `Surat keluar berhasil dicatat (${record.letter_number}).`, data: record });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
}

async function deleteOutgoingLetter(req, res) {
  try {
    const letter = await OutgoingLetter.findByPk(req.params.id);
    if (!letter) return res.status(404).json({ success: false, message: 'Surat keluar tidak ditemukan.' });
    if (letter.file_path) {
      const fullPath = path.join(env.storage.rootPath, letter.file_path);
      if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    }
    await letter.destroy();
    return res.status(200).json({ success: true, message: 'Arsip surat keluar berhasil dihapus.' });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
}

async function downloadLetterFile(req, res) {
  try {
    const { type, id } = req.params;
    const record = type === 'out' ? await OutgoingLetter.findByPk(id) : await IncomingLetter.findByPk(id);
    if (!record || !record.file_path) return res.status(404).json({ success: false, message: 'File lampiran tidak tersedia.' });
    const fullPath = path.join(env.storage.rootPath, record.file_path);
    if (!fs.existsSync(fullPath)) return res.status(404).json({ success: false, message: 'File fisik tidak ditemukan.' });
    return res.download(fullPath, record.original_file_name || 'Lampiran_Surat.pdf');
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
}

async function listDispositions(req, res) {
  try {
    const dispositions = await LetterDisposition.findAll({
      order: [['created_at', 'DESC']],
      include: [
        { model: IncomingLetter, as: 'incomingLetter', attributes: ['id', 'agenda_number', 'letter_number', 'sender', 'subject'] },
        {
          model: ManagementBoard,
          as: 'assignedBoard',
          include: [
            { model: Member, as: 'member', attributes: ['full_name'] },
            { model: OrganizationPosition, as: 'position', attributes: ['title'] }
          ]
        }
      ]
    });
    return res.status(200).json({ success: true, data: dispositions });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
}

async function createDisposition(req, res) {
  try {
    const { incoming_letter_id, assigned_to_board_id, instruction, due_date } = req.body;
    if (!incoming_letter_id || !assigned_to_board_id || !instruction) {
      return res.status(422).json({ success: false, message: 'Surat masuk, pengurus tujuan, dan instruksi disposisi wajib diisi.' });
    }
    const letter = await IncomingLetter.findByPk(incoming_letter_id);
    if (!letter) return res.status(404).json({ success: false, message: 'Surat masuk tidak ditemukan.' });
    const disp = await LetterDisposition.create({
      incoming_letter_id,
      assigned_to_board_id,
      instruction: instruction.trim(),
      due_date: due_date || null,
      status: 'PENDING',
      disposed_by: req.user.id
    });
    if (letter.status === 'DITERIMA') await letter.update({ status: 'DIDISPOSISI' });
    return res.status(201).json({ success: true, message: 'Disposisi surat berhasil dikirim ke pengurus.', data: disp });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
}

async function updateDispositionStatus(req, res) {
  try {
    const disp = await LetterDisposition.findByPk(req.params.id);
    if (!disp) return res.status(404).json({ success: false, message: 'Data disposisi tidak ditemukan.' });
    const { status, completion_notes } = req.body;
    await disp.update({
      status: status || disp.status,
      completion_notes: completion_notes !== undefined ? completion_notes : disp.completion_notes
    });
    if (status === 'SELESAI') await IncomingLetter.update({ status: 'SELESAI' }, { where: { id: disp.incoming_letter_id } });
    return res.status(200).json({ success: true, message: 'Status tindak lanjut disposisi diperbarui.', data: disp });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
}

module.exports = {
  listIncomingLetters, createIncomingLetter, deleteIncomingLetter,
  getNextOutgoingNumber, listOutgoingLetters, createOutgoingLetter, deleteOutgoingLetter,
  downloadLetterFile, listDispositions, createDisposition, updateDispositionStatus
};
