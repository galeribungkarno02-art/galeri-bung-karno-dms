const fs = require('fs');
const path = require('path');

async function postToGoogleAppsScript(payload) {
  const webhookUrl = (process.env.GOOGLE_BACKUP_WEBHOOK_URL || '').trim();
  const secret = process.env.GOOGLE_BACKUP_SECRET || 'GBK_BACKUP_2026_AMAN';

  if (!webhookUrl || !webhookUrl.startsWith('https://script.google.com/macros/s/')) {
    throw new Error('URL Web App Google Apps Script belum diisi atau tidak valid.');
  }

  const res = await fetch(webhookUrl, {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ secret, ...payload })
  });

  const text = await res.text();
  if (text.trim().startsWith('<')) {
    throw new Error('Google menolak akses (mengembalikan halaman Login HTML). Pastikan pengaturan Deploy Web App adalah: Yang memiliki akses = Siapa saja (Anyone).');
  }

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    throw new Error('Respons tidak valid dari Apps Script: ' + text.slice(0, 150));
  }

  if (!parsed.success) {
    throw new Error(parsed.message || 'Apps Script mengembalikan status gagal.');
  }

  return parsed;
}

async function syncSingleRegistrationToGoogle(registrationData) {
  return postToGoogleAppsScript({
    type: 'SINGLE_REGISTRATION',
    data: registrationData
  });
}

async function runFullDatabaseBackupToGoogle() {
  const models = require('../models');
  const tables = {};

  for (const modelName of Object.keys(models)) {
    const model = models[modelName];
    if (model && typeof model.findAll === 'function') {
      const rows = await model.findAll({ raw: true });
      if (rows.length > 0) {
        tables[modelName] = rows.map((r) => {
          const clean = { ...r };
          for (const k of Object.keys(clean)) {
            if (typeof clean[k] === 'string' && clean[k].startsWith('data:') && clean[k].length > 500) {
              clean[k] = '[BASE64_OMITTED_SEE_DRIVE_FOLDER]';
            }
          }
          return clean;
        });
      } else {
        const attrs = model.rawAttributes ? Object.keys(model.rawAttributes) : ['info'];
        const emptyHeaderObj = {};
        attrs.forEach((a) => { emptyHeaderObj[a] = '(Belum ada data)'; });
        tables[modelName] = [emptyHeaderObj];
      }
    }
  }

  return postToGoogleAppsScript({
    type: 'FULL_DATABASE_BACKUP',
    exported_at: new Date().toISOString(),
    tables
  });
}

module.exports = {
  syncSingleRegistrationToGoogle,
  runFullDatabaseBackupToGoogle
};
