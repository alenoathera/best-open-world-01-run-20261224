import { DISTRICT_PALETTES, WORLD_HEIGHT, WORLD_WIDTH } from './config.js';

export function createSeededRng(seed) {
  let state = (Number(seed) || 7) >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function riverCenterX(y) {
  return 2350 + Math.sin((y - 300) * 0.0022) * 260;
}

export function riverHalfWidth(y) {
  return 92 + Math.max(0, (y - 2700) * 0.055);
}

export function bayShoreY(x) {
  if (x > 2280) return WORLD_HEIGHT + 200;
  return 3160 + Math.sin(x * 0.0032) * 85 + Math.max(0, (x - 1400) * 0.25);
}

export function distToSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const lenSq = vx * vx + vy * vy;
  if (lenSq === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, (wx * vx + wy * vy) / lenSq));
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
}

export function distToPolyline(px, py, pts) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const d = distToSegment(px, py, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y);
    if (d < best) best = d;
  }
  return best;
}

export function createWorld(seed = 7) {
  const rng = createSeededRng(seed);

  const bridges = [
    {
      id: 'timber-span',
      name: 'Timber Span',
      x: riverCenterX(650),
      y: 650,
      halfLen: 155,
      halfWidth: 46,
      style: 'timber',
    },
    {
      id: 'archstone-bridge',
      name: 'Archstone Bridge',
      x: riverCenterX(1750),
      y: 1750,
      halfLen: 165,
      halfWidth: 54,
      style: 'stone',
    },
    {
      id: 'saltlock-causeway',
      name: 'Saltlock Causeway',
      x: riverCenterX(2850),
      y: 2850,
      halfLen: 175,
      halfWidth: 44,
      style: 'timber',
    },
  ];

  const landmarks = [
    {
      id: 'gullpoint-lighthouse',
      name: 'Gullpoint Lighthouse',
      district: 'harbor',
      kind: 'lighthouse',
      x: 580,
      y: 2940,
      radius: 44,
      elevation: 180,
    },
    {
      id: 'brineport-cranes',
      name: 'Brineport Cranes',
      district: 'harbor',
      kind: 'cranes',
      x: 1160,
      y: 2860,
      radius: 50,
      elevation: 120,
    },
    {
      id: 'bellcrest-clocktower',
      name: 'Bellcrest Clock Tower',
      district: 'market',
      kind: 'clocktower',
      x: 1320,
      y: 1480,
      radius: 46,
      elevation: 160,
    },
    {
      id: 'oakhill-windmill',
      name: 'Oakhill Windmill',
      district: 'fields',
      kind: 'windmill',
      x: 2820,
      y: 1790,
      radius: 48,
      elevation: 150,
    },
    {
      id: 'crownspire-stones',
      name: 'Crownspire Standing Stones',
      district: 'ridge',
      kind: 'stones',
      x: 3920,
      y: 620,
      radius: 75,
      elevation: 200,
    },
  ];

  const roads = [
    {
      id: 'harbor-quay',
      kind: 'road',
      width: 84,
      points: [
        { x: 1160, y: 2860 },
        { x: 1020, y: 2740 },
        { x: 890, y: 2660 },
      ],
    },
    {
      id: 'west-highway',
      kind: 'road',
      width: 92,
      points: [
        { x: 890, y: 2660 },
        { x: 1030, y: 2260 },
        { x: 1190, y: 1840 },
        { x: 1320, y: 1480 },
      ],
    },
    {
      id: 'central-highway',
      kind: 'road',
      width: 94,
      points: [
        { x: 1320, y: 1480 },
        { x: 1690, y: 1640 },
        { x: 2080, y: 1740 },
        { x: bridges[1].x, y: 1750 },
        { x: 2620, y: 1770 },
        { x: 2820, y: 1790 },
        { x: 3320, y: 1640 },
      ],
    },
    {
      id: 'ridge-ascent',
      kind: 'road',
      width: 86,
      points: [
        { x: 3320, y: 1640 },
        { x: 3280, y: 1220 },
        { x: 3560, y: 1040 },
        { x: 3760, y: 860 },
        { x: 3920, y: 620 },
      ],
    },
    {
      id: 'coastal-trail',
      kind: 'trail',
      width: 64,
      points: [
        { x: 890, y: 2660 },
        { x: 740, y: 2810 },
        { x: 580, y: 2940 },
      ],
    },
    {
      id: 'marsh-shortcut',
      kind: 'trail',
      width: 62,
      points: [
        { x: 1160, y: 2860 },
        { x: 1640, y: 2870 },
        { x: bridges[2].x, y: 2850 },
        { x: 2560, y: 2620 },
        { x: 2680, y: 2200 },
        { x: 2820, y: 1790 },
      ],
    },
    {
      id: 'pinewood-shortcut',
      kind: 'trail',
      width: 62,
      points: [
        { x: 1320, y: 1480 },
        { x: 1390, y: 980 },
        { x: 1480, y: 520 },
        { x: 1980, y: 600 },
        { x: bridges[0].x, y: 650 },
        { x: 2940, y: 940 },
        { x: 3280, y: 1220 },
      ],
    },
  ];

  // Highcrown cliff ridge walls flanking the ascent gate at (3280, 1220)
  const ridgeWalls = [
    { ax: 2820, ay: 1280, bx: 3195, by: 1240 },
    { ax: 3365, ay: 1210, bx: 4580, by: 1140 },
    { ax: 2820, ay: 1280, bx: 2920, by: 240 },
  ];

  const gate = {
    x: 3280,
    y: 1220,
    radius: 56,
    unlocked: false,
  };

  const marshPools = [];
  for (let i = 0; i < 16; i++) {
    marshPools.push({
      x: 1660 + rng() * 1050,
      y: 2240 + rng() * 760,
      rx: 48 + rng() * 72,
      ry: 32 + rng() * 50,
      rot: rng() * Math.PI,
    });
  }

  const wheatFields = [
    { x: 2920, y: 2020, w: 420, h: 260 },
    { x: 3440, y: 1920, w: 480, h: 310 },
    { x: 3040, y: 1420, w: 310, h: 210 },
    { x: 3560, y: 1460, w: 430, h: 250 },
  ];

  const buildings = [
    // Brineport Harbor buildings
    { x: 840, y: 2510, w: 92, h: 64, roof: '#8f3f2f', wall: '#e2d4b7', label: 'Post Depot' },
    { x: 1030, y: 2610, w: 84, h: 58, roof: '#3b6478', wall: '#ddd1b8', label: '' },
    { x: 1260, y: 2770, w: 110, h: 68, roof: '#6b4c35', wall: '#cbbba0', label: 'Salt Warehouse' },
    // Bellcrest Market buildings
    { x: 1160, y: 1360, w: 98, h: 72, roof: '#a24634', wall: '#eadbc0', label: 'Guild Hall' },
    { x: 1460, y: 1380, w: 88, h: 66, roof: '#3e6274', wall: '#e6d8be', label: 'Bakery' },
    { x: 1190, y: 1610, w: 92, h: 64, roof: '#7c5539', wall: '#dfd0b5', label: '' },
    { x: 1450, y: 1590, w: 84, h: 62, roof: '#98503a', wall: '#e8d9be', label: '' },
    // Amberfield Downs barn
    { x: 2960, y: 1890, w: 104, h: 68, roof: '#8e3d2e', wall: '#d8c5a1', label: 'Granary' },
  ];

  const piers = [
    { x: 1080, y: 2920, w: 72, h: 250 },
    { x: 1220, y: 2930, w: 58, h: 220 },
    { x: 640, y: 3040, w: 48, h: 170 },
  ];

  const trees = [];
  for (let i = 0; i < 360; i++) {
    const tx = 140 + rng() * (WORLD_WIDTH - 280);
    const ty = 140 + rng() * (WORLD_HEIGHT - 440);
    if (Math.abs(tx - riverCenterX(ty)) < riverHalfWidth(ty) + 55) continue;
    if (ty > bayShoreY(tx) - 65) continue;

    let nearRoad = false;
    for (const r of roads) {
      if (distToPolyline(tx, ty, r.points) < r.width * 0.8 + 26) {
        nearRoad = true;
        break;
      }
    }
    if (nearRoad) continue;

    let nearLandmark = false;
    for (const lm of landmarks) {
      if (Math.hypot(tx - lm.x, ty - lm.y) < lm.radius + 95) {
        nearLandmark = true;
        break;
      }
    }
    if (nearLandmark) continue;

    const district = getDistrictKey(tx, ty);
    const density =
      district === 'pinewood' ? 0.96 :
      district === 'marsh' ? 0.55 :
      district === 'ridge' ? 0.5 :
      district === 'fields' ? 0.25 : 0.35;
    if (rng() > density) continue;

    trees.push({
      x: tx,
      y: ty,
      radius: 17 + rng() * 14,
      kind: district === 'pinewood' || district === 'ridge' ? 'pine' : district === 'marsh' ? 'willow' : 'oak',
      swayOffset: rng() * Math.PI * 2,
    });
  }

  const rocks = [];
  for (let i = 0; i < 95; i++) {
    const rx = 200 + rng() * (WORLD_WIDTH - 400);
    const ry = 180 + rng() * (WORLD_HEIGHT - 500);
    if (Math.abs(rx - riverCenterX(ry)) < riverHalfWidth(ry) + 45) continue;
    const d = getDistrictKey(rx, ry);
    if (d !== 'ridge' && d !== 'harbor' && rng() > 0.22) continue;
    rocks.push({
      x: rx,
      y: ry,
      radius: 10 + rng() * 15,
      shade: 0.78 + rng() * 0.3,
    });
  }

  const world = {
    seed,
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    bridges,
    landmarks,
    roads,
    ridgeWalls,
    gate,
    marshPools,
    wheatFields,
    buildings,
    piers,
    trees,
    rocks,
  };

  return world;
}

