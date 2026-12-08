// js/port/pravahWorld.js
// Single Persistent Continuous 3D Global Trade World (Three.js r128)
// Environments 01-09: Sky & Aircraft -> Cloud Descent -> Ocean & Ship -> Mega Port
// -> Highway Freight -> Off-Road Project Cargo -> Cargo Airport -> Trade Network -> PRAVAH Intelligence

import { createPortTextures } from './textures.js';
import { buildCargoShip } from './ship.js';
import { buildGantryCranes } from './crane.js';
import { buildPortTrucks } from './trucks.js';
import { buildYardAndWarehouse } from './yardAndWarehouse.js';
import { createPortSimulation } from './simulation.js';

const THREE_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';

export const ENVIRONMENTS = [
  { id: 'home',         code: 'ENV 01', name: 'Sky & Cargo Aviation',        camPos: [-65, 118, 92],   target: [-45, 112, 12] },
  { id: 'about',        code: 'ENV 02', name: 'Cloud Descent & Horizon',     camPos: [-48, 66, 98],    target: [-24, 24, 10] },
  { id: 'ocean',        code: 'ENV 03', name: 'Ocean & Maritime Shipping',   camPos: [-52, 18, 56],    target: [-16, 10, 0] },
  { id: 'port',         code: 'ENV 04', name: 'International Mega Port',     camPos: [34, 26, 48],     target: [14, 10, 0] },
  { id: 'road',         code: 'ENV 05', name: 'Freight & Highway Network',   camPos: [108, 15, 42],    target: [115, 5, 18] },
  { id: 'project',      code: 'ENV 06', name: 'Off-Road & Project Cargo',    camPos: [172, 17, 14],    target: [178, 5, -22] },
  { id: 'airport',      code: 'ENV 07', name: 'Cargo Airport & Runway',      camPos: [232, 24, 34],    target: [255, 6, -15] },
  { id: 'network',      code: 'ENV 08', name: 'Global Trade Corridors',      camPos: [135, 106, 128],  target: [110, 12, -4] },
  { id: 'intelligence', code: 'ENV 09', name: 'PRAVAH Intelligence Core',    camPos: [58, 72, 132],    target: [60, 14, 0] }
];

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
    script.onerror = () => reject(new Error('Failed to load Three.js CDN'));
    document.head.appendChild(script);
  });
}

function isWebGLAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
  } catch {
    return false;
  }
}

// Build realistic commercial cargo aircraft mesh
function buildCargoAircraft(THREE, scale = 1.0) {
  const group = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.25 });
  const navyMat = new THREE.MeshStandardMaterial({ color: 0x061d5e, roughness: 0.35, metalness: 0.3 });
  const cobaltMat = new THREE.MeshStandardMaterial({ color: 0x0038b8, roughness: 0.3, metalness: 0.35 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.78 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.9 });

  // Fuselage cylinder along Z
  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.45, 16, 20), hullMat);
  fuselage.rotation.x = Math.PI / 2;
  fuselage.castShadow = true;
  group.add(fuselage);

  // Nose cone
  const nose = new THREE.Mesh(new THREE.ConeGeometry(1.55, 3.6, 20), hullMat);
  nose.rotation.x = -Math.PI / 2;
  nose.position.z = -9.7;
  group.add(nose);

  // Tail cone
  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(1.45, 4.2, 18), navyMat);
  tailCone.rotation.x = Math.PI / 2;
  tailCone.position.z = 10.1;
  group.add(tailCone);

  // Cockpit visor
  const visor = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.55, 1.3), glassMat);
  visor.position.set(0, 0.75, -8.3);
  group.add(visor);

  // Corporate livery belt
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(1.57, 1.57, 14, 20, 1, true), cobaltMat);
  stripe.rotation.x = Math.PI / 2;
  stripe.scale.set(1, 1, 0.14);
  group.add(stripe);

  // Swept main wings
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.lineTo(10.5, 4.2);
  wingShape.lineTo(10.5, 5.4);
  wingShape.lineTo(0, 3.6);
  wingShape.closePath();

  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.28, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2 });
  wingGeo.rotateX(Math.PI / 2);

  const rightWing = new THREE.Mesh(wingGeo, hullMat);
  rightWing.position.set(0.9, -0.25, -1.6);
  rightWing.castShadow = true;
  group.add(rightWing);

  const leftWing = rightWing.clone();
  leftWing.scale.x = -1;
  leftWing.position.x = -0.9;
  group.add(leftWing);

  // Winglets
  [-1, 1].forEach(side => {
    const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.1, 0.9), navyMat);
    winglet.position.set(side * 11.4, 0.25, 3.1);
    winglet.rotation.z = side * -0.22;
    group.add(winglet);
  });

  // Vertical tail fin
  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0);
  tailShape.lineTo(3.4, 0);
  tailShape.lineTo(4.6, 4.2);
  tailShape.lineTo(2.4, 4.2);
  tailShape.closePath();
  const tailGeo = new THREE.ExtrudeGeometry(tailShape, { depth: 0.24, bevelEnabled: false });
  tailGeo.rotateY(Math.PI / 2);
  const tailFin = new THREE.Mesh(tailGeo, navyMat);
  tailFin.position.set(-0.12, 1.1, 6.2);
  tailFin.castShadow = true;
  group.add(tailFin);

  // Horizontal stabilizers
  [-1, 1].forEach(side => {
    const stab = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.16, 1.4), hullMat);
    stab.position.set(side * 2.2, 0.65, 9.2);
    stab.rotation.y = side * -0.35;
    group.add(stab);
  });

  // Twin Turbofan Engines + Spinning Blades
  const fans = [];
  [-4.6, 4.6].forEach(ex => {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.68, 2.8, 16), steelMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(ex, -0.95, -0.4);
    pod.castShadow = true;
    group.add(pod);

    const cowling = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.12, 10, 20), hullMat);
    cowling.position.set(ex, -0.95, -1.8);
    group.add(cowling);

    const fanHub = new THREE.Group();
    fanHub.position.set(ex, -0.95, -1.72);
    for (let b = 0; b < 6; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 0.04), steelMat);
      blade.rotation.z = (b / 6) * Math.PI;
      fanHub.add(blade);
    }
    fans.push(fanHub);
    group.add(fanHub);
  });

  group.scale.setScalar(scale);
  return {
    group,
    update(dt, elapsed) {
      fans.forEach(f => { f.rotation.z += dt * 16; });
      group.rotation.z = Math.sin(elapsed * 0.65) * 0.035;
    }
  };
}

