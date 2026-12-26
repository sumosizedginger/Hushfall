// The rank, as the rubber stamp of the harbour board. Pure: a letter in, the stamp's drawing out (SVG text in the clerk's own typeface). The ink is uneven, as a pad's
// is: a slow grain eats at it (the filter), the same every time for one letter, so that an S is always that S.

/** seconds after the form is on the desk: the rank comes down, then LEAN when it was earned (the numbers in menus.css `struck` say the same) */
export const STAMP_AT = [0.61, 1.06];
const SEED = { S: 3, A: 11, B: 5, C: 8 };

export function stampHtml(rank) {
  const r = Object.hasOwn(SEED, rank) ? rank : 'C',
    ink = `stamp-ink-${r}`;
  return (
    `<span class="rank r-${r}" role="img" aria-label="Rank ${r}"><svg viewBox="0 0 200 200" aria-hidden="true"><defs>` +
    `<filter id="${ink}" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".045 .06" numOctaves="4" seed="${SEED[r]}" result="n"/>` +
    '<feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -7 0 0 0 5.05" result="k"/><feComposite in="SourceGraphic" in2="k" operator="in"/></filter>' +
    '<path id="stamp-over" d="M32 100a68 68 0 0 1 136 0"/><path id="stamp-under" d="M14 100a86 86 0 0 0 172 0"/></defs>' +
    `<g filter="url(#${ink})"><circle cx="100" cy="100" r="95" fill="none" stroke="currentColor" stroke-width="7"/><circle cx="100" cy="100" r="57" fill="none" stroke="currentColor" stroke-width="3.5"/>` +
    '<text font-size="29" text-anchor="middle"><textPath href="#stamp-over" startOffset="50%">PORT MARROW</textPath></text>' +
    '<text font-size="24" text-anchor="middle"><textPath href="#stamp-under" startOffset="50%">HARBOUR BOARD</textPath></text>' +
    `<text class="l" x="100" y="139" font-size="112" text-anchor="middle">${r}</text></g></svg></span>`
  );
}
