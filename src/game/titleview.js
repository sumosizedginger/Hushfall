// THE TITLE IS THE PLACE. Behind the title stands the level its buttons lead to (main.js warmUp builds it there anyway, so that Play answers at once): once its
// first picture is drawn the painting fades and the real thing is there, lamps, water, bell and all. The world it draws is the throwaway one the view was made
// with; only its clock goes, nothing in it lives. The level that is played gets its own world (GameView.take), so nothing seen here can change a game.
// The shots are pure numbers (node tests); TitleView holds the clock and the picture rate.

/**
 * `at` where the camera stands and `look` what it looks at, in map cells; `eye` and `ty` their heights in metres; `fov` up and down; `narrow` what to look at
 * (cell, cell, height) when the window is taller than wide: the words stand over the sky then, and the place below them. A level without a shot keeps the painting
 */
const place = (at, look, eye, up) => {
  const far = 2 * Math.hypot(look[0] - at[0], look[1] - at[1]);
  return { at, look, eye, ty: eye + far * up, fov: 60, narrow: [...look, eye + far * (up + 0.16)] };
};
export const TITLE_SHOTS = {
  C1E1M01: { at: [18.4, 20], look: [17.6, 8], eye: 1.4, ty: 8.2, fov: 58, narrow: [25, 6, 20] }, // the bell, over the shed with the name on it
  C1E1M02: place([30, 47], [38, 29], 2.2, 0), // the locked pod over the counter, and the light from the high windows
  C1E1M03: place([8.5, 25.5], [20.3, 23.5], 2.1, 0.08), // the market street and its clock
  C1E1M04: place([57.5, 24.5], [63.3, 14], 7.1, 0), // the round room, from the gallery
  C1E1M05: place([7.5, 61.5], [18.7, 57.2], 1.6, 0.1), // the foot of the hill, the wall the root climbs, and the boat
};
const RATE = 1 / 31, // thirty pictures a second is plenty for a harbour at night
  SWAY = 2.6, // seconds before a touch of the bell may move it again
  SLOW = 0.12; // a computer that needs this long for a picture keeps the last one

/** where the camera is at `t` seconds: it breathes, half a metre to a side in forty seconds. `cell` = metres a cell */
export function titlePose(shot, t, aspect, cell = 2, still = false) {
  const wide = Math.max(0, Math.min(1, (aspect - 0.9) / 0.8)),
    to = shot.look.map((v, i) => (shot.narrow[i] + (v - shot.narrow[i]) * wide) * cell),
    ty = shot.narrow[2] + (shot.ty - shot.narrow[2]) * wide,
    at = shot.at.map((v) => v * cell),
    dx = to[0] - at[0],
    dz = to[1] - at[1],
    far = Math.hypot(dx, dz),
    side = still ? 0 : 0.5 * Math.sin((t * 2 * Math.PI) / 40),
    x = at[0] - (dz / far) * side,
    z = at[1] + (dx / far) * side,
    y = shot.eye + (still ? 0 : 0.1 * Math.sin((t * 2 * Math.PI) / 23));
  return { x, y, z, yaw: Math.atan2(-(to[0] - x), -(to[1] - z)), pitch: Math.atan2(ty - y, Math.hypot(to[0] - x, to[1] - z)), fov: shot.fov };
}

export class TitleView {
  constructor(onLive = () => {}) {
    this.onLive = onLive;
    this.reset();
  }
  reset() {
    this.t = this.wait = this.slow = 0;
    this.live = this.frozen = false;
    this.swung = -99;
    this.onLive(false);
  }
  /** a frame of the title. `view` the level behind it, drawn once already; `raw` the seconds since the last frame; `redraw` the window changed */
  step(view, raw, { aspect = 16 / 9, still = false, redraw = false } = {}) {
    const shot = TITLE_SHOTS[view?.map?.id];
    if (!shot) return false;
    this.wait += Math.min(raw, 0.25);
    if (this.live && !redraw && (this.frozen || still || this.wait < RATE)) return true;
    const dt = Math.min(this.wait, 0.1);
    this.wait = 0;
    this.t += dt;
    view.world.time += dt;
    view.setCinematic(titlePose(shot, this.t, aspect, view.world.map.cell, still));
    view.render(view.world, 1, dt);
    this.slow = this.live && raw > SLOW ? this.slow + 1 : 0;
    if (this.slow > 12) this.frozen = true;
    if (!this.live) {
      this.live = true;
      this.onLive(true);
    }
    return true;
  }
  /** pointing at a difficulty: the bell moves on its beam, and says nothing */
  sway(view) {
    const bell = this.live && !this.frozen && view?.world.targets?.bell;
    if (!bell || this.t - this.swung < SWAY) return false;
    this.swung = this.t;
    bell.toll = view.world.time;
    bell.soft = true;
    return true;
  }
}
