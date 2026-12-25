// WHO IS ON THE MAP (the owner, 2026-12-24: "include enemies and pods marked on the minimap when you can see them ... in a enclosed building, cannot see, you
// open the window and see in the room, they appear"). A creature is marked while you see it; the mark stays where you last saw it and fades, so one that slips
// behind you is gone from the map as well. A shut pod you have seen stays marked until it opens. The simulation is only read.
import { ENEMIES } from '../engine/defs.js';
import { watched } from '../engine/gaze.js';
import { glassBetween } from '../engine/glass.js';
import { isShut, litK, podsOf } from '../engine/podbell.js';

export const MARKS = Object.freeze({ keep: 2.5, reach: 40 }); // seconds a mark outlives the sight of it; metres

export class MapMarks {
  constructor() {
    this.reset(null);
  }
  reset(w) {
    this.world = w;
    this.foes = new Map();
    this.pods = new Set();
  }
  /** what the map shows now: { foes: [{ x, z, k (1 = in sight, then fading), big }], pods: [{ x, z, lit (0..1), big }] } */
  update(w) {
    if (w !== this.world) this.reset(w);
    const p = w.player,
      seen = (o) => Math.hypot(o.x - p.x, o.z - p.z) < MARKS.reach && watched(w, o.x, o.z) && !glassBetween(w, o.x, o.z);
    for (const e of w.enemies) {
      if (e.state === 'dead' || ENEMIES[e.kind].peaceful) this.foes.delete(e.id);
      else if (seen(e)) this.foes.set(e.id, { x: e.x, z: e.z, at: w.time, big: ENEMIES[e.kind].hp >= 150 });
    }
    const foes = [],
      pods = [];
    for (const [id, m] of this.foes) {
      const k = 1 - (w.time - m.at) / MARKS.keep;
      if (k > 0 && k <= 1) foes.push({ x: m.x, z: m.z, k, big: m.big });
      else this.foes.delete(id);
    }
    if (w.map.bell)
      for (const q of podsOf(w)) {
        if (!isShut(w, q)) continue;
        if (!this.pods.has(q.key) && seen(q)) this.pods.add(q.key);
        if (this.pods.has(q.key)) pods.push({ x: q.x, z: q.z, lit: litK(w, q), big: q.look === 'heavy' });
      }
    return { foes, pods };
  }
}

export const MARK_COLOR = Object.freeze({ foe: '#ff4636', pod: '#b48cf0', lit: '#7dffe0', ink: '#0d0f14' });
/** the marks on a canvas; `P(o)` gives the pixel of { x, z } in metres or null when it is off the map; `s` = a cell in pixels */
export function drawMarks(ctx, marks, P, s) {
  if (!marks) return;
  ctx.lineWidth = 1;
  ctx.strokeStyle = MARK_COLOR.ink;
  for (const q of marks.pods) {
    // a drop hanging from its point
    const at = P(q);
    if (!at) continue;
    const h = Math.max(3, s * (q.big ? 0.95 : 0.6));
    ctx.fillStyle = q.lit > 0.25 ? MARK_COLOR.lit : MARK_COLOR.pod;
    ctx.beginPath();
    ctx.moveTo(at[0], at[1] - h * 1.4);
    ctx.lineTo(at[0] + h * 0.8, at[1] + h * 0.2);
    ctx.lineTo(at[0], at[1] + h);
    ctx.lineTo(at[0] - h * 0.8, at[1] + h * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  for (const m of marks.foes) {
    const at = P(m);
    if (!at) continue;
    ctx.globalAlpha = 0.25 + 0.75 * m.k;
    ctx.fillStyle = MARK_COLOR.foe;
    ctx.beginPath();
    ctx.arc(at[0], at[1], Math.max(2.5, s * (m.big ? 0.85 : 0.5)), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
