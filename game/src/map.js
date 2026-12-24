import { bayShoreY, riverCenterX, riverHalfWidth } from './world.js';

function drawDistrictRegions(ctx, world, scaleX, scaleY) {
  // Base west & east valley fills split naturally along Siltwater River
  ctx.fillStyle = '#c7bd9f';
  ctx.fillRect(0, 0, world.width * scaleX, world.height * scaleY);

  // East of river: Amberfield Downs
  ctx.fillStyle = '#b9a85a';
  ctx.beginPath();
  for (let y = 0; y <= world.height; y += 80) {
    const x = riverCenterX(y) * scaleX;
    if (y === 0) ctx.moveTo(x, 0);
    else ctx.lineTo(x, y * scaleY);
  }
  ctx.lineTo(world.width * scaleX, world.height * scaleY);
  ctx.lineTo(world.width * scaleX, 0);
  ctx.closePath();
  ctx.fill();

  // Whispering Pinewood (north)
  ctx.fillStyle = '#5d7c54';
  ctx.fillRect(0, 0, 2900 * scaleX, 1120 * scaleY);

  // Highcrown Ridge (northeast plateau)
  ctx.fillStyle = '#959184';
  ctx.fillRect(2860 * scaleX, 0, (world.width - 2860) * scaleX, 1260 * scaleY);

  // Brineport Harbor (southwest)
  ctx.fillStyle = '#d6c297';
  ctx.fillRect(0, 2120 * scaleY, 1620 * scaleX, (world.height - 2120) * scaleY);

  // Mossfen Marsh (south-central up to river curve)
  ctx.fillStyle = '#657a5c';
  ctx.beginPath();
  ctx.moveTo(1620 * scaleX, 2120 * scaleY);
  for (let y = 2120; y <= world.height; y += 80) {
    ctx.lineTo((riverCenterX(y) + 120) * scaleX, y * scaleY);
  }
  ctx.lineTo(1620 * scaleX, world.height * scaleY);
  ctx.closePath();
  ctx.fill();

  return [
    { x: 0, y: 0, label: 'WHISPERING PINEWOOD' },
    { x: 2900, y: 0, label: 'HIGHCROWN RIDGE' },
    { x: 0, y: 1120, label: 'BELLCREST MARKET' },
    { x: 2660, y: 1320, label: 'AMBERFIELD DOWNS' },
    { x: 0, y: 2120, label: 'BRINEPORT HARBOR' },
    { x: 1620, y: 2120, label: 'MOSSFEN MARSH' },
  ];
}

function drawWaterOnMap(ctx, world, scaleX, scaleY) {
  // Siltwater River
  ctx.fillStyle = '#38859c';
  ctx.beginPath();
  for (let y = 0; y <= world.height; y += 60) {
    const x = riverCenterX(y) - riverHalfWidth(y);
    if (y === 0) ctx.moveTo(x * scaleX, y * scaleY);
    else ctx.lineTo(x * scaleX, y * scaleY);
  }
  for (let y = world.height; y >= 0; y -= 60) {
    const x = riverCenterX(y) + riverHalfWidth(y);
    ctx.lineTo(x * scaleX, y * scaleY);
  }
  ctx.closePath();
  ctx.fill();

  // Brineport Cove
  ctx.beginPath();
  ctx.moveTo(0, world.height * scaleY);
  for (let x = 0; x <= 2320; x += 60) {
    ctx.lineTo(x * scaleX, Math.min(world.height, bayShoreY(x)) * scaleY);
  }
  ctx.lineTo(2320 * scaleX, world.height * scaleY);
  ctx.closePath();
  ctx.fill();
}

