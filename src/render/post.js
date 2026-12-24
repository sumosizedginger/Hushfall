// Painterly post pass: low-res render target -> nearest upscale, depth-based ink outline, paper grain, value banding, grade.
import * as THREE from 'three';
import { RING_GLSL, RING_INK_GLSL, RING_UNIFORMS } from './bellring.js';
import { HAZE, HAZE_UNIFORMS, HAZE_GLSL, GLOW_GLSL, GLOW } from './haze.js';
import { TURN_GLSL } from './creases.js';
import { XRAY_FN, XRAY_GLSL, XRAY_GUN } from './xray.js';

/**
 * counter-change round hostile creatures (see the shader): rings at r1 and r2 internal pixels (at 480 wide; scaled with the internal width), the
 * outer ring at w2 strength; values closer than `enough` (sRGB luma) are pushed apart, darkening the background by up to `dark` or lightening it by
 * up to `light` (lighter is gentler: a bright rim round a dark body reads as a glow if it is strong). Every number is a first guess, unseen.
 */
// (2026-11-27 first look: a 4 px ring read as a blotchy box; a thin knock-out band reads as drawn)
export const SEP = Object.freeze({ r1: 1.25, r2: 2.5, w2: 0.45, enough: 0.22, dark: 0.42, light: 0.3 });
const f1 = (x) => (Number.isInteger(x) ? x.toFixed(1) : String(x));
/** the node twin of the shader's counter-change: the multiplier on a background pixel of luma bgL next to a creature of luma figL, ring weight w */
export function sepPush(bgL, figL, w = 1, on = 1) {
  const diff = figL - bgL,
    a = Math.abs(diff),
    lo = SEP.enough * 0.5,
    t = Math.min(1, Math.max(0, (a - lo) / (SEP.enough - lo))),
    need = 1 - t * t * (3 - 2 * t);
  const m = diff >= 0 ? 1 - SEP.dark * need * w : 1 + SEP.light * need * w;
  return 1 + (m - 1) * on;
}
/** ?sep=0: the picture without the counter-change (to compare) */
export const SEP_ON = typeof location !== 'undefined' && new URLSearchParams(location.search).get('sep') === '0' ? 0 : 1;

