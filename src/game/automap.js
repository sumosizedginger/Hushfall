import { drawMarks } from './mapmarks.js';

/** what the marks mean, in as many rows as the window's width needs. `measure` = how wide a text is */
export function legendRows(words, width, measure) {
  const rows = [];
  for (const word of words) {
    const longer = rows.length ? `${rows.at(-1)}    ${word}` : null;
    if (longer && measure(longer) <= width) rows[rows.length - 1] = longer;
    else rows.push(word);
  }
  return rows;
}

/** the level name and the kill line can share one row when both fit, with a gap, inside the window */
export function captionFits(nameWidth, countsWidth, W, gap = 28) {
  return nameWidth + countsWidth + gap <= W - 24;
}

// Canvas drawing of the automap model (engine/automap.js). Ink-and-paper look, redrawn each frame while open.
const PAL = {
  lever: '#ff5a44',
  leverDone: '#58ff8a',
  noise: '#ffd488',
  bg: 'rgba(9,11,16,0.88)',
  floor: '#2b3a3f',
  outdoor: '#2b3550',
  wall: '#141a1e',
  edge: '#9fb4b0',
  brass: '#c9a44c',
  wood: '#8a6a4a',
  exit: '#ffc070',
  me: '#3fffe0',
  text: '#cfe8e4',
  dim: '#7f9a98',
};

