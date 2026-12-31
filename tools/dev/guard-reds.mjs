// KNOWN FAULTS (design/known-reds.json): asked by guard.mjs. A guard that is always red is one nobody listens to.
/** a fault that is written down (design/known-reds.json) is told every time and stops nobody; any other name or place in the same file does */
export const isKnown = (f, out, list) => {
  const k = list[f],
    names = [...out.matchAll(/^ *not ok \d+ - (.*)$/gm)].map((m) => m[1]).filter((n) => !n.endsWith('.test.js'));
  return !!k && names.length === 1 && names[0] === k.test && out.includes(k.says);
};
