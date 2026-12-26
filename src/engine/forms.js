// A DOOR THAT OPENS WITH PAPERWORK (Customs Hall, 2026-12-25). A map names some of its documents as forms and one secret whose steel door has a slot for each. What
// she has read is filed: the slot is full, and the empty ones name the room their paper is in. Nothing new is kept in a save: it is all in `messagesSeen`.
//   forms: { secret: <id>, of: [{ id: <a message>, room: 'GALLERY', at: [x, y, z] (metres), n: [nx, nz] (the way it looks), on?: 'stand' }, ...] }
// The door itself is opened by a trigger of the map: when all of `msg:<id>`, do open.
import { emit } from './simcore.js';

/** the forms of a map with what is known of each: { have, of, missing: [rooms], filed: [true | false, ...] }, or null */
export function formsOf(map, seen) {
  if (!map.forms) return null;
  const list = map.forms.of,
    filed = list.map((f) => seen.includes(f.id));
  const left = list.filter((f, i) => !filed[i]);
  return { have: filed.filter(Boolean).length, of: list.length, missing: left.map((f) => f.room), where: left[0]?.where, filed };
}
/** a message has just been read: was it a form? */
export function fileForm(w, id) {
  const F = w.map.forms;
  if (!F?.of.some((f) => f.id === id)) return;
  const { have, of, where } = formsOf(w.map, w.messagesSeen);
  emit(w, 'form', { id, have, of, ...(have === of - 1 ? { where } : {}) });
}
/** what pressing its door says, if this is the door */
export const formsAt = (w, d) => (w.map.forms && w.map.forms.secret === d.secretId ? { forms: formsOf(w.map, w.messagesSeen) } : {});

/** what is wrong with src.forms */
export function formErrors(src) {
  const F = src.forms,
    bad = [];
  if (F === undefined) return bad;
  const secret = (src.secrets ?? []).find((s) => s.id === F?.secret);
  if (!secret || secret.open !== 'switch' || !Array.isArray(F.of) || F.of.length < 2)
    return ["forms: { secret: a secret that says open: 'switch', of: [two or more] }"];
  for (const f of F.of) {
    if (!(src.messages ?? []).some((m) => m.id === f?.id)) bad.push(`form '${f?.id}' is no message of the map`);
    if (typeof f?.where !== 'string' || f.where.length > 60) bad.push(`form '${f?.id}': where = the way to it, up to 60 characters`);
    if (typeof f?.room !== 'string' || !/^[A-Z' ]{3,14}$/.test(f.room)) bad.push(`form '${f?.id}': room is 3 to 14 capitals`);
    if (!Array.isArray(f?.at) || f.at.length !== 3 || !Array.isArray(f.n) || Math.abs(f.n[0]) + Math.abs(f.n[1]) !== 1)
      bad.push(`form '${f?.id}': at [x, y, z] and n [nx, nz]`);
  }
  const all = JSON.stringify(F.of.map((f) => 'msg:' + f?.id).sort()),
    opens = JSON.stringify({ open: secret.panel });
  if (
    !(src.triggers ?? []).some(
      (t) => Array.isArray(t.when) && JSON.stringify([...t.when].sort()) === all && (t.do ?? []).some((a) => JSON.stringify(a) === opens),
    )
  )
    bad.push(`forms: no trigger opens [${secret.panel}] when all of them are read`);
  return bad;
}
