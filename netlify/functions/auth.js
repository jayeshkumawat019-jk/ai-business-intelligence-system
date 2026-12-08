// netlify/functions/auth.js
// Complete Real Multi-Provider Authentication Endpoint:
// Email+Password, Email OTP & Verification, Password Reset, SMS OTP, Google OAuth, Admin Access & Stateful Sessions

require('dotenv').config();
const crypto = require('crypto');
const { handleOptions, success, error, parseJsonBody } = require('./_lib/respond');
const {
  signToken,
  verifyToken,
  extractToken,
  hashPassword,
  verifyPassword,
  hashOtpCode,
  verifyOtpCode,
  verifyStateToken
} = require('./_lib/auth');
const {
  getProviderStatus,
  sendRealEmail,
  sendRealSmsOtp,
  verifyRealTwilioOtp,
  buildGoogleAuthUrl
} = require('./_lib/providers');
const { validateRequired, validateString, sanitizeText } = require('./_lib/validate');
const db = require('./_lib/db');

const APP_PASSWORD = process.env.APP_PASSWORD || 'Admin@BI2026';
const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_COOLDOWN_MS = 45 * 1000;
const OTP_MAX_PER_WINDOW = 5;
const OTP_WINDOW_MS = 15 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;

function sanitizeUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    fullName: u.full_name,
    name: u.full_name,
    email: u.email || null,
    emailVerified: Boolean(u.email_verified),
    mobileNumber: u.mobile_number || null,
    mobileVerified: Boolean(u.mobile_verified),
    avatarUrl: u.avatar_url || null,
    jobTitle: u.job_title || '',
    company: u.company || '',
    authProviders: Array.isArray(u.auth_providers) ? u.auth_providers : ['email'],
    hasPassword: Boolean(u.password_hash),
    role: u.role || 'analyst',
    status: u.status || 'active',
    createdAt: u.created_at,
    lastLoginAt: u.last_login_at
  };
}

function normalizeEmail(email) {
  const clean = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean)) {
    throw new Error('Please enter a valid email address.');
  }
  return clean;
}

function normalizeMobile(countryCode, mobile) {
  const raw = String(mobile || '').trim();
  const combined = raw.startsWith('+') ? raw : `${countryCode || '+91'}${raw}`;
  const digits = combined.replace(/[^\d+]/g, '');
  if (!/^\+[1-9]\d{7,14}$/.test(digits)) {
    throw new Error('Please enter a valid mobile number with country code (e.g. +91 9820112345).');
  }
  return digits;
}

async function createSessionForUser(user, provider, event) {
  const jti = crypto.randomUUID();
  const nowIso = new Date().toISOString();
  const expiresIso = new Date(Date.now() + 8 * 3600 * 1000).toISOString();

  await db.update('users', user.id, { last_login_at: nowIso });
  const freshUser = (await db.getById('users', user.id)) || { ...user, last_login_at: nowIso };

  const headers = event.headers || {};
  await db.insert('user_sessions', {
    id: jti,
    user_id: freshUser.id,
    provider,
    user_agent: String(headers['user-agent'] || 'Web Client').slice(0, 240),
    ip_address: String(headers['x-nf-client-connection-ip'] || headers['x-forwarded-for'] || 'local').split(',')[0].trim(),
    expires_at: expiresIso,
    revoked_at: null,
    last_seen_at: nowIso
  });

  const token = signToken({
    jti,
    sub: freshUser.id,
    userId: freshUser.id,
    role: freshUser.role || 'analyst',
    email: freshUser.email || undefined,
    name: freshUser.full_name
  });

  return { token, user: sanitizeUser(freshUser) };
}

async function enforceOtpRateLimit(destination, channel) {
  const all = await db.getAll('auth_challenges', { filter: { destination, channel } });
  const now = Date.now();
  const recent = all.filter(c => (now - new Date(c.created_at).getTime()) < OTP_WINDOW_MS);
  if (recent.length >= OTP_MAX_PER_WINDOW) {
    const err = new Error('Too many OTP requests. Please wait 15 minutes before trying again.');
    err.statusCode = 429;
    throw err;
  }
  const latest = recent.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0];
  if (latest && (now - new Date(latest.created_at).getTime()) < OTP_COOLDOWN_MS) {
    const waitSec = Math.ceil((OTP_COOLDOWN_MS - (now - new Date(latest.created_at).getTime())) / 1000);
    const err = new Error(`Please wait ${waitSec}s before requesting a new verification code.`);
    err.statusCode = 429;
    throw err;
  }
}

