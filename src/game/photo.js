// PHOTO MODE (the owner, 2026-12-23): the world stops, the gun and the text go, and the camera is yours: fly, zoom, tilt, take the picture. Pure: main.js feeds
// it the keys, the mouse and the pad, and hands its pose to the view (view.js `setCinematic`). Nothing here touches the simulation.
export const PHOTO = Object.freeze({
  speed: 6, // metres a second
  fast: 3.2, // with Shift
  ease: 9, // how quickly it starts and stops
  leash: 90, // metres from the player: the level is behind you past that
  low: -0.35, // just over the water
  high: 60,
  fov: [12, 100], // the zoom's ends, degrees
  tilt: 0.7, // radians a second
  pitch: 1.55,
});
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/** what the keys do while the camera flies (fixed: they are written on the screen) */
export const PHOTO_KEYS = Object.freeze({
  KeyW: ['fwd', 1], ArrowUp: ['fwd', 1], KeyS: ['fwd', -1], ArrowDown: ['fwd', -1],
  KeyD: ['side', 1], ArrowRight: ['side', 1], KeyA: ['side', -1], ArrowLeft: ['side', -1],
  Space: ['up', 1], KeyC: ['up', -1], ControlLeft: ['up', -1],
  KeyQ: ['roll', 1], KeyE: ['roll', -1], KeyZ: ['roll', 1], ShiftLeft: ['fast', 1], ShiftRight: ['fast', 1],
}); // prettier-ignore

export class PhotoCamera {
  /** `eye` = { x, y, z, yaw, pitch, fov }: where the player was looking from */
  constructor(eye) {
    this.home = { x: eye.x, z: eye.z };
    this.pose = { ...eye, roll: 0 };
    this.v = { x: 0, y: 0, z: 0 };
    this.down = new Set();
    this.shots = 0;
    this.help = true;
    this.peel = 0; // the X-ray: which of xray.js PEELS
  }
  key(code, on) {
    if (!PHOTO_KEYS[code]) return false;
    if (on) this.down.add(code);
    else this.down.delete(code);
    return true;
  }
  /** the hand turns it: slower the closer it is zoomed */
  look(dx, dy) {
    const p = this.pose,
      k = Math.tan((p.fov * Math.PI) / 360) / Math.tan((75 * Math.PI) / 360);
    p.yaw -= dx * k;
    p.pitch = clamp(p.pitch - dy * k, -PHOTO.pitch, PHOTO.pitch);
  }
  /** steps of the wheel: over 0 comes closer */
  zoom(n) {
    this.pose.fov = clamp(this.pose.fov * 0.92 ** n, ...PHOTO.fov);
  }
  /** `pad` = { side, fwd, up } -1..1, added to the keys */
  step(dt, pad = null) {
    const want = { fwd: pad?.fwd ?? 0, side: pad?.side ?? 0, up: pad?.up ?? 0, roll: 0, fast: 0 },
      p = this.pose;
    for (const c of this.down) want[PHOTO_KEYS[c][0]] += PHOTO_KEYS[c][1];
    const L = Math.max(1, Math.hypot(want.fwd, want.side, want.up)),
      s = (PHOTO.speed * (want.fast ? PHOTO.fast : 1)) / L,
      cy = Math.cos(p.yaw),
      sy = Math.sin(p.yaw),
      cp = Math.cos(p.pitch),
      go = {
        x: (-sy * cp * want.fwd + cy * want.side) * s,
        y: (Math.sin(p.pitch) * want.fwd + want.up) * s,
        z: (-cy * cp * want.fwd - sy * want.side) * s,
      },
      k = 1 - Math.exp(-PHOTO.ease * dt);
    for (const a of ['x', 'y', 'z']) {
      this.v[a] += (go[a] - this.v[a]) * k;
      p[a] += this.v[a] * dt;
    }
    p.y = clamp(p.y, PHOTO.low, PHOTO.high);
    const dx = p.x - this.home.x,
      dz = p.z - this.home.z,
      d = Math.hypot(dx, dz);
    if (d > PHOTO.leash) {
      p.x = this.home.x + (dx * PHOTO.leash) / d;
      p.z = this.home.z + (dz * PHOTO.leash) / d;
    }
    p.roll = clamp(p.roll + want.roll * PHOTO.tilt * dt, -Math.PI, Math.PI);
    return p;
  }
}
/** the file's name: hushfall-marrow-quay-20261224-153012.png */
export function photoName(mapName, date) {
  const n = (v) => String(v).padStart(2, '0'),
    slug = String(mapName || 'level').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); // prettier-ignore
  return `hushfall-${slug}-${date.getFullYear()}${n(date.getMonth() + 1)}${n(date.getDate())}-${n(date.getHours())}${n(date.getMinutes())}${n(date.getSeconds())}.png`;
}
export const PHOTO_HELP = {
  keys: 'WASD fly · Space / C up, down · Shift fast · mouse look · wheel zoom · Q / E tilt · X peels the picture apart · click or Enter SAVES THE PICTURE · H hides this · Esc back',
  pad: 'Left stick fly · right stick look · triggers up, down · D-pad zoom · X peels the picture apart · A SAVES THE PICTURE · B back',
};