export function renderCartography(ctx, width, height, state, options = {}) {
  const { showLabels = true, showRoute = true } = options;
  const { world, player, vehicle, quests } = state;
  const scaleX = width / world.width;
  const scaleY = height / world.height;

  ctx.clearRect(0, 0, width, height);
  const regions = drawDistrictRegions(ctx, world, scaleX, scaleY);
  drawWaterOnMap(ctx, world, scaleX, scaleY);

  // Ridge cliff lines
  ctx.strokeStyle = '#58564f';
  ctx.lineWidth = Math.max(2, 14 * scaleX);
  for (const wall of world.ridgeWalls) {
    ctx.beginPath();
    ctx.moveTo(wall.ax * scaleX, wall.ay * scaleY);
    ctx.lineTo(wall.bx * scaleX, wall.by * scaleY);
    ctx.stroke();
  }

  // Roads & shortcut trails
  for (const r of world.roads) {
    ctx.save();
    ctx.beginPath();
    r.points.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x * scaleX, pt.y * scaleY);
      else ctx.lineTo(pt.x * scaleX, pt.y * scaleY);
    });
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (r.kind === 'road') {
      ctx.strokeStyle = '#efe5cf';
      ctx.lineWidth = Math.max(3, r.width * scaleX * 1.1);
    } else {
      ctx.strokeStyle = '#8b6a48';
      ctx.lineWidth = Math.max(1.8, r.width * scaleX * 0.9);
      ctx.setLineDash([4, 4]);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Bridges
  for (const b of world.bridges) {
    ctx.fillStyle = b.style === 'stone' ? '#e7decb' : '#b57b45';
    ctx.strokeStyle = '#3f3528';
    ctx.lineWidth = 1.2;
    const bx = (b.x - b.halfLen) * scaleX;
    const by = (b.y - b.halfWidth) * scaleY;
    const bw = b.halfLen * 2 * scaleX;
    const bh = b.halfWidth * 2 * scaleY;
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeRect(bx, by, bw, bh);
  }

  // Gate marker
  const gx = world.gate.x * scaleX;
  const gy = world.gate.y * scaleY;
  ctx.fillStyle = world.gate.unlocked ? '#16a34a' : '#dc2626';
  ctx.beginPath();
  ctx.arc(gx, gy, showLabels ? 6 : 3.5, 0, Math.PI * 2);
  ctx.fill();
  if (showLabels) {
    ctx.font = 'bold 10px sans-serif';
    ctx.fillStyle = '#1f2421';
    ctx.fillText(world.gate.unlocked ? 'Ridge Gate (Open)' : 'Ridge Gate (Locked)', gx + 9, gy + 3);
  }

  // Active target & dashed route
  const target = quests.getActiveTarget();
  if (target && showRoute) {
    ctx.save();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = showLabels ? 2.8 : 1.8;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(player.x * scaleX, player.y * scaleY);
    ctx.lineTo(target.x * scaleX, target.y * scaleY);
    ctx.stroke();
    ctx.restore();
  }

  // District watermark names on full map
  if (showLabels) {
    ctx.font = 'bold 11px Georgia, serif';
    ctx.fillStyle = 'rgba(31, 36, 33, 0.45)';
    for (const r of regions) {
      ctx.fillText(r.label, (r.x + 90) * scaleX, (r.y + 210) * scaleY);
    }
  }

  // Discovery points
  for (const spot of quests.discoveries) {
    const sx = spot.x * scaleX;
    const sy = spot.y * scaleY;
    ctx.fillStyle = spot.found ? '#2563eb' : 'rgba(37, 99, 235, 0.35)';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(sx, sy, showLabels ? 5 : 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (showLabels && spot.found) {
      ctx.font = '600 10px sans-serif';
      ctx.fillStyle = '#1e3a8a';
      ctx.fillText(spot.name, sx + 7, sy + 3);
    }
  }

  // Landmarks
  for (const lm of world.landmarks) {
    const lx = lm.x * scaleX;
    const ly = lm.y * scaleY;
    ctx.fillStyle = '#1f2421';
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(lx, ly, showLabels ? 6.5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (showLabels) {
      ctx.font = 'bold 11.5px Georgia, serif';
      ctx.fillStyle = '#1f2421';
      ctx.fillText(lm.name, lx + 9, ly + 4);
    }
  }

  // Target beacon
  if (target) {
    const tx = target.x * scaleX;
    const ty = target.y * scaleY;
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(tx, ty, showLabels ? 12 : 6.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(tx, ty, showLabels ? 4.5 : 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Vehicle icon
  const vx = vehicle.x * scaleX;
  const vy = vehicle.y * scaleY;
  ctx.fillStyle = '#0f766e';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.4;
  ctx.fillRect(vx - (showLabels ? 5 : 3), vy - (showLabels ? 4 : 2.5), showLabels ? 10 : 6, showLabels ? 8 : 5);
  ctx.strokeRect(vx - (showLabels ? 5 : 3), vy - (showLabels ? 4 : 2.5), showLabels ? 10 : 6, showLabels ? 8 : 5);

  // Player arrow
  const px = player.x * scaleX;
  const py = player.y * scaleY;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(player.facing);
  ctx.fillStyle = '#dc2626';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  const s = showLabels ? 8 : 4.8;
  ctx.beginPath();
  ctx.moveTo(s, 0);
  ctx.lineTo(-s * 0.75, -s * 0.65);
  ctx.lineTo(-s * 0.4, 0);
  ctx.lineTo(-s * 0.75, s * 0.65);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
