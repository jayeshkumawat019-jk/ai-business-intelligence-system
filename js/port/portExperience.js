// js/port/portExperience.js
// Cinematic Interactive 3D Global Shipping Port Experience (Three.js r128)
// Integrates procedural 3D maritime port, crane-to-truck simulation, warehouse logistics,
// scroll-driven camera keyframes, orbit controls, and live Business Intelligence APIs.

import { api } from '../api.js';
import { ui } from '../ui.js';
import { router } from '../router.js';
import { createPortTextures } from './textures.js';
import { buildCargoShip } from './ship.js';
import { buildGantryCranes } from './crane.js';
import { buildPortTrucks } from './trucks.js';
import { buildYardAndWarehouse } from './yardAndWarehouse.js';
import { createPortSimulation } from './simulation.js';

const THREE_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';

function loadThreeJS() {
  if (window.THREE) return Promise.resolve(window.THREE);
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${THREE_CDN}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(window.THREE));
      existing.addEventListener('error', () => reject(new Error('Failed to load Three.js')));
      return;
    }
    const script = document.createElement('script');
    script.src = THREE_CDN;
    script.async = true;
    script.onload = () => resolve(window.THREE);
    script.onerror = () => reject(new Error('Failed to load Three.js from CDN'));
    document.head.appendChild(script);
  });
}

function isWebGLAvailable() {
  try {
    const canvas = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')));
  } catch (e) {
    return false;
  }
}

// 10 Curated Camera Keyframes corresponding to the 10 Scroll Sections
const CAMERA_KEYFRAMES = [
  // 0: Hero - Sweeping cinematic angle showing ship, gantry cranes, dock & trucks
  { pos: [44, 24, 62],     target: [-2, 11, 2],    name: 'Hero Overview' },
  // 1: Ship Reveal - Low dramatic angle off the starboard bow showing MV GLOBAL TITAN & ocean
  { pos: [-48, 15, 62],    target: [-14, 10, 0],   name: 'Ship Reveal' },
  // 2: Crane Operations - Close-up on Hero Gantry Crane #2 trolley, cables & spreader
  { pos: [26, 26, 28],     target: [-4, 18, 0],    name: 'Crane Operations' },
  // 3: Truck Loading - Low quay-level view of the truck loading zone under Crane #2
  { pos: [25, 10, 18],     target: [10, 6.5, 0],   name: 'Truck Loading' },
  // 4: Container Yard - Sweeping view across stacked colorful container blocks
  { pos: [48, 22, 46],     target: [48, 6, -5],    name: 'Container Yard' },
  // 5: Warehouse - Elevated isometric angle on secondary logistics warehouse, forklift & conveyor
  { pos: [66, 24, 28],     target: [96, 5, 0],     name: 'Warehouse Logistics' },
  // 6: Business Intelligence - High-angle command view over port & yard
  { pos: [58, 36, 48],     target: [18, 8, -4],    name: 'Business Intelligence' },
  // 7: Import & Export - Quay & vessel cargo exchange perspective
  { pos: [14, 22, 54],     target: [-8, 10, -4],   name: 'Import & Export' },
  // 8: AI Command Center - Dramatic bridge & gantry silhouette angle
  { pos: [34, 28, -44],    target: [-6, 12, -4],   name: 'AI Command Center' },
  // 9: Final Port Reveal - Grand panoramic overview of the entire maritime-to-warehouse world
  { pos: [88, 52, 86],     target: [22, 6, 0],     name: 'Grand Overview' }
];

const CAMERA_PRESETS = {
  overview:  { pos: [64, 38, 72],  target: [16, 8, 0] },
  ship:      { pos: [-46, 16, 56], target: [-16, 10, 0] },
  crane:     { pos: [26, 26, 28],  target: [-4, 18, 0] },
  truck:     { pos: [24, 9.5, 17], target: [11.5, 6, 0] },
  warehouse: { pos: [64, 23, 26],  target: [96, 5, 0] }
};