async function createAndValidateChallenge({ userId, channel, destination, code }) {
  const salt = crypto.randomBytes(16).toString('hex');
  const codeHash = hashOtpCode(code, salt);
  return db.insert('auth_challenges', {
    user_id: userId || null,
    channel,
    destination,
    code_hash: codeHash,
    salt,
    expires_at: new Date(Date.now() + OTP_TTL_MS).toISOString(),
    attempts: 0,
    consumed_at: null
  });
}

async function verifyStoredChallenge({ channel, destination, code }) {
  const list = await db.getAll('auth_challenges', { filter: { destination, channel } });
  const active = list
    .filter(c => !c.consumed_at)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0];

  if (!active) {
    throw new Error('No active verification code found. Please request a new code.');
  }
  if (new Date(active.expires_at).getTime() < Date.now()) {
    throw new Error('Verification code has expired. Please request a new code.');
  }
  if ((active.attempts || 0) >= OTP_MAX_ATTEMPTS) {
    throw new Error('Maximum verification attempts exceeded. Please request a new code.');
  }

  const ok = verifyOtpCode(String(code).trim(), active.salt, active.code_hash);
  if (!ok) {
    await db.update('auth_challenges', active.id, { attempts: (active.attempts || 0) + 1 });
    throw new Error('Invalid verification code.');
  }

  await db.update('auth_challenges', active.id, { consumed_at: new Date().toISOString() });
  return active;
}

