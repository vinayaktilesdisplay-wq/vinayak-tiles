import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { getSetting, setSetting } from '../database/db.js';

function getJwtSecret() {
  const secret = getSetting('jwt_secret');
  return secret || 'fallback-secret-change-me';
}

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const secret = getJwtSecret();
    const decoded = jwt.verify(token, secret);
    req.admin = decoded;
    next();
  } catch (err) {
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
}

function generateToken(payload) {
  const secret = getJwtSecret();
  return jwt.sign(payload, secret, { expiresIn: '24h' });
}

function verifyPassword(password) {
  const hash = getSetting('admin_password_hash');
  if (!hash) return false;
  return bcrypt.compareSync(password, hash);
}

function updatePassword(newPassword) {
  const hash = bcrypt.hashSync(newPassword, 10);
  setSetting('admin_password_hash', hash);
}

export {
  authenticateToken,
  generateToken,
  verifyPassword,
  updatePassword,
  getJwtSecret
};