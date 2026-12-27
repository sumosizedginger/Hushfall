// Touch controls. PURE: finger events in, the same plain data the controller produces out (an analog move, a look, actions pressed and released), so
// the shell feeds it into the SAME InputState the keyboard and the pad use and the simulation never knows a screen was touched.
// Everything here runs in node with fake fingers (tests/touch.test.js).
//
//   left thumb  : a FLOATING stick. It appears wherever the thumb lands on the stick side and moves the player; the sim reads it as the same analog
//                 move the pad's left stick makes.
//   right thumb : drag anywhere that is not a button to LOOK (a finger-sized swipe turns the view; sensitivity and invert are settings).
//   buttons     : fire and aim are HELD; use, melee, loads, lamp, pause and map are TAPS; sprint is a LATCH (tap on, tap off, ends by itself when the
//                 stick is let go, as on the pad); the weapon button is the weapon wheel: a tap is "last weapon", a hold opens the wheel and the finger
//                 that holds it chooses the segment by sliding (the same Wheel as the pad and the mouse, wheel.js).
//   There is no jump in HUSHFALL: "sprint" is the only extra move.
// Many fingers at once is the whole point: move + look + fire is three pointers, each with its own role from the moment it lands.

import { deadzone } from './gamepad.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export const TOUCH_UI_MODES = ['auto', 'on', 'off'];
/**
 * the settings: ui = when the buttons are drawn (mobile.js touchUiVisible); size = a scale on every button and on the stick; opacity = how much of
 * the game shows through them; leftHanded = swap the sides; lookSens / invertY = the look; deadzone = the stick's dead centre
 */
export const TOUCH_SETTINGS = { ui: 'auto', size: 1, opacity: 0.6, leftHanded: false, lookSens: 1, invertY: false, deadzone: 0.12 };
export function sanitizeTouch(raw) {
  const d = TOUCH_SETTINGS,
    r = raw && typeof raw === 'object' ? raw : {},
    num = (v, a, b, def) => (Number.isFinite(v) ? clamp(v, a, b) : def);
  return {
    ui: TOUCH_UI_MODES.includes(r.ui) ? r.ui : d.ui,
    size: num(r.size, 0.6, 1.6, d.size),
    opacity: num(r.opacity, 0.2, 1, d.opacity),
    leftHanded: r.leftHanded === true,
    lookSens: num(r.lookSens, 0.3, 3, d.lookSens),
    invertY: r.invertY === true,
    deadzone: num(r.deadzone, 0.02, 0.4, d.deadzone),
  };
}

/** radians of turn per pixel of finger travel at lookSens 1 (a mouse is 0.0022 per pixel; a thumb travels less, so a swipe is worth more) */
export const LOOK_PER_PX = 0.0058;
/** how far a finger slides from the weapon button to reach the rim of the wheel, as a share of the short side of the screen */
export const WHEEL_REACH = 0.22;
/** the stick: its radius as a share of the short side; past 1.5 radii the stick's centre follows the thumb */
export const STICK_R = 0.15;

/**
 * THE LAYOUT: plain data. Units are shares of the short side of the screen (so a phone and a tablet look alike); `ox` is the distance from the
 * HAND's edge (right for a right-handed player), `oy` from the bottom (or the top for edge 't'). `side: 'move'` puts a button on the stick's side.
 * kind: hold | tap | latch | wheel
 */
