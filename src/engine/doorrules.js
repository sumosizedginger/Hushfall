// WHAT A MAP MAY SAY OF ONE DOOR (carved out of mapformat.js, 2026-12-30): airlocks, doors that start open, sound locks, breathing gates, and `says`: the one line a
// remote door answers with while it is shut. A door that only says "no" leaves the player standing in front of it (level 7, the owner: "And here I am stuck").

/** `d` = the door of the map source, `doors` = all of them, `err` = where a complaint goes */
export function doorRules(d, doors, err) {
  if (d.interlock != null) {
    // an airlock: the partner is a door that says the same of this one
    const pr = Array.isArray(d.interlock) ? doors.find((q) => Array.isArray(q.at) && q.at.join(',') === d.interlock.join(',')) : null;
    if (!pr) err(`door ${d.at}: interlock must be the cell of another door`);
    else if (!Array.isArray(pr.interlock) || pr.interlock.join(',') !== d.at.join(','))
      err(`door ${d.at}: its interlock partner ${d.interlock} must name it back`);
    if (d.breath != null || d.remote || d.soundlock != null) err(`door ${d.at}: a lock door is opened by Use: no breath, remote or sound-lock`);
  }
  if (d.says !== undefined && !(d.remote && /^\S.{8,70}[.!?]$/.test(d.says))) err(`door ${d.at}: says is one line, for a remote door`);
  if (d.open != null && (d.open !== true || !d.remote || d.breath != null))
    err(`door ${d.at}: open: true (a hull door that starts open) must be a remote door with no breath`);
  if (d.soundlock != null) {
    // a sound-lock door only opens (by Use) when nothing loud has been heard near it for `quiet` s
    const k = d.soundlock;
    if (typeof k !== 'object' || !(k.quiet >= 2 && k.quiet <= 12) || (k.radius != null && !(k.radius >= 8)))
      err(`door ${d.at}: soundlock needs { quiet between 2 and 12 s, radius >= 8 m }`);
    if (d.breath != null || d.remote) err(`door ${d.at}: a sound-lock door is opened by Use: it has no breath and is not remote`);
  }
  if (d.breath != null) {
    // a breathing gate opens on a clock and nothing else opens it
    const b = d.breath;
    if (typeof b !== 'object' || !(b.period >= 2) || !(b.open > 0 && b.open < 1) || (b.phase != null && typeof b.phase !== 'number'))
      err(`door ${d.at}: breath needs { period >= 2, open between 0 and 1, phase }`);
    else if (b.period * Math.min(b.open, 1 - b.open) < 2)
      err(`door ${d.at}: a breathing gate must stay open and shut for at least 2 s (period ${b.period}, open ${b.open})`);
    if (d.key != null || d.remote) err(`door ${d.at}: a breathing gate has no key and is not remote`);
  }
}
