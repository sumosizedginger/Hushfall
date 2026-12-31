// SOUND CAPTIONS: the sounds that matter, as words on the screen, with where they came from. Off by default (settings.captions). Pure: no DOM, no
// sim; it reads drained events, the way the audio layer does.
// Every event the audio layer handles (src/audio/events.js) is either captioned here or listed in NO_CAPTION with the reason, so a new event cannot
// slip by (tests/captions.test.js reads events.js and checks).
import { ENEMIES } from '../engine/defs.js';

const name = (k) => ENEMIES[k]?.name ?? 'Something';
const T = (text, o = {}) => ({ text, ...o });

/** event type -> { text (string or (e) => string), danger (a threat to the player: kept longest and never dropped), where (add a direction) } */
export const CAPTIONS = {
  // threats
  enemy_windup: T((e) => `${name(e.kind)} winds up`, { danger: true, where: true }),
  enemy_lunge: T((e) => `${name(e.kind)} ${e.kind === 'tollbearer' ? 'climbs through the window' : 'lunges'}`, { danger: true, where: true }),
  enemy_lurch: T((e) => `${name(e.kind)} groans and surges`, { danger: true, where: true }),
  enemy_call_windup: T((e) => `${name(e.kind)} lifts its bell`, { danger: true, where: true }),
  enemy_call: T((e) => `${name(e.kind)} rings for help`, { where: true }),
  pod_stir: T('A pod is moving', { danger: true, where: true }),
  gull_cry: T('Gulls take off', { where: true }),
  gull_shot: T('A gull comes down', { where: true }),
  ferry_adrift: T('The mooring lines part: the ferry is adrift', { danger: true }),
  freight_up: T('A pod shuts round you', { danger: true }),
  line_freed: T('A pod of the line splits: somebody is loose', { where: true }),
  freight_cut: T('Your own cord parts'),
  pod_hurl: T('The great bell throws a pod', { danger: true }),
  pod_land: T('A pod lands and splits', { danger: true, where: true }),
  sky_pop: T('A pod bursts in the air', { where: true }),
  room_charge: T((e) => `The room draws its light in: ${e.pods > 1 ? 'every pod in it shakes' : 'a pod shakes'}`, { danger: true }),
  room_flash: T('The light goes off: they all open', { danger: true }),
  pod_burst: T('A pod splits open', { danger: true, where: true }),
  enemy_dodge: T((e) => `${name(e.kind)} dodges`, { where: true }),
  enemy_cower: T((e) => `${name(e.kind)} cries out and runs`, { where: true }),
  enemy_strike: T((e) => `${name(e.kind)} strikes`, { danger: true, where: true }),
  enemy_shot: T((e) => `${name(e.kind)} fires`, { danger: true, where: true }),
  suppress: T('A round goes past you', { danger: true, where: true }),
  snipe_tell: T((e) => (e.sport ? 'A line of light follows a fish' : 'A line of light finds you: move when it stops'), { danger: true, where: true }),
  snipe_shot: T((e) => (e.sport ? 'Somebody up there is shooting fish' : 'The Marksman fires'), { danger: true, where: true }),
  tear_windup: T('The Weeping Mother lobs a tear', { danger: true, where: true }),
  tear_land: T('A tear lands: a pool spreads', { where: true }),
  pulse: T('A ring of sound goes out: take cover', { danger: true, where: true }),
  pulse_back: T('The ring comes back off the wall', { danger: true }),
  resonant_ring: T('A Resonant sends out a ring', { danger: true, where: true }),
  resonator_ring: T('A fork rings: sleepers wake', { where: true }),
  spike_warn: T('Spikes are about to rise', { danger: true, where: true }),
  spike_strike: T('Spikes strike', { where: true }),
  bell_toll: T((e) => (e.pods ? 'The great bell rings: pods stir' : 'The great bell rings'), { danger: true }),
  bell_clank: T('Your shot clanks off the great bell'),
  bell_beat: T((e) => (e.n <= 3 && e.pods ? 'The bell tolls: pods glow, shake, and open' : null)), // (three times, then the player knows)
  kept_rise: T('Your own body steps out of a pod', { danger: true, where: true }),
  lamp_lit: T('A street lamp catches fire. Far off, a window lights'),
  beacon_lit: T('The beacon burns'),
  lift_open: T('A pod opens and waits', { where: true }),
  lift_shiver: T('The pod over you shivers', { danger: true }),
  lift_up: T('It has you'),
  lift_cut: T('It lets go'),
  fell: T('A body hits the ground', { where: true }),
  kept_fell: T('What was left of you lies still', { where: true }),
  bell_strike: T('The clapper strikes: a ring crosses the floor', { danger: true }),
  bell_slam: T('The clapper slams the floor', { danger: true }),
  bell_crush: T('The clapper crushes: move out from under it', { danger: true }),
  bell_fall: T('The chain gives way: the clapper falls'),
  bell_last: T('The Last Note: the floor rolls', { danger: true }),
  load_warn: T('Freight is about to fall (orange light)', { danger: true, where: true }),
  load_land: T('Freight lands', { where: true }),
  sweep_tell: T("The Gate Warden's eye opens: a beam follows", { danger: true, where: true }),
  sweep_hit: T('The beam burns you', { danger: true }),
  spore_warn: T('A spore bed is about to bloom', { danger: true, where: true }),
  spore_bloom: T('A spore bed blooms', { where: true }),
  sexton_channel: T('A Sexton raises the dead', { danger: true, where: true }),
  enemy_revived: T('Something gets up again', { where: true }),
  vat_swell: T('A vat swells: it is about to hatch something', { where: true }),
  vat_birth: T('A vat drops a creature', { where: true }),
  brood_swell: T('A sac swells', { where: true }),
  brood_birth: T('A creature drops from a sac', { where: true }),
  warden_crash: T((e) => (e.kind ? 'It hits the wall: the bell is stuck up. Shoot' : 'The Warden-Graft crashes into stone: it is stunned'), { where: true }),
  heavy_crack: T('The bell on it cracks', { where: true }),
  pod_clank: T('Your shot rings off iron: this pod has a lock'),
  explode: T('An explosion', { where: true }),
  tremor: T('The ground shakes'),
  vacuum_enter: T('The air is leaving', { danger: true }),
  vacuum_leave: T('Air again'),
  // alerts and the world
  enemy_alert: T((e) => `${name(e.kind)} has noticed you`, { where: true }),
  alarm: T('An alarm bell rings: everything is awake', { danger: true }),
  mender_start: T('A Mender begins to mend', { where: true }),
  shell_on: T('A Mender puts a shell on one of them', { where: true }),
  shell_break: T((e) => (e.all ? 'Every shell breaks' : 'A shell breaks'), { where: true }),
  node_severed: T('A node breaks', { where: true }),
  fork_struck: T('A fork rings its note: the conductor stops to listen', { where: true }),
  song_broken: T('The song breaks off', { where: true }),
  choir_cut: T('The root is cut', { where: true }),
  choir_band: T('One of his bands crashes down', { where: true }),
  choir_down: T('He falls', { where: true }),
  choir_call: T('Iron tears open, all round the floor', { where: true }),
  choir_torn: T('A root tears out of him', { where: true }),
  seal_shatter: T('A seal shatters', { where: true }),
  prop_lit: T('Burning tar hisses', { where: true, danger: true }),
  motor_lit: T('A fuel tank hisses', { where: true, danger: true }),
  motor_blow: T('A motor car blows up', { where: true }),
  hung_cut: T(
    (e) =>
      ({
        cargo: 'A cable snaps: the load is falling',
        bones:
          e.look === 'rack'
            ? 'A rope parts: a rack of candles is falling'
            : e.look === 'wheel'
              ? 'A rope parts: the candle wheel is falling'
              : 'Wires part: the whale is coming down',
        drums: 'The counting wheels break loose',
        stack: 'A tall stack groans and leans',
        casks: 'A rope parts: the casks are rolling',
        cases: 'The luggage is coming down',
      })[e.kind] ?? 'A lamp comes down',
    {
      where: true,
      danger: true,
    },
  ),
  plug_pull: T('The hook lets go: the plug is up, the water is going', { where: true }),
  plug_dry: T('The last of the water goes down', { where: true }),
  net_cut: T('A line parts: a net is falling', { where: true, danger: true }),
  net_land: T((e) => (e.you ? 'The net is on you: tear loose' : e.held ? 'The net has them' : 'A net hits the ground'), { where: true }),
  side_cut: T('A side of fish drops off its hook', { where: true }),
  shop_open: T('A shop shutter runs up', { where: true }),
  sluice_open: T('The sluice gate rises: the sea is coming', { where: true, danger: true }),
  sluice_empty: T('A dull clank: the basin is still filling', { where: true }),
  sluice_full: T('A float knocks: the basin is full again', { where: true }),
  ship_wakes: T(() => 'The chain runs out. Across the water the ferry answers'),
  tide_horn: T((e) => `A ship's horn: the sea is back in ${Math.round(e.left)} seconds`, { danger: true }),
  swept: T((e) => (e.you ? 'The sea has you' : 'The sea takes it'), { where: true }),
  washed_up: T('The sea puts you down'),
  wing_on: T((e) => (e.glare === undefined ? 'The current comes on: this part of the house has its light back' : 'Every lamp in the loft: they cannot see')),
  water_live: T('The water is live', { danger: true }),
  water_dead: T('The breaker throws itself out'),
  thaw: T('The ice breaks: something in it draws a breath', { where: true, danger: true }),
  lot_bell: T('The auction bell: the clock starts again', { where: true }),
  lot_chain: T((e) => (e.left ? 'A chain parts: the great clock hangs by the other' : 'The last chain parts'), { where: true, danger: true }),
  lot_cut: T('The great clock is falling', { where: true, danger: true }),
  lot_land: T('The great clock hits the floor', { where: true }),
  lot_sold: T('Three knocks: SOLD', { where: true }),
  drums_bounce: T('The great wheels roll down the hall', { where: true, danger: true }),
  door_cycling: T('The lock is cycling'),
  door_listen: T('The door is listening: stay quiet', { where: true }),
  door_remote: T('Something opens somewhere'),
  form: T((e) => (e.have < e.of ? `A stamp thumps: form ${e.have} of ${e.of}` : 'A stamp thumps. Far off, a heavy bolt draws back')),
  door_open: T((e) => (e.breath ? 'A breathing gate opens' : 'A door opens'), { where: true }),
  door_close: T((e) => (e.breath ? 'A breathing gate shuts' : 'A door shuts'), { where: true }),
  exit_unlock: T('The exit is open'),
  secret: T('A secret panel opens'),
  switch: T('A lever clicks'),
  sector_start: T('Something starts to move', { where: true }),
  sector_stop: T('It stops moving', { where: true }),
  car_depart: T('A car pulls out', { where: true }),
  car_arrive: T('A car pulls in', { where: true }),
  receiver_lit: T('A receiver lights', { where: true }),
  receiver_dark: T('A receiver goes dark', { where: true }),
  chime_play: T('The tree plays a phrase: answer it on the chimes'),
  chime_note: T('A chime sounds', { where: true }),
  chime_seq: T('The phrase is answered'),
  lights: T('The lights change'),
  lamp_dry: T('The lantern is out of oil'),
};