export const TOUCH_LAYOUT = [
  { id: 'fire', action: 'fire', kind: 'hold', label: 'FIRE', ox: 0.17, oy: 0.2, r: 0.115 },
  { id: 'aim', action: 'aim', kind: 'hold', label: 'AIM', ox: 0.1, oy: 0.46, r: 0.08 },
  { id: 'use', action: 'use', kind: 'tap', label: 'USE', ox: 0.37, oy: 0.12, r: 0.078 },
  { id: 'weapon', action: 'weaponLast', kind: 'wheel', label: 'GUNS', ox: 0.4, oy: 0.31, r: 0.075 },
  { id: 'melee', action: 'melee', kind: 'tap', label: 'MELEE', ox: 0.26, oy: 0.44, r: 0.065 },
  { id: 'load', action: 'load', kind: 'tap', label: 'LOAD', ox: 0.6, oy: 0.12, r: 0.06 },
  { id: 'reload', action: 'reload', kind: 'tap', label: 'RELOAD', ox: 0.57, oy: 0.425, r: 0.06 },
  { id: 'lamp', action: 'lamp', kind: 'tap', label: 'LAMP', ox: 0.6, oy: 0.28, r: 0.06 },
  { id: 'sprint', action: 'sprint', kind: 'latch', label: 'RUN', ox: 0.1, oy: 0.5, r: 0.065, side: 'move' },
  { id: 'jump', action: 'jump', kind: 'tap', label: 'JUMP', ox: 0.42, oy: 0.53, r: 0.07 },
  { id: 'crouch', action: 'crouch', kind: 'hold', label: 'DUCK', ox: 0.1, oy: 0.7, r: 0.065, side: 'move' },
  { id: 'pause', action: 'pause', kind: 'tap', label: 'II', ox: 0.07, oy: 0.07, r: 0.05, edge: 't' },
  { id: 'map', action: 'map', kind: 'tap', label: 'MAP', ox: 0.2, oy: 0.07, r: 0.05, edge: 't' },
];
/** every action the layout can press is one InputState knows (a test holds this) */
export const TOUCH_ACTIONS = TOUCH_LAYOUT.map((b) => b.action);
/**
 * how a hint names an action for a player on the touch controls: "the AIM button". Actions with no button of their own (the numbered weapon keys,
 * the next or last weapon) are reached through the GUNS button; anything else falls back to the action's own name.
 */
export function touchName(action) {
  const b = TOUCH_LAYOUT.find((x) => x.action === action);
  if (b) return b.id === 'pause' ? 'the pause button' : `the ${b.label} button`;
  if (/^weapon/.test(action)) return 'the GUNS button';
  return action;
}

/**
 * The layout in pixels for a screen. `safe` = the notch and home-bar insets in pixels { left, right, top, bottom }. A button is kept fully on the
 * screen. Returns { buttons: [{ id, action, kind, label, x, y, r }], stick: { side: 'l' | 'r', x0, x1, r }, unit }.
 */
export function resolveLayout(vw, vh, settings = TOUCH_SETTINGS, safe = {}) {
  const s = { ...TOUCH_SETTINGS, ...settings },
    unit = Math.min(vw, vh) * s.size,
    sa = { left: 0, right: 0, top: 0, bottom: 0, ...safe },
    handRight = !s.leftHanded;
  const buttons = TOUCH_LAYOUT.map((b) => {
    const onHand = b.side !== 'move' ? handRight : !handRight, // true: measured from the right edge
      r = b.r * unit,
      x = onHand ? vw - sa.right - b.ox * unit : sa.left + b.ox * unit,
      y = b.edge === 't' ? sa.top + b.oy * unit : vh - sa.bottom - b.oy * unit;
    return {
      id: b.id,
      action: b.action,
      kind: b.kind,
      label: b.label,
      x: clamp(x, sa.left + r, vw - sa.right - r),
      y: clamp(y, sa.top + r, vh - sa.bottom - r),
      r,
    };
  });
  // the stick lives on the half of the screen the hand-less thumb is on (the left for a right-handed player), but not the top strip
  const stickSide = handRight ? 'l' : 'r';
  return {
    buttons,
    stick: { side: stickSide, x0: stickSide === 'l' ? 0 : vw / 2, x1: stickSide === 'l' ? vw / 2 : vw, r: STICK_R * Math.min(vw, vh) * s.size },
    unit,
  };
}

