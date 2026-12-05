// js/port/portWorld.js
// Persistent Singleton 3D Port Engine shared across all 25 Business Intelligence modules.
// Synchronizes camera focus, operational zone highlights, spatial callouts, and crane simulation.

import { createPortTextures } from './textures.js';
import { buildCargoShip } from './ship.js';
import { buildGantryCranes } from './crane.js';
import { buildPortTrucks } from './trucks.js';
import { buildYardAndWarehouse } from './yardAndWarehouse.js';
import { createPortSimulation } from './simulation.js';
import { getModuleContext } from './moduleContexts.js';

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
    script.onerror = () => reject(new Error('Failed to load Three.js'));
    document.head.appendChild(script);
  });
}

function isWebGLAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
  } catch (e) {
    return false;
  }
}

class PersistentPortWorld {
  constructor() {
    this.initialized = false;
    this.initializing = false;
    this.suspended = false;
    this.enabled = false;
    this.inspectMode = false;
    this.expandedPanel = false;
    this.currentHash = '#/dashboard';

    this.THREE = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.animFrameId = null;

    this.textures = null;
    this.ship = null;
    this.cranes = null;
    this.trucks = null;
    this.yard = null;
    this.simulation = null;

    this.oceanGeo = null;
    this.oceanBaseY = null;
    this.zoneRing = null;
    this.zoneRingMat = null;
    this.zoneLight = null;

    this.desiredCamPos = null;
    this.desiredTarget = null;
    this.currentLookAt = null;
    this.desiredHighlightPos = null;
    this.desiredHighlightRadius = 16;
    this.desiredHighlightColor = null;
    this.anchorWorldPos = null;
    this.anchorLabel = '';

    // Orbit controls state
    this.manualOrbit = false;
    this.isDragging = false;
    this.prevX = 0;
    this.prevY = 0;
    this.orbitTheta = 0.7;
    this.orbitPhi = 1.05;
    this.orbitRadius = 70;

    this.lastTime = 0;
    this.elapsed = 0;
    this.hudTick = 0;
    this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  async init() {
    if (this.initialized || this.initializing) return true;
    if (!this.enabled || !isWebGLAvailable()) {
      this.disableImmersiveFallback();
      return false;
    }

    this.initializing = true;
    try {
      const THREE = await loadThreeJS();
      this.THREE = THREE;

      this.ensureDomLayers();

      const bgLayer = document.getElementById('persistent-port-bg');
      const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.0;
      bgLayer.appendChild(renderer.domElement);
      this.renderer = renderer;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0xc7d6e4);
      scene.fog = new THREE.FogExp2(0xc7d6e4, 0.00155);
      this.scene = scene;

      // Procedural Coastal Sky Dome + PMREM Environment Reflections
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
      this.camera = camera;

      const ctx0 = getModuleContext(this.currentHash);
      this.desiredCamPos = new THREE.Vector3(...ctx0.cameraPos);
      this.desiredTarget = new THREE.Vector3(...ctx0.cameraTarget);
      this.currentLookAt = new THREE.Vector3(...ctx0.cameraTarget);
      camera.position.copy(this.desiredCamPos);
      camera.lookAt(this.currentLookAt);

      this.desiredHighlightPos = new THREE.Vector3(...ctx0.highlightPos);
      this.desiredHighlightRadius = ctx0.highlightRadius;
      this.desiredHighlightColor = new THREE.Color(ctx0.highlightColor);
      this.anchorWorldPos = new THREE.Vector3(...ctx0.anchorPos);
      this.anchorLabel = ctx0.anchorLabel;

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
      const oceanMesh = new THREE.Mesh(
        oceanGeo,
        new THREE.MeshStandardMaterial({
          color: 0x16425b,
          roughness: 0.18,
          metalness: 0.65,
          envMapIntensity: 1.2
        })
      );
      oceanMesh.position.set(-180, 0, 0);
      oceanMesh.receiveShadow = true;
      scene.add(oceanMesh);

      this.oceanGeo = oceanGeo;
      const posAttr = oceanGeo.attributes.position;
      this.oceanBaseY = new Float32Array(posAttr.count);
      for (let i = 0; i < posAttr.count; i++) {
        this.oceanBaseY[i] = posAttr.getY(i);
      }

      // World Subsystems
      this.textures = createPortTextures(THREE);
      this.ship = buildCargoShip(THREE, this.textures);
      this.cranes = buildGantryCranes(THREE);
      this.trucks = buildPortTrucks(THREE);
      this.yard = buildYardAndWarehouse(THREE, this.textures);

      scene.add(this.ship.shipGroup);
      scene.add(this.cranes.cranesGroup);
      scene.add(this.trucks.trucksGroup);
      scene.add(this.yard.envGroup);

      this.simulation = createPortSimulation(THREE, {
        ship: this.ship,
        cranes: this.cranes,
        trucks: this.trucks
      });

      this.bindEvents();

      this.initialized = true;
      this.initializing = false;
      document.body.classList.add('immersive-3d-active');

      this.lastTime = performance.now();
      this.loop(this.lastTime);
      this.focusModule(this.currentHash);
      return true;
    } catch (err) {
      console.warn('[PortWorld] Falling back to flat UI:', err);
      this.initializing = false;
      this.disableImmersiveFallback();
      return false;
    }
  }