const vert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const frag = /* glsl */ `
precision highp float;
uniform sampler2D tColor, tDepth, tPaper, tWeapon;
uniform vec2 uRes, uWRes;
uniform float uWeapon;
uniform vec4 uHit[4];          // look polish 10 (hitdir.js): where blows came from: (sin, cos) of the bearing from straight ahead, strength, half-width in radians
uniform vec3 uShadowTint, uLightTint, uHostile;
uniform float uShoulder, uShoulderPre;          // the tone shoulder (src/render/tonecurve.js is its node twin: never edit one without the other)
uniform float uSat, uExposure, uNear, uFar, uLevels, uEdgeLo, uEdgeHi, uCreaseLo, uCreaseHi, uClassic, uOutline, uPaint, uDamage, uDebug, uFrost, uSep;
${HAZE_UNIFORMS}
${RING_UNIFORMS}
varying vec2 vUv;

float invZ(vec2 uv) {
  float d = texture2D(tDepth, uv).x;
  float z = d * 2.0 - 1.0;
  float lin = 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear));
  return 1.0 / lin;                     // 1/z is linear in screen space on planes -> planes give ~0 second difference
}
${TURN_GLSL}
vec3 toSRGB(vec3 c) { return pow(max(c, vec3(0.0)), vec3(1.0 / 2.2)); }
vec3 shoulder(vec3 x) { vec3 y = max(x, vec3(0.0)) * uShoulderPre; return y * (1.0 + uShoulder) / (1.0 + uShoulder * y); }
${XRAY_FN}

/** the painted grade: paper tooth, value steps on luminance, the place's shadow and light tints, saturation (the world and the held weapon both wear it) */
vec3 paint(vec3 col, float p1, float p2) {
  if (uPaint < 0.5) return col;
  col *= 0.9 + 0.2 * p1;                                            // paper tooth
  float lum0 = dot(col, vec3(0.299, 0.587, 0.114));
  float lq = floor((lum0 + (p2 - 0.5) / uLevels) * uLevels + 0.5) / uLevels;   // painted value steps on luminance only: no hue speckle
  lq = max(lq, 0.5 / uLevels);   // the darkest step is dark paint, not a hole: at nothing, a dim ceiling wore streaks blacker than the ink
  col = min(col * (lq / max(lum0, 0.02)), vec3(1.0));
  col = mix(col, vec3(1.0), smoothstep(0.88, 1.0, lq) * 0.35);                 // the last band bleaches toward white instead of the flat clamp
  col *= mix(uShadowTint, uLightTint, smoothstep(0.15, 0.7, lq));    // shadows and lights tinted by the place's look (LOOKS in defs.js; the default is cool shadows, warm lights)
  return mix(vec3(dot(col, vec3(0.299, 0.587, 0.114))), col, uSat);
}

void main() {
  vec2 fc = gl_FragCoord.xy;
  float p1 = texture2D(tPaper, fc / 128.0).r;
  float p2 = texture2D(tPaper, fc / 96.0 + 0.37).g;
  vec3 col = paint(toSRGB(shoulder(texture2D(tColor, vUv).rgb * uExposure)), p1, p2);
  // haze: far surfaces fade toward the place's far colour (haze.js builds this from its numbers; hazeAt is its node twin)
${HAZE_GLSL}

  // COUNTER-CHANGE (outside review 2026-11-27: "the scenery upstages the threat"): the level just BEHIND a hostile creature is pushed away from
  // the creature's own value (darker behind a light body, lighter behind a dark one), only as much as the two are too alike; a body that already
  // stands out changes nothing. Two flat rings (near, then fainter), so it reads as a painted band, not an airbrushed glow. sepPush is its node twin.
  if (uSep > 0.0 && texture2D(tColor, vUv).a > 0.5) {
    vec3 lumaS = vec3(0.299, 0.587, 0.114);
    float sc = uRes.x / 480.0, sw = 0.0, figL = 0.0, sn = 0.0, figZ = 0.0;
    for (int ring = 0; ring < 2; ring++) {             // the OUTER ring first: a pixel with no creature in it skips the inner 8 taps (half the cost)
      if (ring == 1 && sn == 0.0) break;
      float rr = (ring == 0 ? ${f1(SEP.r2)} : ${f1(SEP.r1)}) * sc, rw = ring == 0 ? ${f1(SEP.w2)} : 1.0;
      for (int k = 0; k < 8; k++) {
        float ang = float(k) * 0.78539816;
        vec2 o = vec2(cos(ang), sin(ang)) * rr / uRes;
        vec4 s = texture2D(tColor, vUv + o);
        if (s.a < 0.15) { sw = max(sw, rw); figL += dot(toSRGB(shoulder(s.rgb * uExposure)), lumaS); figZ = max(figZ, invZ(vUv + o)); sn += 1.0; }
      }
    }
    if (sn > 0.0) {
      float diff = figL / sn - dot(col, lumaS);
      float need = 1.0 - smoothstep(${f1(SEP.enough * 0.5)}, ${f1(SEP.enough)}, abs(diff));
      float m = diff >= 0.0 ? 1.0 - ${f1(SEP.dark)} * need * sw : 1.0 + ${f1(SEP.light)} * need * sw;
      col = min(col * mix(1.0, m, step(invZ(vUv), figZ) * uSep), vec3(1.0));    // only what is BEHIND the creature (a crate in front keeps its paint)
    }
  }

${RING_INK_GLSL}
  if (uOutline > 0.5) {
    vec2 px = 1.0 / uRes;
    float c = invZ(iUv);
    float l = invZ(iUv - vec2(px.x, 0.0)), r = invZ(iUv + vec2(px.x, 0.0));
    float u = invZ(iUv + vec2(0.0, px.y)), d = invZ(iUv - vec2(0.0, px.y));
    // ENTITY pixels: enemies and the weapon write alpha 0 (entityflag.js). A pixel that is, or touches, one keeps the ORIGINAL ink exactly (owner, the corner lines read as a wireframe on a
    // rig): the original thresholds, the original break, no corner lines. Only the level and its props get the new corner ink. ?outline=classic (uClassic) gives everything the original pass.
    float aMin = min(min(texture2D(tColor, vUv).a, texture2D(tColor, vUv - vec2(px.x, 0.0)).a), min(min(texture2D(tColor, vUv + vec2(px.x, 0.0)).a, texture2D(tColor, vUv + vec2(0.0, px.y)).a), texture2D(tColor, vUv - vec2(0.0, px.y)).a));
    float ent = max(step(aMin, 0.5), uClassic);
    float hostile = (1.0 - step(0.15, aMin)) * (1.0 - uClassic);                                    // look polish 6: a hostile creature writes alpha 0, a peaceful one 0.3 (entityflag.js): the hostile outline is inked blood red
    float e = (abs(l + r - 2.0 * c) + abs(u + d - 2.0 * c)) / max(c, 1e-4);
    float edge = smoothstep(mix(uEdgeLo, 0.10, ent), mix(uEdgeHi, 0.30, ent), e);      // silhouettes: a step in depth, relative to how far away it is
    // creases: where two planes meet (floor and wall, wall and ceiling, a prop's foot on the floor) 1/z is continuous and only its SLOPE changes, so the step test above never sees them.
    // At such a corner the absolute second difference is a roughly constant ~1/(eye height x focal length) at ANY distance, so one absolute threshold inks every corner alike.
    float d2 = max(abs(l + r - 2.0 * c), abs(u + d - 2.0 * c));
    // (and the planes must really turn there: creases.js, so that a round thing close by does not wear the wire of its model)
    vec2 half2 = vec2(uInvProj[0][0], uInvProj[1][1]);
    if (ent < 0.5) edge = max(edge, smoothstep(uCreaseLo, uCreaseHi, d2) * turnInk(c, l, r, u, d, (iUv * 2.0 - 1.0) * half2, 2.0 * half2 / uRes));
    edge *= clamp(mix(0.6 + p1 * 0.9, 0.45 + p1 * 1.1, ent), 0.0, 1.0);   // hand-inked, slightly broken line (the level: less broken, so a line is read, not lost in the paper tooth; entities: as they always were)
    col = mix(col, mix(vec3(0.035, 0.04, 0.06), uHostile, hostile), edge * 0.94 * (1.0 - haze * ${HAZE.ink} * (1.0 - ent)));
    ringInk = edge * (1.0 - hostile);   // the level's ink fades into the haze; a creature's line never does
    if (uDebug > 0.5) { gl_FragColor = vec4(vec3(edge), 1.0); return; }          // dev measurement only: the ink mask (tools/dev/shoot-outlines.mjs)
  }

  // the bell's ring (bellring.js)
${RING_GLSL}

  // THE CREATURE'S LINE KEEPS ITS WEIGHT: the ink above is one internal pixel wide, so at 960 it is half as thick on the screen as it was at 480. The
  // level's fine line suits the sharper picture; a hostile body gets the missing pixel back on its OUTSIDE (a level pixel two steps from the body, and
  // behind it), so its shape grows no thinner and its paint is not eaten.
  if (uOutline > 0.5 && uDebug < 0.5 && uClassic < 0.5 && uRes.x > 700.0 && texture2D(tColor, vUv).a > 0.5) {
    vec2 tp = 2.0 / uRes;
    float hit = 0.0, hz = 0.0;
    for (int k = 0; k < 4; k++) {
      vec2 to = k == 0 ? vec2(tp.x, 0.0) : k == 1 ? vec2(-tp.x, 0.0) : k == 2 ? vec2(0.0, tp.y) : vec2(0.0, -tp.y);
      if (texture2D(tColor, vUv + to).a < 0.15) { hit = 1.0; hz = max(hz, invZ(vUv + to)); }
    }
    float back = step(invZ(vUv) * 1.1, hz);
    col = mix(col, uHostile, hit * back * clamp(0.45 + p1 * 1.1, 0.0, 1.0) * 0.94);
  }

  // glow: what is brighter than the threshold lights the pixels round it (haze.js)
${GLOW_GLSL}

  // the X-ray (xray.js)
${XRAY_GLSL}
  // THE HELD WEAPON (look polish 1): drawn into its own target at WEAPON_DENSITY times the world's pixels (it was the screen's own resolution: a smooth gun pasted over a chunky world), so it is finer than the world but in the same pixel language. It wears the same
  // painted grade; its ink is a clean line where its opaque silhouette ends (sleeves fading in the sights are not inked). Its colour is premultiplied by its coverage (blended over a clear target).
  if (uWeapon > 0.5) {
    vec4 wc = texture2D(tWeapon, vUv);
    if (wc.a > 0.003) {
      vec3 gun = paint(toSRGB(shoulder(wc.rgb / wc.a * uExposure)), p1, p2);
${XRAY_GUN}
      col = mix(col, gun, wc.a);
    }
    if (uOutline > 0.5) {
      vec2 wp = 1.25 / uWRes;
      float s0 = step(0.94, wc.a), sl = step(0.94, texture2D(tWeapon, vUv - vec2(wp.x, 0.0)).a), sr = step(0.94, texture2D(tWeapon, vUv + vec2(wp.x, 0.0)).a);
      float su = step(0.94, texture2D(tWeapon, vUv + vec2(0.0, wp.y)).a), sd = step(0.94, texture2D(tWeapon, vUv - vec2(0.0, wp.y)).a);
      float wEdge = max(max(sl, sr), max(su, sd)) - min(min(min(sl, sr), min(su, sd)), s0);
      col = mix(col, vec3(0.035, 0.04, 0.06), clamp(wEdge, 0.0, 1.0) * 0.9);
    }
  }

  vec2 q = vUv - 0.5;
  col *= 1.0 - dot(q, q) * 0.9;                                         // vignette
  col = mix(col, vec3(0.78, 0.9, 1.0), uFrost * clamp(dot(q, q) * 5.5 - 0.12, 0.0, 0.88));           // frost creeping in from the edges while you are in vacuum
  col = mix(col, vec3(dot(col, vec3(0.3, 0.59, 0.11))), uFrost * 0.35);
  col = mix(col, vec3(0.75, 0.05, 0.05), uDamage * clamp(dot(q, q) * 4.0 + 0.15, 0.0, 1.0));
  // the direction of a blow: a red glow in a band along the edge of the picture on the attacker's side (ahead = the top edge, behind = the bottom); never in the middle
  float edgeD = min(0.5 - abs(q.x), 0.5 - abs(q.y)), band = 1.0 - smoothstep(0.0, 0.11, edgeD);
  if (band > 0.0) {
    float ang = atan(q.x * uRes.x / uRes.y, q.y), hitA = 0.0;
    for (int i = 0; i < 4; i++) { vec4 h = uHit[i]; if (h.z <= 0.0) continue; float d = abs(mod(ang - atan(h.x, h.y) + 3.14159265, 6.28318531) - 3.14159265); hitA = max(hitA, h.z * (1.0 - smoothstep(h.w * 0.55, h.w, d))); }
    col = mix(col, vec3(0.86, 0.08, 0.05), clamp(hitA * band, 0.0, 0.85));
  }
  gl_FragColor = vec4(col, 1.0);
}`;