export function drawAutomap(canvas, model) {
  if (canvas.width !== innerWidth || canvas.height !== innerHeight) {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
  }
  const ctx = canvas.getContext('2d'),
    W = canvas.width,
    H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = PAL.bg;
  ctx.fillRect(0, 0, W, H);
  const type = H < 520 ? 15 : 19;
  ctx.font = `${type}px "Marrow Print", sans-serif`;
  const captionName = String(model.name || '').toUpperCase();
  const captionCounts = `KILLS ${model.kills}/${model.totals.enemies}   SECRETS ${model.secrets}/${model.totals.secrets}`;
  const shareCaption = captionFits(ctx.measureText(captionName)?.width || 0, ctx.measureText(captionCounts)?.width || 0, W);
  const words = [
    model.switches?.length && '▪ a lever, green when thrown',
    '◆ the way out, orange',
    "▬ a locked door, in its key's colour",
    model.keyMarks?.length && '◉ what you are looking for',
    model.marks?.foes.length && '● somebody you see',
    model.marks?.pods.length && '♦ a shut pod, purple',
    model.noise && '○ how far a shot carries',
    model.pins?.length && '① where it was said (the Log)',
  ].filter(Boolean);
  const rows = legendRows(words, W * 0.94, (t) => ctx.measureText(t)?.width ?? 0),
    top = 62 + type * (shareCaption ? 1.6 : 3.2), // (under the Journal's bar and the level's name; a second line when the name and the counts cannot share one)
    foot = 16 + rows.length * type * 1.3;
  const s = Math.max(3, Math.floor(Math.min((W * 0.88) / model.w, (H - top - foot) / model.h))),
    ox = Math.floor((W - s * model.w) / 2),
    oy = Math.floor(top + Math.max(0, H - top - foot - s * model.h) / 2);
  const drawn = [...(model.shell ?? []), ...model.cells], // the shell first: the walls round what has been seen (engine/automap.js)
    at = new Map(drawn.map((c) => [c.cx + ',' + c.cz, c.kind]));
  const walkable = (k) => k === 'floor' || k === 'outdoor' || k === 'door' || k === 'secret-revealed';
  for (const c of drawn) {
    ctx.fillStyle = c.kind === 'wall' ? PAL.wall : c.kind === 'outdoor' ? PAL.outdoor : PAL.floor;
    ctx.fillRect(ox + c.cx * s, oy + c.cz * s, s, s);
  }
  // room outlines: an edge is drawn where a walkable explored cell meets a wall (explored or not)
  ctx.strokeStyle = PAL.edge;
  ctx.lineWidth = Math.max(2, s / 8);
  ctx.lineCap = 'square';
  ctx.beginPath();
  for (const c of model.cells) {
    if (!walkable(c.kind)) continue;
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nk = at.get(c.cx + dx + ',' + (c.cz + dz)),
        wallish = nk === 'wall' || (nk === undefined && (c.cx + dx < 0 || c.cz + dz < 0 || c.cx + dx >= model.w || c.cz + dz >= model.h));
      if (!wallish) continue; // open floor, a door, or an unexplored neighbour (fog of war): no edge
      const x0 = ox + (c.cx + (dx > 0 ? 1 : 0)) * s,
        z0 = oy + (c.cz + (dz > 0 ? 1 : 0)) * s;
      if (dx !== 0) {
        ctx.moveTo(x0, oy + c.cz * s);
        ctx.lineTo(x0, oy + (c.cz + 1) * s);
      } else {
        ctx.moveTo(ox + c.cx * s, z0);
        ctx.lineTo(ox + (c.cx + 1) * s, z0);
      }
    }
  }
  ctx.stroke();
  // doors: brass bar for locked-type doors, wood for plain; drawn thin once open
  for (const d of model.doors) {
    ctx.fillStyle = d.key ? (d.keyColor ?? PAL.brass) : PAL.wood;
    const t = Math.max(3, s * (d.open > 0.5 ? 0.18 : 0.42));
    if (d.axis === 'x') ctx.fillRect(ox + d.cx * s, oy + d.cz * s + (s - t) / 2, s, t);
    else ctx.fillRect(ox + d.cx * s + (s - t) / 2, oy + d.cz * s, t, s);
  }
  for (const e of model.exits) {
    const x = ox + (e.x / model.cell) * s,
      z = oy + (e.z / model.cell) * s;
    ctx.fillStyle = e.locked ? '#a84030' : PAL.exit;
    ctx.beginPath();
    ctx.moveTo(x, z - s * 0.5);
    ctx.lineTo(x + s * 0.5, z);
    ctx.lineTo(x, z + s * 0.5);
    ctx.lineTo(x - s * 0.5, z);
    ctx.closePath();
    ctx.fill();
  }
  for (const l of model.switches ?? []) {
    // levers seen so far: a small plate on the wall they are set in, red until thrown
    const x = ox + (l.x / model.cell) * s,
      z = oy + (l.z / model.cell) * s,
      h = Math.max(4, s * 0.45);
    ctx.fillStyle = l.used ? PAL.leverDone : PAL.lever;
    ctx.strokeStyle = '#0d0f14';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.rect(x - h / 2, z - h / 2, h, h);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0d0f14';
    ctx.fillRect(x - 1, z - h / 2 + 1, 2, h - 2);
  }
  if (model.noise) {
    // the noise tell: how far a shot from the weapon in hand carries
    const x = ox + (model.noise.x / model.cell) * s,
      z = oy + (model.noise.z / model.cell) * s,
      r = (model.noise.r / model.cell) * s;
    ctx.strokeStyle = PAL.noise;
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.arc(x, z, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (model.pins?.length) {
    // where each line of the Journal's Log was said: a numbered disc on the cell the player stood in (the number is the one beside the line)
    const r = Math.max(8, s * 0.7);
    ctx.font = `${Math.round(r * 1.4)}px "Marrow Print", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 2;
    for (const pin of model.pins) {
      const x = ox + (pin.cx + 0.5) * s,
        z = oy + (pin.cz + 0.5) * s;
      ctx.fillStyle = '#0d0f14e6';
      ctx.strokeStyle = PAL.me;
      ctx.beginPath();
      ctx.arc(x, z, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PAL.me;
      ctx.fillText(String(pin.n), x, z + 1);
    }
    ctx.textBaseline = 'alphabetic';
  }
  for (const m of model.keyMarks ?? []) {
    // the key a tried door wants, in that door's colour
    const x = ox + (m.x / model.cell) * s,
      z = oy + (m.z / model.cell) * s,
      r = Math.max(6, s * 0.7);
    ctx.fillStyle = m.color;
    ctx.strokeStyle = m.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, z, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, z, r * 1.3, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawMarks(ctx, model.marks, (o) => [ox + (o.x / model.cell) * s, oy + (o.z / model.cell) * s], s);
  // player arrow: forward in world is (-sin yaw, -cos yaw) on (x, z)
  const px = ox + (model.player.x / model.cell) * s,
    pz = oy + (model.player.z / model.cell) * s,
    fx = -Math.sin(model.player.yaw),
    fz = -Math.cos(model.player.yaw),
    r = Math.max(6, s * 0.6);
  ctx.fillStyle = PAL.me;
  ctx.strokeStyle = '#0d0f14';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px + fx * r, pz + fz * r);
  ctx.lineTo(px - fx * r * 0.6 - fz * r * 0.6, pz - fz * r * 0.6 + fx * r * 0.6);
  ctx.lineTo(px - fx * r * 0.6 + fz * r * 0.6, pz - fz * r * 0.6 - fx * r * 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.font = `${type}px "Marrow Print", sans-serif`;
  ctx.fillStyle = PAL.text;
  ctx.textAlign = 'left';
  const side = Math.min(ox, W * 0.5 - 230); // (a wide map leaves room for its name and its numbers beside each other)
  const yCap = oy - 12;
  if (shareCaption) {
    ctx.fillText(captionName, Math.max(12, side), yCap);
    ctx.fillStyle = PAL.dim;
    ctx.textAlign = 'right';
    ctx.fillText(captionCounts, W - Math.max(12, side), yCap);
  } else {
    ctx.fillText(captionName, 12, yCap - type - 4);
    ctx.fillStyle = PAL.dim;
    ctx.fillText(captionCounts, 12, yCap);
  }
  ctx.textAlign = 'center';
  rows.forEach((row, i) => ctx.fillText(row, W / 2, oy + s * model.h + type * 1.3 * (i + 1)));
}