  ensureDomLayers() {
    const app = document.getElementById('app-container');
    if (!app) return;

    if (!document.getElementById('persistent-port-bg')) {
      const bg = document.createElement('div');
      bg.id = 'persistent-port-bg';
      app.prepend(bg);
    }

    if (!document.getElementById('port-spatial-callout')) {
      const pin = document.createElement('div');
      pin.id = 'port-spatial-callout';
      pin.className = 'port-spatial-callout';
      pin.innerHTML = `<span class="callout-dot"></span><span id="port-callout-text">BERTH 04</span>`;
      app.appendChild(pin);
    }

    if (!document.getElementById('port-mini-hud')) {
      const hud = document.createElement('div');
      hud.id = 'port-mini-hud';
      hud.className = 'port-mini-hud';
      hud.innerHTML = `
        <span class="mini-hud-zone" id="mini-hud-zone">PORT COMMAND</span>
        <span class="mini-hud-divider"></span>
        <button type="button" class="mini-hud-btn" id="mini-hud-sim-toggle" title="Pause/Play 3D Port Simulation">⏸ Pause</button>
        <button type="button" class="mini-hud-btn" id="mini-hud-inspect" title="Temporarily hide panels to orbit & inspect 3D Port">⌖ Inspect 3D</button>
        <button type="button" class="mini-hud-btn" id="mini-hud-expand" title="Expand/Compact Workspace Panel">⤢ Expand</button>
        <button type="button" class="mini-hud-btn" id="mini-hud-reset-cam" title="Reset Camera to Module Focus">↺ Camera</button>
        <button type="button" class="mini-hud-btn" id="mini-hud-toggle-3d" title="Toggle 3D Environment">3D On</button>
      `;
      app.appendChild(hud);

      hud.querySelector('#mini-hud-sim-toggle').addEventListener('click', () => {
        if (!this.simulation) return;
        const st = this.simulation.getStatus();
        if (st.isPlaying) {
          this.simulation.pause();
          hud.querySelector('#mini-hud-sim-toggle').textContent = '▶ Play';
        } else {
          this.simulation.play();
          hud.querySelector('#mini-hud-sim-toggle').textContent = '⏸ Pause';
        }
      });

      hud.querySelector('#mini-hud-inspect').addEventListener('click', () => {
        this.inspectMode = !this.inspectMode;
        document.body.classList.toggle('port-inspect-mode', this.inspectMode);
        const btn = hud.querySelector('#mini-hud-inspect');
        btn.classList.toggle('active', this.inspectMode);
        btn.textContent = this.inspectMode ? '✕ Back to Panel' : '⌖ Inspect 3D';
      });

      hud.querySelector('#mini-hud-expand').addEventListener('click', () => {
        this.expandedPanel = !this.expandedPanel;
        document.body.classList.toggle('port-panel-expanded', this.expandedPanel);
        const btn = hud.querySelector('#mini-hud-expand');
        btn.classList.toggle('active', this.expandedPanel);
        btn.textContent = this.expandedPanel ? '⤡ Split View' : '⤢ Expand';
      });

      hud.querySelector('#mini-hud-reset-cam').addEventListener('click', () => {
        this.manualOrbit = false;
        this.focusModule(this.currentHash);
      });

      hud.querySelector('#mini-hud-toggle-3d').addEventListener('click', () => {
        this.setEnabled(!this.enabled);
      });
    }
  }

