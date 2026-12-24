export function applyShotPreset(state, shotName) {
  if (!shotName) return;

  if (shotName === 'cover') {
    state.timeOfDay = 0.24;
    state.coins = 45;
    state.player.inVehicle = false;
    state.player.x = 840;
    state.player.y = 2720;
    state.player.facing = 2.42;
    state.vehicle.x = 895;
    state.vehicle.y = 2660;
    state.vehicle.heading = -2.45;
    state.vehicle.speed = 0;
    state.quests.activeIndex = 0;
    state.quests.discoveries[0].found = true;
    state.camera.x = 875;
    state.camera.y = 2825;
    state.mapOpen = false;
    return;
  }

  if (shotName === 'map') {
    state.timeOfDay = 0.45;
    state.coins = 110;
    state.player.inVehicle = true;
    state.player.x = 1340;
    state.player.y = 1545;
    state.player.facing = 0.25;
    state.vehicle.x = 1340;
    state.vehicle.y = 1545;
    state.vehicle.heading = 0.25;
    state.vehicle.turboUnlocked = true;
    state.quests.activeIndex = 2;
    state.quests.discoveries[0].found = true;
    state.quests.discoveries[1].found = true;
    state.quests.discoveries[2].found = true;
    state.camera.x = 1340;
    state.camera.y = 1545;
    state.mapOpen = true;
    return;
  }

  if (shotName === 'bridge') {
    state.timeOfDay = 0.72;
    state.coins = 130;
    state.player.inVehicle = true;
    state.vehicle.turboUnlocked = true;
    state.vehicle.x = 2345;
    state.vehicle.y = 1752;
    state.vehicle.heading = 0.04;
    state.vehicle.speed = 390;
    state.player.x = state.vehicle.x;
    state.player.y = state.vehicle.y;
    state.player.facing = state.vehicle.heading;
    state.player.speed = 390;
    state.quests.activeIndex = 2;
    state.quests.discoveries[0].found = true;
    state.quests.discoveries[1].found = true;
    state.camera.x = 2475;
    state.camera.y = 1758;
    state.mapOpen = false;
    // Pre-seed tire dust puffs so motion on the bridge reads immediately
    for (let i = 1; i <= 5; i++) {
      state.particles.push({
        x: state.vehicle.x - i * 16,
        y: state.vehicle.y + (i % 2 === 0 ? 4 : -4),
        vx: -20,
        vy: 0,
        size: 6,
        life: 0.42 - i * 0.05,
        maxLife: 0.45,
        color: 'rgba(251, 191, 36, 0.72)',
      });
    }
    return;
  }

  if (shotName === 'summit') {
    state.timeOfDay = 0.85;
    state.coins = 285;
    state.world.gate.unlocked = true;
    state.vehicle.turboUnlocked = true;
    state.quests.activeIndex = 3;
    state.quests.completedAll = true;
    state.summitReached = true;
    state.quests.discoveries.forEach((d, idx) => {
      if (idx < 5) d.found = true;
    });
    state.player.inVehicle = false;
    state.player.x = 3920;
    state.player.y = 708;
    state.player.facing = -1.55;
    state.vehicle.x = 3825;
    state.vehicle.y = 745;
    state.vehicle.heading = -0.8;
    state.vehicle.speed = 0;
    state.camera.x = 3920;
    state.camera.y = 685;
    state.mapOpen = false;
  }
}
