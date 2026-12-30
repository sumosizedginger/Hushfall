// THE GHOST, DRAWN: Ines as light (game/ghost.js holds the film). What is behind her stays readable; she casts no shadow, wears no
// ink, and goes out as you come near, because she is never to stand between you and something that shoots. Nothing about her looks like the Kept (keptview.js): that
// one is solid, yellow and wants to kill you. Drawn only.
import * as THREE from 'three';
import { twoHands } from './twohands.js';
import { freeTree } from './free.js';
import { makeInes, stance } from './ines.js';
import { GRIP_GUN, GRIP_MELEE, weaponOf } from './keptview.js';

export const GHOST = Object.freeze({ color: [0.3, 0.68, 1], edge: 0.85, sharp: 2.4, body: 0.1, lit: 0.16, near: 1.3, full: 3.6, out: 1.6 });
const clamp01 = (x) => Math.max(0, Math.min(1, x)),
  STEP = Math.PI / 1.15; // a turn of her legs' clock for each metre

/** she is drawn alone first, so that only the side of her that faces you is there: a see-through body in a see-through coat is an X-ray picture, not a ghost.
 * What the level hides of her (`tDepth`, the picture's own depth) is left out */
export function ghostMaterial() {
  const m = new THREE.ShaderMaterial({
    uniforms: {
      uT: { value: 0 },
      uFeet: { value: 0 },
      uColor: { value: new THREE.Color().setRGB(...GHOST.color, THREE.LinearSRGBColorSpace) },
      tDepth: { value: null },
    },
    vertexShader: `varying vec3 vN; varying vec3 vP; varying float vY;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vec4 p = viewMatrix * w;
  vN = normalMatrix * normal;
  vP = p.xyz;
  vY = w.y;
  gl_Position = projectionMatrix * p;
}`,
    fragmentShader: `uniform float uT; uniform float uFeet; uniform vec3 uColor; uniform sampler2D tDepth;
varying vec3 vN; varying vec3 vP; varying float vY;
void main() {
  if (gl_FragCoord.z > texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r) discard;
  vec3 n = normalize(vN);
  float edge = pow(1.0 - abs(dot(n, normalize(vP))), ${GHOST.sharp.toFixed(2)});
  float up = vY - uFeet;
  float band = 0.88 + 0.12 * sin(up * 42.0 - uT * 5.0);
  float lit = max(0.0, dot(n, vec3(-0.45, 0.72, 0.53)));
  float k = band * smoothstep(-0.05, 0.6, up) * (${GHOST.body.toFixed(3)} + ${GHOST.lit.toFixed(3)} * lit + ${GHOST.edge.toFixed(3)} * edge);
  gl_FragColor = vec4(uColor * k, 1.0);
}`,
  });
  m.userData.ghost = true;
  return m;
}
/** her picture laid over the game's as light ("screen": it never burns out), leaving the alpha alone, which is the ink's flag */
const sheet = () =>
  new THREE.ShaderMaterial({
    uniforms: { tGhost: { value: null }, uK: { value: 1 } },
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D tGhost; uniform float uK;
void main() { gl_FragColor = vec4(texelFetch(tGhost, ivec2(gl_FragCoord.xy), 0).rgb * uK, 0.0); }`,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcColorFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  });

/** a blow with something in her right hand: up over the shoulder and down, `t` seconds since it began (the rest of her is `stance`) */
function carries(p) {
  const S = stance(p);
  if (!p.melee) return S;
  const u = p.since,
    up = clamp01(u / 0.12) * (1 - clamp01((u - 0.14) / 0.1)),
    down = clamp01((u - 0.14) / 0.1) * (1 - clamp01((u - 0.34) / 0.25)),
    R = S.hands[1];
  S.haft = twoHands(p.id, { raise: up, blow: down });
  if (S.haft) {
    // the body turns away with the blow and comes back with it; what she carries rides on her step
    S.haft.p.y += 0.012 * Math.cos(2 * p.phase) * Math.max(p.walk, p.run) - 0.32 * p.crouch - 0.5 * p.slide;
    S.chest[0] += 0.22 * down;
    S.chest[1] = 0.35 * S.chest[1] - 0.3 * up + 0.2 * down;
    for (const h of S.hands) h.hip = false;
    return S;
  }
  R.hip = false;
  R.at.lerp(new THREE.Vector3(-0.22, 1.56, -0.02), up).lerp(new THREE.Vector3(-0.08, 1.0, 0.42), down);
  S.gun = { pitch: 0.35 + 0.7 * up - 2.0 * down, yaw: 0.1 };
  return S;
}

export class GhostView {
  /** `run` = the film (ghost.js GhostRun) */
  constructor(run, tex) {
    this.run = run;
    this.mat = ghostMaterial();
    this.hold = new THREE.Group();
    this.guns = new Map();
    for (const id of run.guns) {
      const w = weaponOf(id, tex);
      if (!w) continue;
      w.flat.traverse((m) => m.isMesh && (m.material = this.mat));
      w.flat.visible = false;
      this.guns.set(id, w);
      this.hold.add(w.flat);
    }
    this.ines = makeInes({ light: true, mat: this.mat, gun: this.hold, size: 1, grips: (this.grips = { ...GRIP_GUN }), moves: carries });
    this.ines.root.traverse((m) => {
      if (m.isMesh) m.material = this.mat;
    });
    this.on = true;
    this.drawn = false; // (the cloth begins with a pose of its own the first time)
    this.shown = 0;
    this.scene = new THREE.Scene();
    this.scene.add(this.ines.root);
    this.over = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), sheet());
    this.over.frustumCulled = false;
    this.flat = new THREE.Scene();
    this.flat.add(this.over);
    this.eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.rt = null;
    this.ready = false;
  }
  /** `t` = seconds into the level, `eye` = the camera; `away` = a story scene is on, where she has no part */
  update(t, eye, dt, away = false) {
    const a = this.run.at(t),
      { root } = this.ines,
      gone = a.done ? clamp01((t - this.run.g.time) / GHOST.out) : 0,
      d = Math.hypot(eye.x - a.x, eye.z - a.z),
      k = clamp01((d - GHOST.near) / (GHOST.full - GHOST.near)) * (1 - gone);
    this.shown = k;
    root.visible = this.on && !away && k > 0.01;
    if (!root.visible) return;
    root.position.set(a.x, a.y, a.z);
    root.rotation.y = a.yaw + Math.PI;
    const w = this.guns.get(a.gun),
      melee = !!w?.melee,
      run = clamp01((a.speed - 5) / 3),
      walk = clamp01(a.speed / 3) * (1 - run);
    for (const [id, q] of this.guns) q.flat.visible = id === a.gun;
    this.act = (this.act ?? 0) + ((!melee && w && a.since < 0.9 ? 1 : 0) - (this.act ?? 0)) * Math.min(1, dt * 12 || 1);
    Object.assign(this.grips, melee ? GRIP_MELEE : GRIP_GUN);
    this.ines.pose({
      t,
      walk,
      run,
      phase: a.far * STEP,
      slide: a.slide ? 1 : 0,
      crouch: a.duck && !a.slide ? 1 : 0,
      air: a.air ? 1 : 0,
      aim: melee || !w ? 0 : this.act,
      melee,
      id: a.gun,
      since: a.since,
      fresh: !this.drawn,
    });
    this.drawn = true;
    this.over.material.uniforms.uK.value = k;
    this.mat.uniforms.uT.value = t;
    this.mat.uniforms.uFeet.value = a.y;
  }
  /** her own small picture, as large as the game's (`rt`) */
  target(rt) {
    if (this.rt?.width !== rt.width || this.rt.height !== rt.height) {
      this.rt?.dispose();
      this.rt = new THREE.WebGLRenderTarget(rt.width, rt.height, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    }
    this.mat.uniforms.tDepth.value = rt.depthTexture;
    this.over.material.uniforms.tGhost.value = this.rt.texture;
    return this.rt;
  }
  /** after the level is drawn into `rt`, and before the weapon */
  draw(r, cam, rt) {
    if (!rt || !this.ready || !this.ines.root.visible) return;
    const color = r.getClearColor?.(new THREE.Color()),
      a = r.getClearAlpha?.() ?? 1;
    r.setRenderTarget(this.target(rt));
    r.setClearColor?.(0x000000, 0);
    r.clear();
    r.render(this.scene, cam);
    r.setClearColor?.(color, a);
    r.setRenderTarget(rt);
    r.render(this.flat, this.eye);
  }
  /** her shaders are made beside the game, never in the middle of a frame: until they are there, she is not */
  prepare(r, cam, rt) {
    if (!rt) return;
    r.setRenderTarget(this.target(rt));
    const mine = r.compileAsync?.(this.scene, cam);
    r.setRenderTarget(rt);
    const there = () => (this.ready = true);
    Promise.all([mine, r.compileAsync?.(this.flat, this.eye)]).then(there, there);
    r.setRenderTarget(null);
  }
  dispose() {
    for (const s of [this.scene, this.flat]) freeTree(s, { whole: true });
    this.rt?.dispose();
  }
}