// Build volumetric-style cloud layers
function buildCloudLayer(THREE) {
  const cloudGroup = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.86
  });
  const sphereGeo = new THREE.SphereGeometry(1, 10, 10);

  for (let i = 0; i < 36; i++) {
    const cluster = new THREE.Group();
    const cx = -110 + (i % 6) * 44 + Math.sin(i * 2.1) * 14;
    const cy = 62 + Math.floor(i / 6) * 8 + (i % 3) * 4;
    const cz = -40 + Math.floor(i / 6) * 28 + Math.cos(i * 1.7) * 16;
    cluster.position.set(cx, cy, cz);

    for (let p = 0; p < 5; p++) {
      const puff = new THREE.Mesh(sphereGeo, mat);
      const sx = 5.5 + (p % 3) * 2.8;
      const sy = 2.6 + (p % 2) * 1.2;
      const sz = 4.8 + (p % 2) * 2.2;
      puff.scale.set(sx, sy, sz);
      puff.position.set((p - 2) * 3.8, (p % 2) * 0.9, Math.sin(p * 1.8) * 2.5);
      cluster.add(puff);
    }
    cluster.userData.speed = 0.7 + (i % 4) * 0.25;
    cloudGroup.add(cluster);
  }

  return {
    group: cloudGroup,
    update(dt) {
      cloudGroup.children.forEach(c => {
        c.position.x += dt * c.userData.speed;
        if (c.position.x > 290) c.position.x = -140;
      });
    }
  };
}

