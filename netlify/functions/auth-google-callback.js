// netlify/functions/auth-google-callback.js
// Real Google OAuth 2.0 Callback Handler: prevents duplicates & links accounts by verified email

require('dotenv').config();
const { handleGoogleCallback } = require('./_lib/providers');
const { signStateToken } = require('./_lib/auth');
const db = require('./_lib/db');

function redirectResponse(location) {
  return {
    statusCode: 302,
    headers: {
      'Location': location,
      'Cache-Control': 'no-store'
    },
    body: ''
  };
}

exports.handler = async function (event) {
  const qs = event.queryStringParameters || {};
  const originHeader = event.headers?.host ? `https://${event.headers.host}` : 'http://localhost:8888';
  const fallbackBase = (process.env.APP_URL || originHeader).replace(/\/$/, '');

  if (qs.error) {
    return redirectResponse(`${fallbackBase}/#/login?google_error=${encodeURIComponent(qs.error_description || qs.error)}`);
  }

  if (!qs.code || !qs.state) {
    return redirectResponse(`${fallbackBase}/#/login?google_error=${encodeURIComponent('Missing Google OAuth authorization parameters.')}`);
  }

  try {
    const profile = await handleGoogleCallback(qs.code, qs.state, fallbackBase);
    const users = await db.getAll('users');

    // 1. Find by unique google_sub
    let user = users.find(u => u.google_sub && u.google_sub === profile.googleSub);

    // 2. Otherwise safely link to existing account with verified matching email (no duplicate accounts!)
    if (!user && profile.email && profile.emailVerified) {
      user = users.find(u => u.email && u.email.toLowerCase() === profile.email);
      if (user) {
        const providers = Array.isArray(user.auth_providers) ? [...user.auth_providers] : [];
        if (!providers.includes('google')) providers.push('google');
        user = await db.update('users', user.id, {
          google_sub: profile.googleSub,
          email_verified: true,
          avatar_url: user.avatar_url || profile.avatarUrl,
          auth_providers: providers
        });
      }
    }

    // 3. Otherwise register new user record
    if (!user) {
      user = await db.insert('users', {
        full_name: profile.fullName,
        email: profile.email,
        email_verified: profile.emailVerified,
        avatar_url: profile.avatarUrl,
        google_sub: profile.googleSub,
        auth_providers: ['google'],
        role: 'analyst',
        status: 'active'
      });
    }

    // Issue short-lived 60-second exchange code (never pass JWT directly in redirect URL)
    const exchangeCode = signStateToken({ flow: 'google_login_exchange', userId: user.id }, 60);
    return redirectResponse(`${profile.baseUrl}/#/login?google_code=${encodeURIComponent(exchangeCode)}`);
  } catch (err) {
    return redirectResponse(`${fallbackBase}/#/login?google_error=${encodeURIComponent(err.message || 'Google authentication failed')}`);
  }
};
