// js/port/trucks.js
// Builds detailed Semi-Truck + 40ft Container Trailer units with rotating wheels & deterministic road paths

import { CONTAINER_DIMS } from './ship.js';

export function createDetailedTruck(THREE, cabColorHex = 0xea580c) {
  const truckGroup = new THREE.Group();
  const wheels = [];

  const darkChassisMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.55 });
  const cabMat = new THREE.MeshStandardMaterial({ color: cabColorHex, roughness: 0.4, metalness: 0.35 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.85 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.85 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85, metalness: 0.1 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.75 });
  const headlightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const taillightMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  // Helper to create dual-wheel assembly rotating around X axis
  function addAxle(zPos, radius = 0.52) {
    const axleGroup = new THREE.Group();
    axleGroup.position.set(0, radius, zPos);

    [-1.08, 1.08].forEach(xSide => {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.42, 16), tireMat);
      tire.rotation.z = Math.PI / 2;
      tire.position.x = xSide;
      tire.castShadow = true;
      axleGroup.add(tire);

      const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.55, radius * 0.55, 0.44, 10), rimMat);
      rim.rotation.z = Math.PI / 2;
      rim.position.x = xSide;
      axleGroup.add(rim);
    });

    truckGroup.add(axleGroup);
    wheels.push({ mesh: axleGroup, radius });
  }

  // Truck faces +Z. Trailer bed centered around Z = 0 (from Z = -5.9 to Z = +5.9).
  // Tractor cab sits in front from Z = +5.9 to Z = +9.6.

  // 1. 40ft Skeletal Container Trailer Chassis
  const trailerFrame = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.38, 12.0), darkChassisMat);
  trailerFrame.position.set(0, 1.15, 0);
  trailerFrame.castShadow = true;
  trailerFrame.receiveShadow = true;
  truckGroup.add(trailerFrame);

  // Corner twist-lock bolsters on trailer
  [-5.6, 5.6].forEach(bz => {
    const bolster = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.2, 0.45), cabMat);
    bolster.position.set(0, 1.38, bz);
    truckGroup.add(bolster);
  });

  // Rear bumper & tail lights
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, 0.2), chromeMat);
  rearBumper.position.set(0, 0.85, -6.05);
  truckGroup.add(rearBumper);

  [-0.95, 0.95].forEach(tx => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), taillightMat);
    tl.position.set(tx, 1.15, -6.05);
    truckGroup.add(tl);
  });

  // 2. Tractor Chassis & Cab (Z = +5.8 to +9.6)
  const tractorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.42, 4.4), darkChassisMat);
  tractorFrame.position.set(0, 0.95, 7.2);
  tractorFrame.castShadow = true;
  truckGroup.add(tractorFrame);

  // Cab main lower body
  const cabBody = new THREE.Mesh(new THREE.BoxGeometry(2.45, 1.85, 2.7), cabMat);
  cabBody.position.set(0, 2.05, 7.85);
  cabBody.castShadow = true;
  truckGroup.add(cabBody);

  // Cab roof fairing / sleeper cap
  const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.72, 2.3), cabMat);
  cabRoof.position.set(0, 3.25, 7.65);
  cabRoof.castShadow = true;
  truckGroup.add(cabRoof);

  // Sloped Aerodynamic Nose / Hood
  const hood = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.15, 1.15), cabMat);
  hood.position.set(0, 1.65, 9.45);
  hood.castShadow = true;
  truckGroup.add(hood);

  // Chrome Front Grille
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.82, 0.12), chromeMat);
  grille.position.set(0, 1.62, 10.02);
  truckGroup.add(grille);

  // Headlights
  [-0.92, 0.92].forEach(hx => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.22, 0.1), headlightMat);
    hl.position.set(hx, 1.45, 10.02);
    truckGroup.add(hl);
  });

  // Windshield & Side Windows
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.85, 0.14), glassMat);
  windshield.position.set(0, 2.65, 9.18);
  windshield.rotation.x = -0.15;
  truckGroup.add(windshield);

  const sideWin = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.72, 1.35), glassMat);
  sideWin.position.set(0, 2.62, 7.95);
  truckGroup.add(sideWin);

  // Side Mirrors
  [-1.36, 1.36].forEach(mx => {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.45, 0.22), darkChassisMat);
    mirror.position.set(mx, 2.55, 8.75);
    truckGroup.add(mirror);
  });

  // Twin Chrome Exhaust Stacks behind cab
  [-0.95, 0.95].forEach(ex => {
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.5, 8), chromeMat);
    stack.position.set(ex, 2.75, 6.4);
    truckGroup.add(stack);
  });

  // 3. 5 Axles (2 rear trailer axles, 2 tractor drive axles, 1 steer axle)
  addAxle(-4.8);
  addAxle(-3.5);
  addAxle(5.6);
  addAxle(6.85);
  addAxle(9.2);

  // 4. Cargo Attachment Slot (centered on trailer bed, Y = 1.45 + half container height)
  const cargoSlot = new THREE.Group();
  cargoSlot.position.set(0, 1.45 + CONTAINER_DIMS.h / 2, 0);
  truckGroup.add(cargoSlot);

  return {
    truckGroup,
    cargoSlot,
    // World Y of container center when loaded on this truck (truck stands on dock Y=3.0)
    getContainerTargetWorldY() {
      return 3.0 + 1.45 + CONTAINER_DIMS.h / 2; // 5.75m
    },
    rotateWheels(distanceDelta) {
      wheels.forEach(w => {
        w.mesh.rotation.x += distanceDelta / w.radius;
      });
    }
  };
}

export function buildPortTrucks(THREE) {
  const trucksGroup = new THREE.Group();
  trucksGroup.name = 'PortTrucks';

  // Two alternating trucks for continuous deterministic loading under Hero Crane #2 (X = 11.5)
  const truckA = createDetailedTruck(THREE, 0xea580c); // Industrial Orange Cab
  const truckB = createDetailedTruck(THREE, 0x1d4ed8); // Fleet Blue Cab

  truckA.truckGroup.position.set(11.5, 3.0, -72);
  truckB.truckGroup.position.set(11.5, 3.0, -105);

  trucksGroup.add(truckA.truckGroup);
  trucksGroup.add(truckB.truckGroup);

  // Plus 1 ambient background truck cruising smoothly on the outer yard road (X = 24.5)
  const ambientTruck = createDetailedTruck(THREE, 0x0f766e);
  ambientTruck.truckGroup.position.set(24.5, 3.0, -50);
  trucksGroup.add(ambientTruck.truckGroup);

  return {
    trucksGroup,
    heroTrucks: [truckA, truckB],
    ambientTruck,
    updateAmbient(dt, speedMult) {
      const dz = 7.5 * dt * speedMult;
      ambientTruck.truckGroup.position.z += dz;
      ambientTruck.rotateWheels(dz);
      if (ambientTruck.truckGroup.position.z > 85) {
        ambientTruck.truckGroup.position.z = -85;
      }
    }
  };
}
