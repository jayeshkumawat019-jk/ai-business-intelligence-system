// netlify/functions/_lib/providers.js
// Real External Authentication & Messaging Providers (Zero Simulation)
// Google OAuth 2.0, Resend / Brevo Email Delivery, Twilio / MSG91 SMS OTP

require('dotenv').config();
const db = require('./db');
const { signStateToken, verifyStateToken } = require('./auth');

function isConfiguredValue(val, placeholderHint) {
  return Boolean(val && String(val).trim() !== '' && (!placeholderHint || !String(val).includes(placeholderHint)));
}

function getProviderStatus() {
  const googleClientId = process.env.GOOGLE_CLIENT_ID;
  const googleSecret = process.env.GOOGLE_CLIENT_SECRET;
  const resendKey = process.env.RESEND_API_KEY;
  const brevoKey = process.env.BREVO_API_KEY;
  const twilioSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioToken = process.env.TWILIO_AUTH_TOKEN;
  const twilioVerifySid = process.env.TWILIO_VERIFY_SERVICE_SID;
  const twilioFrom = process.env.TWILIO_FROM_NUMBER;
  const msg91Key = process.env.MSG91_AUTH_KEY;
  const msg91Template = process.env.MSG91_TEMPLATE_ID;
  const geminiKey = process.env.GEMINI_API_KEY;

  return {
    googleOAuth: isConfiguredValue(googleClientId, 'your-google') && isConfiguredValue(googleSecret, 'your-google'),
    emailDelivery: isConfiguredValue(resendKey, 'your-resend') || isConfiguredValue(brevoKey, 'your-brevo'),
    emailProviderName: isConfiguredValue(resendKey, 'your-resend') ? 'resend' : (isConfiguredValue(brevoKey, 'your-brevo') ? 'brevo' : null),
    smsDelivery: (isConfiguredValue(twilioSid, 'your-twilio') && isConfiguredValue(twilioToken, 'your-twilio') && (isConfiguredValue(twilioVerifySid) || isConfiguredValue(twilioFrom)))
      || (isConfiguredValue(msg91Key, 'your-msg91') && isConfiguredValue(msg91Template)),
    smsProviderName: isConfiguredValue(twilioVerifySid) ? 'twilio_verify' : (isConfiguredValue(twilioFrom) ? 'twilio_sms' : (isConfiguredValue(msg91Key) ? 'msg91' : null)),
    geminiAI: isConfiguredValue(geminiKey, 'your-gemini'),
    supabaseDB: db.isSupabaseConfigured()
  };
}

// ------------------------------------------------------------------
// 1. REAL EMAIL DELIVERY (Resend / Brevo REST API)
// ------------------------------------------------------------------
async function sendRealEmail({ to, subject, html, text }) {
  const status = getProviderStatus();
  if (!status.emailDelivery) {
    const err = new Error('Real email delivery requires RESEND_API_KEY (or BREVO_API_KEY) and EMAIL_FROM in environment variables.');
    err.statusCode = 503;
    throw err;
  }

  const from = process.env.EMAIL_FROM || 'PRAVAH Security <onboarding@resend.dev>';

  if (status.emailProviderName === 'resend') {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ from, to: [to], subject, html, text })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.message || `Email delivery failed (${res.status})`);
    }
    return { provider: 'resend', messageId: data.id };
  }

  if (status.emailProviderName === 'brevo') {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': process.env.BREVO_API_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        sender: { name: 'PRAVAH Security', email: from.replace(/.*<|>|\s/g, '') || 'noreply@pravah.local' },
        to: [{ email: to }],
        subject,
        htmlContent: html,
        textContent: text
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.message || `Brevo email delivery failed (${res.status})`);
    }
    return { provider: 'brevo', messageId: data.messageId };
  }
}

