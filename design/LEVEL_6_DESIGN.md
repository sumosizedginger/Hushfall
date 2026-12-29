# LEVEL 6, FERRY TERMINAL

**BUILT 2026-12-29, played once on Easy the same day (their five notes and what was done: `PLAYTEST_NOTES.md`).** The owner on the drawing and both new rules: "everything else is approved"; its tune is The Undertow (theme `undertow`). On the first cars: "all of that looks meh, your cars look like boxes"; they were made again as `motorcars.js`. The tide is `src/engine/springtide.js`, the look `src/render/works_ferry.js`, the two secret doors and the luggage racks `ferryrooms.js`. What follows is the drawing it was built from. The owner: "Go one level at a time, so work on ferry terminal. I want music and the page of drawings to give me an idea of the plan." The page they were shown is `review/ferry/ferry-terminal.html` (on disk, not in git; its scripts and the two tunes as notes lie in `review/ferry/source/`). It waits for their yes to the plan, to the two new rules, and for their pick of the tune.

## The idea in one breath
The last boat never left. The quay in front of it lies dry. **You take the new gun and the tide starts coming in; from then on it takes whoever stands down there, them or you.** At the end you need the same water: it lifts you up to the ship.

## Two new rules, each a sentence (the owner is asked first)
1. **The tide carries off whoever is on the low quay.** A monster drowns; the player loses some health and washes up on the nearest steps. The pieces exist: the wave of `sluice.js` (level 3), the water of `tide.js` that starts by a deed (level 4's plug).
2. **The floating stage rides up on the water with you on it.** A moving floor (`platforms.js`) on the tide's own clock.

## The shape: a ring round a floor that floods
Cells of 2 m. Heights in metres: low quay 0, hall, shed and car deck 2.4, high wall and cabin 5.2, high water 1.7.

| | Place | Where (cells) |
|---|---|---|
| 1 | **The ticket hall**: west door, queue, luggage racks, gallery on the north side, porters' cage in the south-east corner | x 2-27, z 10-34 |
| 2 | **The low quay**: six pillars, four stranded cars, a car on a crane. Three stairs out: to the hall, the shed, the high wall | x 28-52, z 12-35 |
| 3 | **The luggage shed**: a door from the hall, a door to the quay | x 14-50, z 35-43 |
| 4 | **The high wall** from the gallery to the east stair, and **the winch cabin** on it | x 27-52, z 3-12 |
| 5 | **The floating stage** and **the ferry's car deck** | x 52-67, z 13-33 |

**The way:** hall, quay, carbine (bell, tide), shed (key, Warden-Graft), then a choice: the short way over the quay if it is dry, or the long way round through the hall and over the gallery. Then the winch, the stage, the ship. The quay is the short cut to everything, about 50 seconds out of every 90.

**The clock:** dry 50 s, rising 12, high 15, falling 13. A ship's horn ten seconds before it comes. It does not run until the carbine is taken, and **the winch sets it to "coming in"**, so nobody ever stands and waits. (Since their second play, 2026-12-29: with the iron key in hand the sea waits, and comes the first time she steps down on the quay with it, together with everybody the key wakes; high water is then short. After the winch it stays in until she is aboard: `springtide.js` `turn.key`, `turn.aboard`.)

## Four fights, and what each asks
| Where | The question | Trick |
|---|---|---|
| Ticket hall | **Drop the luggage on the queue now, or save it for the ones who come in behind you?** | `stack`, the one old trick (level 2) |
| Low quay | **Run over the wet stones, or hold the top of the steps until the sea takes them?** | `tide`, new, the big one |
| Shed | **His front is plate. Get behind him, or have you found the round that goes through it?** | his plate; NOT his charge, which was level 5's |
| Stage and car deck | **Cut the cord and fight the whole deck at once, or stay on the stage and thin them out while it rises?** | `strung` |

What can be brought down (law 6): the racks in the hall, and the motor car on the crane over the quay.

## Who is there
About 80, three in four of them in pods, no waves. Awake at old jobs: nine in the queue, a crane driver, two porters. Tollbearers, Gaunts, Bellhands on the gallery and the high wall, **one Warden-Graft** in the Ribcage pod (pod 10). The iron key opens his.

## Prizes
- **Road:** the harbour carbine, at the far end of the low quay (it stays on this level, the owner's word).
- **A, the porters' cage:** Penetrator for the riveter. Seen through the bars in the first minute; the way in is a cracked panel in the shed behind it.
- **B, the one ticket window with a light on:** shoot the glass, climb in. Armour, a marked crate.
- **C, the drain under the shed wall:** a glow behind a grating, seen only when the water is out. Big health. Its floor lies above high water, so the tide cannot trap you in it.
- **High place:** the roof of the winch cabin, up the crates behind it. A vest, and a view of everything.

E or any shot opens a secret, as on levels 1 to 5.

## Its story, in things
The ferry is the second boat of the ORRIN LINE, not the one of level 1. Boarding was by order only; everybody was told to wait in the hall, and did. The way out is the ship's launch: Ines is a pilot, and the Signal House is across the water.

## Light and sound
The first daylight of the game: sea green above, lemon and orange at the horizon, wet stone. Two tunes to choose from, neither in the game: **High Water** (A minor, 94 / 148: low men and a ship's horn, three notes that come back a step higher) and **Last Call** (B minor, 104 / 154: feet on every beat, the horn calling).

## Where it is weakest, and what would prove it
1. **Water again.** Level 3 has a wave, level 4 a flood. This one returns, and you end up wanting it. Only the owner can say whether that is different enough.
2. **Waiting.** If a play shows anybody standing at a stair for the clock, the dry time is too short or the ring too long.
3. **Drowning must never feel like a cheat.** Horn, the green line on the pillars, three stairs; the robot must reach one from any cell of the quay in the ten seconds. That is a test, written before the level.
