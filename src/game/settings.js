// Player settings, versioned like saves. Invalid or foreign data falls back to defaults and says so; it never half-loads.
import { DEFAULT_BINDINGS, ACTIONS } from '../engine/input.js';
import { PAD_SETTINGS, defaultPadBindings, sanitizePadBindings } from './gamepad.js';
import { defaultCrosshair, sanitizeCrosshair } from './crosshair.js';
import { sanitizeMinimap } from './minimap.js';
import { TOUCH_SETTINGS, sanitizeTouch } from './touch.js';

export const SETTINGS_VERSION = 1;
export const RESOLUTIONS = [320, 400, 480, 640, 800, 960]; // (960 is the default since 2026-12-22, the owner's word: faces, hands and brick read)
export const defaultSettings = (prefersReducedMotion = false) => ({
  version: SETTINGS_VERSION,
  sensitivity: 1,
  masterVolume: 0.8,
  sfxVolume: 1,
  musicVolume: 0.6,
  internalWidth: 960,
  outline: true,
  paint: true,
  aimToggle: false,
  sprintToggle: false,
  crouchToggle: false, // press to crouch, press to stand (the movement kit)
  fov: 70,
  brightness: 1,
  bindings: JSON.parse(JSON.stringify(DEFAULT_BINDINGS)),
  wheelSlow: true,
  autoReload: true, // an empty gun is loaded again without being asked (off: it clicks, and R loads it)
  wheelToggle: false, // the weapon wheel: slow/freeze time while open (owner decision D7); toggle-to-open instead of hold
  blockHelp: true, // the white star that says NOW to somebody with a melee weapon in hand, and the hint that goes with it (the owner, 2026-12-29)
  ghost: true, // a level played again: your best run of it runs with you (game/ghost.js; the owner, 2026-12-29)
  journalPause: true, // Tab opens the Journal and pauses (off: the old live map over the running game)
  minimap: 'small', // the corner map (minimap.js): off | small | large
  coldOpenSeen: false, // the cold open has been shown (it plays before the first level of a new game, once)
  cinematics: 'once', // the story scenes (cinematics.js): once (the first time) | always | off
  gamepad: { ...PAD_SETTINGS },
  padBindings: defaultPadBindings(), // the controller (gamepad.js)
  touch: { ...TOUCH_SETTINGS }, // the on-screen controls of a phone or tablet (touch.js): when, size, opacity, look speed, invert, left-handed
  playLog: false, // the opt-in play log (playlog.js): off unless the player turns it on; nothing is ever sent
  autoQuality: true, // step the render width down by itself when the frame time stays high (quality.js), and back up when it is quiet
  textSize: 'normal', // the HUD's text: normal | large | larger
  reducedMotion: prefersReducedMotion, // no camera shake, a gentler hurt flash and muzzle light
  captions: false, // the sounds that matter as words on the screen (captions.js)
  firstRunSeen: false, // the first-run line has been shown (it comes once, with the first level of a new game)
  rawMouse: true, // ask for the mouse without the system's acceleration where the browser offers it
  mouseInvertY: false,
  adsSens: 1, // invert the mouse; the sensitivity through the sights, as a share of the one that matches the zoom
  checkpoints: true, // keep a checkpoint at a gate, a key, a silenced bell; death goes back to it
  palette: 'standard', // the colours that carry meaning (render/palette.js)
  reduceFlashes: false, // what flares brightly, separate from what moves
  fireToggle: false, // press to hold the trigger down, press to let go
  guardToggle: false, // the same for a raised guard
  captionSize: 'normal', // normal | large | larger
  captionPlate: true, // a dark plate behind captions and subtitles
  hints: true, // the one-line hint the first time a system matters
  hintsSeen: {},
  safeCrouch: true, // (settings without it were saved while crouch was on left Ctrl: fromBeforeSafeCrouch)
  trainingOffered: false,
  trainingDone: false,
  hitMarks: true, // a mark at the crosshair and a tick for every blow you land
  gore: 'full', // full | reduced: a big enough blow bursts a body, or it never does
  headBob: 'full', // full | gentle | off (reduced motion turns it off whatever this says)
  crosshair: defaultCrosshair(), // / V2: style, size, colour, opacity of the crosshair (crosshair.js)
});
const clamp = (x, a, b, d) => (Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : d);

/*
 * 1.0.1, the movement kit: settings saved by 1.0.0 hold Space on Use (keyboard) and A / Cross on Use (pad), so the new Jump found its default taken
 * and got no key at all (the owner, 2026-12-07: "Jump is not working"). For settings saved before the kit (no `jump` stored), every control the
 * player never changed (still equal to its 1.0.0 default) is forgotten here, so it takes the 1.0.1 default; a control they changed stays theirs.
 */
