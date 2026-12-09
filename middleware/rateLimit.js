const { HttpError } = require('../utils/http');

// Small in-memory limiter against password guessing (per server process).
module.exports = ({ windowMs = 15 * 60 * 1000, max = 30 } = {}) => {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const entry = hits.get(req.ip);
    if (!entry || now > entry.reset) hits.set(req.ip, { count: 1, reset: now + windowMs });
    else if (++entry.count > max) return next(new HttpError(429, 'Too many attempts. Try again later.'));
    next();
  };
};