  bindEvents() {
    const bgLayer = document.getElementById('persistent-port-bg');
    if (bgLayer) {
      bgLayer.addEventListener('pointerdown', (e) => {
        this.isDragging = true;
        this.prevX = e.clientX;
        this.prevY = e.clientY;
        if (!this.manualOrbit) {
          this.manualOrbit = true;
          const offset = this.camera.position.clone().sub(this.currentLookAt);
          this.orbitRadius = Math.max(16, Math.min(180, offset.length()));
          this.orbitTheta = Math.atan2(offset.x, offset.z);
          this.orbitPhi = Math.max(0.2, Math.min(1.42, Math.acos(Math.max(-1, Math.min(1, offset.y / this.orbitRadius)))));
        }
      });

      bgLayer.addEventListener('wheel', (e) => {
        if (!this.inspectMode && !this.manualOrbit) return;
        e.preventDefault();
        this.manualOrbit = true;
        this.orbitRadius = Math.max(16, Math.min(180, this.orbitRadius + e.deltaY * 0.05));
        this.desiredCamPos.set(
          this.currentLookAt.x + this.orbitRadius * Math.sin(this.orbitPhi) * Math.sin(this.orbitTheta),
          this.currentLookAt.y + this.orbitRadius * Math.cos(this.orbitPhi),
          this.currentLookAt.z + this.orbitRadius * Math.sin(this.orbitPhi) * Math.cos(this.orbitTheta)
        );
      }, { passive: false });
    }

    window.addEventListener('pointermove', (e) => {
      if (!this.isDragging || this.suspended) return;
      const dx = e.clientX - this.prevX;
      const dy = e.clientY - this.prevY;
      this.prevX = e.clientX;
      this.prevY = e.clientY;

      this.orbitTheta -= dx * 0.0055;
      this.orbitPhi = Math.max(0.2, Math.min(1.42, this.orbitPhi - dy * 0.0055));

      this.desiredCamPos.set(
        this.currentLookAt.x + this.orbitRadius * Math.sin(this.orbitPhi) * Math.sin(this.orbitTheta),
        this.currentLookAt.y + this.orbitRadius * Math.cos(this.orbitPhi),
        this.currentLookAt.z + this.orbitRadius * Math.sin(this.orbitPhi) * Math.cos(this.orbitTheta)
      );
    });

    window.addEventListener('pointerup', () => {
      this.isDragging = false;
    });

    window.addEventListener('resize', () => {
      if (!this.renderer || !this.camera) return;
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  setEnabled(flag) {
    this.enabled = flag;
    const bg = document.getElementById('persistent-port-bg');
    const pin = document.getElementById('port-spatial-callout');
    const toggleBtn = document.getElementById('mini-hud-toggle-3d');

    if (flag) {
      document.body.classList.add('immersive-3d-active');
      if (bg) bg.style.display = 'block';
      if (pin) pin.style.display = 'flex';
      if (toggleBtn) toggleBtn.textContent = '3D On';
      if (!this.initialized) this.init();
    } else {
      document.body.classList.remove('immersive-3d-active', 'port-inspect-mode', 'port-panel-expanded');
      this.inspectMode = false;
      if (bg) bg.style.display = 'none';
      if (pin) pin.style.display = 'none';
      if (toggleBtn) toggleBtn.textContent = '3D Off';
      const hud = document.getElementById('port-mini-hud');
      if (hud) hud.style.display = 'none';
    }
  }

  disableImmersiveFallback() {
    this.enabled = false;
    document.body.classList.remove('immersive-3d-active', 'port-inspect-mode', 'port-panel-expanded');
    const bg = document.getElementById('persistent-port-bg');
    const pin = document.getElementById('port-spatial-callout');
    if (bg) bg.style.display = 'none';
    if (pin) pin.style.display = 'none';
  }

  setSuspended(suspend) {
    this.suspended = suspend;
    const bg = document.getElementById('persistent-port-bg');
    const pin = document.getElementById('port-spatial-callout');
    const hud = document.getElementById('port-mini-hud');
    if (suspend) {
      if (bg) bg.style.display = 'none';
      if (pin) pin.style.display = 'none';
      if (hud) hud.style.display = 'none';
    } else if (this.enabled) {
      if (bg) bg.style.display = 'block';
      if (pin) pin.style.display = 'flex';
      if (hud) hud.style.display = 'flex';
      this.lastTime = performance.now();
    }
  }

  focusModule(hash) {
    this.currentHash = hash;

    // If navigating to dedicated 10-section #/port storytelling route, suspend background singleton
    if (hash === '#/port') {
      this.setSuspended(true);
      return;
    }

    if (this.suspended) {
      this.setSuspended(false);
    }

    const ctx = getModuleContext(hash);

    // Apply workspace layout class on #router-view
    const rv = document.getElementById('router-view');
    if (rv) {
      rv.classList.remove('layout-split-right', 'layout-split-left', 'layout-wide-panel', 'route-entering');
      void rv.offsetWidth; // trigger reflow for smooth synchronized entrance
      rv.classList.add(`layout-${ctx.layout}`, 'route-entering');
    }

    // Update HUD labels
    const zoneLabel = document.getElementById('mini-hud-zone');
    if (zoneLabel) zoneLabel.textContent = ctx.badge;
    const calloutText = document.getElementById('port-callout-text');
    if (calloutText) calloutText.textContent = ctx.anchorLabel;

    if (!this.initialized) {
      if (this.enabled) this.init();
      return;
    }

    // Smooth camera & highlight transition
    this.manualOrbit = false;
    this.desiredCamPos.set(...ctx.cameraPos);
    this.desiredTarget.set(...ctx.cameraTarget);
    this.desiredHighlightPos.set(...ctx.highlightPos);
    this.desiredHighlightRadius = ctx.highlightRadius;
    this.desiredHighlightColor.setHex(ctx.highlightColor);
    this.anchorWorldPos.set(...ctx.anchorPos);
    this.anchorLabel = ctx.anchorLabel;
  }

  loop = (now) => {
    this.animFrameId = requestAnimationFrame(this.loop);

    if (!this.initialized || this.suspended || !this.enabled || document.visibilityState === 'hidden') {
      this.lastTime = now;
      return;
    }

    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    if (!this.prefersReducedMotion) {
      this.elapsed += dt;

      // Ocean swell
      const posAttr = this.oceanGeo.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i);
        const vz = posAttr.getZ(i);
        posAttr.setY(i, this.oceanBaseY[i] + Math.sin(vx * 0.12 + this.elapsed * 1.3) * 0.28 + Math.cos(vz * 0.09 + this.elapsed * 1.1) * 0.22);
      }
      posAttr.needsUpdate = true;

      this.ship.update(this.elapsed);
      const st = this.simulation.getStatus();
      if (st.isPlaying) {
        this.trucks.updateAmbient(dt, st.speedMultiplier);
        this.yard.update(dt, this.elapsed, st.speedMultiplier);
      }
      this.simulation.update(dt);

      // Pulse highlight ring gently
      if (this.zoneRing && this.zoneRingMat) {
        const pulse = 1 + Math.sin(this.elapsed * 3.0) * 0.035;
        const currScale = this.zoneRing.scale.x;
        const nextScale = currScale + (this.desiredHighlightRadius * pulse - currScale) * Math.min(1, dt * 4);
        this.zoneRing.scale.setScalar(nextScale);
        this.zoneRing.position.lerp(this.desiredHighlightPos, Math.min(1, dt * 4));
        this.zoneRingMat.color.lerp(this.desiredHighlightColor, Math.min(1, dt * 4));
        this.zoneRingMat.opacity = 0.35 + Math.sin(this.elapsed * 3.0) * 0.15;

        this.zoneLight.position.set(
          this.zoneRing.position.x,
          this.zoneRing.position.y + 16,
          this.zoneRing.position.z
        );
        this.zoneLight.color.lerp(this.desiredHighlightColor, Math.min(1, dt * 4));
      }
    }

    // Smooth camera interpolation across module transitions
    const camLerp = this.prefersReducedMotion ? 1.0 : Math.min(1, dt * 3.8);
    this.camera.position.lerp(this.desiredCamPos, camLerp);
    this.currentLookAt.lerp(this.desiredTarget, camLerp);
    this.camera.lookAt(this.currentLookAt);

    // Project 3D spatial anchor onto screen coordinates
    this.updateSpatialCallout();

    this.renderer.render(this.scene, this.camera);
  };

  updateSpatialCallout() {
    const pin = document.getElementById('port-spatial-callout');
    if (!pin || !this.anchorWorldPos || !this.camera) return;

    const projected = this.anchorWorldPos.clone().project(this.camera);
    if (projected.z > 1 || projected.z < -1) {
      pin.style.opacity = '0';
      return;
    }

    const x = (projected.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-projected.y * 0.5 + 0.5) * window.innerHeight;

    // Keep within safe viewport bounds
    const clampedX = Math.max(80, Math.min(window.innerWidth - 140, x));
    const clampedY = Math.max(84, Math.min(window.innerHeight - 80, y));

    pin.style.opacity = '1';
    pin.style.transform = `translate3d(${clampedX}px, ${clampedY}px, 0) translate(-50%, -100%)`;
  }
}

export const portWorld = new PersistentPortWorld();
