// Phones and tablets: WHAT to offer on WHICH device. PURE: every function takes a plain "capabilities" object (or fakes of the browser's globals), so
// node tests cover it with no DOM. main.js reads the real browser once (`detectCaps(window)`) and does the drawing.
// Nothing here touches the simulation; nothing is sent anywhere.

/** the iPhone / iPad family. Since iPadOS 13 an iPad calls itself a Mac, so a "Mac" with a touch screen is an iPad. */
export function isIos(ua = '', platform = '', maxTouchPoints = 0) {
  return /iPhone|iPad|iPod/i.test(ua) || (/Mac/i.test(platform) && maxTouchPoints > 1);
}

/**
 * Read the browser into one plain object. `env` = { navigator, document, screen, matchMedia, standalone } (all optional): pass `window` itself, or
 * a fake. Never throws.
 */
export function detectCaps(env = globalThis) {
  const nav = env.navigator ?? {},
    doc = env.document ?? {},
    mm = (q) => {
      try {
        return !!env.matchMedia?.(q)?.matches;
      } catch {
        return false;
      }
    };
  const touchPoints = Number(nav.maxTouchPoints) || 0;
  return {
    fullscreenEnabled: !!(doc.fullscreenEnabled ?? doc.webkitFullscreenEnabled),
    orientationLock: typeof env.screen?.orientation?.lock === 'function',
    ios: isIos(nav.userAgent, nav.platform, touchPoints),
    // installed to the home screen: the standard query, or Safari's own flag
    standalone: mm('(display-mode: standalone)') || mm('(display-mode: fullscreen)') || nav.standalone === true,
    touch: touchPoints > 0 || 'ontouchstart' in env,
    coarse: mm('(pointer: coarse)'),
    hover: mm('(hover: hover)'),
    automated: !!nav.webdriver,
  };
}

/**
 * What the title screen should show. `dismissed` = the player has closed the home-screen hint before.
 *  fullscreenButton : a "Play fullscreen" button (hidden where the browser has no fullscreen, e.g. iPhone Safari, and once installed: an installed
 *                     app is already fullscreen)
 *  installHint      : 'ios' = the "Add to Home Screen" line for Safari on an iPhone / iPad that has not installed it yet; null = nothing
 *  touchDevice      : this looks like a phone or tablet (a touch screen as the main pointer)
 */
export function planFor(caps, dismissed = false) {
  const touchDevice = !!(caps.touch && caps.coarse);
  return {
    fullscreenButton: !!caps.fullscreenEnabled && !caps.standalone,
    installHint: caps.ios && !caps.standalone && !caps.fullscreenEnabled && !dismissed ? 'ios' : null,
    touchDevice,
  };
}

export const IOS_HINT = 'To play fullscreen: tap the Share button, then "Add to Home Screen". HUSHFALL then opens like an app.';

/**
 * Go fullscreen, then ask for landscape. Either may be refused (a browser may refuse the lock outside fullscreen or on a desktop): that is not an
 * error. `env` = { document, screen }. Returns { fullscreen, locked, error? }.
 */
export async function goFullscreen(env) {
  const doc = env.document,
    el = doc?.documentElement,
    out = { fullscreen: false, locked: false };
  if (!doc?.fullscreenEnabled || !el?.requestFullscreen) return out;
  try {
    await el.requestFullscreen({ navigationUI: 'hide' });
    out.fullscreen = true;
  } catch (e) {
    out.error = String(e?.name ?? e);
    return out;
  }
  try {
    await env.screen?.orientation?.lock?.('landscape');
    out.locked = true;
  } catch {
    /* a desktop, or a browser that refuses: the game still plays */
  }
  return out;
}
/** leave fullscreen and let the screen turn again */
export async function leaveFullscreen(env) {
  try {
    env.screen?.orientation?.unlock?.();
  } catch {
    /* nothing to unlock */
  }
  try {
    if (env.document?.fullscreenElement) await env.document.exitFullscreen();
  } catch {
    /* already out */
  }
}

/**
 * Should the on-screen controls be drawn right now?
 *  setting   : 'auto' | 'on' | 'off'  (settings.touch.ui)
 *  lastInput : what the player last used: 'touch' | 'mouse' | 'key' | 'pad' | null
 * Auto = a touch device that has not been driven by a mouse, keyboard or pad since the last touch. On = always (a tester on a desktop; a
 * touch laptop). Off = never.
 */
export function touchUiVisible(setting, caps, lastInput = null) {
  if (setting === 'off') return false;
  if (setting === 'on') return lastInput !== 'pad';
  if (lastInput === 'pad' || lastInput === 'mouse' || lastInput === 'key') return false;
  return !!(caps.touch && caps.coarse) || lastInput === 'touch';
}

/** a key somebody typed: a phone's volume, camera and back buttons also send keydown, and they must not take the on-screen controls away */
export const isPlayKey = (e) => !!e?.code && e.code !== 'Unidentified' && !/^(Audio|Browser|Media|Launch|Power|Sleep|WakeUp)/.test(e.code);

/**
 * May the pad take over this frame? `out` = PadDevice.poll's result. After a finger, only a BUTTON hands the game to a pad: some Android phones
 * report a part of themselves (a fingerprint reader) as a gamepad whose sticks never rest, which hid the thumb controls and fought them.
 */
export const padTakesOver = (out, lastInput) => (lastInput === 'touch' ? out.pressed.length > 0 : !!out.active);

/** the pointer lock is for a mouse; a finger (or a script-driven browser) never asks for it */
export const lockWanted = ({ automated = false, touchUi = false } = {}) => !automated && !touchUi;
