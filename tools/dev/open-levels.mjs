// A BUILD FOR A FRIEND (the owner, 2026-12-31: "a private link for a friend to try the updates"): which levels are out is written in src/game/release.js, and only
// the owner's word changes that for the public. This opens more of them in ONE build, while it is made; the file itself is never written.
//   node tools/dev/package-web.mjs --open=C1E1M01,C1E1M02,C1E1M03
export const LINE = /export const OUT = Object\.freeze\(\[[^\]]*\]\);/;
/** release.js as this build shall have it; a changed release.js that no longer has the line is an error, not a build with the wrong levels */
export function openIn(source, ids) {
  if (!ids.length || ids.some((id) => !/^C\dE\d[MS]\d\d$|^C\d[MS]\d\d$/.test(id))) throw new Error('open-levels: not a list of level ids: ' + ids.join(','));
  if (!LINE.test(source)) throw new Error('open-levels: release.js has no OUT line');
  return source.replace(LINE, `export const OUT = Object.freeze(${JSON.stringify(ids)});`);
}
/** the vite plugin of such a build */
export function openLevels(ids) {
  let done = false;
  return {
    name: 'open-levels',
    transform(code, id) {
      if (!id.replaceAll('\\', '/').endsWith('/src/game/release.js')) return null;
      done = true;
      return { code: openIn(code, ids), map: null };
    },
    buildEnd(error) {
      if (!error && !done) throw new Error('open-levels: release.js was never read');
    },
  };
}