// Build Highway Freight Network (Env 05), Off-Road Project Cargo (Env 06), Airport Runway (Env 07) & Trade Corridors (Env 08)
function buildExtendedLogisticsCorridor(THREE) {
  const root = new THREE.Group();

  // 1. Coastal Freight Highway (x: 65 to 155, z: 18)
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, metalness: 0.08 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
  const terrainMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.95 });
  const gravelMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.96 });

  const landBase = new THREE.Mesh(new THREE.BoxGeometry(245, 2.8, 175), terrainMat);
  landBase.position.set(175, 1.4, 0);
  landBase.receiveShadow = true;
  root.add(landBase);

  const highway = new THREE.Mesh(new THREE.BoxGeometry(92, 0.22, 12), roadMat);
  highway.position.set(106, 2.95, 18);
  highway.receiveShadow = true;
  root.add(highway);

  for (let x = 66; x < 148; x += 6) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.05, 0.22), stripeMat);
    dash.position.set(x, 3.08, 18);
    root.add(dash);
  }

  // Highway moving trucks
  const hwyTrucks = [];
  const cabMat = new THREE.MeshStandardMaterial({ color: 0x0038b8, roughness: 0.35, metalness: 0.4 });
  const trailerMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45, metalness: 0.2 });
  for (let i = 0; i < 4; i++) {
    const tr = new THREE.Group();
    const trailer = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.3, 2.1), trailerMat);
    trailer.position.set(-1.5, 1.5, 0);
    trailer.castShadow = true;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.2, 2.1), cabMat);
    cab.position.set(3.4, 1.4, 0);
    cab.castShadow = true;
    tr.add(trailer, cab);
    const laneZ = i % 2 === 0 ? 15.2 : 20.8;
    const dir = i % 2 === 0 ? 1 : -1;
    tr.rotation.y = dir === 1 ? 0 : Math.PI;
    tr.position.set(70 + i * 22, 3.05, laneZ);
    tr.userData = { dir, speed: 7 + i * 1.4 };
    hwyTrucks.push(tr);
    root.add(tr);
  }

  // 2. Off-Road & Project Cargo Corridor (x: 155 to 210, z: -22)
  const offRoadPad = new THREE.Mesh(new THREE.BoxGeometry(58, 0.35, 24), gravelMat);
  offRoadPad.position.set(178, 2.95, -22);
  offRoadPad.receiveShadow = true;
  root.add(offRoadPad);

  // Oversized heavy-haul low-loader + industrial turbine generator
  const heavyRig = new THREE.Group();
  const flatbed = new THREE.Mesh(new THREE.BoxGeometry(14, 0.8, 3.4), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.5, metalness: 0.5 }));
  flatbed.position.y = 1.0;
  const turbine = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 8.5, 16), new THREE.MeshStandardMaterial({ color: 0x061d5e, roughness: 0.3, metalness: 0.65 }));
  turbine.rotation.z = Math.PI / 2;
  turbine.position.y = 3.0;
  turbine.castShadow = true;
  heavyRig.add(flatbed, turbine);
  heavyRig.position.set(178, 3.1, -22);
  root.add(heavyRig);

  // Dust particles around project cargo
  const dustCount = 80;
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = 158 + Math.random() * 40;
    dustPos[i * 3 + 1] = 3.5 + Math.random() * 4;
    dustPos[i * 3 + 2] = -30 + Math.random() * 16;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustPoints = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xd6d3d1, size: 0.45, transparent: true, opacity: 0.55 }));
  root.add(dustPoints);

  // 3. Cargo Airport Runway & Freighter Apron (x: 215 to 300, z: -15)
  const runway = new THREE.Mesh(new THREE.BoxGeometry(92, 0.25, 16), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 }));
  runway.position.set(255, 2.98, -15);
  runway.receiveShadow = true;
  root.add(runway);

  for (let x = 216; x < 294; x += 6) {
    const rwMark = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.05, 0.35), stripeMat);
    rwMark.position.set(x, 3.12, -15);
    root.add(rwMark);
  }

  // Airport Cargo Terminal Building & ATC Tower
  const terminalMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55, metalness: 0.2 });
  const cargoTerminal = new THREE.Mesh(new THREE.BoxGeometry(30, 8, 16), terminalMat);
  cargoTerminal.position.set(248, 7.0, 8);
  cargoTerminal.castShadow = true;
  root.add(cargoTerminal);

  const atcStem = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.0, 18, 12), terminalMat);
  atcStem.position.set(228, 12, 12);
  const atcCab = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 2.2, 3.2, 8), new THREE.MeshStandardMaterial({ color: 0x061d5e, roughness: 0.2, metalness: 0.8 }));
  atcCab.position.set(228, 22, 12);
  root.add(atcStem, atcCab);

  // Parked / Taxiing Cargo Plane on Runway
  const parkedPlane = buildCargoAircraft(THREE, 0.72);
  parkedPlane.group.position.set(264, 5.1, -15);
  parkedPlane.group.rotation.y = Math.PI / 2;
  root.add(parkedPlane.group);

  // 4. Architectural Global Trade Corridor Arcs (Env 08 overview)
  const arcMat = new THREE.LineBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.65 });
  const makeArc = (from, to, height) => {
    const mid = new THREE.Vector3((from.x + to.x) / 2, height, (from.z + to.z) / 2);
    const curve = new THREE.QuadraticBezierCurve3(from, mid, to);
    const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(36));
    return new THREE.Line(geo, arcMat);
  };
  root.add(makeArc(new THREE.Vector3(-18, 12, 0), new THREE.Vector3(106, 6, 18), 32));
  root.add(makeArc(new THREE.Vector3(106, 6, 18), new THREE.Vector3(255, 6, -15), 42));
  root.add(makeArc(new THREE.Vector3(-45, 95, 12), new THREE.Vector3(255, 10, -15), 118));

  return {
    group: root,
    update(dt, elapsed) {
      hwyTrucks.forEach(tr => {
        tr.position.x += dt * tr.userData.speed * tr.userData.dir;
        if (tr.position.x > 150) tr.position.x = 64;
        if (tr.position.x < 64) tr.position.x = 150;
      });
      heavyRig.position.x = 178 + Math.sin(elapsed * 0.25) * 14;
      dustPoints.rotation.y = Math.sin(elapsed * 0.2) * 0.04;
      parkedPlane.update(dt, elapsed);
    }
  };
}

