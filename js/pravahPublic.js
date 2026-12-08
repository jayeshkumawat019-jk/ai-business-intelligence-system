// js/pravahPublic.js - PRAVAH Continuous Public 3D Global Trade & Intelligence Experience
// Renders the unified public story (Aviation Intro -> 9 3D Environments -> Intelligence -> FAQ -> Contact -> Footer)

import { api } from './api.js';
import { ui } from './ui.js';
import { router } from './router.js';
import { pravahWorld, ENVIRONMENTS } from './port/pravahWorld.js';

export async function mountPravahPublic(container) {
  document.body.classList.add('pravah-public-active');

  const isAuth = api.isAuthenticated();
  const introSeen = sessionStorage.getItem('pravah_intro_seen') === '1';

  container.innerHTML = `
    <div id="pravah-public-root">
      <!-- Single Persistent 3D World Canvas -->
      <div id="pravah-world-canvas"></div>
      <div class="pravah-world-vignette"></div>

      <!-- Fixed Corporate Header -->
      <header class="pravah-header" id="pravah-header">
        <a href="#/home" class="pravah-header-brand" aria-label="PRAVAH Home">
          <img src="assets/svg/pravah-logo-dark.svg" alt="PRAVAH" style="height:34px; width:auto;">
        </a>

        <nav class="pravah-header-nav" aria-label="Primary Navigation">
          <a class="pravah-nav-link" data-scroll="stage-about">About</a>
          <a class="pravah-nav-link" data-scroll="stage-services">Capabilities</a>
          <a class="pravah-nav-link" data-scroll="stage-network">Global Network</a>
          <a class="pravah-nav-link" data-scroll="stage-intelligence">PRAVAH Intelligence</a>
          <a class="pravah-nav-link" data-scroll="stage-insights">Insights &amp; FAQ</a>
          <a class="pravah-nav-link" data-scroll="stage-contact">Contact</a>
        </nav>

        <div class="pravah-header-actions">
          ${isAuth ? `
            <a href="#/dashboard" class="pravah-btn-primary">Open Intelligence Workspace &rarr;</a>
          ` : `
            <a href="#/login" class="pravah-btn-outline-light">Sign In</a>
            <a href="#/login" class="pravah-btn-primary">Access PRAVAH AI</a>
          `}
          <button type="button" class="pravah-mobile-toggle" id="pravah-mobile-btn" aria-label="Open menu">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
          </button>
        </div>
      </header>

      <!-- Mobile Drawer -->
      <div class="pravah-mobile-drawer" id="pravah-mobile-drawer">
        <a class="pravah-nav-link" data-scroll="stage-about">About PRAVAH</a>
        <a class="pravah-nav-link" data-scroll="stage-services">Services &amp; Capabilities</a>
        <a class="pravah-nav-link" data-scroll="stage-network">Global Trade Network</a>
        <a class="pravah-nav-link" data-scroll="stage-intelligence">PRAVAH Intelligence</a>
        <a class="pravah-nav-link" data-scroll="stage-insights">Insights &amp; FAQ</a>
        <a class="pravah-nav-link" data-scroll="stage-contact">Contact &amp; Enquiry</a>
      </div>

      <!-- Persistent Bottom Environment Telemetry -->
      <div class="pravah-telemetry-bar">
        <span class="pravah-env-code" id="pravah-env-code">ENV 01</span>
        <span class="pravah-env-name" id="pravah-env-name">Sky &amp; Cargo Aviation</span>
        <div class="pravah-env-progress"><div class="pravah-env-progress-fill" id="pravah-env-progress-fill"></div></div>
      </div>

      <!-- Intro & Ambient Audio Controls -->
      <div class="pravah-intro-hud">
        <button type="button" class="pravah-intro-pill" id="pravah-audio-btn" title="Toggle subtle aviation wind ambience">Audio: Off</button>
        <button type="button" class="pravah-intro-pill" id="pravah-skip-intro" style="${introSeen ? 'display:none;' : ''}">Skip Intro</button>
      </div>

      <!-- Continuous Scroll Storytelling Stream -->
      <main id="pravah-story-stream">

        <!-- STAGE 01: HERO & AVIATION INTRO -->
        <section class="pravah-stage pravah-stage-hero" id="stage-hero">
          <div class="pravah-editorial-box" style="max-width:660px;">
            <div class="pravah-kicker">PRAVAH GLOBAL &bull; INTELLIGENCE BEHIND EVERY MOVEMENT</div>
            <h1 class="pravah-display-h1">Connecting Markets.<br>Moving the World.</h1>
            <p class="pravah-lead">
              A unified trade, logistics, financial, and artificial intelligence ecosystem designed for modern importers, exporters, manufacturers, and enterprise operators.
            </p>
            <div style="display:flex; gap:0.75rem; flex-wrap:wrap;">
              <a href="${isAuth ? '#/dashboard' : '#/login'}" class="pravah-btn-primary" style="padding:0.72rem 1.35rem; font-size:0.86rem;">
                ${isAuth ? 'Enter Intelligence Dashboard' : 'Explore PRAVAH Intelligence'}
              </a>
              <button type="button" class="pravah-btn-outline-light" data-scroll="stage-services" style="padding:0.72rem 1.25rem; font-size:0.86rem;">
                View Platform Capabilities
              </button>
            </div>
            <div class="pravah-spec-grid">
              <div class="pravah-spec-item">
                <div class="pravah-spec-label">Platform Suite</div>
                <div class="pravah-spec-val">25 Connected Modules</div>
              </div>
              <div class="pravah-spec-item">
                <div class="pravah-spec-label">AI Core</div>
                <div class="pravah-spec-val">PRAVAH AI + Tool Calling</div>
              </div>
              <div class="pravah-spec-item">
                <div class="pravah-spec-label">Trade Modes</div>
                <div class="pravah-spec-val">Air &bull; Ocean &bull; Land</div>
              </div>
            </div>
          </div>
        </section>

        <!-- STAGE 02: CLOUD DESCENT & ABOUT PRAVAH -->
        <section class="pravah-stage pravah-stage-right" id="stage-about">
          <div class="pravah-editorial-box">
            <div class="pravah-kicker">01 / ABOUT PRAVAH</div>
            <h2 class="pravah-display-h2">Flow. Continuity.<br>Accountability.</h2>
            <p class="pravah-lead">
              Derived from the principle of continuous flow, <strong>PRAVAH</strong> bridges commercial trade decisions with operational reality—connecting inventory valuation, landed import costing, GST compliance, cash flow, and forecasting in one accountable system.
            </p>
            <div class="pravah-spec-grid">
              <div class="pravah-spec-item">
                <div class="pravah-spec-label">Design Principle</div>
                <div class="pravah-spec-val">Zero Fabricated Metrics</div>
              </div>
              <div class="pravah-spec-item">
                <div class="pravah-spec-label">Architecture</div>
                <div class="pravah-spec-val">Postgres + Serverless API</div>
              </div>
            </div>
          </div>
        </section>

        <!-- STAGE 03: OCEAN & MARITIME FREIGHT -->
        <section class="pravah-stage pravah-stage-left" id="stage-ocean">
          <div class="pravah-editorial-box">
            <div class="pravah-kicker">02 / PRAVAH TRADE &bull; OCEAN</div>
            <h2 class="pravah-display-h2">Maritime Commerce &amp; Landed Costing</h2>
            <p class="pravah-lead">
              Model CIF ocean valuation, foreign exchange conversions via live central-bank rates (Frankfurter API), Basic Customs Duty, Social Welfare Surcharge, IGST credits, and port weather advisories (Open-Meteo) inside PRAVAH Exim.
            </p>
            <div style="display:flex; gap:0.65rem; flex-wrap:wrap;">
              <a href="${isAuth ? '#/import-export' : '#/login'}" class="pravah-btn-primary">Open Exim Calculator</a>
            </div>
          </div>
        </section>

        <!-- STAGE 04: MEGA PORT TERMINAL & CAPABILITIES MATRIX -->
        <section class="pravah-stage pravah-stage-center" id="stage-services">
          <div class="pravah-editorial-box-light">
            <div class="pravah-kicker">03 / CAPABILITY ARCHITECTURE</div>
            <h2 class="pravah-display-h2">Software Intelligence &amp; Logistics Domains</h2>
            <p class="pravah-lead">
              PRAVAH organizes trade operations and financial analytics transparently—clearly distinguishing live software capabilities currently operational in the platform from external carrier and partner workflows.
            </p>

            <div class="pravah-services-matrix">
              <div class="pravah-service-cell">
                <span class="pravah-service-tag">Live Software &bull; PRAVAH Exim</span>
                <h3 style="font-size:1.05rem; color:#061D5E; margin-bottom:0.4rem;">Ocean &amp; Air Landed Costing</h3>
                <p style="font-size:0.84rem; color:#475569; line-height:1.55;">Live FX rate conversion, freight &amp; marine insurance allocation, customs duty slabs, IGST calculations, and maritime port weather advisories.</p>
              </div>
              <div class="pravah-service-cell">
                <span class="pravah-service-tag">Live Software &bull; Finance</span>
                <h3 style="font-size:1.05rem; color:#061D5E; margin-bottom:0.4rem;">Invoicing, GST &amp; Cash Flow</h3>
                <p style="font-size:0.84rem; color:#475569; line-height:1.55;">Automated CGST/SGST/IGST tax invoices with PDF export, payment installments, budget variance caps, P&amp;L statements, and 12-month liquidity tracking.</p>
              </div>
              <div class="pravah-service-cell">
                <span class="pravah-service-tag">Live Software &bull; Warehousing</span>
                <h3 style="font-size:1.05rem; color:#061D5E; margin-bottom:0.4rem;">Inventory &amp; 3PL Stock Control</h3>
                <p style="font-size:0.84rem; color:#475569; line-height:1.55;">SKU valuation, inbound/outbound stock movements, safety reorder threshold alerts, and 30-day velocity restock recommendations.</p>
              </div>
              <div class="pravah-service-cell">
                <span class="pravah-service-tag">Live Software &bull; PRAVAH AI</span>
                <h3 style="font-size:1.05rem; color:#061D5E; margin-bottom:0.4rem;">AI Business Assistant &amp; OLS Forecast</h3>
                <p style="font-size:0.84rem; color:#475569; line-height:1.55;">Gemini AI tool-calling over real ledgers, spreadsheet/document analysis, streaming answers, and 6-month OLS linear regression forecasts.</p>
              </div>
              <div class="pravah-service-cell">
                <span class="pravah-service-tag">Partner / Broker Integration Ready</span>
                <h3 style="font-size:1.05rem; color:#061D5E; margin-bottom:0.4rem;">Customs Brokerage &amp; Carrier Feeds</h3>
                <p style="font-size:0.84rem; color:#475569; line-height:1.55;">Built to store customs compliance documents and trade records; regulated brokerage and live carrier GPS require authorized partner credentials.</p>
              </div>
              <div class="pravah-service-cell">
                <span class="pravah-service-tag">Live Software &bull; Workforce &amp; Docs</span>
                <h3 style="font-size:1.05rem; color:#061D5E; margin-bottom:0.4rem;">Payroll, Vendors &amp; Document Vault</h3>
                <p style="font-size:0.84rem; color:#475569; line-height:1.55;">Supplier payables, customer purchase history, biometric attendance &amp; salary slip PDFs, bulk CSV/XLSX ingestion, and encrypted cloud file storage.</p>
              </div>
            </div>
          </div>
        </section>

        <!-- STAGE 05: FREIGHT & HIGHWAY NETWORK -->
        <section class="pravah-stage pravah-stage-right" id="stage-road">
          <div class="pravah-editorial-box">
            <div class="pravah-kicker">04 / DOMESTIC &amp; LINEHAUL TRANSPORT</div>
            <h2 class="pravah-display-h2">Quay-to-Warehouse Visibility</h2>
            <p class="pravah-lead">
              Coordinate supplier procurement ledgers, transport outlays, and inbound stock movements as freight moves from coastal port gates onto inland distribution corridors.
            </p>
            <p style="font-size:0.76rem; color:#93C5FD; font-family:var(--font-mono);">
              Note: 3D port vehicles represent architectural simulation; live GPS telemetry displays only when connected to an authorized carrier API.
            </p>
          </div>
        </section>

        <!-- STAGE 06: OFF-ROAD & PROJECT CARGO -->
        <section class="pravah-stage pravah-stage-left" id="stage-project">
          <div class="pravah-editorial-box">
            <div class="pravah-kicker">05 / HEAVY-HAUL &amp; PROJECT LOGISTICS</div>
            <h2 class="pravah-display-h2">Industrial Equipment &amp; Cost Control</h2>
            <p class="pravah-lead">
              Track high-value machinery procurement, break-even pricing targets, and capital expenditure budgets across manufacturing and industrial infrastructure sites.
            </p>
          </div>
        </section>

        <!-- STAGE 07: CARGO AIRPORT & AVIATION -->
        <section class="pravah-stage pravah-stage-right" id="stage-airport">
          <div class="pravah-editorial-box">
            <div class="pravah-kicker">06 / AIR FREIGHT &amp; EXPRESS CORRIDORS</div>
            <h2 class="pravah-display-h2">Time-Critical Trade &amp; Compliance</h2>
            <p class="pravah-lead">
              Keep statutory deadlines, GST filings, and public-holiday banking alerts synchronized via automated Nager.Date calendar intelligence and PRAVAH Reminders.
            </p>
          </div>
        </section>

        <!-- STAGE 08: GLOBAL TRADE NETWORK -->
        <section class="pravah-stage pravah-stage-left" id="stage-network">
          <div class="pravah-editorial-box">
            <div class="pravah-kicker">07 / INTERCONNECTED ECOSYSTEM</div>
            <h2 class="pravah-display-h2">One Platform Across Sea, Road &amp; Air</h2>
            <p class="pravah-lead">
              Unite maritime imports, inland warehousing, GST accounting, workforce payroll, and executive reporting inside one persistent relational model.
            </p>
          </div>
        </section>

        <!-- STAGE 09: PRAVAH INTELLIGENCE + INSIGHTS + FAQ + CONTACT -->
        <section class="pravah-stage pravah-stage-center" id="stage-intelligence">
          <div class="pravah-editorial-box-light">
            <div class="pravah-kicker">08 / PRAVAH INTELLIGENCE</div>
            <div style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:1rem; margin-bottom:1.5rem;">
              <div>
                <h2 class="pravah-display-h2" style="margin-bottom:0.4rem;">Verified Live System Telemetry</h2>
                <p class="pravah-lead" style="margin-bottom:0;">Real backend connection status &amp; authenticated operational figures.</p>
              </div>
              <a href="${isAuth ? '#/dashboard' : '#/login'}" class="pravah-btn-primary">${isAuth ? 'Open Full Workspace' : 'Sign In to View Your Data'}</a>
            </div>

            <div class="pravah-spec-grid" id="pravah-live-telemetry">
              <div class="pravah-spec-item">
                <div class="pravah-spec-label">Session Status</div>
                <div class="pravah-spec-val">${isAuth ? 'Authenticated Session Active' : 'Public Guest View'}</div>
              </div>
              <div class="pravah-spec-item">
                <div class="pravah-spec-label">AI Provider</div>
                <div class="pravah-spec-val" id="pub-ai-status">Checking backend...</div>
              </div>
              <div class="pravah-spec-item">
                <div class="pravah-spec-label">Database Layer</div>
                <div class="pravah-spec-val">Supabase / Local Fallback Ready</div>
              </div>
              <div class="pravah-spec-item">
                <div class="pravah-spec-label">Verified KPIs</div>
                <div class="pravah-spec-val" id="pub-kpi-summary">${isAuth ? 'Loading live figures...' : 'Sign in required for company data'}</div>
              </div>
            </div>

            <!-- INSIGHTS & FAQ -->
            <div id="stage-insights" style="margin-top:3rem; padding-top:2.25rem; border-top:1px solid #E2E8F0; display:grid; grid-template-columns:repeat(auto-fit, minmax(300px, 1fr)); gap:2.25rem;">
              <div>
                <div class="pravah-kicker">PLATFORM ARCHITECTURE NOTES</div>
                <h3 style="font-size:1.35rem; color:#061D5E; margin-bottom:1rem;">Technical Capabilities &amp; Integrity</h3>
                <div style="display:flex; flex-direction:column; gap:1rem;">
                  <div style="padding:1rem; background:#F5F7FA; border:1px solid #E2E8F0; border-radius:4px;">
                    <div style="font-family:var(--font-mono); font-size:0.68rem; color:#0038B8; font-weight:700;">DATA ACCURACY</div>
                    <strong style="color:#061D5E; display:block; margin:0.2rem 0;">Precision Rupee &amp; Tax Arithmetic</strong>
                    <p style="font-size:0.83rem; color:#475569;">All server-side financial aggregations avoid IEEE-754 rounding drift and separate CGST+SGST from IGST by customer state.</p>
                  </div>
                  <div style="padding:1rem; background:#F5F7FA; border:1px solid #E2E8F0; border-radius:4px;">
                    <div style="font-family:var(--font-mono); font-size:0.68rem; color:#0038B8; font-weight:700;">ARTIFICIAL INTELLIGENCE</div>
                    <strong style="color:#061D5E; display:block; margin:0.2rem 0;">Tool-Grounded Conversational Analysis</strong>
                    <p style="font-size:0.83rem; color:#475569;">PRAVAH AI queries controlled database tools and asks explicit user approval before modifying expenses or reminders.</p>
                  </div>
                </div>
              </div>

              <div>
                <div class="pravah-kicker">FREQUENTLY ASKED QUESTIONS</div>
                <h3 style="font-size:1.35rem; color:#061D5E; margin-bottom:0.5rem;">Platform FAQ</h3>
                <div id="pravah-faq-list">
                  <div class="pravah-faq-item open">
                    <button type="button" class="pravah-faq-trigger">What does PRAVAH unify? <span>+</span></button>
                    <div class="pravah-faq-body">PRAVAH integrates commercial invoicing, GST tax calculations, inventory management, import landed costing, forecasting, document storage, and Gemini AI analysis in one application.</div>
                  </div>
                  <div class="pravah-faq-item">
                    <button type="button" class="pravah-faq-trigger">How does authentication work? <span>+</span></button>
                    <div class="pravah-faq-body">PRAVAH supports Email &amp; Password accounts (scrypt-hashed), Google OAuth 2.0, Email OTP / Password Reset, Mobile SMS OTP, and Enterprise Admin access, backed by JWT + stateful session revocation.</div>
                  </div>
                  <div class="pravah-faq-item">
                    <button type="button" class="pravah-faq-trigger">Does PRAVAH fabricate business metrics? <span>+</span></button>
                    <div class="pravah-faq-body">No. Every chart, P&amp;L table, forecast, and AI response reads exclusively from your connected Postgres/local ledger or external public APIs (Frankfurter, Open-Meteo, Nager.Date).</div>
                  </div>
                  <div class="pravah-faq-item">
                    <button type="button" class="pravah-faq-trigger">Can I upload spreadsheets &amp; export official PDFs? <span>+</span></button>
                    <div class="pravah-faq-body">Yes. Bulk Data Hub imports CSV/XLSX files with column validation, and Reports/Invoices/Payroll generate downloadable PDF, Excel, and CSV documents.</div>
                  </div>
                </div>
              </div>
            </div>

            <!-- CONTACT & ENQUIRY FORM (Backed by real /api/inquiries endpoint) -->
            <div id="stage-contact" style="margin-top:3rem; padding-top:2.25rem; border-top:1px solid #E2E8F0;">
              <div class="pravah-kicker">BUSINESS &amp; QUOTE ENQUIRY</div>
              <h3 style="font-size:1.45rem; color:#061D5E; margin-bottom:0.4rem;">Connect With PRAVAH</h3>
              <p style="font-size:0.86rem; color:#475569; margin-bottom:1.25rem;">Submit a business inquiry or freight/trade requirement directly to our database.</p>

              <form id="pravah-inquiry-form" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:1rem;">
                <input type="text" name="website_hp" style="display:none;" tabindex="-1" autocomplete="off">
                <div>
                  <label class="form-label">Full Name *</label>
                  <input type="text" class="form-input" id="inq-name" required placeholder="Your name">
                </div>
                <div>
                  <label class="form-label">Company</label>
                  <input type="text" class="form-input" id="inq-company" placeholder="Company or organization">
                </div>
                <div>
                  <label class="form-label">Email Address *</label>
                  <input type="email" class="form-input" id="inq-email" required placeholder="name@company.com">
                </div>
                <div>
                  <label class="form-label">Transport / Enquiry Scope</label>
                  <select class="form-select" id="inq-scope">
                    <option value="PRAVAH Intelligence Platform">PRAVAH Intelligence Platform</option>
                    <option value="Ocean Freight & Exim">Ocean Freight &amp; Exim</option>
                    <option value="Air Freight">Air Freight</option>
                    <option value="Warehousing & Inventory">Warehousing &amp; Inventory</option>
                    <option value="General Inquiry">General Inquiry</option>
                  </select>
                </div>
                <div style="grid-column:1 / -1;">
                  <label class="form-label">Message / Origin-Destination Details *</label>
                  <textarea class="form-textarea" id="inq-message" rows="3" required placeholder="Describe your cargo corridor, data integration, or platform question..."></textarea>
                </div>
                <div style="grid-column:1 / -1; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:1rem;">
                  <span style="font-size:0.75rem; color:#64748B;">Stored securely via serverless validation (<code>/api/inquiries</code>).</span>
                  <button type="submit" class="pravah-btn-primary" id="btn-submit-inquiry" style="padding:0.7rem 1.5rem;">Submit Enquiry</button>
                </div>
              </form>
              <div id="pravah-inquiry-feedback" style="margin-top:0.85rem; font-size:0.84rem; display:none;"></div>
            </div>
          </div>
        </section>

      </main>

      <!-- CORPORATE FOOTER -->
      <footer class="pravah-footer">
        <div class="pravah-footer-grid">
          <div>
            <img src="assets/svg/pravah-logo-dark.svg" alt="PRAVAH" style="height:34px; margin-bottom:0.85rem;">
            <p style="font-size:0.83rem; line-height:1.6; color:#94A3B8; max-width:300px;">
              Connecting Markets. Moving the World. Intelligence Behind Every Movement.
            </p>
          </div>
          <div>
            <div style="font-family:var(--font-mono); font-size:0.7rem; letter-spacing:0.1em; color:#93C5FD; margin-bottom:0.75rem;">ECOSYSTEM</div>
            <ul style="display:flex; flex-direction:column; gap:0.45rem; font-size:0.82rem;">
              <li><a href="#/home" data-scroll="stage-hero">PRAVAH Global</a></li>
              <li><a href="#/dashboard">PRAVAH Intelligence</a></li>
              <li><a href="#/import-export">PRAVAH Exim</a></li>
              <li><a href="#/port">3D Trade Port Twin</a></li>
              <li><a href="#/assistant">PRAVAH AI Assistant</a></li>
            </ul>
          </div>
          <div>
            <div style="font-family:var(--font-mono); font-size:0.7rem; letter-spacing:0.1em; color:#93C5FD; margin-bottom:0.75rem;">CAPABILITIES</div>
            <ul style="display:flex; flex-direction:column; gap:0.45rem; font-size:0.82rem;">
              <li><a href="#/sales">Commercial Sales</a></li>
              <li><a href="#/inventory">Inventory &amp; 3PL</a></li>
              <li><a href="#/invoices">GST Tax Invoicing</a></li>
              <li><a href="#/prediction">OLS Forecasting</a></li>
              <li><a href="#/reports">Executive Reports</a></li>
            </ul>
          </div>
          <div>
            <div style="font-family:var(--font-mono); font-size:0.7rem; letter-spacing:0.1em; color:#93C5FD; margin-bottom:0.75rem;">GOVERNANCE</div>
            <ul style="display:flex; flex-direction:column; gap:0.45rem; font-size:0.82rem;">
              <li><a href="#/login">Account Sign In</a></li>
              <li><a href="#/profile">Profile &amp; Sessions</a></li>
              <li><a href="#/home" data-scroll="stage-contact">Business Enquiry</a></li>
            </ul>
          </div>
        </div>
        <div style="max-width:1240px; margin:2.5rem auto 0; padding-top:1.25rem; border-top:1px solid rgba(159,195,219,0.14); display:flex; justify-content:space-between; flex-wrap:wrap; gap:1rem; font-size:0.76rem; color:#64748B;">
          <span>&copy; 2026 PRAVAH Intelligence Platform. Built on verified project architecture.</span>
          <span>Zero fabricated metrics &bull; Server-validated security</span>
        </div>
      </footer>
    </div>
  `;

  // Smooth scrolling navigation
  container.querySelectorAll('[data-scroll]').forEach(el => {
    el.addEventListener('click', (e) => {
      const targetId = el.dataset.scroll;
      const target = document.getElementById(targetId);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        container.querySelector('#pravah-mobile-drawer')?.classList.remove('open');
      }
    });
  });

  // Mobile menu toggle
  container.querySelector('#pravah-mobile-btn')?.addEventListener('click', () => {
    container.querySelector('#pravah-mobile-drawer')?.classList.toggle('open');
  });

  // FAQ Accordions
  container.querySelectorAll('.pravah-faq-trigger').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.pravah-faq-item');
      if (item) item.classList.toggle('open');
    });
  });

  // Load real backend status & authenticated KPI summary (if logged in)
  loadPublicTelemetry(container, isAuth);

  // Wire Contact/Enquiry Form to real backend /api/inquiries
  const inqForm = container.querySelector('#pravah-inquiry-form');
  const inqFeedback = container.querySelector('#pravah-inquiry-feedback');
  if (inqForm) {
    inqForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = container.querySelector('#btn-submit-inquiry');
      ui.setButtonLoading(btn, true, 'Submitting...');
      inqFeedback.style.display = 'none';
      try {
        const res = await api.post('/api/inquiries', {
          name: container.querySelector('#inq-name').value.trim(),
          company: container.querySelector('#inq-company').value.trim(),
          email: container.querySelector('#inq-email').value.trim(),
          scope: container.querySelector('#inq-scope').value,
          message: container.querySelector('#inq-message').value.trim(),
          website_hp: inqForm.querySelector('[name="website_hp"]').value
        });
        inqFeedback.style.display = 'block';
        inqFeedback.innerHTML = `<span class="chip chip-success">Recorded</span> ${ui.escapeHtml(res.message || 'Enquiry saved.')}`;
        inqForm.reset();
        ui.toast('Enquiry submitted and stored.', 'success');
      } catch (err) {
        inqFeedback.style.display = 'block';
        inqFeedback.innerHTML = `<span class="chip chip-danger">Error</span> ${ui.escapeHtml(err.message)}`;
      } finally {
        ui.setButtonLoading(btn, false);
      }
    });
  }

  // Optional Subtle Wind/Aviation Web Audio Ambience (Muted by default)
  let audioCtx = null;
  let audioGain = null;
  let audioOn = false;
  const audioBtn = container.querySelector('#pravah-audio-btn');
  audioBtn?.addEventListener('click', () => {
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
        const bufferSize = audioCtx.sampleRate * 2;
        const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) output[i] = Math.random() * 2 - 1;
        const whiteNoise = audioCtx.createBufferSource();
        whiteNoise.buffer = noiseBuffer;
        whiteNoise.loop = true;
        const filter = audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 320;
        audioGain = audioCtx.createGain();
        audioGain.gain.value = 0;
        whiteNoise.connect(filter);
        filter.connect(audioGain);
        audioGain.connect(audioCtx.destination);
        whiteNoise.start();
      }
      audioOn = !audioOn;
      if (audioCtx.state === 'suspended') audioCtx.resume();
      audioGain.gain.setTargetAtTime(audioOn ? 0.035 : 0, audioCtx.currentTime, 0.25);
      audioBtn.textContent = audioOn ? 'Audio: Wind On' : 'Audio: Off';
    } catch {}
  });

  // Skip Intro Control
  const skipBtn = container.querySelector('#pravah-skip-intro');
  if (!introSeen) {
    pravahWorld.startIntro();
    sessionStorage.setItem('pravah_intro_seen', '1');
  }
  skipBtn?.addEventListener('click', () => {
    pravahWorld.skipIntro();
    skipBtn.style.display = 'none';
  });

  // Scroll synchronization across continuous 9 environments
  const envCodeEl = container.querySelector('#pravah-env-code');
  const envNameEl = container.querySelector('#pravah-env-name');
  const envFillEl = container.querySelector('#pravah-env-progress-fill');
  const headerEl = container.querySelector('#pravah-header');

  const onScroll = () => {
    const docHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const ratio = Math.max(0, Math.min(1, window.scrollY / docHeight));
    pravahWorld.setScrollProgress(ratio);
    if (envFillEl) envFillEl.style.width = `${Math.round(ratio * 100)}%`;
    if (headerEl) headerEl.classList.toggle('scrolled', window.scrollY > 40);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Mount Persistent 3D World
  const canvasHost = container.querySelector('#pravah-world-canvas');
  const disposeWorld = await pravahWorld.mount(canvasHost, {
    onEnvChange(env) {
      if (envCodeEl) envCodeEl.textContent = env.code;
      if (envNameEl) envNameEl.textContent = env.name;
    },
    onFallback(msg) {
      if (canvasHost) {
        canvasHost.innerHTML = `<div style="position:fixed;inset:0;background:radial-gradient(circle at 60% 30%, #0D266B 0%, #050A14 80%);display:flex;align-items:flex-end;justify-content:flex-end;padding:5rem 2rem;color:#93C5FD;font-size:0.76rem;">${ui.escapeHtml(msg)}</div>`;
      }
    }
  });

  router.onCleanup(() => {
    document.body.classList.remove('pravah-public-active');
    window.removeEventListener('scroll', onScroll);
    if (typeof disposeWorld === 'function') disposeWorld();
    if (audioCtx) {
      try { audioCtx.close(); } catch {}
    }
  });
}

async function loadPublicTelemetry(container, isAuth) {
  const aiStatusEl = container.querySelector('#pub-ai-status');
  const kpiEl = container.querySelector('#pub-kpi-summary');
  try {
    const authInfo = await api.get('/api/auth', { providers: 1 }).catch(() => null);
    if (aiStatusEl) {
      if (authInfo && authInfo.authenticated && authInfo.user) {
        aiStatusEl.textContent = 'PRAVAH AI Online (Session Verified)';
      } else {
        aiStatusEl.textContent = 'Protected (Sign in required)';
      }
    }
    if (isAuth && kpiEl) {
      const dash = await api.get('/api/dashboard');
      if (dash?.kpis) {
        kpiEl.textContent = `Sales ${ui.formatCompactINR(dash.kpis.totalSales)} • Margin ${dash.kpis.totalSales > 0 ? ((dash.kpis.netProfit / dash.kpis.totalSales) * 100).toFixed(1) : '0'}%`;
      }
    }
  } catch {}
}
