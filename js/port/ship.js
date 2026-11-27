// js/port/ship.js
// Builds a realistic sculpted Container Cargo Vessel (MV GLOBAL TITAN) with hull, bridge, stacks & containers

export const CONTAINER_DIMS = {
  w: 2.5,  // width (X)
  h: 2.6,  // height (Y)
  l: 11.4  // length (Z)
};

export const SHIPPING_COLORS = [
  0x2b4c7e, // Weathered Maritime Blue
  0xa64429, // Faded Rust Orange
  0x245953, // Deep Sea Evergreen
  0xa17229, // Muted Industrial Ochre
  0x475569, // Weathered Slate
  0x7c2d2d, // Oxidized Oxide Red
  0x2c647d  // Faded Ocean Teal
];

export function createContainerMaterialArray(THREE, textures, colorHex) {
  const sideMat = new THREE.MeshStandardMaterial({
    map: textures.corrugatedSide,
    bumpMap: textures.corrugatedBump,
    bumpScale: 0.08,
    color: colorHex,
    roughness: 0.68,
    metalness: 0.28
  });
  const doorMat = new THREE.MeshStandardMaterial({
    map: textures.containerDoor,
    color: colorHex,
    roughness: 0.62,
    metalness: 0.32
  });
  const roofMat = new THREE.MeshStandardMaterial({
    map: textures.corrugatedSide,
    bumpMap: textures.corrugatedBump,
    bumpScale: 0.06,
    color: colorHex,
    roughness: 0.72,
    metalness: 0.25
  });
  // BoxGeometry face order: +X, -X, +Y, -Y, +Z, -Z
  return [sideMat, sideMat, roofMat, roofMat, doorMat, doorMat];
}

