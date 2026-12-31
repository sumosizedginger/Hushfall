// ONE SHAPE, MANY COATS (2026-12-30). Everything a sculpted creature wears is painted from one picture of sixteen squares (cloth, skin, bronze...). Each square gets a colour
// of its own here, for this one creature: its coat may have been green, its skin may have been longer in the water. It costs sixteen numbers for each of them and no second
// shape, no second picture and no second shader.
import * as THREE from 'three';

const PLAIN = () => Array.from({ length: 16 }, () => new THREE.Vector3(1, 1, 1));
/** the material can be told what each square of its picture looks like (the uv says which square a point is painted from) */
export function wearable(mat) {
  mat.userData.wear = PLAIN();
  mat.onBeforeCompile = (s) => {
    s.uniforms.uWear = { value: mat.userData.wear };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uWear[16];')
      .replace(
        '#include <color_vertex>',
        '#include <color_vertex>\nvColor.rgb *= uWear[int(clamp(floor(uv.x * 4.0) + 4.0 * floor((1.0 - uv.y) * 4.0), 0.0, 15.0))];',
      );
  };
  mat.customProgramCacheKey = () => 'wear';
  return mat;
}
/** `coat` = { square: [r, g, b] }: how much of its red, green and blue each square keeps (1 = as painted); several one after the other multiply */
export function dress(mat, ...coats) {
  const w = mat.userData.wear;
  if (!w) return;
  for (const v of w) v.set(1, 1, 1);
  for (const c of coats) for (const [cell, [r, g, b]] of Object.entries(c ?? {})) w[Number(cell)].multiply(new THREE.Vector3(r, g, b));
}
/** which square a uv is painted from: the same sum as the shader's, for the tools that draw without a card */
export const squareOf = (u, v) => Math.max(0, Math.min(15, Math.floor(u * 4) + 4 * Math.floor((1 - v) * 4)));
