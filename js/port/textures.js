// js/port/textures.js
// Procedural CanvasTexture generators for realistic industrial materials (zero external image assets)

export function createPortTextures(THREE) {
  const textures = [];

  function track(tex) {
    textures.push(tex);
    return tex;
  }

  // 1. Corrugated Container Side Texture (grayscale/white so vertex/material color tints it cleanly)
  function makeCorrugatedSideTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, 512, 256);

    // Vertical trapezoidal corrugation ribs
    const ribs = 32;
    const ribW = 512 / ribs;
    for (let i = 0; i < ribs; i++) {
      const x = i * ribW;
      const grad = ctx.createLinearGradient(x, 0, x + ribW, 0);
      grad.addColorStop(0.0, '#b8c4d0');
      grad.addColorStop(0.25, '#f1f5f9');
      grad.addColorStop(0.55, '#e2e8f0');
      grad.addColorStop(0.85, '#94a3b8');
      grad.addColorStop(1.0, '#b8c4d0');
      ctx.fillStyle = grad;
      ctx.fillRect(x, 14, ribW, 228);
    }

    // Top & bottom structural side rails
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, 512, 16);
    ctx.fillRect(0, 240, 512, 16);

    // Corner post bands
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0, 0, 14, 256);
    ctx.fillRect(498, 0, 14, 256);

    // ISO stencil & weight markings
    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('45G1  ISO-40FT', 380, 44);
    ctx.font = '11px monospace';
    ctx.fillText('MAX GROSS 30,480 KG', 360, 62);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    return track(tex);
  }

  // 2. Container End Door Texture (twin doors, locking bars, rubber seals)
  function makeContainerDoorTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, 256, 256);

    // Door panel recesses
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(16, 18, 108, 220);
    ctx.fillRect(132, 18, 108, 220);

    // Center rubber gasket seam
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(125, 16, 6, 224);

    // 4 Vertical galvanized locking rods
    const rodXs = [52, 92, 164, 204];
    rodXs.forEach(rx => {
      ctx.fillStyle = '#64748b';
      ctx.fillRect(rx - 3, 12, 6, 232);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(rx - 1, 12, 2, 232);
      // Latch handle
      ctx.fillStyle = '#334155';
      ctx.fillRect(rx - 6, 158, 12, 18);
    });

    // Corner casting steel blocks
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 0, 18, 18);
    ctx.fillRect(238, 0, 18, 18);
    ctx.fillRect(0, 238, 18, 18);
    ctx.fillRect(238, 238, 18, 18);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    return track(tex);
  }

  // 3. Ship Hull Texture (Navy/Charcoal upper hull, Oxide-Red boot-topping, waterline, vessel name)
  function makeShipHullTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    // Upper steel hull
    ctx.fillStyle = '#162032';
    ctx.fillRect(0, 0, 1024, 168);

    // Subtle steel plate weld seams
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (let y = 24; y < 168; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1024, y);
      ctx.stroke();
    }
    for (let x = 0; x < 1024; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 168);
      ctx.stroke();
    }

    // White stripe accent
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 162, 1024, 6);

    // Oxide-red antifouling lower hull
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(0, 168, 1024, 88);

    // Vessel Name & Plimsoll mark
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('MV GLOBAL TITAN', 740, 66);
    ctx.font = '14px monospace';
    ctx.fillStyle = '#fb923c';
    ctx.fillText('IMO 9842107  •  MUMBAI', 744, 90);

    // Draft marks
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 11px monospace';
    ['14M', '12M', '10M', '8M'].forEach((m, idx) => {
      ctx.fillText(m, 960, 120 + idx * 24);
    });

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    return track(tex);
  }

  // 4. Bridge Windows Texture
  function makeBridgeWindowsTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, 512, 256);

    // 4 Deck levels of portholes/windows
    for (let row = 0; row < 4; row++) {
      const y = 22 + row * 58;
      // Dark tinted glass band with mullions
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(24, y, 464, 24);
      ctx.fillStyle = row === 0 ? 'rgba(56, 189, 248, 0.35)' : 'rgba(251, 146, 60, 0.25)';
      ctx.fillRect(28, y + 3, 456, 18);

      // Window mullions
      ctx.fillStyle = '#cbd5e1';
      for (let x = 24; x < 488; x += 36) {
        ctx.fillRect(x, y, 5, 24);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    return track(tex);
  }

  // 5. Dockyard Concrete & Road Markings Texture
  function makeDockSurfaceTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');

    // Dark industrial concrete base
    ctx.fillStyle = '#1e2430';
    ctx.fillRect(0, 0, 1024, 1024);

    // Subtle concrete slab grid
    ctx.strokeStyle = 'rgba(255,255,255,0.035)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 1024; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 1024);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(1024, i);
      ctx.stroke();
    }

    // Subtle speckle grain
    for (let i = 0; i < 4500; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(8, 8);
    tex.anisotropy = 4;
    return track(tex);
  }

  // 6. Conveyor Belt Chevron Texture (scrollable via offset.x)
  function makeConveyorBeltTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#1f2937';
    ctx.fillRect(0, 0, 256, 128);

    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 6;
    for (let x = -32; x < 288; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 12);
      ctx.lineTo(x + 24, 64);
      ctx.lineTo(x, 116);
      ctx.stroke();
    }

    // Yellow safety edge lines
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 0, 256, 6);
    ctx.fillRect(0, 122, 256, 6);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 1);
    return track(tex);
  }

  // 7. Warehouse Ribbed Siding Texture
  function makeWarehouseWallTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#273244';
    ctx.fillRect(0, 0, 512, 256);

    for (let x = 0; x < 512; x += 16) {
      ctx.fillStyle = x % 32 === 0 ? '#334155' : '#1e293b';
      ctx.fillRect(x, 0, 8, 256);
    }

    // Industrial orange accent stripe near roof
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(0, 20, 512, 12);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(4, 1);
    return track(tex);
  }

  return {
    corrugatedSide: makeCorrugatedSideTexture(),
    containerDoor: makeContainerDoorTexture(),
    shipHull: makeShipHullTexture(),
    bridgeWindows: makeBridgeWindowsTexture(),
    dockSurface: makeDockSurfaceTexture(),
    conveyorBelt: makeConveyorBeltTexture(),
    warehouseWall: makeWarehouseWallTexture(),
    dispose() {
      textures.forEach(t => {
        try { t.dispose(); } catch (e) {}
      });
    }
  };
}