/** the fragment shader as sent to the GPU (tests read it: no node test can compile it) */
export const POST_FRAG = frag;

// ?outline=classic: the whole picture gets the original ink (to compare)
const CLASSIC = typeof location !== 'undefined' && new URLSearchParams(location.search).get('outline') === 'classic';
const CREASE_LO = 0.0007,
  CREASE_HI = 0.0014;
/*
 * the held weapon's pixels are this many times finer than the world's (1 = the world's own chunky pixels; the look polish drew it at the screen's
 * resolution)
 */
export const WEAPON_DENSITY = 2;
/**
 * look polish 4 (colour): every place's shadow and light tints pushed this much further from neutral, so a place's light has a temperature (cool
 * shadows, warm lamps, or its own pair)
 */
export const GRADE_K = 1.5; // 1/z units per pixel at 480 px wide: about 40% / 80% of a floor-wall corner seen from eye height

/** a renderer name that means the CPU is drawing (no graphics card: SwiftShader, llvmpipe, Windows' basic adapter): costly extras stay off there */
export const softwareRenderer = (name) => /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name ?? '');
function rendererName(renderer) {
  try {
    const gl = renderer.getContext(),
      ext = gl.getExtension('WEBGL_debug_renderer_info');
    return gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  } catch {
    return '';
  }
}

