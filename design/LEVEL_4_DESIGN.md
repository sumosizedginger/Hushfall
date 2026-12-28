# LEVEL 4, THE DROWNED CHANDLERY

**BUILT 2026-12-24 (night). Not played yet. The last chapter says what changed between the drawing and the level.**

Third version, 2026-12-24. The owner, on the second: "you have some scope creep in your plan", "We have a ton of weapons already", "you can reuse mechanics if it makes sense, I just don't want it to be 'oh look this again' over and over", and then: "you are cleared to work on level 4 and 5, as long as you keep what we have discussed in mind, and you need to include the weapons we have created! Worked too hard for them not to be used." So the oil that spreads and the Gaunts that dive are gone, and **a weapon we already have is what the level is about.**

## The idea in one breath
A chandler sells light. His cellars are flooded. On the last dry step lies his finest lamp, the **Charge-arc lamp**, and it has always done this: *shock one that stands in water, and everybody standing in that water gets it.*

**The water is your ammunition. And the only way out is to let it go.**

## Four fights, one idea, and each turns it over
| | Where | What happens | The question |
|---|---|---|---|
| 1. You find out | The foot of the stair | Three of them wade round and round at a pump, backs to you. You take the lamp, the bell rings, more come wading out of the pods. You stand on a dry step. One charged shot | None. It is a gift, and it is loud |
| 2. You get greedy | The great cellar | Pods between eight pillars, all of them have to wade to you | **Fire now, or let two more step in?** |
| 3. Some know better | The landings in the same cellar, on your way back with the key | Bellhands stand high and dry on the stone landings and shoot. The boat hook you found in level 3 drags what it catches a metre and a half toward you | **Shoot him off it, or wade up and hook him IN?** |
| 4. You lose it | The cistern | Drone-Gills hang over deep water, where nothing you own can wade. (The lamp stuns them; it always has.) And here is the red hook: the plug. Pull it, and in fourteen seconds every cellar is dry | **Now, or after you have used the water once more?** |
| 5. You get it back | The bottom | Eight metres of floor, the gate, and one last puddle across all of it | **They are in it. So are you. Who is still on the steps?** |

## The weapons, each with a job here
| Weapon | Its moment |
|---|---|
| **Charge-arc lamp** (moved up from episode 2) | the star; cells lie where the water is |
| **Boat hook** (level 3) | pulls the dry ones into the water |
| **Marlinspike** (its place since the old level 4) | five of them work with their backs to you: one stab, no noise, nobody else wakes |
| **Flare cannon** | it is dark down there: the burst lights the room for as long as it burns |
| **Riveter** | holds the wading crowd in the water a little longer (it slows) |
| **Scattergun** | the Gaunt that did not wait |

## The one thing no other level has: the plug
One red hook at eye height on the gallery of the cistern. Hit it with anything. The water of the whole level sinks three metres and never comes back. You cannot leave without pulling it; when, is yours.
- **Water in:** they wade, so do you, the lamp takes whole rooms. The cistern is a pool you cannot enter.
- **Water out:** everybody runs, the lamp only jumps from one to the next. But the cellar floor shows what was under it (two marked crates and a set of plates), the steps in the cistern are free, and a door nobody could open is open.

This is the only new machinery: `src/engine/tide.js` already moves a whole level's water by the clock (the Ferry Terminal, the Last Tide). Here its clock starts when you hit the hook, and deep water is a wall until it is not.

One old trick opens the level, as something you know: the chandler's dipping wheel, two hundred candles on an iron hoop, over the shop floor on one rope.

## The creature that steps forward: the Drone-Gill
It exists, it flies, it spits, and episode 1 has never had one. It does not care about water, so it breaks the habit you have just learned. The lamp stuns it for more than a second.

