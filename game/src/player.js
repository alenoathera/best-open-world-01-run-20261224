import { CAMERA_CONFIG, PLAYER_CONFIG, TERRAIN_SPEED_FACTOR, VEHICLE_CONFIG } from './config.js';
import { updateVehicle } from './vehicle.js';
import { getTerrainAt, resolveWorldCollisions } from './world.js';

export function createInputState() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    shift: false,
  };
}

export function attachInputListeners(input, actions) {
  const setKey = (code, pressed) => {
    if (code === 'KeyW' || code === 'ArrowUp') input.up = pressed;
    if (code === 'KeyS' || code === 'ArrowDown') input.down = pressed;
    if (code === 'KeyA' || code === 'ArrowLeft') input.left = pressed;
    if (code === 'KeyD' || code === 'ArrowRight') input.right = pressed;
    if (code === 'ShiftLeft' || code === 'ShiftRight') input.shift = pressed;
  };

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    setKey(e.code, true);
    if (e.code === 'KeyE') actions.onInteract();
    if (e.code === 'KeyM') actions.onToggleMap();
    if (e.code === 'KeyR') actions.onPulse();
    if (e.code === 'Escape') actions.onCloseMap();
  });

  window.addEventListener('keyup', (e) => {
    setKey(e.code, false);
  });
}

export function createPlayer(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    facing: -0.4,
    stamina: PLAYER_CONFIG.staminaMax,
    inVehicle: false,
    stepPhase: 0,
    terrain: 'road',
    speed: 0,
  };
}

export function toggleVehicleMount(state) {
  const { player, vehicle, world } = state;
  if (player.inVehicle) {
    player.inVehicle = false;
    const sideAngle = vehicle.heading - Math.PI / 2;
    player.x = vehicle.x + Math.cos(sideAngle) * 34;
    player.y = vehicle.y + Math.sin(sideAngle) * 34;
    player.facing = vehicle.heading;
    player.vx = 0;
    player.vy = 0;
    resolveWorldCollisions(world, player, PLAYER_CONFIG.radius);
    return 'dismounted';
  }

  const dist = Math.hypot(player.x - vehicle.x, player.y - vehicle.y);
  if (dist <= VEHICLE_CONFIG.mountRadius) {
    player.inVehicle = true;
    player.x = vehicle.x;
    player.y = vehicle.y;
    player.facing = vehicle.heading;
    return 'mounted';
  }
  return null;
}

export function updatePlayerAndCamera(state, input, dt) {
  const { player, vehicle, world, camera, particles } = state;

  if (player.inVehicle) {
    updateVehicle(vehicle, input, world, dt, particles);
    player.x = vehicle.x;
    player.y = vehicle.y;
    player.facing = vehicle.heading;
    player.speed = Math.abs(vehicle.speed);
    player.terrain = vehicle.terrain;
    player.stamina = Math.min(PLAYER_CONFIG.staminaMax, player.stamina + PLAYER_CONFIG.staminaRegen * 1.4 * dt);
  } else {
    // Allow idle vehicle to coast to a gentle stop if dismounted while rolling
    if (Math.abs(vehicle.speed) > 1) {
      vehicle.speed *= Math.pow(0.92, dt * 60);
      vehicle.x += Math.cos(vehicle.heading) * vehicle.speed * dt;
      vehicle.y += Math.sin(vehicle.heading) * vehicle.speed * dt;
      resolveWorldCollisions(world, vehicle, vehicle.radius);
    }

    let ix = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    let iy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    const len = Math.hypot(ix, iy);
    if (len > 0) {
      ix /= len;
      iy /= len;
    }

    const terrain = getTerrainAt(world, player.x, player.y);
    player.terrain = terrain;
    const terrainFactor = TERRAIN_SPEED_FACTOR[terrain] ?? 0.85;
    const wantsSprint = input.shift && len > 0 && player.stamina > 4;

    if (wantsSprint) {
      const drainMul = terrain === 'marsh' ? 1.4 : 1;
      player.stamina = Math.max(0, player.stamina - PLAYER_CONFIG.staminaDrain * drainMul * dt);
    } else {
      player.stamina = Math.min(PLAYER_CONFIG.staminaMax, player.stamina + PLAYER_CONFIG.staminaRegen * dt);
    }

    const targetSpeed = (wantsSprint ? PLAYER_CONFIG.sprintSpeed : PLAYER_CONFIG.walkSpeed) * terrainFactor;
    const targetVx = ix * targetSpeed;
    const targetVy = iy * targetSpeed;

    const blend = Math.min(1, PLAYER_CONFIG.accel * dt);
    player.vx += (targetVx - player.vx) * blend;
    player.vy += (targetVy - player.vy) * blend;

    player.x += player.vx * dt;
    player.y += player.vy * dt;
    resolveWorldCollisions(world, player, PLAYER_CONFIG.radius);

    player.speed = Math.hypot(player.vx, player.vy);
    if (player.speed > 18) {
      player.facing = Math.atan2(player.vy, player.vx);
      player.stepPhase += dt * (wantsSprint ? 15 : 10);
    }
  }

  // Smooth look-ahead camera framing
  const lookAhead = player.inVehicle ? CAMERA_CONFIG.vehicleLookAhead : CAMERA_CONFIG.footLookAhead;
  const speedRatio = Math.min(1, player.speed / (player.inVehicle ? 360 : 210));
  const desiredX = player.x + Math.cos(player.facing) * lookAhead * speedRatio;
  const desiredY = player.y + Math.sin(player.facing) * lookAhead * speedRatio;

  const camLerp = Math.min(1, CAMERA_CONFIG.followLerp * dt);
  camera.x += (desiredX - camera.x) * camLerp;
  camera.y += (desiredY - camera.y) * camLerp;

  const halfW = camera.viewW * 0.5;
  const halfH = camera.viewH * 0.5;
  camera.x = Math.max(halfW, Math.min(world.width - halfW, camera.x));
  camera.y = Math.max(halfH, Math.min(world.height - halfH, camera.y));
}