export async function mountPortExperience(container) {
  // Enable Cinema Fullscreen styling while on this route
  document.body.classList.add('port-cinema-mode');

  // Inject dark industrial stylesheet if not already present
  if (!document.getElementById('port-experience-css')) {
    const link = document.createElement('link');
    link.id = 'port-experience-css';
    link.rel = 'stylesheet';
    link.href = 'css/port.css';
    document.head.appendChild(link);
  }

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Render Shell HTML (Canvas Layer + 10-Section Storytelling + HUD Controls)
  container.innerHTML = `
    <div class="port-experience-root" id="port-root">
      <!-- 3D WebGL Canvas Layer -->
      <div id="port-canvas-layer"></div>
      <div class="port-vignette"></div>

      <!-- Top-Right Quick Controls -->
      <div class="port-hud-topbar">
        <button type="button" class="port-hud-btn" id="btn-toggle-sidebar" title="Toggle ERP Navigation Sidebar">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
          ERP Menu
        </button>
        <a href="#/dashboard" class="port-hud-btn">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/></svg>
          Classic Dashboard
        </a>
      </div>

      <!-- Right Edge Section Progress Rail -->
      <div class="port-section-rail" id="port-section-rail" aria-label="Story Sections">
        ${CAMERA_KEYFRAMES.map((kf, idx) => `<button type="button" class="port-rail-dot ${idx === 0 ? 'active' : ''}" data-sec="${idx}" title="${ui.escapeHtml(kf.name)}"></button>`).join('')}
      </div>

      <!-- Bottom Floating Simulation & Camera Control Dock -->
      <div class="port-hud-dock" id="port-hud-dock">
        <div class="port-hud-group">
          <button type="button" class="port-hud-btn active" id="sim-btn-play" title="Play Simulation">▶ Play</button>
          <button type="button" class="port-hud-btn" id="sim-btn-pause" title="Pause Simulation">⏸ Pause</button>
          <button type="button" class="port-hud-btn" id="sim-btn-restart" title="Restart Cycle">↺ Restart</button>
          <button type="button" class="port-hud-btn" id="sim-btn-speed" title="Cycle Simulation Speed">1.0× Speed</button>
        </div>

        <div class="port-hud-divider"></div>

        <div class="port-hud-group" id="camera-preset-group">
          <button type="button" class="port-hud-btn" data-cam="overview">Overview</button>
          <button type="button" class="port-hud-btn" data-cam="ship">Ship</button>
          <button type="button" class="port-hud-btn" data-cam="crane">Crane</button>
          <button type="button" class="port-hud-btn" data-cam="truck">Truck</button>
          <button type="button" class="port-hud-btn" data-cam="warehouse">Warehouse</button>
          <button type="button" class="port-hud-btn" id="cam-btn-reset" title="Return to Scroll Camera">Auto Scroll</button>
        </div>

        <div class="port-hud-divider"></div>

        <div class="port-status-pill">
          <span id="sim-phase-text">Initializing Port...</span>
          <div class="port-progress-track"><div class="port-progress-fill" id="sim-progress-fill"></div></div>
          <span id="sim-teu-count" style="color:#0B3B91;font-weight:700;">0 TEU</span>
        </div>
      </div>

      <!-- 10-Section Scrollable Storytelling Overlay -->
      <div id="port-scroll-container">

        <!-- SECTION 1: CINEMATIC HERO -->
        <section class="port-section port-section-hero" data-section="0">
          <div class="port-glass-panel port-hero-panel">
            <div class="port-eyebrow"><span class="port-eyebrow-dot"></span>BERTH 04 • JNPT MARITIME TERMINAL • LIVE 3D</div>
            <h1 class="port-hero-title">THE GLOBAL TRADE ENGINE</h1>
            <p class="port-body-text">
              An intelligent business command center connecting trade, inventory, finance and operations.
              Drag anywhere to orbit, scroll to fly through the terminal, or control the live crane-to-truck pipeline below.
            </p>
            <div class="port-metrics-grid">
              <div class="port-metric-box">
                <div class="port-metric-label">Vessel Docked</div>
                <div class="port-metric-val">MV GLOBAL TITAN</div>
              </div>
              <div class="port-metric-box">
                <div class="port-metric-label">Active Cranes</div>
                <div class="port-metric-val accent">3 × STS-40T</div>
              </div>
              <div class="port-metric-box">
                <div class="port-metric-label">Terminal Status</div>
                <div class="port-metric-val success">OPERATIONAL</div>
              </div>
            </div>
            <div class="port-scroll-cue">
              <div class="port-scroll-mouse"></div>
              <span>Scroll to explore the port</span>
            </div>
          </div>
        </section>

        <!-- SECTION 2: SHIP REVEAL -->
        <section class="port-section port-section-right" data-section="1">
          <div class="port-glass-panel">
            <div class="port-eyebrow"><span class="port-eyebrow-dot"></span>01 / MARITIME ARRIVAL</div>
            <h2 class="port-section-title">Deep-Water Container Vessel</h2>
            <p class="port-body-text">
              Moored alongside Quay Wall 04, <strong>MV Global Titan</strong> carries multi-tier ISO 40ft corrugated cargo stacks across five deck bays, stabilized against live tidal swells with a 5-deck navigation bridge.
            </p>
            <div class="port-metrics-grid">
              <div class="port-metric-box">
                <div class="port-metric-label">Vessel LOA / Beam</div>
                <div class="port-metric-val">116m × 25m</div>
              </div>
              <div class="port-metric-box">
                <div class="port-metric-label">Active Manifest</div>
                <div class="port-metric-val accent">108 Containers</div>
              </div>
            </div>
          </div>
        </section>

        <!-- SECTION 3: CRANE OPERATIONS -->
        <section class="port-section port-section-left" data-section="2">
          <div class="port-glass-panel">
            <div class="port-eyebrow"><span class="port-eyebrow-dot"></span>02 / SHIP-TO-SHORE GANTRY</div>
            <h2 class="port-section-title">Precision Gantry Crane Mechanism</h2>
            <p class="port-body-text">
              Towering 42 meters above the quay on steel rail bogies, Gantry Crane #2 coordinates an independent operator trolley, 4-cable wire hoist, and telescopic twist-lock spreader to extract containers without clipping.
            </p>
            <div class="port-metrics-grid">
              <div class="port-metric-box">
                <div class="port-metric-label">Boom Outreach</div>
                <div class="port-metric-val">61 Meters</div>
              </div>
              <div class="port-metric-box">
                <div class="port-metric-label">Hoist Mechanism</div>
                <div class="port-metric-val accent">8-Stage State Machine</div>
              </div>
            </div>
          </div>
        </section>

        <!-- SECTION 4: TRUCK LOADING -->
        <section class="port-section port-section-right" data-section="3">
          <div class="port-glass-panel">
            <div class="port-eyebrow"><span class="port-eyebrow-dot"></span>03 / QUAYSIDE DISPATCH</div>
            <h2 class="port-section-title">Automated Truck Transfer Lane</h2>
            <p class="port-body-text">
              Heavy container carriers approach Lane 01, align beneath the portal frame, and hold stationary until the spreader locks the 40ft container onto the trailer's twist-lock bolsters before departing to the yard.
            </p>
            <div class="port-metrics-grid">
              <div class="port-metric-box">
                <div class="port-metric-label">Active Carrier</div>
                <div class="port-metric-val" id="sec4-truck-id">TRK-MH01-4092</div>
              </div>
              <div class="port-metric-box">
                <div class="port-metric-label">Live Operation</div>
                <div class="port-metric-val accent" id="sec4-phase-label">Transferring...</div>
              </div>
            </div>
          </div>
        </section>

        <!-- SECTION 5: CONTAINER YARD -->
        <section class="port-section port-section-left" data-section="4">
          <div class="port-glass-panel">
            <div class="port-eyebrow"><span class="port-eyebrow-dot"></span>04 / INTERMODAL STORAGE</div>
            <h2 class="port-section-title">High-Density Container Yard</h2>
            <p class="port-body-text">
              Organized into numbered storage blocks up to 4 tiers high, the yard buffers incoming import freight and export stock with dedicated transit lanes and high-mast floodlighting.
            </p>
            <div class="port-metrics-grid">
              <div class="port-metric-box">
                <div class="port-metric-label">Yard Utilization</div>
                <div class="port-metric-val success">78.4% Capacity</div>
              </div>
              <div class="port-metric-box">
                <div class="port-metric-label">Transit Lanes</div>
                <div class="port-metric-val">4 Dedicated Roads</div>
              </div>
            </div>
          </div>
        </section>

        <!-- SECTION 6: WAREHOUSE -->
        <section class="port-section port-section-left" data-section="5">
          <div class="port-glass-panel">
            <div class="port-eyebrow"><span class="port-eyebrow-dot"></span>05 / FULFILLMENT HUB</div>
            <h2 class="port-section-title">Isometric Logistics Warehouse</h2>
            <p class="port-body-text">
              Behind the container yard, palletized goods flow continuously along motorized conveyor belts while counterbalance forklifts shuttle stock into multi-tier steel storage racks for regional dispatch.
            </p>
            <div class="port-metrics-grid">
              <div class="port-metric-box">
                <div class="port-metric-label">Conveyor Flow</div>
                <div class="port-metric-val success">Active Sorting</div>
              </div>
              <div class="port-metric-box">
                <div class="port-metric-label">Forklift Ops</div>
                <div class="port-metric-val accent">Automated Loop</div>
              </div>
            </div>
          </div>
        </section>

        <!-- SECTION 7: LIVE BUSINESS INTELLIGENCE -->
        <section class="port-section port-section-center" data-section="6">
          <div class="port-glass-panel port-glass-wide">
            <div class="port-eyebrow"><span class="port-eyebrow-dot"></span>06 / LIVE ERP TELEMETRY</div>
            <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:1rem; margin-bottom:1rem;">
              <div>
                <h2 class="port-section-title">Enterprise Business Intelligence</h2>
                <p class="port-body-text" style="margin-bottom:0;">Real-time financial and inventory metrics streamed directly from your database.</p>
              </div>
              <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
                <a href="#/sales" class="port-btn-ghost">Sales</a>
                <a href="#/expenses" class="port-btn-ghost">Expenses</a>
                <a href="#/inventory" class="port-btn-ghost">Inventory</a>
                <a href="#/invoices" class="port-btn-ghost">Invoices</a>
                <a href="#/reports" class="port-btn-accent">Reports</a>
              </div>
            </div>

            <div class="port-metrics-grid" id="port-bi-kpis">
              <div class="port-metric-box"><div class="port-metric-label">Total Sales</div><div class="port-metric-val">Loading...</div></div>
              <div class="port-metric-box"><div class="port-metric-label">Total Expenses</div><div class="port-metric-val">Loading...</div></div>
              <div class="port-metric-box"><div class="port-metric-label">Net Profit</div><div class="port-metric-val">Loading...</div></div>
              <div class="port-metric-box"><div class="port-metric-label">Pending Payments</div><div class="port-metric-val">Loading...</div></div>
              <div class="port-metric-box"><div class="port-metric-label">Low Stock Alerts</div><div class="port-metric-val">Loading...</div></div>
            </div>

            <div id="port-bi-activity" style="margin-top:1.1rem; padding-top:1rem; border-top:1px solid #E2E8F0; font-size:0.84rem; color:#475569;">
              Loading live ledger activity...
            </div>
          </div>
        </section>

        <!-- SECTION 8: IMPORT & EXPORT CALCULATOR -->
        <section class="port-section port-section-right" data-section="7">
          <div class="port-glass-panel" style="max-width:560px;">
            <div class="port-eyebrow"><span class="port-eyebrow-dot"></span>07 / CUSTOMS &amp; LANDED COSTING</div>
            <h2 class="port-section-title">Import &amp; Export Calculator</h2>
            <p class="port-body-text">Live currency conversion (Frankfurter API) &amp; port weather (Open-Meteo) powered by your existing backend.</p>

            <form id="port-ie-form" style="display:grid; grid-template-columns:1fr 1fr; gap:0.75rem;">
              <div>
                <label class="port-metric-label">Cargo Value (Foreign)</label>
                <input type="number" class="port-dark-input" id="pie-val" value="12000" min="1" required>
              </div>
              <div>
                <label class="port-metric-label">Currency &amp; Port</label>
                <div style="display:flex; gap:0.4rem;">
                  <select class="port-dark-select" id="pie-cur">
                    <option value="USD" selected>USD</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                    <option value="SGD">SGD</option>
                  </select>
                  <select class="port-dark-select" id="pie-port">
                    <option value="JNPT_Mumbai" selected>JNPT Mumbai</option>
                    <option value="Chennai">Chennai</option>
                    <option value="Mundra">Mundra</option>
                    <option value="Cochin">Cochin</option>
                  </select>
                </div>
              </div>
              <div>
                <label class="port-metric-label">Customs Duty (%) / IGST (%)</label>
                <div style="display:flex; gap:0.4rem;">
                  <input type="number" class="port-dark-input" id="pie-duty" value="7.5" step="0.5" min="0">
                  <input type="number" class="port-dark-input" id="pie-igst" value="18" step="1" min="0">
                </div>
              </div>
              <div>
                <label class="port-metric-label">Units</label>
                <input type="number" class="port-dark-input" id="pie-qty" value="100" min="1" required>
              </div>
              <div style="grid-column: 1 / -1; display:flex; gap:0.6rem; align-items:center; margin-top:0.25rem;">
                <button type="submit" class="port-btn-accent" id="pie-submit">Calculate Landed Cost</button>
                <a href="#/import-export" class="port-btn-ghost">Open Full Calculator</a>
              </div>
            </form>

            <div id="port-ie-result" class="port-metrics-grid" style="margin-top:1rem;"></div>
          </div>
        </section>

        <!-- SECTION 9: AI COMMAND CENTER -->
        <section class="port-section port-section-left" data-section="8">
          <div class="port-glass-panel" style="max-width:560px;">
            <div class="port-eyebrow"><span class="port-eyebrow-dot"></span>08 / GEMINI INTELLIGENCE</div>
            <h2 class="port-section-title">AI Business Command Center</h2>
            <p class="port-body-text">Query your live business data via Gemini AI and inspect automated profit optimization insights.</p>

            <form id="port-ai-form" style="display:flex; gap:0.5rem; margin-bottom:0.85rem;">
              <input type="text" class="port-dark-input" id="port-ai-input" placeholder="Ask about revenue, low stock, or top expenses..." required>
              <button type="submit" class="port-btn-accent" id="port-ai-btn">Ask AI</button>
            </form>

            <div id="port-ai-answer" style="background:#F6F8FB; border:1px solid #E2E8F0; border-radius:6px; padding:0.85rem; font-size:0.85rem; line-height:1.55; color:#0F172A; min-height:64px; margin-bottom:0.85rem;">
              Ask a question above or review top AI strategic suggestions below.
            </div>

            <div id="port-ai-suggestions" style="display:flex; flex-direction:column; gap:0.5rem; font-size:0.8rem;"></div>

            <div style="display:flex; gap:0.5rem; margin-top:1rem;">
              <a href="#/assistant" class="port-btn-ghost">Full AI Assistant</a>
              <a href="#/suggestions" class="port-btn-ghost">All Suggestions</a>
            </div>
          </div>
        </section>

        <!-- SECTION 10: FINAL PORT REVEAL -->
        <section class="port-section port-section-center" data-section="9">
          <div class="port-glass-panel" style="max-width:620px; text-align:center;">
            <div class="port-eyebrow" style="justify-content:center;"><span class="port-eyebrow-dot"></span>09 / UNIFIED OPERATIONS</div>
            <h2 class="port-section-title">From Deep-Water Berth to Ledger</h2>
            <p class="port-body-text">
              Every container lift, customs calculation, invoice, and warehouse dispatch converges inside one unified AI Business Intelligence platform.
            </p>
            <div style="display:flex; justify-content:center; gap:0.75rem; flex-wrap:wrap; margin-top:1.25rem;">
              <button type="button" class="port-btn-accent" id="btn-back-to-top">↑ Return to Hero</button>
              <a href="#/dashboard" class="port-btn-ghost">Open ERP Dashboard</a>
              <a href="#/reports" class="port-btn-ghost">Generate Executive Reports</a>
            </div>
          </div>
        </section>

      </div>
    </div>
  `;

  // Initialize Cleanups array
  const cleanups = [];
  let isDisposed = false;

  router.onCleanup(() => {
    isDisposed = true;
    document.body.classList.remove('port-cinema-mode');
    cleanups.forEach(fn => { try { fn(); } catch (e) {} });
  });

  // Wire UI Navigation & Sidebar Toggle
  const toggleSidebarBtn = container.querySelector('#btn-toggle-sidebar');
  toggleSidebarBtn.addEventListener('click', () => {
    document.body.classList.toggle('port-cinema-mode');
  });

  container.querySelector('#btn-back-to-top').addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  });

  // Load Live Business Intelligence Data into Sections 7, 8, 9 (independent of WebGL!)
  wireLiveBusinessSections(container);

  // Check WebGL & Load Three.js
  const canvasLayer = container.querySelector('#port-canvas-layer');
  if (!isWebGLAvailable()) {
    renderWebGLFallback(canvasLayer, 'WebGL is not supported or disabled in this browser. All 25 Business Intelligence modules remain fully operational.');
    return;
  }

  let THREE;
  try {
    THREE = await loadThreeJS();
  } catch (err) {
    renderWebGLFallback(canvasLayer, '3D Engine could not be loaded offline. All business intelligence data and tools remain active below.');
    return;
  }

  if (isDisposed) return;

  // =========================================================================
  // INITIALIZE 3D THREE.JS SCENE
  // =========================================================================
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    renderWebGLFallback(canvasLayer, 'Unable to initialize WebGL context.');
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  canvasLayer.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xc7d6e4, 0.00155);

  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 512;
  skyCanvas.height = 256;
  const sCtx = skyCanvas.getContext('2d');
  const skyGrad = sCtx.createLinearGradient(0, 0, 0, 256);
  skyGrad.addColorStop(0.0, '#4f7ca6');
  skyGrad.addColorStop(0.42, '#94b6d2');
  skyGrad.addColorStop(0.55, '#dbe6ef');
  skyGrad.addColorStop(1.0, '#9aa5b1');
  sCtx.fillStyle = skyGrad;
  sCtx.fillRect(0, 0, 512, 256);
  const skyTex = new THREE.CanvasTexture(skyCanvas);
  skyTex.mapping = THREE.EquirectangularReflectionMapping;
  skyTex.encoding = THREE.sRGBEncoding;

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(skyTex).texture;
  scene.background = skyTex;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.5, 700);
  camera.position.set(...CAMERA_KEYFRAMES[0].pos);

  // Photorealistic Coastal Daylight Lighting
  scene.add(new THREE.HemisphereLight(0xdbeafe, 0x6b7280, 0.85));
  scene.add(new THREE.AmbientLight(0xe2e8f0, 0.25));

  const sunLight = new THREE.DirectionalLight(0xfff4e0, 2.05);
  sunLight.position.set(95, 105, 65);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 15;
  sunLight.shadow.camera.far = 310;
  const d = 105;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0004;
  scene.add(sunLight);

  // Realistic Harbor Water Surface with Sky Reflections
  const oceanGeo = new THREE.PlaneGeometry(420, 460, 48, 48);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanMat = new THREE.MeshStandardMaterial({
    color: 0x16425b,
    roughness: 0.18,
    metalness: 0.65,
    envMapIntensity: 1.2
  });
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.position.set(-180, 0, 0);
  oceanMesh.receiveShadow = true;
  scene.add(oceanMesh);

  const oceanPosAttr = oceanGeo.attributes.position;
  const oceanBaseY = new Float32Array(oceanPosAttr.count);
  for (let i = 0; i < oceanPosAttr.count; i++) {
    oceanBaseY[i] = oceanPosAttr.getY(i);
  }

  // Build Textures & All World Subsystems
  const textures = createPortTextures(THREE);
  const ship = buildCargoShip(THREE, textures);
  const cranes = buildGantryCranes(THREE);
  const trucks = buildPortTrucks(THREE);
  const yard = buildYardAndWarehouse(THREE, textures);

  scene.add(ship.shipGroup);
  scene.add(cranes.cranesGroup);
  scene.add(trucks.trucksGroup);
  scene.add(yard.envGroup);

  const simulation = createPortSimulation(THREE, { ship, cranes, trucks });

  // =========================================================================
  // CAMERA CONTROLLER (Scroll Keyframes + Smooth Orbit/Zoom Override)
  // =========================================================================
  let cameraMode = 'scroll'; // 'scroll' | 'manual'
  const desiredCamPos = new THREE.Vector3(...CAMERA_KEYFRAMES[0].pos);
  const desiredTarget = new THREE.Vector3(...CAMERA_KEYFRAMES[0].target);
  const currentLookAt = new THREE.Vector3(...CAMERA_KEYFRAMES[0].target);

  // Manual spherical orbit state
  let isDragging = false;
  let prevMouseX = 0;
  let prevMouseY = 0;
  let orbitTheta = 0.8;
  let orbitPhi = 1.1;
  let orbitRadius = 75;

  function syncOrbitFromCamera() {
    const offset = camera.position.clone().sub(currentLookAt);
    orbitRadius = Math.max(18, Math.min(180, offset.length()));
    orbitTheta = Math.atan2(offset.x, offset.z);
    orbitPhi = Math.max(0.2, Math.min(1.42, Math.acos(Math.max(-1, Math.min(1, offset.y / orbitRadius)))));
  }

  const domEl = renderer.domElement;
  const onPointerDown = (e) => {
    isDragging = true;
    prevMouseX = e.clientX;
    prevMouseY = e.clientY;
    if (cameraMode !== 'manual') {
      cameraMode = 'manual';
      syncOrbitFromCamera();
    }
  };
  const onPointerMove = (e) => {
    if (!isDragging) return;
    const dx = e.clientX - prevMouseX;
    const dy = e.clientY - prevMouseY;
    prevMouseX = e.clientX;
    prevMouseY = e.clientY;

    orbitTheta -= dx * 0.0055;
    orbitPhi = Math.max(0.22, Math.min(1.42, orbitPhi - dy * 0.0055));

    desiredCamPos.set(
      currentLookAt.x + orbitRadius * Math.sin(orbitPhi) * Math.sin(orbitTheta),
      currentLookAt.y + orbitRadius * Math.cos(orbitPhi),
      currentLookAt.z + orbitRadius * Math.sin(orbitPhi) * Math.cos(orbitTheta)
    );
  };
  const onPointerUp = () => { isDragging = false; };
  const onWheelZoom = (e) => {
    if (cameraMode === 'manual') {
      e.preventDefault();
      orbitRadius = Math.max(18, Math.min(180, orbitRadius + e.deltaY * 0.05));
      desiredCamPos.set(
        currentLookAt.x + orbitRadius * Math.sin(orbitPhi) * Math.sin(orbitTheta),
        currentLookAt.y + orbitRadius * Math.cos(orbitPhi),
        currentLookAt.z + orbitRadius * Math.sin(orbitPhi) * Math.cos(orbitTheta)
      );
    }
  };

  domEl.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  domEl.addEventListener('wheel', onWheelZoom, { passive: false });

  // Scroll Keyframe Interpolation
  const sections = Array.from(container.querySelectorAll('.port-section'));
  const railDots = Array.from(container.querySelectorAll('.port-rail-dot'));

  function updateScrollCamera() {
    if (cameraMode !== 'scroll') return;

    const scrollTop = window.scrollY;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const totalProgress = Math.max(0, Math.min(1, scrollTop / maxScroll));
    const scaled = totalProgress * (CAMERA_KEYFRAMES.length - 1);
    const idxA = Math.floor(scaled);
    const idxB = Math.min(CAMERA_KEYFRAMES.length - 1, idxA + 1);
    const frac = scaled - idxA;

    const kfA = CAMERA_KEYFRAMES[idxA];
    const kfB = CAMERA_KEYFRAMES[idxB];

    desiredCamPos.set(
      kfA.pos[0] + (kfB.pos[0] - kfA.pos[0]) * frac,
      kfA.pos[1] + (kfB.pos[1] - kfA.pos[1]) * frac,
      kfA.pos[2] + (kfB.pos[2] - kfA.pos[2]) * frac
    );
    desiredTarget.set(
      kfA.target[0] + (kfB.target[0] - kfA.target[0]) * frac,
      kfA.target[1] + (kfB.target[1] - kfA.target[1]) * frac,
      kfA.target[2] + (kfB.target[2] - kfA.target[2]) * frac
    );

    // Update active rail dot
    const activeSec = Math.round(scaled);
    railDots.forEach((d, i) => d.classList.toggle('active', i === activeSec));
  }

  const onScroll = () => {
    if (cameraMode !== 'scroll') {
      cameraMode = 'scroll';
      container.querySelectorAll('#camera-preset-group .port-hud-btn').forEach(b => b.classList.remove('active'));
    }
    updateScrollCamera();
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  // Rail dot click jumps smoothly to section
  railDots.forEach(dot => {
    dot.addEventListener('click', () => {
      const idx = parseInt(dot.dataset.sec, 10);
      if (sections[idx]) {
        cameraMode = 'scroll';
        sections[idx].scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      }
    });
  });

  // Camera Preset Buttons
  container.querySelectorAll('#camera-preset-group [data-cam]').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.cam;
      const preset = CAMERA_PRESETS[key];
      if (!preset) return;
      cameraMode = 'manual';
      desiredCamPos.set(...preset.pos);
      desiredTarget.set(...preset.target);
      currentLookAt.set(...preset.target);
      const offset = desiredCamPos.clone().sub(desiredTarget);
      orbitRadius = offset.length();
      orbitTheta = Math.atan2(offset.x, offset.z);
      orbitPhi = Math.acos(Math.max(-1, Math.min(1, offset.y / orbitRadius)));

      container.querySelectorAll('#camera-preset-group .port-hud-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  container.querySelector('#cam-btn-reset').addEventListener('click', () => {
    cameraMode = 'scroll';
    container.querySelectorAll('#camera-preset-group .port-hud-btn').forEach(b => b.classList.remove('active'));
    updateScrollCamera();
  });

  // Simulation HUD Buttons
  const btnPlay = container.querySelector('#sim-btn-play');
  const btnPause = container.querySelector('#sim-btn-pause');
  const btnRestart = container.querySelector('#sim-btn-restart');
  const btnSpeed = container.querySelector('#sim-btn-speed');
  const phaseEl = container.querySelector('#sim-phase-text');
  const progressEl = container.querySelector('#sim-progress-fill');
  const teuEl = container.querySelector('#sim-teu-count');
  const sec4Truck = container.querySelector('#sec4-truck-id');
  const sec4Phase = container.querySelector('#sec4-phase-label');

  btnPlay.addEventListener('click', () => {
    simulation.play();
    btnPlay.classList.add('active');
    btnPause.classList.remove('active');
  });
  btnPause.addEventListener('click', () => {
    simulation.pause();
    btnPause.classList.add('active');
    btnPlay.classList.remove('active');
  });
  btnRestart.addEventListener('click', () => {
    simulation.restart();
    btnPlay.classList.add('active');
    btnPause.classList.remove('active');
  });
  const speeds = [1.0, 2.0, 0.5];
  let speedIdx = 0;
  btnSpeed.addEventListener('click', () => {
    speedIdx = (speedIdx + 1) % speeds.length;
    const s = speeds[speedIdx];
    simulation.setSpeed(s);
    btnSpeed.textContent = `${s.toFixed(1)}× Speed`;
  });

  // Resize Handler
  const onResize = () => {
    if (isDisposed) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  };
  window.addEventListener('resize', onResize);

  // =========================================================================
  // MAIN RENDER LOOP (Visibility-Aware + Reduced Motion Friendly)
  // =========================================================================
  let animFrameId = null;
  let lastTime = performance.now();
  let elapsed = 0;
  let hudTick = 0;

  function animate(now) {
    if (isDisposed) return;
    animFrameId = requestAnimationFrame(animate);

    if (document.visibilityState === 'hidden') {
      lastTime = now;
      return;
    }

    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (!prefersReducedMotion) {
      elapsed += dt;

      // Update ocean waves smoothly (only when ocean is active)
      for (let i = 0; i < oceanPosAttr.count; i++) {
        const vx = oceanPosAttr.getX(i);
        const vz = oceanPosAttr.getZ(i);
        oceanPosAttr.setY(i, oceanBaseY[i] + Math.sin(vx * 0.12 + elapsed * 1.3) * 0.28 + Math.cos(vz * 0.09 + elapsed * 1.1) * 0.22);
      }
      oceanPosAttr.needsUpdate = true;

      // Update ship, trucks, warehouse & crane loading simulation
      ship.update(elapsed);
      const status = simulation.getStatus();
      if (status.isPlaying) {
        trucks.updateAmbient(dt, status.speedMultiplier);
        yard.update(dt, elapsed, status.speedMultiplier);
      }
      simulation.update(dt);
    }

    // Smooth camera interpolation
    const camLerp = prefersReducedMotion ? 1.0 : Math.min(1, dt * 4.5);
    camera.position.lerp(desiredCamPos, camLerp);
    currentLookAt.lerp(desiredTarget, camLerp);
    camera.lookAt(currentLookAt);

    // Update HUD every ~100ms
    hudTick += dt;
    if (hudTick >= 0.1) {
      hudTick = 0;
      const st = simulation.getStatus();
      if (phaseEl) phaseEl.textContent = st.phaseLabel;
      if (progressEl) progressEl.style.width = `${st.progressPercent}%`;
      if (teuEl) teuEl.textContent = `${st.containersMoved} Moved`;
      if (sec4Truck) sec4Truck.textContent = st.activeTruck;
      if (sec4Phase) sec4Phase.textContent = st.phaseLabel;
    }

    renderer.render(scene, camera);
  }

  animFrameId = requestAnimationFrame(animate);

  // Register Full Cleanup on Exit
  cleanups.push(() => {
    if (animFrameId) cancelAnimationFrame(animFrameId);
    domEl.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    domEl.removeEventListener('wheel', onWheelZoom);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onResize);

    textures.dispose();
    scene.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
        else obj.material.dispose();
      }
    });
    renderer.dispose();
    if (renderer.domElement && renderer.domElement.parentNode) {
      renderer.domElement.parentNode.removeChild(renderer.domElement);
    }
  });
}