export function getDistrictKey(x, y) {
  const rx = riverCenterX(y);
  if (x > Math.max(2860, rx + 260) && y < 1260) return 'ridge';
  if (y < 1120 && x <= Math.max(2860, rx + 260)) return 'pinewood';
  if (x < 1620 && y > 2120) return 'harbor';
  if (x >= 1620 && x < rx + 120 && y > 2120) return 'marsh';
  if (x >= rx && y >= 1260) return 'fields';
  return 'market';
}

export function getDistrictInfo(x, y) {
  return DISTRICT_PALETTES[getDistrictKey(x, y)];
}

export function isOnBridge(world, x, y) {
  for (const b of world.bridges) {
    if (Math.abs(x - b.x) <= b.halfLen && Math.abs(y - b.y) <= b.halfWidth) {
      return b;
    }
  }
  return null;
}

export function isInWater(world, x, y) {
  if (isOnBridge(world, x, y)) return false;
  for (const pier of world.piers) {
    if (x >= pier.x && x <= pier.x + pier.w && y >= pier.y && y <= pier.y + pier.h) {
      return false;
    }
  }
  if (y >= bayShoreY(x)) return true;
  if (Math.abs(x - riverCenterX(y)) <= riverHalfWidth(y)) return true;
  return false;
}

export function getTerrainAt(world, x, y) {
  if (isOnBridge(world, x, y)) return 'bridge';
  if (isInWater(world, x, y)) return 'river';

  for (const r of world.roads) {
    if (distToPolyline(x, y, r.points) <= r.width * 0.52) {
      return r.kind === 'road' ? 'road' : 'trail';
    }
  }

  for (const wall of world.ridgeWalls) {
    if (distToSegment(x, y, wall.ax, wall.ay, wall.bx, wall.by) < 26) {
      return 'cliff';
    }
  }

  const district = getDistrictKey(x, y);
  if (district === 'marsh') return 'marsh';
  if (district === 'harbor') return 'sand';
  if (district === 'pinewood') return 'forest';
  if (district === 'fields') return 'field';
  if (district === 'ridge') return 'ridge';
  return 'grass';
}

