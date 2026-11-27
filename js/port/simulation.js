// js/port/simulation.js
// Deterministic 8-Stage Cargo Loading State Machine (Ship -> Crane Spreader -> Truck Trailer -> Departure)

import { CONTAINER_DIMS } from './ship.js';

const PHASES = [
  { id: 'APPROACH_SHIP',       label: '1/8 • Aligning Crane Trolley & Incoming Truck', duration: 2.8 },
  { id: 'LOWER_TO_SHIP',       label: '2/8 • Lowering Spreader to Ship Container Bay', duration: 2.2 },
  { id: 'LOCK_CONTAINER',      label: '3/8 • Engaging Twist-Locks on Container',       duration: 0.7 },
  { id: 'LIFT_CLEAR_SHIP',     label: '4/8 • Lifting Container Clear of Vessel Stack', duration: 2.2 },
  { id: 'TROLLEY_TO_TRUCK',    label: '5/8 • Traversing Boom Over Quay Loading Lane',  duration: 3.0 },
  { id: 'LOWER_TO_TRUCK',      label: '6/8 • Lowering Container onto Trailer Bolsters',duration: 2.3 },
  { id: 'RELEASE_ON_TRUCK',    label: '7/8 • Securing Cargo & Retracting Spreader',    duration: 0.8 },
  { id: 'TRUCK_DEPART_CYCLE',  label: '8/8 • Truck Departing & Next Carrier Entering', duration: 3.4 }
];