export class PravahContinuousWorld {
  constructor() {
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.animFrameId = null;
    this.disposed = false;
    this.scrollProgress = 0; // 0.0 -> 1.0 across Environments 01-09
    this.introProgress = 0;  // 0.0 -> 1.0 during initial aviation intro
    this.introActive = false;
    this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  async mount(canvasHost, { onFallback, onEnvChange } = {}) {
    this.disposed = false;

    if (!isWebGLAvailable()) {
      if (onFallback) onFallback('WebGL is disabled or unsupported in this browser. All PRAVAH content and intelligence tools remain active.');
      return false;
    }

    let THREE;
    try {
      THREE = await loadThreeJS();
    } catch (err) {
      if (onFallback) onFallback('3D rendering engine could not load offline. Editorial presentation and workspace access remain active.');
      return false;
    }

    if (this.disposed) return false;

    try {
      const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.5 : 2));
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.0;
      canvasHost.innerHTML = '';
      canvasHost.appendChild(renderer.domElement);
      this.renderer = renderer;

      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0xc7d8ea, 0.00145);
      this.scene = scene;

      // Sky Gradient Dome
      const skyCanvas = document.createElement('canvas');
      skyCanvas.width = 512;
      skyCanvas.height = 256;
      const sCtx = skyCanvas.getContext('2d');
      const skyGrad = sCtx.createLinearGradient(0, 0, 0, 256);
      skyGrad.addColorStop(0.0, '#1e4278');
      skyGrad.addColorStop(0.38, '#6e9ac4');
      skyGrad.addColorStop(0.55, '#dbe8f4');
      skyGrad.addColorStop(1.0, '#8ba0b5');
      sCtx.fillStyle = skyGrad;
      sCtx.fillRect(0, 0, 512, 256);
      const skyTex = new THREE.CanvasTexture(skyCanvas);
      skyTex.mapping = THREE.EquirectangularReflectionMapping;
      skyTex.encoding = THREE.sRGBEncoding;
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromEquirectangular(skyTex).texture;
      scene.background = skyTex;
      pmrem.dispose();

