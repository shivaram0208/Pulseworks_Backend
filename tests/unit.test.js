const test = require('node:test');
const assert = require('node:assert/strict');
const { validateTask, validateSignup, validateLogin } = require('../utils/validate');
const { detectImageType } = require('../utils/files');
const { summarise, answer } = require('../utils/assistant');

test('title must be 3-120 characters', () => {
  for (const title of ['', 'ab', '  ab  ', 'a'.repeat(121)]) {
    assert.throws(() => validateTask({ title }), /Title must be 3-120 characters/);
  }
  assert.equal(validateTask({ title: 'abc' }).title, 'abc');
  assert.equal(validateTask({ title: 'a'.repeat(120) }).title.length, 120);
});

test('task fields are whitelisted and checked', () => {
  assert.deepEqual(validateTask({ status: 'done', createdBy: 'x' }, { partial: true }), { status: 'done' });
  assert.throws(() => validateTask({ status: 'nope' }, { partial: true }));
  assert.throws(() => validateTask({ dueDate: '2026-02-30' }, { partial: true }));
  assert.throws(() => validateTask({}, { partial: true }));
});

test('credentials are validated', () => {
  assert.throws(() => validateSignup({ name: 'Al', email: 'bad', password: 'longenough' }));
  assert.throws(() => validateSignup({ name: 'Al', email: 'a@b.co', password: 'short' }));
  assert.throws(() => validateLogin({ email: { $ne: null }, password: 'x' }));
});

test('only real PNG and JPG bytes are accepted', () => {
  assert.equal(detectImageType(Buffer.from('89504e470d0a1a0a00', 'hex')).mimeType, 'image/png');
  assert.equal(detectImageType(Buffer.from('ffd8ffe000', 'hex')).mimeType, 'image/jpeg');
  assert.equal(detectImageType(Buffer.from('GIF89a')), null);
});

test('assistant summarises and cites sources', () => {
  const task = { _id: '1', title: 'Upload flow', description: 'Support drag and drop.', status: 'todo', priority: 'low', dueDate: null, attachments: [] };
  assert.match(summarise(task), /Upload flow/);
  assert.equal(answer('How does drag and drop work?', [task]).sources[0].title, 'Upload flow');
  assert.equal(answer('quantum', [task]).sources.length, 0);
});