/** every other event the audio layer knows, and why it has no caption */
export const NO_CAPTION = {
  'said already by the event beside it (node_severed: "A node breaks")': ['choir_bell'],
  "the player's own action or feedback (the screen, the gun and the HUD already show it)": [
    'fire',
    'arc',
    'dmg',
    'charge_start',
    'charge_full',
    'swing',
    'melee_hit',
    'slam',
    'punish',
    'parry',
    'guard_up',
    'block',
    'guard_break',
    'headshot',
    'dry',
    'reload_start',
    'reload_step',
    'dry_feed',
    'load_cycle',
    'load_empty',
    'load_hit',
    'load_none',
    'saw_hit',
    'saw_kick',
    'saw_restart',
    'saw_stall',
    'saw_start',
    'saw_stop',
    'grav_catch',
    'grav_drop',
    'grav_grab',
    'grav_punt',
    'grav_punt_prop',
    'grav_throw',
    'lamp',
    'lamp_out',
    'mirror_turn',
    'weapon_switch',
    'weapon_pickup',
    'pickup',
    'pin',
    'wade',
    'air_land',
    'jump',
    'slide',
    'void_fall',
    'vent_launch',
  ],
  'shown by the HUD or a toast already': [
    'hurt',
    'armor_hit',
    'burn',
    'door_locked',
    'exit_locked',
    'door_unsold',
    'switch_need',
    'innocent',
    'player_died',
    'level_complete',
    'folk_fear',
  ],
  'a hit the player causes or sees (the creature shows it)': [
    'enemy_hit',
    'enemy_died',
    'enemy_spawn',
    'shield_hit',
    'ward_hit',
    'shell_hit',
    'shot_impact',
    'shot_reflect',
    'impact',
    'pulse_hit',
    'phys_break',
    'prop_break',
    'decor_break',
    'boat_sink',
    'motor_hit',
    'jolt',
    'hung_hurt',
    'side_hit',
    'side_land',
    'flap',
    'lot_dull',
    'lot_clank',
    'hung_land',
    'prop_hurt',
    'phys_hit',
    'shove_impact',
    'switch_dead',
    'door_breath',
  ],
  'shell or story cue (the scene carries its own subtitle)': ['cue', 'graft'],
  'covered by the caption of the tell before it': ['tear_lob'],
};