## The places
| | Place | |
|---|---|---|
| 1 | **The shop.** Brass, tallow, a hundred lamps. The first view: over the counter, under the wheel, down an open stair, black water and one gold light far below | Two are still dipping candles, their backs to you |
| 2 | **The stair**, long and straight down. "Water at the third step. It's warm." | The marlinspike on its hook; the lamp in its case on the last dry step |
| 3 | **The great cellar.** 52 by 34 metres, vaults on eight pillars, knee-deep, four stone landings | Crossed twice, with another question each time |
| 4 | **The hoist loft** along its south wall, seen from the stair | The high place: armour, a crate, the whole cellar under you, and a gantry that leads straight to the plug |
| 5 | **The office.** Dry, one green lamp, two doors | The iron key. The blotter: "Don't drain the cistern." The key opens the pods over the landings behind you |
| 6 | **The cistern.** Round, 28 metres across, a gallery all round, water like a black mirror | Gills. The hook |
| 7 | **The bottom.** Steps that were not there, silt, the gate for the iron key | The last puddle. The root |

## The root (for the last bell)
As thick as a man, out of one wall of the cistern and into the other, toward the quay of level 1. When the bell tolls it flinches. Nobody says a word about it. He wrote "don't drain the cistern" because he had seen what drinks there (`design/THE_LAST_BELL.md`).

## The two secrets
- **The lighthouse stair** (the way to the secret level). Since the owner played it (2026-12-25: "the door to it needs to be hidden a little bit better"): a stretch of the cistern's wall with a crack in it. Warm air comes out, Ines says so, and it has to be shot down. Behind it stands the keeper's own iron door, which wants the iron key.
- **The smuggler's cupboard**: a cracked wall behind the chandler's counter, as it always was.

## Who is there
About 55. Ten awake at their old jobs (two dipping, three at the pump, two counting casks, three in the loft and gallery), the rest in pods. Tollbearers, Gaunts, Bellhands, Gills. No closets, no waves, no last stand. The Sexton waits for level 5.

## Its light and its sound
Blue-black and gold. Dark is not black: the water carries a cold glimmer everywhere, and every shock lights the vault from below. Its tune is a pump: three strokes and a breath. While the water falls the pump races; when it is gone the pump has stopped, and only the voice is left.

## Where it is weakest, and what would prove it
1. **The lamp may win everything.** TEST: a robot that taps at once against one that waits for three in the water. Waiting must kill more for each cell. And a robot without the lamp must still finish.
2. **One time to pull may simply be best.** TEST: runs that pull first and runs that pull last; if one is a quarter better on both health and time, I change the prices.
3. **Wading is slow.** TEST: no walk in the water of more than 25 metres without a landing; no quiet stretch over 40 seconds.
4. **Dark and wet may just be annoying.** No robot can tell me that.

## What was built, and what changed on the way
**The one big change: you pull the plug on your FIRST visit, not the last.** AGY's idea, and the best one of the level. In the drawing you waded to the office and back through the same water. Now you wade the cellar once with the lamp, pull the hook, take the north walk to the office, and come out through the iron door into **the same cellar, dry**: no water, no trick, new pods, and the lamp jumps from one to the next instead of taking the room. The same place asks two different questions. You may still fetch the key first and pull the hook after; both work.

| Drawn | Built |
|---|---|
| Fourteen seconds to drain | Eleven. The sound of it runs down with it |
| The gills over a mirror | And pods hang UNDER the black water. They come up as it goes down |
| The lamp takes whoever stands in the water | It takes them all alike now. Standing close together used to protect them; that was a fault of the lamp, not of this level. You may also shoot the water itself |
| The root crosses the floor | It comes down through the dome and into the floor. Through the hole it came by you look up **into the quay bell from underneath**: nine petals, a pale light, and the clapper hanging in front of it like a pupil. It looks at you wherever you stand (`design/THE_LAST_BELL.md`). She says one line about it: she has set her watch by it all her life and never looked up inside |
| A hoist loft | And a load on the hoist to drop on them, as on level 1 |
| The dipping wheel | Two hundred candles on one rope over the shop |
| The lighthouse stair opens when the water goes | It never opens by itself now: a cracked wall to shoot, and an iron door behind it. Without the iron key you could leave by it and miss half the level |
| About 55 creatures | About 55, 66 on Hard |

**Whose shoes are those?** On the steps down into the pool stand pairs of shoes, side by side, and candles float on bits of board. Somebody came down here to be taken, and took their shoes off first. Nobody says a word about it.

**The robot** (twelve runs each, dodging): 45 damage on Easy, 66 on Normal, 94 on Hard, which is 1 / 1.5 / 2.1; one of twelve dies, on Hard. A robot that stands still and shoots takes 87 / 110 / 105 and dies 0 / 3 / 7 times. The first version had too many Bellhands across the cellar: Easy was as dangerous as Hard to anybody who stood still, so four of them became walkers.

