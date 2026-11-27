// js/port/textures.js
// Procedural PBR Texture & Bump/Roughness Map Generators for Photorealistic Port Materials

export function createPortTextures(THREE) {
  const textures = [];

  function track(tex) {
    textures.push(tex);
    return tex;
  }

  // 1. Weathered Corrugated Container Side (Albedo + Bump Map)
  function makeCorrugatedSideTextures() {
    const cAlbedo = document.createElement('canvas');
    cAlbedo.width = 512;
    cAlbedo.height = 256;
    const ctx = cAlbedo.getContext('2d');

    const cBump = document.createElement('canvas');
    cBump.width = 512;
    cBump.height = 256;
    const bCtx = cBump.getContext('2d');

    ctx.fillStyle = '#dde3ea';
    ctx.fillRect(0, 0, 512, 256);

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 512, 256);

    // Trapezoidal vertical corrugations
    const ribs = 32;
    const ribW = 512 / ribs;
    for (let i = 0; i < ribs; i++) {
      const x = i * ribW;
      const grad = ctx.createLinearGradient(x, 0, x + ribW, 0);
      grad.addColorStop(0.0, '#c2cbd6');
      grad.addColorStop(0.25, '#eef2f6');
      grad.addColorStop(0.55, '#dde3ea');
      grad.addColorStop(0.85, '#a8b3c2');
      grad.addColorStop(1.0, '#c2cbd6');
      ctx.fillStyle = grad;
      ctx.fillRect(x, 14, ribW, 228);

      // Matching heightmap for bump
      const bGrad = bCtx.createLinearGradient(x, 0, x + ribW, 0);
      bGrad.addColorStop(0.0, '#555555');
      bGrad.addColorStop(0.3, '#e5e5e5');
      bGrad.addColorStop(0.6, '#d0d0d0');
      bGrad.addColorStop(0.9, '#454545');
      bCtx.fillStyle = bGrad;
      bCtx.fillRect(x, 14, ribW, 228);
    }

    // Top & bottom structural side rails
    ctx.fillStyle = '#cfd7e0';
    ctx.fillRect(0, 0, 512, 16);
    ctx.fillRect(0, 240, 512, 16);

    // Subtle dirt accumulation near bottom & top weathering
    const dirtGrad = ctx.createLinearGradient(0, 195, 0, 256);
    dirtGrad.addColorStop(0, 'rgba(45, 38, 30, 0)');
    dirtGrad.addColorStop(1, 'rgba(45, 38, 30, 0.24)');
    ctx.fillStyle = dirtGrad;
    ctx.fillRect(0, 195, 512, 61);

    // Subtle scratches & rust flecks
    for (let s = 0; s < 45; s++) {
      const sx = Math.random() * 480 + 16;
      const sy = Math.random() * 210 + 20;
      ctx.fillStyle = s % 3 === 0 ? 'rgba(120, 53, 15, 0.22)' : 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(sx, sy, 4 + Math.random() * 14, 1.5);
    }

    // ISO Container Identification Numbers & Markings
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('GLBU 492817 4', 368, 42);
    ctx.font = 'bold 11px monospace';
    ctx.fillText('45G1  MAX 30,480 KG', 368, 58);

    const albedo = new THREE.CanvasTexture(cAlbedo);
    albedo.anisotropy = 4;
    const bump = new THREE.CanvasTexture(cBump);
    bump.anisotropy = 4;
    return { albedo: track(albedo), bump: track(bump) };
  }

  // 2. Container End Door Texture (twin doors, hinges, galvanized locking bars, corner castings)
  function makeContainerDoorTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = '#dde3ea';
    ctx.fillRect(16, 18, 108, 220);
    ctx.fillRect(132, 18, 108, 220);

    // Center rubber gasket
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(125, 16, 6, 224);

    // 4 Vertical locking bars
    [52, 92, 164, 204].forEach(rx => {
      ctx.fillStyle = '#64748b';
      ctx.fillRect(rx - 3, 12, 6, 232);
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(rx - 1, 12, 2, 232);
      ctx.fillStyle = '#334155';
      ctx.fillRect(rx - 6, 158, 12, 18);
    });

    // Door hinges on outer edges
    [42, 102, 162, 216].forEach(hy => {
      ctx.fillStyle = '#475569';
      ctx.fillRect(10, hy, 12, 8);
      ctx.fillRect(234, hy, 12, 8);
    });

    // Corner castings
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 18, 18);
    ctx.fillRect(238, 0, 18, 18);
    ctx.fillRect(0, 238, 18, 18);
    ctx.fillRect(238, 238, 18, 18);

    // Safety decal
    ctx.fillStyle = '#b45309';
    ctx.fillRect(150, 74, 34, 16);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    return track(tex);
  }

  // 3. Weathered Ship Hull Texture (Salt-line staining, weld seams, draft marks)
  function makeShipHullTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 1024, 166);

    // Steel plate weld seams
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
    ctx.lineWidth = 1.5;
    for (let y = 24; y < 166; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1024, y);
      ctx.stroke();
    }
    for (let x = 0; x < 1024; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 166);
      ctx.stroke();
    }

    // Subtle rust streaks below scuppers
    for (let rx = 40; rx < 980; rx += 95) {
      const rGrad = ctx.createLinearGradient(rx, 16, rx, 95);
      rGrad.addColorStop(0, 'rgba(124, 45, 18, 0.42)');
      rGrad.addColorStop(1, 'rgba(124, 45, 18, 0)');
      ctx.fillStyle = rGrad;
      ctx.fillRect(rx, 16, 10, 78);
    }

    // White Plimsoll & boot stripe
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 162, 1024, 5);

    // Oxide-red antifouling lower hull
    ctx.fillStyle = '#6b1d1d';
    ctx.fillRect(0, 167, 1024, 89);

    // Saltwater scum line
    const saltGrad = ctx.createLinearGradient(0, 152, 0, 178);
    saltGrad.addColorStop(0, 'rgba(226, 232, 240, 0)');
    saltGrad.addColorStop(0.5, 'rgba(226, 232, 240, 0.16)');
    saltGrad.addColorStop(1, 'rgba(226, 232, 240, 0)');
    ctx.fillStyle = saltGrad;
    ctx.fillRect(0, 152, 1024, 26);

    // Vessel Name
    ctx.fillStyle = '#f1f5f9';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('MV GLOBAL TITAN', 735, 66);
    ctx.font = '13px monospace';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('IMO 9842107  •  MUMBAI', 738, 88);

    // Draft marks
    ctx.font = 'bold 11px monospace';
    ['14M', '12M', '10M', '8M'].forEach((m, idx) => {
      ctx.fillText(m, 962, 118 + idx * 24);
    });

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    return track(tex);
  }

  // 4. Bridge Superstructure Windows
  function makeBridgeWindowsTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(0, 0, 512, 256);

    for (let row = 0; row < 4; row++) {
      const y = 22 + row * 58;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(24, y, 464, 24);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.fillRect(28, y + 3, 456, 18);

      ctx.fillStyle = '#d1d5db';
      for (let x = 24; x < 488; x += 36) {
        ctx.fillRect(x, y, 5, 24);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    return track(tex);
  }

  // 5. Realistic Port Concrete Apron (Albedo + Bump)
  function makeDockSurfaceTextures() {
    const cAlbedo = document.createElement('canvas');
    cAlbedo.width = 1024;
    cAlbedo.height = 1024;
    const ctx = cAlbedo.getContext('2d');

    const cBump = document.createElement('canvas');
    cBump.width = 1024;
    cBump.height = 1024;
    const bCtx = cBump.getContext('2d');

    // Natural weathered coastal concrete gray
    ctx.fillStyle = '#7b8085';
    ctx.fillRect(0, 0, 1024, 1024);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 1024, 1024);

    // Subtle slab tonal variations
    for (let x = 0; x < 1024; x += 128) {
      for (let y = 0; y < 1024; y += 128) {
        const shade = ((x * 7 + y * 13) % 16) - 8;
        ctx.fillStyle = `rgba(${120 + shade}, ${124 + shade}, ${128 + shade}, 0.35)`;
        ctx.fillRect(x + 2, y + 2, 124, 124);
      }
    }

    // Concrete expansion joints
    ctx.strokeStyle = 'rgba(40, 44, 50, 0.45)';
    ctx.lineWidth = 2;
    bCtx.strokeStyle = '#303030';
    bCtx.lineWidth = 3;
    for (let i = 0; i <= 1024; i += 128) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 1024); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(1024, i); ctx.stroke();
      bCtx.beginPath(); bCtx.moveTo(i, 0); bCtx.lineTo(i, 1024); bCtx.stroke();
      bCtx.beginPath(); bCtx.moveTo(0, i); bCtx.lineTo(1024, i); bCtx.stroke();
    }

    // Aggregate speckle & tire wear marks
    for (let i = 0; i < 9000; i++) {
      const px = Math.random() * 1024;
      const py = Math.random() * 1024;
      const dark = i % 2 === 0;
      ctx.fillStyle = dark ? 'rgba(30, 34, 38, 0.12)' : 'rgba(235, 238, 240, 0.12)';
      ctx.fillRect(px, py, 2, 2);
      bCtx.fillStyle = dark ? '#6c6c6c' : '#969696';
      bCtx.fillRect(px, py, 2, 2);
    }

    const albedo = new THREE.CanvasTexture(cAlbedo);
    albedo.wrapS = THREE.RepeatWrapping;
    albedo.wrapT = THREE.RepeatWrapping;
    albedo.repeat.set(8, 8);
    albedo.anisotropy = 4;

    const bump = new THREE.CanvasTexture(cBump);
    bump.wrapS = THREE.RepeatWrapping;
    bump.wrapT = THREE.RepeatWrapping;
    bump.repeat.set(8, 8);
    bump.anisotropy = 4;

    return { albedo: track(albedo), bump: track(bump) };
  }

  // 6. Conveyor Belt Chevron Texture
  function makeConveyorBeltTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#272b30';
    ctx.fillRect(0, 0, 256, 128);

    ctx.strokeStyle = '#4b5563';
    ctx.lineWidth = 6;
    for (let x = -32; x < 288; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 12);
      ctx.lineTo(x + 24, 64);
      ctx.lineTo(x, 116);
      ctx.stroke();
    }

    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(0, 0, 256, 6);
    ctx.fillRect(0, 122, 256, 6);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 1);
    return track(tex);
  }

  // 7. Industrial Ribbed Warehouse Wall Cladding
  function makeWarehouseWallTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#525b66';
    ctx.fillRect(0, 0, 512, 256);

    for (let x = 0; x < 512; x += 16) {
      ctx.fillStyle = x % 32 === 0 ? '#646f7d' : '#454d57';
      ctx.fillRect(x, 0, 8, 256);
    }

    // Muted architectural fascia stripe
    ctx.fillStyle = '#b45309';
    ctx.fillRect(0, 20, 512, 10);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(4, 1);
    return track(tex);
  }

  const corr = makeCorrugatedSideTextures();
  const dock = makeDockSurfaceTextures();

  return {
    corrugatedSide: corr.albedo,
    corrugatedBump: corr.bump,
    containerDoor: makeContainerDoorTexture(),
    shipHull: makeShipHullTexture(),
    bridgeWindows: makeBridgeWindowsTexture(),
    dockSurface: dock.albedo,
    dockBump: dock.bump,
    conveyorBelt: makeConveyorBeltTexture(),
    warehouseWall: makeWarehouseWallTexture(),
    dispose() {
      textures.forEach(t => {
        try { t.dispose(); } catch (e) {}
      });
    }
  };
}