/** where a sound came from, for a listener at (px, pz) facing yaw: 'close' under 2.5 m, else one of eight directions */
export function dirLabel(px, pz, yaw, x, z) {
  const dx = x - px,
    dz = z - pz,
    d = Math.hypot(dx, dz);
  if (!(d >= 2.5)) return 'close';
  const side = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / d,
    fwd = (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / d;
  const a = Math.atan2(side, fwd),
    bin = Math.round(a / (Math.PI / 4)); // 0 ahead, 2 right, 4 behind, -2 left
  return ['ahead', 'ahead right', 'right', 'behind right', 'behind', 'behind left', 'left', 'ahead left'][((bin % 8) + 8) % 8];
}

/** one event -> { text, danger } or null (an event with no caption, or one that is too far to matter) */
export function captionFor(e, player) {
  const c = CAPTIONS[e?.type];
  if (!c) return null;
  if (e.type === 'door_open' || e.type === 'door_close') {
    if (!e.breath) return null;
  } // an ordinary door is shown by the door
  let text = typeof c.text === 'function' ? c.text(e) : c.text;
  if (!text) return null;
  if (c.where && player && Number.isFinite(e.x) && Number.isFinite(e.z)) {
    const d = Math.hypot(e.x - player.x, e.z - player.z);
    if (d > 60 && !c.danger) return null;
    text += `, ${dirLabel(player.x, player.z, player.yaw ?? 0, e.x, e.z)}`;
  }
  return { text, danger: !!c.danger };
}

const lifeOf = (i) => (i.danger ? 5 : 3.4);
/** the words without the direction captionFor adds: a creature that moves round you is still the same line */
const withoutWhere = (text) => text.replace(/, (?:close|ahead|behind|(?:ahead |behind )?(?:left|right))$/, '');

/**
 * the lines on the screen: at most three, each for 3.4 s (5 s for a threat) after its last sound; the same thing said again while its line is up is that
 * line, kept fresh and saying where it is now (merging only inside 1.2 s stacked "Gaunt strikes" three times over); a threat is never pushed out
 * by something that is only news
 */
export class CaptionFeed {
  constructor() {
    this.items = [];
  }
  push(cap, now) {
    if (!cap) return;
    const what = withoutWhere(cap.text),
      same = this.items.find((i) => withoutWhere(i.text) === what && now - i.at < lifeOf(i));
    if (same) {
      same.text = cap.text;
      same.at = now;
      return;
    }
    this.items.push({ ...cap, at: now });
    while (this.items.length > 3) {
      const k = this.items.findIndex((i) => !i.danger);
      this.items.splice(k >= 0 ? k : 0, 1);
    }
  }
  lines(now) {
    this.items = this.items.filter((i) => now - i.at < lifeOf(i));
    return this.items.map((i) => ({ text: i.text, danger: i.danger }));
  }
  clear() {
    this.items = [];
  }
}
