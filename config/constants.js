module.exports = {
  ROLES: ['member', 'admin'],
  STATUSES: ['todo', 'doing', 'done'],
  PRIORITIES: ['low', 'medium', 'high', 'urgent'],
  STATUS_LABELS: { todo: 'To do', doing: 'Doing', done: 'Done' },
  TITLE_MIN: 3,
  TITLE_MAX: 120,
  DESCRIPTION_MAX: 5000,
  MAX_FILE_BYTES: 5 * 1024 * 1024,
  MAX_ATTACHMENTS: 10,
  COOKIE_NAME: 'pw_token',
};
