// GameView: read-only projection of sim state into a Three.js scene (+ weapon overlay + painterly post pass).
// It never mutates the world. Effects (explosions, muzzle flash) are driven by drained sim events.
import { paletteOf } from './palette.js';
import { ImpactFx } from './impactfx.js';
import { makeFlareRound, stepFlareRound } from './flareround.js';
import { runXray, sunTint } from './xray.js';
import { ShotMarks } from './shotmarks.js';
import { SmashFx } from './smashfx.js';
import { Decor } from './decor.js';
import { Sinking } from './sinking.js';
import { MotorView } from './motorview.js';
import { ShipWake } from './shipwake.js';
import { makeSpringSea } from './springsea.js';
import { ToppleView } from './toppleview.js';
import { FallsView } from './fallsview.js';
import { MARKET_EVENTS, MarketView } from './marketview.js';
import { PLUG_EVENTS, PlugView } from './plugview.js';
import { swingLeaves } from './cellarrooms.js';
import { HillView } from './hillview.js';
import { GreatLamp } from './greatlamp.js';
import { LiftView } from './liftview.js';
import { makeDawn } from './works_hill.js';
import {
  shotFeel,
  FLINCH,
  flinchAt,
  flinchStrength,
  fallTurn,
  bursts,
  REEL,
  reelAt,
  deathStyle,
  BELL_DROP,
  WOUND,
  SPRAY,
  blowPower,
  sprayOf,
  woundCount,
  LOAD_LIGHT,
  LITTER,
} from './feel.js';
import { THROWN } from './deathpose.js';
import { slimeOf } from './podmodels.js';
import { updatePods, burstPod, outOfPod } from './podview.js';
import { heavyEvent, heavyPose, heavyTrail } from './heavyview.js';
import { Castaway } from './castaway.js';
import { Lineway } from './freightview.js';
import { gullEvent, gullFrame, makeLife } from './harbourlife.js';
import { WORKS } from './quayworks.js';
import { makeKept } from './keptview.js';
import { GhostView } from './ghostview.js';
import { cellSolid } from '../engine/simcore.js';
import { groundAt } from '../engine/terrain.js';
import * as THREE from 'three';
import { freeMaterial, freeTree, keep } from './free.js';
import { WATCH, updateQuayBell, lookUp } from './quaybell.js';
import { makeHandLantern, makeLanternCrook, makePickupOil, makePickupCrate } from './models_c2.js';
import { makeFlareCannon, makeScattergun, makePickup, makeCrate, makeBarrel } from './models.js';
import { makeSack } from './models_g2.js';
import { makeCarbine, makePickupCarbine } from './models_carbine.js';
import { makeLineThrower, makePickupRocket, makeRocketMesh } from './models_rocket.js';
import { makeFork, makePickupFork } from './models_fork.js';
import { makeMortar, makePickupMortar, makeBombMesh } from './models_mortar.js';
import { designate } from '../engine/mortar.js';
import { makeRivetDriver, makePickupRivet } from './models_rivet.js';
import { makeHarpoonRifle, makePickupHarpoon } from './models_harpoon.js';
import { makeArcLamp, makePickupArc } from './models_arc.js';
import { MELEE_MAKERS, makePickupMelee } from './models_melee.js';
import { handsBusy } from './reload-anim.js';
import { clipOf } from '../engine/clips.js';
import { weaponPose, meleePose, swingPhase, swingCamera, SwingClock, HIP_SCALE } from './weapon-pose.js';
import { FACTORIES as CHOIR } from './models_choir.js';
import { choirAtlasName } from './choir_cells.js';
import { markEntity, setHostile, RIM } from './entityflag.js';
import { buildLevel, WATER_Y } from './levelmesh.js';
import { RING, answer, flashAt, ringAt, ringLife } from './bellring.js';
import { mergeStatic } from './merge.js';
import { debrisFloor, spawnGround } from './debris.js';
import { PostPass, SEP_ON } from './post.js';
import { lightWeights } from './lightbudget.js';
import { hazeFor, glowFor, easeHaze } from './haze.js';
import { SUN_SHADOW, placeSun, setupSunShadow, setSunShadow } from './sunshadow.js';
import { hideUnseen, showAll, Sight, updateShown } from './sight.js';
import { beatGlow, zoneBeat } from '../engine/hive.js';
import { eyeColor } from './eyes.js'; // eyes as state
import { makeCreatureFx } from './creaturefx.js'; // the Marksman's line of light and the Mender's tether
import { makeHiveView } from './hivefx.js'; // the Hive Cantor's threads, the Root Bell's chain and shadow, the spikes
import { DecalLayer } from './decals.js';
import { makeShield } from './shield.js';
import { puffMaterial, ringGeometry, ringMaterial } from './glowfx.js'; // rings of sound with a leading edge and a trail
import { graftStage } from './graftstage.js';
import { makeShadows } from './shadows.js';
import { patchSky } from './skyseam.js';
import { makeFire } from './fire.js';
import { patchGunGlint } from './glint.js';
import { gunActs, gunFired } from './gunaction.js';
import { inkRig, inkWidth } from './gunink.js';
import { weldRig } from './gunshop.js';
import { HurtFlash } from './hurtflash.js';
import { HitMarkers } from './hitdir.js';
import { Tells, tellOf } from './tells.js'; // ENEMY ACTIONS: the glint of a windup
import { BRAIN } from '../engine/brain.js';
import { decalsForEvent, decalsAtLoad, stainSpecs, onPane, inOpening } from './decalplace.js';
import { floorMarks, FLOORMARKS } from './floorscatter.js';
import { gunFactor, gunTint, desaturateHex } from './gunlight.js';
import { PLAYER, ENEMIES, WEAPONS, PHYS, SLAM, TICK, VIEW, FLOW, VARIANTS, HIVE, LOOKS, lookOf, PITCH_LIMIT, DECALS, SECRET_TELL } from '../engine/defs.js';
import { floorAt } from '../engine/terrain.js';
import { sporeState } from '../engine/breath.js';
import { makeVentView, updateVentView, makeLoadView, updateLoadView } from './airfx.js';
import { makeBeamView, makeSweepView } from './beamfx.js';
import { makeCarView } from './carfx.js'; // cars
import { makeTideView } from './tidefx.js'; // the tide
import { makeBeltView } from './beltfx.js'; // clocked conveyors
import { makeChimeView } from './chimefx.js';
import { inVacuum } from '../engine/airlock.js';
/** ?proof=0 draws a level without its set pieces and baked light, to compare */
const PROOF = typeof location === 'undefined' || new URLSearchParams(location.search ?? '').get('proof') !== '0';
const SEED = 99; // the view's own dice: only what is drawn
/** how the game builds a level's mesh (levelmesh.js) */
export const LEVEL_OPTS = PROOF ? {} : { works: false };

// The ten creatures (look redesign L1, design/LOOK_BIBLE.md): models_choir.js, each in its own baked atlas `choir_<kind>`. The Tollbearer's graft
// GROWS with the episode: an early graft (a small bell) in Episode 1, the great bell from Episode 2 on (render only; the hit volume is the same at
// both stages, tests/hit-volume-fair.test.js checks both).
const ENEMY_MODELS = Object.fromEntries(
  Object.keys(CHOIR).map((kind) => [kind, (tex, map) => CHOIR[kind](tex[choirAtlasName(kind)], { stage: graftStage(map) })]),
);

/** the creatures with the three deaths and the reel (deathpose.js) */
const DIES = new Set(['tollbearer', 'bellhand', 'gaunt', 'chorister', 'sexton', 'marksman', 'zealot', 'acolyte', 'mender']);
/** what falls out of it when it dies: [joint, radius, does it ring]. The kept body has its own (the gun you died with) */
const dropOf = (v, kind) => v.drop ?? BELL_DROP.joint[kind];
const ENEMIES_KIND = (w, id) => w.enemies.find((q) => q.id === id)?.kind;

const NEAR = 0.1,
  FAR = 170,
  LIGHT_BUDGET = 8,
  LIGHT_FADE = 3,
  // the nearest LIGHT_BUDGET lamps are lit (a constant light count means no shader recompiles); the last one fades with how much nearer it is than
  // the first one left out (LIGHT_FADE m), so a lamp never switches on or off in one frame
  FX_LIGHTS = 4;
const lerp = (a, b, t) => a + (b - a) * t;
// the held lantern hangs above the HUD readouts (the outside playtest of 2026-11-18: in the Root Bell fight it hung over health and ammunition).
// Its box ends at 82% of the screen height with the lamp out (tests/lamp-clear.test.js projects it); the readouts start at about 90%
export const LAMP_Y = -0.17,
  LAMP_X = -0.44;
/*
 * what the comfort settings make of every camera motion and flash (1 = as built): head bob, the shake, the view's own kicks (recoil, a swing), the
 * widening of the view (sprint, air, a parry, a hit), the weapon's sway, the hurt flash, the muzzle light. reduced motion stills all of them.
 */
export function comfortFor({ reducedMotion = false, headBob = 'full', reduceFlashes = false } = {}) {
  const bob = headBob === 'off' ? 0 : headBob === 'gentle' ? 0.5 : 1;
  const c = reducedMotion
    ? { bob: 0, shake: 0, kick: 0.25, fov: 0, sway: 0.25, hurt: 0.35, muzzle: 0.4, boom: 1, flashMesh: true }
    : { bob, shake: 1, kick: 1, fov: 1, sway: 1, hurt: 1, muzzle: 1, boom: 1, flashMesh: true };
  // a separate choice from motion: what flares brightly, whether or not the camera moves
  return reduceFlashes ? { ...c, hurt: Math.min(c.hurt, 0.35), muzzle: Math.min(c.muzzle, 0.25), boom: 0.35, flashMesh: false } : c;
}
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/* * which builder draws a pickup (added the carbine, the rocket line-thrower, the tuning-fork and the chainsaw) */
/**
 * the Root Bell's clapper hangs on a pendulum: its lean in the rig's own axes (the top of the bell tilts toward the pivot, away from the side it is
 * displaced to), and whether the Last Note has opened its heart
 */
const bellPose = (e, yaw) => {
  const rb = e.rb,
    hung = rb.mode === 'hung' && rb.t0 != null,
    phi = hung ? (rb.phi ?? 0) : 0,
    dx = Math.cos(rb.theta ?? 0),
    dz = Math.sin(rb.theta ?? 0),
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  return { tiltX: (c * dx - s * dz) * phi, tiltZ: (s * dx + c * dz) * phi, last: rb.last ? 1 : 0 };
};
export const pickupMaker = (kind) =>
  kind === 'oil'
    ? () => makePickupOil()
    : kind === 'ammo_crate'
      ? () => makePickupCrate()
      : /^weapon_(boathook|marlinspike|mallet|axe|chainsaw)$/.test(kind)
        ? (k, pt, wt, gt) => makePickupMelee(k, wt, gt)
        : kind === 'ammo_rivet' || kind === 'weapon_rivet'
          ? makePickupRivet
          : kind === 'ammo_bolt' || kind === 'weapon_harpoon'
            ? makePickupHarpoon
            : kind === 'ammo_cell' || kind === 'weapon_arc'
              ? makePickupArc
              : kind === 'ammo_round' || kind === 'weapon_carbine'
                ? makePickupCarbine
                : kind === 'ammo_rocket' || kind === 'weapon_linethrower'
                  ? makePickupRocket
                  : kind === 'weapon_fork'
                    ? makePickupFork
                    : kind === 'weapon_mortar'
                      ? makePickupMortar
                      : makePickup;

/*
 * the share of the old weapon-scene light the held gun keeps in the darkest place (the rest of the range follows the place's own hemisphere); a probe
 * sets it live (`setup_weaponLight`)
 */
export const WEAPON_LIGHT = { floor: 0.35 };
/**
 * LOOK POLISH 5 (light) and 7 (hits): stronger pools of lamplight and darker between them (every place's general light, the hemisphere and the sun, a
 * little lower; its lamps a little brighter); the room lit by your
 * own muzzle for a moment (fire, a light in the WORLD, not only on the gun); a burst of light where a shot lands on a body; a cold rim of the place's
 * sky round every creature (entityflag.js RIM), weaker where the place is dark
 */
export const POLISH_LIGHT = { hemi: 0.84, sun: 0.88, lamp: 1.32, fire: 22, fireRange: 11, pop: { r: 0.17, life: 0.11, color: 0xffe2b0 }, rim: [0.06, 0.15] };
/** the oval a fallen body darkens: its middle and half-widths in world metres (a little over the body, never a dot) */
function lyingOval(body, y) {
  const b = new THREE.Box3(),
    v = new THREE.Vector3();
  body.traverse((o) => {
    const p = o.isMesh && !o.material?.transparent && o.geometry.attributes.position;
    if (!p) return;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      if (v.y < y + 0.6) b.expandByPoint(v);
    }
  });
  if (b.isEmpty()) return { x: 0, z: 0, rx: 0, rz: 0 };
  return { x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2, rx: ((b.max.x - b.min.x) / 2) * 1.15, rz: ((b.max.z - b.min.z) / 2) * 1.15 };
}

/** a body that has finished moving and may be frozen; the Root Bell is still being drawn up its chain for 3.5 s after it dies (rootbell.js) */
export const fallen = (e) => e.state === 'dead' && e.dead >= 1 && !(e.rb?.mode === 'rise' && e.rb.rt < 3.5);
/** a frozen body whose floor has taken it somewhere else since (a lift, the ferry under way): it must be drawn live again */
/** a leap through a window (vault.js): the crouch before it, then the body laid out flat to pass between sill and head */
const leapAt = (e, def) => {
  const V = def.vault,
    t = e.vault?.t;
  if (!V || t == null) return { lunge: 0, lean: 0 };
  const u = Math.min(1, Math.max(0, (t - V.crouch) / V.fly));
  return { lunge: t < V.crouch ? -(t / V.crouch) : 1, lean: 0.95 * Math.sin(Math.PI * u) };
};
const carried = (v, e) => Math.abs(e.x - v.frozenAt[0]) + Math.abs((e.y ?? 0) - v.frozenAt[1]) + Math.abs(e.z - v.frozenAt[2]) > 1e-3;