export function createContainerMesh(THREE, textures, colorHex) {
  const geo = new THREE.BoxGeometry(CONTAINER_DIMS.w, CONTAINER_DIMS.h, CONTAINER_DIMS.l);
  const mats = createContainerMaterialArray(THREE, textures, colorHex);
  const mesh = new THREE.Mesh(geo, mats);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function buildCargoShip(THREE, textures) {
  const shipGroup = new THREE.Group();
  shipGroup.name = 'CargoShip';
  // Docked alongside quay (quay edge is X = 0). Ship center at X = -16.2, Z = 0
  shipGroup.position.set(-16.2, 0, 0);

  // 1. Sculpted Ship Hull using ExtrudeGeometry
  const hullShape = new THREE.Shape();
  // 2D shape in (x, y) -> rotated so shape X = ship X, shape Y = ship Z
  hullShape.moveTo(-12.2, -52);
  hullShape.quadraticCurveTo(-12.5, -57, -7.5, -58);
  hullShape.lineTo(7.5, -58);
  hullShape.quadraticCurveTo(12.5, -57, 12.2, -52);
  hullShape.lineTo(12.5, 32);
  hullShape.quadraticCurveTo(12.2, 46, 0, 58); // Pointed starboard bow
  hullShape.quadraticCurveTo(-12.2, 46, -12.5, 32); // Pointed port bow
  hullShape.closePath();

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 10.5,
    bevelEnabled: true,
    bevelThickness: 0.35,
    bevelSize: 0.35,
    bevelSegments: 2
  });
  // Rotate so extrusion goes upward (+Y), and shape +Y maps to +Z
  hullGeo.rotateX(-Math.PI / 2);

  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x162235,
    roughness: 0.65,
    metalness: 0.35
  });
  const hullMesh = new THREE.Mesh(hullGeo, hullMat);
  hullMesh.position.y = -2.2;
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  shipGroup.add(hullMesh);

  // Oxide-red lower waterline boot-top band
  const bootGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 3.2,
    bevelEnabled: false
  });
  bootGeo.rotateX(-Math.PI / 2);
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x7f1d1d,
    roughness: 0.7,
    metalness: 0.25
  });
  const bootMesh = new THREE.Mesh(bootGeo, bootMat);
  bootMesh.position.y = -2.25;
  bootMesh.scale.set(1.004, 1, 1.003);
  shipGroup.add(bootMesh);

  // Starboard & Port Nameplates (MV GLOBAL TITAN)
  const plateGeo = new THREE.PlaneGeometry(58, 7.2);
  const plateMat = new THREE.MeshStandardMaterial({
    map: textures.shipHull,
    roughness: 0.6,
    metalness: 0.3
  });
  const stbdPlate = new THREE.Mesh(plateGeo, plateMat);
  stbdPlate.position.set(12.88, 4.7, 2);
  stbdPlate.rotation.y = Math.PI / 2;
  shipGroup.add(stbdPlate);

  const portPlate = new THREE.Mesh(plateGeo, plateMat);
  portPlate.position.set(-12.88, 4.7, 2);
  portPlate.rotation.y = -Math.PI / 2;
  shipGroup.add(portPlate);

  // Bulbous Bow below waterline
  const bulbGeo = new THREE.SphereGeometry(2.4, 18, 14);
  bulbGeo.scale(0.85, 0.9, 2.2);
  const bulbMesh = new THREE.Mesh(bulbGeo, bootMat);
  bulbMesh.position.set(0, -0.5, 57.2);
  shipGroup.add(bulbMesh);

  // Main Deck Surface (Y = 8.65)
  const deckGeo = new THREE.BoxGeometry(23.8, 0.3, 86);
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0x293548,
    roughness: 0.85,
    metalness: 0.15
  });
  const deckMesh = new THREE.Mesh(deckGeo, deckMat);
  deckMesh.position.set(0, 8.65, -8);
  deckMesh.receiveShadow = true;
  shipGroup.add(deckMesh);

  // Raised Forecastle & Breakwater at Bow
  const focsleGeo = new THREE.BoxGeometry(16, 2.2, 12);
  const focsle = new THREE.Mesh(focsleGeo, hullMat);
  focsle.position.set(0, 9.6, 40);
  focsle.castShadow = true;
  shipGroup.add(focsle);

  // Mooring Winches on Bow & Stern
  const winchMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.5, metalness: 0.5 });
  [
    [-4.5, 11.1, 41], [4.5, 11.1, 41],
    [-8.5, 9.2, -53], [8.5, 9.2, -53]
  ].forEach(([wx, wy, wz]) => {
    const winch = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.4, 12), winchMat);
    winch.rotation.z = Math.PI / 2;
    winch.position.set(wx, wy, wz);
    shipGroup.add(winch);
  });

  // 2. Navigation Bridge & Superstructure (Stern Z = -43)
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(0, 8.8, -43);

  const whiteSuperMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.5,
    metalness: 0.15
  });
  const windowSuperMat = new THREE.MeshStandardMaterial({
    map: textures.bridgeWindows,
    roughness: 0.35,
    metalness: 0.3
  });

  // Lower accommodation block (4 decks)
  const block1 = new THREE.Mesh(new THREE.BoxGeometry(20, 10.5, 11), [
    windowSuperMat, windowSuperMat, whiteSuperMat, whiteSuperMat, windowSuperMat, windowSuperMat
  ]);
  block1.position.y = 5.25;
  block1.castShadow = true;
  block1.receiveShadow = true;
  bridgeGroup.add(block1);

  // Upper Navigation Bridge with Cantilevered Bridge Wings
  const bridgeWing = new THREE.Mesh(new THREE.BoxGeometry(26.5, 2.4, 5.2), whiteSuperMat);
  bridgeWing.position.set(0, 11.7, 1.5);
  bridgeWing.castShadow = true;
  bridgeGroup.add(bridgeWing);

  // Dark tinted wrap-around bridge glass band
  const glassBand = new THREE.Mesh(
    new THREE.BoxGeometry(22.5, 1.15, 5.35),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.85 })
  );
  glassBand.position.set(0, 11.9, 1.55);
  bridgeGroup.add(glassBand);

  // Bridge Roof, Radar Mast & Satcom Domes
  const roof = new THREE.Mesh(new THREE.BoxGeometry(20, 0.5, 5.8), whiteSuperMat);
  roof.position.set(0, 13.1, 1.4);
  bridgeGroup.add(roof);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.45, 7.5, 8), whiteSuperMat);
  mast.position.set(0, 16.8, 1.2);
  bridgeGroup.add(mast);

  const radarBar = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.25, 0.35), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
  radarBar.position.set(0, 19.8, 1.2);
  bridgeGroup.add(radarBar);

  [-4.2, 4.2].forEach(dx => {
    const radome = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 12), whiteSuperMat);
    radome.position.set(dx, 14.2, 1.2);
    bridgeGroup.add(radome);
  });

  // Smokestack / Funnel behind bridge
  const funnel = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 7.2, 5.5),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.3 })
  );
  funnel.position.set(0, 11.8, -5.8);
  funnel.castShadow = true;
  bridgeGroup.add(funnel);

  const funnelBand = new THREE.Mesh(
    new THREE.BoxGeometry(4.32, 1.8, 5.62),
    new THREE.MeshStandardMaterial({ color: 0xb84323, roughness: 0.55 })
  );
  funnelBand.position.set(0, 13.4, -5.8);
  bridgeGroup.add(funnelBand);

  // Free-fall Lifeboats on Port & Starboard Davits
  [-11.2, 11.2].forEach(lx => {
    const lifeboat = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 1.3, 4.2),
      new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.45 })
    );
    lifeboat.position.set(lx, 4.2, -1.5);
    lifeboat.castShadow = true;
    bridgeGroup.add(lifeboat);
  });

  // Subtle Waterline Wake / Foam Collar around hull
  const wakeMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(hullShape, { depth: 0.08, bevelEnabled: false }),
    new THREE.MeshBasicMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.22 })
  );
  wakeMesh.geometry.rotateX(-Math.PI / 2);
  wakeMesh.position.y = 0.06;
  wakeMesh.scale.set(1.035, 1, 1.02);
  shipGroup.add(wakeMesh);

  // Navigation Lights (Green Starboard, Red Port)
  const stbdLight = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
  stbdLight.position.set(13.2, 12.6, 2.2);
  bridgeGroup.add(stbdLight);

  const portLight = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  portLight.position.set(-13.2, 12.6, 2.2);
  bridgeGroup.add(portLight);

  shipGroup.add(bridgeGroup);

  // 3. Deck Hatch Covers & Stacked Containers
  const bayZs = [-25.5, -12.8, 0, 12.8, 25.5];
  const rowXs = [-8.5, -5.1, -1.7, 1.7, 5.1, 8.5];

  const hatchMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75, metalness: 0.3 });
  bayZs.forEach(bz => {
    const hatch = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.7, 11.8), hatchMat);
    hatch.position.set(0, 9.1, bz);
    hatch.receiveShadow = true;
    hatch.castShadow = true;
    shipGroup.add(hatch);
  });

  // Static ship containers rendered via InstancedMesh for performance
  // Hero Bay (Z = 0) top slots are reserved as dynamic individual meshes for the Crane Simulation!
  const staticTransforms = [];
  const dynamicTargetSlots = []; // World-relative-to-ship positions for Crane #2 to pick up

  bayZs.forEach((bz, bIdx) => {
    rowXs.forEach((rx, rIdx) => {
      // Vary stack heights realistically (2 to 4 tiers)
      const isHeroBay = (bz === 0);
      const maxTiers = isHeroBay ? 3 : (((bIdx + rIdx) % 3) + 2);

      for (let tier = 0; tier < maxTiers; tier++) {
        const cy = 9.45 + CONTAINER_DIMS.h / 2 + tier * CONTAINER_DIMS.h;
        const colorHex = SHIPPING_COLORS[(bIdx * 7 + rIdx * 3 + tier) % SHIPPING_COLORS.length];

        // Reserve top tier of Hero Bay (Z = 0, middle/starboard rows) for live crane pickup
        if (isHeroBay && tier === 2 && rIdx >= 2 && rIdx <= 5) {
          dynamicTargetSlots.push({
            localPos: new THREE.Vector3(rx, cy, bz),
            colorHex
          });
        } else {
          staticTransforms.push({ x: rx, y: cy, z: bz, colorHex });
        }
      }
    });
  });

  // Create InstancedMesh for all static containers on the ship
  const instGeo = new THREE.BoxGeometry(CONTAINER_DIMS.w, CONTAINER_DIMS.h, CONTAINER_DIMS.l);
  const instMat = new THREE.MeshStandardMaterial({
    map: textures.corrugatedSide,
    bumpMap: textures.corrugatedBump,
    bumpScale: 0.08,
    roughness: 0.68,
    metalness: 0.28
  });
  const shipContainersInst = new THREE.InstancedMesh(instGeo, instMat, staticTransforms.length);
  shipContainersInst.castShadow = true;
  shipContainersInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const tempColor = new THREE.Color();
  staticTransforms.forEach((t, idx) => {
    dummy.position.set(t.x, t.y, t.z);
    dummy.updateMatrix();
    shipContainersInst.setMatrixAt(idx, dummy.matrix);
    tempColor.setHex(t.colorHex);
    shipContainersInst.setColorAt(idx, tempColor);
  });
  shipContainersInst.instanceMatrix.needsUpdate = true;
  if (shipContainersInst.instanceColor) shipContainersInst.instanceColor.needsUpdate = true;
  shipGroup.add(shipContainersInst);

  // Create individual targetable container meshes for the Crane #2 unloading queue
  const unloadQueue = dynamicTargetSlots.map(slot => {
    const cMesh = createContainerMesh(THREE, textures, slot.colorHex);
    cMesh.position.copy(slot.localPos);
    shipGroup.add(cMesh);
    return {
      mesh: cMesh,
      homeLocalPos: slot.localPos.clone(),
      colorHex: slot.colorHex
    };
  });

  return {
    shipGroup,
    radarBar,
    unloadQueue,
    update(elapsed) {
      // Gentle realistic moored vessel heave & roll
      shipGroup.position.y = Math.sin(elapsed * 0.7) * 0.14;
      shipGroup.rotation.z = Math.sin(elapsed * 0.55) * 0.008;
      // Rotate ship radar
      radarBar.rotation.y = elapsed * 2.2;
    }
  };
}
