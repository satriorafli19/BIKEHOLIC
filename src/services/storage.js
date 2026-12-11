const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const { put, del } = require('@vercel/blob');

const uploadDir = path.join(__dirname, '..', 'public', 'uploads');

function blobToken() {
  return process.env.BLOB_READ_WRITE_TOKEN || '';
}

function safeName(file) {
  const extension = path.extname(file.originalname || '').toLowerCase();
  return `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${extension}`;
}

async function saveImage(file) {
  if (!file || !file.buffer) return null;

  const filename = safeName(file);
  const token = blobToken();

  if (token) {
    const blob = await put(`motor/${filename}`, file.buffer, {
      access: 'public',
      addRandomSuffix: true,
      contentType: file.mimetype,
      token
    });
    return blob.url;
  }

  if (process.env.VERCEL) {
    return `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
  }

  await fs.mkdir(uploadDir, { recursive: true });
  await fs.writeFile(path.join(uploadDir, filename), file.buffer);
  return `/uploads/${filename}`;
}

async function deleteImage(value) {
  if (!value || value.startsWith('data:')) return;

  try {
    const token = blobToken();
    if (token && /^https?:\/\//i.test(value)) {
      await del(value, { token });
      return;
    }

    if (value.startsWith('/uploads/')) {
      await fs.unlink(path.join(uploadDir, path.basename(value)));
    }
  } catch {
    return;
  }
}

module.exports = { saveImage, deleteImage };
