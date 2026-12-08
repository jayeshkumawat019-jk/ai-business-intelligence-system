// test/pravah-integration-test.js
// Automated End-to-End Integration Suite for PRAVAH Auth, Sessions, Conversations, Inquiries & RBAC

require('dotenv').config();
const authFn = require('../netlify/functions/auth');
const profileFn = require('../netlify/functions/profile');
const convFn = require('../netlify/functions/conversations');
const assistantFn = require('../netlify/functions/assistant');
const inquiriesFn = require('../netlify/functions/inquiries');
const dashboardFn = require('../netlify/functions/dashboard');

let passed = 0;
let failed = 0;

function assert(cond, label) {
  if (cond) {
    console.log(`  \x1b[32m✔ PASS\x1b[0m: ${label}`);
    passed++;
  } else {
    console.error(`  \x1b[31m✖ FAIL\x1b[0m: ${label}`);
    failed++;
  }
}

async function run() {
  console.log('\n===============================================================');
  console.log(' PRAVAH End-to-End Integration Test Suite');
  console.log('===============================================================\n');

  const uniqueEmail = `test.operator.${Date.now()}@pravah.test`;

  // 1. Provider status check
  const provRes = await authFn.handler({ httpMethod: 'GET', queryStringParameters: { providers: '1' } });
  const provData = JSON.parse(provRes.body);
  assert(provRes.statusCode === 200 && provData.ok && provData.data.providers, 'GET /api/auth?providers=1 reports real provider readiness');

  // 2. Register new email account
  const regRes = await authFn.handler({
    httpMethod: 'POST',
    body: JSON.stringify({ action: 'register_email', fullName: 'Pravah Operator', email: uniqueEmail, password: 'StrongPassword#2026', company: 'Pravah Test Co' })
  });
  const regData = JSON.parse(regRes.body);
  assert(regRes.statusCode === 201 && regData.ok && regData.data.token, 'Email registration creates user & returns JWT');

  // 3. Duplicate email rejected with 409
  const dupRes = await authFn.handler({
    httpMethod: 'POST',
    body: JSON.stringify({ action: 'register_email', fullName: 'Duplicate User', email: uniqueEmail, password: 'StrongPassword#2026' })
  });
  assert(dupRes.statusCode === 409, 'Duplicate email registration prevented with HTTP 409');

  // 4. Wrong password rejected with 401
  const badLogin = await authFn.handler({
    httpMethod: 'POST',
    body: JSON.stringify({ action: 'login_email', email: uniqueEmail, password: 'WrongPassword!' })
  });
  assert(badLogin.statusCode === 401, 'Invalid email password rejected with HTTP 401');

  // 5. Real Email Login succeeds
  const loginRes = await authFn.handler({
    httpMethod: 'POST',
    body: JSON.stringify({ action: 'login_email', email: uniqueEmail, password: 'StrongPassword#2026' })
  });
  const loginData = JSON.parse(loginRes.body);
  const userToken = loginData.data?.token;
  assert(loginRes.statusCode === 200 && Boolean(userToken), 'Valid email+password login succeeds');

  const userHeaders = { authorization: `Bearer ${userToken}` };

  // 6. Newly registered user can access live Dashboard data
  const dashRes = await dashboardFn.handler({ httpMethod: 'GET', headers: userHeaders });
  const dashData = JSON.parse(dashRes.body);
  assert(dashRes.statusCode === 200 && dashData.data?.kpis?.totalSales > 0, 'Authenticated user reads real Dashboard KPIs');

  // 7. Real Profile Read & Update
  const profGet = await profileFn.handler({ httpMethod: 'GET', headers: userHeaders });
  const profGetData = JSON.parse(profGet.body);
  assert(profGet.statusCode === 200 && profGetData.data?.profile?.email === uniqueEmail && profGetData.data?.sessions?.length >= 1, 'Profile & active sessions retrieved from DB');

  const profUpd = await profileFn.handler({
    httpMethod: 'PUT',
    headers: userHeaders,
    body: JSON.stringify({ action: 'update_profile', fullName: 'Pravah Lead Operator', jobTitle: 'Logistics Lead', company: 'Pravah Trade' })
  });
  assert(profUpd.statusCode === 200 && JSON.parse(profUpd.body).data.profile.fullName === 'Pravah Lead Operator', 'Profile edits persist to DB');

  // 8. Password Change & Re-Login
  const pwdChg = await profileFn.handler({
    httpMethod: 'PUT',
    headers: userHeaders,
    body: JSON.stringify({ action: 'change_password', currentPassword: 'StrongPassword#2026', newPassword: 'UpdatedPassword#2026' })
  });
  assert(pwdChg.statusCode === 200, 'Scrypt password update succeeds');

  const reLogin = await authFn.handler({
    httpMethod: 'POST',
    body: JSON.stringify({ action: 'login_email', email: uniqueEmail, password: 'UpdatedPassword#2026' })
  });
  assert(reLogin.statusCode === 200, 'Re-login succeeds with updated password');

  // 9. Unconfigured OAuth / Email OTP / SMS OTP honestly return 503 (never simulated)
  if (!provData.data.providers.googleOAuth) {
    const gRes = await authFn.handler({ httpMethod: 'POST', body: JSON.stringify({ action: 'google_init' }) });
    assert(gRes.statusCode === 503, 'Google OAuth returns 503 when GOOGLE_CLIENT_ID is unconfigured');
  }
  if (!provData.data.providers.emailDelivery) {
    const eOtp = await authFn.handler({ httpMethod: 'POST', body: JSON.stringify({ action: 'send_email_otp', email: uniqueEmail }) });
    assert(eOtp.statusCode === 503, 'Email OTP returns 503 when RESEND/BREVO key is unconfigured (no fake OTP)');
  }
  if (!provData.data.providers.smsDelivery) {
    const sOtp = await authFn.handler({ httpMethod: 'POST', body: JSON.stringify({ action: 'send_sms_otp', countryCode: '+91', mobileNumber: '9820112345' }) });
    assert(sOtp.statusCode === 503, 'SMS OTP returns 503 when Twilio/MSG91 key is unconfigured (no fake SMS)');
  }

  // 10. AI Conversation Persistence & Attachment Analysis
  const aiRes = await assistantFn.handler({
    httpMethod: 'POST',
    headers: userHeaders,
    body: JSON.stringify({
      question: 'Summarize my attached file',
      attachments: [{ name: 'cargo.csv', mimeType: 'text/csv', extractedText: 'SKU,Qty\nIND-BRG-01,50' }],
      persist: true
    })
  });
  const aiData = JSON.parse(aiRes.body);
  const convId = aiData.data?.conversationId;
  assert(aiRes.statusCode === 200 && Boolean(convId) && aiData.data.answer.includes('cargo.csv'), 'AI Assistant persists conversation and parses attached file');

  const convList = await convFn.handler({ httpMethod: 'GET', headers: userHeaders });
  assert(convList.statusCode === 200 && JSON.parse(convList.body).data.conversations.some(c => c.id === convId), 'User retrieves saved AI conversation history');

  const convRen = await convFn.handler({ httpMethod: 'PUT', headers: userHeaders, body: JSON.stringify({ id: convId, title: 'Cargo Manifest Review' }) });
  assert(convRen.statusCode === 200 && JSON.parse(convRen.body).data.conversation.title === 'Cargo Manifest Review', 'Conversation rename succeeds');

  const convDel = await convFn.handler({ httpMethod: 'DELETE', headers: userHeaders, queryStringParameters: { id: convId } });
  assert(convDel.statusCode === 200, 'Conversation deletion succeeds');

  // 11. Public Enquiry Submission & RBAC Protection
  const inqPost = await inquiriesFn.handler({
    httpMethod: 'POST',
    body: JSON.stringify({ name: 'Arjun Mehta', company: 'NavPort Exports', email: 'arjun@navport.in', scope: 'Ocean Freight & Exim', message: 'Need container landed cost analytics for JNPT.' })
  });
  assert(inqPost.statusCode === 201 && JSON.parse(inqPost.body).ok, 'Public enquiry submission persists to DB');

  const inqAnalyst = await inquiriesFn.handler({ httpMethod: 'GET', headers: userHeaders });
  assert(inqAnalyst.statusCode === 403, 'RBAC enforces HTTP 403 for analyst role reading admin enquiries');

  // 12. Stateful Logout revokes session token
  const logoutRes = await authFn.handler({
    httpMethod: 'POST',
    headers: userHeaders,
    body: JSON.stringify({ action: 'logout' })
  });
  assert(logoutRes.statusCode === 200, 'Stateful logout succeeds');

  const afterLogoutDash = await dashboardFn.handler({ httpMethod: 'GET', headers: userHeaders });
  assert(afterLogoutDash.statusCode === 401, 'Revoked session token rejected with HTTP 401 on protected endpoint');

  console.log(`\n===============================================================`);
  console.log(` PRAVAH Integration Tests: Passed: ${passed} | Failed: ${failed}`);
  console.log(`===============================================================\n`);
  if (failed > 0) process.exit(1);
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