export function resolveWorldCollisions(world, entity, radius) {
  entity.x = Math.max(radius + 24, Math.min(world.width - radius - 24, entity.x));
  entity.y = Math.max(radius + 24, Math.min(world.height - radius - 24, entity.y));

  // Keep entities out of river and bay unless on bridge or pier
  if (isInWater(world, entity.x, entity.y)) {
    const shoreY = bayShoreY(entity.x);
    if (entity.y >= shoreY - 4) {
      entity.y = shoreY - radius - 4;
    } else {
      const cx = riverCenterX(entity.y);
      const hw = riverHalfWidth(entity.y);
      entity.x = entity.x < cx ? cx - hw - radius - 2 : cx + hw + radius + 2;
    }
    if ('vx' in entity) {
      entity.vx *= 0.35;
      entity.vy *= 0.35;
    }
    if ('speed' in entity) {
      entity.speed *= 0.35;
    }
  }

  // Ridge cliff walls
  for (const wall of world.ridgeWalls) {
    const d = distToSegment(entity.x, entity.y, wall.ax, wall.ay, wall.bx, wall.by);
    const minDist = radius + 22;
    if (d < minDist) {
      const vx = wall.bx - wall.ax;
      const vy = wall.by - wall.ay;
      const lenSq = vx * vx + vy * vy;
      const t = Math.max(0, Math.min(1, ((entity.x - wall.ax) * vx + (entity.y - wall.ay) * vy) / lenSq));
      const cx = wall.ax + t * vx;
      const cy = wall.ay + t * vy;
      const dx = entity.x - cx || 0;
      const dy = entity.y - cy || 1;
      const len = Math.hypot(dx, dy) || 1;
      entity.x = cx + (dx / len) * minDist;
      entity.y = cy + (dy / len) * minDist;
    }
  }

  // Highcrown locked gate
  if (!world.gate.unlocked) {
    const dx = entity.x - world.gate.x;
    const dy = entity.y - world.gate.y;
    const dist = Math.hypot(dx, dy);
    const minDist = radius + 34;
    if (dist < minDist) {
      const nx = dx / (dist || 1);
      const ny = dy / (dist || 1);
      entity.x = world.gate.x + nx * minDist;
      entity.y = world.gate.y + ny * minDist;
    }
  }

  // Building AABB collisions
  for (const b of world.buildings) {
    const nearX = Math.max(b.x, Math.min(entity.x, b.x + b.w));
    const nearY = Math.max(b.y, Math.min(entity.y, b.y + b.h));
    const dx = entity.x - nearX;
    const dy = entity.y - nearY;
    const dist = Math.hypot(dx, dy);
    if (dist < radius) {
      if (dist > 0.001) {
        entity.x = nearX + (dx / dist) * radius;
        entity.y = nearY + (dy / dist) * radius;
      } else {
        entity.y = b.y - radius;
      }
    }
  }

  // Landmark solid bases
  for (const lm of world.landmarks) {
    const baseRadius = lm.kind === 'stones' ? 18 : lm.radius * 0.65;
    const dx = entity.x - lm.x;
    const dy = entity.y - lm.y;
    const dist = Math.hypot(dx, dy);
    const minDist = radius + baseRadius;
    if (dist < minDist) {
      const nx = dx / (dist || 1);
      const ny = dy / (dist || 1);
      entity.x = lm.x + nx * minDist;
      entity.y = lm.y + ny * minDist;
    }
  }
}
