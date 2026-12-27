// Pointer-lock policy (the owner's fifth mouse complaint, 2026-10-18: "Do not take control of my mouse"). The game asks the browser to lock the
// pointer every time a level starts or resumes.
// In a browser that a script is driving (puppeteer launches Chrome with --enable-automation, which sets navigator.webdriver) that request can be
// GRANTED (the driver's evaluate counts as a user gesture), and a granted lock
// hides and confines the real cursor on the desktop: the symptom the owner described, "the mouse stops reaching the whole screen". The test hook used
// to switch the lock off only AFTER the level had started,
// so every automated level start asked once. An automated browser now never asks; it takes the same "hold a button and drag" path the hook always
// chose. A person's browser has webdriver false: nothing changes for a player.
export const automated = (nav = globalThis.navigator) => !!nav?.webdriver;
export const supportsPointerLock = (el) => typeof el.requestPointerLock === 'function';
/** browsers refuse a re-lock for about a second after Esc; a refusal is never taken as final for a person: a click after this long asks again */
export const LOCK_RETRY_MS = 1500;
/**
 * After the browser refused the lock (the game then looks by dragging), does this click ask again? Yes for a person's browser once the refusal
 * window has passed, so one hasty double refusal (Esc, then two quick clicks) no longer turns the mouse look into dragging for the whole session.
 */
export const retryLock = ({ failed, automated: auto = false, touchUi = false, now, deniedAt = -Infinity }) =>
  !!failed && !auto && !touchUi && now - deniedAt >= LOCK_RETRY_MS;
/**
 * Ask for the lock. `raw`: no system mouse acceleration where the browser offers that (Chrome, Edge); a browser that refuses or ignores the option
 * gets the plain lock. A refusal for any other reason (a re-lock too soon after Esc) goes to `denied`.
 */
export function askLock(el, raw, denied) {
  if (!supportsPointerLock(el)) {
    denied(new DOMException('Pointer lock is unavailable', 'NotSupportedError'));
    return;
  }
  const plain = () => {
    try {
      const q = el.requestPointerLock();
      q?.catch?.(denied);
    } catch {
      denied();
    }
  };
  if (!raw) {
    plain();
    return;
  }
  let p;
  try {
    p = el.requestPointerLock({ unadjustedMovement: true });
  } catch {
    plain();
    return;
  }
  p?.catch?.((e) => (e?.name === 'NotSupportedError' || e?.name === 'TypeError' ? plain() : denied(e)));
}
