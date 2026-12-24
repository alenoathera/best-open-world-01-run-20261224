import { DEFAULT_SEED } from './config.js';
import { attachInputListeners, createInputState, createPlayer, toggleVehicleMount, updatePlayerAndCamera } from './player.js';
import { createQuestManager } from './quests.js';
import { renderFrame } from './render.js';
import { applyShotPreset } from './shots.js';
import { createVehicle } from './vehicle.js';
import { createWorld } from './world.js';

function createAudioSynth() {
  let ctx = null;
  function tone(freq, duration = 0.14, type = 'triangle', gainVal = 0.08) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!ctx) ctx = new AudioCtx();
      if (ctx.state === 'suspended') ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(gainVal, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // Audio playback is optional and never blocks gameplay.
    }
  }
  return {
    chime() {
      tone(523.25, 0.12, 'triangle', 0.08);
      setTimeout(() => tone(659.25, 0.16, 'triangle', 0.08), 80);
    },
    horn() {
      tone(392, 0.11, 'sawtooth', 0.05);
      setTimeout(() => tone(523.25, 0.14, 'sawtooth', 0.05), 90);
    },
    mount() {
      tone(293.66, 0.1, 'sine', 0.07);
    },
  };
}

function showToast(state, text, seconds = 3.2) {
  state.toastText = text;
  state.toastTimer = seconds;
}

function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) {
      particles.splice(i, 1);
    }
  }
}

function collectDom() {
  return {
    worldCanvas: document.getElementById('world-canvas'),
    minimapCanvas: document.getElementById('minimap-canvas'),
    fullmapCanvas: document.getElementById('fullmap-canvas'),
    biome: document.getElementById('hud-biome'),
    coins: document.getElementById('hud-coins'),
    mode: document.getElementById('hud-mode'),
    modePill: document.getElementById('hud-mode-pill'),
    discoveries: document.getElementById('hud-discoveries'),
    meterLabel: document.getElementById('hud-meter-label'),
    meterFill: document.getElementById('hud-meter-fill'),
    speed: document.getElementById('hud-speed'),
    questKicker: document.getElementById('hud-quest-kicker'),
    questTitle: document.getElementById('hud-quest-title'),
    questDist: document.getElementById('hud-quest-dist'),
    questHint: document.getElementById('hud-quest-hint'),
    compass: document.getElementById('hud-compass'),
    timeChip: document.getElementById('hud-time'),
    gateStatus: document.getElementById('hud-gate-status'),
    prompt: document.getElementById('hud-prompt'),
    toast: document.getElementById('hud-toast'),
    summitBanner: document.getElementById('summit-banner'),
    summitSub: document.getElementById('summit-banner-sub'),
    fullMapOverlay: document.getElementById('full-map-overlay'),
    closeMapBtn: document.getElementById('close-map-btn'),
  };
}

function boot() {
  const params = new URLSearchParams(window.location.search);
  const shotName = params.get('shot');
  const seed = Number(params.get('seed')) || DEFAULT_SEED;

  const dom = collectDom();
  const world = createWorld(seed);
  const quests = createQuestManager();
  const player = createPlayer(885, 2675);
  const vehicle = createVehicle(925, 2635, -2.5);

  const state = {
    world,
    quests,
    player,
    vehicle,
    coins: 25,
    mapOpen: false,
    summitReached: false,
    timeSec: 0,
    timeOfDay: 0.24,
    toastText: '',
    toastTimer: 0,
    particles: [],
    pulse: null,
    camera: {
      x: player.x,
      y: player.y,
      viewW: window.innerWidth,
      viewH: window.innerHeight,
    },
  };

  function syncCanvasSize() {
    dom.worldCanvas.width = window.innerWidth;
    dom.worldCanvas.height = window.innerHeight;
    state.camera.viewW = window.innerWidth;
    state.camera.viewH = window.innerHeight;
  }
  syncCanvasSize();
  window.addEventListener('resize', syncCanvasSize);

  const audio = createAudioSynth();
  const input = createInputState();

  attachInputListeners(input, {
    onInteract() {
      const delivery = quests.tryDeliver(state.player.x, state.player.y, state);
      if (delivery) {
        audio.chime();
        const bonus = delivery.completedTask.unlockText
          ? ` — ${delivery.completedTask.unlockText}`
          : '';
        showToast(state, `Delivered to ${delivery.recipient.name}! +${delivery.completedTask.reward} coins${bonus}`, 4.2);
        return;
      }

      const mountResult = toggleVehicleMount(state);
      if (mountResult) {
        audio.mount();
        showToast(state, mountResult === 'mounted' ? 'Mounted Courier Trike' : 'Dismounted on foot', 2.0);
        return;
      }

      const npc = quests.findNearbyNpc(state.player.x, state.player.y);
      if (npc) {
        audio.chime();
        showToast(state, `${npc.name}: "${npc.greeting}"`, 3.6);
      }
    },
    onToggleMap() {
      state.mapOpen = !state.mapOpen;
    },
    onCloseMap() {
      state.mapOpen = false;
    },
    onPulse() {
      audio.horn();
      state.pulse = {
        x: state.player.x,
        y: state.player.y,
        timer: 0.9,
        duration: 0.9,
      };
      const target = quests.getActiveTarget();
      const distMeters = Math.round(Math.hypot(target.x - state.player.x, target.y - state.player.y) * 0.65);
      showToast(state, `Courier Pulse: ${target.name} is ${distMeters}m away`, 2.6);
    },
  });

  dom.closeMapBtn.addEventListener('click', () => {
    state.mapOpen = false;
  });

  if (shotName) {
    applyShotPreset(state, shotName);
    renderFrame(state, dom);
  } else {
    showToast(state, 'Deliver Lantern Oil to Gullpoint Lighthouse. Press [E] near the Trike to ride!', 4.2);
  }

  let lastTime = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    if (!shotName) {
      state.timeSec += dt;
      state.timeOfDay = (state.timeOfDay + dt * 0.004) % 1;
      if (!state.mapOpen) {
        updatePlayerAndCamera(state, input, dt);
      }
      updateParticles(state.particles, dt);

      const newSpots = quests.checkDiscoveries(state.player.x, state.player.y);
      if (newSpots.length > 0) {
        for (const spot of newSpots) {
          state.coins += spot.reward;
          audio.chime();
          showToast(state, `Discovered ${spot.name}! +${spot.reward} coins`, 3.5);
        }
      }
    } else {
      // Gentle idle animation in shot mode without moving preset coordinates
      state.timeSec += dt * 0.4;
    }

    if (state.toastTimer > 0) state.toastTimer = Math.max(0, state.toastTimer - dt);
    if (state.pulse) {
      state.pulse.timer -= dt;
      if (state.pulse.timer <= 0) state.pulse = null;
    }

    renderFrame(state, dom);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
  window.__SUNDRIFT__ = state;
}

boot();
