// Static-geometry merging: collapse many small meshes that share a material into one mesh per material (one draw call each).
// Only for things that never move (level props, scenery). Dynamic objects (doors, enemies, pickups) are left alone.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { drain } from './steps.js';

/**
 * Replace every mesh under `root` with merged meshes (world-space geometry, one per material). Lights and non-meshes are untouched. The place `root` had is in the
 * geometry from now on, so root itself goes back to zero: left where it was, everything in it was moved twice (two nets hung 46 m away for a whole version)
 */
export const mergeStatic = (root, opts) => drain(mergeSteps(root, opts));
/** the same, a slice at a time (steps.js) */
export function* mergeSteps(root, { disposeSources = true, cull = false } = {}) {
  root.updateMatrixWorld(true);
  const buckets = new Map(),
    meshes = [];
  root.traverse((o) => {
    if (o.isMesh && !Array.isArray(o.material) && !o.userData.keep) meshes.push(o);
  }); // userData.keep = animated by the view; leave it alone
  for (const m of meshes) {
    yield;
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    if (!g.attributes.position?.count) continue; // nothing to draw, and nothing to break off: a piece without corners lies nowhere (tests/demolition.test.js)
    g.applyMatrix4(m.matrixWorld);
    for (const k of Object.keys(g.attributes))
      if (k !== 'position' && k !== 'normal' && k !== 'uv' && !(k === 'color' && m.material.vertexColors)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const key = m.userData.dressing ? `d:${m.material.uuid}` : m.material; // floor dressing stays tagged (floor truth)
    let b = buckets.get(key);
    if (!b) buckets.set(key, (b = { material: m.material, dressing: !!m.userData.dressing, geoms: [], parts: [], count: 0 }));
    // what the simulation can break (smash.js) stays findable in the merged mesh, board by board (smashfx.js)
    if (m.userData.prop != null)
      b.parts.push({
        prop: m.userData.prop,
        start: b.count,
        count: g.attributes.position.count,
        ...(m.userData.shards ? { shards: true } : {}),
        ...(m.userData.solid ? { solid: true } : {}),
      });
    b.count += g.attributes.position.count;
    b.geoms.push(g);
  }
  for (const m of meshes) {
    m.parent?.remove(m);
    if (disposeSources) m.geometry.dispose();
  }
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  root.scale.setScalar(1);
  const out = [];
  for (const { material, dressing, geoms, parts } of buckets.values()) {
    yield;
    const merged = mergeGeometries(geoms, false);
    geoms.forEach((g) => g.dispose());
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, material);
    mesh.matrixAutoUpdate = false;
    mesh.frustumCulled = cull;
    if (dressing) mesh.userData.dressing = true;
    if (parts.length) mesh.userData.parts = parts;
    out.push(mesh);
    root.add(mesh);
  }
  return out;
}
