// Sim event -> list of sounds. Pure data, no WebAudio, so Node tests can verify that every gameplay event is audible.
// pos = [x, z] in world metres for positional sounds; omitted = centred (player-local).
import { PICKUPS } from '../engine/defs.js';
import { FLASH, LAW } from '../engine/podbell.js';
import { BELL_DROP } from '../render/feel.js'; // (data: when the dropped bell is drawn landing)

/** Events the sim emits that are deliberately silent (with the reason), so a new event without a sound fails the coverage test. */
export const SILENT_EVENTS = {
  pane_shot: 'the glass itself is heard (decor_break)',
  pane_break: 'the glass itself is heard (decor_break)',
  ride_over: 'shell-only: the ferry is out of reach and the results come up; the level was won long before',
  tide_turn: 'the clock of the tide starts: the great bell answers the gun in that moment, and the sea speaks for itself with its horn (tide_horn)',
  enemy_alert_idle: 'reserved',
  cinematic: 'shell-only: a map trigger named a story scene; the shell plays it (cinematics.js) and its own cues carry the sounds',
  choice: 'shell-only: a remembered choice was made (a wing of the Undercantor Halls); the shell keeps it in progress.choices and nothing is heard',
  chime_played: 'view-only: the tree has finished its phrase; its notes carry the sounds (chimes.js)',
  sweep_end: 'view-only: the Gate Warden beam goes out; the tell and the hit carry the sounds (sweep.js)',
  spore_fade: 'view-only: a spore bed stops blooming; the bloom and its warning carry the sounds (breath.js)',
  reload_done: 'the last step of the reload has just been heard: that is what says the gun is ready',
  reload_stop: 'the hands let go: what cut it short (a run, a blow, another gun) has its own sound',
  message: 'the UI plays RADIO_SOUND when the (queued) message is actually shown, not when the sim fires it',
  arc: "the lamp's lightning between the bodies it struck: the fire event carries the sound, enemy_hit the strike (in water it has one of its own, arc_wet)",
  crushed: 'what came down on it says it (hung_land), and its death has its own sound',
  shot_impact_silent: 'reserved',
  shake: 'view-only effect (camera shake): the view reads it',
  shot_marks: 'view-only: where each pellet of a volley landed (the holes); the impact event carries the sound',
  bolt: "view-only: the harpoon's streak and the bolt left in the wall; the fire event carries the sound, the impact event the strike",
  objective: 'shown as HUD text',
  open_hit: 'a blow on a Cantor that rears to sing: the hit itself carries the sound, the boss bar says OPEN',
  trigger: 'bookkeeping: what a trigger DOES makes the sound',
  exit_lock: 'bookkeeping',
  phys_respawn: 'the dev Range only: a broken prop comes back, the view just puts it there',
  pool_dry: 'view-only: a tear pool dries up; the landing carries the sound',
  drop: 'a box a creature dropped appears: the view shows it, taking it plays the ordinary pickup sound',
  beat_off: 'view-only: the Hive Cantor is dead and the beat stops; the lights and the audio engine read w.beatOff (hive.js)',
  mender_stop: "view-only: the Mender's tether lets go; mender_start carries the sound",
  saw_rev: 'the saw engine is a sustained voice now (sawvoice.js), driven from p.saw every frame: the retriggered rev is gone',
  silence: 'the audio engine cuts the score, the ambience and every sound for a held second when it reads this',
};
export const RADIO_SOUND = 'radio';