exports.handler = async function (event, context) {
  if (event.httpMethod === 'OPTIONS') {
    return handleOptions();
  }

  // 1. Session & Provider Status Check: GET /api/auth
  if (event.httpMethod === 'GET') {
    const qs = event.queryStringParameters || {};
    const providers = getProviderStatus();
    const rawToken = extractToken(event);

    if (!rawToken) {
      if (qs.providers === '1') {
        return success({ authenticated: false, providers });
      }
      return error('No active session token', 401);
    }

    const { valid, user, error: authError } = verifyToken(rawToken);
    if (!valid) {
      return error(authError || 'Session expired', 401);
    }

    let dbUser = null;
    if (user.userId) {
      dbUser = await db.getById('users', user.userId);
    }

    return success({
      authenticated: true,
      user: dbUser ? sanitizeUser(dbUser) : user,
      providers
    });
  }

  // 2. Authentication Actions: POST /api/auth
  if (event.httpMethod === 'POST') {
    try {
      const body = parseJsonBody(event);
      const action = body.action || (body.password && !body.email ? 'admin_password' : 'login_email');

      // A. Legacy / Enterprise Admin Password Sign-In (preserves self-test contract)
      if (action === 'admin_password') {
        const password = body.password;
        if (!password) return error('Password is required', 400);
        if (password !== APP_PASSWORD) return error('Incorrect password. Please try again.', 401);

        const users = await db.getAll('users');
        let adminUser = users.find(u => u.id === '00000000-0000-0000-0000-000000000001' || u.role === 'business_owner');
        if (!adminUser) {
          adminUser = await db.insert('users', {
            id: '00000000-0000-0000-0000-000000000001',
            full_name: 'Authorized Administrator',
            email: 'admin@pravah.local',
            email_verified: true,
            auth_providers: ['admin_password'],
            role: 'business_owner',
            status: 'active'
          });
        }
        const session = await createSessionForUser(adminUser, 'admin_password', event);
        return success({
          token: session.token,
          user: { ...session.user, expiresIn: '8 hours' }
        });
      }

      // B. Email + Password Registration
      if (action === 'register_email') {
        validateRequired(body, ['fullName', 'email', 'password']);
        const fullName = sanitizeText(validateString(body.fullName, 'fullName', { minLength: 2, maxLength: 120 }));
        const email = normalizeEmail(body.email);
        const password = String(body.password || '');
        if (password.length < 8) {
          return error('Password must be at least 8 characters long.', 400);
        }

        let mobileNumber = null;
        if (body.mobileNumber && String(body.mobileNumber).trim() !== '') {
          mobileNumber = normalizeMobile(body.countryCode || '+91', body.mobileNumber);
        }

        const existingUsers = await db.getAll('users');
        if (existingUsers.some(u => u.email && u.email.toLowerCase() === email)) {
          return error('An account with this email address already exists. Please sign in instead.', 409);
        }
        if (mobileNumber && existingUsers.some(u => u.mobile_number === mobileNumber)) {
          return error('An account with this mobile number already exists.', 409);
        }

        const newUser = await db.insert('users', {
          full_name: fullName,
          email,
          email_verified: false,
          mobile_number: mobileNumber,
          mobile_verified: false,
          password_hash: hashPassword(password),
          company: sanitizeText(body.company || ''),
          job_title: sanitizeText(body.jobTitle || ''),
          auth_providers: ['email'],
          role: 'analyst',
          status: 'active'
        });

        const providerStatus = getProviderStatus();
        let verificationEmailSent = false;
        if (providerStatus.emailDelivery) {
          const code = String(crypto.randomInt(100000, 999999));
          await createAndValidateChallenge({ userId: newUser.id, channel: 'email_verify', destination: email, code });
          await sendRealEmail({
            to: email,
            subject: 'Verify your PRAVAH account',
            text: `Hello ${fullName},\n\nYour PRAVAH email verification code is: ${code}\nIt expires in 10 minutes.`,
            html: `<div style="font-family:Inter,sans-serif;max-width:520px;padding:24px;border:1px solid #e2e8f0;"><h2 style="color:#061D5E;">Verify your PRAVAH email</h2><p>Hello ${fullName},</p><p>Use the verification code below to verify your email address:</p><div style="font-size:28px;font-weight:800;letter-spacing:6px;color:#0038B8;margin:18px 0;">${code}</div><p style="color:#64748B;font-size:12px;">Expires in 10 minutes.</p></div>`
          });
          verificationEmailSent = true;
        }

        const session = await createSessionForUser(newUser, 'email', event);
        return success({
          ...session,
          verificationEmailSent,
          emailProviderConfigured: providerStatus.emailDelivery
        }, 201);
      }

      // C. Email + Password Login
      if (action === 'login_email') {
        validateRequired(body, ['email', 'password']);
        const email = normalizeEmail(body.email);
        const password = String(body.password || '');

        const users = await db.getAll('users');
        const user = users.find(u => u.email && u.email.toLowerCase() === email);
        if (!user || !user.password_hash || !verifyPassword(password, user.password_hash)) {
          return error('Invalid email or password.', 401);
        }
        if (user.status === 'suspended') {
          return error('This account is suspended. Please contact your administrator.', 403);
        }

        const session = await createSessionForUser(user, 'email', event);
        return success(session);
      }

      // D. Send Email OTP (for Passwordless Login or Email Verification)
      if (action === 'send_email_otp') {
        validateRequired(body, ['email']);
        const email = normalizeEmail(body.email);
        const channel = body.purpose === 'verify' ? 'email_verify' : 'email_otp';

        const status = getProviderStatus();
        if (!status.emailDelivery) {
          return error('Real Email OTP requires RESEND_API_KEY (or BREVO_API_KEY) and EMAIL_FROM configured on the backend.', 503);
        }

        await enforceOtpRateLimit(email, channel);
        const code = String(crypto.randomInt(100000, 999999));

        const users = await db.getAll('users');
        const existing = users.find(u => u.email && u.email.toLowerCase() === email);
        await createAndValidateChallenge({ userId: existing?.id, channel, destination: email, code });

        await sendRealEmail({
          to: email,
          subject: channel === 'email_verify' ? 'Verify your PRAVAH email' : 'Your PRAVAH sign-in code',
          text: `Your PRAVAH verification code is ${code}. Valid for 10 minutes.`,
          html: `<div style="font-family:Inter,sans-serif;max-width:520px;padding:24px;border:1px solid #e2e8f0;"><h2 style="color:#061D5E;">PRAVAH Verification Code</h2><p>Enter this 6-digit code to continue:</p><div style="font-size:28px;font-weight:800;letter-spacing:6px;color:#0038B8;margin:18px 0;">${code}</div><p style="color:#64748B;font-size:12px;">Valid for 10 minutes.</p></div>`
        });

        return success({ sent: true, destination: email, channel, expiresInSeconds: 600 });
      }

      // E. Verify Email OTP (Sign-in, Register-if-new, or Verify Existing Email)
      if (action === 'verify_email_otp') {
        validateRequired(body, ['email', 'code']);
        const email = normalizeEmail(body.email);
        const channel = body.purpose === 'verify' ? 'email_verify' : 'email_otp';
        await verifyStoredChallenge({ channel, destination: email, code: body.code });

        const users = await db.getAll('users');
        let user = users.find(u => u.email && u.email.toLowerCase() === email);
        if (!user) {
          user = await db.insert('users', {
            full_name: sanitizeText(body.fullName || email.split('@')[0]),
            email,
            email_verified: true,
            auth_providers: ['email_otp'],
            role: 'analyst',
            status: 'active'
          });
        } else {
          const providers = Array.isArray(user.auth_providers) ? [...user.auth_providers] : [];
          if (!providers.includes('email_otp')) providers.push('email_otp');
          user = await db.update('users', user.id, { email_verified: true, auth_providers: providers });
        }

        const session = await createSessionForUser(user, 'email_otp', event);
        return success(session);
      }

      // F. Forgot Password -> Send Real Reset Email
      if (action === 'forgot_password') {
        validateRequired(body, ['email']);
        const email = normalizeEmail(body.email);
        const status = getProviderStatus();
        if (!status.emailDelivery) {
          return error('Password reset email delivery requires RESEND_API_KEY (or BREVO_API_KEY) and EMAIL_FROM configured on the backend.', 503);
        }

        await enforceOtpRateLimit(email, 'password_reset');
        const users = await db.getAll('users');
        const user = users.find(u => u.email && u.email.toLowerCase() === email);

        if (user) {
          const code = String(crypto.randomInt(100000, 999999));
          await createAndValidateChallenge({ userId: user.id, channel: 'password_reset', destination: email, code });
          await sendRealEmail({
            to: email,
            subject: 'PRAVAH Password Reset Code',
            text: `Use code ${code} to reset your PRAVAH password. Valid for 10 minutes.`,
            html: `<div style="font-family:Inter,sans-serif;max-width:520px;padding:24px;border:1px solid #e2e8f0;"><h2 style="color:#061D5E;">Password Reset Request</h2><p>Enter this 6-digit reset code along with your new password:</p><div style="font-size:28px;font-weight:800;letter-spacing:6px;color:#0038B8;margin:18px 0;">${code}</div><p style="color:#64748B;font-size:12px;">If you did not request a reset, ignore this email.</p></div>`
          });
        }

        return success({ sent: true, message: 'If an account matches this email, a reset code has been sent.' });
      }

      // G. Reset Password with Verified Code
      if (action === 'reset_password') {
        validateRequired(body, ['email', 'code', 'newPassword']);
        const email = normalizeEmail(body.email);
        const newPassword = String(body.newPassword || '');
        if (newPassword.length < 8) {
          return error('New password must be at least 8 characters long.', 400);
        }

        await verifyStoredChallenge({ channel: 'password_reset', destination: email, code: body.code });

        const users = await db.getAll('users');
        const user = users.find(u => u.email && u.email.toLowerCase() === email);
        if (!user) return error('Account not found.', 404);

        const providers = Array.isArray(user.auth_providers) ? [...user.auth_providers] : [];
        if (!providers.includes('email')) providers.push('email');
        await db.update('users', user.id, { password_hash: hashPassword(newPassword), auth_providers: providers });

        // Revoke previous active sessions on password reset
        const sessions = await db.getAll('user_sessions', { filter: { user_id: user.id } });
        const nowIso = new Date().toISOString();
        for (const s of sessions) {
          if (!s.revoked_at) await db.update('user_sessions', s.id, { revoked_at: nowIso });
        }

        return success({ reset: true, message: 'Password updated successfully. You may now sign in.' });
      }

      // H. Mobile SMS OTP -> Real Provider Delivery Only (Zero Simulation)
      if (action === 'send_sms_otp') {
        validateRequired(body, ['mobileNumber']);
        const phone = normalizeMobile(body.countryCode || '+91', body.mobileNumber);

        const status = getProviderStatus();
        if (!status.smsDelivery) {
          return error('Real SMS OTP requires Twilio (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_VERIFY_SERVICE_SID/TWILIO_FROM_NUMBER) or MSG91 credentials in .env.', 503);
        }

        await enforceOtpRateLimit(phone, 'sms_otp');
        const code = String(crypto.randomInt(100000, 999999));
        const smsRes = await sendRealSmsOtp({ phone, code });

        const users = await db.getAll('users');
        const existing = users.find(u => u.mobile_number === phone);
        await createAndValidateChallenge({
          userId: existing?.id,
          channel: 'sms_otp',
          destination: phone,
          code: smsRes.usesProviderCheck ? 'TWILIO_VERIFY_MANAGED' : code
        });

        return success({ sent: true, mobileNumber: phone, provider: smsRes.provider, expiresInSeconds: 600 });
      }

      // I. Verify Mobile SMS OTP
      if (action === 'verify_sms_otp') {
        validateRequired(body, ['mobileNumber', 'code']);
        const phone = normalizeMobile(body.countryCode || '+91', body.mobileNumber);
        const code = String(body.code).trim();
        const status = getProviderStatus();

        if (!status.smsDelivery) {
          return error('SMS OTP provider is not configured on the backend.', 503);
        }

        if (status.smsProviderName === 'twilio_verify') {
          const ok = await verifyRealTwilioOtp({ phone, code });
          if (!ok) return error('Invalid or expired SMS OTP.', 401);
        } else {
          await verifyStoredChallenge({ channel: 'sms_otp', destination: phone, code });
        }

        const users = await db.getAll('users');
        let user = users.find(u => u.mobile_number === phone);
        if (!user) {
          user = await db.insert('users', {
            full_name: sanitizeText(body.fullName || `User ${phone.slice(-4)}`),
            mobile_number: phone,
            mobile_verified: true,
            auth_providers: ['mobile'],
            role: 'analyst',
            status: 'active'
          });
        } else {
          const providers = Array.isArray(user.auth_providers) ? [...user.auth_providers] : [];
          if (!providers.includes('mobile')) providers.push('mobile');
          user = await db.update('users', user.id, { mobile_verified: true, auth_providers: providers });
        }

        const session = await createSessionForUser(user, 'mobile', event);
        return success(session);
      }

      // J. Google OAuth Init -> Returns Google Account Selection URL
      if (action === 'google_init') {
        const originHeader = event.headers?.origin || (event.headers?.host ? `http://${event.headers.host}` : 'http://localhost:8888');
        const result = buildGoogleAuthUrl(originHeader);
        return success(result);
      }

      // K. Google OAuth Short-Lived Code Exchange
      if (action === 'exchange_google_code') {
        validateRequired(body, ['code']);
        const payload = verifyStateToken(body.code);
        if (!payload || payload.flow !== 'google_login_exchange' || !payload.userId) {
          return error('Invalid or expired Google login exchange code.', 401);
        }
        const user = await db.getById('users', payload.userId);
        if (!user) return error('Account not found.', 404);
        const session = await createSessionForUser(user, 'google', event);
        return success(session);
      }

      // L. Stateful Logout (Revoke Current Session JTI)
      if (action === 'logout') {
        const rawToken = extractToken(event);
        if (rawToken) {
          const { valid, user } = verifyToken(rawToken);
          if (valid && user?.jti) {
            await db.update('user_sessions', user.jti, { revoked_at: new Date().toISOString() });
          }
        }
        return success({ loggedOut: true });
      }

      return error(`Unsupported auth action '${action}'.`, 400);
    } catch (err) {
      return error(err.message || 'Authentication failed', err.statusCode || 400);
    }
  }

  return error(`HTTP Method ${event.httpMethod} not allowed on /api/auth`, 405);
};