export class TouchDevice {
  constructor(settings = TOUCH_SETTINGS) {
    this.settings = sanitizeTouch(settings);
    this.vw = 800;
    this.vh = 400;
    this.safe = {};
    this.relayout();
    this.reset();
  }
  reset() {
    this.fingers = new Map(); // pointer id -> { role: 'stick' | 'look' | 'button', btn, x, y, ox, oy }
    this.latched = new Set(); // sprint
    this.stickPid = null;
    this.stickEngaged = false;
    this.lookDx = 0;
    this.lookDy = 0;
    this.queue = { pressed: [], released: [] };
    this.dirty = false;
  }
  setSettings(s) {
    this.settings = sanitizeTouch(s);
    this.relayout();
  }
  resize(vw, vh, safe = {}) {
    this.vw = vw;
    this.vh = vh;
    this.safe = safe;
    this.relayout();
  }
  relayout() {
    this.layout = resolveLayout(this.vw, this.vh, this.settings, this.safe);
    this.byId = new Map(this.layout.buttons.map((b) => [b.id, b]));
  }
  /** which button is under a point (a little forgiving: a thumb is bigger than a circle), the nearest wins */
  hit(x, y) {
    let best = null,
      bd = Infinity;
    for (const b of this.layout.buttons) {
      const d = Math.hypot(x - b.x, y - b.y);
      if (d <= b.r * 1.18 && d < bd) {
        best = b;
        bd = d;
      }
    }
    return best;
  }
  inStickZone(x, y) {
    const z = this.layout.stick;
    return x >= z.x0 && x <= z.x1 && y > this.vh * 0.14; // not the top strip: pause and map live there
  }
  press(action) {
    this.queue.pressed.push(action);
  }
  release(action) {
    this.queue.released.push(action);
  }
  /**
   * A finger event: { type: 'down' | 'move' | 'up' | 'cancel', id, x, y } in CSS pixels of the screen. Returns true when the touch landed on the
   * controls (so the shell can stop it scrolling or selecting the page).
   */
  event(e) {
    const { type, id, x, y } = e;
    this.dirty = true;
    if (type === 'down') {
      if (this.fingers.has(id)) this.end(id); // a lost 'up': tidy first
      const b = this.hit(x, y);
      if (b) {
        this.fingers.set(id, { role: 'button', btn: b, x, y, ox: x, oy: y });
        if (b.kind === 'latch') {
          if (this.latched.has(b.id)) {
            this.latched.delete(b.id);
            this.release(b.action);
          } else {
            this.latched.add(b.id);
            this.stickEngaged = Math.hypot(...this.stickVec()) > 0.25;
            this.press(b.action);
          }
        } else this.press(b.action); // hold, tap and the weapon button all press at once
        return true;
      }
      if (this.stickPid == null && this.inStickZone(x, y)) {
        this.stickPid = id;
        this.fingers.set(id, { role: 'stick', x, y, ox: x, oy: y });
        return true;
      }
      this.fingers.set(id, { role: 'look', x, y, ox: x, oy: y });
      return true;
    }
    const f = this.fingers.get(id);
    if (!f) return false;
    if (type === 'move') {
      if (f.role === 'look') {
        this.lookDx += x - f.x;
        this.lookDy += y - f.y;
      } else if (f.role === 'stick') {
        // a thumb dragged far past the rim drags the stick's centre with it, so a long run never needs a re-grab
        const R = this.layout.stick.r,
          dx = x - f.ox,
          dy = y - f.oy,
          m = Math.hypot(dx, dy);
        if (m > R * 1.5) {
          const k = (R * 1.5) / m;
          f.ox = x - dx * k;
          f.oy = y - dy * k;
        }
      }
      f.x = x;
      f.y = y;
      return true;
    }
    this.end(id); // up | cancel
    return true;
  }
  end(id) {
    const f = this.fingers.get(id);
    if (!f) return;
    this.fingers.delete(id);
    if (f.role === 'stick') this.stickPid = null;
    if (f.role === 'button' && f.btn.kind !== 'latch') this.release(f.btn.action);
  }
  /** the stick as a vector -1..1 (x right, forward up), dead zone applied */
  stickVec() {
    const f = this.stickPid != null ? this.fingers.get(this.stickPid) : null;
    if (!f) return [0, 0];
    const R = this.layout.stick.r,
      [x, y] = deadzone(clamp((f.x - f.ox) / R, -1, 1), clamp((f.y - f.oy) / R, -1, 1), this.settings.deadzone),
      m = Math.hypot(x, y),
      k = m > 1 ? 1 / m : 1;
    return [x * k || 0, -y * k || 0];
  }
  /** the finger holding the weapon button, as a vector in the wheel's own frame (x right, y DOWN, -1..1), or null */
  wheelVec() {
    for (const f of this.fingers.values())
      if (f.role === 'button' && f.btn.kind === 'wheel') {
        const reach = WHEEL_REACH * Math.min(this.vw, this.vh) * this.settings.size,
          x = clamp((f.x - f.ox) / reach, -1, 1),
          y = clamp((f.y - f.oy) / reach, -1, 1),
          m = Math.hypot(x, y);
        return m > 1 ? [x / m, y / m] : [x, y];
      }
    return null;
  }
  /**
   * One frame. Returns { active, move: [x, forward], look: [dyaw, dpitch], actions: { pressed: [action], released: [action] }, wheel: [x, y] | null }.
   * `scale` multiplies the look (the sights, aim assist). `playing` false (a menu is up) releases everything and reports nothing.
   */
  poll(scale = 1, playing = true) {
    if (!playing) {
      const held = [...this.fingers.values()].filter((f) => f.role === 'button' && f.btn.kind !== 'latch').map((f) => f.btn.action);
      const out = {
        active: false,
        move: [0, 0],
        look: [0, 0],
        actions: { pressed: [], released: [...held, ...this.latched].map((a) => this.actionOf(a)) },
        wheel: null,
      };
      this.reset();
      return out;
    }
    const move = this.stickVec(),
      mag = Math.hypot(move[0], move[1]);
    if (this.latched.has('sprint')) {
      if (mag > 0.25) this.stickEngaged = true;
      else if (this.stickEngaged && mag < 0.1) {
        this.latched.delete('sprint');
        this.release('sprint'); // let go of the stick: the run ends by itself
        this.stickEngaged = false;
      }
    }
    const s = this.settings,
      k = LOOK_PER_PX * s.lookSens * scale,
      look = [-this.lookDx * k || 0, -this.lookDy * k * (s.invertY ? -1 : 1) || 0]; // (`|| 0`: no negative zero)
    this.lookDx = this.lookDy = 0;
    const actions = this.queue;
    this.queue = { pressed: [], released: [] };
    const active = this.dirty || this.fingers.size > 0;
    this.dirty = false;
    return { active, move, look, actions, wheel: this.wheelVec() };
  }
  /** a held button, latched run or finger still down: for the drawing */
  view() {
    const down = new Set([...this.fingers.values()].filter((f) => f.role === 'button').map((f) => f.btn.id));
    const st = this.stickPid != null ? this.fingers.get(this.stickPid) : null,
      R = this.layout.stick.r;
    let knob = null;
    if (st) {
      const dx = st.x - st.ox,
        dy = st.y - st.oy,
        m = Math.hypot(dx, dy),
        k = m > R ? R / m : 1;
      knob = [st.ox + dx * k, st.oy + dy * k];
    }
    return {
      buttons: this.layout.buttons.map((b) => ({ ...b, down: down.has(b.id), latched: this.latched.has(b.id) })),
      stick: st ? { base: [st.ox, st.oy], knob, r: R } : null,
      zone: this.layout.stick,
    };
  }
  actionOf(idOrAction) {
    return this.byId.get(idOrAction)?.action ?? idOrAction;
  }
  /** nothing is held (for the pause, a lost focus, a switch to the pad) */
  releaseAll() {
    const heldButtons = [...this.fingers.values()].filter((f) => f.role === 'button' && f.btn.kind !== 'latch').map((f) => f.btn.action),
      held = [...new Set([...heldButtons, ...[...this.latched].map((id) => this.actionOf(id))])];
    this.reset();
    this.queue.released.push(...held);
  }
}
