// THE GREAT LAMP OF THE LIGHTHOUSE (2026-12-25, the secret level): the optic that turns in its cage at the head of the shaft (works_cellar.js), its two beams going
// round the walls, and over the roof the same two beams going out over the harbour. It burns until the bell rings (podbell.js `taken`: the player took the key);
// shot, the glass falls to pieces and the flame burns on, bare. When it goes out the light goes out of the baked picture as well (lightfield.js `dim`). Render only: it reads the world.
import * as THREE from 'three';
import { haloMaterial } from './glowfx.js';
import { beamShafts } from './models_quay.js';

const TURN = 0.35, // radians a second: the lighthouse of the other levels turns as fast
  DIES = 1.7, // seconds: it gutters, and it is gone
  WARM = 0xffdc98;

export class GreatLamp {
  /** `G` = { x, y, z, house } (works_cellar.js LAMP); `light` = its lamp in lvl.lights; `item` = the glass, as decor.js knows it */
  constructor(scene, lvl, map, G) {
    Object.assign(this, {
      lvl,
      map,
      G,
      k: 1,
      at: null,
      light: lvl.great,
      item: [...(lvl.decor?.items.values() ?? [])].find((it) => it.kind === 'lens') ?? null,
    });
    const glow = (c) => new THREE.MeshBasicMaterial({ color: c, fog: false });
    this.optic = new THREE.Group();
    this.optic.position.set(G.x, G.y, G.z);
    this.core = new THREE.Mesh(new THREE.SphereGeometry(0.44, 16, 12), glow(0xfff4d0));
    this.eyes = new THREE.MeshBasicMaterial({ color: 0xffd890, fog: false, side: THREE.DoubleSide });
    this.brass = new THREE.MeshLambertMaterial({ color: 0xc8923a, side: THREE.DoubleSide });
    this.optic.add(this.core);
    this.lenses = []; // what a shot takes away (the rest of the glass is decor.js's, `lens`)
    for (const s of [0, 1])
      for (const [r, w] of [
        [0.2, 0.2],
        [0.34, 0.09],
        [0.47, 0.08],
        [0.59, 0.07],
      ]) {
        // a bull's-eye: rings of glass round a boss, each a little behind the one inside it
        const m = new THREE.Mesh(new THREE.RingGeometry(r - w, r, 22), this.eyes);
        m.position.set((s ? -1 : 1) * (0.86 - r * 0.24), 0, 0);
        m.rotation.y = s ? -Math.PI / 2 : Math.PI / 2;
        this.optic.add(m);
        this.lenses.push(m);
      }
    for (const s of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.03, 5, 24), this.brass);
      m.position.x = s * 0.72;
      m.rotation.y = Math.PI / 2;
      this.optic.add(m);
      this.lenses.push(m);
    }
    // the beams in the shaft: as far as the walls
    this.inner = beamShafts([[0.8, 0.42, 0.5], [4, 0.8, 0.3], [8.7, 1.3, 0.1]], WARM); // prettier-ignore
    this.halo = new THREE.Mesh(new THREE.SphereGeometry(2.6, 18, 12), haloMaterial(0xffd890));
    this.optic.add(this.inner, this.halo);
    // and over the roof
    this.house = new THREE.Group();
    this.house.position.set(G.x, G.house + 1.2, G.z);
    this.drum = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 3.3, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd48a, fog: false }));
    this.outer = beamShafts([[4, 0.9, 0.5], [22, 2.6, 0.34], [48, 5, 0.16], [80, 8, 0]], WARM); // prettier-ignore
    this.glare = new THREE.Mesh(new THREE.SphereGeometry(8, 20, 14), haloMaterial(0xffd890));
    this.house.add(this.drum, this.outer, this.glare);
    for (const g of [this.optic, this.house]) {
      g.traverse((o) => (o.userData.dressing = true));
      scene.add(g);
    }
    this.show(1);
  }
  show(k) {
    this.core.material.color.setRGB(0.12 + 0.88 * k, 0.12 + 0.84 * k, 0.13 + 0.69 * k);
    this.eyes.color.setRGB(0.16 + 0.84 * k, 0.2 + 0.65 * k, 0.2 + 0.36 * k);
    this.drum.material.color.setRGB(0.1 + 0.9 * k, 0.12 + 0.71 * k, 0.16 + 0.38 * k);
    for (const m of [this.inner, this.outer]) m.material.opacity = k;
    for (const m of [this.halo, this.glare]) m.material.opacity = k;
    for (const m of [this.inner, this.outer, this.halo, this.glare]) m.visible = k > 0.01;
  }
  /** once a frame. `now` = the world's clock in seconds */
  update(w, now) {
    const out = !!w.bell?.taken;
    for (const m of this.lenses) m.visible = !(this.item?.hp <= 0);
    if (out && this.at === null) this.at = this.seen ? now : -99; // (a loaded save finds it dark)
    this.seen = true;
    if (this.at === null) {
      this.turn = now * TURN;
      this.optic.rotation.y = this.house.rotation.y = this.turn;
      return;
    }
    const t = (now - this.at) / DIES,
      k = t >= 1 ? 0 : (1 - t) * (0.55 + 0.45 * Math.sin(t * 34) * Math.sin(t * 13));
    if (k !== this.k) this.show((this.k = k));
    const L = this.light;
    if (t < 1 || !L || L.userData.out) return;
    this.lvl.field?.dim(this.map, [this.G.x, L.position.y, this.G.z], L);
    Object.assign(L.userData, { base: 0, bake: 0, out: true });
  }
}
