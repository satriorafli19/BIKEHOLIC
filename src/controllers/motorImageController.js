const fs = require('node:fs');
const path = require('node:path');
const masterModel = require('../models/master');
const { asyncHandler } = require('../utils/helpers');

const DATA_URI = /^data:([^;,]+)?(;base64)?,([\s\S]*)$/;

const image = asyncHandler(async (req, res) => {
  const item = await masterModel.findById('motor', req.params.id);
  if (!item || !item.gambar) return res.status(404).end();

  const value = String(item.gambar);

  if (/^https?:\/\//i.test(value)) return res.redirect(value);

  if (value.startsWith('data:')) {
    const match = DATA_URI.exec(value);
    if (!match) return res.status(404).end();
    const mime = match[1] || 'application/octet-stream';
    const buffer = match[2] ? Buffer.from(match[3], 'base64') : Buffer.from(decodeURIComponent(match[3]));
    res.set('Cache-Control', 'public, max-age=3600');
    return res.type(mime).send(buffer);
  }

  if (value.startsWith('/uploads/')) {
    const filePath = path.join(__dirname, '..', 'public', value);
    if (!fs.existsSync(filePath)) return res.status(404).end();
    return res.sendFile(filePath);
  }

  return res.status(404).end();
});

module.exports = { image };
