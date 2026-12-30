# LEVEL 7, SIGNAL HOUSE

**BUILT 2026-12-30, played once on Easy the same day; their five notes are built (PT-148), waits for the second play.** The owner: "Alright, go ahead and build it, I like go ahead just a little bit better than the other song." So all three rules below stand and its tune is Go Ahead (`src/audio/theme_goahead.js`); The Breaker is kept in `design/music/`. The rules live in `src/engine/wings.js`, the things in `src/render/signalkit.js` (racks, dials, dynamo, lens, board), the rooms in `works_signal.js`, what lights up in `signalview.js` `litair.js` `hunglights.js`, the Mender's pod in `snowdrops.js`, the sounds in `src/audio/synth_signal.js`; tests `tests/wings.test.js` `tests/signal-look.test.js`.

What differs from the drawing below:
- **The last fight.** Five crowds and Big Bell Guy hang in the hall in iron from the first minute, padlocked, in plain sight. No bell and no shot opens iron (a shot clanks). The last fuse opens all of them. In a pod's line in the map this is `iron: true, waits: 'signal'`: any creature may be bound now, not only the Bulwark. Four more iron pods open for a fuse of their own (one in the cellar for the brass, one in the passage and two in the loft for the bell fuse), so no way back is empty.
- **The dark** hides her past 4.5 m, not 6. A shot gives away where she fired FROM, and they walk to that spot: so fire and move. A robot that moved after each shot lost 84 health in the dark loft, one that stood still 217.
- **SEND.** After the last fuse her door opens once he is down; the big switch by her window sends the signal, and only then does she open the hatch.
- The last fuse is the one ring in the game that opens pods in other rooms: she has put the station on the air and the whole house hears it. None of its doors is locked by then.

What follows is the drawing it was built from. The page with pictures and both tunes: `review/signal/signal-house.html` (on disk only; made again with `review/signal/source/`). The plan it grew from: `design/THE_REST.md`.

## The idea in one breath
The voice of the first six levels lives here. **The house is dark, one window is lit, and a person's shape is in it: the shape of every pod, and this one is alive.** The player brings the light back wing by wing, and walks home from each trip through a changed place.

## Rules the owner is asked about first, a sentence each
1. **In a dark room a monster notices the player only from about 6 m, unless they shoot.** The rule exists for a whole map (`atmosphere.dark`, `sightIn` and `playerLit` in `src/engine/player.js`, `LANTERN`); here it is asked room by room.
2. **A fuse in the board lights one wing and starts its machine.**
3. **When the loft's switch goes on, everyone in the loft stands blinded for three seconds.** Without it the dark is always the better choice.

## The shape: a hub with three trips
The layout is KEEP (played and liked): no wall moves. Cells of 2 m.

| | Place | Where (cells) |
|---|---|---|
| 1 | **Porch**, open air. Her lit window in the gable is the opening view | x 2-7, z 21-25 |
| 2 | **The hall**, the hub: her glass at x 17, the fuse board at x 23, both on the north wall; the spare lighthouse lens on chains | x 9-28, z 17-29 |
| 3 | **Cellar**: dynamo, water on the floor, a bare cable in it, the breaker. Brass fuse | x 3-12, z 6-15 |
| 4 | **Dormitory**: beds along both walls (the closets of today go). Iron fuse | x 9-28, z 31-40 |
| 5 | **Loft**, 3 m up, the gantry 4.5 m: racks of valves, the aerial, the switch. Bell fuse on the gantry | x 44-56, z 10-36 |
| 6 | **Her room**: the set and the hatch out | x 16-24, z 8-15 |

Cellar and dormitory in either order. The loft's door is electric and opens with the first two fuses in, so the fuses lock something. After the third the set comes alive, the Vael answer, the hatch opens and the hall wakes behind the player.

## Four fights, and what each asks
| Where | The question | Trick |
|---|---|---|
| Hall | **Tip the racks onto them now, or use the dark to walk past?** | `stack`, the one old trick (level 6) |
| Cellar | **Who is standing in the water when you throw the breaker?** | live water; it hurts the player too |
| Dormitory | **One pod looks kind. Will you shoot it first?** | `mend`, new |
| Loft | **Fight in the dark where they cannot see you either, or throw the switch and see all of them at once?** | `dark`, new, the big one |

## Who is there
The numbers of today as a start, most of them in pods: Tollbearers, Gaunts, Sextons, Bellhands on the gantry, and **the first Mender** in the Snowdrops (pod 8, drawn in `design/PODS.md`, not built).

## Prizes
- **Road:** no gun. The line-thrower of today's cellar moves to a later level (`design/THE_REST.md`).
- **Secret A, the valve store** at the top of the loft: jars that glow behind a cracked panel. Armour, a marked crate.
- **Secret B, her workbench** behind the relay cupboard in the corridor: heard sparking through the wall. **Long chain** for the arc lamp, before the loft. It still lies on C1E4M05 and leaves there when this level is built.
- **High place:** the gantry by the aerial. A vest.

E or any shot opens a secret, as on levels 1 to 6.

## Its story, in things
The operator was only a shape on lit glass; the owner: "This looks like a painted mural, not like someone at the glass." She is a sculpted woman past sixty now, in a real room behind a real hole in the wall (`src/render/operator.js` `listening.js` `holes.js`, tests `tests/listening.test.js`); only the window over the porch still shows her shape. She is upstairs when the player reaches the porch and comes down to the counter when she hears the door. She does not open: she talks through the glass and pushes things through a hatch in it. She stays on the air at the end; the campaign needs her voice. Light is quiet: the Vael do not ring where a lamp is lit (`design/LORE.md`), and that is why hers never went out.

## Music, neither in the game
**Go Ahead** (D minor, 108 / 150): the beat is Morse, K then R ("go ahead", "received"). **The Breaker** (E minor, 100 / 144): a heavy step down a stair. Score data: `review/signal/source/tunes.mjs`, to be moved to `design/music/` when one is chosen or kept.

## Where it is weakest, and what would prove it
1. **Darkness.** The owner dislikes murk. Failure = they squint, or a monster cannot be told from the wall at 15 m (`tools/dev/probe-read.mjs` measures it). Moon, pods and rim light carry the picture.
2. **The dark as a safe seat.** Failure = the robot or the owner clears the loft from its door without being touched. The bell opens pods in the room the player is in.
3. **The switch.** Failure = one of the two choices wins on every difficulty; run the loft both ways before it is shown.
4. **Live water** is a cousin of level 4's.
5. **Three trips there and back, no ring.** The layout is kept at the owner's word. Failure = the way back is an empty walk (`quiet-walks`, `beat-sheet`). The cheapest cure is one door between cellar and her room, and they are asked first.
