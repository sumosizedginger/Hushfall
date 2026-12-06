# Movement kit: hop, crouch, slide (branch `claude/movement-kit`)

Status, honestly: IMPLEMENTED in the sim, view, audio, input, pad and settings. TESTED in node only (tests/movement.test.js, hop-skips.test.js, loads.test.js, plus the old route fingerprints). NOTHING has been felt, seen or heard in a browser. All numbers are first guesses and live in one block, `MOVE` in `src/engine/defs.js`.

## What it does (plain words)
- **Hop** (Space, pad button 0): a jump 1.4 m high, 0.75 s in the air; it clears crates, tables, carts, barrels and pews, and you can land on top of them and stand or walk on them (PROPS `hop` height; walking off drops you). You keep the speed you left with and steer a little (55% of ground control). It climbs a ledge up to 1.0 m (a walk climbs 0.6). Press it a hair early and it still fires on landing (0.12 s buffer). Space no longer opens doors; Use is E (pad button 2).
- **Crouch** (Ctrl or C, pad button 1; a "crouch toggle" setting exists): eye drops to 1.0 m, walk speed x0.55, and enemies aim lower at you (the aim drops 0.9 of the way). If a low roof is above you, you stay crouched until there is room (1.9 m).
- **Slide** (crouch while sprinting at 7+ m/s): a straight, 1.2 s skid that starts at your sprint speed, holds it, then drops to a crouched walk; No cooldown. Landing a hop while holding crouch turns into a slide. Speed is never above the sprint, so it is a handling tool, not a speed hack.
- Hop is refused on maps with void or vents (their arcs use the same air state): 11 maps today (six in Episode 4, five in Campaign 2).
- A player who never presses these keys has none of this in their save or hash (lazy state): 28 route runs over 14 maps matched the old fingerprints exactly.

## What I attacked, and what I found
| Attack | Result |
|---|---|
| Mash every key for 6 seeds x 3000 ticks | speed cap, wall clipping, height bounds all held |
| Save/load cut in the middle of a hop and a slide | resumes identically (test passes) |
| Hop over a key gate (static reach on every map, `tools/dev/skip-hunt.mjs`) | **no key skip on any of the 68 maps** |
| Hop onto ground a walker cannot reach | 8 Episode 2 maps have 1 to 5 hop-only cells (C1E2M01 to M06, M08, S01). Not a gate break; probably ledges. Needs an owner look: either a free shortcut or a secret nobody drew |
| Falling loads | **real hole, fixed**: a hop made you immune to a crush (the old code read "in the air" as "passing over"). Now only vent arcs pass over. Test added |
| Hive ring at 0.8 m | a hop apex of 0.9 can marginally clear it. Left, noted |
| Math in slideMove | uses Math.hypot, which the engine already uses; exact cross-engine equality is not guaranteed. Flagged in the attack prompts, unchecked in Chrome |

## Not covered by any node test (needs prompts or play)
Hopping into closing doors, lifts and moving sectors; belts and drift; boss patterns (root bell, sweep, pulses) at hop height; crawl-space geometry (no map has a low roof: `MIN_HEADROOM` 2.4, so nothing forces a crouch). `design/audits/MOVEMENT_ATTACK_PROMPTS.md` holds eight self-contained prompts to give outside coding agents for exactly these.

## Owner feel test (the part only you can do), in the Training yard
1. Hop on the spot: floaty or sticky? Tune `MOVE.jump.g` (higher = snappier) and `vy`.
2. Sprint, slide: does it feel like a skid you want to use or a stumble? `slide.time`, `minSpeed`, `cooldown`.
3. Crouch under fire: does an enemy actually miss lower? `crouch.aimDrop`.
4. Camera drop speed (`crouch.blend`): too slow reads as lag, too fast as a jolt.
5. Pad: jump on button 0, crouch on 1, Use on 2. Weapon load is now unbound and the lamp sits on a rarely used button. Tell me if that hurts.
6. Do any rooms now feel too easy to hop past? Report the room, not the number.

## Open decisions
- Pad remap (above) and Space moving off Use: deliberate, easy to reverse in `input.js` / `gamepad.js`.
- Touch buttons for jump and crouch: after the mobile branch merges.
- Whether to build crawlspaces so crouch has a job beyond dodging.
- Whether Episode 2's hop-only ground is a feature.