const OLD_KEYS = { use: ['KeyE', 'Space'] };
const OLD_PAD = { use: ['Pad0'], lamp: ['Pad1'], load: ['Pad2'] };
const same = (a, b) => Array.isArray(a) && a.length === b.length && a.every((c, i) => c === b[i]);
export function fromBeforeMovementKit(raw) {
  if (!raw || typeof raw !== 'object') return raw;
  const out = { ...raw };
  const forget = (stored, old) => {
    if (!stored || typeof stored !== 'object' || 'jump' in stored) return stored;
    const next = { ...stored };
    for (const [a, v] of Object.entries(old)) if (same(next[a], v)) delete next[a];
    return next;
  };
  out.bindings = forget(raw.bindings, OLD_KEYS);
  out.padBindings = forget(raw.padBindings, OLD_PAD);
  return out;
}

/** 2026-12-27: crouch was on left Ctrl, and Ctrl with W closes the browser's tab. Whoever never changed it gets C alone; a key they chose stays theirs. */
export function fromBeforeSafeCrouch(raw) {
  if (!raw || typeof raw !== 'object' || 'safeCrouch' in raw || !same(raw.bindings?.crouch, ['ControlLeft', 'KeyC'])) return raw;
  return { ...raw, bindings: { ...raw.bindings, crouch: ['KeyC'] } };
}

/** 2026-12-22: F9 is the bug button and quick load moved to F6. Settings saved before that hold F9 on quick load; a load key the player chose stays theirs. */
export function fromBeforeBugButton(raw) {
  const b = raw?.bindings;
  if (!b || typeof b !== 'object' || 'bug' in b || !same(b.quickLoad, ['F9'])) return raw;
  const bindings = { ...b };
  delete bindings.quickLoad;
  return { ...raw, bindings };
}

/** Validate + repair a parsed object field by field. Returns {settings, notes[]}. */
export function sanitizeSettings(raw0, prefersReducedMotion = false) {
  const raw = fromBeforeSafeCrouch(fromBeforeBugButton(fromBeforeMovementKit(raw0)));
  const d = defaultSettings(prefersReducedMotion),
    notes = [];
  if (!raw || raw.version !== SETTINGS_VERSION) return { settings: d, notes: [`settings version ${raw?.version} not supported; defaults used`] };
  const s = { ...d };
  s.sensitivity = clamp(raw.sensitivity, 0.1, 4, d.sensitivity);
  s.masterVolume = clamp(raw.masterVolume, 0, 1, d.masterVolume);
  s.sfxVolume = clamp(raw.sfxVolume, 0, 1, d.sfxVolume);
  s.musicVolume = clamp(raw.musicVolume, 0, 1, d.musicVolume);
  s.internalWidth = RESOLUTIONS.includes(raw.internalWidth) ? raw.internalWidth : d.internalWidth;
  s.fov = clamp(raw.fov, 60, 105, d.fov);
  s.brightness = clamp(raw.brightness, 0.6, 1.8, d.brightness);
  s.outline = raw.outline !== false;
  s.paint = raw.paint !== false;
  s.aimToggle = raw.aimToggle === true;
  s.sprintToggle = raw.sprintToggle === true;
  s.crouchToggle = raw.crouchToggle === true;
  // bindings are repaired per action: a missing/invalid action falls back to its default, custom ones are kept
  if (raw.bindings && typeof raw.bindings === 'object') {
    const fixed = [];
    for (const a of ACTIONS) {
      const v = raw.bindings[a];
      if (Array.isArray(v) && v.every((c) => typeof c === 'string')) s.bindings[a] = v;
      else if (v !== undefined) fixed.push(a);
    }
    if (fixed.length) notes.push('key bindings invalid for ' + fixed.join(', ') + '; defaults used for those');
    // an action added since these settings were saved (melee, last weapon, slot 6) comes with its default key, unless the player already gave that
    // key to something else
    const stored = ACTIONS.filter((a) => Array.isArray(raw.bindings[a])),
      taken = new Set(stored.flatMap((a) => s.bindings[a]));
    for (const a of ACTIONS) if (!stored.includes(a)) s.bindings[a] = s.bindings[a].filter((c) => !taken.has(c));
  } else if (raw.bindings) notes.push('key bindings invalid; defaults used');
  {
    // one key, one action (the pad's bindings already were). The first action in the list keeps a shared code; an action left with none gets its
    // default keys back unless another action holds them
    const assigned = new Set(ACTIONS.flatMap((a) => s.bindings[a]));
    const taken = new Set();
    for (const a of ACTIONS) {
      let codes = s.bindings[a].filter((c) => !taken.has(c));
      if (!codes.length) codes = DEFAULT_BINDINGS[a].filter((c) => !taken.has(c) && !assigned.has(c));
      s.bindings[a] = codes;
      for (const c of codes) taken.add(c);
    }
  }
  s.wheelSlow = raw.wheelSlow !== false;
  s.blockHelp = raw.blockHelp !== false;
  s.ghost = raw.ghost !== false;
  s.journalPause = raw.journalPause !== false;
  s.wheelToggle = raw.wheelToggle === true;
  s.autoReload = raw.autoReload !== false;
  s.minimap = sanitizeMinimap(raw.minimap);
  s.cinematics = ['once', 'always', 'off'].includes(raw.cinematics) ? raw.cinematics : 'once';
  s.coldOpenSeen = raw.coldOpenSeen === true;
  {
    const g = raw.gamepad && typeof raw.gamepad === 'object' ? raw.gamepad : {},
      P = PAD_SETTINGS;
    s.gamepad = {
      enabled: g.enabled !== false,
      lookRate: clamp(g.lookRate, 1, 8, P.lookRate),
      deadzone: clamp(g.deadzone, 0.05, 0.5, P.deadzone),
      curve: clamp(g.curve, 1, 3, P.curve),
      invertY: g.invertY === true,
      assist: clamp(g.assist, 0, 1, P.assist),
      vibration: g.vibration !== false,
      glyphs: ['auto', 'ps', 'xbox'].includes(g.glyphs) ? g.glyphs : 'auto',
    };
  }
  s.padBindings = sanitizePadBindings(raw.padBindings);
  s.touch = sanitizeTouch(raw.touch); // an older save has none: the defaults
  s.playLog = raw.playLog === true;
  s.autoQuality = raw.autoQuality !== false;
  s.textSize = ['normal', 'large', 'larger'].includes(raw.textSize) ? raw.textSize : d.textSize;
  s.reducedMotion = typeof raw.reducedMotion === 'boolean' ? raw.reducedMotion : d.reducedMotion;
  s.captions = raw.captions === true;
  s.firstRunSeen = raw.firstRunSeen === true;
  s.checkpoints = raw.checkpoints !== false;
  s.palette = ['standard', 'deutan', 'protan', 'tritan'].includes(raw.palette) ? raw.palette : d.palette;
  s.reduceFlashes = raw.reduceFlashes === true;
  s.fireToggle = raw.fireToggle === true;
  s.guardToggle = raw.guardToggle === true;
  s.captionSize = ['normal', 'large', 'larger'].includes(raw.captionSize) ? raw.captionSize : d.captionSize;
  s.captionPlate = raw.captionPlate !== false;
  s.hints = raw.hints !== false;
  s.hintsSeen =
    raw.hintsSeen && typeof raw.hintsSeen === 'object' && !Array.isArray(raw.hintsSeen)
      ? Object.fromEntries(
          Object.keys(raw.hintsSeen)
            .filter((k) => raw.hintsSeen[k] === true)
            .map((k) => [k, true]),
        )
      : {};
  s.trainingOffered = raw.trainingOffered === true;
  s.trainingDone = raw.trainingDone === true;
  s.hitMarks = raw.hitMarks !== false;
  s.gore = raw.gore === 'reduced' ? 'reduced' : 'full';
  s.rawMouse = raw.rawMouse !== false;
  s.mouseInvertY = raw.mouseInvertY === true;
  s.adsSens = clamp(raw.adsSens, 0.4, 1.6, d.adsSens);
  s.headBob = ['full', 'gentle', 'off'].includes(raw.headBob) ? raw.headBob : d.headBob;
  s.crosshair = sanitizeCrosshair(raw.crosshair); // an older save has none: the new default
  return { settings: s, notes };
}