export class PostPass {
  constructor(renderer, paperTex, near, far) {
    this.renderer = renderer;
    this.software = softwareRenderer(rendererName(renderer)); // the counter-change is off on software GL (view.js; measured 2026-11-28)
    this.scene = new THREE.Scene();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.uniforms = {
      tColor: { value: null },
      tDepth: { value: null },
      tPaper: { value: paperTex },
      uRes: { value: new THREE.Vector2(1, 1) },
      uNear: { value: near },
      uFar: { value: far },
      uExposure: { value: 2.2 },
      uHostile: { value: new THREE.Vector3(0.22, 0.025, 0.03) },
      uShoulder: { value: 1 },
      uShoulderPre: { value: 0.55 },
      uLevels: { value: 10 },
      uEdgeLo: { value: 0.06 },
      uEdgeHi: { value: 0.22 },
      uCreaseLo: { value: 0.0007 },
      uCreaseHi: { value: 0.0014 },
      uClassic: { value: CLASSIC ? 1 : 0 },
      uOutline: { value: 1 },
      uPaint: { value: 1 },
      uDamage: { value: 0 },
      uDebug: { value: 0 },
      uFrost: { value: 0 },
      uSep: { value: SEP_ON },
      tWeapon: { value: null },
      uWRes: { value: new THREE.Vector2(1, 1) },
      uWeapon: { value: 0 },
      uHit: { value: [new THREE.Vector4(0, 1, 0, 0), new THREE.Vector4(0, 1, 0, 0), new THREE.Vector4(0, 1, 0, 0), new THREE.Vector4(0, 1, 0, 0)] },
      uShadowTint: { value: new THREE.Vector3(0.9, 1.0, 1.08) },
      uLightTint: { value: new THREE.Vector3(1.07, 1.0, 0.93) },
      uSat: { value: 1 },
      // haze and glow (haze.js); the view points the two matrices at its camera's own and writes the rest each frame
      uInvProj: { value: new THREE.Matrix4() },
      uCamMat: { value: new THREE.Matrix4() },
      uHazeColor: { value: new THREE.Vector3(0.16, 0.13, 0.27) },
      uHaze: { value: new THREE.Vector4(HAZE.out.near, HAZE.out.far, 0, 0) },
      uHazeBelowY: { value: HAZE.below.y },
      uRing: { value: new THREE.Vector4() },
      uRingK: { value: new THREE.Vector2() },
      uGlow: { value: 0 },
      uGlowThr: { value: GLOW.threshold },
      uXray: { value: new THREE.Vector2() },
      uXraySun: { value: new THREE.Vector3(1, 1, 1) },
    };
    this.scene.add(
      new THREE.Mesh(
        new THREE.PlaneGeometry(2, 2),
        new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: vert, fragmentShader: frag, depthTest: false, depthWrite: false }),
      ),
    );
    this.rt = null;
  }
  /** the haze in use (haze.js `hazeFor`, eased by the view) and the glow: written every frame */
  setHaze(h, glow) {
    const u = this.uniforms;
    u.uHazeColor.value.set(h.color[0], h.color[1], h.color[2]);
    u.uHaze.value.set(h.near, h.far, h.max, h.belowMax);
    u.uHazeBelowY.value = h.belowY;
    u.uGlow.value = glow.strength;
    u.uGlowThr.value = glow.threshold;
  }
  /**
   * the place's grade: { shadow: [r,g,b], light: [r,g,b], sat } (LOOKS in defs.js; the exposure is the view's: the player's brightness times the
   * place's)
   */
  setGrade(g) {
    const k = GRADE_K,
      x = (v) => 1 + (v - 1) * k;
    this.uniforms.uShadowTint.value.set(...g.shadow.map(x));
    this.uniforms.uLightTint.value.set(...g.light.map(x));
    this.uniforms.uSat.value = g.sat;
  }
  /**
   * w x h = the internal (chunky) resolution of the world; dw x dh = the screen's; the held weapon's own target is WEAPON_DENSITY times the world's
   * width (never wider than the screen), sampled with square pixels
   */
  resize(w, h, dw = w, dh = h) {
    this.rt?.dispose();
    this.rt?.depthTexture?.dispose();
    this.wrt?.dispose();
    const ww = Math.max(w, Math.min(Math.round(dw), Math.round(w * WEAPON_DENSITY))),
      wh = Math.max(1, Math.round(ww * (dh / Math.max(1, dw))));
    this.wrt = new THREE.WebGLRenderTarget(ww, wh, {
      type: THREE.HalfFloatType,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthBuffer: true,
      samples: 0,
    });
    this.uniforms.tWeapon.value = this.wrt.texture;
    this.uniforms.uWRes.value.set(ww, wh);
    const depth = new THREE.DepthTexture(w, h);
    depth.type = THREE.UnsignedIntType;
    depth.minFilter = depth.magFilter = THREE.NearestFilter;
    this.rt = new THREE.WebGLRenderTarget(w, h, {
      type: THREE.HalfFloatType,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthTexture: depth,
      samples: 0,
    });
    this.uniforms.tColor.value = this.rt.texture;
    this.uniforms.tDepth.value = depth;
    this.uniforms.uRes.value.set(w, h);
    this.uniforms.uCreaseLo.value = (CREASE_LO * 480) / w;
    this.uniforms.uCreaseHi.value = (CREASE_HI * 480) / w; // a corner's slope change in 1/z per pixel shrinks with the internal resolution
  }
  dispose() {
    this.rt?.dispose();
    this.rt?.depthTexture?.dispose();
    this.rt = null;
    this.wrt?.dispose();
    this.wrt = null;
    this.scene.traverse((o) => {
      if (o.isMesh) {
        o.geometry.dispose();
        o.material.dispose();
      }
    });
  }
  /**
   * hand every shader of the level to the graphics driver at once, before the first frame. Left to that frame, each is asked for and waited for by itself
   * (5 s on Marrow Quay the first time a browser sees it); asked for together, the driver works on all of them side by side. (The targets are bound because
   * three.js builds a different shader for a different target.) Resolves when the driver has them all
   */
  prepare(scene, cam, weaponScene, weaponCam) {
    const r = this.renderer,
      passes = [
        [this.rt, scene, cam],
        [this.wrt, weaponScene, weaponCam],
        [null, this.scene, this.cam],
      ];
    return Promise.all(
      passes.map(([target, s, c]) => {
        r.setRenderTarget(target);
        return r.compileAsync?.(s, c);
      }),
    );
  }
  /** the same as a list of single things, one for each material: [target, thing, camera, scene] for `prepareOne` */
  toPrepare(scene, cam, weaponScene, weaponCam) {
    const seen = new Set(),
      list = [];
    for (const [target, s, c] of [
      [this.rt, scene, cam],
      [this.wrt, weaponScene, weaponCam],
      [null, this.scene, this.cam],
    ])
      s.traverse((o) => {
        const key = o.material && [o.material].flat().map((m) => m.uuid) + (o.isInstancedMesh ? 'i' : '');
        if (!key || seen.has(key)) return;
        seen.add(key);
        list.push([target, o, c, s]);
      });
    return list;
  }
  prepareOne([target, o, cam, scene]) {
    const r = this.renderer,
      { children } = o;
    r.setRenderTarget(target);
    o.children = []; // (three looks through a thing's children too: they have their own place in the list)
    const done = r.compileAsync?.(o, cam, scene);
    o.children = children;
    r.setRenderTarget(null);
    return done;
  }
  /**
   * draw = () => renders the world into the bound render target; drawWeapon (or null in a story scene) renders the held weapon into its own clear
   * target at the screen's resolution
   */
  render(draw, drawWeapon = null) {
    const r = this.renderer;
    r.setRenderTarget(this.rt);
    r.clear();
    draw();
    this.uniforms.uWeapon.value = drawWeapon && this.wrt ? 1 : 0;
    if (drawWeapon && this.wrt) {
      const keep = (this._cc ??= new THREE.Color());
      r.getClearColor?.(keep);
      const a = r.getClearAlpha?.() ?? 1;
      r.setRenderTarget(this.wrt);
      r.setClearColor?.(0x000000, 0);
      r.clear();
      drawWeapon();
      r.setClearColor?.(keep, a);
    }
    r.setRenderTarget(null);
    r.clear();
    r.render(this.scene, this.cam);
  }
}