export class GameView {
  /** `built`: the level's mesh, when it was built ahead (game/prebuild.js) */
  constructor(renderer, tex, map, world, built = null) {
    this.renderer = renderer;
    this.tex = tex;
    this.map = map;
    this.time = 0;
    this.deadT = 0;
    this.recoil = 0;
    this.gunMem = { shot: 99, heat: {} }; // what the held gun's own parts remember (gunaction.js)
    this.flashT = 0;
    this.boomT = 9;
    this.hurtFlash = new HurtFlash();
    this.hitMarks = new HitMarkers();
    this.comfort = comfortFor();
    const scene = (this.scene = new THREE.Scene());
    scene.fog = new THREE.FogExp2(new THREE.Color(map.atmosphere.fog), map.atmosphere.fogDensity);
    const hemi = (this.hemi = new THREE.HemisphereLight(0x9fb4d0, 0x3a2a40, 2.4));
    scene.add(hemi);
    const sun = (this.sun = new THREE.DirectionalLight(0xd8b0e0, 1.3));
    sun.position.set(-8, 14, -6);
    scene.add(sun);
    scene.add(sun.target); // the sun stands over the map's middle (sunshadow.js placeSun), so its target is part of the scene
    this.ambient = map.atmosphere.ambient ?? 1; // dark levels (Signal House) dim the general light: the lamps carry the scene
    const far = WORKS[map.id]?.far ?? FAR;
    this.post = new PostPass(renderer, tex.paper_grain, NEAR, far);
    this.setPlace(lookOf(map.atmosphere)); // the place's light and grade
    const lvl = (this.lvl = built ?? buildLevel(map, tex, LEVEL_OPTS));
    scene.add(lvl.group);
    scene.matrixWorldAutoUpdate = false; // (updateShown, sight.js)
    this.sight = new Sight(map);
    this.sunShadow = setupSunShadow(renderer, sun, lvl.group, map); // design/VISUAL_AWE_PLAN.md A3: the sun casts under open sky
    this.creatureFx = map.entities.some(
      (q) => q.type === 'enemy' && (ENEMIES[q.kind]?.snipe || ENEMIES[q.kind]?.heal || ENEMIES[q.kind]?.node || ENEMIES[q.kind]?.boss),
    )
      ? makeCreatureFx(scene)
      : null;
    // made with the view when the map has a conductor or a clapper (the clapper's light must not change the scene's light count in a fight)
    this.hiveView = map.entities.some((q) => q.type === 'enemy' && (ENEMIES[q.kind]?.unison || q.kind === 'rootbell')) ? makeHiveView(scene) : null;
    this.world = world;
    this.decals = new DecalLayer(tex.decals_atlas);
    scene.add(this.decals.mesh); // marks that stay: what the map started with, then what the events leave
    if (tex.decals_floor_atlas && !map.noFloorMarks) {
      this.floorMarks = new DecalLayer(tex.decals_floor_atlas, { rings: { [FLOORMARKS.ring]: FLOORMARKS.cap }, emissive: 0x141414, order: 0.5 });
      this.floorMarks.addAll(floorMarks(map));
      this.floorMarks.trim();
      scene.add(this.floorMarks.mesh);
    } // what a floor is made of decides the marks it carries (floorscatter.js), under the blood
    {
      let s = 12345;
      this.decals.addAll(
        decalsAtLoad(map, () => {
          s = (s * 1664525 + 1013904223) >>> 0;
          return s / 4294967296;
        }),
      );
    }
    this.sky = new THREE.Mesh(
      new THREE.SphereGeometry(150, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      patchSky(
        new THREE.MeshBasicMaterial({ map: tex['sky_' + (map.atmosphere.sky ?? 'dusk')] ?? tex.sky_dusk, side: THREE.BackSide, fog: false, depthWrite: false }),
      ),
    );
    this.sky.renderOrder = -1;
    scene.add(this.sky);
    if (WORKS[map.id]?.dawn) this.sky.add(makeDawn(WORKS[map.id].dawn));
    if (!map.hasVoid) {
      // the dome ends at the horizon and the sea is cut off short of it: between them stood a strip of nothing, a black line
      this.haze = new THREE.Mesh(
        new THREE.CylinderGeometry(149, 149, 26, 24, 1, true).translate(0, -13, 0),
        new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false }),
      );
      this.haze.material.color = scene.fog.color; // (the same object: it follows the fog)
      this.haze.renderOrder = -1;
      this.sky.add(this.haze);
    }
    {
      const below = tex['sky_' + (map.atmosphere.sky ?? 'dusk') + '_below']; // a map with open sky has a lower dome too: the world beneath the feet
      if (map.hasVoid && below) {
        this.skyBelow = new THREE.Mesh(
          new THREE.SphereGeometry(150, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
          new THREE.MeshBasicMaterial({ map: below, side: THREE.BackSide, fog: false, depthWrite: false }),
        );
        this.skyBelow.renderOrder = -1;
        scene.add(this.skyBelow);
      }
      this.ventViews = map.vents.map((v) => {
        const vv = makeVentView(map, v, map.floor(v.at[0], v.at[1]));
        scene.add(vv.group);
        return vv;
      }); // the launch plates
      this.loadViews = map.loads.map((L) => {
        const lv = makeLoadView(map, L, map.floor(L.rect[0], L.rect[1]));
        scene.add(lv.group);
        return lv;
      }); // the falling loads
      this.carView = map.cars.length ? makeCarView(map) : null;
      if (this.carView) scene.add(this.carView.group); // the cars that ride the loop
      this.tideView = map.tide && !WORKS[map.id]?.plug ? (map.tide.turn ? makeSpringSea(map) : makeTideView(map, tex)) : null;
      if (this.tideView) scene.add(this.tideView.group); // the sea that rises and falls on the clock
      this.beltView = map.belts.length ? makeBeltView(map) : null;
      if (this.beltView) scene.add(this.beltView.group); // the conveyors on a clock
      this.chimeView = map.props.some((q) => q.kind === 'chime' || q.kind === 'chimetree') ? makeChimeView(map) : null;
      if (this.chimeView) scene.add(this.chimeView.group); // the chimes and the tree
      this.beamView = map.emitters.length || map.mirrors.length ? makeBeamView(map, tex) : null;
      if (this.beamView) scene.add(this.beamView.group);
      this.sweepView = map.entities.some((q) => q.type === 'enemy' && ENEMIES[q.kind]?.sweep) ? makeSweepView() : null;
      // the Gate Warden's beam // the Mirror Array's emitters, mirrors, receivers and the light between them
      if (this.sweepView) scene.add(this.sweepView.group);
      this.airK = 0;
    }
    this.cam = new THREE.PerspectiveCamera(70, 16 / 9, NEAR, far);
    this.cam.rotation.order = 'YXZ';
    // the haze reads a pixel's place in the world back from its depth: it needs the camera's own two matrices (haze.js, post.js)
    this.post.uniforms.uInvProj.value = this.cam.projectionMatrixInverse;
    this.post.uniforms.uCamMat.value = this.cam.matrixWorld;
    this.flareLight = new THREE.PointLight(0xff9040, 0, 16, 2);
    this.boomLight = new THREE.PointLight(0xffb060, 0, 20, 2);
    scene.add(this.flareLight, this.boomLight);
    this.fireLight = new THREE.PointLight(0xffa040, 0, POLISH_LIGHT.fireRange, 2);
    scene.add(this.fireLight); // look polish 7: your shot lights the room (a constant light count: it is always there, at 0 between shots)
    this.tells = new Tells(scene);
    this.impacts = new ImpactFx(scene, () => this.rnd());
    this.impacts.onStain = (x, y, z, size, ichor) => stainSpecs(map, x, y, z, size, ichor, () => this.rnd()).forEach((q) => this.stain(q));
    this.shedEmber = (p, vx, vy, vz) => this.impacts.ember(p, vx, vy, vz); // (what a flare leaves behind it)
    this.marks = new ShotMarks(scene, lvl, map, () => this.rnd()); // a hole for every pellet, where it really landed
    this.seed = SEED;
    this.smash = map.smash ? new SmashFx(lvl, WATER_Y, () => this.rnd()) : null; // crates and casks come apart into their boards
    this.smash?.sync(world);
    for (const i of world.smash?.gone ?? []) this.marks.gone.add(i);
    if (this.smash) this.smash.onFall = (x, z, c) => this.wallDust(x, z, c);
    this.decor = this.smash ? new Decor(lvl, map, this.smash, this.marks) : null; // shelves, signs, lamps: what the simulation does not know of
    if (this.decor) this.decor.onPane = (it) => this.decals.drop((q) => onPane(q, it.box)); // (the blood on it goes with the glass)
    if (this.decor) this.marks.lamps = (a, b) => this.decor.lampOn(a, b);
    this.falls = this.smash
      ? new FallsView(scene, lvl, map, {
          smash: this.smash,
          decor: this.decor,
          impacts: this.impacts,
          rnd: () => this.rnd(),
          dust: (x, z) => this.wallDust(x, z, null, 1.1),
        })
      : null; // the crane's load, the ceiling lamps, the tar barrels (engine/falls.js)
    this.topple = map.props.some((p) => p.row)
      ? new ToppleView(scene, map, {
          smash: this.smash,
          marks: this.marks,
          impacts: this.impacts,
          rnd: () => this.rnd(),
          dust: (x, z) => this.wallDust(x, z, null, 1.1),
        })
      : null; // whole rows of props (engine/topple.js)
    this.market = map.market ? new MarketView(scene, map, { impacts: this.impacts, rnd: () => this.rnd() }) : null; // nets, fish, sea, clock (engine/market.js)
    // the plug of a cistern, its water that is a mirror, what floats on it (engine/plug.js)
    this.plug = WORKS[map.id]?.plug ? new PlugView(scene, map, WORKS[map.id].plug, tex, { impacts: this.impacts, rnd: () => this.rnd() }) : null;
    this.hill = map.hill && WORKS[map.id]?.beacon ? new HillView(scene, map, WORKS[map.id], lvl, { tex, impacts: this.impacts, rnd: () => this.rnd() }) : null; // (engine/hill.js)
    this.great = WORKS[map.id]?.great ? new GreatLamp(scene, lvl, map, WORKS[map.id].great) : null; // the lighthouse's own lamp
    this.shaken = 99; // how far the bell's ring has come this time: what it passes sheds its dust once
    this.sinking = lvl.sinkers?.length
      ? new Sinking(
          lvl.sinkers,
          map.scenery ?? [],
          this.marks,
          (...a) => this.impacts.burst(...a),
          () => this.rnd(),
          WATER_Y,
        )
      : null;
    this.motors = lvl.motors?.length ? new MotorView(scene, lvl.motors, { impacts: this.impacts, marks: this.marks, rnd: () => this.rnd() }) : null;
    this.wake = WORKS[map.id]?.wake ? new ShipWake(scene, WORKS[map.id].ship, WORKS[map.id].wake.winch) : null;
    this.line = map.freight ? new Lineway(this) : null; // the row of pods you leave in (engine/freight.js)
    this.lift = map.lift ? new LiftView(scene, map, { tex, impacts: this.impacts, shake: (k) => (this.shakeAmp = this.shakeT = k) }) : null; // (engine/lift.js)
    this.away = lvl.ship ? new Castaway(this, lvl.ship, WATER_Y) : null; // the ferry the tide takes (engine/castoff.js)
    this.life = WORKS[map.id]?.life && this.smash ? makeLife(scene, WORKS[map.id].life, () => this.rnd(), this.marks.grid) : null; // gulls, smoke
    this.casingQ = [];
    this.hands = null; // the reload on screen, or the one just dropped (reload-anim.js)
    this.gore = 'full';
    this.popGeo = new THREE.IcosahedronGeometry(POLISH_LIGHT.pop.r, 1);
    this.popMat = new THREE.MeshBasicMaterial({
      color: POLISH_LIGHT.pop.color,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.pops = [];
    // weapon overlay
    const ws = (this.weaponScene = new THREE.Scene());
    this.weaponCam = new THREE.PerspectiveCamera(58, 16 / 9, NEAR, FAR);
    const wHemi = (this.weaponHemi = new THREE.HemisphereLight(0x9fb8d0, 0x3a2a30, 1.5));
    ws.add(wHemi);
    const key = (this.weaponKey = new THREE.DirectionalLight(0xffe0b0, 1.6));
    key.position.set(-1, 1.5, 1);
    ws.add(key); // the held gun wears the PLACE's light (setPlace scales these two, with a floor so it is never lost)
    this.setPlace(this.look);
    this.muzzleLight = new THREE.PointLight(0xffa040, 0, 4, 2);
    this.muzzleLight.position.set(0.1, 0, -0.9);
    ws.add(this.muzzleLight);
    if (map.lantern) {
      this.handLamp = new THREE.PointLight(0xffc070, 0, 22, 1.5);
      scene.add(this.handLamp);
      this.lampK = 0;
      this.lampModel = makeHandLantern(tex.flarecannon_atlas, tex.guns_atlas);
      this.lampModel.scale.setScalar(0.6);
      this.lampModel.position.set(LAMP_X, LAMP_Y, -0.7);
      this.lampCrook = makeLanternCrook(tex.flarecannon_atlas, tex.guns_atlas);
      this.lampCrook.scale.setScalar(0.6);
      this.lampCrook.position.copy(this.lampModel.position);
      ws.add(this.lampModel, this.lampCrook);
      // the hand lantern: one warm light that rides with the eye (it is in the scene for the whole level, at strength 0 when out: a constant light
      // count means no shader recompile) and a brass lantern on a crook at the left of the weapon view
    }
    this.WPOS = new THREE.Vector3(0.2, -0.2, -0.46);
    for (const gtex of [tex.guns_atlas, tex.flarecannon_atlas])
      if (gtex && gtex.magFilter !== THREE.LinearFilter) {
        gtex.magFilter = THREE.LinearFilter;
        gtex.needsUpdate = true;
      } // look polish 1: the held gun is drawn at the screen's resolution, so its paint is filtered, not blown up into squares
    const gt = tex.guns_atlas;
    this.rigs = {
      flare: makeFlareCannon(tex.flarecannon_atlas, gt),
      scattergun: makeScattergun(tex.flarecannon_atlas, gt),
      rivet: makeRivetDriver(tex.flarecannon_atlas, gt),
      harpoon: makeHarpoonRifle(tex.flarecannon_atlas, gt),
      arc: makeArcLamp(tex.flarecannon_atlas, gt),
      carbine: makeCarbine(tex.flarecannon_atlas, gt),
      linethrower: makeLineThrower(tex.flarecannon_atlas, gt),
      fork: makeFork(tex.flarecannon_atlas, gt),
      mortar: makeMortar(tex.flarecannon_atlas, gt),
      ...Object.fromEntries(Object.entries(MELEE_MAKERS).map(([id, make]) => [id, make(tex.flarecannon_atlas, gt)])),
    }; // + fists and the found melee weapons (models_melee.js)
    this.cine = null; // a story scene's camera pose { x, y, z, yaw, pitch, fov } while one plays (setCinematic); render only
    this.swingAlt = false;
    this.hitKick = 0;
    this.killKick = 0; // (the view alone jumps at a kill, not the gun)
    this.parryT = 9;
    this.motes = [];
    this.lastCharge = 0;
    this.vm = new SwingClock();
    this.lag = { x: 0, y: 0 };
    this.lastLook = null; // the swing's own clock (a freeze on contact: view only), the view model trailing a turning view
    for (const rig of Object.values(this.rigs)) {
      rig.group.scale.setScalar(HIP_SCALE);
      rig.group.position.copy(this.WPOS);
      rig.group.visible = false;
      ws.add(rig.group);
    }
    this.targetWeapon = world.player.weapon;
    this.prevWeapon = world.player.weapon;
    this.pumpT = 0;
    // weapon stays in the near depth range so world depth survives for the outline pass
    const nearDepth = '#include <project_vertex>\n gl_Position.z = gl_Position.z * 0.05 - gl_Position.w * 0.95;';
    this.inkLine = { value: new THREE.Vector2(0.001, 0.002) };
    for (const rig of Object.values(this.rigs)) {
      weldRig(rig);
      rig.group.traverse((o) => {
        if (!o.isMesh) return;
        const m = o.material;
        m.onBeforeCompile = (s) => {
          patchGunGlint(s, m);
          s.vertexShader = s.vertexShader.replace('#include <project_vertex>', nearDepth);
        };
        m.customProgramCacheKey = () => (m.userData.atlas === 'none' ? 'weapon-body' : 'weapon-depth');
      });
      inkRig(rig, this.inkLine);
    } // (look polish 1: the weapon has its own screen-resolution target and its own ink in post.js, so it writes a real alpha)
    this.enemyViews = new Map();
    this.pickupViews = new Map();
    this.projViews = new Map();
    this.debris = [];
    this.prev = { player: { x: 0, z: 0, yaw: 0, pitch: 0 }, enemies: new Map() };
    this.seed = SEED;
    this.debGeo = new THREE.TetrahedronGeometry(0.09);
    this.debMat = new THREE.MeshBasicMaterial({ color: 0xff8a30 });
    this.dustMat = new THREE.MeshBasicMaterial({ color: 0x9a8a72 });
    this.shotGeo = new THREE.IcosahedronGeometry(0.17, 1);
    this.shotRing = new THREE.TorusGeometry(0.3, 0.025, 4, 14);
    this.shotMat = new THREE.MeshBasicMaterial({ color: 0x3fffe0 });
    this.shotViews = new Map(); // Bellhand toll-shots: teal, slow, readable
    // Gate 2 effects: channel beams and node links (thin teal cylinders), the Cantor's shield, expanding tone-pulse rings
    this.beamGeo = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
    this.beamMat = new THREE.MeshBasicMaterial({ color: 0x3fffe0, transparent: true, opacity: 0.55, depthWrite: false });
    this.beams = new Map();
    this.ringGeo = ringGeometry(72);
    this.pulseViews = new Map();
    this.tearGeo = new THREE.IcosahedronGeometry(0.36, 1);
    this.tearMat = new THREE.MeshBasicMaterial({ color: 0xffd468 });
    this.tearCoreGeo = new THREE.IcosahedronGeometry(0.17, 0);
    this.tearCoreMat = new THREE.MeshBasicMaterial({ color: 0xfffbe6 });
    this.tearViews = new Map();
    this.poolGeo = new THREE.CircleGeometry(1, 28);
    this.poolViews = new Map();
    this.wardViews = new Map();
    this.wardRingMat = new THREE.MeshBasicMaterial({ color: 0xbafff2, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false });
    // the floor ring of an awake Acolyte's ward // a Weeping Mother's tears in the air and the pools they leave
    this.wardDiscMat = new THREE.MeshBasicMaterial({ color: 0x3fffe0, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false });
    this.streakMat = new THREE.MeshBasicMaterial({ color: 0xbafff2, transparent: true, opacity: 0.85, depthWrite: false });
    this.arcMat = new THREE.MeshBasicMaterial({ color: 0x3fffe0, transparent: true, opacity: 0.95, depthWrite: false });
    this.arcs = [];
    this.arcLife = 0.09;
    this.lampLight = new THREE.PointLight(0x6ffff0, 0, 14, 2);
    // the lamp's lightning (jagged teal segments, 0.09 s) and the glow it throws on the level (the light is always in the scene: a constant light
    // count means no shader recompiles)
    scene.add(this.lampLight);
    this.stuckGeo = new THREE.CylinderGeometry(0.022, 0.022, 1.0, 6);
    this.stuckMat = new THREE.MeshLambertMaterial({ color: 0xaab8bc, emissive: 0x1a3a38 });
    this.bolts = []; // the harpoon's streak (a thin teal line, 0.22 s) and the bolt it leaves standing in a wall (12 s, the newest 24)
    this.burnViews = new Map();
    this.burnLight = new THREE.PointLight(0xff8a30, 0, 14, 2);
    scene.add(this.burnLight);
    this.moteGeo = new THREE.IcosahedronGeometry(0.05, 0);
    this.moteMat = new THREE.MeshBasicMaterial({ color: 0x7ffff0 });
    this.sparkMat = new THREE.MeshBasicMaterial({ color: 0xfff0b0 });
    this.emberMat = new THREE.MeshBasicMaterial({ color: 0xff8a2a });
    // embers off a creature alight, frost off a chilled one // the Vael's light going out of a body; the spark of a blow
    this.frostMat = new THREE.MeshBasicMaterial({ color: 0xbfeaff });
    // the rocket's light and smoke, the gravity tool's beam / shock rings / movable props, and what a boom's size does
    this.rocketLight = new THREE.PointLight(0xff9a40, 0, 16, 2);
    scene.add(this.rocketLight);
    this.puffGeo = new THREE.SphereGeometry(0.19, 10, 7);
    this.puffMat = puffMaterial(0x968e80, 0.5);
    this.puffs = [];
    this.woodMat = new THREE.MeshBasicMaterial({ color: 0x8a6a3a });
    this.shocks = [];
    this.shockFree = [];
    this.shockGeo = new THREE.TorusGeometry(1, 0.03, 4, 28);
    this.shockMat = new THREE.MeshBasicMaterial({ color: 0xbafff2, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide });
    // the shell of sound round a creature's bell (choir_kit.js): in the wardrobe, for whoever only comes out of a pod
    this.echoMat = new THREE.MeshBasicMaterial({ color: 0x3fffe0, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.BackSide });
    this.physViews = new Map();
    this.tractor = null;
    this.puntT = 9;
    this.boomK = 1;
    this.shadows = makeShadows();
    this.scene.add(this.shadows.mesh); // a soft contact shadow under every live creature (shadows.js: one instanced mesh)
    this.shield = null;
    this.shieldFlash = 0;
    this.ripples = []; // the boss's shield is bands of plates (shield.js), and a hit it absorbs sends a ring of sound out
    this.beforeStep(world);
    for (const o of this.own()) keep(o);
    this.wardrobe();
  }
  /**
   * one hidden thing for every material that only shows itself in a fight: its shader is made with the level's own and stays. (tools/dev/probe-hitch.mjs, 2026-12-24:
   * the first shot of a level stood still for 200 ms, and every fire made its two shaders anew and threw them away, 5 to 300 ms each time; the test is
   * tests/late-shaders.test.js)
   */
  wardrobe() {
    this.kept = new THREE.Group();
    for (const m of this.own()) if (m instanceof THREE.Material) this.kept.add(new THREE.Mesh(this.puffGeo, m));
    this.keptFire = makeFire({ rnd: () => 0.5 });
    this.kept.add(this.keptFire.group, makeFlareRound());
    if (this.lvl.podViews?.size) this.kept.add(new THREE.Mesh(this.puffGeo, slimeOf('husk')));
    this.kept.visible = false;
    this.scene.add(this.kept);
  }
  /** the shapes and materials this view made for its short-lived things (sparks, bolts, tears): many wear them, `dispose` frees them all by itself */
  own() {
    return Object.values(this).filter((o) => o instanceof THREE.BufferGeometry || o instanceof THREE.Material);
  }
  rnd() {
    this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }
  /** the level's shaders go to the driver together (post.js prepare); `ready` turns true when it has made them all */
  askShaders() {
    this.asked = true;
    this.post.prepare(this.scene, this.cam, this.weaponScene, this.weaponCam).then(
      () => (this.ready = true),
      () => (this.ready = true),
    );
  }
  /** everything a first frame does, short of drawing it: the shaders are asked for exactly as that frame will want them */
  getReady(w, held = [], ask = true) {
    this.asked = !ask;
    const mine = this.wears();
    // `held` = the last level's materials (dispose). One that both levels wear and that reads a level's own numbers (the wind, the bell) is made again
    for (const m of held) if (mine.has(m) && Object.hasOwn(m, 'onBeforeCompile')) m.dispose();
    this.quiet = true;
    this.render(w, 1, 0);
    this.quiet = false;
    // ... and what only the last level wore goes now, not before: the shaders both levels use have not been made twice
    if (held.length) for (const m of (this.wears(mine), held)) if (!mine.has(m)) freeMaterial(m);
  }
  /**
   * the shaders a few at a time, for a view nobody is looking at yet (a level's worth at once keeps the card busy for two seconds, and the title with it).
   * One call a frame; true when they are all made
   */
  askSlowly() {
    this.toAsk ??= this.post.toPrepare(this.scene, this.cam, this.weaponScene, this.weaponCam);
    this.waiting ??= 0;
    const end = performance.now() + 4,
      back = () => this.waiting--;
    while (this.toAsk.length && this.waiting < 6 && performance.now() < end) {
      this.waiting++;
      Promise.resolve(this.post.prepareOne(this.toAsk.pop())).then(back, back);
    }
    return !this.toAsk.length && !this.waiting;
  }
  /**
   * this view was made ahead of time with a stand-in world of the same map (main.js warmUp): `world` is the one that is played. What the stand-in's first
   * picture left is right for a creature that stands where this world has it; every other one is made anew
   */
  take(world) {
    this.world = world;
    this.seed = SEED; // (what is broken already lies where it would have fallen)
    this.smash?.sync(world);
    if (this.great) this.great.seen = false; // (and a lamp that is out in the save does not go out once more)
    for (const v of [this.topple, this.falls]) if (v) v.first = true; // (what fell before the save lies there: it does not fall again)
    this.seed = SEED;
    for (const i of world.smash?.gone ?? []) this.marks.gone.add(i);
    this.targetWeapon = this.prevWeapon = world.player.weapon;
    const now = new Map(world.enemies.map((e) => [e.id, e]));
    for (const [id, v] of this.enemyViews) if (!sameSleeper(v.first, now.get(id))) this.dropEnemy(id, v);
    this.prev.enemies.clear();
    this.eyeBase = null;
    this.lastLook = null;
    this._haze = this._hazeKey = null;
    this.beforeStep(world);
  }
  /** a body nobody simulates yet: whoever shows in a pod that is peeling (podview.js) */
  bodyFor(kind) {
    const v = ENEMY_MODELS[kind](this.tex, this.map);
    markEntity(v.root, { hostile: true });
    return v;
  }
  /** the player's own body, hidden until its pod opens (keptview.js, podview.js) */
  bodyOfYours(gun) {
    const v = makeKept(this.tex, gun);
    v.gun = gun;
    v.root.visible = false;
    markEntity(v.root, { hostile: true });
    this.scene.add(v.root);
    return v;
  }
  takeKept(gun) {
    const v = this.keptBody?.gun === gun ? this.keptBody : this.bodyOfYours(gun);
    if (v === this.keptBody) this.keptBody = null;
    v.root.visible = true;
    return v;
  }
  dropEnemy(id, v) {
    this.enemyViews.delete(id);
    this.prev.enemies.delete(id);
    for (const o of [v.root, v.frozen])
      if (o) {
        this.scene.remove(o);
        freeTree(o);
      }
  }
  /** every material something of this level wears */
  wears(all = new Set()) {
    const note = (o) => o.material && [o.material].flat().forEach((m) => all.add(m));
    for (const s of [this.scene, this.weaponScene]) s.traverse(note);
    for (const v of this.enemyViews.values()) v.root.traverse(note);
    return all;
  }
  setSize(w, h, internalW) {
    this.renderer.setSize(w, h, false);
    this.cam.aspect = this.weaponCam.aspect = w / h;
    this.cam.updateProjectionMatrix();
    this.weaponCam.updateProjectionMatrix();
    this.post.resize(internalW, Math.max(90, Math.round((internalW * h) / w)), w, h);
  }
  /** the lamp's shot has gone into the water: the room is lit from under, white and then blue */
  blueLight(e) {
    const [x, z] = e.wet[0];
    this.boomT = 0;
    this.boomK = this.calm?.reduceFlashes ? 0.5 : 1.5;
    this.boomLight.position.set(x, this.plug.water.at(x, z) + 1.1, z);
    this.boomLight.color.setHex(0x8fe6ff);
  }
  /** how large a picture the black water makes of the room: half, a quarter for a weak machine, none without a card or when nobody could see it */
  mirrorSize() {
    const lvl = this.fxLevel ?? 0,
      k = lvl < 1 ? 2 : 4,
      rt = this.post.rt;
    return this.post.software || lvl > 1 || !rt ? null : [Math.round(rt.width / k), Math.round(rt.height / k)];
  }
  /**
   * FREEZE F11 (the quality governor's second rung, game/quality.js): 0 = everything; 1 hides the creatures' contact shadows, the counter-change and the marks on the
   * floors; 2 also lights only the nearest FX_LIGHTS lamps (a one-time shader recompile, then a shorter light loop).
   * Render only: nothing here is read by the simulation.
   */
  setEffects(level = 0) {
    this.fxLevel = level;
    if (this.shadows) this.shadows.mesh.visible = level < 1;
    if (this.floorMarks) this.floorMarks.mesh.visible = level < 1;
    this.lightBudget = level >= 2 ? FX_LIGHTS : LIGHT_BUDGET;
    if (this.sunShadow?.on) setSunShadow(this.renderer, this.sun, level < 1); // the sun's shadows are the first thing a weak machine drops
  }
  setLook({
    outline,
    paint,
    fov = VIEW.fov,
    brightness = 1,
    reducedMotion = false,
    headBob = 'full',
    gore = 'full',
    palette = 'standard',
    reduceFlashes = false,
    blockHelp = true,
  }) {
    this.blockHelp = blockHelp;
    this.gore = gore;
    {
      const P = paletteOf(palette);
      this.post.uniforms.uHostile.value.set(...P.hostile);
      this.tells?.setColors(P.melee, P.ranged);
    }
    // every camera motion and flash the settings can calm (render only: the sim is untouched)
    this.comfort = comfortFor({ reducedMotion, headBob, reduceFlashes });
    this.calm = { reducedMotion, reduceFlashes };
    this.post.uniforms.uOutline.value = outline ? 1 : 0;
    this.post.uniforms.uPaint.value = paint ? 1 : 0;
    this.brightness = brightness;
    this.post.uniforms.uExposure.value = 2.2 * brightness * (this.exposureK ?? 1); // the player's brightness setting times the place's exposure
    this.baseFov = fov;
    this.adsFov = fov * (VIEW.adsFov / VIEW.fov); // aiming keeps the same zoom ratio at any field of view
  }

  /** a level played again: `run` = the film of your best run of it (game/ghost.js), null = nobody */
  race(run) {
    if (run && this.ghost?.run !== run) {
      this.ghost?.dispose();
      this.ghost = new GhostView(run, this.tex);
      this.ghost.prepare(this.renderer, this.cam, this.post.rt);
    }
    if (this.ghost) this.ghost.on = !!run;
  }
  /*
   * a dev map may list `lookZones: [{ rect: [x0, z0, x1, z1], look, sky?, fog?, fogDensity? }]` (cells): the room the player stands in is lit and
   * graded by that look and wears its sky and fog; elsewhere the map's own
   */
  applyZone(zones, p) {
    const cx = Math.floor(p.x / this.map.cell),
      cz = Math.floor(p.z / this.map.cell);
    let z = null;
    for (const q of zones)
      if (cx >= q.rect[0] && cx <= q.rect[2] && cz >= q.rect[1] && cz <= q.rect[3]) {
        z = q;
        break;
      }
    const id = z ? z.look + '|' + (z.sky ?? '') : '';
    if (id === this.zoneId) return;
    this.zoneId = id;
    const look = LOOKS[z?.look ?? this.map.atmosphere.look] ?? LOOKS.harbour;
    this.setPlace(look);
    const fog = z?.fog ?? this.map.atmosphere.fog,
      dens = z?.fogDensity ?? this.map.atmosphere.fogDensity;
    this.scene.fog.color.set(fog);
    this.scene.fog.density = dens;
    const skyTex = this.tex['sky_' + (z?.sky ?? this.map.atmosphere.sky ?? 'dusk')] ?? this.tex.sky_dusk;
    if (this.sky.material.map !== skyTex) {
      this.sky.material.map = skyTex;
      this.sky.material.needsUpdate = true;
    }
  }
  /** call before each sim step so render can interpolate */
  beforeStep(w) {
    const p = w.player;
    Object.assign(this.prev.player, { x: p.x, z: p.z, y: p.y ?? 0, yaw: p.yaw, pitch: p.pitch });
    if (this.eyeBase == null) this.eyeBase = p.y ?? 0;
    for (const e of w.enemies) {
      let s = this.prev.enemies.get(e.id);
      if (!s) this.prev.enemies.set(e.id, (s = {}));
      s.x = e.x;
      s.z = e.z;
      s.y = e.y ?? 0;
      s.yaw = e.yaw;
    }
  }
  /** the player has been put somewhere else: the eye goes with them, it does not fly there */
  snap(w) {
    this.beforeStep(w);
    this.eyeBase = w.player.y ?? 0;
    this.lastLook = null;
  }
  /** a thin teal cylinder from a to b (created on first use, moved every frame) */
  beam(key, ax, ay, az, bx, by, bz, radius) {
    let m = this.beams.get(key);
    if (!m) {
      m = new THREE.Mesh(this.beamGeo, this.beamMat);
      this.scene.add(m);
      this.beams.set(key, m);
    }
    const dx = bx - ax,
      dy = by - ay,
      dz = bz - az,
      len = Math.hypot(dx, dy, dz) || 1;
    m.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
    m.scale.set(radius, len, radius);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / len, dy / len, dz / len));
    m.userData.a = [ax, ay, az];
    m.userData.b = [bx, by, bz];
  }
  /** a mark on the world, unless what it would be on is a hole: a window that is open, or glass that has been shot out */
  stain(spec) {
    if (!inOpening(this.world.map, spec) && !this.decor?.bare(spec)) this.decals.add(spec);
  }
  handleEvents(events) {
    const dctx = {
      map: this.map,
      ex: this.cam.position.x,
      ez: this.cam.position.z,
      rnd: () => this.rnd(),
      kindAt: (x, z) => {
        let best = null,
          bd = 2.5;
        for (const en of this.world?.enemies ?? []) {
          const d = Math.hypot(en.x - x, en.z - z);
          if (d < bd) {
            bd = d;
            best = en.kind;
          }
        }
        return best;
      },
    };
    for (const e of events) {
      if (this.plug && PLUG_EVENTS.has(e.type) && this.plug.event(this.world, e)) this.blueLight(e);
      if (this.life) gullEvent(this, e);
      if (e.type === 'dmg') this.wound(e);
      if (e.type === 'dmg' && !e.killed) this.flinch(e);
      else if (e.type === 'enemy_died') this.killed(e);
      else if (e.type === 'enemy_revived') this.revived(e);
      else if (e.type === 'fell') this.landed(e);
      else if (e.type === 'pod_burst') burstPod(this, e);
      else if (heavyEvent(this, e)) continue;
      else if (this.line?.event(e) || this.lift?.event(e)) continue;
      else if (this.away) this.away.event(e);
      if (e.type === 'hurt') {
        const dir = Number.isFinite(e.fx) && Number.isFinite(e.fz),
          p = this.world?.player;
        this.hurtFlash.hit(e.amount, dir ? 0.45 : 1);
        if (dir && p) this.hitMarks.hit(e.fx, e.fz, e.amount, p.x, p.z, p.yaw, e.soak);
        // a blow with a source points at it (hitdir.js) and flushes the edges less; the flush follows the size of the hit (hurtflash.js); p.hurt stays
        // sim state
      }
      // a hit, a death, a blast: the room keeps it (a shot's hole is shotmarks.js's)
      if (e.type !== 'impact') for (const spec of decalsForEvent(e, dctx)) this.stain(spec);
      if (e.type === 'fire') {
        const F = shotFeel(e.weapon, { charge: e.charge ?? 0, mod: e.mod ?? null, load: e.load ?? null });
        gunFired(this.gunMem, e.weapon);
        this.recoil = F.recoil;
        this.recoilRate = F.recover;
        this.flashT = F.flash;
        if (F.pump) this.pumpT = 0.9;
        if (F.spin) this.spinKick = 1;
        this.shakeAmp = Math.max(this.shakeT > 0 ? this.shakeAmp : 0, F.shake); // the kick: heavy guns shake the view, the rivets barely
        this.shakeT = Math.max(this.shakeT || 0, F.shakeT);
        this.fireLight.color.setHex(F.fire); // each gun lights the room its own colour (a load its own)
        this.fireK = F.light;
        this.muzzleLight.color.setHex(F.muzzle);
        if (F.casing) this.casingQ.push({ kind: F.casing, t: F.casingAt });
      } else if (e.type === 'reload_step') {
        const L = LITTER[e.gun]?.[e.step]; // out of the hands, onto the floor
        for (let i = L ? L[1](e) : 0; i > 0; i--) this.casingQ.push({ kind: L[0], t: L[2] + 0.04 * i, let: 1 });
      } else if (e.type === 'enemy_hit')
        this.addPop(e); // look polish 7: a burst of light where the shot met the body
      else if (e.type === 'snipe_shot')
        this.creatureFx?.shot(e); // the line that was fired stays bright for a tenth of a second
      else if (e.type === 'swing') {
        this.swingAlt = e.kind === 'jab' ? !this.swingAlt : this.swingAlt;
        this.vm.start(e.kind, e.tick * TICK);
        this.blowAt = this.decor ? { t: 0.13, dmg: e.kind === 'jab' ? 14 : 34 } : null;
      } else if (e.type === 'melee_hit') {
        this.vm.hit(e.kind, e.killed); // the weapon sticks in the body for a moment (the view model only)
        this.hitKick = e.kind === 'heavy' || e.kind === 'axe' || e.kind === 'mallet' ? 1.4 : 0.8;
        this.shakeAmp = Math.max(this.shakeT > 0 ? this.shakeAmp : 0, this.hitKick * 0.45);
        this.shakeT = Math.max(this.shakeT || 0, 0.25);
        for (let i = 0; i < 5; i++) {
          const m = new THREE.Mesh(this.debGeo, this.sparkMat);
          m.scale.setScalar(0.5);
          m.position.set(e.x, 1.1, e.z);
          this.scene.add(m);
          this.debris.push({
            m,
            v: new THREE.Vector3(this.rnd() - 0.5, this.rnd() * 0.7 + 0.2, this.rnd() - 0.5).multiplyScalar(4.5),
            life: 0.25 + this.rnd() * 0.2,
          });
        }
      } else if (e.type === 'slam') {
        // the floor jumps: dust in a ring as wide as it reaches
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          for (const r of [0.55, 1]) this.impacts.burst('soft', e.x + Math.cos(a) * SLAM.r * r, e.y + 0.08, e.z + Math.sin(a) * SLAM.r * r, 1.6);
        }
        this.shakeAmp = Math.max(this.shakeT > 0 ? this.shakeAmp : 0, 0.8);
        this.shakeT = Math.max(this.shakeT || 0, 0.3);
      } else if (e.type === 'parry') {
        this.parryT = 0;
        this.shakeAmp = Math.max(this.shakeT > 0 ? this.shakeAmp : 0, 0.5);
        this.shakeT = Math.max(this.shakeT || 0, 0.3);
        for (let i = 0; i < 9; i++) {
          const m = new THREE.Mesh(this.debGeo, this.sparkMat);
          m.scale.setScalar(0.6);
          m.position.set(e.x, 1.3, e.z);
          this.scene.add(m);
          this.debris.push({
            m,
            v: new THREE.Vector3(this.rnd() - 0.5, this.rnd() * 0.9 + 0.2, this.rnd() - 0.5).multiplyScalar(6),
            life: 0.3 + this.rnd() * 0.25,
          });
        }
      } else if (e.type === 'block' || e.type === 'guard_break') {
        this.shakeAmp = Math.max(this.shakeT > 0 ? this.shakeAmp : 0, e.type === 'block' ? 0.25 : 0.7);
        this.shakeT = Math.max(this.shakeT || 0, 0.25);
      } else if (e.type === 'enemy_died') {
        for (let i = 0; i < 7; i++) {
          const m = new THREE.Mesh(this.moteGeo, this.moteMat);
          m.position.set(e.x + (this.rnd() - 0.5) * 0.5, 0.6 + this.rnd() * 1.0, e.z + (this.rnd() - 0.5) * 0.5);
          this.scene.add(m);
          this.motes.push({
            m,
            v: new THREE.Vector3((this.rnd() - 0.5) * 0.6, 0.6 + this.rnd() * 0.9, (this.rnd() - 0.5) * 0.6),
            life: 0.9 + this.rnd() * 0.7,
            max: 1.6,
          });
        }
      } else if (e.type === 'vent_launch') {
        this.flashT = 0.1;
        this.shakeAmp = Math.max(this.shakeT > 0 ? this.shakeAmp : 0, 0.3);
        this.shakeT = Math.max(this.shakeT || 0, 0.22);
        const vv = this.ventViews?.find((q) => Math.hypot(q.group.position.x - e.x, q.group.position.z - e.z) < 2.5);
        if (vv) vv.flash = 1;
      } else if (e.type === 'air_land') {
        const k = Math.min(1, (e.speed ?? 0) / 5);
        this.shakeAmp = Math.max(this.shakeT > 0 ? this.shakeAmp : 0, 0.12 + 0.3 * k);
        this.shakeT = Math.max(this.shakeT || 0, 0.22);
      } else if (e.type === 'void_fall') {
        this.flashT = 0.18;
        this.shakeAmp = Math.max(this.shakeT > 0 ? this.shakeAmp : 0, 0.5);
        this.shakeT = Math.max(this.shakeT || 0, 0.4);
      } else if (e.type === 'load_land') {
        const d = Math.hypot(this.cam.position.x - e.x, this.cam.position.z - e.z),
          k = Math.max(0, 1 - d / 40);
        this.shakeAmp = Math.max(this.shakeT > 0 ? this.shakeAmp : 0, 0.9 * k);
        this.shakeT = Math.max(this.shakeT || 0, 0.5 * k + 0.05);
        for (let i = 0; i < 18; i++) {
          const m = new THREE.Mesh(this.debGeo, this.dustMat);
          m.scale.setScalar(2.2);
          m.position.set(e.x + (this.rnd() - 0.5) * 5, (e.y ?? 0) + 0.3, e.z + (this.rnd() - 0.5) * 5);
          this.scene.add(m);
          this.debris.push({
            m,
            v: new THREE.Vector3(this.rnd() - 0.5, this.rnd() * 0.5 + 0.1, this.rnd() - 0.5).multiplyScalar(5),
            life: 0.5 + this.rnd() * 0.5,
          });
        }
      } else if (e.type === 'pin') {
        for (let i = 0; i < 6; i++) {
          const m = new THREE.Mesh(this.debGeo, this.dustMat);
          m.position.set(e.x, 1.2, e.z);
          this.scene.add(m);
          this.debris.push({
            m,
            v: new THREE.Vector3(this.rnd() - 0.5, this.rnd() * 0.6 + 0.1, this.rnd() - 0.5).multiplyScalar(3.4),
            life: 0.3 + this.rnd() * 0.2,
          });
        }
      } else if (e.type === 'shield_hit') {
        this.shieldFlash = 1;
        const m = new THREE.Mesh(this.ringGeo, ringMaterial(0xbafff2, 0.75));
        m.rotation.x = -Math.PI / 2;
        m.position.set(e.x, this.shield ? this.shield.group.position.y : 2.2, e.z);
        m.scale.setScalar(1.4);
        this.scene.add(m);
        this.ripples.push({ m, t: 0 });
      } // the hit was absorbed: the plates flare and a ring of sound goes out
      else if (e.type === 'headshot') {
        for (let i = 0; i < 5; i++) {
          const m = new THREE.Mesh(this.debGeo, this.sparkMat);
          m.scale.setScalar(0.45);
          m.position.set(e.x, e.y, e.z);
          this.scene.add(m);
          this.debris.push({
            m,
            v: new THREE.Vector3(this.rnd() - 0.5, this.rnd() * 0.8 + 0.3, this.rnd() - 0.5).multiplyScalar(4),
            life: 0.22 + this.rnd() * 0.2,
          });
        }
      } else if (e.type === 'grav_punt') {
        this.puntT = 0;
        this.flashT = 0.14;
        this.addShock(1.4);
        this.shakeAmp = Math.max(this.shakeT > 0 ? this.shakeAmp : 0, e.hit ? 0.28 : 0.1);
        this.shakeT = Math.max(this.shakeT || 0, 0.18);
        this.muzzleLight.color.setHex(0x9ffff0);
      } else if (e.type === 'shot_reflect') {
        for (let i = 0; i < 6; i++) {
          const m = new THREE.Mesh(this.debGeo, this.moteMat);
          m.scale.setScalar(0.6);
          m.position.set(e.x, e.y, e.z);
          this.scene.add(m);
          this.debris.push({ m, v: new THREE.Vector3(this.rnd() - 0.5, this.rnd() - 0.2, this.rnd() - 0.5).multiplyScalar(5), life: 0.25 + this.rnd() * 0.2 });
        }
      } else if (e.type === 'phys_hit' || e.type === 'shove_impact') {
        for (let i = 0; i < 6; i++) {
          const m = new THREE.Mesh(this.debGeo, e.type === 'phys_hit' ? this.woodMat : this.dustMat);
          m.scale.setScalar(0.7);
          m.position.set(e.x, e.y, e.z);
          this.scene.add(m);
          this.debris.push({
            m,
            v: new THREE.Vector3(this.rnd() - 0.5, this.rnd() * 0.7 + 0.2, this.rnd() - 0.5).multiplyScalar(4.5),
            life: 0.3 + this.rnd() * 0.25,
          });
        }
        this.shakeAmp = Math.max(this.shakeT > 0 ? this.shakeAmp : 0, 0.25);
        this.shakeT = Math.max(this.shakeT || 0, 0.18);
      } else if (e.type === 'phys_break') {
        for (let i = 0; i < 12; i++) {
          const m = new THREE.Mesh(this.debGeo, this.woodMat);
          m.scale.setScalar(1.1);
          m.position.set(e.x, e.y, e.z);
          this.scene.add(m);
          this.debris.push({
            m,
            v: new THREE.Vector3(this.rnd() - 0.5, this.rnd() * 0.9 + 0.3, this.rnd() - 0.5).multiplyScalar(6),
            life: 0.5 + this.rnd() * 0.4,
          });
        }
      } else if (e.type === 'saw_hit' || e.type === 'saw_kick') {
        const k = e.type === 'saw_kick' ? 7 : 2;
        for (let i = 0; i < k; i++) {
          const m = new THREE.Mesh(this.debGeo, this.sparkMat);
          m.scale.setScalar(0.4);
          m.position.set(e.x, e.y ?? 1.1, e.z);
          this.scene.add(m);
          this.debris.push({
            m,
            v: new THREE.Vector3(this.rnd() - 0.5, this.rnd() * 0.6 + 0.1, this.rnd() - 0.5).multiplyScalar(4.5),
            life: 0.18 + this.rnd() * 0.15,
          });
        }
        this.shakeAmp = Math.max(this.shakeT > 0 ? this.shakeAmp : 0, e.type === 'saw_kick' ? 0.4 : 0.1);
        this.shakeT = Math.max(this.shakeT || 0, 0.12);
      } else if (e.type === 'shot_marks') {
        const met = this.marks.shot(e, this.cam.position);
        if (met.length) this.decor?.shot(e, met);
      } else if (e.type === 'pane_shot' || e.type === 'pane_break') {
        this.decor?.through(e);
      } else if (e.type.startsWith('hung_') || e.type === 'drums_bounce') {
        const row = e.key?.startsWith('row:');
        (row ? this.topple : this.falls)?.event(e);
        const heavy = e.type === 'drums_bounce' || (e.type === 'hung_land' && (row || ['cargo', 'drums', 'bones'].includes(e.kind))),
          near = heavy ? Math.max(0, 1 - Math.hypot(e.x - this.cam.position.x, e.z - this.cam.position.z) / 34) : 0;
        if (near > 0) {
          // the ground feels it
          this.shakeAmp = Math.max(this.shakeT > 0 ? this.shakeAmp : 0, 0.75 * near);
          this.shakeT = Math.max(this.shakeT || 0, 0.35);
        }
      } else if (MARKET_EVENTS.has(e.type)) {
        const k = (this.market?.event(e) ?? 0) * Math.max(0, 1 - Math.hypot(e.x - this.cam.position.x, e.z - this.cam.position.z) / 40);
        if (k > 0) {
          this.shakeAmp = Math.max(this.shakeT > 0 ? this.shakeAmp : 0, 0.8 * k);
          this.shakeT = Math.max(this.shakeT || 0, 0.4);
        }
      } else if (e.type === 'motor_hit' || e.type === 'motor_blow') {
        this.motors?.event(e);
        const near = e.type === 'motor_blow' ? Math.max(0, 1 - Math.hypot(e.x - this.cam.position.x, e.z - this.cam.position.z) / 30) : 0;
        if (near > 0) {
          this.shakeAmp = Math.max(this.shakeT > 0 ? this.shakeAmp : 0, 0.8 * near);
          this.shakeT = Math.max(this.shakeT || 0, 0.45);
        }
      } else if (e.type === 'boat_sink') {
        this.impacts.burst('wood', e.x, e.y, e.z, 5);
        this.impacts.burst('water', e.x, WATER_Y, e.z, 6);
      } else if (e.type === 'prop_hurt' || e.type === 'prop_break') {
        const loose = this.smash?.handle(this.world, e),
          gone = e.type === 'prop_break',
          near = Math.max(0, 1 - Math.hypot(e.x - this.cam.position.x, e.z - this.cam.position.z) / 12);
        if (gone) this.marks.gone.add(e.i);
        if (loose) this.marks.holes.drop(loose);
        this.impacts.burst(e.kind === 'ice' ? 'glass' : 'wood', e.x, e.y, e.z, gone ? 5 : 1.5);
        if (gone) {
          this.impacts.burst('soft', e.x, e.y, e.z, 5); // the dust of years
          this.shakeAmp = Math.max(this.shakeT > 0 ? this.shakeAmp : 0, 0.35 * near);
          this.shakeT = Math.max(this.shakeT || 0, 0.22);
        }
      } else if (e.type === 'bolt') this.addBolt(e);
      else if (e.type === 'arc') this.addArc(e);
      else if (e.type === 'impact') {
        this.impacts.burst(e.surface ?? 'stone', e.x, e.y, e.z);
        if (e.surface === 'hollow') this.hollowDust(e);
      } else if (e.type === 'shake') {
        this.shakeT = 0.5;
        this.shakeAmp = e.amount ?? 1;
      } else if (e.type === 'suppress') {
        this.shakeAmp = Math.max(this.shakeT > 0 ? this.shakeAmp : 0, 0.22);
        this.shakeT = Math.max(this.shakeT || 0, 0.2);
      } // a round went by close: a little jolt
      else if (e.type === 'explode') {
        this.marks.blast(e);
        if (e.own) this.decor?.blast(this.world, e);
        this.boomT = 0;
        this.boomK = (e.r ?? 3.4) / 3.4;
        this.boomLight.position.set(e.x, e.y, e.z);
        this.boomLight.color.setHex(0xffb060);
        {
          const d = Math.hypot(e.x - this.cam.position.x, e.z - this.cam.position.z),
            amp = Math.max(0, 1 - d / (16 * this.boomK)) * 0.8 * Math.min(1.6, this.boomK);
          if (amp > 0.03) {
            this.shakeAmp = Math.max(this.shakeT > 0 ? this.shakeAmp : 0, amp);
            this.shakeT = Math.max(this.shakeT || 0, 0.4);
          }
        }
        for (let i = 0, n = Math.round(14 * this.boomK); i < n; i++) {
          const m = new THREE.Mesh(this.debGeo, this.debMat);
          m.position.set(e.x, e.y, e.z);
          this.scene.add(m);
          this.debris.push({
            m,
            v: new THREE.Vector3(this.rnd() - 0.5, this.rnd() * 0.9 + 0.3, this.rnd() - 0.5).multiplyScalar(7),
            life: 0.5 + this.rnd() * 0.4,
          });
        }
      }
    }
  }

  /** the last node is gone: the shield's plates are thrown off and fall */
  shedShield() {
    const c = this.shield.group.position,
      R = this.shield.group.scale.x;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2,
        m = new THREE.Mesh(this.debGeo, this.moteMat);
      m.scale.setScalar(2.2);
      m.position.set(c.x + Math.cos(a) * R, c.y + (this.rnd() - 0.5) * 1.4, c.z + Math.sin(a) * R);
      this.scene.add(m);
      this.debris.push({ m, v: new THREE.Vector3(Math.cos(a) * 3, 1.5 + this.rnd() * 2, Math.sin(a) * 3), life: 0.9 + this.rnd() * 0.5 });
    }
  }

  /** the punt's shock: a teal ring a little ahead of the eye that opens out and fades (view only) */
  addShock(r0) {
    const m = this.shockFree.pop() ?? new THREE.Mesh(this.shockGeo, this.shockMat.clone()),
      yaw = this.cam.rotation.y,
      pitch = this.cam.rotation.x,
      f = [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
    m.position.set(this.cam.position.x + f[0] * 1.6, this.cam.position.y + f[1] * 1.6 - 0.1, this.cam.position.z + f[2] * 1.6);
    m.rotation.set(pitch, yaw, 0);
    m.scale.setScalar(r0 * 0.3);
    m.material.opacity = 0.8;
    this.scene.add(m);
    // (FREEZE F12, Gemini 5: a finished shockwave goes back to the pool with its material; a punt used to clone and dispose a material each time)
    this.shocks.push({ m, t: 0 });
  }

  /**
   * the harpoon's line: a streak from the muzzle (low and to the right, as the gun is held) to where the bolt stopped, and, when it stopped in
   * something solid, the bolt left standing there
   */
  addBolt(e) {
    const yaw = this.cam.rotation.y,
      r = [Math.cos(yaw), 0, -Math.sin(yaw)],
      f = [-Math.sin(yaw), 0, -Math.cos(yaw)];
    const ax = e.x0 + f[0] * 1.0 + r[0] * 0.2,
      ay = e.y0 - 0.17,
      az = e.z0 + f[2] * 1.0 + r[2] * 0.2,
      dx = e.x1 - ax,
      dy = e.y1 - ay,
      dz = e.z1 - az,
      len = Math.hypot(dx, dy, dz);
    if (len < 0.5) return;
    const m = new THREE.Mesh(this.beamGeo, this.streakMat);
    m.position.set((ax + e.x1) / 2, (ay + e.y1) / 2, (az + e.z1) / 2);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / len, dy / len, dz / len));
    m.scale.set(0.035, len, 0.035);
    this.scene.add(m);
    this.bolts.push({ m, life: 0.22, max: 0.22, streak: true });
    if (e.stuck) {
      const s = new THREE.Mesh(this.stuckGeo, this.stuckMat),
        n = [dx / len, dy / len, dz / len];
      s.position.set(e.x1 - n[0] * 0.3, e.y1 - n[1] * 0.3, e.z1 - n[2] * 0.3);
      s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(n[0], n[1], n[2]));
      this.scene.add(s);
      this.bolts.push({ m: s, life: 12, max: 12, streak: false });
      const stuck = this.bolts.filter((b) => !b.streak);
      if (stuck.length > 24) {
        const old = stuck[0];
        this.scene.remove(old.m);
        this.bolts.splice(this.bolts.indexOf(old), 1);
      }
    }
  }

  /**
   * the lamp's lightning: from the muzzle through every body the arc struck (or out to where it died against a wall), each hop broken into jagged
   * teal segments that live for under a tenth of a second
   */
  addArc(e) {
    const yaw = this.cam.rotation.y,
      r = [Math.cos(yaw), 0, -Math.sin(yaw)],
      f = [-Math.sin(yaw), 0, -Math.cos(yaw)];
    const path = [[e.x0 + f[0] * 0.8 + r[0] * 0.14, e.y0 - 0.16, e.z0 + f[2] * 0.8 + r[2] * 0.14], ...(e.pts.length ? e.pts : [e.end])];
    const up = new THREE.Vector3(0, 1, 0);
    for (let s = 0; s + 1 < path.length; s++) {
      const a = path[s],
        b = path[s + 1],
        len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
        n = Math.max(3, Math.min(10, Math.round(len / 0.5))),
        jit = Math.min(0.45, 0.08 * len);
      let prev = a;
      for (let k = 1; k <= n; k++) {
        const t = k / n,
          last = k === n,
          q = last
            ? b
            : [
                a[0] + (b[0] - a[0]) * t + (this.rnd() - 0.5) * jit,
                a[1] + (b[1] - a[1]) * t + (this.rnd() - 0.5) * jit,
                a[2] + (b[2] - a[2]) * t + (this.rnd() - 0.5) * jit,
              ];
        const dx = q[0] - prev[0],
          dy = q[1] - prev[1],
          dz = q[2] - prev[2],
          l = Math.hypot(dx, dy, dz) || 1,
          m = new THREE.Mesh(this.beamGeo, this.arcMat);
        m.position.set((prev[0] + q[0]) / 2, (prev[1] + q[1]) / 2, (prev[2] + q[2]) / 2);
        m.quaternion.setFromUnitVectors(up, new THREE.Vector3(dx / l, dy / l, dz / l));
        m.scale.set(0.009, l, 0.009);
        this.scene.add(m);
        this.arcs.push({ m, life: this.arcLife });
        prev = q;
      }
    }
    while (this.arcs.length > 90) this.scene.remove(this.arcs.shift().m);
  }

  /*
   * while the mortar is in hand a ring on the ground says where the shell will land (the sim's own `designate`, so it cannot disagree): a broad ring
   * the size of the blast and a small mark in the middle; amber, dimmer when the minimum range pushed it out
   */
  /**
   * a variant of a creature (the Drowned, VARIANTS in defs.js) wears its kind's rig with every material multiplied by the variant's tint; the tinted
   * copies are cached per material and variant (a crowd of fifty shares them) and disposed with the view
   */
  tintRig(root, variant) {
    const tint = new THREE.Color(VARIANTS[variant].tint),
      cache = (this.tintCache ??= new Map());
    const tinted = (m) => {
      if (!m?.color) return m;
      const k = variant + ':' + m.uuid;
      let n = cache.get(k);
      if (!n) {
        n = keep(m.clone());
        n.color.multiply(tint);
        cache.set(k, n);
      }
      return n;
    };
    root.traverse((o) => {
      if (o.material) o.material = Array.isArray(o.material) ? o.material.map(tinted) : tinted(o.material);
    });
  }
  updateMortarRing(w) {
    const p = w.player,
      on = p.weapon === 'mortar' && p.hp > 0 && w.status === 'playing';
    if (!on) {
      if (this.aimRing) this.aimRing.visible = false;
      return;
    }
    if (!this.aimRing) {
      const g = new THREE.Group(),
        mat = new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.6, depthWrite: false, depthTest: false, side: THREE.DoubleSide });
      const R = WEAPONS.mortar.splash,
        ring = new THREE.Mesh(new THREE.RingGeometry(R - 0.12, R, 40), mat),
        mark = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.4, 20), mat),
        cross = new THREE.Mesh(new THREE.RingGeometry(0.0, 0.07, 8), mat);
      for (const m of [ring, mark, cross]) {
        m.rotation.x = -Math.PI / 2;
        m.renderOrder = 6;
        g.add(m);
      }
      g.userData.mat = mat;
      this.aimRing = g;
      this.scene.add(g);
    }
    const s = designate(w, p, WEAPONS.mortar);
    this.aimRing.visible = true;
    this.aimRing.position.set(s.x, s.y + 0.06, s.z);
    this.aimRing.userData.mat.opacity = (s.clamped ? 0.3 : 0.55) + 0.12 * Math.sin(this.time * 6);
    this.aimRing.userData.mat.color.setHex(s.clamped ? 0xc86a3a : 0xffa040);
  }

  /*
   * a story scene's camera pose { x, y, z, yaw, pitch, fov? } (cinematics.js `cameraAt`), or null to give the eye back to the player. The held weapon
   * is not drawn while it is set. Render only.
   */
  setCinematic(pose) {
    this.cine = pose ?? null;
  }

  /**
   * `look`: the look the player has made since the last tick (InputState.pendingLook), when one is being played: the camera turns with the hand in
   * this frame instead of blending between the last two ticks
   */
  render(w, alpha, dt, look = null) {
    this.time += dt;
    const p = w.player,
      pp = this.prev.player,
      C = this.comfort;
    // the swing's own clock: render time since the swing began, minus the time the view model was held at the contact (a view-only hit-stop; the
    // simulation never sees it, and a pause or the wheel's slowed time hold it too)
    let ph = this.vm.sample(w.time + alpha * TICK),
      sk = this.vm.kind ?? p.swingKind;
    // (a swing the view never saw begin, a loaded save: follow the simulation)
    if (!ph) ph = (p.swingT ?? -1) >= 0 && p.swingKind ? swingPhase(p.swingKind, p.swingT + alpha * TICK) : { a: 0, b: 0, c: 0, h: 0, on: false };
    const ck = swingCamera(sk, ph),
      lookYaw = look ? p.yaw + look.yaw : lerp(pp.yaw, p.yaw, alpha),
      lookPitch = look ? Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, p.pitch + look.pitch)) : lerp(pp.pitch, p.pitch, alpha);
    if (this.lastLook && dt > 0) {
      // the view model trails a turning view
      let dy = lookYaw - this.lastLook[0];
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      const vy = Math.max(-5, Math.min(5, dy / dt)),
        vp = Math.max(-5, Math.min(5, (lookPitch - this.lastLook[1]) / dt)),
        k = Math.min(1, dt * 11);
      this.lag.x += (Math.max(-0.07, Math.min(0.07, vy * 0.016)) - this.lag.x) * k;
      this.lag.y += (Math.max(-0.05, Math.min(0.05, -vp * 0.012)) - this.lag.y) * k;
    }
    this.lastLook = [lookYaw, lookPitch];
    // camera (interpolated)
    const speed = Math.hypot(p.vx, p.vz),
      bob = Math.sin(p.bob * 2) * 0.035 * Math.min(1, speed / PLAYER.speed) * C.bob;
    let eye = PLAYER.eye - (p.duck || 0) + bob,
      roll = 0;
    if (w.status === 'dead') {
      this.deadT = Math.min(1, this.deadT + dt / 0.8);
      eye = lerp(PLAYER.eye, 0.35, this.deadT);
      roll = this.deadT * 0.5;
    } else this.deadT = 0;
    this.eyeBase += ((p.y ?? 0) - this.eyeBase) * Math.min(1, dt * 14); // stairs and lifts glide the camera instead of popping it
    let sx = 0,
      sy = 0;
    if (this.shakeT > 0) {
      this.shakeT = Math.max(0, this.shakeT - dt);
      const k = this.shakeAmp * (this.shakeT / 0.5) * this.comfort.shake;
      sx = (this.rnd() - 0.5) * 0.12 * k;
      sy = (this.rnd() - 0.5) * 0.09 * k;
    }
    this.cam.position.set(lerp(pp.x, p.x, alpha) + sx, this.eyeBase + eye + sy, lerp(pp.z, p.z, alpha));
    // a story scene owns the eye (the hand lantern's light below follows it)
    if (this.cine) this.cam.position.set(this.cine.x + sx, this.cine.y + sy, this.cine.z);
    if (this.handLamp) {
      // the lantern's light follows the eye, fades in and out in a fifth of a second, flickers, and sinks as the oil runs low
      const L = p.lamp,
        on = L?.on ? 1 : 0,
        low = L && !L.eternal && L.oil < 10 ? 0.45 + 0.055 * L.oil : 1;
      this.lampK += (on - this.lampK) * Math.min(1, dt * 9);
      const fl = 1 + 0.07 * Math.sin(this.time * 13.1) + 0.05 * Math.sin(this.time * 7.7 + 1) + 0.03 * Math.sin(this.time * 31);
      this.handLamp.intensity = 17 * this.lampK * fl * low;
      this.handLamp.position.set(this.cam.position.x, this.cam.position.y - 0.15, this.cam.position.z);
      const m = this.lampModel;
      m.userData.core.color.setScalar(0.35 + 0.65 * this.lampK * low);
      m.userData.flame.scale.setScalar(0.5 + 0.55 * this.lampK * fl);
      m.position.y = this.lampCrook.position.y = LAMP_Y + 0.012 * Math.sin(this.time * 1.9) - 0.05 * (1 - this.lampK);
      const sw = 0.05 * Math.sin(this.time * 1.3); // it swings from its bail, not about its middle
      m.rotation.z = sw;
      m.position.x = LAMP_X + 0.139 * Math.sin(sw);
    }
    this.cam.rotation.set(lookPitch + (p.kick + ck.pitch) * C.kick, lookYaw, (roll + ck.roll + (this.away?.sway(this.time) ?? 0)) * C.kick);
    if (this.cine) this.cam.rotation.set(this.cine.pitch, this.cine.yaw, this.cine.roll ?? 0); // (ck: the camera's own kick in a swing, see FEEL in weapon-pose.js)
    this.airK += ((w.player.air ? 1 : 0) - this.airK) * Math.min(1, dt * 6); // the view opens a little in the air
    const adsFov = (this.baseFov ?? VIEW.fov) * ((WEAPONS[p.weapon].adsFov ?? VIEW.adsFov) / VIEW.fov),
      fov =
        lerp(this.baseFov ?? VIEW.fov, adsFov, p.ads) +
        // zoom for the sights (the harpoon rifle zooms in much further), a little stretch for sprint
        (VIEW.sprintFovKick * p.sprint + 5 * this.airK - 4 * Math.max(0, 1 - this.parryT / 0.2) - 1.6 * this.hitKick - 2.2 * this.killKick) * C.fov;
    const fovNow = this.cine ? (this.cine.fov ?? this.baseFov ?? VIEW.fov) : fov;
    if (Math.abs(this.cam.fov - fovNow) > 0.01) {
      this.cam.fov = fovNow;
      this.cam.updateProjectionMatrix();
    }
    this.ghost?.update(w.time + (alpha - 1) * TICK, this.cam.position, dt, !!this.cine);
    this.sky.position.copy(this.cam.position);
    this.skyBelow?.position.copy(this.cam.position);
    if (this.map.lookZones) this.applyZone(this.map.lookZones, w.player); // a dev map's rooms are lit by their own look
    this.decals.update(dt);
    {
      const want = w.ambient ?? this.map.atmosphere.ambient ?? 1;
      this.flash = flashAt(w.bell?.flash, w.time + alpha * TICK, this.calm);
      this.ambient += (want - this.ambient) * Math.min(1, dt * (this.flash.burst > 0.3 ? 9 : 1.6));
      this.hemi.intensity = this.look.hemi[2] * this.ambient * POLISH_LIGHT.hemi * (1 + 1.6 * this.flash.burst);
      this.sun.intensity = this.look.sun[1] * this.ambient * POLISH_LIGHT.sun;
    }
    this.tex.water_dusk.offset.x += dt * 0.0035;
    this.tex.water_dusk.offset.y += dt * 0.0022; // slow drift of the painted water
    if (this.lvl.podViews.size || w.kept) updatePods(this, w, w.time + alpha * TICK);
    if (this.lvl.quayBell && w.targets?.bell)
      updateQuayBell(this.lvl.quayBell, w.targets.bell, w.time + alpha * TICK, w.bell?.lean, WATCH.blind.includes(w.map.id) ? null : w.player); // it swings, and looks
    this.xray = runXray(this.xray, dt); // (X: the picture peeled apart, xray.js)
    this.post.uniforms.uXray.value.set(this.xray?.mode ?? 0, this.xray?.at ?? 0);
    if (this.xray) this.post.uniforms.uXraySun.value.set(...sunTint(this.sun.color.r, this.sun.color.g, this.sun.color.b));
    // the bell's ring of light, and the lamps it sets swinging (bellring.js, lightfield.js, quayworks.js)
    const bell = w.targets?.bell,
      hung = this.map.targets.find((t) => t.id === 'bell'), // (the world keeps when it rang; the map keeps where it hangs)
      lit = this.lvl.works && bell && hung ? w.time + alpha * TICK - bell.toll : 99; // since the last light, a toll's or a ring's
    if (bell && !bell.soft) this.rangAt = bell.toll; // (only a RING shakes the level; a toll is a sign and no more)
    const since = lit < 99 ? w.time + alpha * TICK - (this.rangAt ?? -99) : 99;
    {
      const F = this.flash,
        R = ringAt(lit, this.calm, bell?.soft, hung ? (this.ringLife ??= ringLife(hung, this.map)) : undefined),
        faint = bell?.dull ? RING.dull : 1, // (a toll that opened nothing)
        breath = this.calm?.reducedMotion ? 1 : 1 + SECRET_TELL.breath[0] * Math.sin(this.time * SECRET_TELL.breath[1]),
        u = this.post.uniforms;
      if (F.k > 0) u.uRing.value.set(w.bell.flash.x, w.bell.flash.y, w.bell.flash.z, F.r);
      else if (R.k > 0) u.uRing.value.set(hung.x, hung.y, hung.z, R.r);
      if (F.k > 0) u.uRingK.value.set(F.k, F.shake);
      else u.uRingK.value.set(R.k * faint, R.shake);
      this.lvl.swing?.update(this.time, since < 60 ? since : 99, this.calm?.reducedMotion, 1, this.cam.position);
      this.lvl.works?.update(this.time, this.calm?.reducedMotion);
      if (this.lvl.works && hung) this.lvl.works.bell(hung, RING.start + RING.speed * since, since, this.calm);
      if (!bell?.soft) this.shake(hung, R, since);
      this.falls?.update(w, this.time, dt, alpha, since, this.calm?.reducedMotion);
      this.falls?.haul(w, this.enemyViews);
      this.topple?.update(w, dt, alpha, this.calm?.reducedMotion ? 0.35 : 1);
      this.market?.update(w, dt, alpha, this.calm?.reducedMotion);
      this.plug?.update(w, dt, this.time, hung ? { x: hung.x, z: hung.z, since: Math.min(lit, since) } : null, this.calm);
      if (this.lvl.counter?.by) {
        const c = w.triggerState?.[this.lvl.counter.by];
        this.lvl.counter.update(c?.fired ? (c.at == null ? 99 : w.time + alpha * TICK - c.at) : null);
      }
      this.lvl.tally?.update(w, dt, alpha);
      this.lvl.papers?.update(w.messagesSeen, (q) => q.id != null && !!this.marks.gone?.has(q.id));
      this.hill?.update(w, alpha);
      this.great?.update(w, w.time + alpha * TICK);
      for (const g of this.lvl.glows)
        g.m.color.setScalar(breath + (bell?.soft ? 1.2 : 2.5) * (R.k > 0 ? answer(lit, Math.hypot(g.x - hung.x, g.z - hung.z, hung.y)) : 0));
      if (this.lvl.field) this.lvl.field.uniforms.uLfK.value = (this.ambient / (this.map.atmosphere.ambient ?? 1)) * (1 + 1.4 * F.burst);
    }
    // the Bell breathes
    if (this.lvl.beacon) this.lvl.beacon.rotation.y = this.time * 0.35; // the lighthouse turns, one shaft past you every nine seconds
    if (this.lvl.towerGlow) this.lvl.towerGlow.scale.setScalar(1 + 0.18 * Math.sin(this.time * 1.7) + 0.08 * Math.sin(this.time * 4.1));
    // enemies
    this.tells.begin();
    const seen = new Set(),
      // the Hive's light curve (hive.js): the creatures' rigs and the static lights swell on the beat (render only)
      gaze = w.targets?.bell ? lookUp(w.targets.bell, w.time + alpha * TICK) : 0, // the bell tolls: every head goes up to it
      beatK = zoneBeat(this.map, w.player.x, w.player.z, w) ? beatGlow(w.time + alpha * TICK) : 0;
    for (const e of w.enemies) {
      seen.add(e.id);
      let v = this.enemyViews.get(e.id);
      if (!v) {
        // (one that was already to be seen in its pod is that one; your own body is nobody else's rig: keptview.js)
        v = e.kept ? this.takeKept(e.kept.gun) : (outOfPod(this, e) ?? ENEMY_MODELS[e.kind](this.tex, this.map));
        if (!e.kept && e.variant && VARIANTS[e.variant]) this.tintRig(v.root, e.variant);
        markEntity(v.root, { hostile: !ENEMIES[e.kind].peaceful });
        this.scene.add(v.root);
        this.enemyViews.set(e.id, v);
        v.first = sleeperOf(e);
      } // markEntity: enemies keep the classic ink (entityflag.js,)
      if (!v.calm !== (e.state !== 'dead')) {
        v.calm = e.state === 'dead';
        setHostile(v.root, !v.calm); // who is still alive reads at a glance
      }
      // a sleeper that is already frozen into its merged mesh needs nothing: no pose, no grounding (which walks every vertex of the rig), and its
      // invisible rig is out of the scene graph (three.js recomputed the matrices of all fifty nodes of every sleeper on every frame)
      if (v.frozen && ((e.state === 'idle' && !gaze) || fallen(e)) && !carried(v, e)) continue;
      const s = this.prev.enemies.get(e.id) || e;
      // WORLD placement: the view owns v.root (x, z, yaw, and y = the sim's ground for this actor). v.pose() animates inside v.rig and must never
      // write the root (ground-contract.js)
      // the SHORT way round (the sim keeps some creatures' facing in -pi..pi: a plain lerp across the seam spun them a full turn in one frame)
      const yawNow = s.yaw + wrapA(e.yaw - s.yaw) * alpha;
      v.root.position.set(lerp(s.x, e.x, alpha), lerp(s.y ?? e.y ?? 0, e.y ?? 0, alpha), lerp(s.z, e.z, alpha));
      v.root.rotation.y = yawNow;
      const def = ENEMIES[e.kind],
        t = w.time + alpha * TICK + e.id * 1.7;
      // how the body moves on the screen this frame (render only): turning on the spot steps the feet instead of sliding them round, a dash faster
      // than its walk leans into it, a side-step tilts across it
      const mv = (v.mv ??= { x: v.root.position.x, z: v.root.position.z, yaw: yawNow, turn: 0, ph: 0, lf: 0, ls: 0 }),
        fdt = Math.max(1e-3, dt || TICK),
        live = e.state !== 'dead';
      {
        const vx = (v.root.position.x - mv.x) / fdt,
          vz = (v.root.position.z - mv.z) / fdt,
          dyaw = wrapA(yawNow - mv.yaw),
          fx = Math.sin(yawNow),
          fz = Math.cos(yawNow),
          ref = def.speed || 2,
          k = Math.min(1, fdt * 8),
          still = e.walk < 0.5;
        mv.x = v.root.position.x;
        mv.z = v.root.position.z;
        mv.yaw = yawNow;
        const fast = Math.hypot(vx, vz) > ref * 6; // (a jump of the root, a spawn or a carried body, is not a run)
        mv.turn += ((live && still ? Math.min(1, Math.abs(dyaw) / fdt / Math.max(0.5, def.turnRate ?? 3)) : 0) - mv.turn) * k;
        if (live && still) mv.ph += Math.abs(dyaw) * 2.2;
        mv.lf += ((live && !fast ? Math.min(1.5, Math.max(0, (vx * fx + vz * fz) / ref - 1.15)) * 0.12 : 0) - mv.lf) * k;
        mv.ls += ((live && !fast ? Math.max(-1.5, Math.min(1.5, (vx * fz - vz * fx) / ref)) * -0.07 : 0) - mv.ls) * k;
      }
      const L = def.lunge,
        lunge = L && (e.lungeT ?? -1) >= 0 ? (e.lungeT < L.windup ? -(e.lungeT / L.windup) : 1) : leapAt(e, def).lunge; // -1..0 crouch, 1 dash
      // the attack pose comes from whichever windup is running: a swing, a Warden's shoulder-down charge, a Sexton's raised staff, the Cantor's arms
      // up before a pulse
      // (a Bellhand calling for help lifts its bell as for a shot, brain.js)
      let attack = e.attackT >= 0 ? e.attackT / def.attack.duration : e.actK === 'call' ? 0.4 * Math.min(1, 1 - e.actT / BRAIN.call.windup) : 0;
      if (def.charge && !e.heavy && (e.chargeT ?? -1) >= 0) attack = 0.55 * Math.min(1, e.chargeT / def.charge.windup);
      else if (def.support && (e.channelT ?? -1) >= 0) attack = 0.5;
      else if ((def.boss || def.ward) && (e.pulseT ?? -1) >= 0) attack = 0.55 * Math.min(1, e.pulseT / (def.pulse?.windup ?? def.hive?.windup ?? HIVE.beat));
      const swell =
          def.brood && (e.broodT ?? -1) >= 0
            ? Math.min(1, e.broodT / def.brood.swell)
            : (def.spawner ?? def.feeds) && (e.vatT ?? -1) >= 0
              ? Math.min(1, e.vatT / (def.spawner ?? def.feeds).swell)
              : 0,
        // the Weeping Mother's swelling sacs and the tear she draws up
        weep = def.brood && (e.pulseT ?? -1) >= 0 ? Math.min(1, e.pulseT / def.tears.windup) : 0;
      const sweep =
          def.sweep && (e.sweepT ?? -1) >= 0
            ? e.sweepT < def.sweep.tell
              ? e.sweepT / def.sweep.tell
              : 1 + Math.min(1, (e.sweepT - def.sweep.tell) / def.sweep.duration)
            : 0,
        // the Gate Warden's eye follows its beam
        aim = sweep > 0 && e.sweepLine ? Math.atan2(Math.sin(e.sweepLine.ang - v.root.rotation.y), Math.cos(e.sweepLine.ang - v.root.rotation.y)) : 0;
      if (e.heavy && live) heavyTrail(this, e, v.root.position.y, t);
      if (v.glow) v.glow.color.setHex(eyeColor(e, attack, lunge));
      this.tells.add(
        v.root.position.x,
        v.root.position.y,
        v.root.position.z,
        v.root.rotation.y,
        def.height ?? 1.8,
        tellOf(
          e,
          Math.hypot(w.player.x - e.x, w.player.z - e.z),
          this.blockHelp !== false && !!WEAPONS[w.player.weapon] && WEAPONS[w.player.weapon].kind === 'melee' && !WEAPONS[w.player.weapon].noGuard,
        ),
        this.cam,
      ); // ENEMY ACTIONS: the windup's glint (tells.js) // asleep dim, awake teal, hunting amber-white, striking white
      const look = live && e.state !== 'idle' ? wrapA(Math.atan2(w.player.x - v.root.position.x, w.player.z - v.root.position.z) - yawNow) : 0,
        swingOn = e.attackT >= 0;
      // the flick of a hit, and the sway of a body the blow has stunned
      let hitF = 0,
        hitS = 0;
      if (live && v.hitT != null) {
        v.hitT += dt;
        const h = flinchAt(v.hitT, v.hitK);
        if (v.hitT > FLINCH.fall) v.hitT = null;
        hitF = h * (Math.sin(yawNow) * v.hitDx + Math.cos(yawNow) * v.hitDz);
        hitS = -h * (Math.cos(yawNow) * v.hitDx - Math.sin(yawNow) * v.hitDz);
      }
      let reel = 0;
      if (v.reelT != null) {
        v.reelT += dt;
        // never over a blow it has begun: what is coming at you stays readable
        if (live && !swingOn && (e.lungeT ?? -1) < 0 && (e.chargeT ?? -1) < 0) reel = reelAt(v.reelT);
        if (v.reelT > REEL.fall) v.reelT = null;
      }
      const stag = live && !def.node && (e.stunT ?? 0) > 0 ? (e.reelT != null ? 0.34 : 0.14) * Math.min(1, e.stunT * 4) * (1 + 0.3 * Math.sin(t * 9)) : 0;
      const over = (e.washed && live) || e.tum; // (one the sea has taken goes over and over, sluice.js; so does one who falls off a hill, tumble.js)
      v.pose({
        t,
        ...(e.job && e.state === 'idle' && !gaze ? { job: e.job } : {}),
        walk: Math.max(e.walk, 0.6 * mv.turn),
        phase: e.phase + mv.ph,
        look,
        leanF: mv.lf + hitF - stag + leapAt(e, def).lean + (over ? 1.25 * Math.sin(t * 6.1 + e.id) : 0),
        leanS: mv.ls + hitS + (over ? 1.1 * Math.cos(t * 4.7 + e.id) : 0),
        ...(v.fall ? { fall: v.fall } : {}),
        ...(e.dead > 0 && v.die ? { die: v.die } : {}),
        ...(reel > 0 ? { reel } : {}),
        ...(swingOn ? { strike: def.attack.windup, dur: def.attack.duration } : {}),
        attack,
        lunge,
        dead: e.dead,
        flash: e.flash,
        awake: e.state !== 'idle' || e.job === 'sport', // (he has noticed nobody, and he is not asleep: he looks along the rail for the next fish)
        swell,
        weep,
        sweep,
        aim,
        afraid: e.state === 'flee',
        beat: beatK,
        ...(gaze && !e.dead && attack === 0 ? { gaze } : {}),
        ...((e.snipeT ?? -1) >= 0 ? { snipe: Math.min(1, e.snipeT / (ENEMIES[e.kind].snipe.track + ENEMIES[e.kind].snipe.lock)) } : {}),
        ...(e.healTarget != null ? { heal: 1 } : {}),
        ...(e.heavy ? heavyPose(e) : {}),
        ...(e.lift != null ? { lift: e.lift } : {}),
        ...(e.rb ? bellPose(e, v.root.rotation.y) : {}),
      }); // awake: 'idle' is asleep (a sleeper is frozen into one mesh below); the Bellhand's hand-bell rings only while awake
      // performance: an enemy that is still asleep stands perfectly still, so draw it as ONE merged mesh (~35 draw calls -> 1); swap the rig back in
      // the moment it wakes or dies
      // A sleeper on a MOVING floor is not frozen: the merge bakes the world height, so a floor that keeps moving would leave it buried or hovering.
      // It freezes once its ground is steady.
      // a body that has finished falling is as still as a sleeper, so it is frozen the same way (it stays; a Sexton that raises it thaws it)
      const steady = Math.abs((e.y ?? 0) - (s.y ?? e.y ?? 0)) + Math.abs(e.x - s.x) + Math.abs(e.z - s.z) < 1e-4,
        still = (e.state === 'idle' && !gaze && !e.job) || fallen(e);
      if (v.gibbed) {
        v.root.visible = false;
        if (v.frozen) {
          this.scene.remove(v.frozen);
          v.frozen.traverse((o) => o.isMesh && o.geometry.dispose());
          v.frozen = null;
          this.scene.add(v.root);
        }
      } else if (still && !v.frozen && steady) {
        v.root.updateMatrixWorld(true);
        const f = v.root.clone(true),
          spare = []; // (what is hidden stays out of it: the hands she has for other weapons hung in the air over her body)
        for (const c of f.children) c.traverse((o) => o.visible || spare.push(o));
        for (const o of spare) o.removeFromParent();
        this.scene.add(f);
        f.updateMatrixWorld(true);
        mergeStatic(f, { disposeSources: false, cull: true });
        f.position.set(0, 0, 0);
        f.rotation.set(0, 0, 0);
        f.updateMatrixWorld(true);
        f.traverse((o) => {
          o.matrixAutoUpdate = false;
        });
        v.frozen = f;
        v.frozenAt = [e.x, e.y ?? 0, e.z];
        v.root.visible = false;
        this.scene.remove(v.root);
      } else if (v.frozen && (!still || carried(v, e))) {
        this.scene.remove(v.frozen);
        v.frozen.traverse((o) => o.isMesh && o.geometry.dispose());
        v.frozen = null;
        v.root.visible = true;
        this.scene.add(v.root);
      }
    }
    this.tells.end();
    for (const [id, v] of this.enemyViews) if (!seen.has(id)) this.dropEnemy(id, v); // (born corpses beyond the cap)
    {
      const discs = [],
        eye = this.cam.position,
        close = (x, z) => Math.hypot(x - eye.x, z - eye.z) < 40;
      for (const e of w.enemies) {
        if (e.state === 'dead') continue;
        const v = this.enemyViews.get(e.id),
          def = ENEMIES[e.kind];
        if (v) discs.push({ x: v.root.position.x, y: v.root.position.y, z: v.root.position.z, r: def.radius, fade: def.flying ? 0.55 : 1 });
      }
      // the fallen: an oval as long and as wide as the body lies, measured once when it has come to rest
      for (const e of w.enemies) {
        const v = e.state === 'dead' && this.enemyViews.get(e.id);
        if (!v) continue;
        if (!v.frozen || v.gibbed) v.lay = null;
        else {
          v.lay ??= lyingOval(v.frozen, e.y ?? 0);
          if (close(e.x, e.z)) discs.push({ ...v.lay, y: v.root.position.y });
        }
      }
      // what lies about to be picked up: small, and smaller as it bobs up
      for (const it of w.pickups)
        if (close(it.x, it.z)) discs.push({ x: it.x, y: it.y ?? 0, z: it.z, r: 0.27, fade: 1 - Math.sin(this.time * 2.2 + it.id) * 0.12 });
      this.shadows.update(discs);
    } // the floor under each creature, its collision radius; a flyer's disc is smaller (it is higher)
    // channel beams (Sexton -> corpse), node links (ring -> Cantor), the shield, tone pulses
    {
      const live = new Set();
      let boss = null;
      const nodes = [];
      for (const e of w.enemies) {
        const def = ENEMIES[e.kind];
        if (def.support && (e.channelT ?? -1) >= 0) {
          const c = w.enemies.find((o) => o.id === e.channelTarget);
          if (c) {
            this.beam('ch' + e.id, e.x, (e.y ?? 0) + 1.7, e.z, c.x, (c.y ?? 0) + 0.3, c.z, 0.05 + 0.03 * Math.sin(this.time * 22));
            live.add('ch' + e.id);
          }
        }
        if (def.node && e.state !== 'dead') nodes.push(e);
        if (def.boss && def.shield && e.state !== 'dead') boss = e;
      }
      if (boss && nodes.length)
        for (const n of nodes) {
          this.beam(
            'nk' + n.id,
            n.x,
            (n.y ?? 0) + Math.min(3.2, (ENEMIES[n.kind]?.height ?? 3.5) * 0.9),
            n.z,
            boss.x,
            (boss.y ?? 0) + (boss.lift ?? 0) + 2.6,
            boss.z,
            0.03 + 0.012 * Math.sin(this.time * 6 + n.id),
          );
          live.add('nk' + n.id);
        }
      for (const [k, m] of this.beams)
        if (!live.has(k)) {
          this.scene.remove(m);
          this.beams.delete(k);
        }
      this.shieldFlash = Math.max(0, this.shieldFlash - dt * 4);
      if (boss && nodes.length) {
        if (!this.shield) {
          this.shield = makeShield();
          this.scene.add(this.shield.group);
        }
        const SH = ENEMIES[boss.kind].shield ?? {};
        this.shield.group.visible = true;
        this.shield.group.position.set(boss.x, (boss.y ?? 0) + (boss.lift ?? 0) + (SH.y ?? 2.4), boss.z);
        this.shield.group.scale.setScalar((SH.r ?? 2.9) + 0.08 * Math.sin(this.time * 5));
        this.shield.update(this.time, this.shieldFlash);
      } else if (this.shield?.group.visible) {
        this.shield.group.visible = false;
        this.shedShield();
      }
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const r = this.ripples[i];
        r.t += dt;
        if (r.t > 0.75) {
          this.scene.remove(r.m);
          r.m.material.dispose();
          this.ripples.splice(i, 1);
        } else {
          r.m.scale.setScalar(1.4 + r.t * 8);
          r.m.material.opacity = 0.75 * (1 - r.t / 0.75);
        }
      }
      const pseen = new Set();
      for (const q of w.pulses || []) {
        pseen.add(q.id);
        let m = this.pulseViews.get(q.id);
        if (!m) {
          m = new THREE.Mesh(this.ringGeo, ringMaterial(0xbafff2, 0.8));
          m.rotation.x = -Math.PI / 2;
          this.scene.add(m);
          this.pulseViews.set(q.id, m);
        }
        m.position.set(q.x, (q.y ?? 0) + 0.16, q.z);
        m.scale.setScalar(Math.max(0.01, q.r + q.speed * alpha * TICK));
        m.material.opacity = 0.9 * Math.max(0, 1 - q.r / q.maxR);
      }
      for (const [id, m] of this.pulseViews)
        if (!pseen.has(id)) {
          this.scene.remove(m);
          m.material.dispose();
          this.pulseViews.delete(id);
        }
    }
    // the Hive Cantor's threads, the clapper's chain and shadow, the spikes
    if (!this.hiveView && w.enemies.some((q) => ENEMIES[q.kind].unison || q.kind === 'rootbell')) this.hiveView = makeHiveView(this.scene);
    this.hiveView?.update(w, this.enemyViews, this.time);
    if (!this.creatureFx && w.enemies.some((q) => ENEMIES[q.kind].snipe || ENEMIES[q.kind].heal || ENEMIES[q.kind].node || ENEMIES[q.kind].boss))
      this.creatureFx = makeCreatureFx(this.scene); // (a creature spawned by a trigger)
    this.creatureFx?.update(w, this.enemyViews, this.time, dt);
    // pickups
    seen.clear();
    for (const it of w.pickups) {
      seen.add(it.id);
      let v = this.pickupViews.get(it.id);
      if (!v) {
        v = pickupMaker(it.kind)(it.kind, this.tex.props_atlas, this.tex.flarecannon_atlas, this.tex.guns_atlas);
        this.scene.add(v);
        this.pickupViews.set(it.id, v);
      }
      v.position.set(it.x, (it.y ?? 0) + 0.18 + Math.sin(this.time * 2.2 + it.id) * 0.05 + (it.kind.startsWith('key') ? 0.25 : 0), it.z);
      v.rotation.y = this.time * 0.9 + it.id;
      if (it.hung) {
        // (on its nail: it stirs in the wind and no more)
        v.position.y = it.y;
        v.rotation.y = Math.PI / 2 + 0.12 * Math.sin(this.time * 1.3);
      }
    }
    for (const [id, v] of this.pickupViews)
      if (!seen.has(id)) {
        this.scene.remove(v);
        freeTree(v);
        this.pickupViews.delete(id);
      }
    // projectiles
    seen.clear();
    let lead = null,
      rocketLead = null;
    for (const q of w.projectiles) {
      seen.add(q.id);
      let m = this.projViews.get(q.id),
        rocket = q.weapon === 'linethrower',
        bomb = q.weapon === 'mortar';
      if (!m) {
        if (bomb) {
          const b = makeBombMesh();
          m = b.group;
          m.userData.spark = b.spark;
          m.userData.puffT = 0;
        } else if (rocket) {
          const r = makeRocketMesh();
          m = r.group;
          m.userData.flame = r.flame;
          m.userData.puffT = 0;
        } else m = makeFlareRound(LOAD_LIGHT[q.load]?.fire);
        this.scene.add(m);
        this.projViews.set(q.id, m);
      }
      m.position.set(q.x + q.vx * alpha * TICK, q.y + q.vy * alpha * TICK, q.z + q.vz * alpha * TICK);
      if (rocket) {
        // the rocket points along its flight, its flame breathes, it leaves smoke and lights the place it passes
        const sp = Math.hypot(q.vx, q.vy, q.vz) || 1;
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), new THREE.Vector3(q.vx / sp, q.vy / sp, q.vz / sp));
        m.userData.flame.scale.set(1, 1, 0.8 + 0.4 * Math.sin(this.time * 60));
        m.userData.puffT -= dt;
        if (m.userData.puffT <= 0) {
          m.userData.puffT = 0.03;
          const pf = new THREE.Mesh(this.puffGeo, this.puffMat);
          pf.position.copy(m.position).addScaledVector(new THREE.Vector3(q.vx / sp, q.vy / sp, q.vz / sp), -0.45);
          pf.position.x += (this.rnd() - 0.5) * 0.06;
          pf.position.y += (this.rnd() - 0.5) * 0.06;
          this.scene.add(pf);
          this.puffs.push({ m: pf, t: 0, max: 0.9 + this.rnd() * 0.5 });
        }
        rocketLead = rocketLead || m;
      } else if (bomb) {
        // the bomb tumbles along its arc and leaves a thin trail of smoke; its fuse spark flickers
        m.rotation.set(this.time * 3.1 + q.id, this.time * 2.3, 0);
        m.userData.spark.scale.setScalar(0.7 + 0.5 * Math.sin(this.time * 40 + q.id));
        m.userData.puffT -= dt;
        m.userData.age = (m.userData.age ?? 0) + dt;
        if (m.userData.puffT <= 0 && m.userData.age > 0.25) {
          m.userData.puffT = 0.07;
          const sp = Math.hypot(q.vx, q.vy, q.vz) || 1,
            pf = new THREE.Mesh(this.puffGeo, this.puffMat);
          pf.position.copy(m.position).addScaledVector(new THREE.Vector3(q.vx / sp, q.vy / sp, q.vz / sp), -0.4);
          pf.scale.setScalar(0.3);
          this.scene.add(pf);
          this.puffs.push({ m: pf, t: 0, max: 0.6 + this.rnd() * 0.3 });
        }
      } else {
        stepFlareRound(m, q, this.time, dt, this.shedEmber);
        lead = lead || m;
      }
    }
    for (const [id, m] of this.projViews)
      if (!seen.has(id)) {
        this.scene.remove(m);
        freeTree(m);
        this.projViews.delete(id);
      }
    seen.clear();
    for (const q of w.enemyShots) {
      seen.add(q.id);
      let m = this.shotViews.get(q.id);
      if (!m) {
        m = new THREE.Mesh(this.shotGeo, this.shotMat);
        const ring = new THREE.Mesh(this.shotRing, this.shotMat);
        m.add(ring);
        m.userData.ring = ring;
        this.scene.add(m);
        this.shotViews.set(q.id, m);
      }
      m.position.set(q.x + q.vx * alpha * TICK, q.y + q.vy * alpha * TICK, q.z + q.vz * alpha * TICK);
      m.userData.ring.rotation.set(this.time * 5, this.time * 3, 0);
      m.scale.setScalar(1 + 0.15 * Math.sin(this.time * 18));
    }
    for (const [id, m] of this.shotViews)
      if (!seen.has(id)) {
        this.scene.remove(m);
        freeTree(m);
        this.shotViews.delete(id);
      }
    // the tears in flight (a warm bead with a trailing drop) and the pools they leave (the spore bed's own painted overlay, amber, fading as they
    // dry)
    seen.clear();
    for (const q of w.tears ?? []) {
      seen.add(q.id);
      let m = this.tearViews.get(q.id);
      if (!m) {
        m = new THREE.Mesh(this.tearGeo, this.tearMat);
        m.add(new THREE.Mesh(this.tearCoreGeo, this.tearCoreMat));
        this.scene.add(m);
        this.tearViews.set(q.id, m);
      }
      m.position.set(q.x + q.vx * alpha * TICK, q.y + q.vy * alpha * TICK, q.z + q.vz * alpha * TICK);
      const st = 1 + 0.18 * Math.sin(this.time * 14 + q.id);
      m.scale.set(st, 1.3 / st, st);
    }
    for (const [id, m] of this.tearViews)
      if (!seen.has(id)) {
        this.scene.remove(m);
        freeTree(m);
        this.tearViews.delete(id);
      }
    seen.clear();
    for (const q of w.patches ?? []) {
      seen.add(q.id);
      let m = this.poolViews.get(q.id);
      if (!m) {
        m = new THREE.Mesh(
          this.poolGeo,
          new THREE.MeshBasicMaterial({
            map: this.tex.floor_spore_a,
            color: 0xf0c060,
            transparent: true,
            opacity: 0.8,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -2,
          }),
        );
        m.rotation.x = -Math.PI / 2;
        m.renderOrder = 2;
        this.scene.add(m);
        this.poolViews.set(q.id, m);
      }
      const age = w.time - q.t0,
        grow = Math.min(1, age / 0.25);
      m.position.set(q.x, floorAt(w, q.x, q.z) + 0.06, q.z);
      m.scale.setScalar(Math.max(0.05, q.r * (0.4 + 0.6 * grow)));
      m.rotation.z = this.time * 0.2;
      m.material.opacity = 0.8 * Math.min(1, q.life / 1.0) * (0.85 + 0.15 * Math.sin(this.time * 4 + q.id));
    }
    for (const [id, m] of this.poolViews)
      if (!seen.has(id)) {
        this.scene.remove(m);
        m.material.dispose();
        this.poolViews.delete(id);
      }
    seen.clear(); // the ward: a thin ring and a faint disc on the floor round every awake, unstaggered Acolyte, as wide as the ward reaches
    for (const e of w.enemies) {
      if (e.kind !== 'acolyte' || e.state === 'dead' || e.state === 'idle' || e.hold === 'inert' || (e.stunT || 0) > 0) continue;
      seen.add(e.id);
      let g = this.wardViews.get(e.id);
      if (!g) {
        g = new THREE.Group();
        const ring = new THREE.Mesh(this.ringGeo, this.wardRingMat),
          disc = new THREE.Mesh(this.poolGeo, this.wardDiscMat);
        ring.rotation.x = disc.rotation.x = -Math.PI / 2;
        ring.renderOrder = disc.renderOrder = 2;
        g.add(disc, ring);
        this.scene.add(g);
        this.wardViews.set(e.id, g);
      }
      const s = this.prev.enemies.get(e.id) || e;
      g.position.set(lerp(s.x, e.x, alpha), lerp(s.y ?? e.y ?? 0, e.y ?? 0, alpha) + 0.1, lerp(s.z, e.z, alpha));
      g.scale.setScalar(ENEMIES.acolyte.ward.r * (1 + 0.012 * Math.sin(this.time * 2.4 + e.id)));
    }
    for (const [id, g] of this.wardViews)
      if (!seen.has(id)) {
        this.scene.remove(g);
        freeTree(g);
        this.wardViews.delete(id);
      }
    this.flareLight.intensity = lead ? 40 : 0;
    if (lead) this.flareLight.position.copy(lead.position);
    this.updateMortarRing(w);
    this.rocketLight.intensity = rocketLead ? 50 * (0.85 + 0.15 * Math.sin(this.time * 50)) : 0;
    if (rocketLead) this.rocketLight.position.copy(rocketLead.position);
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const pf = this.puffs[i];
      pf.t += dt;
      const k = pf.t / pf.max;
      if (k >= 1) {
        this.scene.remove(pf.m);
        this.puffs.splice(i, 1);
      } else {
        pf.m.scale.setScalar((0.5 + 1.8 * Math.max(0, k)) * (pf.big ?? 1));
        pf.m.position.y += dt * 0.35;
        if (k > 0.55) pf.m.scale.multiplyScalar(1 - (k - 0.55) / 0.45);
      }
    }
    for (let i = this.shocks.length - 1; i >= 0; i--) {
      const sh = this.shocks[i];
      sh.t += dt;
      const k = sh.t / 0.28;
      if (k >= 1) {
        this.scene.remove(sh.m);
        this.shockFree.push(sh.m);
        this.shocks.splice(i, 1);
      } else {
        sh.m.scale.setScalar(0.3 + 3.2 * k);
        sh.m.material.opacity = 0.8 * (1 - k);
      }
    }
    // the movable props (drawn one by one: they move) and the tractor beam from the fork to what it holds or drags
    {
      const live = new Set();
      for (const q of w.phys || []) {
        if (q.gone) continue;
        live.add(q.id);
        let v = this.physViews.get(q.id);
        if (!v) {
          const g = new THREE.Group(),
            d = PHYS[q.kind],
            mesh = q.kind === 'crate' ? makeCrate(this.tex.crate_wood_a) : q.kind === 'barrel' ? makeBarrel(this.tex.crate_wood_a) : makeSack();
          if (q.kind === 'sack') mesh.position.y = -d.h / 2;
          g.add(mesh);
          this.scene.add(g);
          v = { g, rx: 0, rz: 0, yaw: ((q.id.charCodeAt(1) * 37) % 100) / 16 };
          this.physViews.set(q.id, v);
        }
        const d = PHYS[q.kind],
          sp = Math.hypot(q.vx, q.vy, q.vz);
        v.g.position.set(q.x + q.vx * alpha * TICK, q.y + d.h / 2 + q.vy * alpha * TICK, q.z + q.vz * alpha * TICK);
        if (!q.held && sp > 3) {
          v.rx += dt * sp * 0.45;
          v.rz += dt * sp * 0.3;
        } else {
          v.rx *= Math.max(0, 1 - dt * 9);
          v.rz *= Math.max(0, 1 - dt * 9);
        }
        if (q.held) v.rz = Math.sin(this.time * 2.3 + q.x) * 0.12;
        v.g.rotation.set(v.rx, v.yaw, v.rz);
      }
      for (const [id, v] of this.physViews)
        if (!live.has(id)) {
          this.scene.remove(v.g);
          freeTree(v.g);
          this.physViews.delete(id);
        }
      const gv = p.grav,
        held = gv?.prop != null ? (w.phys || []).find((o) => o.id === gv.prop) : null,
        on = gv?.beam && (gv.beamT ?? -9) >= w.tick - 2 && p.weapon === 'fork' && w.status !== 'dead';
      if (on) {
        if (!this.tractor) {
          this.tractor = new THREE.Mesh(this.beamGeo, new THREE.MeshBasicMaterial({ color: 0x6ffff0, transparent: true, opacity: 0.4, depthWrite: false }));
          this.scene.add(this.tractor);
        }
        const yaw = this.cam.rotation.y,
          pitch = this.cam.rotation.x,
          f = [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)],
          r = [Math.cos(yaw), 0, -Math.sin(yaw)];
        const ax = this.cam.position.x + f[0] * 0.9 + r[0] * 0.2,
          ay = this.cam.position.y + f[1] * 0.9 - 0.2,
          az = this.cam.position.z + f[2] * 0.9 + r[2] * 0.2,
          [bx, by, bz] = gv.beam,
          dx = bx - ax,
          dy = by - ay,
          dz = bz - az,
          len = Math.hypot(dx, dy, dz) || 1;
        this.tractor.visible = true;
        this.tractor.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
        this.tractor.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / len, dy / len, dz / len));
        const th = (held ? 0.03 : 0.018) + 0.008 * Math.sin(this.time * 40);
        this.tractor.scale.set(th, len, th);
      } else if (this.tractor) this.tractor.visible = false;
    }
    // burning ground (the flare cannon's fire, sim state w.burns): a bed of embers, tongues of flame (fire.js) and one light on the nearest patch
    {
      const live = new Set();
      let near = null,
        nd = 1e9;
      for (const b of w.burns || []) {
        live.add(b.id);
        let v = this.burnViews.get(b.id);
        if (!v) {
          v = makeFire({ r: b.r, frost: !!b.frost, rnd: () => this.rnd() });
          v.group.position.set(b.x, b.y + 0.03, b.z);
          this.scene.add(v.group);
          this.burnViews.set(b.id, v);
        }
        const fade = Math.min(1, b.t / 0.7) * Math.min(1, (b.max - b.t) / 0.12 + 0.25);
        v.update(this.time, fade);
        const d = Math.hypot(b.x - this.cam.position.x, b.z - this.cam.position.z);
        if (d < nd) {
          nd = d;
          near = { b, fade };
        }
      }
      for (const [id, v] of this.burnViews)
        if (!live.has(id)) {
          this.scene.remove(v.group);
          v.dispose();
          this.burnViews.delete(id);
        }
      if (near) this.burnLight.color.setHex(near.b.frost ? 0x9fdcff : 0xff8a30);
      this.burnLight.intensity = near && nd < 18 ? 20 * (0.78 + 0.22 * Math.sin(this.time * 14) + 0.06 * Math.sin(this.time * 33)) * near.fade : 0;
      if (near) this.burnLight.position.set(near.b.x, near.b.y + 0.9, near.b.z);
    }
    if (w.loadFx) {
      // a creature alight throws embers, a chilled one breathes frost (render only: it reads e.ignT / e.chillT)
      this.loadMoteT = (this.loadMoteT ?? 0) - dt;
      if (this.loadMoteT <= 0) {
        this.loadMoteT = 0.09;
        for (const e of w.enemies) {
          if (e.state === 'dead') continue;
          const hot = (e.ignT || 0) > 0;
          if (!hot && !((e.chillT || 0) > 0)) continue;
          const m = new THREE.Mesh(this.moteGeo, hot ? this.emberMat : this.frostMat),
            top = (ENEMIES[e.kind].height ?? 1.8) * (hot ? 0.8 : 0.5);
          m.position.set(e.x + (this.rnd() - 0.5) * 0.5, (e.y ?? 0) + 0.3 + this.rnd() * top, e.z + (this.rnd() - 0.5) * 0.5);
          this.scene.add(m);
          this.motes.push({
            m,
            v: new THREE.Vector3((this.rnd() - 0.5) * 0.4, hot ? 0.9 + this.rnd() * 0.8 : 0.15, (this.rnd() - 0.5) * 0.4),
            life: 0.5 + this.rnd() * 0.4,
            max: 0.9,
          });
        }
      }
    }
    for (let i = this.motes.length - 1; i >= 0; i--) {
      const m = this.motes[i];
      m.life -= dt;
      m.m.position.addScaledVector(m.v, dt);
      m.v.y *= 1 - 0.8 * dt;
      m.m.scale.setScalar(Math.max(0.01, m.life / m.max));
      if (m.life <= 0) {
        this.scene.remove(m.m);
        this.motes.splice(i, 1);
      }
    }
    // doors
    for (const d of w.doors) {
      const v = this.lvl.doorViews.get(d.cx + ',' + d.cz);
      if (!v) continue;
      if (v.userData.leaves) {
        swingLeaves(v.userData.leaves, d.open); // (two leaves on hinges: they stay to be seen)
        continue;
      }
      v.position.y = (v.userData.base ?? 0) + d.open * (v.userData.span ?? this.map.ceiling - 0.05);
      // all the way up it is inside the wall; where the roof is low it stood out over it like a chimney, to be seen from the street
      if (d.open >= 1) v.visible = false;
      else if (d.secretId == null) v.visible = true; // (a cracked wall that fell stays down)
    }
    w.sectors.forEach((s, i) => {
      const v = this.lvl.sectorViews[i];
      if (v) v.position.y = s.h;
    }); // moving floors
    this.beltView?.update(w, dt, this.time);
    this.tideView?.update(w, dt, this.time);
    this.carView?.update(w, alpha, this.time);
    this.chimeView?.update(w, this.time);
    this.beamView?.update(w, dt, this.time);
    this.sweepView?.update(w, this.time); // the mirrors turn, the beams follow them
    this.ventViews?.forEach((vv) => updateVentView(vv, this.time, dt));
    // the plates breathe, the loads fall on the clock
    this.loadViews?.forEach((lv, i) => updateLoadView(lv, this.map.loads[i], w.time + alpha * TICK));
    this.lvl.sporeViews?.forEach((v, i) => {
      const s = sporeState(this.map.pulses[i], w.time);
      v.bed.opacity = 0.16 + 0.78 * s.glow;
      v.bed.color.setScalar(0.55 + 0.45 * s.glow);
      if (v.tint) v.bed.color.multiply(v.tint);
      v.mist.opacity = s.on ? 0.42 + 0.08 * Math.sin(this.time * 3.1 + i) : (0.42 * Math.max(0, s.glow - 0.4)) / 0.3;
      v.mist.visible = v.mist.opacity > 0.01;
    }); // the beds swell before they bloom and the mist lingers
    for (const [c, f] of [
      ['>', [1, 0]],
      ['<', [-1, 0]],
      ['^', [0, -1]],
      ['v', [0, 1]],
    ]) {
      const m = this.lvl.fxMats[c],
        m2 = this.lvl.fxMats[c + '2'];
      if (m) m.map.offset.set((-f[0] * this.time * FLOW.push) / 8, (-f[1] * this.time * FLOW.push) / 8);
      if (m2) m2.map.offset.set((-f[0] * this.time * FLOW.push * 1.7) / 8, (-f[1] * this.time * FLOW.push * 1.7) / 8);
    } // a current's surface slides the way it pushes (8 m a texture tile)
    if (this.lvl.fxMats.x) this.lvl.fxMats.x.opacity = 0.55 + 0.12 * Math.sin(this.time * 2.4); // toxic residue breathes
    // the ember bed flickers
    if (this.lvl.fxMats.h) this.lvl.fxMats.h.opacity = 0.84 + 0.08 * Math.sin(this.time * 3.1) + 0.04 * Math.sin(this.time * 7.7);
    for (const sw of this.map.switches) {
      const r = this.lvl.switchViews.get(sw.id);
      if (!r) continue;
      const used = w.switchState?.[sw.id]?.used;
      r.lamp.material.color.setHex(used ? 0x4aff7a : 0xff4a3a);
      if (r.light) r.light.color.setHex(used ? 0x4aff7a : 0xff4a3a);
      if (r.turn) r.turn(used, dt);
      else r.lever.rotation.x = used ? 0.62 : -0.62;
      r.group.position.y = floorAt(w, sw.x, sw.z) + 1.35;
    } // a panel on a moving floor rides with it
    // a sealed gate glows dull red
    for (const [id, r] of this.lvl.exitViews) r.shut(!!w.exitLocked?.[id]);
    for (let i = this.arcs.length - 1; i >= 0; i--) {
      const a = this.arcs[i];
      a.life -= dt;
      if (a.life <= 0) {
        this.scene.remove(a.m);
        this.arcs.splice(i, 1);
      }
    }
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.life -= dt;
      if (b.streak) {
        const k = Math.max(0, b.life / b.max);
        b.m.scale.x = b.m.scale.z = 0.035 * k;
      }
      if (b.life <= 0) {
        this.scene.remove(b.m);
        this.bolts.splice(i, 1);
      }
    }
    // debris + explosion light
    this.impacts.update(w, dt);
    if (this.blowAt && (this.blowAt.t -= dt) <= 0) {
      this.decor.blow(w.player, this.blowAt.dmg);
      this.blowAt = null;
    }
    this.decor?.fly(w);
    this.decor?.flutter(dt);
    this.smash?.update(w, dt);
    for (const o of this.smash?.kick(w, w.player, dt) ?? [])
      if (o.it) this.decor.said.push({ type: 'decor_break', kind: o.it.kind, gone: false, kick: true, x: o.c.x, y: o.c.y, z: o.c.z });
    this.sinking?.update(w, alpha);
    this.motors?.update(w, this.time, dt, alpha);
    this.wake?.update(w, this.time);
    this.away?.update(w, alpha, dt);
    this.line?.update(w, alpha, dt);
    this.lift?.update(w, alpha);
    if (this.life) gullFrame(this, w, dt);
    this.marks.holes.update(dt);
    for (let i = this.casingQ.length - 1; i >= 0; i--) {
      const c = this.casingQ[i];
      c.t -= dt;
      if (c.t > 0) continue;
      this.casingQ.splice(i, 1);
      const yaw = this.cam.rotation.y,
        P = this.cam.position,
        rx = Math.cos(yaw),
        rz = -Math.sin(yaw),
        fx = -Math.sin(yaw),
        fz = -Math.cos(yaw);
      if (c.let) {
        const s = c.kind === 'shell' ? 1 : -1; // (what the left hand drops lands on the left; the shells go over the right arm)
        this.impacts.casing(c.kind, P.x + rx * 0.16 * s + fx * 0.4, P.y - 0.55, P.z + rz * 0.16 * s + fz * 0.4, rx * s, rz * s, w.player.vx, w.player.vz, -1.6);
      } else this.impacts.casing(c.kind, P.x + rx * 0.2 + fx * 0.35, P.y - 0.24, P.z + rz * 0.2 + fz * 0.35, rx, rz, w.player.vx, w.player.vz);
    }
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.life -= dt;
      d.v.y -= 16 * dt;
      d.m.position.addScaledVector(d.v, dt);
      d.m.rotation.x += dt * 9;
      d.m.rotation.y += dt * 7;
      if (d.ground == null) d.ground = spawnGround(w, d.m.position.x, d.m.position.z);
      if (d.life <= 0 || d.m.position.y < debrisFloor(w, d.m.position.x, d.m.position.z, d.ground)) {
        this.scene.remove(d.m);
        this.debris.splice(i, 1);
      } // lands on the terrain under it, not on world y = 0
    }
    this.boomT += dt;
    this.boomLight.intensity = this.boomT < 0.5 ? 140 * C.boom * this.boomK * (1 - this.boomT / 0.5) ** 2 : 0;
    // static lights: flicker, and keep only the nearest few enabled (constant count => no shader recompiles)
    const cp = this.cam.position,
      wp = (this._wp ??= new THREE.Vector3()); // (a scratch vector and scratch arrays: nothing is allocated per frame here)
    const lampK = this.look.lamp * POLISH_LIGHT.lamp,
      hiveBeat = zoneBeat(this.map, w.player.x, w.player.z, w) ? beatGlow(w.time) : 0;
    for (const l of this.lvl.lights) {
      const b = l.userData.base * lampK,
        f = l.userData.flicker;
      l.getWorldPosition(wp);
      l.intensity =
        (f === 'pod'
          ? b * (0.8 + 0.2 * Math.sin(this.time * 2 + wp.x))
          : b * (0.93 + 0.05 * Math.sin(this.time * 13 + wp.z) + 0.03 * Math.sin(this.time * 31))) *
        (1 + 0.45 * hiveBeat) *
        (f === 'pod' && since < RING.life + RING.show * 2 ? 1 + 2 * answer(since, Math.hypot(wp.x - hung.x, wp.y - hung.y, wp.z - hung.z)) : 1);
      l.userData.d = wp.distanceToSquared(cp);
    }
    // the sun's shadow map is redrawn a few times a second (doors and lifts move), and thirty times while a crane swings its load near by: at four its
    // shadow went over the yard in jerks; in every picture it cost level 2 three milliseconds (sunshadow.js)
    const every = this.falls?.works(w.player.x, w.player.z) ? SUN_SHADOW.live : SUN_SHADOW.every;
    if (this.sunShadow?.on && (this._sunT = (this._sunT ?? 0) + dt) >= every) {
      this._sunT = 0;
      this.renderer.shadowMap.needsUpdate = true;
    }
    const lamps = this.lvl.lights,
      d2s = (this._d2s ??= []);
    d2s.length = lamps.length;
    for (let i = 0; i < lamps.length; i++) d2s[i] = lamps[i].userData.first && lamps[i].userData.base > 0 ? 0 : lamps[i].userData.d; // (`first`: seen from everywhere, the beacon)
    // the nearest LIGHT_BUDGET are on; the last of them fades out as the first one left out comes level with it (lightbudget.js)
    const lw = lightWeights(d2s, this.lightBudget ?? LIGHT_BUDGET, LIGHT_FADE, (this._lw ??= {}));
    this.lvl.lights.forEach((l, i) => {
      l.visible = lw.on[i];
      l.intensity *= lw.w[i];
    });
    // weapon overlay
    this.recoil = Math.max(0, this.recoil - dt * (this.recoilRate ?? 4.5));
    this.flashT = Math.max(0, this.flashT - dt);
    {
      const on = this.flashT > 0 && !this.cine,
        yaw = this.cam.rotation.y;
      this.fireLight.intensity = on ? POLISH_LIGHT.fire * (this.fireK ?? 1) * this.comfort.muzzle * Math.min(1, this.flashT / 0.05) : 0;
      if (on) this.fireLight.position.set(this.cam.position.x - Math.sin(yaw) * 1.1, this.cam.position.y - 0.2, this.cam.position.z - Math.cos(yaw) * 1.1);
    }
    for (let i = this.pops.length - 1; i >= 0; i--) {
      const q = this.pops[i];
      q.t += dt;
      const u = q.t / POLISH_LIGHT.pop.life;
      if (u >= 1) {
        this.scene.remove(q.m);
        this.pops.splice(i, 1);
      } else q.m.scale.setScalar(q.k * (1.5 - 1.3 * u));
    }
    // which weapon is on screen: during a switch the old one dips out for the first half, the new one rises for the second
    if (p.weapon !== this.targetWeapon) {
      this.prevWeapon = this.targetWeapon;
      this.targetWeapon = p.weapon;
    }
    const u = p.switchT > 0 ? 1 - p.switchT / WEAPONS[p.weapon].switchTime : 1,
      shown = p.switchT > 0 && u < 0.5 ? this.prevWeapon : p.weapon,
      dip = p.switchT > 0 ? -0.45 * Math.sin(Math.PI * u) : 0;
    for (const [id, r] of Object.entries(this.rigs)) r.group.visible = id === shown;
    const rig = this.rigs[shown];
    // weapon pose = hip, blended toward the sights, then toward the lowered sprint carry
    const a = p.ads,
      sp = p.sprint,
      sway =
        (Math.sin(p.bob) * 0.008 * Math.min(1, speed / PLAYER.speed) * (1 - 0.85 * a) + Math.sin(p.bob) * 0.02 * sp * Math.min(1, speed / PLAYER.speed)) *
        C.sway;
    const chg =
      shown === 'arc' && (p.ammo.cell || 0) > 0
        ? Math.min(1, Math.max(0, ((p.charge || 0) - WEAPONS.arc.charge.min) / (WEAPONS.arc.charge.max - WEAPONS.arc.charge.min)))
        : 0;
    this.hitKick = Math.max(0, this.hitKick - dt * 5);
    this.killKick = Math.max(0, this.killKick - dt * 4.5);
    this.parryT += dt;
    let wpose;
    if (rig.melee) {
      // fists and the found weapons: the rig animates itself from the swing phase, the guard and the charge (models_melee.js)
      const fc = WEAPONS.fists.charge;
      rig.anim({
        ...ph,
        kind: sk,
        charge: shown === 'fists' ? Math.min(1, Math.max(0, ((p.charge || 0) - 0.12) / (fc.max - 0.12))) : 0,
        guard: p.guard || 0,
        alt: this.swingAlt ? 1 : 0,
        t: this.time,
        saw: shown === 'chainsaw' ? p.saw : null,
      });
      wpose = meleePose(rig, { sprint: sp, sway, dead: this.deadT, dip, kick: this.hitKick, lagX: this.lag.x, lagY: this.lag.y });
    } else
      wpose = weaponPose(rig, {
        ads: a,
        sprint: sp,
        sway: sway + (chg > 0 ? (this.rnd() - 0.5) * 0.012 * chg : 0),
        recoil: this.recoil,
        dead: this.deadT,
        dip,
        reload: handsBusy(this, shown, p, w.upgrades, alpha, dt),
        bash: ph.on && sk === 'bash' ? ph : null,
        t: this.time,
      }); // hip, the sight line (the eye on rear sight -> front blade, weapon-pose.js), the sprint carry, the quick bash; a charging lamp trembles
    gunActs(rig, shown, this.gunMem, {
      dt,
      time: this.time,
      lag: this.lag.x,
      walk: Math.min(1, speed / PLAYER.speed) * C.sway,
      swing: rig.melee && ph.on ? ph.b * (1 - ph.c) : 0,
    });
    if (rig.tick)
      rig.tick({
        t: this.time,
        beam: this.tractor?.visible && !p.grav?.prop ? 1 : this.tractor?.visible ? 0.5 : 0,
        hold: p.grav?.prop != null ? 1 : 0,
        punt: Math.max(0, 1 - this.puntT / 0.3),
      });
    this.puntT += dt;
    rig.group.scale.setScalar(wpose.scale);
    const fade = Math.max(0, 1 - a / 0.6) ** 2;
    rig.sleeveMat.opacity = fade;
    rig.sleeveMat.visible = fade > 0.02;
    if (rig.sleeveInk) {
      rig.sleeveInk.opacity = fade;
      rig.sleeveInk.visible = fade > 0.02;
    }
    const pic = this.post.uniforms.uWRes.value;
    if (pic.x > 1) inkWidth(this.inkLine, pic.x, pic.y);
    rig.group.position.set(wpose.pos[0], wpose.pos[1], wpose.pos[2]);
    rig.group.rotation.set(wpose.rot[0], wpose.rot[1], wpose.rot[2]);
    if (rig.flash) {
      rig.flash.visible = this.flashT > 0 && C.flashMesh;
      if (rig.flash.visible) {
        rig.flash.scale.setScalar(((shown === 'scattergun' ? 1.1 : shown === 'arc' ? 0.9 + this.lastCharge : 0.8) + this.rnd() * 0.6) * (1 - 0.6 * a));
        if (rig.flash.children[0]?.userData.muzzle) rig.flash.rotation.z = this.rnd() * 6.283;
      }
      // look polish 7: a painted flash (gunkit.js muzzleFlash), turned at random every frame it shows; smaller in the sights // small in the sights:
      // it
      // must not hide the target
    }
    if (rig.spin) {
      this.spinKick = Math.max(0, (this.spinKick || 0) - dt * 6);
      rig.spin.rotation[rig.spinAxis || 'z'] += dt * (rig.spinAxis ? 16 * this.spinKick : 6 + 40 * this.spinKick);
    } // the barrel cluster winds up while it fires
    if (rig.pump && !rig.reloading) {
      const ph = 0.9 - this.pumpT;
      rig.pump.position.z = ph > 0.3 && ph < 0.7 ? Math.sin((Math.PI * (ph - 0.3)) / 0.4) * 0.09 : 0;
    } // the harpoon's carriage cycles after a shot
    this.pumpT = Math.max(0, this.pumpT - dt);
    if (chg > 0) this.lastCharge = chg;
    else if (this.flashT <= 0) this.lastCharge = 0;
    // the bulb breathes and flares; held in a charge it swells
    if (rig.core) rig.core.scale.setScalar(1 + 0.12 * Math.sin(this.time * 9) + (this.flashT > 0 ? 0.4 + 0.5 * this.lastCharge : 0) + 0.45 * chg);
    {
      const lamp = shown === 'arc' && w.status !== 'dead',
        lit = rig.parts?.power?.now ?? 1; // (a spent cell is a dead lamp: she reloads it in the dark)
      this.lampLight.intensity = lamp
        ? lit * (this.flashT > 0 ? 24 + this.rnd() * 10 + 30 * this.lastCharge : 6 + 0.8 * Math.sin(this.time * 7) + 22 * chg)
        : 0;
      if (lamp) {
        const fy = this.cam.rotation.y;
        this.lampLight.position.set(this.cam.position.x - Math.sin(fy) * 0.7, this.cam.position.y - 0.1, this.cam.position.z - Math.cos(fy) * 0.7);
      }
    } // the lamp lights the dark around you
    if (rig.bolt && !(rig.reloading && shown !== 'harpoon')) {
      const chambered = clipOf(p, shown, w.upgrades) > 0 && !(p.rl?.dry && shown === 'harpoon' && p.rl.seg !== 'close');
      rig.bolt.visible = chambered && p.cooldown < 0.45 && p.ads < 0.4;
    } // the harpoon leaves the muzzle; the next one seats as the action closes, and an empty gun shows an empty muzzle
    this.muzzleLight.intensity = this.flashT > 0 ? 6 * this.comfort.muzzle : 0;
    if (w.map.vacuum.length) {
      this.frost = (this.frost ?? 0) + ((inVacuum(w, p.x, p.z) ? 1 : 0) - (this.frost ?? 0)) * Math.min(1, dt * 3);
      this.post.uniforms.uFrost.value = this.frost;
    } // the frost at the edges of the picture while in vacuum
    this.post.uniforms.uDamage.value = this.hurtFlash.step(dt) * this.comfort.hurt;
    this.hitMarks.step(dt);
    // the direction stays at full strength under reduced motion: it is information, not an effect
    this.hitMarks.write(this.cam.position.x, this.cam.position.z, w.player.yaw, this.post.uniforms.uHit.value);
    // haze and glow (design/VISUAL_AWE_PLAN.md A4, A5): the place's far colour by distance, eased when the eye goes under a roof or out from one
    {
      const S = w.map.cell,
        k = w.map.kind(Math.floor(this.cam.position.x / S), Math.floor(this.cam.position.z / S)),
        roofed = k === 'floor' || k === 'door' || k === 'secret',
        key = (roofed ? 'in|' : 'out|') + (this.zoneId ?? '') + '|' + (this.fxLevel ?? 0);
      if (key !== this._hazeKey || this._hazeLook !== this.look) {
        this._hazeKey = key;
        this._hazeLook = this.look;
        this._hazeWant = hazeFor(this.look, { fog: '#' + this.scene.fog.color.getHexString(THREE.SRGBColorSpace) }, roofed, w.map.hasVoid);
        this._glow = glowFor(this.look, (this.fxLevel ?? 0) < 1);
        this._haze ??= { ...this._hazeWant, color: [...this._hazeWant.color] };
      }
      this.post.setHaze(easeHaze(this._haze, this._hazeWant, dt), this._glow);
    }
    // the counter-change (post.js) samples 16 taps round every level pixel: only on frames where a hostile can be on screen, and it is the first
    // thing the quality governor's effects rung drops (software GL measured 2026-11-28: about 1.5x the frame time with it on everywhere, so it is off there)
    this.post.uniforms.uSep.value = SEP_ON && !this.post.software && (this.fxLevel ?? 0) < 1 && hostileAhead(w, this.cam) ? 1 : 0;
    if (!this.asked) this.askShaders();
    if (this.quiet) return;
    // look polish 1: the weapon into its own crisp target
    hideUnseen(this, w, this.sunShadow?.on && this.renderer.shadowMap.needsUpdate); // (what stands in rooms the eye cannot reach, sight.js)
    updateShown(this.scene);
    const wet = this.plug && (this.cine || this.sightOff || this.plug.inView(this.sight)); // (a scene's camera goes where the sight has not looked)
    this.plug?.reflect(this.renderer, this.scene, this.cam, wet ? this.mirrorSize() : null);
    const world = () => {
      this.renderer.render(this.scene, this.cam);
      this.ghost?.draw(this.renderer, this.cam, this.post.rt);
    };
    this.post.render(world, this.cine ? null : () => this.renderer.render(this.weaponScene, this.weaponCam));
    showAll(this);
  }

  /** Release GPU resources owned by this view (textures are shared and owned by the app). */
  /**
   * the place's light and grade (LOOKS in defs.js): the hemisphere, the sun, the post tint; also what the dev hook uses to try another look on the
   * same view
   */
  /** a wall comes down: stone chips, and the dust of it rolling out on both sides */
  /** the bell's ring of light goes by: the dust of years comes off the timbers it passes, once (bellring.js has the glass and the water) */
  shake(hung, R, since) {
    const was = this.shaken;
    this.shaken = R.k > 0 ? R.r : 99;
    if (!(R.k > 0) || was >= R.r || this.calm?.reducedMotion || since > 9) return;
    const from = was === 99 ? 0 : was,
      c = this.cam.position;
    let n = 0;
    for (const [x, y, z] of this.lvl.works.loose) {
      const d = Math.hypot(x - hung.x, y - hung.y, z - hung.z);
      if (d <= from || d > R.r || Math.hypot(x - c.x, z - c.z) > 22 || n++ > 8) continue;
      for (let i = 0; i < 4; i++) {
        const a = this.rnd() * 1.6 - 0.8;
        this.impacts.burst('grit', x + a, y, z + a * 0.4, 1.2);
      }
    }
  }
  /** a wall with a room behind it, struck: the dust jumps out of the joints all round the panel */
  hollowDust(e) {
    for (let i = 0; i < 5; i++) {
      const pf = new THREE.Mesh(this.puffGeo, this.puffMat);
      pf.position.set(e.x + (this.rnd() - 0.5) * 0.9, Math.max(0.2, e.y + (this.rnd() - 0.5) * 1.3), e.z + (this.rnd() - 0.5) * 0.9);
      this.scene.add(pf);
      this.puffs.push({ m: pf, t: -0.05 * this.rnd(), max: 0.7 + this.rnd() * 0.5, big: 0.6 + 0.6 * this.rnd() });
    }
  }
  wallDust(x, z) {
    const near = Math.max(0, 1 - Math.hypot(x - this.cam.position.x, z - this.cam.position.z) / 14);
    for (const h of [0.6, 1.5, 2.4]) {
      this.impacts.burst('stone', x, h, z, 3);
      this.impacts.burst('soft', x, h, z, 5);
    }
    for (let i = 0; i < 22; i++) {
      const pf = new THREE.Mesh(this.puffGeo, this.puffMat);
      pf.position.set(x + (this.rnd() - 0.5) * 2.4, 0.3 + this.rnd() * 2.6, z + (this.rnd() - 0.5) * 2.4);
      this.scene.add(pf);
      this.puffs.push({ m: pf, t: -0.12 * this.rnd(), max: 1.3 + this.rnd() * 1.1, big: 1.6 + 1.6 * this.rnd() });
    }
    this.shakeAmp = Math.max(this.shakeT > 0 ? this.shakeAmp : 0, 0.5 * near);
    this.shakeT = Math.max(this.shakeT || 0, 0.35);
  }
  /** look polish 7: a burst of light on the body a shot hit, on the side toward the eye, about two thirds of the way up (render only) */
  /** a blow landed on a live body: it flicks away from it, by how much of its health the blow took (render only) */
  flinch(e) {
    const v = this.enemyViews.get(e.id),
      w = this.world,
      en = w?.enemies.find((q) => q.id === e.id);
    if (!v || !en || !w) return;
    const dx = en.x - w.player.x,
      dz = en.z - w.player.z,
      d = Math.hypot(dx, dz) || 1,
      stacked = v.hitT != null && v.hitT < FLINCH.rise ? v.hitK : 0;
    const hp = ENEMIES[en.kind]?.hp ?? 50;
    v.hitK = Math.min(FLINCH.max, stacked + flinchStrength(e.amount ?? 0, hp));
    v.hitSum = (w.time === v.hitAt ? v.hitSum : 0) + (e.amount ?? 0) / hp; // (a shotgun is several hits on one tick)
    v.hitAt = w.time;
    if (v.hitSum >= REEL.share && DIES.has(en.kind) && !(v.reelT < 0.2)) v.reelT = 0;
    v.hitT = 0;
    v.hitDx = dx / d;
    v.hitDz = dz / d;
  }
  /** where the shot met the body, and what came off it there (feel.js WOUND). The sim names the body; the line of the shot is the view's own */
  wound(e) {
    const v = this.enemyViews.get(e.id),
      en = this.world?.enemies.find((q) => q.id === e.id),
      def = ENEMIES[e.kind];
    if (!v || !en || !def || def.node) return;
    const eye = this.cam.position,
      y0 = v.root.position.y,
      h = def.height ?? 1.8,
      r = def.hitRadius ?? def.radius ?? 0.4,
      flat = Math.hypot(en.x - eye.x, en.z - eye.z) || 1,
      d = this.cam.getWorldDirection(new THREE.Vector3()),
      skin = r * 0.8, // (the near side of it)
      t = ((en.x - eye.x) * d.x + (en.z - eye.z) * d.z) / (d.x * d.x + d.z * d.z || 1),
      p = new THREE.Vector3(en.x, y0 + h * 0.62, en.z);
    if (t > 0 && Math.hypot(eye.x + d.x * t - en.x, eye.z + d.z * t - en.z) < r * 1.5) p.copy(eye).addScaledVector(d, t - skin);
    else p.addScaledVector(d.set((en.x - eye.x) / flat, 0, (en.z - eye.z) / flat), -skin); // (a blast, a blow at the edge of the eye: the middle of it)
    p.y = Math.max(y0 + 0.25, Math.min(y0 + h * 0.97, p.y));
    const n = woundCount(e.amount ?? 0, def.hp ?? 50),
      bell = dropOf(v, e.kind),
      brass = bell && bell[2] !== 'silent' && !v.bell && p.y > y0 + h * WOUND.brass;
    if (brass) this.impacts.spurt(p.x, p.y, p.z, d.x, d.y, d.z, WOUND.sparks, n + 3, true);
    const wet = this.gore !== 'full' ? WOUND.dust : DECALS.human.includes(e.kind) ? WOUND.blood : WOUND.ichor;
    if (brass || this.gore !== 'full') this.impacts.spurt(p.x, p.y, p.z, d.x, d.y, d.z, wet, brass ? 2 : Math.ceil(n / 2));
    else this.impacts.gush(p, d.x, d.y, d.z, wet, sprayOf(blowPower(e.amount ?? 0, def.hp ?? 50)), skin * 1.7, !DECALS.human.includes(e.kind));
    v.hitP = p;
    v.hitPAt = this.world.time;
  }
  /** a body dies: it falls away from the blow, and a big enough blow bursts it into its parts */
  killed(e) {
    const v = this.enemyViews.get(e.id),
      w = this.world,
      def = ENEMIES[e.kind];
    if (!w || !def) return;
    const dx0 = e.x - w.player.x,
      dz0 = e.z - w.player.z,
      d = Math.hypot(dx0, dz0) || 1,
      dx = dx0 / d,
      dz = dz0 / d;
    if (!v) return;
    v.hitT = null;
    v.reelT = null;
    v.fall = fallTurn(dx, dz, v.root.rotation.y);
    if (e.weapon && d < 30) this.killKick = Math.max(this.killKick, WOUND.kill);
    const bell = dropOf(v, e.kind);
    if (DIES.has(e.kind)) v.die = this.dieHow(e, d, dx, dz, v.root.rotation.y);
    if (bell && v.J?.[bell[0]] && !v.bell) {
      v.root.updateMatrixWorld(true);
      v.bell = this.impacts.dropBell(w, v.J[bell[0]], bell[1], dx, dz);
      v.J[bell[0]].scale.setScalar(0.0001); // it is no longer on him
    }
    this.opened(e, v, def, dx, dz);
    if (bursts({ weapon: e.weapon, over: e.over ?? 0, def, gore: this.gore })) {
      const y = v.root.position.y;
      this.impacts.burstBody(v.rig ?? v.root, e.x, y, e.z, dx, dz);
      const human = DECALS.human.includes(e.kind);
      this.impacts.gush(
        new THREE.Vector3(e.x, y + (def.height ?? 1.8) * 0.5, e.z),
        dx,
        0.35,
        dz,
        human ? WOUND.blood : WOUND.ichor,
        { ...SPRAY.burst, k: 0.8 },
        0,
        !human,
      );
      v.gibbed = true;
      this.killKick = WOUND.burst;
      v.root.visible = false;
    }
  }
  /** somebody came down off a height (engine/tumble.js): dust, and if it killed him he is all over the stones */
  landed(e) {
    const v = this.enemyViews.get(e.id),
      near = Math.max(0, 1 - Math.hypot(this.cam.position.x - e.x, this.cam.position.z - e.z) / 30),
      big = !!e.big;
    this.impacts.burst('stone', e.x, e.y + 0.15, e.z, big ? 3 : 1.4);
    this.shakeAmp = Math.max(this.shakeT > 0 ? this.shakeAmp : 0, (big ? 0.9 : 0.22) * near);
    this.shakeT = Math.max(this.shakeT || 0, (big ? 0.5 : 0.18) * near);
    if (!e.killed || !v || v.gibbed) return;
    const human = DECALS.human.includes(e.kind),
      wet = this.gore !== 'full' ? WOUND.dust : human ? WOUND.blood : WOUND.ichor;
    if (this.gore !== 'full') return this.impacts.spurt(e.x, e.y + 0.2, e.z, 0, 1, 0, wet, 8);
    this.impacts.gush(new THREE.Vector3(e.x, e.y + 0.25, e.z), 0, 1, 0, wet, { ...SPRAY.burst, k: 0.6 }, 0, !human);
    if (e.h < 5 || big) return;
    this.impacts.burstBody(v.rig ?? v.root, e.x, e.y, e.z, 0, 0);
    v.gibbed = true;
    v.root.visible = false;
  }
  /** a body that is killed jets for a moment: from the neck where its bell sat, along the way the neck points while it falls; else from the wound (feel.js SPRAY) */
  opened(e, v, def, dx, dz) {
    if (this.gore !== 'full' || def.node || def.boss || def.peaceful || !DIES.has(e.kind)) return;
    const ichor = !DECALS.human.includes(e.kind),
      neck = v.bell && !v.drop && v.J?.[BELL_DROP.joint[e.kind][0]], // (a gun that fell from a hand leaves no neck open)
      at = v.hitPAt === this.world.time ? v.hitP : null,
      turn = new THREE.Quaternion();
    if (!neck && !at) return;
    this.impacts.jet(
      (p, d, t) => {
        if (this.enemyViews.get(e.id) !== v || !v.root.visible || (neck && !v.bell)) return false;
        if (neck) {
          neck.getWorldPosition(p);
          d.set(0, 0.6, 0).applyQuaternion(neck.getWorldQuaternion(turn));
          d.y += 0.65; // (as much up as out of him: a fountain while he goes over)
        } else {
          p.set(at.x + dx * 0.3, Math.max(v.root.position.y + 0.25, at.y - 2.2 * t * t), at.z + dz * 0.3);
          d.set(dx * 0.35, 1, dz * 0.35);
        }
        return true;
      },
      ichor ? WOUND.ichor : WOUND.blood,
      ichor,
    );
  }
  /** which of the three deaths, to which side, and how far a thrown body may go before a wall, a door or another floor */
  dieHow(e, dist, dx, dz, yaw) {
    const w = this.world,
      style = deathStyle(e.weapon, dist),
      en = w.enemies.find((q) => q.id === e.id),
      S = w.map.cell,
      y = groundAt(w, e.x, e.z, 0.3);
    let far = 0;
    // (the body lies a body's length past its feet)
    if (style === 'thrown')
      for (let s = 0.25; s <= THROWN.dist; s += 0.25) {
        const x = e.x + dx * (s + 1.3),
          z = e.z + dz * (s + 1.3);
        if (cellSolid(w, Math.floor(x / S), Math.floor(z / S)) || Math.abs(groundAt(w, e.x + dx * s, e.z + dz * s, 0.3) - y) > 0.05 || en?.lift != null) break;
        far = s;
      }
    return { style, side: e.id % 2 ? 1 : -1, dist: far, lx: Math.cos(yaw) * dx - Math.sin(yaw) * dz, lz: Math.sin(yaw) * dx + Math.cos(yaw) * dz };
  }
  /** a body stood up again: whatever it was, it is whole */
  revived(e) {
    const v = this.enemyViews.get(e.id);
    if (!v) return;
    v.gibbed = false;
    v.fall = 0;
    v.die = null;
    if (v.bell) {
      this.impacts.takeBell(v.bell);
      v.J[dropOf(v, ENEMIES_KIND(this.world, e.id))[0]].scale.setScalar(1);
      v.bell = null;
    }
    if (!v.frozen) v.root.visible = true;
  }
  addPop(e) {
    const def = ENEMIES[e.kind ?? this.world?.enemies.find((q) => q.id === e.id)?.kind];
    if (!def || !this.popGeo) return;
    const dx = this.cam.position.x - e.x,
      dz = this.cam.position.z - e.z,
      d = Math.hypot(dx, dz) || 1,
      r = (def.hitRadius ?? def.radius ?? 0.4) + 0.06,
      v = this.enemyViews.get(e.id);
    const y = (v ? v.root.position.y : (e.y ?? 0)) + (def.height ?? 1.8) * 0.62,
      m = new THREE.Mesh(this.popGeo, this.popMat);
    if (v?.hitP && v.hitPAt === this.world?.time) m.position.copy(v.hitP);
    else m.position.set(e.x + (dx / d) * r, y, e.z + (dz / d) * r);
    m.renderOrder = 4;
    const k = Math.min(1.6, 0.8 + (def.height ?? 1.8) / 4);
    m.scale.setScalar(1.5 * k);
    this.scene.add(m);
    this.pops.push({ m, t: 0, k });
    if (this.pops.length > 24) {
      const q = this.pops.shift();
      this.scene.remove(q.m);
    }
  }
  mixHex(a, b, t) {
    const ch = (x, i) => (x >> i) & 255,
      m = (i) => Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * t);
    return (m(16) << 16) | (m(8) << 8) | m(0);
  }
  setPlace(look) {
    this.look = look;
    const { hemi, sun } = this;
    hemi.color.setHex(look.hemi[0]);
    hemi.groundColor.setHex(look.hemi[1]);
    hemi.intensity = look.hemi[2] * this.ambient * POLISH_LIGHT.hemi;
    sun.color.setHex(look.sun[0]);
    placeSun(sun, this.map, look.sun[2]); // the same direction as before, stood over the map so its shadow camera sees all of it
    if (this.sunShadow?.on) this.renderer.shadowMap.needsUpdate = true;
    sun.intensity = look.sun[1] * this.ambient * POLISH_LIGHT.sun;
    RIM.color.value.setHex(this.mixHex(look.hemi[0], 0xffffff, 0.35));
    // look polish 6: the rim round every creature, the place's sky colour, weaker where the place is dark
    RIM.k.value = POLISH_LIGHT.rim[0] + (POLISH_LIGHT.rim[1] - POLISH_LIGHT.rim[0]) * Math.min(1, (look.hemi[2] * this.ambient) / 2.4);
    if (this.weaponHemi) {
      // the weapon scene's light follows the place's, from 0.35 of the old value in the darkest to the old value at the harbour's level and a little
      // over in the brightest
      const k = Math.max(0, (look.hemi[2] * this.ambient) / 2.4),
        g = gunFactor(look, this.ambient) ?? WEAPON_LIGHT.floor + (1 - WEAPON_LIGHT.floor) * Math.min(1, k) + 0.12 * Math.min(1, Math.max(0, k - 1));
      const tint = gunTint(g), // G4: in a dark place the gun's shadow side takes the place's ground colour and its key light greys
        ground = this.mixHex(0x3a2a30, look.hemi[1], 0.45),
        keyCol = this.mixHex(0xffe0b0, look.sun[0], 0.35);
      this.weaponHemi.intensity = 1.5 * g;
      this.weaponHemi.color.setHex(this.mixHex(0x9fb8d0, look.hemi[0], 0.45));
      this.weaponHemi.groundColor.setHex(tint ? this.mixHex(ground, look.hemi[1], tint.ground) : ground);
      this.weaponKey.intensity = 1.6 * g;
      this.weaponKey.color.setHex(tint ? desaturateHex(keyCol, tint.desat) : keyCol);
    }
    this.post.uniforms.uShoulder.value = look.post?.shoulder ?? 1; // the tone shoulder (a look may name its own)
    this.exposureK = look.exposure;
    this.post.setGrade(look.grade);
    this.post.uniforms.uExposure.value = 2.2 * look.exposure * (this.brightness ?? 1);
  }
  /** `held`: a list the scenery's materials are put in instead of being freed, so the next level keeps the shaders both use (takeOver) */
  dispose(held = null) {
    this.impacts?.dispose();
    const opts = { whole: true, held };
    for (const root of [this.scene, this.weaponScene]) freeTree(root, opts);
    // a sleeping creature's own rig is out of the scene, its frozen copy is not: free both
    for (const v of this.enemyViews.values()) if (!v.root.parent) freeTree(v.root, opts);
    for (const v of this.burnViews.values()) v.dispose();
    for (const m of this.shockFree) m.material.dispose();
    this.tractor?.material.dispose();
    for (const m of this.tintCache?.values() ?? []) m.dispose();
    for (const o of this.own()) o.dispose();
    this.post.dispose();
    this.ghost?.dispose();
    this.wake?.dispose();
    for (const v of [
      this.tells,
      this.hiveView,
      this.creatureFx,
      this.motors,
      this.tideView,
      this.plug,
      this.hill,
      this.chimeView,
      this.beamView,
      this.sweepView,
      this.lvl,
    ])
      v?.dispose?.();
    this.scene.clear();
    this.weaponScene.clear();
  }
}

/** what a creature's first picture depends on (GameView.take) */
const sleeperOf = (e) => [e.kind, e.variant ?? '', e.state, e.x, e.y ?? 0, e.z, e.yaw, e.hp, e.kept ? (e.kept.gun ?? 'kept') : ''].join();
const sameSleeper = (first, e) => !!e && e.state === 'idle' && first === sleeperOf(e);

/** a living hostile within 48 m and not behind the eye (cheap and generous: a false yes only costs the 16 taps) */
export function hostileAhead(w, cam) {
  const fx = -Math.sin(cam.rotation.y),
    fz = -Math.cos(cam.rotation.y);
  for (const e of w.enemies) {
    if (ENEMIES[e.kind]?.peaceful || (e.state === 'dead' && e.dead >= 1)) continue;
    const dx = e.x - cam.position.x,
      dz = e.z - cam.position.z;
    if (dx * dx + dz * dz < 48 * 48 && dx * fx + dz * fz > -3) return true;
  }
  return false;
}
