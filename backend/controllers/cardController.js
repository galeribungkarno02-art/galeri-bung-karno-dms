const crypto = require('crypto');
const QRCode = require('qrcode');
const { Op } = require('sequelize');
const env = require('../config/environment');
const { Member, MemberCard } = require('../models');

/**
 * GET /api/v1/cards (Daftar seluruh kartu anggota yang diterbitkan)
 */
async function listCards(req, res) {
  try {
    const cards = await MemberCard.findAll({
      order: [['created_at', 'DESC']],
      include: [{
        model: Member,
        as: 'member',
        attributes: ['id', 'registration_number', 'full_name', 'membership_type', 'membership_status', 'photo_path']
      }]
    });
    return res.status(200).json({ success: true, data: cards });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

/**
 * POST /api/v1/cards/generate
 * Menerbitkan kartu anggota digital baru dan menonaktifkan kartu lama milik anggota tersebut
 */
async function generateCard(req, res) {
  try {
    const { member_id, expires_at } = req.body;
    if (!member_id) {
      return res.status(422).json({ success: false, message: 'ID Anggota wajib dipilih.' });
    }

    const member = await Member.findByPk(member_id);
    if (!member) {
      return res.status(404).json({ success: false, message: 'Data anggota tidak ditemukan.' });
    }

    // Cabut kartu lama yang masih ACTIVE agar hanya ada 1 kartu aktif per anggota
    await MemberCard.update(
      { status: 'REVOKED' },
      { where: { member_id: member.id, status: 'ACTIVE' } }
    );

    const token = crypto.randomBytes(24).toString('hex');
    const year = new Date().getFullYear();
    const randomSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const cardNumber = `KTA-${member.registration_number}-${randomSuffix}`;

    const newCard = await MemberCard.create({
      member_id: member.id,
      card_number: cardNumber,
      verification_token: token,
      issued_at: new Date().toISOString().split('T')[0],
      expires_at: expires_at || `${year + 3}-12-31`,
      status: 'ACTIVE',
      issued_by: req.user.id
    });

    const fullCard = await MemberCard.findByPk(newCard.id, {
      include: [{
        model: Member,
        as: 'member',
        attributes: ['id', 'registration_number', 'full_name', 'membership_type', 'membership_status', 'photo_path']
      }]
    });

    return res.status(201).json({
      success: true,
      message: `Kartu Anggota Digital berhasil diterbitkan untuk ${member.full_name}.`,
      data: fullCard
    });
  } catch (error) {
    console.error('[GENERATE CARD ERROR]', error);
    return res.status(500).json({ success: false, message: error.message });
  }
}

/**
 * PATCH /api/v1/cards/:id/revoke (Mencabut masa berlaku kartu)
 */
async function revokeCard(req, res) {
  try {
    const card = await MemberCard.findByPk(req.params.id);
    if (!card) return res.status(404).json({ success: false, message: 'Kartu tidak ditemukan.' });

    await card.update({ status: 'REVOKED' });
    return res.status(200).json({ success: true, message: 'Status kartu berhasil dicabut (REVOKED).' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

/**
 * GET /api/v1/cards/qr/:token (Menghasilkan gambar QR Code PNG yang hanya berisi URL verifikasi publik)
 */
async function getCardQrImage(req, res) {
  try {
    const verifyUrl = `${env.app.url}/pages/verify-card.html?token=${encodeURIComponent(req.params.token)}`;
    const qrBuffer = await QRCode.toBuffer(verifyUrl, {
      type: 'png',
      width: 240,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' }
    });
    res.setHeader('Content-Type', 'image/png');
    return res.send(qrBuffer);
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Gagal membuat QR Code.' });
  }
}

/**
 * GET /api/v1/cards/public/verify?token=... atau ?reg=...
 * Endpoint publik TANPA autentikasi: HANYA menampilkan info non-sensitif (tanpa NIK/rekening/alamat)
 */
async function publicVerifyCard(req, res) {
  try {
    const { token = '', reg = '' } = req.query;
    if (!token.trim() && !reg.trim()) {
      return res.status(400).json({ success: false, message: 'Masukkan token QR atau nomor registrasi.' });
    }

    let card = null;
    if (token.trim()) {
      card = await MemberCard.findOne({
        where: { verification_token: token.trim() },
        include: [{
          model: Member,
          as: 'member',
          attributes: ['registration_number', 'full_name', 'membership_type', 'membership_status', 'join_date']
        }]
      });
    } else if (reg.trim()) {
      card = await MemberCard.findOne({
        where: { status: 'ACTIVE' },
        order: [['created_at', 'DESC']],
        include: [{
          model: Member,
          as: 'member',
          where: { registration_number: reg.trim() },
          attributes: ['registration_number', 'full_name', 'membership_type', 'membership_status', 'join_date']
        }]
      });
    }

    if (!card || !card.member) {
      return res.status(404).json({
        success: false,
        verified: false,
        message: 'Data kartu atau nomor registrasi tidak terdaftar dalam sistem Galeri Bung Karno.'
      });
    }

    const isExpired = card.expires_at && new Date(card.expires_at) < new Date();
    const effectiveStatus = isExpired && card.status === 'ACTIVE' ? 'EXPIRED' : card.status;
    const isValid = effectiveStatus === 'ACTIVE' && card.member.membership_status === 'AKTIF';

    return res.status(200).json({
      success: true,
      verified: isValid,
      data: {
        card_number: card.card_number,
        card_status: effectiveStatus,
        issued_at: card.issued_at,
        expires_at: card.expires_at,
        member: {
          registration_number: card.member.registration_number,
          full_name: card.member.full_name,
          membership_type: card.member.membership_type,
          membership_status: card.member.membership_status,
          join_date: card.member.join_date
        }
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan saat verifikasi.' });
  }
}

module.exports = {
  listCards,
  generateCard,
  revokeCard,
  getCardQrImage,
  publicVerifyCard
};
