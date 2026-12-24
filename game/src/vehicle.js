import { TERRAIN_SPEED_FACTOR, VEHICLE_CONFIG } from './config.js';
import { getTerrainAt, resolveWorldCollisions } from './world.js';

export function createVehicle(x, y, heading = 0) {
  return {
    x,
    y,
    heading,
    speed: 0,
    steerAngle: 0,
    radius: VEHICLE_CONFIG.radius,
    turboUnlocked: false,
    drifting: false,
    terrain: 'road',
    dustTimer: 0,
  };
}

export function updateVehicle(vehicle, input, world, dt, particles) {
  const terrain = getTerrainAt(world, vehicle.x, vehicle.y);
  vehicle.terrain = terrain;

  const terrainFactor = TERRAIN_SPEED_FACTOR[terrain] ?? 0.85;
  const maxForward = (vehicle.turboUnlocked ? VEHICLE_CONFIG.turboMaxSpeed : VEHICLE_CONFIG.baseMaxSpeed) * terrainFactor;
  const maxReverse = -VEHICLE_CONFIG.reverseSpeed * terrainFactor;

  const throttle = (input.up ? 1 : 0) - (input.down ? 1 : 0);
  const steerInput = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const handbrake = Boolean(input.shift);

  vehicle.drifting = handbrake && Math.abs(vehicle.speed) > 120;

  if (throttle !== 0) {
    const push = throttle > 0 ? VEHICLE_CONFIG.accel : VEHICLE_CONFIG.accel * 0.78;
    const turboMul = vehicle.turboUnlocked && throttle > 0 ? 1.2 : 1;
    vehicle.speed += throttle * push * turboMul * dt;
  } else {
    const coastDrag = terrain === 'marsh' ? 0.88 : 0.965;
    vehicle.speed *= Math.pow(coastDrag, dt * 60);
  }

  if (handbrake) {
    vehicle.speed *= Math.pow(0.955, dt * 60);
  }

  if (terrain === 'marsh') {
    vehicle.speed *= Math.pow(VEHICLE_CONFIG.marshDrag, dt * 60);
  }

  vehicle.speed = Math.max(maxReverse, Math.min(maxForward, vehicle.speed));
  if (Math.abs(vehicle.speed) < 3 && throttle === 0) {
    vehicle.speed = 0;
  }

  const speedRatio = Math.min(1, Math.abs(vehicle.speed) / 140);
  const steerDir = vehicle.speed >= -5 ? 1 : -1;
  const turnBoost = vehicle.drifting ? VEHICLE_CONFIG.driftTurnBoost : 1;
  vehicle.steerAngle = steerInput * 0.48;
  vehicle.heading += steerInput * VEHICLE_CONFIG.turnRate * turnBoost * speedRatio * steerDir * dt;

  const moveX = Math.cos(vehicle.heading) * vehicle.speed * dt;
  const moveY = Math.sin(vehicle.heading) * vehicle.speed * dt;
  vehicle.x += moveX;
  vehicle.y += moveY;

  resolveWorldCollisions(world, vehicle, vehicle.radius);

  // Spawn terrain-appropriate tire particles
  vehicle.dustTimer -= dt;
  if (Math.abs(vehicle.speed) > 55 && vehicle.dustTimer <= 0) {
    vehicle.dustTimer = vehicle.drifting ? 0.03 : 0.065;
    const rearX = vehicle.x - Math.cos(vehicle.heading) * 20;
    const rearY = vehicle.y - Math.sin(vehicle.heading) * 20;
    const color =
      terrain === 'marsh' ? 'rgba(72, 92, 66, 0.65)' :
      terrain === 'sand' ? 'rgba(222, 198, 148, 0.7)' :
      terrain === 'road' || terrain === 'bridge' ? 'rgba(218, 210, 192, 0.45)' :
      'rgba(146, 122, 86, 0.58)';

    particles.push({
      x: rearX + (Math.random() - 0.5) * 10,
      y: rearY + (Math.random() - 0.5) * 10,
      vx: -Math.cos(vehicle.heading) * 24 + (Math.random() - 0.5) * 22,
      vy: -Math.sin(vehicle.heading) * 24 + (Math.random() - 0.5) * 22,
      size: vehicle.drifting ? 7 : 5,
      life: 0.48,
      maxLife: 0.48,
      color,
    });

    if (vehicle.turboUnlocked && throttle > 0) {
      particles.push({
        x: rearX,
        y: rearY,
        vx: -Math.cos(vehicle.heading) * 55 + (Math.random() - 0.5) * 16,
        vy: -Math.sin(vehicle.heading) * 55 + (Math.random() - 0.5) * 16,
        size: 3.5,
        life: 0.25,
        maxLife: 0.25,
        color: 'rgba(251, 146, 60, 0.85)',
      });
    }
  }
}
