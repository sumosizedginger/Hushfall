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
- **The lighthouse stair** (the way to the secret level): a door in the cistern's wall that the weight of the water held shut. When the water goes it swings a hand's width open by itself, and warm light falls out.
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
| The lighthouse stair opens when the water goes | Only with the iron key in your pocket as well. Without that you could leave by it and miss half the level |
| About 55 creatures | About 55, 66 on Hard |

**Whose shoes are those?** On the steps down into the pool stand pairs of shoes, side by side, and candles float on bits of board. Somebody came down here to be taken, and took their shoes off first. Nobody says a word about it.

**The robot** (twelve runs each, dodging): 45 damage on Easy, 66 on Normal, 94 on Hard, which is 1 / 1.5 / 2.1; one of twelve dies, on Hard. A robot that stands still and shoots takes 87 / 110 / 105 and dies 0 / 3 / 7 times. The first version had too many Bellhands across the cellar: Easy was as dangerous as Hard to anybody who stood still, so four of them became walkers.

**What the level taught the engine** (true on every finished level now): a creature that stands as high as you does not run, circle, leap or hop back over an edge. A Gaunt climbed the whole stair round the pool, saw you across it, ran straight at you and fell in again, for ever. And lamps on wires of different length hang from their own wire.

**Its weakest part:** the shop is the plainest room of the four. The wheel is its only idea.
