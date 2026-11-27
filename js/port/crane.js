// js/port/crane.js
// Builds 3 Giant Ship-to-Shore (STS) Container Gantry Cranes with independent trolley, cables & spreader

import { CONTAINER_DIMS } from './ship.js';

export function buildGantryCranes(THREE) {
  const cranesGroup = new THREE.Group();
  cranesGroup.name = 'GantryCranes';

  // Dockside Crane Rails running along Z at X = 3.5 and X = 19.5 (dock Y = 3.0)
  const railMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, metalness: 0.8 });
  [3.5, 19.5].forEach(rx => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 160), railMat);
    rail.position.set(rx, 3.11, 0);
    rail.receiveShadow = true;
    cranesGroup.add(rail);
  });

  const craneOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xb84323, // Weathered International Port Gantry Red-Orange
    roughness: 0.58,
    metalness: 0.35
  });
  const craneDarkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x263140,
    roughness: 0.6,
    metalness: 0.5
  });
  const craneWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xd8dee6,
    roughness: 0.55,
    metalness: 0.2
  });
  const cableMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.3,
    metalness: 0.85
  });

  // Helper to build a steel strut between two 3D points
  function makeStrut(p1, p2, radius, mat) {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const geo = new THREE.CylinderGeometry(radius, radius, len, 8);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(p1).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    mesh.castShadow = true;
    return mesh;
  }

  function createSingleCrane(zPos, isHero) {
    const crane = new THREE.Group();
    crane.position.set(0, 3.0, zPos); // Base on dock Y = 3.0

    const xWater = 3.5;
    const xLand = 19.5;
    const zHalf = 5.4;
    const portalTopY = 28.5;
    const boomY = 29.2;
    const apexY = 42.5;

    // 1. 4 Bogie Wheel Trucks on Rails
    [[xWater, -zHalf], [xWater, zHalf], [xLand, -zHalf], [xLand, zHalf]].forEach(([bx, bz]) => {
      const bogie = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 3.8), craneDarkSteelMat);
      bogie.position.set(bx, 0.55, bz);
      bogie.castShadow = true;
      crane.add(bogie);

      // Bogie wheels
      [-1.3, -0.45, 0.45, 1.3].forEach(wz => {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.5, 10), railMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(bx, 0.32, bz + wz);
        crane.add(wheel);
      });
    });

    // 2. 4 Main Vertical Tapered Portal Legs
    const legGeo = new THREE.BoxGeometry(1.15, portalTopY, 1.15);
    [
      [xWater, -zHalf], [xWater, zHalf],
      [xLand, -zHalf], [xLand, zHalf]
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, craneOrangeMat);
      leg.position.set(lx, portalTopY / 2 + 0.5, lz);
      leg.castShadow = true;
      leg.receiveShadow = true;
      crane.add(leg);
    });

    // Horizontal Sill Beams along Z connecting front/back bogies
    [xWater, xLand].forEach(lx => {
      const sill = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, zHalf * 2 + 1.2), craneOrangeMat);
      sill.position.set(lx, 1.35, 0);
      sill.castShadow = true;
      crane.add(sill);
    });

    // Portal Cross-Beams (high enough at Y=15.5 so trucks pass cleanly underneath!)
    [-zHalf, zHalf].forEach(lz => {
      const tieLow = new THREE.Mesh(new THREE.BoxGeometry(xLand - xWater, 1.0, 0.9), craneOrangeMat);
      tieLow.position.set((xWater + xLand) / 2, 16.0, lz);
      tieLow.castShadow = true;
      crane.add(tieLow);

      const tieHigh = new THREE.Mesh(new THREE.BoxGeometry(xLand - xWater + 1.2, 1.2, 1.1), craneOrangeMat);
      tieHigh.position.set((xWater + xLand) / 2, portalTopY, lz);
      tieHigh.castShadow = true;
      crane.add(tieHigh);

      // Diagonal upper X-trusses between Y=16 and Y=28.5
      crane.add(makeStrut(
        new THREE.Vector3(xWater, 16.2, lz),
        new THREE.Vector3(xLand, portalTopY, lz),
        0.24, craneOrangeMat
      ));
      crane.add(makeStrut(
        new THREE.Vector3(xLand, 16.2, lz),
        new THREE.Vector3(xWater, portalTopY, lz),
        0.24, craneOrangeMat
      ));
    });

    // Side bracing along Z at waterside and landside
    [xWater, xLand].forEach(lx => {
      const sideTie = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, zHalf * 2), craneOrangeMat);
      sideTie.position.set(lx, 16.0, 0);
      crane.add(sideTie);

      crane.add(makeStrut(new THREE.Vector3(lx, 16.2, -zHalf), new THREE.Vector3(lx, portalTopY, zHalf), 0.2, craneOrangeMat));
      crane.add(makeStrut(new THREE.Vector3(lx, 16.2, zHalf), new THREE.Vector3(lx, portalTopY, -zHalf), 0.2, craneOrangeMat));
    });

    // 3. Apex A-Frame Mast & Stay Cables
    [-zHalf, zHalf].forEach(lz => {
      crane.add(makeStrut(new THREE.Vector3(xWater, portalTopY, lz), new THREE.Vector3(xWater + 2.5, apexY, lz), 0.36, craneOrangeMat));
      crane.add(makeStrut(new THREE.Vector3(xLand, portalTopY, lz), new THREE.Vector3(xWater + 2.5, apexY, lz), 0.32, craneOrangeMat));

      // Forestay & Backstay Tension Rods
      crane.add(makeStrut(new THREE.Vector3(xWater + 2.5, apexY, lz), new THREE.Vector3(-27, boomY + 0.5, lz * 0.48), 0.12, cableMat));
      crane.add(makeStrut(new THREE.Vector3(xWater + 2.5, apexY, lz), new THREE.Vector3(-12, boomY + 0.5, lz * 0.48), 0.11, cableMat));
      crane.add(makeStrut(new THREE.Vector3(xWater + 2.5, apexY, lz), new THREE.Vector3(31, boomY + 0.5, lz * 0.48), 0.12, cableMat));
    });

    // Apex Top Crossbeam & Aviation Beacon
    const apexBeam = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, zHalf * 2 + 0.8), craneOrangeMat);
    apexBeam.position.set(xWater + 2.5, apexY, 0);
    crane.add(apexBeam);

    const apexBeacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    apexBeacon.position.set(xWater + 2.5, apexY + 0.8, 0);
    crane.add(apexBeacon);

    // 4. Main Cantilevered Boom Girders (X = -29 to +32)
    const boomLen = 61;
    const boomCenterX = 1.5;
    const railZOffset = 2.6;
    [-railZOffset, railZOffset].forEach(rz => {
      const girder = new THREE.Mesh(new THREE.BoxGeometry(boomLen, 1.5, 0.85), craneOrangeMat);
      girder.position.set(boomCenterX, boomY, rz);
      girder.castShadow = true;
      crane.add(girder);
    });

    // Boom cross-ties & walkway railing
    for (let bx = -27; bx <= 30; bx += 5.5) {
      const cross = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, railZOffset * 2), craneDarkSteelMat);
      cross.position.set(bx, boomY + 0.85, 0);
      crane.add(cross);
    }

    // Machinery House at Backreach
    const machHouse = new THREE.Mesh(new THREE.BoxGeometry(8.5, 3.6, 5.2), craneWhiteMat);
    machHouse.position.set(24, boomY + 2.4, 0);
    machHouse.castShadow = true;
    crane.add(machHouse);

    // 5. Controllable Trolley, Operator Cabin, Dynamic Cables & Spreader
    const trolleyGroup = new THREE.Group();
    const trolleyY = boomY - 0.85;
    trolleyGroup.position.set(isHero ? -11.1 : (-14 + (zPos > 0 ? 4 : -3)), trolleyY, 0);

    // Trolley chassis
    const trolleyFrame = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.7, 5.6), craneDarkSteelMat);
    trolleyFrame.castShadow = true;
    trolleyGroup.add(trolleyFrame);

    // Suspended Operator Cabin (offset on +Z side of trolley)
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 2.2), craneWhiteMat);
    cabin.position.set(0, -1.6, 3.2);
    cabin.castShadow = true;
    trolleyGroup.add(cabin);

    const cabinGlass = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 1.4, 2.3),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.8 })
    );
    cabinGlass.position.set(0, -1.8, 3.2);
    trolleyGroup.add(cabinGlass);

    // 4 Dynamic Hoist Cables (pivot anchored at top so scaling Y extends downward cleanly!)
    const cableGeo = new THREE.CylinderGeometry(0.045, 0.045, 1, 6);
    cableGeo.translate(0, -0.5, 0); // Top is at local Y = 0, bottom at Y = -1
    const cables = [];
    [[-1.0, -2.0], [1.0, -2.0], [-1.0, 2.0], [1.0, 2.0]].forEach(([cx, cz]) => {
      const cMesh = new THREE.Mesh(cableGeo, cableMat);
      cMesh.position.set(cx, -0.35, cz);
      trolleyGroup.add(cMesh);
      cables.push(cMesh);
    });

    // Lifting Spreader Frame
    const spreaderGroup = new THREE.Group();
    const spreaderHeight = 0.65;
    // Spreader local Y relative to trolleyGroup
    const initialSpreaderLocalY = -12.5;
    spreaderGroup.position.set(0, initialSpreaderLocalY, 0);

    const spreaderBeam = new THREE.Mesh(
      new THREE.BoxGeometry(CONTAINER_DIMS.w + 0.35, spreaderHeight, CONTAINER_DIMS.l + 0.3),
      new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.45, metalness: 0.5 })
    );
    spreaderBeam.castShadow = true;
    spreaderGroup.add(spreaderBeam);

    // Corner twist-lock flippers
    [
      [-1.25, -5.6], [1.25, -5.6],
      [-1.25, 5.6], [1.25, 5.6]
    ].forEach(([fx, fz]) => {
      const flipper = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.85, 0.32), craneDarkSteelMat);
      flipper.position.set(fx, -0.25, fz);
      spreaderGroup.add(flipper);
    });

    // Lock Status Beacon on Spreader
    const lockBeaconMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const lockBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), lockBeaconMat);
    lockBeacon.position.set(0, 0.5, 0);
    spreaderGroup.add(lockBeacon);

    // Cargo attachment slot directly below spreader
    const cargoSlot = new THREE.Group();
    cargoSlot.position.set(0, -(spreaderHeight / 2 + CONTAINER_DIMS.h / 2), 0);
    spreaderGroup.add(cargoSlot);

    trolleyGroup.add(spreaderGroup);
    crane.add(trolleyGroup);

    // Helper to keep cables synced to spreader position
    function syncCables() {
      const dist = Math.max(0.5, Math.abs(spreaderGroup.position.y) - 0.1);
      cables.forEach(c => {
        c.scale.y = dist;
      });
    }
    syncCables();

    cranesGroup.add(crane);

    return {
      crane,
      isHero,
      trolleyGroup,
      spreaderGroup,
      cargoSlot,
      lockBeaconMat,
      trolleyWorldY: 3.0 + trolleyY, // 31.35
      setTrolleyWorldX(wx) {
        trolleyGroup.position.x = wx;
      },
      setSpreaderWorldY(wy) {
        spreaderGroup.position.y = wy - (3.0 + trolleyY);
        syncCables();
      },
      getSpreaderWorldY() {
        return (3.0 + trolleyY) + spreaderGroup.position.y;
      },
      setLockStatus(locked) {
        lockBeaconMat.color.setHex(locked ? 0x22c55e : 0xf59e0b);
      }
    };
  }

  // Build 3 Cranes aligned with the ship bays
  const craneBack = createSingleCrane(-25.5, false);
  const heroCrane = createSingleCrane(0, true);
  const craneFront = createSingleCrane(25.5, false);

  return {
    cranesGroup,
    heroCrane,
    allCranes: [craneBack, heroCrane, craneFront]
  };
}
