// A signwriter never makes the same letter twice. The painted typefaces keep a second drawing of every capital under its small letter (tools/type/marrow.mjs); this
// deals the two out, so that the Ts of SETTINGS differ. What is read aloud, searched or copied stays the plain word. Pure, and one small helper for the page.

/** 'Settings' -> 'SETtINGs': each letter alternates between its two drawings, whatever case it was written in */
export function hand(text) {
  const seen = new Map();
  return Array.from(text, (c) => {
    const C = c.toUpperCase();
    if (!/[A-Z]/.test(C)) return c;
    const n = seen.get(C) ?? 0;
    seen.set(C, n + 1);
    return n % 2 ? C.toLowerCase() : C;
  }).join('');
}
/** paints a word on a sign: the element shows the hand, and says the word */
export function letter(el, text) {
  el.setAttribute?.('aria-label', text);
  el.textContent = hand(text);
  return el;
}
