// netlify/functions/_lib/auth.js
// JWT Authentication, Scrypt Password Hashing, OTP Crypto, Session Revocation & RBAC

require('dotenv').config();
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { handleOptions, error } = require('./respond');
const db = require('./db');

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-jwt-key-change-in-production-bi-2026';
const TOKEN_EXPIRY = '8h';

function signToken(payload = {}) {
  const jti = payload.jti || crypto.randomUUID();
  return jwt.sign(
    {
      sub: payload.sub || payload.userId || 'business-admin',
      role: payload.role || 'admin',
      jti,
      ...payload
    },
    JWT_SECRET,
    { expiresIn: TOKEN_EXPIRY }
  );
}

function verifyToken(token) {
  if (!token) return { valid: false, error: 'Token missing' };
  try {
    const cleanToken = token.startsWith('Bearer ') ? token.slice(7).trim() : token.trim();
    const decoded = jwt.verify(cleanToken, JWT_SECRET);
    return { valid: true, user: decoded };
  } catch (err) {
    return { valid: false, error: err.name === 'TokenExpiredError' ? 'Session expired. Please log in again.' : 'Invalid authentication token.' };
  }
}

function extractToken(event) {
  const headers = event.headers || {};
  const authHeader = headers.authorization || headers.Authorization;
  if (!authHeader) return null;
  return authHeader;
}

// Scrypt Password Hashing (Node native CSPRNG + 64-byte derived key)
function hashPassword(plainPassword) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(plainPassword), salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyPassword(plainPassword, storedHash) {
  if (!plainPassword || !storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, originalHex] = parts;
  const derivedBuf = crypto.scryptSync(String(plainPassword), salt, 64);
  const originalBuf = Buffer.from(originalHex, 'hex');
  if (derivedBuf.length !== originalBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, originalBuf);
}

function hashOtpCode(code, salt) {
  return crypto.createHmac('sha256', JWT_SECRET).update(`${salt}:${String(code)}`).digest('hex');
}

function verifyOtpCode(code, salt, expectedHash) {
  const actual = Buffer.from(hashOtpCode(code, salt), 'hex');
  const expected = Buffer.from(String(expectedHash || ''), 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function signStateToken(payload, ttlSeconds = 600) {
  return jwt.sign({ ...payload, nonce: crypto.randomBytes(8).toString('hex') }, JWT_SECRET, { expiresIn: ttlSeconds });
}

function verifyStateToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

async function isSessionActive(decoded) {
  if (!decoded?.jti) return true;
  try {
    const sess = await db.getById('user_sessions', decoded.jti);
    if (!sess) return true; // Backward compatibility for stateless tokens
    if (sess.revoked_at) return false;
    if (sess.expires_at && new Date(sess.expires_at).getTime() < Date.now()) return false;
    return true;
  } catch {
    return true;
  }
}

function requireAuth(handler, options = {}) {
  return async function (event, context) {
    if (event.httpMethod === 'OPTIONS') {
      return handleOptions();
    }

    const rawToken = extractToken(event);
    if (!rawToken) {
      return error('Access denied. Authentication token required.', 401);
    }

    const { valid, user, error: authError } = verifyToken(rawToken);
    if (!valid) {
      return error(authError || 'Unauthorized access.', 401);
    }

    const active = await isSessionActive(user);
    if (!active) {
      return error('Your session has been signed out or expired. Please sign in again.', 401);
    }

    if (Array.isArray(options.roles) && options.roles.length > 0 && !options.roles.includes(user.role)) {
      return error('Insufficient permissions for this operation.', 403);
    }

    event.user = user;

    try {
      return await handler(event, context);
    } catch (err) {
      console.error(`[Handler Error] ${event.path || ''}:`, err);
      return error(err.message || 'An internal server error occurred', err.statusCode || 500);
    }
  };
}

module.exports = {
  signToken,
  verifyToken,
  extractToken,
  hashPassword,
  verifyPassword,
  hashOtpCode,
  verifyOtpCode,
  signStateToken,
  verifyStateToken,
  requireAuth
};
