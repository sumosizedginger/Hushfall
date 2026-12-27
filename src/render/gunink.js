// THE INK INSIDE A WEAPON (2026-12-27, the owner: "Improve all weapon visuals"). The world has an ink line wherever one thing stands before another; the held
// weapon had one line, round its outside (post.js), and inside it a brass plate on brass, a finger beside a finger, ran together. So every part wears a thin
// black coat turned inside out: the same shape, drawn from behind, a line's width bigger on the screen. Where a part ends and another begins, the coat shows.
// The coat shares the part's own corners, so it costs no memory, and it moves with whatever moves (a sleeve that bends, a drum that falls).
import * as THREE from 'three';

// the line, in the weapon picture's pixels; how far the coat is drawn toward the eye (metres), so a plate lying on a plate has its line too
export const GUN_INK = { px: 1.15, nearer: 0.0022, color: 0x0b0a10 };

/** does this part wear a coat? What gives light, smoke, and what is painted flat black already, does not */
export const wearsInk = (m) =>
  m.isMesh && !m.isSprite && m.material.isMeshLambertMaterial && m.material.side === THREE.FrontSide && !m.userData.ink && !!m.geometry.attributes.normal;

/** the coat's shader: out along the corner's own direction by a fixed number of pixels, whatever the distance */
export const INK_VERTEX = `
  mvPosition.xyz *= 1.0 + inkNear / mvPosition.z;
  gl_Position = projectionMatrix * mvPosition;
  gl_Position.xy += normalize(normalMatrix * normal).xy * inkLine * gl_Position.w;
  gl_Position.z = gl_Position.z * 0.05 - gl_Position.w * 0.95;`;
export function inkCoat(line, fades = false) {
  const m = new THREE.MeshBasicMaterial({ color: GUN_INK.color, side: THREE.BackSide, transparent: fades, depthWrite: !fades });
  m.userData.ink = true;
  m.onBeforeCompile = (s) => {
    s.uniforms.inkLine = line;
    s.uniforms.inkNear = { value: GUN_INK.nearer };
    s.vertexShader =
      'uniform vec2 inkLine;\nuniform float inkNear;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>' + INK_VERTEX);
  };
  m.customProgramCacheKey = () => 'weapon-ink';
  return m;
}
/** dress a finished weapon (after gunshop.js weldRig): `line` = { value: Vector2 }, the line's width in clip space, shared by all of them */
export function inkRig(rig, line) {
  const solid = inkCoat(line),
    soft = rig.sleeveMat?.transparent ? inkCoat(line, true) : null, // the sleeves fade in the sights, and their line with them
    list = [];
  rig.group.traverse((o) => wearsInk(o) && list.push(o));
  for (const o of list) {
    const c = new THREE.Mesh(o.geometry, soft?.transparent && o.material === rig.sleeveMat ? soft : solid);
    c.userData.ink = true;
    c.frustumCulled = false;
    if (c.material === soft) c.renderOrder = -1; // (a sleeve does not hide what is behind it from the coat: the coat goes first)
    o.add(c);
  }
  rig.sleeveInk = soft;
  return list.length;
}
/** the line's width for a weapon picture of w x h pixels */
export const inkWidth = (line, w, h) => line.value.set((2 * GUN_INK.px) / w, (2 * GUN_INK.px) / h);
