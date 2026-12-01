class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
  }
}

function fail(message) {
  throw new ValidationError(message);
}

function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function text(value) {
  return value === undefined || value === null ? '' : String(value).trim();
}

function nullable(value) {
  const result = text(value);
  return result === '' ? null : result;
}

function required(body, fields) {
  for (const field of fields) {
    if (text(body[field]) === '') fail(`Kolom ${field} wajib diisi.`);
  }
}

function toNumber(value, label, options = {}) {
  const result = Number(value);
  if (!Number.isFinite(result)) fail(`${label} harus berupa angka.`);
  if (options.integer && !Number.isInteger(result)) fail(`${label} harus berupa bilangan bulat.`);
  if (options.min !== undefined && result < options.min) fail(`${label} minimal ${options.min}.`);
  if (options.max !== undefined && result > options.max) fail(`${label} maksimal ${options.max}.`);
  return result;
}

function formatRupiah(value) {
  const number = Number(value || 0);
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(number);
}

function formatAngka(value) {
  return new Intl.NumberFormat('id-ID').format(Number(value || 0));
}

function dateOnly(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function dateTime(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  return `${dateOnly(date)} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}:${String(date.getSeconds()).padStart(2, '0')}`;
}

function addMonths(dateString, months) {
  const date = new Date(`${dateString}T00:00:00`);
  date.setMonth(date.getMonth() + months);
  return dateOnly(date);
}

async function invoiceNumber(prefix, tanggal, connection, table) {
  const part = String(tanggal).replaceAll('-', '');
  const lockName = `invoice-${prefix}-${part}`;
  const [lock] = await connection.execute('SELECT GET_LOCK(?, 5) AS ok', [lockName]);
  if (!lock[0] || !lock[0].ok) fail('Nomor faktur sedang digunakan, silakan coba lagi.');
  try {
    const [rows] = await connection.execute(
      `SELECT no_faktur FROM ${table} WHERE no_faktur LIKE ? ORDER BY no_faktur DESC LIMIT 1`,
      [`${prefix}-${part}-%`]
    );
    const last = rows[0] ? Number(String(rows[0].no_faktur).slice(-4)) : 0;
    return `${prefix}-${part}-${String(last + 1).padStart(4, '0')}`;
  } finally {
    await connection.execute('SELECT RELEASE_LOCK(?)', [lockName]);
  }
}

function pagination(query, defaultLimit = 10) {
  const page = Math.max(1, Math.floor(Number(query.page)) || 1);
  const limit = Math.min(100, Math.max(1, Math.floor(Number(query.limit)) || defaultLimit));
  return { page, limit, offset: (page - 1) * limit };
}

function csvCell(value) {
  const textValue = value === undefined || value === null ? '' : String(value);
  return `"${textValue.replaceAll('"', '""')}"`;
}

module.exports = {
  ValidationError,
  fail,
  asyncHandler,
  text,
  nullable,
  required,
  toNumber,
  formatRupiah,
  formatAngka,
  dateOnly,
  dateTime,
  addMonths,
  invoiceNumber,
  pagination,
  csvCell
};
