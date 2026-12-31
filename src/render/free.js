// GIVING THINGS BACK TO THE GRAPHICS CARD. JavaScript cleans up after itself, the card does not: a shape, a material, a picture stays in its memory until somebody
// says dispose. Everything that leaves the scene for good goes through `freeTree`, so nobody has to remember the list. What is shared says so here.
const paintings = new WeakSet(),
  stays = new WeakSet();
/** a painting every level uses (textures.js): never freed with a level */
export const shareTexture = (t) => (paintings.add(t), t);
/** a shape or a material that many short-lived things wear: it stays when one of them goes, and its owner frees it */
export const keep = (o) => (stays.add(o), o);

export const kept = (o) => stays.has(o);

/** a material and the pictures that are its own */
export function freeMaterial(m) {
  for (const k of ['map', 'alphaMap', 'emissiveMap', 'normalMap']) if (m[k] && !paintings.has(m[k])) m[k].dispose();
  m.dispose();
}
/**
 * everything under `root` that the card holds. `whole`: the level itself is going, so what is kept goes too; `held`: a list the materials are put in, to be
 * freed later (GameView.getReady: the next level first says which shaders it needs too)
 */
export function freeTree(root, { whole = false, held = null } = {}) {
  root.traverse((o) => {
    if (o.isLight) return void o.dispose?.();
    if (o.geometry && (whole || !stays.has(o.geometry))) o.geometry.dispose();
    for (const m of o.material ? [o.material].flat() : []) if (whole || !stays.has(m)) held ? held.push(m) : freeMaterial(m);
    if (o.isInstancedMesh) o.dispose(); // (its places and colours are buffers of their own)
  });
}