const IMPACT_OF = {
  wood: 'impact_wood',
  metal: 'impact_metal',
  earth: 'impact_soft',
  soft: 'impact_soft',
  organic: 'impact_wet',
  water: 'impact_splash',
  hollow: 'knock_hollow',
};
const WEAPON_FIRE = {
  flare: [{ id: 'flare_fire' }],
  rivet: [{ id: 'rivet_fire', gain: 0.8 }],
  scattergun: [{ id: 'scatter_fire' }],
  harpoon: [{ id: 'harpoon_fire' }, { id: 'harpoon_cycle', delay: 0.62 }],
  arc: [{ id: 'arc_fire', gain: 0.9 }],
  carbine: [
    { id: 'carbine_fire', gain: 0.85 },
    { id: 'case_drop', delay: 0.5, gain: 0.12 },
  ],
  linethrower: [{ id: 'rocket_fire' }],
  mortar: [{ id: 'mortar_fire' }],
};
/** every step of a reload (engine/clips.js) -> what is heard; `floor` = what was let go of lands that much later */
const RELOAD_SOUND = {
  scattergun: { open: 'rl_break', out: 'rl_eject', in: 'rl_shell', shut: 'rl_shut', floor: ['out', 'case_drop', 0.5] },
  flare: { open: 'rl_gate', husk: 'rl_husk', in: 'rl_flare', shut: 'rl_gate_shut', floor: ['husk', 'case_drop', 0.5] },
  rivet: { out: 'rl_drum_off', in: 'rl_drum_on', slap: 'rl_slap', crank: 'rl_crank', floor: ['out', 'rl_floor', 0.55] },
  carbine: { out: 'rl_mag_out', in: 'rl_mag_in', slap: 'rl_slap', back: 'rl_handle_back', fwd: 'rl_handle_fwd', floor: ['out', 'rl_floor', 0.5] },
  harpoon: { open: 'rl_bolt_back', in: 'rl_dart', shut: 'rl_bolt_fwd' },
  arc: { out: 'rl_cell_off', in: 'rl_cell_on', lock: 'rl_cell_lock', light: 'rl_light', floor: ['out', 'rl_floor', 0.55] },
  linethrower: { in: 'rl_rocket', ram: 'rl_ram', lock: 'rl_catch' },
  mortar: { in: 'rl_bomb', drop: 'rl_bomb_lands', lock: 'rl_catch' },
};
/** melee moves that land like a hammer (the others land like a fist) */
const HEAVY_SWING = new Set(['mallet', 'axe', 'boathook']);
const ENEMY_ALERT = {
  tollbearer: 'toll_alert',
  gaunt: 'gaunt_screech',
  bellhand: 'bell_alert',
  sexton: 'bell_alert',
  wardengraft: 'warden_roar',
  cantor: 'cantor_call',
  gill: 'gill_chirp',
  chorister: 'chorister_alert',
  graftmother: 'mother_roar',
  bulwark: 'bulwark_alert',
  weeping: 'weeping_alert',
  acolyte: 'acolyte_alert',
  grandcantor: 'grandcantor_alert',
  gatewarden: 'gatewarden_alert',
  zealot: 'zealot_alert',
  subcantor: 'subcantor_alert',
  resonant: 'resonant_alert',
  hivecantor: 'hivecantor_alert',
  rootbell: 'rootbell_alert',
  marksman: 'marksman_alert',
  mender: 'mender_alert',
};
const ENEMY_WINDUP = {
  tollbearer: 'wheeze_windup',
  gaunt: 'gaunt_lunge',
  bellhand: 'bell_charge',
  sexton: 'wheeze_windup',
  wardengraft: 'warden_roar',
  cantor: 'cantor_call',
  gill: 'gill_spit',
  chorister: 'chorister_draw',
  graftmother: 'mother_roar',
  bulwark: 'bulwark_open',
  weeping: 'weeping_alert',
  acolyte: 'acolyte_draw',
  grandcantor: 'grandcantor_draw',
  gatewarden: 'gatewarden_draw',
  zealot: 'zealot_draw',
  subcantor: 'subcantor_draw',
  resonant: 'resonant_draw',
  hivecantor: 'hivecantor_draw',
  rootbell: 'rootbell_draw',
  marksman: 'wheeze_windup',
  mender: 'wheeze_windup',
};

const at = (e) => (Number.isFinite(e.x) && Number.isFinite(e.z) ? [e.x, e.z] : undefined);

