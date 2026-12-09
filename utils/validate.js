const c = require('../config/constants');
const { HttpError } = require('./http');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const fail = (errors) => {
  if (Object.keys(errors).length) throw new HttpError(400, Object.values(errors)[0], errors);
};
const text = (v) => (typeof v === 'string' ? v.trim() : '');

function validateSignup(body = {}) {
  const name = text(body.name);
  const email = text(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  const errors = {};
  if (name.length < 2 || name.length > 60) errors.name = 'Name must be 2-60 characters';
  if (!EMAIL_RE.test(email)) errors.email = 'Enter a valid email address';
  // bcrypt only reads the first 72 bytes.
  if (password.length < 8 || Buffer.byteLength(password) > 72) errors.password = 'Password must be 8-72 characters';
  fail(errors);
  return { name, email, password };
}

// Accepts only strings for credentials, which blocks MongoDB operator injection.
function validateLogin(body = {}) {
  const email = text(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  if (!email || !password) throw new HttpError(400, 'Email and password are required');
  return { email, password };
}

function parseDueDate(value) {
  if (value === null || value === '') return null;
  const m = typeof value === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return undefined;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value) ? date : undefined;
}

// Returns only whitelisted fields. With partial=true (PATCH) absent fields are skipped.
function validateTask(body = {}, { partial = false } = {}) {
  const out = {};
  const errors = {};
  const has = (k) => body[k] !== undefined;
  if (!partial || has('title')) {
    const title = text(body.title);
    if (title.length < c.TITLE_MIN || title.length > c.TITLE_MAX) errors.title = 'Title must be 3-120 characters';
    else out.title = title;
  }
  if (has('description')) {
    if (typeof body.description !== 'string' || body.description.length > c.DESCRIPTION_MAX) {
      errors.description = `Description must be text of at most ${c.DESCRIPTION_MAX} characters`;
    } else out.description = body.description.trim();
  }
  for (const [key, allowed] of [['status', c.STATUSES], ['priority', c.PRIORITIES]]) {
    if (!has(key)) continue;
    if (!allowed.includes(body[key])) errors[key] = `${key} must be one of: ${allowed.join(', ')}`;
    else out[key] = body[key];
  }
  if (has('dueDate')) {
    const date = parseDueDate(body.dueDate);
    if (date === undefined) errors.dueDate = 'Due date must be a real date (YYYY-MM-DD)';
    else out.dueDate = date;
  }
  if (partial && !Object.keys(out).length && !Object.keys(errors).length) errors.body = 'No valid fields to update';
  fail(errors);
  return out;
}

const isObjectId = (v) => /^[a-f\d]{24}$/i.test(String(v));

module.exports = { validateSignup, validateLogin, validateTask, isObjectId };
