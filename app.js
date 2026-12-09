const express = require('express');
const cookieParser = require('cookie-parser');
const fs = require('fs');
const path = require('path');
const env = require('./config/env');
const { notFound, errorHandler } = require('./middleware/errors');

const app = express();
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  next();
});
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

app.use('/api/v1', require('./routes'));
app.use('/api', notFound);

// After "npm run build", Express also serves the React app.
if (fs.existsSync(env.clientDist)) {
  app.use(express.static(env.clientDist));
  app.get('*', (req, res) => res.sendFile(path.join(env.clientDist, 'index.html')));
}

app.use(notFound);
app.use(errorHandler);

module.exports = app;
