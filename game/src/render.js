import { METERS_PER_UNIT, PLAYER_CONFIG, VEHICLE_CONFIG } from './config.js';
import { renderCartography } from './map.js';
import { bayShoreY, getDistrictInfo, riverCenterX, riverHalfWidth } from './world.js';

function getBearingLabel(dx, dy) {
  const deg = (Math.round((Math.atan2(dy, dx) * 180) / Math.PI + 90 + 360) % 360);
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const cardinal = dirs[Math.round(deg / 45) % 8];
  return `${cardinal} ${deg}°`;
}

function getTimeLabel(t) {
  if (t < 0.35) return 'MORNING';
  if (t < 0.62) return 'AFTERNOON';
  if (t < 0.8) return 'DUSK';
  return 'ALPENGLOW';
}

function drawBiomes(ctx, world, camera) {
  const left = camera.x - camera.viewW * 0.5;
  const top = camera.y - camera.viewH * 0.5;
  const right = left + camera.viewW;
  const bottom = top + camera.viewH;

  // Base west valley ground
  ctx.fillStyle = '#c7bd9f';
  ctx.fillRect(left, top, camera.viewW, camera.viewH);

  // East of river: Amberfield Downs (organic edge along river centerline)
  if (right > 1950) {
    ctx.fillStyle = '#b9a85a';
    ctx.beginPath();
    const y0 = Math.max(0, Math.floor(top / 60) * 60);
    const y1 = Math.min(world.height, Math.ceil(bottom / 60) * 60);
    for (let y = y0; y <= y1; y += 60) {
      const rx = riverCenterX(y);
      if (y === y0) ctx.moveTo(rx, y);
      else ctx.lineTo(rx, y);
    }
    ctx.lineTo(right + 40, y1);
    ctx.lineTo(right + 40, y0);
    ctx.closePath();
    ctx.fill();
  }

  // Whispering Pinewood (north)
  if (top < 1120 && left < 2900) {
    ctx.fillStyle = '#5d7c54';
    ctx.fillRect(0, 0, 2900, 1120);
  }

  // Highcrown Ridge (northeast plateau with terraced contour lines)
  if (right > 2860 && top < 1260) {
    ctx.fillStyle = '#959184';
    ctx.fillRect(2860, 0, world.width - 2860, 1260);
    ctx.strokeStyle = 'rgba(220, 216, 204, 0.22)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(3920, 620, 420, 260, -0.25, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(3920, 620, 240, 150, -0.25, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Brineport Harbor (southwest)
  if (left < 1620 && bottom > 2120) {
    ctx.fillStyle = '#d6c297';
    ctx.fillRect(0, 2120, 1620, world.height - 2120);
  }

  // Mossfen Marsh (south-central up to river)
  if (right > 1620 && bottom > 2120) {
    ctx.fillStyle = '#657a5c';
    ctx.beginPath();
    const y0 = Math.max(2120, Math.floor(top / 60) * 60);
    const y1 = Math.min(world.height, Math.ceil(bottom / 60) * 60);
    ctx.moveTo(1620, y0);
    for (let y = y0; y <= y1; y += 60) {
      ctx.lineTo(riverCenterX(y) + 120, y);
    }
    ctx.lineTo(1620, y1);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle deterministic ground texture tufts across viewport
  const step = 130;
  const startGx = Math.floor(left / step) * step;
  const startGy = Math.floor(top / step) * step;
  ctx.fillStyle = 'rgba(40, 44, 34, 0.08)';
  for (let gx = startGx; gx < right + step; gx += step) {
    for (let gy = startGy; gy < bottom + step; gy += step) {
      const hash = Math.abs(Math.sin(gx * 0.017 + gy * 0.031));
      const ox = gx + hash * 85;
      const oy = gy + ((hash * 173) % 85);
      ctx.fillRect(ox, oy, 10, 3);
      ctx.fillRect(ox + 5, oy - 4, 3, 6);
    }
  }
}

function drawFieldsAndPools(ctx, world, camera, timeSec) {
  const left = camera.x - camera.viewW * 0.5 - 120;
  const top = camera.y - camera.viewH * 0.5 - 120;
  const right = left + camera.viewW + 240;
  const bottom = top + camera.viewH + 240;

  for (const f of world.wheatFields) {
    if (f.x + f.w < left || f.x > right || f.y + f.h < top || f.y > bottom) continue;
    ctx.fillStyle = '#cfbc63';
    ctx.fillRect(f.x, f.y, f.w, f.h);
    ctx.strokeStyle = '#9f8c3a';
    ctx.lineWidth = 3;
    ctx.strokeRect(f.x, f.y, f.w, f.h);
    ctx.strokeStyle = 'rgba(138, 118, 43, 0.35)';
    ctx.lineWidth = 2;
    for (let y = f.y + 18; y < f.y + f.h - 10; y += 18) {
      const sway = Math.sin(timeSec * 1.8 + y * 0.05) * 4;
      ctx.beginPath();
      ctx.moveTo(f.x + 12, y);
      ctx.lineTo(f.x + f.w - 12 + sway, y);
      ctx.stroke();
    }
  }

  for (const pool of world.marshPools) {
    if (pool.x + pool.rx < left || pool.x - pool.rx > right || pool.y + pool.ry < top || pool.y - pool.ry > bottom) continue;
    ctx.save();
    ctx.translate(pool.x, pool.y);
    ctx.rotate(pool.rot);
    ctx.fillStyle = '#476b66';
    ctx.beginPath();
    ctx.ellipse(0, 0, pool.rx, pool.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 198, 185, 0.32)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, pool.rx * 0.72, pool.ry * 0.72, 0, 0, Math.PI * 1.3);
    ctx.stroke();
    ctx.restore();
  }
}

function drawWater(ctx, world, camera, timeSec) {
  const left = camera.x - camera.viewW * 0.5 - 80;
  const right = left + camera.viewW + 160;
  const top = Math.max(0, camera.y - camera.viewH * 0.5 - 80);
  const bottom = Math.min(world.height, top + camera.viewH + 160);

  // River bank sandy margin
  ctx.fillStyle = '#b9ab86';
  ctx.beginPath();
  for (let y = top; y <= bottom; y += 24) {
    const x = riverCenterX(y) - riverHalfWidth(y) - 18;
    if (y === top) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  for (let y = bottom; y >= top; y -= 24) {
    const x = riverCenterX(y) + riverHalfWidth(y) + 18;
    ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();

  // River water body
  ctx.fillStyle = '#2d7891';
  ctx.beginPath();
  for (let y = top; y <= bottom; y += 24) {
    const x = riverCenterX(y) - riverHalfWidth(y);
    if (y === top) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  for (let y = bottom; y >= top; y -= 24) {
    const x = riverCenterX(y) + riverHalfWidth(y);
    ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();

  // Animated river current ripples
  ctx.strokeStyle = 'rgba(196, 237, 245, 0.34)';
  ctx.lineWidth = 2.2;
  const rippleOffset = (timeSec * 44) % 90;
  for (let y = Math.floor(top / 90) * 90 + rippleOffset; y <= bottom; y += 90) {
    const cx = riverCenterX(y);
    const hw = riverHalfWidth(y);
    ctx.beginPath();
    ctx.moveTo(cx - hw * 0.45, y - 16);
    ctx.quadraticCurveTo(cx - hw * 0.35, y, cx - hw * 0.42, y + 20);
    ctx.moveTo(cx + hw * 0.28, y - 12);
    ctx.quadraticCurveTo(cx + hw * 0.38, y + 6, cx + hw * 0.24, y + 24);
    ctx.stroke();
  }

  // Brineport Bay shoreline + cove
  if (bottom > 2950 && left < 2360) {
    ctx.fillStyle = '#256c85';
    ctx.beginPath();
    const startX = Math.max(0, Math.floor(left / 32) * 32);
    const endX = Math.min(2340, Math.ceil(right / 32) * 32);
    ctx.moveTo(startX, world.height + 80);
    for (let x = startX; x <= endX; x += 32) {
      ctx.lineTo(x, bayShoreY(x));
    }
    ctx.lineTo(endX, world.height + 80);
    ctx.closePath();
    ctx.fill();

    // Surf foam line
    ctx.strokeStyle = 'rgba(235, 249, 252, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = startX; x <= endX; x += 32) {
      const wave = Math.sin(timeSec * 2.2 + x * 0.025) * 4;
      if (x === startX) ctx.moveTo(x, bayShoreY(x) + wave);
      else ctx.lineTo(x, bayShoreY(x) + wave);
    }
    ctx.stroke();
  }
}

function drawRoadsAndPiers(ctx, world, timeSec) {
  // Timber piers + moored harbor skiffs
  for (const pier of world.piers) {
    ctx.fillStyle = 'rgba(12, 24, 30, 0.35)';
    ctx.fillRect(pier.x + 8, pier.y + 10, pier.w, pier.h);
    ctx.fillStyle = '#8b5e3c';
    ctx.fillRect(pier.x, pier.y, pier.w, pier.h);
    ctx.strokeStyle = '#5c3c24';
    ctx.lineWidth = 2;
    for (let y = pier.y + 14; y < pier.y + pier.h; y += 16) {
      ctx.beginPath();
      ctx.moveTo(pier.x + 2, y);
      ctx.lineTo(pier.x + pier.w - 2, y);
      ctx.stroke();
    }
  }

  // Moored wooden skiffs bobbing beside Brineport piers
  const boats = [
    { x: 1044, y: 3115, rot: 0.14 },
    { x: 1192, y: 3090, rot: -0.1 },
  ];
  for (const boat of boats) {
    const bob = Math.sin(timeSec * 1.9 + boat.x) * 3;
    ctx.save();
    ctx.translate(boat.x, boat.y + bob);
    ctx.rotate(boat.rot);
    ctx.fillStyle = 'rgba(10, 26, 36, 0.32)';
    ctx.beginPath();
    ctx.ellipse(5, 7, 16, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a16207';
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(-7, -10, 14, 20);
    ctx.restore();
  }

  // Shortcut dirt trails
  for (const r of world.roads) {
    if (r.kind !== 'trail') continue;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    r.points.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.strokeStyle = '#8d6e4e';
    ctx.lineWidth = r.width;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(214, 189, 146, 0.45)';
    ctx.lineWidth = r.width * 0.45;
    ctx.setLineDash([14, 16]);
    ctx.stroke();
    ctx.restore();
  }

  // Paved cobblestone highways
  for (const r of world.roads) {
    if (r.kind !== 'road') continue;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    r.points.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.strokeStyle = '#7b715e';
    ctx.lineWidth = r.width + 10;
    ctx.stroke();

    ctx.strokeStyle = '#dfd4bc';
    ctx.lineWidth = r.width;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(130, 118, 96, 0.42)';
    ctx.lineWidth = 3;
    ctx.setLineDash([18, 16]);
    ctx.stroke();
    ctx.restore();
  }
}

function drawBridges(ctx, world, timeOfDay) {
  const duskGlow = timeOfDay > 0.6;
  for (const b of world.bridges) {
    const x = b.x - b.halfLen;
    const y = b.y - b.halfWidth;
    const w = b.halfLen * 2;
    const h = b.halfWidth * 2;

    // Bridge shadow on river water
    ctx.fillStyle = 'rgba(12, 28, 36, 0.38)';
    ctx.fillRect(x + 6, y + 18, w, h);

    // Deck
    ctx.fillStyle = b.style === 'stone' ? '#d8ceb8' : '#9c6b43';
    ctx.fillRect(x, y, w, h);

    // Planks or stone blocks
    ctx.strokeStyle = b.style === 'stone' ? 'rgba(92, 84, 70, 0.45)' : 'rgba(62, 38, 20, 0.5)';
    ctx.lineWidth = 2;
    for (let px = x + 18; px < x + w; px += 22) {
      ctx.beginPath();
      ctx.moveTo(px, y + 4);
      ctx.lineTo(px, y + h - 4);
      ctx.stroke();
    }

    // Parapets
    ctx.fillStyle = b.style === 'stone' ? '#8c8372' : '#5e3b22';
    ctx.fillRect(x, y - 6, w, 9);
    ctx.fillRect(x, y + h - 3, w, 9);

    // Bridge lanterns
    for (let lx = x + 36; lx <= x + w - 36; lx += 84) {
      for (const ly of [y - 2, y + h + 2]) {
        if (duskGlow) {
          const grad = ctx.createRadialGradient(lx, ly, 2, lx, ly, 46);
          grad.addColorStop(0, 'rgba(255, 208, 112, 0.72)');
          grad.addColorStop(1, 'rgba(255, 180, 70, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(lx, ly, 46, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = duskGlow ? '#fde68a' : '#44403c';
        ctx.beginPath();
        ctx.arc(lx, ly, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawRidgeCliffsAndGate(ctx, world) {
  for (const wall of world.ridgeWalls) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(26, 26, 24, 0.34)';
    ctx.lineWidth = 42;
    ctx.beginPath();
    ctx.moveTo(wall.ax + 10, wall.ay + 14);
    ctx.lineTo(wall.bx + 10, wall.by + 14);
    ctx.stroke();

    ctx.strokeStyle = '#625e55';
    ctx.lineWidth = 34;
    ctx.beginPath();
    ctx.moveTo(wall.ax, wall.ay);
    ctx.lineTo(wall.bx, wall.by);
    ctx.stroke();

    ctx.strokeStyle = '#8b867a';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(wall.ax, wall.ay - 4);
    ctx.lineTo(wall.bx, wall.by - 4);
    ctx.stroke();
    ctx.restore();
  }

  // Highcrown Gate
  const g = world.gate;
  ctx.fillStyle = '#57534e';
  ctx.fillRect(g.x - 56, g.y - 18, 22, 36);
  ctx.fillRect(g.x + 34, g.y - 18, 22, 36);

  if (!g.unlocked) {
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(g.x - 36, g.y - 5, 72, 10);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GATE LOCKED (Deliver Task 3)', g.x, g.y - 26);
  } else {
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.arc(g.x - 45, g.y - 22, 5, 0, Math.PI * 2);
    ctx.arc(g.x + 45, g.y - 22, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBuildings(ctx, world) {
  for (const b of world.buildings) {
    // 2.5D drop shadow
    ctx.fillStyle = 'rgba(20, 24, 20, 0.28)';
    ctx.fillRect(b.x + 12, b.y + 14, b.w, b.h);

    // Wall base
    ctx.fillStyle = b.wall;
    ctx.fillRect(b.x, b.y, b.w, b.h);

    // Pitched roof
    ctx.fillStyle = b.roof;
    ctx.fillRect(b.x - 4, b.y - 8, b.w + 8, b.h - 4);

    // Roof ridge highlight
    ctx.strokeStyle = 'rgba(255, 244, 224, 0.42)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.x + 6, b.y + (b.h - 16) * 0.45);
    ctx.lineTo(b.x + b.w - 6, b.y + (b.h - 16) * 0.45);
    ctx.stroke();

    if (b.label) {
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255, 250, 238, 0.85)';
      ctx.fillText(b.label, b.x + b.w * 0.5, b.y + b.h + 15);
    }
  }
}

function drawLandmarks(ctx, world, timeSec, timeOfDay) {
  for (const lm of world.landmarks) {
    ctx.save();
    ctx.translate(lm.x, lm.y);

    if (lm.kind === 'lighthouse') {
      // Rocky plinth + tall shadow
      ctx.fillStyle = 'rgba(18, 22, 24, 0.34)';
      ctx.beginPath();
      ctx.ellipse(26, 20, 44, 22, 0.45, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#8b8373';
      ctx.beginPath();
      ctx.arc(0, 0, 38, 0, Math.PI * 2);
      ctx.fill();

      // Striped tower body
      ctx.fillStyle = '#f5f0e1';
      ctx.beginPath();
      ctx.arc(0, -14, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b91c1c';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(0, -14, 17, 0, Math.PI * 2);
      ctx.stroke();

      // Rotating light beam
      const beamAngle = timeSec * 0.85;
      ctx.save();
      ctx.translate(0, -18);
      ctx.rotate(beamAngle);
      const grad = ctx.createRadialGradient(0, 0, 6, 0, 0, 220);
      grad.addColorStop(0, 'rgba(254, 240, 138, 0.52)');
      grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 220, -0.26, 0.26);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Lantern cap
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(0, -18, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else if (lm.kind === 'cranes') {
      // Timber platform + crates
      ctx.fillStyle = 'rgba(15, 22, 24, 0.3)';
      ctx.fillRect(-38, -24, 92, 66);
      ctx.fillStyle = '#6e4e34';
      ctx.fillRect(-44, -30, 88, 60);

      // Cargo crates
      ctx.fillStyle = '#c08546';
      ctx.fillRect(-34, 6, 22, 18);
      ctx.fillRect(-8, 10, 20, 16);

      // Tall crane gantry arm
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(34, -46);
      ctx.moveTo(14, -28);
      ctx.lineTo(14, 14);
      ctx.stroke();
      ctx.fillStyle = '#1f2937';
      ctx.beginPath();
      ctx.arc(-22, 0, 12, 0, Math.PI * 2);
      ctx.fill();
    } else if (lm.kind === 'clocktower') {
      // Plaza ring
      ctx.fillStyle = '#b8ae93';
      ctx.beginPath();
      ctx.arc(0, 0, 56, 0, Math.PI * 2);
      ctx.fill();

      // Tower shadow
      ctx.fillStyle = 'rgba(20, 22, 20, 0.34)';
      ctx.fillRect(10, -12, 54, 54);

      // Stone base + roof
      ctx.fillStyle = '#d6cab0';
      ctx.fillRect(-26, -34, 52, 52);
      ctx.fillStyle = '#334155';
      ctx.fillRect(-22, -40, 44, 44);

      // Clock face
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.arc(0, -18, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(0, -27);
      ctx.moveTo(0, -18);
      ctx.lineTo(7, -14);
      ctx.stroke();
    } else if (lm.kind === 'windmill') {
      ctx.fillStyle = 'rgba(20, 24, 18, 0.32)';
      ctx.beginPath();
      ctx.ellipse(22, 16, 40, 26, 0.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#e5dcc5';
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7c2d12';
      ctx.beginPath();
      ctx.arc(0, -12, 20, 0, Math.PI * 2);
      ctx.fill();

      // Rotating sails
      ctx.save();
      ctx.translate(0, -14);
      ctx.rotate(timeSec * 1.15);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(58, 0);
        ctx.stroke();
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(14, 2, 40, 12);
      }
      ctx.restore();
    } else if (lm.kind === 'stones') {
      // Elevated ritual dais
      ctx.fillStyle = 'rgba(18, 20, 22, 0.32)';
      ctx.beginPath();
      ctx.arc(8, 10, 72, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#7c786e';
      ctx.beginPath();
      ctx.arc(0, 0, 70, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = timeOfDay > 0.7 ? 'rgba(56, 189, 248, 0.55)' : 'rgba(245, 158, 11, 0.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 48, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const sx = Math.cos(ang) * 56;
        const sy = Math.sin(ang) * 56;
        ctx.fillStyle = '#44403c';
        ctx.beginPath();
        ctx.ellipse(sx, sy, 11, 16, ang, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = timeOfDay > 0.7 ? '#7dd3fc' : '#fbbf24';
        ctx.beginPath();
        ctx.arc(sx, sy - 4, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Central summit brazier
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.arc(0, 0, 9 + Math.sin(timeSec * 6) * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Landmark nameplate (placed cleanly away from nearby NPC tags)
    const labelY = lm.kind === 'stones' ? -92 : lm.kind === 'windmill' ? 54 : 42;
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(20, 24, 21, 0.8)';
    ctx.fillRect(-84, labelY, 168, 20);
    ctx.fillStyle = '#fef3c7';
    ctx.fillText(lm.name, 0, labelY + 14);
    ctx.restore();
  }
}

function drawFloraAndProps(ctx, world, camera, timeSec) {
  const left = camera.x - camera.viewW * 0.5 - 60;
  const top = camera.y - camera.viewH * 0.5 - 60;
  const right = left + camera.viewW + 120;
  const bottom = top + camera.viewH + 120;

  for (const rock of world.rocks) {
    if (rock.x < left || rock.x > right || rock.y < top || rock.y > bottom) continue;
    ctx.fillStyle = 'rgba(20, 22, 20, 0.22)';
    ctx.beginPath();
    ctx.ellipse(rock.x + 4, rock.y + 5, rock.radius, rock.radius * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#78746a';
    ctx.beginPath();
    ctx.arc(rock.x, rock.y, rock.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const tree of world.trees) {
    if (tree.x < left || tree.x > right || tree.y < top || tree.y > bottom) continue;
    const sway = Math.sin(timeSec * 1.4 + tree.swayOffset) * 2.2;

    // Ground shadow
    ctx.fillStyle = 'rgba(16, 26, 18, 0.26)';
    ctx.beginPath();
    ctx.ellipse(tree.x + 9, tree.y + 11, tree.radius * 0.95, tree.radius * 0.65, 0.3, 0, Math.PI * 2);
    ctx.fill();

    // Canopy
    const mainColor =
      tree.kind === 'pine' ? '#2c4c34' :
      tree.kind === 'willow' ? '#4f6d52' : '#3d6b3c';
    const topColor =
      tree.kind === 'pine' ? '#3d6847' :
      tree.kind === 'willow' ? '#6a8b6c' : '#588c4d';

    ctx.fillStyle = mainColor;
    ctx.beginPath();
    ctx.arc(tree.x + sway * 0.5, tree.y, tree.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = topColor;
    ctx.beginPath();
    ctx.arc(tree.x - 3 + sway, tree.y - 5, tree.radius * 0.62, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDiscoveriesAndNpcs(ctx, state, timeSec) {
  const { quests } = state;
  const activeTarget = quests.getActiveTarget();

  for (const spot of quests.discoveries) {
    ctx.save();
    ctx.translate(spot.x, spot.y);
    const pulse = 20 + Math.sin(timeSec * 3) * 4;
    ctx.strokeStyle = spot.found ? 'rgba(37, 99, 235, 0.45)' : 'rgba(56, 189, 248, 0.72)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, pulse, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = spot.found ? '#2563eb' : '#0284c7';
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(9, 4);
    ctx.lineTo(-9, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  for (const npc of quests.npcs) {
    const isTarget = activeTarget && activeTarget.id === npc.id;
    ctx.save();
    ctx.translate(npc.x, npc.y);

    if (isTarget) {
      const ringR = 26 + Math.sin(timeSec * 4.5) * 4;
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, ringR, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.beginPath();
    ctx.ellipse(3, 8, 12, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = npc.coat;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Head
    ctx.fillStyle = '#f5d0a9';
    ctx.beginPath();
    ctx.arc(0, -2, 6, 0, Math.PI * 2);
    ctx.fill();

    if (isTarget) {
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(0, -22 + Math.sin(timeSec * 5) * 3, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1f2421';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', 0, -19 + Math.sin(timeSec * 5) * 3);
    }

    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(20, 24, 21, 0.78)';
    ctx.fillRect(-52, 16, 104, 16);
    ctx.fillStyle = '#fffbeb';
    ctx.fillText(npc.name, 0, 28);
    ctx.restore();
  }
}

function drawRouteBreadcrumb(ctx, state) {
  const target = state.quests.getActiveTarget();
  if (!target) return;

  const dx = target.x - state.player.x;
  const dy = target.y - state.player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 110) return;

  ctx.save();
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.72)';
  ctx.lineWidth = 3.5;
  ctx.setLineDash([12, 12]);
  ctx.beginPath();
  ctx.moveTo(state.player.x, state.player.y);
  const maxShow = Math.min(dist - 40, 320);
  const nx = dx / dist;
  const ny = dy / dist;
  ctx.lineTo(state.player.x + nx * maxShow, state.player.y + ny * maxShow);
  ctx.stroke();

  // Arrow tip
  const tipX = state.player.x + nx * maxShow;
  const tipY = state.player.y + ny * maxShow;
  const ang = Math.atan2(dy, dx);
  ctx.setLineDash([]);
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(tipX + Math.cos(ang) * 9, tipY + Math.sin(ang) * 9);
  ctx.lineTo(tipX + Math.cos(ang + 2.4) * 8, tipY + Math.sin(ang + 2.4) * 8);
  ctx.lineTo(tipX + Math.cos(ang - 2.4) * 8, tipY + Math.sin(ang - 2.4) * 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawVehicle(ctx, vehicle, timeOfDay) {
  ctx.save();
  ctx.translate(vehicle.x, vehicle.y);
  ctx.rotate(vehicle.heading);

  // Dusk headlight cone
  if (timeOfDay > 0.6) {
    const grad = ctx.createRadialGradient(22, 0, 4, 150, 0, 170);
    grad.addColorStop(0, 'rgba(254, 243, 199, 0.52)');
    grad.addColorStop(1, 'rgba(254, 243, 199, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.arc(20, 0, 170, -0.34, 0.34);
    ctx.closePath();
    ctx.fill();
  }

  // Shadow
  ctx.fillStyle = 'rgba(12, 16, 14, 0.32)';
  ctx.fillRect(-20, -13, 44, 30);

  // Rear wheels + steering front wheel
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(-18, -17, 13, 6);
  ctx.fillRect(-18, 11, 13, 6);

  ctx.save();
  ctx.translate(16, 0);
  ctx.rotate(vehicle.steerAngle);
  ctx.fillRect(-7, -3, 14, 6);
  ctx.restore();

  // Trike chassis
  ctx.fillStyle = vehicle.turboUnlocked ? '#d97706' : '#0f766e';
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(4, -13);
  ctx.lineTo(-20, -12);
  ctx.lineTo(-20, 12);
  ctx.lineTo(4, 13);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Cargo box on rear rack
  ctx.fillStyle = '#b45309';
  ctx.fillRect(-18, -8, 12, 16);
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-18, -8, 12, 16);

  // Brass turbo boiler pipe if unlocked
  if (vehicle.turboUnlocked) {
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(-6, 0, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawPlayerCharacter(ctx, player) {
  ctx.save();
  ctx.translate(player.x, player.y);

  if (player.inVehicle) {
    // Rider helmet & scarf inside cockpit
    ctx.rotate(player.facing);
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(3, 0, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(5, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const stride = Math.sin(player.stepPhase) * (player.speed > 20 ? 4 : 0);

  // Shadow
  ctx.fillStyle = 'rgba(15, 20, 16, 0.3)';
  ctx.beginPath();
  ctx.ellipse(4, 8, 13, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(player.facing);

  // Courier satchel & scarf
  ctx.fillStyle = '#92400e';
  ctx.fillRect(-12, -9, 8, 14);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(-15 - stride * 0.3, -3, 10, 6);

  // Shoulders
  ctx.fillStyle = '#1e3a8a';
  ctx.beginPath();
  ctx.ellipse(0, 0, 10, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hat / head
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(2, 0, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.restore();
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (1.2 - alpha * 0.3), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawPulseWave(ctx, pulse) {
  if (!pulse || pulse.timer <= 0) return;
  const progress = 1 - pulse.timer / pulse.duration;
  const radius = 30 + progress * 240;
  ctx.save();
  ctx.strokeStyle = `rgba(245, 158, 11, ${1 - progress})`;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(pulse.x, pulse.y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawAtmosphereTint(ctx, width, height, timeOfDay) {
  if (timeOfDay < 0.35) {
    // Crisp golden morning warmth
    ctx.fillStyle = 'rgba(255, 224, 158, 0.08)';
    ctx.fillRect(0, 0, width, height);
  } else if (timeOfDay >= 0.62 && timeOfDay < 0.8) {
    // Warm amber dusk
    ctx.fillStyle = 'rgba(180, 88, 38, 0.19)';
    ctx.fillRect(0, 0, width, height);
  } else if (timeOfDay >= 0.8) {
    // Alpenglow twilight
    ctx.fillStyle = 'rgba(42, 48, 92, 0.24)';
    ctx.fillRect(0, 0, width, height);
  }
}

export function renderFrame(state, dom) {
  const { worldCanvas, minimapCanvas, fullmapCanvas } = dom;
  const ctx = worldCanvas.getContext('2d');
  const { camera, world, player, vehicle, particles, timeSec, timeOfDay } = state;

  ctx.clearRect(0, 0, worldCanvas.width, worldCanvas.height);

  ctx.save();
  ctx.translate(
    Math.round(worldCanvas.width * 0.5 - camera.x),
    Math.round(worldCanvas.height * 0.5 - camera.y),
  );

  drawBiomes(ctx, world, camera);
  drawFieldsAndPools(ctx, world, camera, timeSec);
  drawWater(ctx, world, camera, timeSec);
  drawRoadsAndPiers(ctx, world, timeSec);
  drawBridges(ctx, world, timeOfDay);
  drawRidgeCliffsAndGate(ctx, world);
  drawBuildings(ctx, world);
  drawLandmarks(ctx, world, timeSec, timeOfDay);
  drawFloraAndProps(ctx, world, camera, timeSec);
  drawDiscoveriesAndNpcs(ctx, state, timeSec);
  drawRouteBreadcrumb(ctx, state);
  drawParticles(ctx, particles);
  drawVehicle(ctx, vehicle, timeOfDay);
  drawPlayerCharacter(ctx, player);
  drawPulseWave(ctx, state.pulse);

  ctx.restore();

  drawAtmosphereTint(ctx, worldCanvas.width, worldCanvas.height, timeOfDay);

  // Minimap
  const miniCtx = minimapCanvas.getContext('2d');
  renderCartography(miniCtx, minimapCanvas.width, minimapCanvas.height, state, {
    showLabels: false,
    showRoute: true,
  });

  // Full map when open
  if (state.mapOpen) {
    const fullCtx = fullmapCanvas.getContext('2d');
    renderCartography(fullCtx, fullmapCanvas.width, fullmapCanvas.height, state, {
      showLabels: true,
      showRoute: true,
    });
  }

  updateHudDom(state, dom);
}

function updateHudDom(state, dom) {
  const { player, vehicle, quests, world } = state;
  const district = getDistrictInfo(player.x, player.y);
  const task = quests.getActiveTask();
  const target = quests.getActiveTarget();

  dom.biome.textContent = district.name;
  dom.coins.textContent = String(state.coins);

  const modeLabel = player.inVehicle
    ? (vehicle.turboUnlocked ? 'TURBO TRIKE' : 'COURIER TRIKE')
    : 'ON FOOT';
  dom.mode.textContent = modeLabel;
  dom.modePill.classList.toggle('is-vehicle', player.inVehicle);

  const foundCount = quests.discoveries.filter((d) => d.found).length;
  dom.discoveries.textContent = `${foundCount}/${quests.discoveries.length}`;

  if (player.inVehicle) {
    dom.meterLabel.textContent = vehicle.turboUnlocked ? 'TURBO' : 'THROTTLE';
    const maxV = vehicle.turboUnlocked ? VEHICLE_CONFIG.turboMaxSpeed : VEHICLE_CONFIG.baseMaxSpeed;
    const pct = Math.min(100, Math.round((Math.abs(vehicle.speed) / maxV) * 100));
    dom.meterFill.style.width = `${Math.max(8, pct)}%`;
    dom.meterFill.style.background = vehicle.terrain === 'marsh'
      ? 'linear-gradient(90deg, #b45309, #d97706)'
      : 'linear-gradient(90deg, #0d9488, #f59e0b)';
  } else {
    dom.meterLabel.textContent = 'STAMINA';
    const pct = Math.round((player.stamina / PLAYER_CONFIG.staminaMax) * 100);
    dom.meterFill.style.width = `${pct}%`;
    dom.meterFill.style.background = 'linear-gradient(90deg, #0d9488, #22c55e)';
  }

  const kmh = Math.round(player.speed * 0.14);
  dom.speed.textContent = `${kmh} km/h`;

  const dx = target.x - player.x;
  const dy = target.y - player.y;
  const distMeters = Math.round(Math.hypot(dx, dy) * METERS_PER_UNIT);
  const bearing = getBearingLabel(dx, dy);

  dom.questKicker.textContent = quests.completedAll
    ? 'MASTER COURIER · FREE ROAM'
    : `ACTIVE DISPATCH · ${task.index}/4`;
  dom.questTitle.textContent = task.title;
  dom.questDist.textContent = `${distMeters}m ${bearing.split(' ')[0]}`;
  dom.questHint.textContent = task.hint;
  dom.compass.textContent = bearing;
  dom.timeChip.textContent = getTimeLabel(state.timeOfDay);
  dom.gateStatus.textContent = world.gate.unlocked ? 'Gate: Open' : 'Gate: Locked';

  // Contextual prompt
  const nearbyNpc = quests.findNearbyNpc(player.x, player.y);
  const nearTarget = target && Math.hypot(player.x - target.x, player.y - target.y) <= 88;
  const nearVehicle = !player.inVehicle && Math.hypot(player.x - vehicle.x, player.y - vehicle.y) <= VEHICLE_CONFIG.mountRadius;

  let promptText = '';
  if (nearTarget) {
    promptText = `Press [E] to deliver parcel to ${target.name} (+${task.reward} coins)`;
  } else if (nearVehicle) {
    promptText = 'Press [E] to mount Courier Trike';
  } else if (nearbyNpc) {
    promptText = `Press [E] to speak with ${nearbyNpc.name}`;
  }

  if (promptText) {
    dom.prompt.textContent = promptText;
    dom.prompt.classList.remove('hidden');
  } else {
    dom.prompt.classList.add('hidden');
  }

  if (state.toastTimer > 0 && state.toastText) {
    dom.toast.textContent = state.toastText;
    dom.toast.classList.remove('hidden');
  } else {
    dom.toast.classList.add('hidden');
  }

  dom.summitBanner.classList.toggle('hidden', !state.summitReached);
  if (state.summitReached) {
    dom.summitSub.textContent = `All valley contracts complete · ${state.coins} coins · ${foundCount}/6 spots found`;
  }

  dom.fullMapOverlay.classList.toggle('hidden', !state.mapOpen);
}
