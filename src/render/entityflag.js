// The post pass inks the LEVEL with corner lines (a floor meeting a wall, stair treads, a crate's foot) but must leave enemies and the weapon with
// the ink they always had
// A depth buffer cannot tell an enemy from a wall, so entity materials write ALPHA 0 into the
// colour buffer (everything else writes 1) and post.js reads it: a pixel that is, or touches, an entity gets the classic ink only.
// LOOK POLISH 6 (2026-10-26): a HOSTILE creature writes 0 and a peaceful one (the Vael folk) PEACE_ALPHA, so post.js can ink the hostile ones'
// outline a dark blood red and leave the innocent ones black;
// and every lit creature material gets a RIM: a cold edge of the place's sky colour where its surface turns away from the eye (RIM is shared by every
// creature; GameView.setPlace sets it), so a body
// reads against a dark wall without being lit like a lamp.
import * as THREE from 'three';
import { glintGLSL, GLINT, isLit } from './glint.js';

export const PEACE_ALPHA = 0.3;
export const ENTITY_ALPHA = '#include <opaque_fragment>\n  gl_FragColor.a = 0.0;';
export const RIM = { color: { value: new THREE.Color(0xb8cce0) }, k: { value: 0.05 } };
// FAR (Session 3 of design/OPUS_HANDOFF.md, item G2): at 12 m a creature was a red-rimmed smudge. From `near` to `far` metres a lit creature's paint
// is pulled toward two flat tones: each pixel's painted value is compared with the creature's own mean (its atlas read at the top mip level, the
// atlas being the creature's own) and pushed to `dark` or `light` times that mean, over a soft band of +/- `band`; hue is kept. The rim grows by up
// to `rimGain` over the same range, never past `rimMax`. Hostile and peaceful creatures alike; an unlit (basic) material is untouched.
export const FAR = Object.freeze({ near: 9, far: 16, dark: 0.6, light: 1.3, band: 0.18, rimGain: 2.0, rimMax: 0.3 });
// the rim is a drawn line, not a mist: nothing until the surface has turned this far from the eye, all of it a little further (a soft power curve,
// seen offline on the Cantor's robe the first time the rim ever ran, greyed a quarter of the body)
export const RIM_EDGE = Object.freeze([0.7, 0.8]);
const f = (x) => (Number.isInteger(x) ? x.toFixed(1) : String(x));
const RIM_GLSL = `
  #ifdef ENTITY_RIM
  float farT = smoothstep(${f(FAR.near)}, ${f(FAR.far)}, length(vViewPosition));
  #ifdef USE_MAP
  if (farT > 0.0) {
    vec3 lumaW = vec3(0.2126, 0.7152, 0.0722);
    float meanL = max(dot(texture2D(map, vMapUv, 16.0).rgb * diffuse, lumaW), 0.02), hereL = max(dot(diffuseColor.rgb, lumaW), 0.02);
    float side = smoothstep(${f(1 - FAR.band)}, ${f(1 + FAR.band)}, hereL / meanL);
    float q = mix(${f(FAR.dark)}, ${f(FAR.light)}, side) * meanL / hereL;
    outgoingLight *= mix(1.0, q, farT);
  }
  #endif
  ${glintGLSL({ k: GLINT.creature })}
  { float rimF = smoothstep(${f(RIM_EDGE[0])}, ${f(RIM_EDGE[1])}, 1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0)); outgoingLight += uRimColor * rimF * min(uRimK * mix(1.0, ${f(FAR.rimGain)}, farT), ${f(FAR.rimMax)}); }
  #endif
  #include <opaque_fragment>`;

/**
 * patch one compiled fragment shader (MeshLambert / MeshBasic) so it writes alpha 0 (or `alpha` for a peaceful creature); a lit (Lambert) shader also
 * gets the rim when `rim` is set; `ink` = a uniform that holds the alpha instead, so that one creature can change its own (setHostile)
 */
export function patchEntityFragment(shader, { alpha = 0, rim = false, ink = null } = {}) {
  const lit = rim && isLit(shader.fragmentShader);
  if (lit) {
    shader.uniforms.uRimColor = RIM.color;
    shader.uniforms.uRimK = RIM.k;
    shader.fragmentShader =
      '#define ENTITY_RIM\n' +
      shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uRimColor;\nuniform float uRimK;')
        .replace('#include <opaque_fragment>', RIM_GLSL);
  }
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    '#include <opaque_fragment>\n  gl_FragColor.a = ' + (alpha === 0 ? '0.0' : alpha.toFixed(2)) + ';',
  );
  if (ink && shader.fragmentShader.includes('#include <common>')) {
    shader.uniforms.uInk = ink;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uInk;')
      .replace('gl_FragColor.a = 0.0;', 'gl_FragColor.a = 0.0;\n  gl_FragColor.a = uInk;');
  }
}

/**
 * flag every opaque material under `root` as an entity (blended effects such as shields and sleeves are left alone: their alpha is a real alpha).
 * `hostile` (default true) picks the alpha; creatures get the rim
 */
export function markEntity(root, { hostile = true, rim = true } = {}) {
  const alpha = hostile ? 0 : PEACE_ALPHA;
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m || m.transparent || m.userData.entity) continue;
      const prev = m.onBeforeCompile,
        was = Object.hasOwn(m, 'customProgramCacheKey') ? m.customProgramCacheKey() + '|' : ''; // (two materials with other changes underneath are two shaders)
      m.userData.entity = true;
      const ink = hostile ? (m.userData.ink = { value: 0 }) : null;
      m.onBeforeCompile = (shader, renderer) => {
        prev?.call(m, shader, renderer);
        patchEntityFragment(shader, { alpha, rim, ink });
      };
      m.customProgramCacheKey = () => was + 'entity' + (hostile ? '' : '-peace') + (rim ? '-rim' : '');
      m.needsUpdate = true;
    }
  });
  return root;
}
/** a creature marked hostile: the red goes out of its outline when it is dead (`on` false) and comes back if it is raised. Each owns its materials */
export function setHostile(root, on) {
  root.traverse((o) => {
    if (o.isMesh && o.material.userData?.ink) o.material.userData.ink.value = on ? 0 : PEACE_ALPHA;
  });
}
