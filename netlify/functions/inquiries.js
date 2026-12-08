// netlify/functions/inquiries.js
// Real Contact & Quote Enquiry Endpoint (Honeypot + Server Validation + DB Storage)

const { handleOptions, success, error, parseJsonBody } = require('./_lib/respond');
const { requireAuth } = require('./_lib/auth');
const { validateRequired, validateString, sanitizeText } = require('./_lib/validate');
const db = require('./_lib/db');

const inquiryRateMap = new Map();

function checkInquiryRate(ip) {
  const now = Date.now();
  const win = 10 * 60 * 1000;
  const rec = inquiryRateMap.get(ip) || { count: 0, reset: now + win };
  if (now > rec.reset) {
    rec.count = 1;
    rec.reset = now + win;
  } else {
    rec.count++;
  }
  inquiryRateMap.set(ip, rec);
  return rec.count <= 8;
}

exports.handler = async function (event, context) {
  if (event.httpMethod === 'OPTIONS') {
    return handleOptions();
  }

  if (event.httpMethod === 'POST') {
    try {
      const ip = String(event.headers?.['x-nf-client-connection-ip'] || event.headers?.['x-forwarded-for'] || 'local').split(',')[0].trim();
      if (!checkInquiryRate(ip)) {
        return error('Too many inquiries submitted recently. Please try again shortly.', 429);
      }

      const body = parseJsonBody(event);
      if (body.website_hp && String(body.website_hp).trim() !== '') {
        return error('Spam submission rejected.', 400);
      }

      validateRequired(body, ['name', 'email', 'message']);
      const name = sanitizeText(validateString(body.name, 'name', { minLength: 2, maxLength: 150 }));
      const email = String(body.email || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        return error('Please enter a valid email address.', 400);
      }
      const company = sanitizeText(body.company || '');
      const scope = sanitizeText(body.scope || 'General Inquiry');
      const message = sanitizeText(validateString(body.message, 'message', { minLength: 5, maxLength: 2000 }));

      const saved = await db.insert('inquiries', {
        name,
        company,
        email,
        scope,
        message,
        status: 'new'
      });

      return success({
        inquiryId: saved.id,
        message: 'Thank you. Your inquiry has been recorded in our system.'
      }, 201);
    } catch (err) {
      return error(err.message || 'Failed to submit inquiry.', 400);
    }
  }

  if (event.httpMethod === 'GET') {
    return requireAuth(async () => {
      const inquiries = await db.getAll('inquiries', { orderBy: { column: 'created_at', ascending: false } });
      return success({ inquiries });
    }, { roles: ['business_owner', 'admin'] })(event, context);
  }

  return error(`Method ${event.httpMethod} not allowed`, 405);
};
