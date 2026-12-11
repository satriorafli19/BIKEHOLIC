const crypto = require('node:crypto');
const env = require('../config/env');

function isConfigured() {
  return Boolean(env.midtrans.serverKey);
}

function isSnapConfigured() {
  return Boolean(env.midtrans.serverKey && env.midtrans.clientKey);
}

function authorization() {
  return `Basic ${Buffer.from(`${env.midtrans.serverKey}:`).toString('base64')}`;
}

async function apiRequest(baseUrl, path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method: options.method || 'GET',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: authorization(),
      ...(options.headers || {})
    },
    ...(options.body ? { body: JSON.stringify(options.body) } : {})
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.status_message || `Midtrans mengembalikan HTTP ${response.status}.`);
  }
  return result;
}

async function createQrisCharge(orderId, amount) {
  const result = await apiRequest(env.midtrans.coreApiUrl, '/v2/charge', {
    method: 'POST',
    body: {
      payment_type: 'qris',
      transaction_details: {
        order_id: orderId,
        gross_amount: Math.round(Number(amount))
      }
    }
  });
  return {
    transactionId: String(result.transaction_id || ''),
    transactionStatus: String(result.transaction_status || 'pending'),
    qrUrl: String(result.actions?.find((action) => action.name === 'generate-qr-code')?.url || '')
  };
}

async function createSnapTransaction(orderId, amount, paymentId) {
  if (!isSnapConfigured()) {
    throw new Error('Midtrans Snap belum dikonfigurasi (Client Key kosong).');
  }
  const body = {
    transaction_details: {
      order_id: orderId,
      gross_amount: Math.round(Number(amount))
    },
    credit_card: { secure: true }
  };
  if (paymentId) {
    body.callbacks = {
      finish: `${env.midtrans.publicBaseUrl}/pembayaran/${paymentId}`
    };
  }
  if (env.midtrans.enabledPayments.length) {
    body.enabled_payments = env.midtrans.enabledPayments;
  }
  const result = await apiRequest(env.midtrans.snapApiUrl, '/snap/v1/transactions', {
    method: 'POST',
    body
  });
  return {
    token: String(result.token || ''),
    redirectUrl: String(result.redirect_url || '')
  };
}

async function fetchQrImage(transactionId) {
  const response = await fetch(`${env.midtrans.coreApiUrl}/v2/qris/${encodeURIComponent(transactionId)}/qr-code`, {
    headers: { Accept: 'image/png', Authorization: authorization() }
  });
  if (!response.ok) {
    throw new Error(`Gambar QR Midtrans tidak tersedia (HTTP ${response.status}).`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  return `data:image/png;base64,${buffer.toString('base64')}`;
}

async function getStatus(transactionId) {
  const result = await apiRequest(env.midtrans.coreApiUrl, `/v2/${encodeURIComponent(transactionId)}/status`);
  return {
    transactionId: String(result.transaction_id || transactionId),
    orderId: String(result.order_id || ''),
    statusCode: String(result.status_code || ''),
    grossAmount: String(result.gross_amount || ''),
    transactionStatus: String(result.transaction_status || ''),
    raw: result
  };
}

function verifyNotification(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return false;
  const fields = [body.order_id, body.status_code, body.gross_amount, body.signature_key];
  if (fields.some((value) => value === undefined || value === null || String(value) === '')) return false;
  const secrets = [...new Set([env.midtrans.signatureSecretKey, env.midtrans.serverKey].filter(Boolean))];
  if (!secrets.length) return false;
  const received = String(body.signature_key);
  return secrets.some((secret) => {
    const expected = crypto
      .createHash('sha512')
      .update(`${body.order_id}${body.status_code}${body.gross_amount}${secret}`)
      .digest('hex');
    if (received.length !== expected.length) return false;
    return crypto.timingSafeEqual(Buffer.from(received), Buffer.from(expected));
  });
}

module.exports = {
  isConfigured,
  isSnapConfigured,
  createQrisCharge,
  createSnapTransaction,
  fetchQrImage,
  getStatus,
  verifyNotification
};
