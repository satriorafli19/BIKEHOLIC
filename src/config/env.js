const fs = require('node:fs');
const path = require('node:path');

const envPath = path.join(__dirname, '..', '..', '.env');

if (fs.existsSync(envPath)) {
  const content = fs.readFileSync(envPath, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const separator = trimmed.indexOf('=');
    if (separator === -1) continue;
    const key = trimmed.slice(0, separator).trim();
    const value = trimmed.slice(separator + 1).trim().replace(/^["']|["']$/g, '');
    if (key && !(key in process.env)) process.env[key] = value;
  }
}

const port = Number(process.env.PORT || 3000);
const midtransServerKey = process.env.MIDTRANS_SERVER_KEY || '';
const midtransClientKey = process.env.MIDTRANS_CLIENT_KEY || '';
const midtransSignatureSecretKey = process.env.MIDTRANS_SIGNATURE_SECRET_KEY || '';
const midtransProduction = ['1', 'true', 'yes'].includes(String(process.env.MIDTRANS_IS_PRODUCTION || '').toLowerCase());
const qrMode = process.env.QR_MODE || (midtransServerKey ? 'midtrans' : 'lokal');
const dbSslEnabled = ['1', 'true', 'yes'].includes(String(process.env.DB_SSL || '').toLowerCase());
const enabledPayments = String(process.env.MIDTRANS_ENABLED_PAYMENTS || '')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);

function readCertificate(value) {
  if (!value) return undefined;
  if (value.includes('BEGIN CERTIFICATE')) return value.replace(/\\n/g, '\n');
  try {
    return fs.readFileSync(value, 'utf8');
  } catch {
    return undefined;
  }
}

function buildDatabaseSsl() {
  if (!dbSslEnabled) return undefined;
  const ssl = { minVersion: 'TLSv1.2', rejectUnauthorized: true };
  const ca = readCertificate(process.env.DB_SSL_CA);
  if (ca) ssl.ca = ca;
  return ssl;
}

module.exports = {
  port,
  isProduction: process.env.NODE_ENV === 'production' || process.env.VERCEL === '1',
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 4000),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'db_penjualan_motor',
    ssl: buildDatabaseSsl()
  },
  sessionSecret: process.env.SESSION_SECRET || 'rahasia-lokal-pemweb-2',
  qrMode: ['lokal', 'midtrans'].includes(qrMode) ? qrMode : 'lokal',
  midtrans: {
    serverKey: midtransServerKey,
    clientKey: midtransClientKey,
    signatureSecretKey: midtransSignatureSecretKey,
    merchantId: process.env.MIDTRANS_MERCHANT_ID || '',
    isProduction: midtransProduction,
    enabledPayments,
    publicBaseUrl: (process.env.PUBLIC_BASE_URL || `http://localhost:${port}`).replace(/\/+$/, ''),
    coreApiUrl: midtransProduction ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com',
    snapApiUrl: midtransProduction ? 'https://app.midtrans.com' : 'https://app.sandbox.midtrans.com',
    snapJsUrl: midtransProduction
      ? 'https://app.midtrans.com/snap/snap.js'
      : 'https://app.sandbox.midtrans.com/snap/snap.js'
  }
};
