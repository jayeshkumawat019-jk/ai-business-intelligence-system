// js/auth.js - Enterprise Login Portal & Authentication Flow

import { api } from './api.js';
import { ui } from './ui.js';

export function mountLogin(container) {
  container.innerHTML = `
    <div style="width: 100%; max-width: 880px; background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: var(--radius-lg); box-shadow: var(--shadow-lg); overflow: hidden; display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));">
      
      <!-- Left Corporate Architecture Panel -->
      <div style="background: var(--brand-navy); color: #FFFFFF; padding: 2.75rem 2.25rem; display: flex; flex-direction: column; justify-content: space-between; position: relative; overflow: hidden;">
        <div style="position: relative; z-index: 2;">
          <div style="display: inline-flex; align-items: center; gap: 0.65rem; margin-bottom: 2rem;">
            <div style="width: 40px; height: 40px; background: #0044CC; border-radius: var(--radius-sm); display: flex; align-items: center; justify-content: center; border: 1px solid rgba(255,255,255,0.2);">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3 3v18h18"/>
                <path d="M7 15l4-4 4 3 5-6"/>
              </svg>
            </div>
            <div>
              <div style="font-family: var(--font-display); font-weight: 800; font-size: 1.05rem; letter-spacing: -0.02em;">AI BizIntelligence</div>
              <div style="font-size: 0.68rem; text-transform: uppercase; letter-spacing: 0.1em; color: #93C5FD;">Enterprise Platform</div>
            </div>
          </div>

          <h1 style="font-family: var(--font-display); font-size: 1.75rem; font-weight: 800; line-height: 1.18; letter-spacing: -0.03em; margin-bottom: 0.85rem; color: #FFFFFF;">
            Unified Operations, Finance &amp; Maritime Intelligence
          </h1>
          <p style="font-size: 0.86rem; line-height: 1.6; color: #CBD5E1; margin-bottom: 2rem;">
            Manage commercial sales, inventory thresholds, GST invoicing, cash flow, and Gemini-powered financial analytics from one accountable corporate workspace.
          </p>
        </div>

        <div style="position: relative; z-index: 2; border-top: 1px solid rgba(255,255,255,0.14); padding-top: 1.25rem; display: flex; flex-direction: column; gap: 0.65rem; font-size: 0.78rem; color: #E2E8F0;">
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <span style="width: 6px; height: 6px; border-radius: 1px; background: #38BDF8;"></span>
            <span>25 Live Business Intelligence &amp; Accounting Modules</span>
          </div>
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <span style="width: 6px; height: 6px; border-radius: 1px; background: #38BDF8;"></span>
            <span>Google Gemini AI Assistant with Real Database Tooling</span>
          </div>
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <span style="width: 6px; height: 6px; border-radius: 1px; background: #38BDF8;"></span>
            <span>Interactive 3D Global Trade Port Digital Twin</span>
          </div>
        </div>
      </div>

      <!-- Right Authentication Form Panel -->
      <div style="padding: 2.75rem 2.25rem; display: flex; flex-direction: column; justify-content: center; background: var(--bg-surface);">
        <div style="margin-bottom: 1.75rem;">
          <div style="font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--accent-primary); margin-bottom: 0.35rem;">Authorized Access</div>
          <h2 style="font-family: var(--font-display); font-size: 1.35rem; font-weight: 800; color: var(--brand-navy); letter-spacing: -0.02em;">Sign in to Workspace</h2>
          <p style="font-size: 0.82rem; color: var(--text-muted); margin-top: 0.25rem;">Enter your system administrator password to access live company ledgers.</p>
        </div>

        <div id="login-error-alert" style="display: none; padding: 0.75rem 1rem; border-radius: var(--radius-sm); background-color: var(--status-danger-bg); color: var(--status-danger-text); font-size: 0.82rem; margin-bottom: 1.25rem; border: 1px solid rgba(185, 28, 28, 0.25);">
        </div>

        <form id="login-form">
          <div class="form-group">
            <label class="form-label" for="login-password">Administrator Password <span class="required-star">*</span></label>
            <div style="position: relative;">
              <input type="password" id="login-password" class="form-input" placeholder="Enter system password" required autocomplete="current-password" style="padding-right: 2.75rem; padding-top: 0.62rem; padding-bottom: 0.62rem;">
              <button type="button" id="btn-toggle-password" style="position: absolute; right: 0.65rem; top: 50%; transform: translateY(-50%); background: none; border: none; cursor: pointer; color: var(--text-muted); padding: 4px;" aria-label="Toggle password visibility">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
            </div>
          </div>

          <div style="background: var(--bg-app); border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); padding: 0.65rem 0.85rem; margin-bottom: 1.25rem; display: flex; align-items: center; justify-content: space-between; font-size: 0.76rem; color: var(--text-secondary);">
            <span>Default Demo Access:</span>
            <code style="font-family: var(--font-mono); font-weight: 600; color: var(--brand-navy);">Admin@BI2026</code>
          </div>

          <button type="submit" id="btn-login-submit" class="btn btn-primary" style="width: 100%; padding: 0.72rem 1rem; font-size: 0.88rem;">
            Sign In to Executive Dashboard
          </button>
        </form>

        <div style="margin-top: 1.75rem; padding-top: 1rem; border-top: 1px solid var(--border-subtle); font-size: 0.74rem; color: var(--text-muted); display: flex; justify-content: space-between;">
          <span>JWT Session Protected</span>
          <span>B.Tech Digital Literacy ERP</span>
        </div>
      </div>

    </div>
  `;

  const form = container.querySelector('#login-form');
  const passwordInput = container.querySelector('#login-password');
  const toggleBtn = container.querySelector('#btn-toggle-password');
  const submitBtn = container.querySelector('#btn-login-submit');
  const errorAlert = container.querySelector('#login-error-alert');

  toggleBtn.addEventListener('click', () => {
    const isPassword = passwordInput.type === 'password';
    passwordInput.type = isPassword ? 'text' : 'password';
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorAlert.style.display = 'none';
    const pwd = passwordInput.value.trim();
    if (!pwd) return;

    ui.setButtonLoading(submitBtn, true, 'Authenticating...');

    try {
      await api.login(pwd);
      ui.toast('Signed in successfully.', 'success');
      window.location.hash = '#/dashboard';
    } catch (err) {
      errorAlert.textContent = err.message || 'Incorrect password. Please verify and try again.';
      errorAlert.style.display = 'block';
      ui.setButtonLoading(submitBtn, false);
      passwordInput.focus();
    }
  });

  setTimeout(() => passwordInput.focus(), 100);
}
