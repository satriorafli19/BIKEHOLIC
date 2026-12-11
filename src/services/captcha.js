const crypto = require('node:crypto');
const svgCaptcha = require('svg-captcha');
const env = require('../config/env');

const CAPTCHA_TTL_MS = 5 * 60 * 1000;

function hash(value) {
  return crypto
    .createHmac('sha256', env.sessionSecret)
    .update(String(value || '').trim().toLowerCase())
    .digest('hex');
}

function generate() {
  const testCode = process.env.NODE_ENV === 'test' ? process.env.CAPTCHA_TEST_CODE : '';
  const captcha = testCode
    ? {
        text: testCode,
        data: `<svg xmlns="http://www.w3.org/2000/svg" width="170" height="50"><rect width="170" height="50" fill="#f8f9fa"/><text x="14" y="34" font-family="monospace" font-size="26" fill="#1f2937">${testCode}</text></svg>`
      }
    : svgCaptcha.create({
        size: 5,
        noise: 3,
        color: true,
        background: '#f8f9fa',
        width: 170,
        height: 50,
        fontSize: 38,
        ignoreChars: '0oO1ilI'
      });

  return {
    data: captcha.data,
    entry: { hash: hash(captcha.text), exp: Date.now() + CAPTCHA_TTL_MS }
  };
}

function verify(req) {
  const entry = req.session && req.session.captcha;
  if (req.session) delete req.session.captcha;
  if (!entry || !entry.hash || !entry.exp || Date.now() > entry.exp) return false;

  const submitted = req.body && req.body.captcha;
  if (!submitted) return false;

  const expected = Buffer.from(entry.hash, 'hex');
  const actual = Buffer.from(hash(submitted), 'hex');
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

module.exports = { generate, verify };
