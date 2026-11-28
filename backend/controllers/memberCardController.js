const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const QRCode = require('qrcode');
const { Op } = require('sequelize');
const env = require('../config/environment');
const { Member, MemberCard, AuditLog, User } = require('../models');

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  return forwarded ? String(forwarded).split(',')[0].trim() : req.ip || 'unknown';
}

function buildVerifyUrl(req, verificationToken) {
  const baseUrl = env.nodeEnv === 'production'
    ? env.productionDomain
    : (req.protocol + '://' + req.get('host'));
  return baseUrl.replace(/\/$/, '') + '/pages/verify-member.html?token=' + encodeURIComponent(verificationToken);
}

/**
 * GET /api/member-cards (Daftar Kartu Anggota yang telah diterbitkan)
 */
async function listMemberCards(req, res, next) {
  try {
    const search = String(req.query.search || '').trim();
    const memberWhere = search
      ? {
          [Op.or]: [
            { full_name: { [Op.like]: '%' + search + '%' } },
            { registration_number: { [Op.like]: '%' + search + '%' } },
          ],
        }
      : undefined;

    const cards = await MemberCard.findAll({
      order: [['createdAt', 'DESC']],
      include: [
        {
          model: Member,
          as: 'member',
          where: memberWhere,
          attributes: ['id', 'registration_number', 'full_name', 'membership_type', 'status', 'joined_date', 'photo_path'],
        },
        {
          model: User,
          as: 'issuer',
          attributes: ['id', 'username', 'full_name'],
        },
      ],
    });

    return res.status(200).json({
      success: true,
      total: cards.length,
      data: cards,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/member-cards/generate (Menerbitkan KTA Digital dengan Token Verifikasi Publik Tanpa NIK)
 */
async function generateMemberCard(req, res, next) {
  try {
    const memberId = String(req.body.member_id || '').trim();
    const expiredDate = req.body.expired_date ? String(req.body.expired_date).trim() : null;

    if (!memberId) {
      return res.status(400).json({ success: false, message: 'Pilih anggota terlebih dahulu.' });
    }

    const member = await Member.findByPk(memberId);
    if (!member) {
      return res.status(404).json({ success: false, message: 'Data anggota tidak ditemukan.' });
    }

    // Nonaktifkan kartu lama milik anggota ini jika diterbitkan ulang
    await MemberCard.update(
      { status: 'revoked' },
      { where: { member_id: member.id, status: 'active' } }
    );

    const issuedDate = new Date().toISOString().slice(0, 10);
    const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const cardNumber = 'KTA-' + member.registration_number + '-' + suffix;
    // Token acak kriptografis: TIDAK mengandung NIK, nomor rekening, atau data sensitif
    const verificationToken = crypto.randomBytes(24).toString('hex');

    const card = await MemberCard.create({
      member_id: member.id,
      card_number: cardNumber,
      verification_token: verificationToken,
      issued_date: issuedDate,
      expired_date: expiredDate || null,
      status: 'active',
      issued_by: req.user.id,
    });

    const verifyUrl = buildVerifyUrl(req, verificationToken);
    const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
      width: 260,
      margin: 1,
      color: { dark: '#0f2537', light: '#ffffff' },
    });

    await AuditLog.create({
      user_id: req.user.id,
      action: 'GENERATE_MEMBER_CARD',
      module: 'member_cards',
      target_id: card.id,
      description: 'Menerbitkan KTA Digital ' + cardNumber + ' untuk ' + member.full_name,
      ip_address: getClientIp(req),
    });

    return res.status(201).json({
      success: true,
      message: 'Kartu Anggota Digital berhasil diterbitkan.',
      data: {
        card,
        member: {
          id: member.id,
          registration_number: member.registration_number,
          full_name: member.full_name,
          membership_type: member.membership_type,
          status: member.status,
          joined_date: member.joined_date,
          has_photo: Boolean(member.photo_path),
        },
        verifyUrl,
        qrDataUrl,
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/member-cards/:id (Detail kartu & QR Data URL untuk pratinjau/cetak)
 */
async function getMemberCardDetail(req, res, next) {
  try {
    const card = await MemberCard.findByPk(req.params.id, {
      include: [
        {
          model: Member,
          as: 'member',
          attributes: ['id', 'registration_number', 'full_name', 'membership_type', 'status', 'joined_date', 'photo_path'],
        },
      ],
    });

    if (!card || !card.member) {
      return res.status(404).json({ success: false, message: 'Kartu anggota tidak ditemukan.' });
    }

    const verifyUrl = buildVerifyUrl(req, card.verification_token);
    const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
      width: 260,
      margin: 1,
      color: { dark: '#0f2537', light: '#ffffff' },
    });

    return res.status(200).json({
      success: true,
      data: {
        card,
        member: {
          id: card.member.id,
          registration_number: card.member.registration_number,
          full_name: card.member.full_name,
          membership_type: card.member.membership_type,
          status: card.member.status,
          joined_date: card.member.joined_date,
          has_photo: Boolean(card.member.photo_path),
        },
        verifyUrl,
        qrDataUrl,
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * PATCH /api/member-cards/:id/status (Aktifkan / Cabut KTA)
 */
async function updateMemberCardStatus(req, res, next) {
  try {
    const status = String(req.body.status || '').trim();
    if (!['active', 'revoked', 'expired'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status kartu tidak valid.' });
    }

    const card = await MemberCard.findByPk(req.params.id);
    if (!card) {
      return res.status(404).json({ success: false, message: 'Kartu anggota tidak ditemukan.' });
    }

    await card.update({ status });

    await AuditLog.create({
      user_id: req.user.id,
      action: 'UPDATE_CARD_STATUS',
      module: 'member_cards',
      target_id: card.id,
      description: 'Mengubah status KTA ' + card.card_number + ' menjadi ' + status,
      ip_address: getClientIp(req),
    });

    return res.status(200).json({
      success: true,
      message: 'Status kartu berhasil diubah menjadi ' + status.toUpperCase() + '.',
      data: card,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/member-cards/public/verify (Verifikasi QR Code atau Nomor Registrasi Publik - TANPA NIK/REKENING)
 */
async function publicVerifyCard(req, res, next) {
  try {
    const token = String(req.query.token || '').trim();
    const regNumber = String(req.query.registration_number || '').trim().toUpperCase();

    if (!token && !regNumber) {
      return res.status(400).json({
        success: false,
        message: 'Masukkan token verifikasi QR atau nomor registrasi anggota.',
      });
    }

    let card = null;
    if (token) {
      card = await MemberCard.findOne({
        where: { verification_token: token },
        include: [
          {
            model: Member,
            as: 'member',
            attributes: ['id', 'registration_number', 'full_name', 'membership_type', 'status', 'joined_date', 'photo_path'],
          },
        ],
      });
    } else if (regNumber) {
      const member = await Member.findOne({
        where: { registration_number: regNumber },
        attributes: ['id', 'registration_number', 'full_name', 'membership_type', 'status', 'joined_date', 'photo_path'],
      });
      if (member) {
        card = await MemberCard.findOne({
          where: { member_id: member.id },
          order: [['createdAt', 'DESC']],
        });
        if (card) {
          card.member = member;
        } else {
          return res.status(200).json({
            success: true,
            verified: member.status === 'active',
            message: 'Data anggota ditemukan, namun KTA Digital belum diterbitkan.',
            data: {
              card_number: 'Belum Diterbitkan',
              card_status: 'unissued',
              issued_date: null,
              expired_date: null,
              photo_url: member.photo_path ? '/api/member-cards/public/photo/' + member.registration_number : null,
              member: {
                registration_number: member.registration_number,
                full_name: member.full_name,
                membership_type: member.membership_type,
                status: member.status,
                joined_date: member.joined_date,
              },
            },
          });
        }
      }
    }

    if (!card || !card.member) {
      return res.status(404).json({
        success: false,
        verified: false,
        message: 'Kartu anggota atau nomor registrasi tidak terdaftar dalam basis data Galeri Bung Karno.',
      });
    }

    const isExpired = card.expired_date && new Date(card.expired_date) < new Date(new Date().toISOString().slice(0, 10));
    const effectiveCardStatus = isExpired && card.status === 'active' ? 'expired' : card.status;
    const isVerified = effectiveCardStatus === 'active' && card.member.status === 'active';

    return res.status(200).json({
      success: true,
      verified: isVerified,
      message: isVerified
        ? 'KARTU ANGGOTA RESMI & AKTIF TERVERIFIKASI'
        : 'PERHATIAN: STATUS KARTU ATAU KEANGGOTAAN TIDAK AKTIF',
      data: {
        card_number: card.card_number,
        card_status: effectiveCardStatus,
        issued_date: card.issued_date,
        expired_date: card.expired_date,
        photo_url: card.member.photo_path ? '/api/member-cards/public/photo/' + card.member.registration_number : null,
        member: {
          registration_number: card.member.registration_number,
          full_name: card.member.full_name,
          membership_type: card.member.membership_type,
          status: card.member.status,
          joined_date: card.member.joined_date,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/member-cards/public/photo/:regNumber (Pas foto publik untuk verifikasi KTA)
 */
async function publicGetCardPhoto(req, res, next) {
  try {
    const regNumber = String(req.params.regNumber || '').trim().toUpperCase();
    const member = await Member.findOne({
      where: { registration_number: regNumber },
      attributes: ['photo_path'],
    });
    if (!member || !member.photo_path) {
      return res.status(404).json({ success: false, message: 'Foto tidak tersedia.' });
    }
    const fullPath = path.join(env.storage.basePath, member.photo_path);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ success: false, message: 'File foto tidak ditemukan.' });
    }
    return res.sendFile(fullPath);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listMemberCards,
  generateMemberCard,
  getMemberCardDetail,
  updateMemberCardStatus,
  publicVerifyCard,
  publicGetCardPhoto,
};
