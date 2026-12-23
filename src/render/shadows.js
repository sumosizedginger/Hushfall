// Contact shadows: the outside audits, and my own note since the first look assessment, "actors cast nothing": in a dark room a creature stood on the
// floor with nothing under it. One soft dark disc under every live creature,
// ONE instanced mesh (one draw call for all of them, a fixed number of triangles): three rings of a fan, darkest at the middle and gone at the rim
// (vertex alpha), laid on the floor the sim says the creature stands on. Render only: it reads the sim's
// position, floor and radius and never writes any of them. Dead bodies have their own pool (decals), a sleeper in a merged mesh still stands on the
// floor, so it still has its disc. A flyer's disc is smaller and fainter (it is higher above it).
import * as THREE from 'three';

// (the first pass, 1.15 and 0.5, was lost in the value banding: a painted shadow has to be a plain, plainly darker patch)
export const SHADOW = { max: 160, segs: 14, radius: 1.4, alpha: 0.72, lift: 0.025 };

/**
 * the geometry of one unit disc: a centre and three rings, rgba vertex colours (rgb near black, alpha 0.72 at the centre, 0.58 at 0.6, 0 at the rim)
 */
export function shadowGeometry({ segs = SHADOW.segs, alpha = SHADOW.alpha } = {}) {
  const rings = [
      [0, alpha],
      [0.6, alpha * 0.8],
      [1, 0],
    ],
    pos = [0, 0, 0],
    col = [0.02, 0.02, 0.035, rings[0][1]],
    idx = [];
  for (let r = 1; r < rings.length; r++)
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pos.push(Math.cos(a) * rings[r][0], 0, Math.sin(a) * rings[r][0]);
      col.push(0.02, 0.02, 0.035, rings[r][1]);
    }
  const at = (ring, i) => 1 + (ring - 1) * segs + (i % segs);
  // (counter-clockwise seen from above)
  for (let i = 0; i < segs; i++) idx.push(0, at(1, i + 1), at(1, i), at(1, i), at(1, i + 1), at(2, i + 1), at(1, i), at(2, i + 1), at(2, i));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(idx);
  return g;
}

/** what is drawn of an object just above the floor at height `y` (its foot), in its own turned frame: { x, z, yaw, hx, hz } or null when nothing stands there */
export function footprint(obj, y, { band = 0.24, yaw = obj.rotation.y } = {}) {
  obj.updateMatrixWorld(true);
  const v = new THREE.Vector3(),
    ox = obj.position.x,
    oz = obj.position.z,
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  let x0 = Infinity,
    x1 = -Infinity,
    z0 = Infinity,
    z1 = -Infinity;
  obj.traverse((o) => {
    const p = o.isMesh && !o.material?.transparent && o.geometry?.attributes?.position;
    if (!p) return;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      if (v.y > y + band || v.y < y - 0.3) continue;
      const dx = v.x - ox,
        dz = v.z - oz,
        a = dx * c - dz * s,
        b = dx * s + dz * c;
      x0 = Math.min(x0, a);
      x1 = Math.max(x1, a);
      z0 = Math.min(z0, b);
      z1 = Math.max(z1, b);
    }
  });
  if (!(x1 - x0 > 0.04) || !(z1 - z0 > 0.04)) return null;
  const a = (x0 + x1) / 2,
    b = (z0 + z1) / 2;
  return { x: ox + a * c + b * s, z: oz - a * s + b * c, yaw, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2 };
}

/** the soft dark skirt round everything that stands still (crates, stalls, posts): [{ x, y, z, yaw, hx, hz, out }] -> ONE mesh, dark under the thing, gone at the rim */
export function standingShadows(list, { alpha = 0.8, lift = 0.02 } = {}) {
  const pos = [],
    col = [],
    idx = [];
  for (const f of list) {
    const b = pos.length / 3,
      c = Math.cos(f.yaw),
      s = Math.sin(f.yaw),
      xs = [-f.hx - f.out, -f.hx, f.hx, f.hx + f.out],
      zs = [-f.hz - f.out, -f.hz, f.hz, f.hz + f.out];
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 4; i++) {
        pos.push(f.x + xs[i] * c + zs[j] * s, f.y + lift, f.z - xs[i] * s + zs[j] * c);
        col.push(0.02, 0.02, 0.035, i % 3 && j % 3 ? alpha : 0);
      }
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 3; i++) {
        const q = b + j * 4 + i;
        // (a corner is cut from its dark vertex outward, so the skirt is round there and not a notch)
        if ((i === 0 && j === 0) || (i === 2 && j === 2)) idx.push(q, q + 4, q + 5, q, q + 5, q + 1);
        else idx.push(q, q + 4, q + 1, q + 1, q + 4, q + 5);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(idx);
  const m = new THREE.Mesh(
    g,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  m.renderOrder = 1;
  m.name = 'standingShadows';
  m.userData.dressing = true; // not ground (floor truth)
  return m;
}

export function makeShadows(max = SHADOW.max) {
  const mat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.InstancedMesh(shadowGeometry(), mat, max);
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  mesh.name = 'contactShadows';
  const m = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    p = new THREE.Vector3(),
    s = new THREE.Vector3();
  /**
   * discs = [{ x, y, z, r, fade, rx?, rz? }] (rx, rz: an oval of these half-widths instead, a body lying down) (the floor under each creature, its collision radius, 1 = on the ground, less = in the air); the nearest `max` are
   * drawn by the caller's order
   */
  const update = (discs) => {
    const n = Math.min(max, discs.length);
    for (let i = 0; i < n; i++) {
      const d = discs[i],
        k = (d.r ?? 0.4) * SHADOW.radius * (d.fade ?? 1);
      p.set(d.x, d.y + SHADOW.lift, d.z);
      s.set(d.rx ?? k, 1, d.rz ?? k);
      m.compose(p, q, s);
      mesh.setMatrixAt(i, m);
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    return n;
  };
  return { mesh, update };
}
