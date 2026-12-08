// js/auth.js - PRAVAH Multi-Provider Authentication Portal
// Google OAuth, Email+Password, Email OTP & Password Reset, Mobile SMS OTP, Enterprise Admin Access

import { api } from './api.js';
import { ui } from './ui.js';

export async function mountLogin(container) {
  container.innerHTML = `
    <div style="width: 100%; max-width: 960px; background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: var(--radius-lg); box-shadow: var(--shadow-lg); overflow: hidden; display: grid; grid-template-columns: repeat(auto-fit, minmax(330px, 1fr));">

      <!-- Left Brand Architecture Panel -->
      <div style="background: var(--brand-navy); color: #FFFFFF; padding: 2.5rem 2.25rem; display: flex; flex-direction: column; justify-content: space-between;">
        <div>
          <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:2rem;">
            <img src="assets/svg/pravah-logo-dark.svg" alt="PRAVAH" style="height:36px; width:auto;">
            <a href="#/home" style="font-size:0.74rem; color:#93C5FD; font-weight:600; text-decoration:underline;">&larr; 3D World</a>
          </div>

          <div style="font-family:var(--font-mono); font-size:0.68rem; letter-spacing:0.12em; color:#93C5FD; text-transform:uppercase; margin-bottom:0.5rem;">
            PRAVAH INTELLIGENCE WORKSPACE
          </div>
          <h1 style="font-family:var(--font-editorial); font-size:2.35rem; font-weight:800; line-height:1.0; letter-spacing:-0.01em; text-transform:uppercase; color:#FFFFFF; margin-bottom:0.9rem;">
            Connecting Markets.<br>Moving the World.
          </h1>
          <p style="font-size:0.86rem; line-height:1.6; color:#CBD5E1; margin-bottom:1.75rem;">
            Access your trade, inventory, GST accounting, landed import costing, and PRAVAH AI conversational analytics backed by real server-side authorization.
          </p>
        </div>

        <!-- Live Provider Connectivity Diagnostics -->
        <div style="background:rgba(255,255,255,0.06); border:1px solid rgba(159,195,219,0.2); border-radius:var(--radius-md); padding:1rem;">
          <div style="font-family:var(--font-mono); font-size:0.68rem; letter-spacing:0.08em; color:#93C5FD; text-transform:uppercase; margin-bottom:0.6rem;">
            Authentication Provider Status
          </div>
          <div id="auth-provider-status" style="display:flex; flex-direction:column; gap:0.42rem; font-size:0.78rem; color:#E2E8F0;">
            <div>Checking configured backend providers...</div>
          </div>
        </div>
      </div>

      <!-- Right Multi-Method Sign-In / Sign-Up Panel -->
      <div style="padding: 2.25rem; display: flex; flex-direction: column; justify-content: center; background: var(--bg-surface);">
        <div style="margin-bottom: 1.15rem;">
          <h2 style="font-family:var(--font-display); font-size:1.35rem; font-weight:800; color:var(--brand-navy);">Sign In or Create Account</h2>
          <p style="font-size:0.8rem; color:var(--text-muted); margin-top:0.2rem;">Choose Google, Email, Mobile OTP, or Administrator key.</p>
        </div>

        <!-- Alert Banner -->
        <div id="auth-alert-box" style="display:none; padding:0.75rem 0.9rem; border-radius:var(--radius-sm); font-size:0.8rem; margin-bottom:1rem; line-height:1.45;"></div>

        <!-- Continue with Google -->
        <button type="button" id="btn-google-oauth" class="btn btn-secondary" style="width:100%; padding:0.62rem 1rem; margin-bottom:1rem; justify-content:center; font-weight:600;">
          <svg width="17" height="17" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"/><path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"/></svg>
          Continue with Google
        </button>

        <!-- Auth Method Tabs -->
        <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:0.35rem; background:var(--bg-app); padding:0.25rem; border-radius:var(--radius-sm); border:1px solid var(--border-subtle); margin-bottom:1.15rem;">
          <button type="button" class="btn btn-sm auth-tab-btn active" data-tab="email" style="background:var(--bg-surface); color:var(--brand-navy); box-shadow:var(--shadow-sm);">Email</button>
          <button type="button" class="btn btn-sm auth-tab-btn btn-ghost" data-tab="mobile">Mobile OTP</button>
          <button type="button" class="btn btn-sm auth-tab-btn btn-ghost" data-tab="admin">Admin Key</button>
        </div>

        <!-- TAB 1: EMAIL (Password Sign In / Register / Email OTP / Forgot Password) -->
        <div id="auth-panel-email">
          <div style="display:flex; gap:0.75rem; border-bottom:1px solid var(--border-subtle); margin-bottom:1rem; padding-bottom:0.45rem; font-size:0.78rem; font-weight:600;">
            <button type="button" class="btn-ghost btn-sm email-mode-btn active" data-mode="login" style="color:var(--accent-primary);">Sign In</button>
            <button type="button" class="btn-ghost btn-sm email-mode-btn" data-mode="register">Create Account</button>
            <button type="button" class="btn-ghost btn-sm email-mode-btn" data-mode="otp">Email OTP</button>
            <button type="button" class="btn-ghost btn-sm email-mode-btn" data-mode="forgot">Reset Password</button>
          </div>

          <!-- Email + Password Sign In -->
          <form id="form-email-login">
            <div class="form-group">
              <label class="form-label" for="el-email">Email Address</label>
              <input type="email" id="el-email" class="form-input" placeholder="name@company.com" required autocomplete="email">
            </div>
            <div class="form-group">
              <label class="form-label" for="el-password">Password</label>
              <input type="password" id="el-password" class="form-input" placeholder="Enter your password" required autocomplete="current-password">
            </div>
            <button type="submit" id="btn-el-submit" class="btn btn-primary" style="width:100%;">Sign In with Email</button>
          </form>

          <!-- Email Registration -->
          <form id="form-email-register" style="display:none;">
            <div class="form-group">
              <label class="form-label" for="er-name">Full Name *</label>
              <input type="text" id="er-name" class="form-input" placeholder="Full Name" required>
            </div>
            <div class="form-group">
              <label class="form-label" for="er-email">Work Email *</label>
              <input type="email" id="er-email" class="form-input" placeholder="name@company.com" required>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="er-company">Company</label>
                <input type="text" id="er-company" class="form-input" placeholder="Optional">
              </div>
              <div class="form-group">
                <label class="form-label" for="er-password">Password (min 8 chars) *</label>
                <input type="password" id="er-password" class="form-input" minlength="8" placeholder="Min 8 chars" required>
              </div>
            </div>
            <button type="submit" id="btn-er-submit" class="btn btn-primary" style="width:100%;">Create PRAVAH Account</button>
          </form>

          <!-- Email OTP Sign-In -->
          <form id="form-email-otp" style="display:none;">
            <div class="form-group">
              <label class="form-label" for="eo-email">Email Address</label>
              <div style="display:flex; gap:0.45rem;">
                <input type="email" id="eo-email" class="form-input" placeholder="name@company.com" required style="flex:1;">
                <button type="button" id="btn-send-email-otp" class="btn btn-secondary btn-sm">Send Code</button>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="eo-code">6-Digit Email OTP</label>
              <input type="text" id="eo-code" class="form-input" maxlength="6" placeholder="000000" style="font-family:var(--font-mono); letter-spacing:0.2em;">
            </div>
            <button type="submit" id="btn-verify-email-otp" class="btn btn-primary" style="width:100%;">Verify Email &amp; Sign In</button>
          </form>

          <!-- Forgot & Reset Password -->
          <form id="form-email-forgot" style="display:none;">
            <div class="form-group">
              <label class="form-label" for="ef-email">Account Email</label>
              <div style="display:flex; gap:0.45rem;">
                <input type="email" id="ef-email" class="form-input" placeholder="name@company.com" required style="flex:1;">
                <button type="button" id="btn-send-reset-code" class="btn btn-secondary btn-sm">Send Reset Code</button>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="ef-code">6-Digit Code</label>
                <input type="text" id="ef-code" class="form-input" maxlength="6" placeholder="000000" style="font-family:var(--font-mono);">
              </div>
              <div class="form-group">
                <label class="form-label" for="ef-new-pass">New Password (8+ chars)</label>
                <input type="password" id="ef-new-pass" class="form-input" minlength="8" placeholder="New password">
              </div>
            </div>
            <button type="submit" id="btn-reset-password" class="btn btn-primary" style="width:100%;">Reset Password</button>
          </form>
        </div>

        <!-- TAB 2: MOBILE SMS OTP -->
        <div id="auth-panel-mobile" style="display:none;">
          <form id="form-mobile-otp">
            <div class="form-group">
              <label class="form-label">Mobile Number (Real SMS OTP)</label>
              <div style="display:flex; gap:0.45rem;">
                <select id="mo-country" class="form-select" style="width:112px;">
                  <option value="+91" selected>IN +91</option>
                  <option value="+1">US +1</option>
                  <option value="+44">UK +44</option>
                  <option value="+971">AE +971</option>
                  <option value="+65">SG +65</option>
                  <option value="+61">AU +61</option>
                  <option value="+49">DE +49</option>
                  <option value="+81">JP +81</option>
                </select>
                <input type="tel" id="mo-number" class="form-input" placeholder="9820112345" required style="flex:1;">
              </div>
            </div>

            <div style="display:flex; gap:0.5rem; align-items:center; margin-bottom:1rem;">
              <button type="button" id="btn-send-sms-otp" class="btn btn-secondary btn-sm">Send SMS OTP</button>
              <span id="sms-cooldown-hint" style="font-size:0.74rem; color:var(--text-muted);">Valid for 10 min &bull; Rate-limited</span>
            </div>

            <div class="form-group">
              <label class="form-label" for="mo-code">Enter 6-Digit SMS Code</label>
              <input type="text" id="mo-code" class="form-input" maxlength="6" placeholder="000000" style="font-family:var(--font-mono); letter-spacing:0.2em;">
            </div>

            <button type="submit" id="btn-verify-sms-otp" class="btn btn-primary" style="width:100%;">Verify SMS OTP &amp; Continue</button>
          </form>
        </div>

        <!-- TAB 3: ENTERPRISE ADMIN PASSWORD -->
        <div id="auth-panel-admin" style="display:none;">
          <form id="login-form">
            <div class="form-group">
              <label class="form-label" for="login-password">System Administrator Key</label>
              <div style="position: relative;">
                <input type="password" id="login-password" class="form-input" placeholder="Enter system administrator key" required autocomplete="current-password" style="padding-right: 2.75rem;">
                <button type="button" id="btn-toggle-password" style="position: absolute; right: 0.65rem; top: 50%; transform: translateY(-50%); background: none; border: none; cursor: pointer; color: var(--text-muted); padding: 4px;" aria-label="Toggle password visibility">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                </button>
              </div>
            </div>

            <div style="background: var(--bg-app); border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); padding: 0.6rem 0.85rem; margin-bottom: 1rem; display: flex; align-items: center; justify-content: space-between; font-size: 0.76rem; color: var(--text-secondary);">
              <span>Default Demo Key:</span>
              <code style="font-family: var(--font-mono); font-weight: 600; color: var(--brand-navy);">Admin@BI2026</code>
            </div>

            <button type="submit" id="btn-login-submit" class="btn btn-primary" style="width: 100%;">
              Sign In as Administrator
            </button>
          </form>
        </div>
      </div>
    </div>
  `;

  const alertBox = container.querySelector('#auth-alert-box');
  function showAlert(msg, type = 'error') {
    alertBox.style.display = 'block';
    if (type === 'success') {
      alertBox.style.background = 'var(--status-success-bg)';
      alertBox.style.color = 'var(--status-success-text)';
      alertBox.style.border = '1px solid rgba(4, 120, 87, 0.25)';
    } else if (type === 'info') {
      alertBox.style.background = 'var(--status-info-bg)';
      alertBox.style.color = 'var(--status-info-text)';
      alertBox.style.border = '1px solid var(--accent-border)';
    } else {
      alertBox.style.background = 'var(--status-danger-bg)';
      alertBox.style.color = 'var(--status-danger-text)';
      alertBox.style.border = '1px solid rgba(185, 28, 28, 0.25)';
    }
    alertBox.textContent = msg;
  }

  // Handle Google OAuth Callback Query Params if returning from Google
  const hashQuery = window.location.hash.split('?')[1] || '';
  const urlParams = new URLSearchParams(hashQuery);
  if (urlParams.get('google_error')) {
    showAlert(`Google Sign-In Error: ${urlParams.get('google_error')}`);
  } else if (urlParams.get('google_code')) {
    showAlert('Completing Google Sign-In...', 'info');
    try {
      await api.authAction('exchange_google_code', { code: urlParams.get('google_code') });
      ui.toast('Signed in with Google.', 'success');
      window.location.hash = '#/dashboard';
      return;
    } catch (err) {
      showAlert(err.message);
    }
  }

  // Fetch Live Backend Provider Connectivity
  try {
    const statusRes = await api.get('/api/auth', { providers: '1' });
    const p = statusRes.providers || {};
    const statusBox = container.querySelector('#auth-provider-status');
    if (statusBox) {
      const row = (label, active, hint) => `
        <div style="display:flex; align-items:center; justify-content:space-between; gap:0.5rem;">
          <span>${ui.escapeHtml(label)}</span>
          <span class="chip ${active ? 'chip-success' : 'chip-warning'}" style="font-size:0.65rem;">
            ${active ? 'Connected' : ui.escapeHtml(hint)}
          </span>
        </div>
      `;
      statusBox.innerHTML =
        row('Email & Password DB', true, 'Ready') +
        row('Google OAuth 2.0', p.googleOAuth, 'Needs GOOGLE_CLIENT_ID') +
        row('Email OTP / Reset', p.emailDelivery, 'Needs RESEND/BREVO KEY') +
        row('SMS Mobile OTP', p.smsDelivery, 'Needs TWILIO/MSG91 KEY');
    }
  } catch {}

  // Top Auth Tab Switching
  const panels = {
    email: container.querySelector('#auth-panel-email'),
    mobile: container.querySelector('#auth-panel-mobile'),
    admin: container.querySelector('#auth-panel-admin')
  };
  container.querySelectorAll('.auth-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      alertBox.style.display = 'none';
      container.querySelectorAll('.auth-tab-btn').forEach(b => {
        b.style.background = 'transparent';
        b.style.color = 'var(--text-secondary)';
        b.style.boxShadow = 'none';
      });
      btn.style.background = 'var(--bg-surface)';
      btn.style.color = 'var(--brand-navy)';
      btn.style.boxShadow = 'var(--shadow-sm)';
      Object.entries(panels).forEach(([k, el]) => {
        if (el) el.style.display = k === btn.dataset.tab ? 'block' : 'none';
      });
    });
  });

  // Email Sub-Mode Switching
  const emailForms = {
    login: container.querySelector('#form-email-login'),
    register: container.querySelector('#form-email-register'),
    otp: container.querySelector('#form-email-otp'),
    forgot: container.querySelector('#form-email-forgot')
  };
  container.querySelectorAll('.email-mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      alertBox.style.display = 'none';
      container.querySelectorAll('.email-mode-btn').forEach(b => { b.style.color = 'var(--text-secondary)'; });
      btn.style.color = 'var(--accent-primary)';
      Object.entries(emailForms).forEach(([k, el]) => {
        if (el) el.style.display = k === btn.dataset.mode ? 'block' : 'none';
      });
    });
  });

  // 1. Google OAuth Button
  container.querySelector('#btn-google-oauth').addEventListener('click', async () => {
    const btn = container.querySelector('#btn-google-oauth');
    ui.setButtonLoading(btn, true, 'Connecting to Google...');
    try {
      const res = await api.post('/api/auth', { action: 'google_init' });
      if (res.authUrl) {
        window.location.href = res.authUrl;
      }
    } catch (err) {
      ui.setButtonLoading(btn, false);
      showAlert(err.message);
    }
  });

  // 2. Email + Password Login
  emailForms.login.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = container.querySelector('#btn-el-submit');
    ui.setButtonLoading(btn, true, 'Signing in...');
    try {
      await api.authAction('login_email', {
        email: container.querySelector('#el-email').value.trim(),
        password: container.querySelector('#el-password').value
      });
      ui.toast('Signed in successfully.', 'success');
      window.location.hash = '#/dashboard';
    } catch (err) {
      ui.setButtonLoading(btn, false);
      showAlert(err.message);
    }
  });

  // 3. Email Registration
  emailForms.register.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = container.querySelector('#btn-er-submit');
    ui.setButtonLoading(btn, true, 'Creating account...');
    try {
      const res = await api.authAction('register_email', {
        fullName: container.querySelector('#er-name').value.trim(),
        email: container.querySelector('#er-email').value.trim(),
        company: container.querySelector('#er-company').value.trim(),
        password: container.querySelector('#er-password').value
      });
      ui.toast(res.verificationEmailSent ? 'Account created! Verification code emailed.' : 'Account created successfully.', 'success');
      window.location.hash = '#/dashboard';
    } catch (err) {
      ui.setButtonLoading(btn, false);
      showAlert(err.message);
    }
  });

  // 4. Email OTP Send & Verify
  container.querySelector('#btn-send-email-otp').addEventListener('click', async () => {
    const email = container.querySelector('#eo-email').value.trim();
    if (!email) return showAlert('Enter an email address first.');
    const btn = container.querySelector('#btn-send-email-otp');
    ui.setButtonLoading(btn, true, 'Sending...');
    try {
      await api.post('/api/auth', { action: 'send_email_otp', email });
      showAlert(`Verification code sent to ${email}.`, 'success');
    } catch (err) {
      showAlert(err.message);
    } finally {
      ui.setButtonLoading(btn, false);
    }
  });

  emailForms.otp.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = container.querySelector('#btn-verify-email-otp');
    ui.setButtonLoading(btn, true, 'Verifying...');
    try {
      await api.authAction('verify_email_otp', {
        email: container.querySelector('#eo-email').value.trim(),
        code: container.querySelector('#eo-code').value.trim()
      });
      ui.toast('Email verified & signed in.', 'success');
      window.location.hash = '#/dashboard';
    } catch (err) {
      ui.setButtonLoading(btn, false);
      showAlert(err.message);
    }
  });

  // 5. Forgot & Reset Password
  container.querySelector('#btn-send-reset-code').addEventListener('click', async () => {
    const email = container.querySelector('#ef-email').value.trim();
    if (!email) return showAlert('Enter your account email first.');
    const btn = container.querySelector('#btn-send-reset-code');
    ui.setButtonLoading(btn, true, 'Sending...');
    try {
      const res = await api.post('/api/auth', { action: 'forgot_password', email });
      showAlert(res.message || 'Reset code sent.', 'success');
    } catch (err) {
      showAlert(err.message);
    } finally {
      ui.setButtonLoading(btn, false);
    }
  });

  emailForms.forgot.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = container.querySelector('#btn-reset-password');
    ui.setButtonLoading(btn, true, 'Updating...');
    try {
      const res = await api.post('/api/auth', {
        action: 'reset_password',
        email: container.querySelector('#ef-email').value.trim(),
        code: container.querySelector('#ef-code').value.trim(),
        newPassword: container.querySelector('#ef-new-pass').value
      });
      showAlert(res.message || 'Password updated! You can now sign in.', 'success');
    } catch (err) {
      showAlert(err.message);
    } finally {
      ui.setButtonLoading(btn, false);
    }
  });

  // 6. Mobile SMS OTP Send & Verify
  let smsCooldown = 0;
  let smsTimer = null;
  const sendSmsBtn = container.querySelector('#btn-send-sms-otp');
  const smsHint = container.querySelector('#sms-cooldown-hint');

  sendSmsBtn.addEventListener('click', async () => {
    const countryCode = container.querySelector('#mo-country').value;
    const mobileNumber = container.querySelector('#mo-number').value.trim();
    if (!mobileNumber) return showAlert('Enter your mobile number first.');
    ui.setButtonLoading(sendSmsBtn, true, 'Sending SMS...');
    try {
      const res = await api.post('/api/auth', { action: 'send_sms_otp', countryCode, mobileNumber });
      showAlert(`SMS OTP sent to ${res.mobileNumber}.`, 'success');
      smsCooldown = 45;
      if (smsTimer) clearInterval(smsTimer);
      smsTimer = setInterval(() => {
        smsCooldown--;
        if (smsCooldown <= 0) {
          clearInterval(smsTimer);
          sendSmsBtn.disabled = false;
          smsHint.textContent = 'Ready to resend if needed';
        } else {
          sendSmsBtn.disabled = true;
          smsHint.textContent = `Resend available in ${smsCooldown}s`;
        }
      }, 1000);
    } catch (err) {
      ui.setButtonLoading(sendSmsBtn, false);
      showAlert(err.message);
    }
  });

  container.querySelector('#form-mobile-otp').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = container.querySelector('#btn-verify-sms-otp');
    ui.setButtonLoading(btn, true, 'Verifying OTP...');
    try {
      await api.authAction('verify_sms_otp', {
        countryCode: container.querySelector('#mo-country').value,
        mobileNumber: container.querySelector('#mo-number').value.trim(),
        code: container.querySelector('#mo-code').value.trim()
      });
      ui.toast('Mobile verified & signed in.', 'success');
      window.location.hash = '#/dashboard';
    } catch (err) {
      ui.setButtonLoading(btn, false);
      showAlert(err.message);
    }
  });

  // 7. Enterprise Admin Password Login
  const adminForm = container.querySelector('#login-form');
  const passwordInput = container.querySelector('#login-password');
  const toggleBtn = container.querySelector('#btn-toggle-password');
  const submitBtn = container.querySelector('#btn-login-submit');

  toggleBtn.addEventListener('click', () => {
    passwordInput.type = passwordInput.type === 'password' ? 'text' : 'password';
  });

  adminForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const pwd = passwordInput.value.trim();
    if (!pwd) return;
    ui.setButtonLoading(submitBtn, true, 'Authenticating...');
    try {
      await api.login(pwd);
      ui.toast('Signed in as Administrator.', 'success');
      window.location.hash = '#/dashboard';
    } catch (err) {
      showAlert(err.message || 'Incorrect administrator key.');
      ui.setButtonLoading(submitBtn, false);
      passwordInput.focus();
    }
  });
}