const KEY = 'hushfall.settings';
export function loadSettings(storage, prefersReducedMotion = false) {
  try {
    const t = storage?.getItem(KEY);
    if (t == null) return { settings: defaultSettings(prefersReducedMotion), notes: [] };
    return sanitizeSettings(JSON.parse(t), prefersReducedMotion);
  } catch (e) {
    return { settings: defaultSettings(prefersReducedMotion), notes: ['settings unreadable: ' + e.message] };
  }
}
export function saveSettings(storage, s) {
  try {
    storage?.setItem(KEY, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}
/** the field of view setting is the VERTICAL angle (three.js); what it spans across a window of this shape, in degrees */
export const fovAcross = (vertical, aspect) => Math.round((2 * Math.atan(Math.tan((vertical * Math.PI) / 360) * aspect) * 180) / Math.PI);
export const fovLabel = (vertical, aspect) => `${Math.round(vertical)}° tall, ${fovAcross(vertical, aspect)}° across`;
/** the settings by tab, for the panel and its Defaults buttons (a test holds every control of the panel to a tab) */
export const SETTINGS_TABS = {
  controls: { label: 'Controls', keys: ['autoReload', 'aimToggle', 'sprintToggle', 'crouchToggle', 'fireToggle', 'guardToggle', 'wheelSlow', 'wheelToggle'] },
  mouse: { label: 'Mouse and pad', keys: ['sensitivity', 'adsSens', 'mouseInvertY', 'rawMouse', 'gamepad', 'touch'] },
  video: { label: 'Video', keys: ['fov', 'headBob', 'brightness', 'internalWidth', 'autoQuality', 'outline', 'paint', 'gore'] },
  audio: { label: 'Audio', keys: ['masterVolume', 'sfxVolume', 'musicVolume', 'hitMarks'] },
  access: { label: 'Accessibility', keys: ['crosshair', 'textSize', 'reducedMotion', 'reduceFlashes', 'palette', 'captions', 'captionSize', 'captionPlate'] },
  gameplay: { label: 'Gameplay', keys: ['hints', 'blockHelp', 'ghost', 'journalPause', 'minimap', 'cinematics', 'checkpoints', 'playLog'] },
};
