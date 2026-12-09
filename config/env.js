const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const { JWT_SECRET } = process.env;
if (!JWT_SECRET || JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be set in server/.env (at least 32 characters). See .env.example.');
}

module.exports = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/pulseworks',
  jwtSecret: JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  isProduction: process.env.NODE_ENV === 'production',
  uploadDir: path.join(__dirname, '..', 'uploads'),
  clientDist: path.join(__dirname, '..', '..', 'frontend', 'dist'),
};
