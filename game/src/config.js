export const WORLD_WIDTH = 4800;
export const WORLD_HEIGHT = 3600;
export const DEFAULT_SEED = 7;

export const PLAYER_CONFIG = {
  radius: 14,
  walkSpeed: 195,
  sprintSpeed: 315,
  accel: 12,
  staminaMax: 100,
  staminaDrain: 28,
  staminaRegen: 20,
};

export const VEHICLE_CONFIG = {
  radius: 22,
  baseMaxSpeed: 470,
  turboMaxSpeed: 620,
  accel: 460,
  reverseSpeed: 180,
  turnRate: 3.1,
  driftTurnBoost: 1.35,
  roadGrip: 0.992,
  grassGrip: 0.975,
  trailGrip: 0.982,
  marshDrag: 0.915,
  mountRadius: 72,
};

export const CAMERA_CONFIG = {
  followLerp: 6.5,
  footLookAhead: 46,
  vehicleLookAhead: 125,
};

export const TERRAIN_SPEED_FACTOR = {
  road: 1.08,
  bridge: 1.06,
  trail: 0.92,
  grass: 0.86,
  field: 0.84,
  sand: 0.8,
  forest: 0.72,
  ridge: 0.85,
  marsh: 0.44,
  river: 0.25,
  cliff: 0.1,
};

export const DISTRICT_PALETTES = {
  harbor: {
    name: 'Brineport Harbor',
    ground: '#d6c297',
    accent: '#c2aa78',
    detail: '#8a7a5b',
  },
  market: {
    name: 'Bellcrest Market',
    ground: '#c7bd9f',
    accent: '#b2a684',
    detail: '#7a7262',
  },
  pinewood: {
    name: 'Whispering Pinewood',
    ground: '#5d7c54',
    accent: '#486640',
    detail: '#2d4628',
  },
  marsh: {
    name: 'Mossfen Marsh',
    ground: '#657a5c',
    accent: '#4a6453',
    detail: '#344c44',
  },
  fields: {
    name: 'Amberfield Downs',
    ground: '#b9a85a',
    accent: '#cfbc63',
    detail: '#8a7d39',
  },
  ridge: {
    name: 'Highcrown Ridge',
    ground: '#959184',
    accent: '#7f7c70',
    detail: '#58564f',
  },
};

export const METERS_PER_UNIT = 0.65;