export function createPortSimulation(THREE, { ship, cranes, trucks }) {
  const heroCrane = cranes.heroCrane;
  const shipGroup = ship.shipGroup;
  const queue = ship.unloadQueue;
  const truckList = trucks.heroTrucks;

  let isPlaying = true;
  let speedMultiplier = 1.0;
  let phaseIndex = 0;
  let phaseTimer = 0;
  let activeContainerIdx = 0;
  let activeTruckIdx = 0;
  let containersMovedCount = 0;

  // Helpers for smooth easing
  function easeInOutCubic(t) {
    const x = Math.max(0, Math.min(1, t));
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  // Current coordinates tracked across transitions
  let currentTrolleyX = -11.1;
  let currentSpreaderY = 24.0;
  const dockLaneX = 11.5;
  const clearanceY = 23.5;

  function resetAll() {
    phaseIndex = 0;
    phaseTimer = 0;
    activeContainerIdx = 0;
    activeTruckIdx = 0;
    containersMovedCount = 0;

    // Return all dynamic containers cleanly to their home slots on the ship
    queue.forEach(item => {
      shipGroup.add(item.mesh);
      item.mesh.position.copy(item.homeLocalPos);
      item.mesh.rotation.set(0, 0, 0);
    });

    // Reset trucks
    truckList[0].truckGroup.position.set(dockLaneX, 3.0, -58);
    truckList[1].truckGroup.position.set(dockLaneX, 3.0, -95);

    // Reset hero crane
    const firstSlotX = shipGroup.position.x + queue[0].homeLocalPos.x;
    currentTrolleyX = firstSlotX;
    currentSpreaderY = clearanceY;
    heroCrane.setTrolleyWorldX(currentTrolleyX);
    heroCrane.setSpreaderWorldY(currentSpreaderY);
    heroCrane.setLockStatus(false);
  }

  resetAll();

  function getActiveItem() {
    return queue[activeContainerIdx % queue.length];
  }

  function getActiveTruck() {
    return truckList[activeTruckIdx % truckList.length];
  }

  function getIdleTruck() {
    return truckList[(activeTruckIdx + 1) % truckList.length];
  }

  function enterPhase(nextIdx) {
    phaseIndex = nextIdx;
    phaseTimer = 0;

    const item = getActiveItem();
    const truck = getActiveTruck();
    const idleTruck = getIdleTruck();

    if (nextIdx === 0) {
      // Starting a new container cycle: ensure container is on ship
      shipGroup.add(item.mesh);
      item.mesh.position.copy(item.homeLocalPos);
      item.mesh.rotation.set(0, 0, 0);
      heroCrane.setLockStatus(false);
    } else if (nextIdx === 2) {
      // LOCK_CONTAINER: attach container cleanly to crane spreader slot
      heroCrane.setLockStatus(true);
      heroCrane.cargoSlot.add(item.mesh);
      item.mesh.position.set(0, 0, 0);
      item.mesh.rotation.set(0, 0, 0);
    } else if (nextIdx === 6) {
      // RELEASE_ON_TRUCK: transfer container from spreader to truck trailer bed
      heroCrane.setLockStatus(false);
      truck.cargoSlot.add(item.mesh);
      item.mesh.position.set(0, 0, 0);
      item.mesh.rotation.set(0, 0, 0);
      containersMovedCount++;
    } else if (nextIdx === 7) {
      // TRUCK_DEPART_CYCLE: position idle empty truck to start approaching
      idleTruck.truckGroup.position.set(dockLaneX, 3.0, -78);
    }
  }

  function update(dt) {
    if (!isPlaying || queue.length === 0) return;

    const effDt = Math.min(dt, 0.05) * speedMultiplier;
    const phase = PHASES[phaseIndex];
    phaseTimer += effDt;
    const rawT = Math.min(1, phaseTimer / phase.duration);
    const t = easeInOutCubic(rawT);

    const item = getActiveItem();
    const truck = getActiveTruck();
    const idleTruck = getIdleTruck();

    const targetShipWorldX = shipGroup.position.x + item.homeLocalPos.x;
    const shipContainerTopY = shipGroup.position.y + item.homeLocalPos.y + CONTAINER_DIMS.h / 2 + 0.33;
    const truckSpreaderReleaseY = truck.getContainerTargetWorldY() + CONTAINER_DIMS.h / 2 + 0.33;

    switch (phase.id) {
      case 'APPROACH_SHIP': {
        currentTrolleyX = lerp(currentTrolleyX, targetShipWorldX, Math.min(1, effDt * 3.5));
        heroCrane.setTrolleyWorldX(currentTrolleyX);
        heroCrane.setSpreaderWorldY(clearanceY);

        // Active truck approaches loading bay Z = 0
        const prevZ = truck.truckGroup.position.z;
        const nextZ = lerp(-58, 0, t);
        truck.truckGroup.position.z = nextZ;
        truck.rotateWheels(nextZ - prevZ);
        break;
      }

      case 'LOWER_TO_SHIP': {
        heroCrane.setTrolleyWorldX(targetShipWorldX);
        currentSpreaderY = lerp(clearanceY, shipContainerTopY, t);
        heroCrane.setSpreaderWorldY(currentSpreaderY);
        truck.truckGroup.position.z = 0; // Stationary & aligned
        break;
      }

      case 'LOCK_CONTAINER': {
        heroCrane.setTrolleyWorldX(targetShipWorldX);
        heroCrane.setSpreaderWorldY(shipContainerTopY);
        break;
      }

      case 'LIFT_CLEAR_SHIP': {
        heroCrane.setTrolleyWorldX(targetShipWorldX);
        currentSpreaderY = lerp(shipContainerTopY, clearanceY, t);
        heroCrane.setSpreaderWorldY(currentSpreaderY);
        break;
      }

      case 'TROLLEY_TO_TRUCK': {
        currentTrolleyX = lerp(targetShipWorldX, dockLaneX, t);
        heroCrane.setTrolleyWorldX(currentTrolleyX);
        heroCrane.setSpreaderWorldY(clearanceY);
        break;
      }

      case 'LOWER_TO_TRUCK': {
        heroCrane.setTrolleyWorldX(dockLaneX);
        currentSpreaderY = lerp(clearanceY, truckSpreaderReleaseY, t);
        heroCrane.setSpreaderWorldY(currentSpreaderY);
        break;
      }

      case 'RELEASE_ON_TRUCK': {
        heroCrane.setTrolleyWorldX(dockLaneX);
        currentSpreaderY = lerp(truckSpreaderReleaseY, clearanceY, t);
        heroCrane.setSpreaderWorldY(currentSpreaderY);
        break;
      }

      case 'TRUCK_DEPART_CYCLE': {
        // Spreader stays high; trolley starts gliding back toward ship
        heroCrane.setSpreaderWorldY(clearanceY);
        const nextSlot = queue[(activeContainerIdx + 1) % queue.length];
        const nextShipX = shipGroup.position.x + nextSlot.homeLocalPos.x;
        currentTrolleyX = lerp(dockLaneX, nextShipX, t);
        heroCrane.setTrolleyWorldX(currentTrolleyX);

        // Loaded truck drives away along +Z (0 -> +78)
        const prevZ = truck.truckGroup.position.z;
        const nextZ = lerp(0, 78, t);
        truck.truckGroup.position.z = nextZ;
        truck.rotateWheels(nextZ - prevZ);

        // Next empty truck advances from -78 to -58
        const prevIdleZ = idleTruck.truckGroup.position.z;
        const nextIdleZ = lerp(-78, -58, t);
        idleTruck.truckGroup.position.z = nextIdleZ;
        idleTruck.rotateWheels(nextIdleZ - prevIdleZ);
        break;
      }
    }

    // Advance phase when complete
    if (rawT >= 1) {
      if (phaseIndex < PHASES.length - 1) {
        enterPhase(phaseIndex + 1);
      } else {
        // Complete cycle: return departing container back to ship pool cleanly once off-screen, advance indices
        const finishedItem = getActiveItem();
        shipGroup.add(finishedItem.mesh);
        finishedItem.mesh.position.copy(finishedItem.homeLocalPos);
        finishedItem.mesh.rotation.set(0, 0, 0);

        activeContainerIdx = (activeContainerIdx + 1) % queue.length;
        activeTruckIdx = (activeTruckIdx + 1) % truckList.length;
        enterPhase(0);
      }
    }
  }

  return {
    update,
    play() { isPlaying = true; },
    pause() { isPlaying = false; },
    resume() { isPlaying = true; },
    restart() {
      isPlaying = true;
      resetAll();
    },
    setSpeed(mult) {
      speedMultiplier = mult;
    },
    getStatus() {
      const totalCycleProgress = ((phaseIndex + (phaseTimer / PHASES[phaseIndex].duration)) / PHASES.length) * 100;
      return {
        isPlaying,
        speedMultiplier,
        phaseId: PHASES[phaseIndex].id,
        phaseLabel: PHASES[phaseIndex].label,
        progressPercent: Math.min(100, Math.round(totalCycleProgress)),
        containersMoved: containersMovedCount,
        activeTruck: (activeTruckIdx % 2 === 0) ? 'TRK-MH01-4092' : 'TRK-MH04-8815'
      };
    }
  };
}