**What the level taught the engine** (true on every finished level now): a creature that stands as high as you does not run, circle, leap or hop back over an edge. A Gaunt climbed the whole stair round the pool, saw you across it, ran straight at you and fell in again, for ever. And lamps on wires of different length hang from their own wire.

**Its weakest part:** the shop is the plainest room of the four. The wheel is its only idea.

## Version 5, 2026-12-25: after the owner's play and AGY's review
| Was | Is | Why |
|---|---|---|
| after the plug the cellar was all dry: 14 creatures and no toy | **one black puddle stays in the middle**, and the loft's load runs to and fro above it, in line with the iron door | you open the door and see all of it at once: them, the last water, something heavy over it |
| the loft: up at the east end, and down again | a second stair at the west end: cellar, loft, winch passage, gallery and back is a circle | a way round that you see from the foot of the stair |
| half a minute of empty walk to the office | a store cut into the north walk with somebody counting in it; the chandler's clerk at the books with his back to the hatch, and a pod in the corner | the marlinspike has a job, and the key has a guard |
| the last fight was one Bellhand | two pods in the bay of the gate, out of sight from the gallery; they come at you through the last puddle | the lamp's last word |
| you began in front of the shop's counter | behind it | the first look is over the counter, at their backs |
| no cells in the water | two, where the water is | the lamp is the level |
**Looked at and left:** the way in through the hatch and out by the iron door (the owner found it; it is meant). "Something heavy falls with nobody near": those are ceiling lamps that stray shots bring down. "Walls missing on the north walk": the review's camera stood inside a wall.
Robot that dodges, 40 runs each: **48 / 77 / 117**, nobody lost.

### Version 6, the same day: a second look by AGY found that the last water was not there
- **The puddle was a lie.** It was designed, written down and praised, and when the plug came out it ran dry like the rest: one water level for the whole cellar. A hollow keeps its own water now (`tide.keep` in the map, `keptAt` in `src/engine/tide.js`): drawn, wet, and it carries the lamp's current. `tests/plug.test.js` drains the real cellar and asks.
- **The gate was not guarded.** The key's ring opened the last pods while you were still in the office, and they wandered off or stood under deep water. `guards: true` on a pod: no ring opens it; it opens when you bring what it waits for within thirteen metres, in its sight, one every 1.4 seconds (`podbell.js`). In this level nobody is left behind any more.
- **A medkit lies past the red hook**, before the walk over the cellar. It had lain in a corner below that nobody came by.
Robot that dodges, 40 runs each: **65 / 95 / 125** (Easy / Normal / Hard), nobody lost.
**Weakest part now:** the office. You take the key in a small room, and what it wakes is outside; for a few seconds the level holds its breath a little too long.

### Version 7, 2026-12-26: three secrets, and the key wakes the room you stand in (not played)
- **A Bellhand's pod hangs in the office** and opens for the iron key: the second where the level held its breath is gone. (Two Gaunts and a tar barrel took 48 health in three seconds on Easy; one Gaunt made the level's mix one-sided, and `director-ratchet` said so.)
- **Tried and taken out:** AGY's idea that the later pods open as you cross the cellar. Then the key woke nobody but the one in the office, and each key wakes somebody (`waiting-pods` said so). Only the three by the office door wait until you are among them.
- **The level starts turned a little to the left:** the first view is the whole candle room, the sealed cupboard with it, and flares lie in front of the cupboard.
- **Three secrets** (two before): the wax cupboard, the lighthouse stair, the hatch that keeps pouring.
AGY scored it 8 of 10. A missing window, a trap and a hole in the ceiling were claimed and are not there.
**Weakest part now:** the pouring hatch pays you after the last fight, so its cells and medkit are for the next level.

## 2026-12-27: the key that takes the light (not played)
The intro says somebody has lit all the candles. Taking the iron key puts them out one by one, and the vaults go dark for 26 seconds while its pods open. Pods, eyes and nests glow of themselves. (`bell.dusk` in the source, `ANSWER` in `podbell.js`, the candles in `drift.js`.)
