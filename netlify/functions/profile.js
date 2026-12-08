// netlify/functions/profile.js
// Authenticated User Profile, Email/Mobile Update, Password Management & Session Control

const { requireAuth, hashPassword, verifyPassword } = require('./_lib/auth');
const { success, error, parseJsonBody } = require('./_lib/respond');
const { validateString, sanitizeText } = require('./_lib/validate');
const { getProviderStatus } = require('./_lib/providers');
const db = require('./_lib/db');

function sanitizeProfile(u) {
  return {
    id: u.id,
    fullName: u.full_name,
    email: u.email || '',
    emailVerified: Boolean(u.email_verified),
    mobileNumber: u.mobile_number || '',
    mobileVerified: Boolean(u.mobile_verified),
    avatarUrl: u.avatar_url || '',
    jobTitle: u.job_title || '',
    company: u.company || '',
    authProviders: Array.isArray(u.auth_providers) ? u.auth_providers : [],
    hasPassword: Boolean(u.password_hash),
    role: u.role || 'analyst',
    status: u.status || 'active',
    createdAt: u.created_at,
    lastLoginAt: u.last_login_at
  };
}

exports.handler = requireAuth(async function (event) {
  const userId = event.user.userId || event.user.sub;
  if (!userId) return error('User identity missing from session.', 401);

  const user = await db.getById('users', userId);
  if (!user) return error('User profile not found in database.', 404);

  if (event.httpMethod === 'GET') {
    const allSessions = await db.getAll('user_sessions', { filter: { user_id: user.id } });
    const now = Date.now();
    const activeSessions = allSessions
      .filter(s => !s.revoked_at && (!s.expires_at || new Date(s.expires_at).getTime() > now))
      .map(s => ({
        id: s.id,
        provider: s.provider,
        userAgent: s.user_agent,
        ipAddress: s.ip_address,
        createdAt: s.created_at,
        expiresAt: s.expires_at,
        isCurrent: s.id === event.user.jti
      }));

    return success({
      profile: sanitizeProfile(user),
      sessions: activeSessions,
      providers: getProviderStatus()
    });
  }

  if (event.httpMethod === 'PUT') {
    const body = parseJsonBody(event);
    const action = body.action || 'update_profile';

    if (action === 'update_profile') {
      const fullName = sanitizeText(validateString(body.fullName || user.full_name, 'fullName', { minLength: 2, maxLength: 120 }));
      const jobTitle = sanitizeText(body.jobTitle || '');
      const company = sanitizeText(body.company || '');

      const updated = await db.update('users', user.id, {
        full_name: fullName,
        job_title: jobTitle,
        company
      });

      return success({ profile: sanitizeProfile(updated), message: 'Profile updated successfully.' });
    }

    if (action === 'update_email') {
      const nextEmail = String(body.email || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(nextEmail)) {
        return error('Please provide a valid email address.', 400);
      }

      const users = await db.getAll('users');
      if (users.some(u => u.id !== user.id && u.email && u.email.toLowerCase() === nextEmail)) {
        return error('Another account already uses this email address.', 409);
      }

      const updated = await db.update('users', user.id, {
        email: nextEmail,
        email_verified: false
      });

      return success({
        profile: sanitizeProfile(updated),
        message: 'Email updated. Verification is pending until confirmed via Email OTP.'
      });
    }

    if (action === 'update_mobile') {
      const raw = String(body.mobileNumber || '').trim();
      const combined = raw.startsWith('+') ? raw : `${body.countryCode || '+91'}${raw}`;
      const normalized = combined.replace(/[^\d+]/g, '');
      if (!/^\+[1-9]\d{7,14}$/.test(normalized)) {
        return error('Invalid mobile number format. Include valid country code.', 400);
      }

      const users = await db.getAll('users');
      if (users.some(u => u.id !== user.id && u.mobile_number === normalized)) {
        return error('Another account already uses this mobile number.', 409);
      }

      const updated = await db.update('users', user.id, {
        mobile_number: normalized,
        mobile_verified: false
      });

      return success({
        profile: sanitizeProfile(updated),
        message: 'Mobile number updated. Verification is pending until confirmed via SMS OTP.'
      });
    }

    if (action === 'change_password') {
      const nextPassword = String(body.newPassword || '');
      if (nextPassword.length < 8) {
        return error('New password must be at least 8 characters long.', 400);
      }

      if (user.password_hash) {
        if (!body.currentPassword || !verifyPassword(body.currentPassword, user.password_hash)) {
          return error('Current password is incorrect.', 401);
        }
      }

      const providers = Array.isArray(user.auth_providers) ? [...user.auth_providers] : [];
      if (!providers.includes('email')) providers.push('email');

      const updated = await db.update('users', user.id, {
        password_hash: hashPassword(nextPassword),
        auth_providers: providers
      });

      return success({ profile: sanitizeProfile(updated), message: 'Password updated securely.' });
    }

    if (action === 'revoke_session') {
      const targetId = body.sessionId;
      if (!targetId) return error('sessionId is required', 400);
      const sess = await db.getById('user_sessions', targetId);
      if (!sess || sess.user_id !== user.id) {
        return error('Session not found.', 404);
      }
      await db.update('user_sessions', targetId, { revoked_at: new Date().toISOString() });
      return success({ revokedId: targetId, message: 'Session signed out.' });
    }

    return error(`Unsupported profile action '${action}'.`, 400);
  }

  return error(`Method ${event.httpMethod} not allowed`, 405);
});