      const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.5, 950);
      this.camera = camera;

      // Sunlight + Hemisphere
      scene.add(new THREE.HemisphereLight(0xdbeafe, 0x64748b, 0.85));
      const sun = new THREE.DirectionalLight(0xfff5e4, 2.1);
      sun.position.set(110, 140, 85);
      sun.castShadow = true;
      sun.shadow.mapSize.width = 2048;
      sun.shadow.mapSize.height = 2048;
      sun.shadow.camera.near = 20;
      sun.shadow.camera.far = 420;
      const d = 140;
      sun.shadow.camera.left = -d;
      sun.shadow.camera.right = d;
      sun.shadow.camera.top = d;
      sun.shadow.camera.bottom = -d;
      sun.shadow.bias = -0.0004;
      scene.add(sun);

      // Ocean Plane
      const oceanGeo = new THREE.PlaneGeometry(520, 520, 44, 44);
      oceanGeo.rotateX(-Math.PI / 2);
      const ocean = new THREE.Mesh(
        oceanGeo,
        new THREE.MeshStandardMaterial({ color: 0x103b57, roughness: 0.16, metalness: 0.68, envMapIntensity: 1.25 })
      );
      ocean.position.set(-190, 0, 0);
      ocean.receiveShadow = true;
      scene.add(ocean);
      const oceanAttr = oceanGeo.attributes.position;
      const oceanBaseY = new Float32Array(oceanAttr.count);
      for (let i = 0; i < oceanAttr.count; i++) oceanBaseY[i] = oceanAttr.getY(i);

      // Build All World Subsystems in the SAME Persistent Scene
      const textures = createPortTextures(THREE);
      const ship = buildCargoShip(THREE, textures);
      const cranes = buildGantryCranes(THREE);
      const trucks = buildPortTrucks(THREE);
      const yard = buildYardAndWarehouse(THREE, textures);
      const simulation = createPortSimulation(THREE, { ship, cranes, trucks });
      const clouds = buildCloudLayer(THREE);
      const aircraft = buildCargoAircraft(THREE, 1.15);
      aircraft.group.position.set(-45, 112, 12);
      const logisticsCorridor = buildExtendedLogisticsCorridor(THREE);

      scene.add(
        ship.shipGroup,
        cranes.cranesGroup,
        trucks.trucksGroup,
        yard.envGroup,
        clouds.group,
        aircraft.group,
        logisticsCorridor.group
      );

      // Build Smooth Catmull-Rom Camera Path & LookAt Path through Env 01..09
      const camCurve = new THREE.CatmullRomCurve3(ENVIRONMENTS.map(e => new THREE.Vector3(...e.camPos)));
      const targetCurve = new THREE.CatmullRomCurve3(ENVIRONMENTS.map(e => new THREE.Vector3(...e.target)));

      const currentCamPos = new THREE.Vector3(...ENVIRONMENTS[0].camPos);
      const currentLookAt = new THREE.Vector3(...ENVIRONMENTS[0].target);
      camera.position.copy(currentCamPos);
      camera.lookAt(currentLookAt);

      const handleResize = () => {
        if (!this.renderer || !this.camera) return;
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
      };
      window.addEventListener('resize', handleResize);

      let lastTime = performance.now();
      let elapsed = 0;
      let lastEnvIndex = 0;
      const desiredCam = new THREE.Vector3();
      const desiredTgt = new THREE.Vector3();

      const animate = (now) => {
        if (this.disposed) return;
        this.animFrameId = requestAnimationFrame(animate);

        if (document.visibilityState === 'hidden') {
          lastTime = now;
          return;
        }

        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        if (!this.prefersReducedMotion) {
          elapsed += dt;

          for (let i = 0; i < oceanAttr.count; i++) {
            const vx = oceanAttr.getX(i);
            const vz = oceanAttr.getZ(i);
            oceanAttr.setY(i, oceanBaseY[i] + Math.sin(vx * 0.11 + elapsed * 1.25) * 0.28 + Math.cos(vz * 0.09 + elapsed * 1.05) * 0.22);
          }
          oceanAttr.needsUpdate = true;

          ship.update(elapsed);
          clouds.update(dt);
          aircraft.update(dt, elapsed);
          aircraft.group.position.y = 112 + Math.sin(elapsed * 0.7) * 1.1;
          trucks.updateAmbient(dt, 1.0);
          yard.update(dt, elapsed, 1.0);
          simulation.update(dt);
          logisticsCorridor.update(dt, elapsed);
        }

        // Camera positioning: blend aviation intro fly-in + continuous scroll spline
        const t = Math.max(0, Math.min(1, this.scrollProgress));
        camCurve.getPointAt(t, desiredCam);
        targetCurve.getPointAt(t, desiredTgt);

        if (this.introActive && t < 0.03) {
          this.introProgress = Math.min(1, this.introProgress + dt * 0.32);
          const sweep = (1 - this.introProgress);
          desiredCam.x -= sweep * 26;
          desiredCam.y += sweep * 9;
          desiredCam.z -= sweep * 32;
          if (this.introProgress >= 1) this.introActive = false;
        }

        const lerpSpeed = this.prefersReducedMotion ? 1.0 : Math.min(1, dt * 4.2);
        currentCamPos.lerp(desiredCam, lerpSpeed);
        currentLookAt.lerp(desiredTgt, lerpSpeed);
        camera.position.copy(currentCamPos);
        camera.lookAt(currentLookAt);

        const envIdx = Math.min(ENVIRONMENTS.length - 1, Math.floor(t * ENVIRONMENTS.length));
        if (envIdx !== lastEnvIndex) {
          lastEnvIndex = envIdx;
          if (onEnvChange) onEnvChange(ENVIRONMENTS[envIdx], envIdx, t);
        }

        renderer.render(scene, camera);
      };

      this.animFrameId = requestAnimationFrame(animate);

      return () => {
        this.disposed = true;
        if (this.animFrameId) cancelAnimationFrame(this.animFrameId);
        window.removeEventListener('resize', handleResize);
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
      };
    } catch (err) {
      if (onFallback) onFallback('3D scene encountered a rendering error. Editorial view remains fully functional.');
      return false;
    }
  }

  setScrollProgress(ratio) {
    this.scrollProgress = Math.max(0, Math.min(1, ratio));
  }

  startIntro() {
    if (this.prefersReducedMotion) return;
    this.introActive = true;
    this.introProgress = 0;
  }

  skipIntro() {
    this.introActive = false;
    this.introProgress = 1;
  }
}

export const pravahWorld = new PravahContinuousWorld();