// ------------------------------------------------------------------
// 2. REAL SMS OTP DELIVERY (Twilio Verify / Twilio SMS / MSG91)
// ------------------------------------------------------------------
async function sendRealSmsOtp({ phone, code }) {
  const status = getProviderStatus();
  if (!status.smsDelivery) {
    const err = new Error('Real SMS OTP delivery requires TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_VERIFY_SERVICE_SID (or TWILIO_FROM_NUMBER / MSG91_AUTH_KEY) in environment variables.');
    err.statusCode = 503;
    throw err;
  }

  const basicAuth = Buffer.from(`${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`).toString('base64');

  if (status.smsProviderName === 'twilio_verify') {
    const url = `https://verify.twilio.com/v2/Services/${encodeURIComponent(process.env.TWILIO_VERIFY_SERVICE_SID)}/Verifications`;
    const body = new URLSearchParams({ To: phone, Channel: 'sms' });
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${basicAuth}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: body.toString()
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.message || `Twilio Verify failed (${res.status})`);
    return { provider: 'twilio_verify', usesProviderCheck: true, sid: data.sid };
  }

  if (status.smsProviderName === 'twilio_sms') {
    const url = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(process.env.TWILIO_ACCOUNT_SID)}/Messages.json`;
    const body = new URLSearchParams({
      To: phone,
      From: process.env.TWILIO_FROM_NUMBER,
      Body: `Your PRAVAH verification code is ${code}. It expires in 10 minutes.`
    });
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${basicAuth}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: body.toString()
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.message || `Twilio SMS failed (${res.status})`);
    return { provider: 'twilio_sms', usesProviderCheck: false, sid: data.sid };
  }

  if (status.smsProviderName === 'msg91') {
    const url = `https://control.msg91.com/api/v5/otp?template_id=${encodeURIComponent(process.env.MSG91_TEMPLATE_ID)}&mobile=${encodeURIComponent(phone.replace('+', ''))}&otp=${encodeURIComponent(code)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'authkey': process.env.MSG91_AUTH_KEY, 'Content-Type': 'application/json' }
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.type === 'error') throw new Error(data?.message || `MSG91 SMS failed (${res.status})`);
    return { provider: 'msg91', usesProviderCheck: false };
  }
}

async function verifyRealTwilioOtp({ phone, code }) {
  const basicAuth = Buffer.from(`${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`).toString('base64');
  const url = `https://verify.twilio.com/v2/Services/${encodeURIComponent(process.env.TWILIO_VERIFY_SERVICE_SID)}/VerificationCheck`;
  const body = new URLSearchParams({ To: phone, Code: String(code) });
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${basicAuth}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: body.toString()
  });
  const data = await res.json().catch(() => ({}));
  return res.ok && data.status === 'approved';
}

// ------------------------------------------------------------------
// 3. REAL GOOGLE OAUTH 2.0 (Authorization Code Flow + Userinfo)
// ------------------------------------------------------------------
function buildGoogleAuthUrl(origin) {
  const status = getProviderStatus();
  if (!status.googleOAuth) {
    const err = new Error('Google Sign-In requires GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in environment variables.');
    err.statusCode = 503;
    throw err;
  }

  const baseUrl = (process.env.APP_URL || origin || 'http://localhost:8888').replace(/\/$/, '');
  const redirectUri = `${baseUrl}/api/auth-google-callback`;
  const state = signStateToken({ flow: 'google_oauth', baseUrl }, 600);

  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    prompt: 'select_account',
    access_type: 'online',
    state
  });

  return {
    authUrl: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
    redirectUri
  };
}

async function handleGoogleCallback(code, stateToken, origin) {
  const verifiedState = verifyStateToken(stateToken);
  if (!verifiedState || verifiedState.flow !== 'google_oauth') {
    throw new Error('Invalid or expired Google OAuth state token.');
  }

  const baseUrl = verifiedState.baseUrl || (process.env.APP_URL || origin || 'http://localhost:8888').replace(/\/$/, '');
  const redirectUri = `${baseUrl}/api/auth-google-callback`;

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code'
    }).toString()
  });

  const tokenData = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenData.access_token) {
    throw new Error(tokenData.error_description || tokenData.error || 'Failed to exchange Google authorization code.');
  }

  const profileRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { 'Authorization': `Bearer ${tokenData.access_token}` }
  });
  const profile = await profileRes.json().catch(() => ({}));
  if (!profileRes.ok || !profile.sub) {
    throw new Error('Failed to fetch verified Google profile.');
  }

  return {
    googleSub: profile.sub,
    email: profile.email ? String(profile.email).toLowerCase() : null,
    emailVerified: Boolean(profile.email_verified),
    fullName: profile.name || profile.given_name || 'Google User',
    avatarUrl: profile.picture || null,
    baseUrl
  };
}

module.exports = {
  getProviderStatus,
  sendRealEmail,
  sendRealSmsOtp,
  verifyRealTwilioOtp,
  buildGoogleAuthUrl,
  handleGoogleCallback
};