export function soundsForEvent(e) {
  switch (e.type) {
    case 'fire':
      if (e.mod === 'doublebarrel' && e.weapon === 'scattergun')
        return [{ id: 'scatter_fire' }, { id: 'scatter_fire', delay: 0.06, gain: 0.85 }, { id: 'pump', delay: 0.55 }]; // both barrels, a beat apart
      return e.weapon === 'arc' && e.charge > 0.04
        ? [{ id: 'arc_bolt', gain: 0.7 + 0.3 * e.charge }]
        : (WEAPON_FIRE[e.weapon] || WEAPON_FIRE.flare).map((s) => ({ ...s })); // a charged lamp is a different, bigger sound
    case 'charge_start':
      return [{ id: e.weapon === 'arc' ? 'arc_charge' : 'fist_charge' }];
    case 'charge_full':
      return [{ id: e.weapon === 'arc' ? 'charge_full' : 'fist_charge', gain: e.weapon === 'arc' ? 1 : 0.6 }];
    case 'swing':
      return [{ id: e.heavy || HEAVY_SWING.has(e.kind) ? 'swing_heavy' : 'swing', gain: e.kind === 'bash' ? 0.8 : 1 }];
    case 'melee_hit':
      return [
        { id: e.kind === 'heavy' || HEAVY_SWING.has(e.kind) ? 'melee_hit_heavy' : 'melee_hit', pos: at(e) },
        ...(e.riposte ? [{ id: 'parry', gain: 0.6, delay: 0.02 }] : []),
      ];
    case 'slam':
      return [{ id: 'cargo_crash', pos: at(e), gain: 0.4 }];
    case 'punish':
      return [{ id: 'parry', pos: at(e), gain: 0.5 }];
    case 'parry':
      return [{ id: 'parry' }];
    case 'guard_up':
      return [{ id: 'guard_up' }];
    case 'block':
      return [{ id: 'block' }];
    case 'guard_break':
      return [{ id: 'guard_break' }];
    case 'snipe_tell':
      return [{ id: 'snipe_tell', pos: at(e) }]; // the Marksman's line of light
    case 'snipe_shot':
      return [{ id: 'snipe_shot', pos: [e.x0, e.z0] }];
    case 'mender_start':
      return [{ id: 'mender_hum', pos: at(e), gain: 0.8 }];
    case 'burn':
      return [{ id: e.frost ? 'chill_crack' : 'burn_start', pos: at(e) }];
    case 'load_cycle':
      return [{ id: 'load_click', gain: 0.7 }]; // ammunition loads: the key that turns the gun to its next load
    case 'load_none':
      return [{ id: 'dry_click', gain: 0.5 }];
    case 'load_empty':
      return [{ id: 'load_click', gain: 0.45 }];
    case 'load_hit':
      return [{ id: e.fx === 'ignite' ? 'ignite_hiss' : e.fx === 'chill' ? 'chill_crack' : 'quench_hiss', pos: at(e), gain: 0.8 }];
    case 'pin':
      return [{ id: 'pin_thunk', pos: at(e) }];
    case 'dry':
      return [{ id: 'dry_click' }];
    case 'reload_start':
      return [{ id: 'rl_cloth' }];
    case 'reload_step': {
      const R = RELOAD_SOUND[e.gun],
        gain = e.v === 1 ? 0.95 : 0.8; // (a hard one is heard to be hard)
      if (!R?.[e.step]) return [];
      return R.floor?.[0] === e.step
        ? [
            { id: R[e.step], gain },
            { id: R.floor[1], delay: R.floor[2], gain: 0.45 },
          ]
        : [{ id: R[e.step], gain }];
    }
    case 'weapon_switch':
      return [{ id: 'weapon_switch' }];
    case 'explode':
      return [{ id: (e.r ?? 0) > 4 ? 'rocket_boom' : 'flare_boom', pos: at(e) }];
    case 'headshot':
      return [{ id: 'head_tick', pos: at(e) }];
    case 'grav_grab':
      return [{ id: 'grav_grab' }];
    case 'grav_drop':
      return [{ id: 'grav_drop', gain: 0.8 }];
    case 'grav_throw':
      return [{ id: 'grav_throw' }];
    case 'grav_punt':
      return [{ id: 'grav_punt', gain: e.hit ? 1 : 0.55 }];
    case 'grav_punt_prop':
      return [{ id: 'grav_throw', gain: 0.6, pos: at(e) }];
    case 'grav_catch':
      return [{ id: 'grav_catch', pos: at(e) }];
    case 'shot_reflect':
      return [{ id: 'shot_reflect', pos: at(e) }];
    case 'shove_impact':
      return [{ id: 'shove_impact', pos: at(e) }];
    case 'phys_hit':
      return [{ id: 'phys_hit', pos: at(e) }];
    case 'prop_hurt':
      if (e.kind === 'ice') return [{ id: 'ice_crack', pos: at(e), gain: 0.8 }];
      return e.how === 'shot' ? [] : [{ id: 'phys_hit', pos: at(e), gain: 0.8 }]; // (a shot that hits wood already says so)
    case 'prop_break':
      if (e.kind === 'ice') return [{ id: 'ice_burst', pos: at(e) }];
      if (e.kind === 'fishbox') return [{ id: 'crate_burst', pos: at(e) }, { id: 'side_thud', pos: at(e), gain: 0.5, delay: 0.06 }]; // prettier-ignore
      return [{ id: e.kind === 'sack' ? 'impact_soft' : e.kind === 'barrel' ? 'cask_burst' : 'crate_burst', pos: at(e) }];
    case 'motor_hit':
      return ['blast', 'chain'].includes(e.how) ? [] : [{ id: 'lot_clank', pos: at(e), gain: 0.6 }];
    case 'motor_blow': // (the burst says itself: this is the iron coming down again)
      return [{ id: 'lot_crash', pos: at(e), gain: 0.9, delay: 0.75 }];
    case 'motor_lit':
    case 'prop_lit':
      return [{ id: 'tar_fizz', pos: at(e) }];
    case 'hung_hurt':
      return [{ id: 'phys_hit', pos: at(e), gain: 0.9 }];
    case 'hung_cut':
      if (e.kind === 'drums') return [{ id: 'cargo_crash', pos: at(e), gain: 0.8 }]; // off its wall
      if (e.kind === 'stack') return [{ id: 'creak', pos: at(e), gain: 1.4 }, { id: 'phys_hit', pos: at(e), gain: 0.8 }]; // prettier-ignore
      if (e.kind === 'cases') return [{ id: 'creak', pos: at(e), gain: 1.1 }, { id: 'phys_hit', pos: at(e) }]; // prettier-ignore
      if (e.kind === 'casks') return [{ id: 'wire_snap', pos: at(e), gain: 0.8 }, { id: 'drum_boom', pos: at(e), gain: 0.55 }]; // prettier-ignore
      return [{ id: 'wire_snap', pos: at(e), gain: e.kind === 'cargo' || e.kind === 'bones' ? 1 : 0.5 }];
    case 'drums_bounce':
      return [{ id: 'drum_boom', pos: at(e) }];
    case 'hung_land':
      if (e.key === 'bones:bell')
        return [
          { id: 'bell_dead', pos: at(e) },
          { id: 'cargo_crash', pos: at(e), gain: 0.6 },
        ]; // (a bell falls once)
      return [{ id: ['cargo', 'drums', 'stack', 'casks', 'cases', 'bones'].includes(e.kind) ? 'cargo_crash' : 'glass_burst', pos: at(e) }];
    // the lamp's lightning: the fire event carries its sound; in water it is another thing altogether
    case 'arc':
      return e.wet?.length ? [{ id: 'arc_wet', pos: e.wet[0] }] : [];
    case 'plug_pull':
      return [{ id: 'plug_pull', pos: at(e), gain: 1.2 }];
    case 'plug_dry':
      return [{ id: 'plug_dry', pos: at(e), gain: 1.1 }];
    // the machine of the fish market (nets.js, fishrail.js, sluice.js, lotclock.js)
    case 'thaw':
      return [{ id: 'thaw_gasp', pos: at(e), delay: 0.25 }];
    case 'net_cut':
      return [{ id: 'wire_snap', pos: at(e), gain: 0.5 }, { id: 'net_fall', pos: at(e), delay: 0.05 }]; // prettier-ignore
    case 'net_land':
      return [{ id: 'net_land', pos: at(e) }];
    case 'side_hit':
      return [{ id: 'side_slap', pos: at(e) }];
    case 'side_cut':
      return [{ id: 'side_slap', pos: at(e) }, { id: 'side_off', pos: at(e), delay: 0.03 }]; // prettier-ignore
    case 'side_land':
      return [{ id: 'side_thud', pos: at(e) }];
    case 'shop_open':
      return [{ id: 'wire_snap', pos: at(e), gain: 0.4 }, { id: 'shutter_up', pos: at(e), delay: 0.1 }]; // prettier-ignore
    case 'sluice_open':
      return [{ id: 'sluice_roar', pos: at(e), gain: 1.1 }];
    case 'sluice_empty':
      return [{ id: 'sluice_dry', pos: at(e) }];
    case 'sluice_full':
      return [{ id: 'sluice_ready', pos: at(e) }];
    case 'flap':
      return [{ id: 'flap_bang', pos: at(e) }];
    case 'ship_wakes':
      return [
        { id: 'lot_crash', gain: 0.7 },
        { id: 'ship_horn', gain: 0.9, delay: 1.1 },
      ]; // (the chain goes, and she answers)
    // the house without current (level 7, engine/wings.js)
    case 'wing_on':
      return [{ id: e.glare === undefined ? 'wing_on' : 'glare' }];
    case 'water_live':
      return [{ id: 'breaker_out' }, { id: 'jolt', gain: 0.8, delay: 0.05 }]; // prettier-ignore
    case 'water_dead':
      return [{ id: 'breaker_out' }];
    case 'jolt':
      return [{ id: 'jolt', pos: at(e) }];
    case 'tide_horn':
      return [{ id: 'ship_horn', gain: 1.1 }]; // (from everywhere: it is for whoever is down there, wherever that is)
    case 'swept':
      return e.you ? [{ id: 'swept' }] : [{ id: 'swept', pos: at(e), gain: 0.8 }];
    case 'washed_up':
      return [{ id: 'washed_up' }];
    case 'lot_bell':
      return [{ id: 'lot_bell', pos: at(e) }];
    case 'lot_dull':
      return [{ id: 'lot_dull', pos: at(e) }];
    case 'lot_clank':
      return [{ id: 'lot_clank', pos: at(e) }];
    case 'lot_chain':
      return [{ id: 'wire_snap', pos: at(e), gain: 0.7 }, { id: 'lot_groan', pos: at(e) }]; // prettier-ignore
    case 'lot_cut':
      return [{ id: 'wire_snap', pos: at(e), gain: 0.9 }];
    case 'lot_land':
      return [{ id: 'lot_crash', pos: at(e), gain: 1.1 }];
    case 'lot_sold':
      return [{ id: 'lot_sold', pos: at(e) }];
    case 'door_unsold':
      return [{ id: 'door_locked', pos: at(e) }, { id: 'lot_tock', pos: at(e), delay: 0.28 }]; // prettier-ignore
    case 'boat_sink':
      return [{ id: 'hull_sink', pos: at(e) }];
    case 'decor_break': // (the view's own word: what only it knows of has broken, render/decor.js)
      if (!e.gone) return [{ id: e.kick ? 'impact_soft' : 'phys_hit', pos: at(e), gain: e.kick ? 0.3 : 0.7 }];
      return [
        {
          id:
            {
              lamp: 'glass_burst',
              pane: 'glass_burst',
              clock: 'glass_burst',
              ring: 'impact_soft',
              coil: 'impact_soft',
              litter: 'impact_soft',
              counter: 'phys_break',
              notice: 'impact_soft',
              coat: 'impact_soft',
              bunting: 'impact_soft',
              tube: 'phys_break',
              bell: 'small_bell',
            }[e.kind] ?? 'crate_burst',
          pos: at(e),
        },
      ];
    case 'phys_break':
      return [{ id: 'phys_break', pos: at(e) }];
    case 'saw_start':
      return [{ id: 'saw_start' }];
    case 'saw_stop':
      return [{ id: 'saw_stop' }];
    case 'saw_hit':
      return [{ id: 'saw_hit', pos: at(e), gain: 0.7 }];
    case 'saw_kick':
      return [{ id: 'saw_kick', pos: at(e) }];
    case 'saw_stall':
      return [{ id: 'saw_stall' }];
    case 'saw_restart':
      return [{ id: 'saw_restart' }];
    case 'impact':
      return [{ id: IMPACT_OF[e.surface] ?? 'impact', pos: at(e), gain: 0.6 }];
    case 'hurt':
      return [{ id: 'hurt', gain: Math.min(1, 0.5 + (e.amount || 10) / 30) }];
    case 'player_died':
      return [{ id: 'player_die' }];
    case 'pickup': {
      const t = PICKUPS[e.kind]?.type;
      return [
        { id: t === 'health' ? 'pickup_health' : t === 'ammo' ? 'pickup_ammo' : t === 'armor' ? 'pickup_armor' : t === 'key' ? 'pickup_key' : 'pickup_ammo' },
      ];
    }
    case 'weapon_pickup':
      return [{ id: 'pickup_ammo' }, { id: 'pump', delay: 0.15 }];
    case 'door_open':
      // a breathing gate sighs all the time: quieter than a door somebody opened
      if (e.by === 'fire') return [{ id: 'quench_hiss', pos: at(e), gain: 0.7 }, { id: 'door_open', pos: at(e), delay: 0.3 }]; // prettier-ignore
      if (e.cracked) return [{ id: 'wall_fall', pos: at(e) }];
      return [{ id: e.breath ? 'gate_in' : 'door_open', pos: at(e), ...(e.breath ? { gain: 0.6 } : {}) }];
    case 'door_close':
      return [{ id: e.breath ? 'gate_out' : 'door_close', pos: at(e), ...(e.breath ? { gain: 0.6 } : {}) }];
    case 'door_breath':
      return [{ id: 'door_locked', pos: at(e), gain: 0.5 }];
    case 'door_listen':
      return [{ id: 'door_locked', pos: at(e), gain: 0.6 }];
    case 'spore_warn':
      return [{ id: 'spore_swell', pos: at(e), gain: 0.8 }];
    case 'spore_bloom':
      return [{ id: 'spore_puff', pos: at(e) }];
    case 'door_locked':
      return [{ id: 'door_locked', pos: at(e) }];
    case 'secret':
      return [{ id: 'secret' }];
    case 'enemy_alert':
      return [{ id: ENEMY_ALERT[e.kind] || 'toll_alert', pos: at(e) }];
    case 'enemy_windup':
      return [{ id: ENEMY_WINDUP[e.kind] || 'wheeze_windup', pos: at(e) }];
    case 'enemy_lunge':
      return [e.kind === 'tollbearer' ? { id: 'toll_alert', pos: at(e), gain: 1.2 } : { id: 'gaunt_lunge', pos: at(e) }]; // (at a window: he groans, the glass says the rest)
    case 'enemy_dodge':
      return [
        { id: 'step_outdoor', pos: at(e), gain: 1.3 },
        { id: 'step_outdoor', pos: at(e), delay: 0.12 },
      ]; // the scuff of a dash out of your sights
    case 'enemy_lurch':
      return [{ id: ENEMY_ALERT[e.kind] || 'toll_alert', pos: at(e), gain: 1.2 }]; // the groan before a Tollbearer surges
    case 'enemy_cower':
      return [{ id: ENEMY_ALERT[e.kind] || 'toll_alert', pos: at(e), gain: 0.7 }]; // a hurt creature's cry as it turns and runs
    case 'enemy_call_windup':
      return [{ id: 'bell_charge', pos: at(e) }]; // a Bellhand lifts its bell to ring for help...
    case 'enemy_call':
      return [
        { id: 'bell_alert', pos: at(e), gain: 1.4 },
        { id: 'bell_alert', pos: at(e), gain: 0.9, delay: 0.35 },
      ]; // ...and rings it, twice
    case 'enemy_strike':
      return [{ id: 'strike', pos: at(e) }];
    case 'armor_hit':
      return [{ id: 'armor_ping', pos: at(e), gain: 0.7 }];
    case 'shield_hit':
      return [{ id: 'shield_ping', pos: at(e), gain: 0.6 }];
    case 'fork_struck':
      return [
        { id: 'chime_1', pos: at(e), gain: 1.1 },
        { id: 'chime_3', pos: at(e), gain: 0.8, delay: 0.12 },
      ]; // the Sub-Cantor's lost note, struck on a fork (a fifth, the tree's own chimes)
    // the tower (choir.js, synth_tower.js): the root he hangs by is cut, his bands let go and stand on the floor, he lands; a bell breaks; a root comes out of him; he calls
    case 'choir_cut':
      return [{ id: 'root_cut', pos: at(e) }];
    case 'choir_band':
      return [{ id: 'band_off', pos: at(e) }];
    case 'choir_down':
      return [{ id: 'he_lands', pos: at(e) }];
    case 'choir_bell':
      return [{ id: 'bell_dead', pos: at(e) }];
    case 'choir_torn':
      return [{ id: 'root_torn', pos: at(e) }];
    case 'choir_call':
      return [{ id: 'iron_wrench', pos: at(e) }];
    case 'song_broken':
      return [{ id: 'node_sever', pos: at(e), gain: 1.2 }]; // the Cantor's song breaks off
    case 'node_severed':
      return e.kind === 'vat' ? [] : [{ id: 'node_sever', pos: at(e) }]; // a vat bursts (enemy_died) instead of ringing off
    case 'warden_crash':
      return [{ id: 'warden_crash', pos: at(e) }, ...(e.kind ? [{ id: 'bell_strike', pos: at(e), gain: 0.7 }] : [])]; // (it is a bell that hits the wall)
    case 'heavy_crack':
      return [
        { id: 'armor_ping', pos: at(e), gain: 1.6 },
        { id: 'bulwark_open', pos: at(e), gain: 1.2 },
      ];
    case 'pod_clank':
      return [{ id: 'armor_ping', pos: at(e) }];
    case 'sexton_channel':
      return [{ id: 'sexton_channel', pos: at(e) }];
    case 'enemy_revived':
      return [{ id: 'revive', pos: at(e) }];
    case 'pulse':
      return [{ id: 'tone_pulse', pos: at(e) }];
    case 'pulse_hit':
      return [{ id: 'pulse_hit' }];
    case 'pulse_back':
      return [{ id: 'pulse_back', pos: at(e) }]; // the Sub-Cantor's ring turns at the wall and comes home
    case 'switch':
      return [{ id: 'switch_click', pos: at(e) }];
    case 'switch_dead':
      return [{ id: 'switch_dead', pos: at(e) }];
    case 'dry_feed':
      return [{ id: 'switch_click', gain: 0.8 }];
    case 'switch_need':
      return [{ id: 'switch_dead', pos: at(e) }];
    case 'lights':
      return [
        { id: 'lift_thunk', gain: 0.9 },
        { id: 'gate_unlock', delay: 0.15 },
      ];
    case 'form':
      return [{ id: 'ui_stamp', gain: 0.9 }, ...(e.have === e.of ? [{ id: 'gate_unlock', delay: 0.5 }] : [])]; // (read, stamped, filed: forms.js)
    case 'door_remote':
      return [{ id: 'door_locked', pos: at(e), gain: 0.7 }];
    case 'sector_start':
      return [{ id: 'lift_rumble', pos: at(e) }];
    case 'sector_stop':
      return [{ id: 'lift_thunk', pos: at(e) }];
    case 'car_depart':
      return [{ id: 'lift_rumble', pos: at(e) }]; // a car pulls out / comes to rest: the sound of a lift
    case 'car_arrive':
      return [{ id: 'lift_thunk', pos: at(e) }];
    case 'load_warn':
      return [{ id: 'load_creak', pos: at(e) }];
    case 'load_land':
      return [{ id: 'load_crash', pos: at(e) }];
    case 'vent_launch':
      return [{ id: 'vent_launch', pos: at(e) }];
    case 'jump':
      return [{ id: 'hop' }];
    case 'slide':
      return [{ id: 'slide_scrape' }];
    case 'air_land':
      return [{ id: 'air_land', gain: Math.min(1, 0.4 + (e.speed ?? 0) * 0.12) }];
    case 'void_fall':
      return [{ id: 'void_fall' }];
    case 'mirror_turn':
      return [{ id: 'mirror_turn', pos: at(e) }]; // the Mirror Array
    case 'receiver_lit':
      return [{ id: 'receiver_lit', pos: at(e) }];
    case 'receiver_dark':
      return [{ id: 'receiver_dark', pos: at(e), gain: 0.6 }];
    case 'door_cycling':
      return [{ id: 'door_locked', pos: at(e), gain: 0.7 }]; // airlocks and vacuum
    case 'sweep_tell':
      return [{ id: 'sweep_tell', pos: at(e) }]; // the Gate Warden's sweep
    case 'sweep_hit':
      return [{ id: 'sweep_hit', pos: at(e), gain: 0.9 }];
    case 'seal_shatter':
      return [{ id: 'seal_shatter', pos: at(e) }];
    case 'vacuum_enter':
      return [{ id: 'vacuum_rush' }];
    case 'vacuum_leave':
      return [{ id: 'air_return' }];
    case 'wade':
      return e.kind === 's' || e.kind === 'd' ? [] : [{ id: 'splash' }]; // a spore bed is not water
    case 'alarm':
      return [{ id: 'alarm_bell' }];
    case 'enemy_spawn':
      return e.brood ? [] : [{ id: e.kind === 'gill' ? 'mother_hatch' : ENEMY_ALERT[e.kind] || 'toll_alert', pos: at(e), gain: 0.8 }];
    case 'exit_unlock':
      return [{ id: 'gate_unlock' }];
    case 'exit_locked':
      return [{ id: 'door_locked', pos: at(e), gain: 0.8 }];
    case 'enemy_shot':
      return [
        {
          id:
            e.kind === 'gill'
              ? 'gill_spit'
              : e.kind === 'chorister'
                ? 'chorister_note'
                : e.kind === 'graftmother'
                  ? 'mother_spit'
                  : e.kind === 'grandcantor'
                    ? 'horn_blast'
                    : 'toll_shot',
          pos: at(e),
        },
      ];
    case 'suppress':
      return [{ id: 'shot_whiz', pos: at(e), gain: 0.8 }];
    case 'graft':
      return [{ id: 'graft_hit', gain: 0.9 }];
    case 'chime_note':
      return [{ id: 'chime_' + (e.note | 0), pos: at(e), gain: e.who === 'tree' ? 0.7 : 1 }]; // the five notes
    case 'chime_seq':
      return [{ id: 'chime_ok', gain: 0.9 }];
    case 'chime_play':
      return [{ id: 'chime_play', pos: at(e), gain: 0.8 }];
    case 'lamp':
      return [{ id: e.on ? 'lamp_on' : 'lamp_off', gain: 0.8 }]; // the hand lantern
    case 'lamp_out':
      return [{ id: 'lamp_out', gain: 0.9 }];
    case 'lamp_dry':
      return [{ id: 'lamp_dry', gain: 0.7 }]; // a Zealot's lance landed and the graft took
    case 'shell_on':
      return [{ id: 'shell_on', pos: at(e), gain: 0.8 }];
    case 'shell_hit':
      return [{ id: 'shell_hit', pos: at(e) }];
    case 'shell_break':
      return e.all && !e.first ? [] : [{ id: 'shell_break', pos: at(e), gain: e.all ? 1.4 : 1 }]; // (all of a Mender's at once: one sound)
    case 'ward_hit':
      return [{ id: 'ward_ping', pos: at(e), gain: 0.5 }];
    case 'brood_swell':
      return [{ id: 'brood_swell', pos: at(e) }];
    case 'brood_birth':
      return [{ id: 'brood_birth', pos: at(e) }];
    case 'vat_swell':
      return [{ id: 'vat_swell', pos: at(e) }];
    case 'vat_birth':
      return [{ id: 'vat_birth', pos: at(e) }];
    case 'tear_windup':
      return [{ id: 'tear_windup', pos: at(e) }];
    case 'tear_lob':
      return [{ id: 'tear_lob', pos: at(e) }];
    case 'tear_land':
      return [{ id: 'tear_land', pos: at(e) }];
    case 'shot_impact':
      return [{ id: 'shot_impact', pos: at(e), gain: 0.7 }];
    case 'enemy_hit':
      return [{ id: 'enemy_hit', pos: at(e) }];
    case 'dmg':
      // the blow landed: a tick that does not fade with distance (the setting turns it off)
      return [e.killed ? { id: 'kill_tick', gain: 0.9 } : { id: 'hit_tick', gain: Math.min(1, 0.35 + (e.amount ?? 0) / 50) }];
    case 'resonant_ring':
      return [{ id: 'resonant_ring', pos: at(e), gain: 0.55 }]; // the Resonant's chord on the beat
    case 'bell_strike':
      return [{ id: 'bell_strike', pos: at(e) }]; // the Root Bell's clapper strikes (the end of a swing, the Last Note)
    case 'bell_slam':
      return [{ id: 'bell_slam', pos: at(e) }];
    case 'bell_crush':
      return [{ id: 'bell_crush', pos: at(e) }];
    case 'bell_fall':
      return [{ id: 'bell_fall', pos: at(e) }];
    case 'bell_last':
      return [{ id: 'bell_last', pos: at(e) }];
    case 'spike_warn':
      return [{ id: 'spike_warn', pos: at(e), gain: 0.8 }];
    case 'spike_strike':
      return [{ id: 'spike_strike', pos: at(e) }];
    // Marrow Quay's bell (bells.js): it is the whole sky, so it is heard centred and never fades with distance
    case 'bell_toll':
      return [
        { id: 'great_toll', gain: 0.8 },
        { id: 'bell_shiver', gain: 0.5, delay: 0.9 }, // the panes and chains it passes, under it
      ];
    case 'bell_clank':
      return [{ id: 'great_clank' }]; // a shot off it: with the toll on top when it answers
    case 'bell_beat':
      return e.pods === 0 ? [] : [{ id: 'great_toll', gain: 0.6 }]; // pods are opening: the same bell as when it rings, and one that is heard in a fight
    case 'cue':
      return [{ id: e.name ?? 'bell_strike' }]; // a map's `{ sound: name }` action (script.js)
    case 'tremor':
      return [{ id: 'tremor_rumble', gain: Math.min(1, 0.4 + (e.amount ?? 1) * 0.3) }];
    case 'resonator_ring':
      return [{ id: 'resonator_ring', pos: at(e) }]; // a standing fork rings
    case 'folk_fear':
      return [{ id: 'folk_fear', pos: at(e), gain: 0.9 }]; // a Vael civilian startled
    case 'innocent':
      return [{ id: 'innocent_toll', delay: 0.5 }]; // and the count of the one who was never an enemy
    case 'pod_stir':
      return [{ id: 'pod_stir', pos: at(e) }, ...(e.look === 'amber' ? [{ id: 'pod_hum', pos: at(e) }] : [])];
    case 'gull_shot':
      return [{ id: 'gull_shot', pos: at(e) }]; // (and this one too)
    case 'gull_cry':
      return [{ id: 'gull_cry', pos: at(e), gain: 0.7 }]; // (the view's own word, harbourlife.js)
    case 'ferry_adrift':
      return [{ id: 'lines_part' }]; // under your feet: heard centred
    case 'freight_up':
      return [
        { id: 'pod_stir', gain: 1 },
        { id: 'lines_part', delay: 1.2, gain: 0.8 },
      ]; // it shuts round you: heard centred
    case 'line_freed':
      return [{ id: 'sky_pop', pos: at(e) }];
    case 'freight_cut':
      return [{ id: 'lines_part' }];
    case 'pod_hurl':
      return [{ id: 'pod_hurl', gain: 0.75 }]; // a long way up, for the whole harbour
    case 'pod_land':
      return [{ id: 'pod_land', pos: at(e) }];
    case 'sky_pop':
      return [{ id: 'sky_pop', pos: at(e) }];
    // a room's light runs together into the key, and goes off: you are standing in it, so it is heard centred
    case 'room_charge':
      return [{ id: 'room_charge', dur: FLASH.charge * LAW.beat }];
    case 'room_flash':
      return [{ id: 'room_flash' }];
    case 'pod_burst':
      return [{ id: 'pod_burst', pos: at(e) }, ...(e.look === 'heavy' ? [{ id: 'bell_strike', pos: at(e) }] : [])];
    case 'kept_rise':
      return [{ id: 'kept_rise' }]; // your own body is out: heard centred, it is about you
    // the hill (level 5): a street lamp takes, and a moment later somebody far below answers it, each a step higher than the one before
    case 'lamp_lit':
      return [
        { id: 'lamp_catch', pos: at(e) },
        { id: 'far_window', delay: 1.1, n: e.n },
      ];
    case 'beacon_lit':
      return [{ id: 'beacon_roar', lamps: e.lamps }];
    // the pod that carries you up it (engine/lift.js)
    case 'lift_open':
      return [{ id: 'pod_burst', pos: at(e) }];
    case 'lift_shiver':
      return [{ id: 'pod_stir', pos: at(e) }];
    case 'lift_up':
      return [{ id: 'pod_stir', gain: 1 }, { id: 'pod_hurl', gain: 0.5 }]; // prettier-ignore
    case 'lift_cut':
      return [{ id: 'lines_part', gain: 0.9 }];
    case 'fell':
      return [
        { id: 'body_land', pos: at(e), k: Math.min(1, e.h / 12), big: !!e.big },
        ...(e.killed && BELL_DROP.joint[e.kind]?.[2] !== 'silent' ? [{ id: 'bell_drop', pos: at(e), delay: 0.12, kind: e.kind }] : []),
      ];
    case 'kept_fell':
      return [{ id: 'kept_fell', pos: at(e) }];
    case 'enemy_died':
      if (e.kept) return [{ id: 'ringer_die', pos: at(e) }]; // it carries no bell
      if (BELL_DROP.joint[e.kind] && !BELL_DROP.joint[e.kind][2])
        return [
          { id: 'ringer_die', pos: at(e) },
          { id: 'bell_drop', pos: at(e), delay: BELL_DROP.land, kind: e.kind },
        ];
      return [
        {
          id:
            e.kind === 'vaelfolk'
              ? 'folk_die'
              : e.kind === 'gill'
                ? 'gill_die'
                : e.kind === 'chorister'
                  ? 'chorister_die'
                  : e.kind === 'graftmother'
                    ? 'mother_die'
                    : e.kind === 'bulwark'
                      ? 'bulwark_die'
                      : e.kind === 'weeping'
                        ? 'weeping_die'
                        : e.kind === 'acolyte'
                          ? 'acolyte_die'
                          : e.kind === 'vat'
                            ? 'vat_burst'
                            : e.kind === 'reed'
                              ? 'reed_die'
                              : e.kind === 'grandcantor'
                                ? 'grandcantor_die'
                                : e.kind === 'gatewarden'
                                  ? 'gatewarden_die'
                                  : e.kind === 'zealot'
                                    ? 'zealot_die'
                                    : e.kind === 'subcantor'
                                      ? 'subcantor_die'
                                      : e.kind === 'resonant'
                                        ? 'resonant_die'
                                        : e.kind === 'hivecantor'
                                          ? 'hivecantor_die'
                                          : e.kind === 'rootbell'
                                            ? 'rootbell_die'
                                            : e.kind === 'marksman'
                                              ? 'marksman_die'
                                              : e.kind === 'mender'
                                                ? 'mender_die'
                                                : e.kind === 'rootanchor'
                                                  ? 'anchor_die'
                                                  : e.kind === 'seal'
                                                    ? 'seal_die'
                                                    : 'enemy_die',
          pos: at(e),
        },
      ];
    case 'level_complete':
      return [{ id: 'level_complete' }];
    default:
      return [];
  }
}

/** stereo placement helper (also used by tests): -1 = hard left, +1 = hard right, for a listener at (lx, lz) facing yaw */
export function panFor(lx, lz, yaw, x, z) {
  const dx = x - lx,
    dz = z - lz,
    d = Math.hypot(dx, dz) || 1;
  const rx = Math.cos(yaw),
    rz = -Math.sin(yaw); // listener's right vector (matches the sim's convention)
  return (dx * rx + dz * rz) / d;
}