function renderWebGLFallback(targetEl, message) {
  targetEl.innerHTML = `
    <div class="port-webgl-fallback">
      <div class="port-glass-panel" style="text-align:center;">
        <div class="port-eyebrow" style="justify-content:center;"><span class="port-eyebrow-dot"></span>3D RENDER FALLBACK</div>
        <h2 class="port-section-title">Global Trade Port Command</h2>
        <p class="port-body-text">${ui.escapeHtml(message)}</p>
        <a href="#/dashboard" class="port-btn-accent">Return to Classic Dashboard</a>
      </div>
    </div>
  `;
}

// =========================================================================
// LIVE BUSINESS INTELLIGENCE SECTIONS (7, 8, 9) USING REAL BACKEND APIS
// =========================================================================
async function wireLiveBusinessSections(container) {
  // Section 7: Live Dashboard KPIs
  try {
    const dash = await api.get('/api/dashboard');
    const kpiGrid = container.querySelector('#port-bi-kpis');
    const actBox = container.querySelector('#port-bi-activity');
    if (kpiGrid && dash && dash.kpis) {
      const k = dash.kpis;
      kpiGrid.innerHTML = `
        <div class="port-metric-box">
          <div class="port-metric-label">Total Sales</div>
          <div class="port-metric-val success">${ui.formatCompactINR(k.totalSales)}</div>
        </div>
        <div class="port-metric-box">
          <div class="port-metric-label">Total Expenses</div>
          <div class="port-metric-val">${ui.formatCompactINR(k.totalExpenses)}</div>
        </div>
        <div class="port-metric-box">
          <div class="port-metric-label">Net Profit</div>
          <div class="port-metric-val accent">${ui.formatCompactINR(k.netProfit)}</div>
        </div>
        <div class="port-metric-box">
          <div class="port-metric-label">Pending Payments</div>
          <div class="port-metric-val">${ui.formatCompactINR(k.pendingPaymentsSum)}</div>
        </div>
        <div class="port-metric-box">
          <div class="port-metric-label">Low Stock Items</div>
          <div class="port-metric-val ${k.lowStockCount > 0 ? 'accent' : 'success'}">${k.lowStockCount} Alerts</div>
        </div>
      `;
    }
    if (actBox && dash && Array.isArray(dash.recentActivity)) {
      const items = dash.recentActivity.slice(0, 3).map(a =>
        `<span style="display:inline-block; margin-right:1.25rem;">&bull; <strong>${ui.escapeHtml(a.title || a.type)}</strong> (${ui.formatCompactINR(a.amount || 0)})</span>`
      ).join('');
      actBox.innerHTML = items || 'All ledgers synced and up to date.';
    }
  } catch (err) {
    const actBox = container.querySelector('#port-bi-activity');
    if (actBox) actBox.textContent = 'Sign in to view live business telemetry.';
  }

  // Section 8: Real Import & Export Calculator
  const ieForm = container.querySelector('#port-ie-form');
  const ieResult = container.querySelector('#port-ie-result');
  async function runPortImportCalc() {
    if (!ieForm || !ieResult) return;
    try {
      const portSelectEl = container.querySelector('#pie-port');
      const portKey = portSelectEl.value || 'JNPT_Mumbai';
      const portLabel = portSelectEl.selectedOptions?.[0]?.textContent || portKey;
      const payload = {
        product_value: Number(container.querySelector('#pie-val').value || 10000),
        currency: container.querySelector('#pie-cur').value,
        port_key: portKey,
        freight: 650,
        insurance: 180,
        customs_duty_pct: Number(container.querySelector('#pie-duty').value || 7.5),
        igst_pct: Number(container.querySelector('#pie-igst').value || 18),
        port_charges_inr: 8500,
        quantity: Number(container.querySelector('#pie-qty').value || 100)
      };
      const res = await api.post('/api/import-export', payload);
      const c = res.costs || res.costing || res;
      const w = res.weather;
      ieResult.innerHTML = `
        <div class="port-metric-box">
          <div class="port-metric-label">Total Landed Cost</div>
          <div class="port-metric-val accent">${ui.formatCompactINR(c.totalLandedCost)}</div>
        </div>
        <div class="port-metric-box">
          <div class="port-metric-label">Cost / Unit</div>
          <div class="port-metric-val">${ui.formatINR(c.perUnitLandedCost)}</div>
        </div>
        <div class="port-metric-box">
          <div class="port-metric-label">Port Weather (${ui.escapeHtml(portLabel)})</div>
          <div class="port-metric-val" style="font-size:0.82rem;">${w && w.temperature ? `${ui.escapeHtml(w.temperature)} • ${ui.escapeHtml(w.windSpeed || '')}` : 'Port Clear'}</div>
        </div>
      `;
    } catch (err) {
      ieResult.innerHTML = `<div class="port-metric-box" style="grid-column:1/-1;"><div class="port-metric-label">Notice</div><div class="port-metric-val" style="font-size:0.85rem;">${ui.escapeHtml(err.message)}</div></div>`;
    }
  }
  if (ieForm) {
    ieForm.addEventListener('submit', (e) => {
      e.preventDefault();
      runPortImportCalc();
    });
    runPortImportCalc();
  }

  // Section 9: Real AI Assistant & Suggestions
  const aiForm = container.querySelector('#port-ai-form');
  const aiInput = container.querySelector('#port-ai-input');
  const aiAnswer = container.querySelector('#port-ai-answer');
  const aiSugBox = container.querySelector('#port-ai-suggestions');

  if (aiForm) {
    aiForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const q = aiInput.value.trim();
      if (!q) return;
      aiAnswer.textContent = 'Analyzing live business telemetry...';
      try {
        const res = await api.post('/api/assistant', { question: q });
        aiAnswer.textContent = res.answer || res.reply || JSON.stringify(res);
      } catch (err) {
        aiAnswer.textContent = `Unable to reach AI Assistant: ${err.message}`;
      }
    });
  }

  try {
    const sugRes = await api.get('/api/suggestions');
    const list = (sugRes.suggestions || sugRes || []).slice(0, 2);
    if (aiSugBox && list.length > 0) {
      aiSugBox.innerHTML = list.map(s => `
        <div style="background:#F6F8FB; border:1px solid #E2E8F0; border-left:3px solid #0B3B91; border-radius:6px; padding:0.65rem 0.8rem;">
          <span style="color:#0B3B91; font-family:var(--font-mono); font-size:0.68rem; font-weight:700; text-transform:uppercase;">[${ui.escapeHtml(s.priority || 'HIGH')}]</span>
          <strong style="color:#071D49;"> ${ui.escapeHtml(s.title)}</strong>
          <div style="color:#475569; margin-top:2px;">${ui.escapeHtml(s.action || s.description || s.impact || '')}</div>
        </div>
      `).join('');
    }
  } catch (err) {
    // Non-blocking
  }
}
