// js/profile.js - User Profile, Email/Mobile Verification, Password Security & Active Session Management

import { api } from './api.js';
import { ui } from './ui.js';

export async function mountProfile(container) {
  container.innerHTML = `
    <div class="section-header-row">
      <div class="section-title-wrap">
        <h1>Account, Security &amp; Sessions</h1>
        <p>Manage your PRAVAH user profile, contact verification, password credentials, and active logins</p>
      </div>
      <div class="filter-actions-row">
        <button type="button" class="btn btn-danger btn-sm" id="btn-profile-logout">Sign Out Current Session</button>
      </div>
    </div>

    <div id="profile-root">
      ${ui.renderLoadingState('Loading profile & active sessions...')}
    </div>
  `;

  container.querySelector('#btn-profile-logout').addEventListener('click', () => api.logout());
  await loadProfile(container);
}

async function loadProfile(container) {
  const root = container.querySelector('#profile-root');
  try {
    const res = await api.get('/api/profile');
    const { profile, sessions } = res;

    // Sync local user snapshot cleanly
    api.setSession(api.getToken(), profile);

    const initials = (profile.fullName || 'U').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();

    root.innerHTML = `
      <!-- Account Identity Card -->
      <div class="corp-hero-strip" style="margin-bottom:1.5rem;">
        <div style="display:flex; align-items:center; gap:1rem;">
          <div style="width:52px; height:52px; border-radius:var(--radius-md); background:var(--brand-navy); color:#FFFFFF; display:flex; align-items:center; justify-content:center; font-weight:800; font-size:1.1rem;">
            ${ui.escapeHtml(initials)}
          </div>
          <div>
            <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
              <h2 style="font-size:1.15rem; color:var(--brand-navy);">${ui.escapeHtml(profile.fullName)}</h2>
              <span class="chip chip-info">${ui.escapeHtml(profile.role)}</span>
              <span class="chip ${profile.status === 'active' ? 'chip-success' : 'chip-danger'}">${ui.escapeHtml(profile.status)}</span>
            </div>
            <div style="font-size:0.78rem; color:var(--text-muted); margin-top:3px; font-family:var(--font-mono);">
              ID: ${ui.escapeHtml(profile.id)} &bull; Providers: ${(profile.authProviders || []).map(p => ui.escapeHtml(p)).join(', ') || 'standard'}
            </div>
            <div style="font-size:0.76rem; color:var(--text-secondary); margin-top:2px;">
              Joined: ${ui.formatDate(profile.createdAt)} &bull; Last Login: ${profile.lastLoginAt ? new Date(profile.lastLoginAt).toLocaleString('en-IN') : 'Current'}
            </div>
          </div>
        </div>
      </div>

      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(320px, 1fr)); gap:1.5rem; margin-bottom:1.5rem;">
        <!-- Edit Profile -->
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Personal &amp; Organization Profile</h3>
              <span class="card-subtitle">Saved directly to your account record</span>
            </div>
          </div>
          <div class="card-body">
            <form id="form-edit-profile">
              <div class="form-group">
                <label class="form-label">Full Name *</label>
                <input type="text" id="prof-name" class="form-input" value="${ui.escapeHtml(profile.fullName)}" required>
              </div>
              <div class="form-group">
                <label class="form-label">Job Title / Role</label>
                <input type="text" id="prof-title" class="form-input" value="${ui.escapeHtml(profile.jobTitle || '')}" placeholder="e.g. Trade Operations Lead">
              </div>
              <div class="form-group">
                <label class="form-label">Company / Organization</label>
                <input type="text" id="prof-company" class="form-input" value="${ui.escapeHtml(profile.company || '')}" placeholder="Company Name">
              </div>
              <button type="submit" id="btn-save-profile" class="btn btn-primary">Save Profile Changes</button>
            </form>
          </div>
        </div>

        <!-- Email & Mobile Contact Verification -->
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Contact &amp; Verification Channels</h3>
              <span class="card-subtitle">Unique email and mobile identifiers</span>
            </div>
          </div>
          <div class="card-body" style="display:flex; flex-direction:column; gap:1.15rem;">
            <form id="form-update-email">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.35rem;">
                <label class="form-label" style="margin:0;">Email Address</label>
                <span class="chip ${profile.emailVerified ? 'chip-success' : 'chip-warning'}">${profile.emailVerified ? 'Verified' : 'Unverified'}</span>
              </div>
              <div style="display:flex; gap:0.5rem;">
                <input type="email" id="prof-email" class="form-input" value="${ui.escapeHtml(profile.email || '')}" placeholder="name@company.com" required style="flex:1;">
                <button type="submit" class="btn btn-secondary btn-sm">Update</button>
              </div>
            </form>

            <form id="form-update-mobile">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.35rem;">
                <label class="form-label" style="margin:0;">Mobile Number</label>
                <span class="chip ${profile.mobileVerified ? 'chip-success' : 'chip-warning'}">${profile.mobileVerified ? 'SMS Verified' : 'Unverified'}</span>
              </div>
              <div style="display:flex; gap:0.5rem;">
                <input type="tel" id="prof-mobile" class="form-input" value="${ui.escapeHtml(profile.mobileNumber || '')}" placeholder="+919820112345" required style="flex:1;">
                <button type="submit" class="btn btn-secondary btn-sm">Update</button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(320px, 1fr)); gap:1.5rem;">
        <!-- Change Password -->
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Password Security</h3>
              <span class="card-subtitle">${profile.hasPassword ? 'Update your existing scrypt password' : 'Set a password to enable email/password login'}</span>
            </div>
          </div>
          <div class="card-body">
            <form id="form-change-password">
              ${profile.hasPassword ? `
                <div class="form-group">
                  <label class="form-label">Current Password *</label>
                  <input type="password" id="prof-cur-pwd" class="form-input" required>
                </div>
              ` : ''}
              <div class="form-group">
                <label class="form-label">New Password (min 8 chars) *</label>
                <input type="password" id="prof-new-pwd" class="form-input" minlength="8" required>
              </div>
              <button type="submit" id="btn-change-pwd" class="btn btn-primary">Update Password</button>
            </form>
          </div>
        </div>

        <!-- Active Sessions Table -->
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Active Authenticated Sessions</h3>
              <span class="card-subtitle">Revoke unrecognized devices immediately</span>
            </div>
          </div>
          <div class="card-body" style="padding:0;">
            <div class="table-responsive">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Method</th>
                    <th>Client / IP</th>
                    <th>Started</th>
                    <th style="text-align:right;">Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${(sessions || []).map(s => `
                    <tr>
                      <td>
                        <span class="chip chip-info">${ui.escapeHtml(s.provider)}</span>
                        ${s.isCurrent ? '<span class="chip chip-success" style="margin-left:4px;">Current</span>' : ''}
                      </td>
                      <td>
                        <div style="max-width:190px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:0.78rem;">${ui.escapeHtml(s.userAgent)}</div>
                        <div style="font-size:0.7rem; color:var(--text-muted); font-family:var(--font-mono);">${ui.escapeHtml(s.ipAddress)}</div>
                      </td>
                      <td style="font-size:0.78rem;">${ui.formatDate(s.createdAt)}</td>
                      <td style="text-align:right;">
                        <button type="button" class="btn btn-secondary btn-sm btn-revoke-sess" data-id="${ui.escapeHtml(s.id)}">
                          ${s.isCurrent ? 'Sign Out' : 'Revoke'}
                        </button>
                      </td>
                    </tr>
                  `).join('') || '<tr><td colspan="4" class="text-center text-muted p-4">No active sessions recorded.</td></tr>'}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;

    root.querySelector('#form-edit-profile').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = root.querySelector('#btn-save-profile');
      ui.setButtonLoading(btn, true, 'Saving...');
      try {
        const upd = await api.put('/api/profile', {
          action: 'update_profile',
          fullName: root.querySelector('#prof-name').value.trim(),
          jobTitle: root.querySelector('#prof-title').value.trim(),
          company: root.querySelector('#prof-company').value.trim()
        });
        api.setSession(api.getToken(), upd.profile);
        ui.toast('Profile saved.', 'success');
        loadProfile(container);
      } catch (err) {
        ui.toast(err.message, 'error');
        ui.setButtonLoading(btn, false);
      }
    });

    root.querySelector('#form-update-email').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const resUpd = await api.put('/api/profile', {
          action: 'update_email',
          email: root.querySelector('#prof-email').value.trim()
        });
        ui.toast(resUpd.message, 'success');
        loadProfile(container);
      } catch (err) {
        ui.toast(err.message, 'error');
      }
    });

    root.querySelector('#form-update-mobile').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const resUpd = await api.put('/api/profile', {
          action: 'update_mobile',
          mobileNumber: root.querySelector('#prof-mobile').value.trim()
        });
        ui.toast(resUpd.message, 'success');
        loadProfile(container);
      } catch (err) {
        ui.toast(err.message, 'error');
      }
    });

    root.querySelector('#form-change-password').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = root.querySelector('#btn-change-pwd');
      ui.setButtonLoading(btn, true, 'Updating...');
      try {
        await api.put('/api/profile', {
          action: 'change_password',
          currentPassword: root.querySelector('#prof-cur-pwd')?.value || undefined,
          newPassword: root.querySelector('#prof-new-pwd').value
        });
        ui.toast('Password updated securely.', 'success');
        loadProfile(container);
      } catch (err) {
        ui.toast(err.message, 'error');
        ui.setButtonLoading(btn, false);
      }
    });

    root.querySelectorAll('.btn-revoke-sess').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        try {
          await api.put('/api/profile', { action: 'revoke_session', sessionId: id });
          ui.toast('Session revoked.', 'info');
          const cur = sessions.find(s => s.id === id);
          if (cur?.isCurrent) api.logout();
          else loadProfile(container);
        } catch (err) {
          ui.toast(err.message, 'error');
        }
      });
    });
  } catch (err) {
    ui.renderErrorCard(root, 'Profile Unavailable', err.message, () => loadProfile(container));
  }
}
