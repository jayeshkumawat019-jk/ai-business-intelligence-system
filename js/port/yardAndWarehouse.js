// js/port/yardAndWarehouse.js
// Builds Dock Infrastructure, Organized Container Yard, and Secondary Isometric Logistics Warehouse

import { CONTAINER_DIMS, SHIPPING_COLORS } from './ship.js';

export function buildYardAndWarehouse(THREE, textures) {
  const envGroup = new THREE.Group();
  envGroup.name = 'PortEnvironment';

  // =========================================================================
  // 1. QUAY WALL, DOCK APRON & ROAD MARKINGS
  // =========================================================================
  const dockMat = new THREE.MeshStandardMaterial({
    map: textures.dockSurface,
    bumpMap: textures.dockBump,
    bumpScale: 0.05,
    roughness: 0.9,
    metalness: 0.04
  });

  // Main Concrete Quay & Yard Platform (X = 0..135, Z = -115..115, top Y = 3.0)
  const dockSlab = new THREE.Mesh(new THREE.BoxGeometry(135, 7.0, 230), dockMat);
  dockSlab.position.set(67.5, -0.5, 0);
  dockSlab.receiveShadow = true;
  envGroup.add(dockSlab);

  // Yellow Quay Edge Safety Coping & Rubber Fenders along X = 0
  const hazardMat = new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.65 });
  const quayEdge = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 228), hazardMat);
  quayEdge.position.set(0.25, 3.05, 0);
  envGroup.add(quayEdge);

  const fenderMat = new THREE.MeshStandardMaterial({ color: 0x181c24, roughness: 0.92 });
  const bollardMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55, metalness: 0.55 });
  for (let z = -70; z <= 70; z += 14) {
    const fender = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.4, 2.2), fenderMat);
    fender.position.set(-0.25, 1.9, z);
    envGroup.add(fender);

    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.75, 10), bollardMat);
    bolsterPos(bollard, 1.0, 3.38, z + 3);
    envGroup.add(bollard);
  }
  function bolsterPos(m, x, y, z) { m.position.set(x, y, z); }

  // Asphalt Road Strips (Loading Lane X = 11.5, Passing X = 15.8, Transit X = 24.5, Warehouse X = 74.0)
  const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.94, metalness: 0.02 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 });

  [11.5, 15.8, 24.5, 74.0].forEach(rx => {
    const road = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 220), asphaltMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(rx, 3.015, 0);
    road.receiveShadow = true;
    envGroup.add(road);
  });

  // Loading Bay Target Box directly under Hero Crane #2 (X = 11.5, Z = 0)
  const bayOutline = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 12.6), new THREE.MeshBasicMaterial({
    color: 0xea580c,
    transparent: true,
    opacity: 0.28
  }));
  bayOutline.rotation.x = -Math.PI / 2;
  bayOutline.position.set(11.5, 3.022, 0);
  envGroup.add(bayOutline);

  // Dashed Road Center Stripes
  for (let z = -90; z <= 90; z += 8) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 3.5), stripeMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(24.5, 3.025, z);
    envGroup.add(dash);
  }

  // High-Mast Yard Light Towers
  const mastMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.4 });
  const lampGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
  [[29, -46], [29, 46], [70, -46], [70, 46]].forEach(([tx, tz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.45, 22, 8), mastMat);
    pole.position.set(tx, 14, tz);
    pole.castShadow = true;
    envGroup.add(pole);

    const head = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.7, 1.4), mastMat);
    head.position.set(tx, 25.1, tz);
    envGroup.add(head);

    const lamp = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.25, 1.0), lampGlowMat);
    lamp.position.set(tx, 24.7, tz);
    envGroup.add(lamp);
  });

  // =========================================================================
  // 2. ORGANIZED CONTAINER YARD (X = 32..66, Z = -46..+46)
  // =========================================================================
  const yardTransforms = [];
  const blockXs = [33, 36.4, 39.8, 46.5, 49.9, 53.3, 60.0, 63.4];
  const blockZs = [-38, -24.5, -11, 11, 24.5, 38];

  blockXs.forEach((bx, xi) => {
    blockZs.forEach((bz, zi) => {
      // Deterministic realistic stack heights (1 to 4 tiers)
      const tiers = ((xi * 3 + zi * 5) % 4) + 1;
      for (let t = 0; t < tiers; t++) {
        const cy = 3.0 + CONTAINER_DIMS.h / 2 + t * CONTAINER_DIMS.h;
        const colorHex = SHIPPING_COLORS[(xi * 5 + zi * 2 + t) % SHIPPING_COLORS.length];
        yardTransforms.push({ x: bx, y: cy, z: bz, colorHex });
      }
    });
  });

  const yardGeo = new THREE.BoxGeometry(CONTAINER_DIMS.w, CONTAINER_DIMS.h, CONTAINER_DIMS.l);
  const yardMat = new THREE.MeshStandardMaterial({
    map: textures.corrugatedSide,
    bumpMap: textures.corrugatedBump,
    bumpScale: 0.08,
    roughness: 0.68,
    metalness: 0.28
  });
  const yardInst = new THREE.InstancedMesh(yardGeo, yardMat, yardTransforms.length);
  yardInst.castShadow = true;
  yardInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const tempCol = new THREE.Color();
  yardTransforms.forEach((item, idx) => {
    dummy.position.set(item.x, item.y, item.z);
    dummy.updateMatrix();
    yardInst.setMatrixAt(idx, dummy.matrix);
    tempCol.setHex(item.colorHex);
    yardInst.setColorAt(idx, tempCol);
  });
  yardInst.instanceMatrix.needsUpdate = true;
  if (yardInst.instanceColor) yardInst.instanceColor.needsUpdate = true;
  envGroup.add(yardInst);

  // =========================================================================
  // 3. SECONDARY ISOMETRIC / ELEVATED LOGISTICS WAREHOUSE (X = 78..118)
  // =========================================================================
  const warehouseGroup = new THREE.Group();
  warehouseGroup.name = 'LogisticsWarehouse';
  warehouseGroup.position.set(96, 3.0, 0); // Local Y=0 is dock top Y=3.0

  // Warehouse Concrete Floor Pad (polished industrial epoxy gray)
  const whFloor = new THREE.Mesh(
    new THREE.BoxGeometry(38, 0.25, 58),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7, metalness: 0.15 })
  );
  whFloor.position.set(0, 0.125, 0);
  whFloor.receiveShadow = true;
  warehouseGroup.add(whFloor);

  // Cutaway Warehouse Back & Side Walls (open toward -X so camera sees inside!)
  const wallMat = new THREE.MeshStandardMaterial({
    map: textures.warehouseWall,
    roughness: 0.65,
    metalness: 0.35
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.7,
    metalness: 0.4
  });

  // Back wall (+X side)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 11, 58), wallMat);
  backWall.position.set(18.7, 5.5, 0);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  warehouseGroup.add(backWall);

  // North & South end walls
  [-28.7, 28.7].forEach(wz => {
    const endWall = new THREE.Mesh(new THREE.BoxGeometry(38, 11, 0.6), wallMat);
    endWall.position.set(0, 5.5, wz);
    endWall.castShadow = true;
    warehouseGroup.add(endWall);
  });

  // Partial Front Cutaway Roof (covers back half X = 0..19 so interior racks & forklift stay sunlit & visible)
  const roof = new THREE.Mesh(new THREE.BoxGeometry(20, 0.5, 58.6), roofMat);
  roof.position.set(9, 11.2, 0);
  roof.castShadow = true;
  warehouseGroup.add(roof);

  // Steel Support Columns along cutaway front edge
  const colMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.5, metalness: 0.6 });
  for (let cz = -24; cz <= 24; cz += 12) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.5, 11, 0.5), colMat);
    col.position.set(-0.8, 5.5, cz);
    col.castShadow = true;
    warehouseGroup.add(col);
  }

  // Heavy-Duty Pallet Storage Racks (along back interior X = +8 and X = +14)
  const rackSteelMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.5, metalness: 0.6 });
  const rackBeamMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 });
  const palletMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 });
  const boxMat = new THREE.MeshStandardMaterial({ color: 0xd6b48a, roughness: 0.8 });

  [8, 14].forEach(rx => {
    [-16, -6, 4, 14].forEach(rz => {
      // 4 upright posts
      [[-1.2, -3.5], [1.2, -3.5], [-1.2, 3.5], [1.2, 3.5]].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 7.5, 0.18), rackSteelMat);
        post.position.set(rx + px, 3.75, rz + pz);
        warehouseGroup.add(post);
      });
      // 3 shelf levels with pallets & cargo boxes
      [0.4, 2.8, 5.2].forEach((sy, sIdx) => {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.15, 7.2), rackBeamMat);
        shelf.position.set(rx, sy, rz);
        warehouseGroup.add(shelf);

        // Two pallet loads per shelf
        [-1.8, 1.8].forEach((pz, pIdx) => {
          const pallet = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.22, 1.8), palletMat);
          pallet.position.set(rx, sy + 0.18, rz + pz);
          warehouseGroup.add(pallet);

          const cargo = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.2 + ((sIdx + pIdx) % 2) * 0.4, 1.5), boxMat);
          cargo.position.set(rx, sy + 0.9, rz + pz);
          cargo.castShadow = true;
          warehouseGroup.add(cargo);
        });
      });
    });
  });

  // Animated Conveyor Belt System (X = -15 to +2, Z = -8)
  const convGroup = new THREE.Group();
  convGroup.position.set(-6.5, 1.0, -8);

  const convFrame = new THREE.Mesh(
    new THREE.BoxGeometry(18, 0.35, 1.9),
    new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.4 })
  );
  convFrame.castShadow = true;
  convGroup.add(convFrame);

  // Legs
  for (let lx = -8; lx <= 8; lx += 4) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.9, 1.6), rackSteelMat);
    leg.position.set(lx, -0.5, 0);
    convGroup.add(leg);
  }

  // Moving Belt Top Surface
  const beltSurface = new THREE.Mesh(
    new THREE.PlaneGeometry(17.8, 1.5),
    new THREE.MeshStandardMaterial({ map: textures.conveyorBelt, roughness: 0.7 })
  );
  beltSurface.rotation.x = -Math.PI / 2;
  beltSurface.position.y = 0.19;
  convGroup.add(beltSurface);

  // Packages moving continuously along the conveyor
  const convPackages = [];
  for (let i = 0; i < 6; i++) {
    const pkg = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.85, 1.05),
      i % 2 === 0 ? boxMat : new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5 })
    );
    pkg.castShadow = true;
    pkg.position.set(-8 + i * 3.0, 0.62, 0);
    convGroup.add(pkg);
    convPackages.push(pkg);
  }
  warehouseGroup.add(convGroup);

  // Animated Counterbalance Forklift
  const forklift = new THREE.Group();
  forklift.position.set(-1, 0.25, 4);

  const flBody = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.2, 2.5), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 }));
  flBody.position.set(0, 0.85, 0);
  flBody.castShadow = true;
  forklift.add(flBody);

  const flCab = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.3, 1.4), new THREE.MeshStandardMaterial({ color: 0x1e293b, wireframe: false, roughness: 0.5 }));
  flCab.position.set(0, 2.0, -0.2);
  forklift.add(flCab);

  // Beacon
  const flBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
  flBeacon.position.set(0, 2.75, -0.2);
  forklift.add(flBeacon);

  // Mast
  const flMast = new THREE.Mesh(new THREE.BoxGeometry(1.2, 3.2, 0.25), mastMat);
  flMast.position.set(0, 1.75, 1.35);
  forklift.add(flMast);

  // Movable Tines + Pallet
  const flCarriage = new THREE.Group();
  flCarriage.position.set(0, 0.4, 1.5);
  [-0.38, 0.38].forEach(tx => {
    const tine = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 1.4), mastMat);
    tine.position.set(tx, 0, 0.65);
    flCarriage.add(tine);
  });
  const flPallet = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.16, 1.3), palletMat);
  flPallet.position.set(0, 0.12, 0.7);
  flCarriage.add(flPallet);

  const flCargo = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 1.1), boxMat);
  flCargo.position.set(0, 0.65, 0.7);
  flCargo.castShadow = true;
  flCarriage.add(flCargo);

  forklift.add(flCarriage);

  // Forklift Wheels
  const flWheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
  [[-0.85, 0.9], [0.85, 0.9], [-0.85, -0.9], [0.85, -0.9]].forEach(([wx, wz]) => {
    const fw = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.25, 12), flWheelMat);
    fw.rotation.z = Math.PI / 2;
    fw.position.set(wx, 0.35, wz);
    forklift.add(fw);
  });
  warehouseGroup.add(forklift);

  // Dock Workers (High-Vis Vests & Hard Hats)
  const workers = [];
  const vestMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.6 });
  const helmetMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });

  [[-12, -5], [-2, -10.5], [4, 10]].forEach(([wx, wz]) => {
    const w = new THREE.Group();
    w.position.set(wx, 0.25, wz);
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.85, 0.28), pantsMat);
    legs.position.y = 0.425;
    w.add(legs);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.65, 0.32), vestMat);
    torso.position.y = 1.18;
    torso.castShadow = true;
    w.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), helmetMat);
    head.position.y = 1.68;
    w.add(head);
    warehouseGroup.add(w);
    workers.push(w);
  });

  // Small Delivery Box-Trucks at Warehouse Loading Bays
  [-20, 20].forEach(bz => {
    const van = new THREE.Group();
    van.position.set(-18, 0.25, bz);
    const cargoBox = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.8, 2.4), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 }));
    cargoBox.position.set(1.2, 2.0, 0);
    cargoBox.castShadow = true;
    van.add(cargoBox);
    const vanCab = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.1, 2.3), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 }));
    vanCab.position.set(-3.0, 1.55, 0);
    vanCab.castShadow = true;
    van.add(vanCab);
    [-2.8, 2.4].forEach(ax => {
      [-1.1, 1.1].forEach(az => {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.25, 12), flWheelMat);
        w.rotation.x = Math.PI / 2;
        w.position.set(ax, 0.45, az);
        van.add(w);
      });
    });
    warehouseGroup.add(van);
  });

  envGroup.add(warehouseGroup);

  // =========================================================================
  // 4. PORT OPERATIONS CONTROL TOWER & ADMIN BUILDING (X = 24, Z = -68)
  // =========================================================================
  const towerGroup = new THREE.Group();
  towerGroup.position.set(24, 3.0, -68);

  const concreteWallMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.85, metalness: 0.05 });
  const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.5 });
  const officeGlassMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.08, metalness: 0.92 });

  // Ground & 2nd floor operations wing
  const adminBase = new THREE.Mesh(new THREE.BoxGeometry(12, 7.5, 16), concreteWallMat);
  adminBase.position.set(0, 3.75, 0);
  adminBase.castShadow = true;
  adminBase.receiveShadow = true;
  towerGroup.add(adminBase);

  // 3rd Floor Cantilevered Observation Control Room
  const controlRoom = new THREE.Mesh(new THREE.BoxGeometry(13.5, 3.8, 13.5), darkTrimMat);
  controlRoom.position.set(0, 9.4, 0);
  controlRoom.castShadow = true;
  towerGroup.add(controlRoom);

  const controlGlass = new THREE.Mesh(new THREE.BoxGeometry(13.65, 2.3, 13.65), officeGlassMat);
  controlGlass.position.set(0, 9.6, 0);
  towerGroup.add(controlGlass);

  // Warm interior office glow inside control room
  const interiorLight = new THREE.PointLight(0xfef3c7, 0.7, 22);
  interiorLight.position.set(0, 9.5, 0);
  towerGroup.add(interiorLight);

  // Rooftop Radar & Comms Mast
  const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(14, 0.4, 14), concreteWallMat);
  roofDeck.position.set(0, 11.5, 0);
  towerGroup.add(roofDeck);

  const towerMast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.35, 6.5, 8), mastMat);
  towerMast.position.set(0, 14.8, 0);
  towerGroup.add(towerMast);

  envGroup.add(towerGroup);

  // =========================================================================
  // 5. CONTAINER YARD REACH STACKER (X = 56.5, Z = -18)
  // =========================================================================
  const reachStacker = new THREE.Group();
  reachStacker.position.set(56.5, 3.0, -18);

  const rsBody = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 6.4), new THREE.MeshStandardMaterial({ color: 0xb84323, roughness: 0.55 }));
  rsBody.position.set(0, 1.6, 0);
  rsBody.castShadow = true;
  reachStacker.add(rsBody);

  const rsCab = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.7, 2.0), darkTrimMat);
  rsCab.position.set(0, 2.9, 0.8);
  reachStacker.add(rsCab);

  // Angled telescopic boom
  const rsBoom = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 7.5), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 }));
  rsBoom.position.set(0, 3.8, 1.2);
  rsBoom.rotation.x = -0.52;
  rsBoom.castShadow = true;
  reachStacker.add(rsBoom);

  [[-1.35, 2.2], [1.35, 2.2], [-1.25, -2.2], [1.25, -2.2]].forEach(([wx, wz]) => {
    const rw = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.55, 14), flWheelMat);
    rw.rotation.z = Math.PI / 2;
    rw.position.set(wx, 0.85, wz);
    rw.castShadow = true;
    reachStacker.add(rw);
  });
  envGroup.add(reachStacker);

  // =========================================================================
  // 6. PERIMETER SECURITY FENCE & DISTANT HARBOR FEEDER VESSEL
  // =========================================================================
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.6, metalness: 0.5 });
  for (let z = -96; z <= 96; z += 12) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 6), fenceMat);
    post.position.set(126, 4.3, z);
    envGroup.add(post);
  }
  const fenceRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 192), fenceMat);
  fenceRail.position.set(126, 5.4, 0);
  envGroup.add(fenceRail);

  // Distant Feeder Ship anchored in outer harbor (X = -115, Z = -95) for scale & depth
  const distantShip = new THREE.Group();
  distantShip.position.set(-115, 0, -95);
  distantShip.rotation.y = 0.25;
  const dsHull = new THREE.Mesh(new THREE.BoxGeometry(14, 6.5, 64), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 }));
  dsHull.position.y = 2.5;
  distantShip.add(dsHull);
  const dsBridge = new THREE.Mesh(new THREE.BoxGeometry(12, 8.5, 7), new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.6 }));
  dsBridge.position.set(0, 9.5, -24);
  distantShip.add(dsBridge);
  envGroup.add(distantShip);

  return {
    envGroup,
    update(dt, elapsed, speedMult) {
      const effDt = dt * speedMult;

      // 1. Animate Conveyor Belt UV & Packages
      textures.conveyorBelt.offset.x -= effDt * 0.85;
      convPackages.forEach(pkg => {
        pkg.position.x += effDt * 2.2;
        if (pkg.position.x > 8.4) {
          pkg.position.x = -8.4;
        }
      });

      // 2. Animate Forklift Smooth Patrol Loop (between conveyor end Z=-4 and storage racks Z=+12)
      const cycle = (elapsed * 0.22 * speedMult) % 1; // 0..1 loop
      if (cycle < 0.35) {
        // Drive forward from Z=-4 to Z=+12
        const t = cycle / 0.35;
        forklift.position.set(-1 + Math.sin(t * Math.PI) * 2.2, 0.25, -4 + t * 16);
        forklift.rotation.y = 0;
        flCarriage.position.y = 0.45;
      } else if (cycle < 0.5) {
        // Lift pallet onto rack
        const t = (cycle - 0.35) / 0.15;
        forklift.position.set(-1, 0.25, 12);
        forklift.rotation.y = 0;
        flCarriage.position.y = 0.45 + Math.sin(t * Math.PI) * 1.9;
      } else if (cycle < 0.85) {
        // Reverse / turn back to Z=-4
        const t = (cycle - 0.5) / 0.35;
        forklift.position.set(-1 - Math.sin(t * Math.PI) * 2.2, 0.25, 12 - t * 16);
        forklift.rotation.y = Math.PI;
        flCarriage.position.y = 0.45;
      } else {
        // Pause & pick next pallet near conveyor
        forklift.position.set(-1, 0.25, -4);
        forklift.rotation.y = 0;
        flCarriage.position.y = 0.45;
      }

      // 3. Subtle Dock Worker Motion
      workers.forEach((w, idx) => {
        w.position.y = 0.25 + Math.abs(Math.sin(elapsed * 2.1 + idx)) * 0.04;
        w.rotation.y = Math.sin(elapsed * 0.8 + idx * 2) * 0.35;
      });
    }
  };
}
