# What every rebuilt level must do

Everything levels 1 and 2 taught, as rules for the levels after them. The owner, 2026-12-24: "I want all the lessons learned made into requirements going forward in levels."

**A level is held to this page from the day its map says `smash: true`.** Ask any level, rebuilt or not:

```
node tools/dev/level-card.mjs C1E1M03 --all
```

## How it works
1. **The rules are code.** `tools/dev/level-laws.mjs` holds one entry per row; `tests/finished-levels.test.js` asks them of every rebuilt level each time the suite runs, and fails if this page and the code say different things.
2. **Every check has seen its fault.** Beside each check stands a piece of sabotage (`spoil`): a key without pods, a box hung in the air. The test puts it in first. A check that does not notice is broken, however green it looks. (The hunt for flickering surfaces had been blind to the worst kind since the day it was written; the first planted sign showed it.)
3. **Nothing to look at is a failure, not a pass.** A level without a bell does not "pass" the bell.
4. **Toys may be excused, in a sentence.** What a map cannot say about itself stands in `design/level-sheets.json`: what each big fight is about, the creature that steps forward, the high place, the one thing no other level has, and excuses. Only rows marked *(toy)* can be excused. Fair, honest, fast and whole cannot.
5. **Tricks have names.** Two tricks are the same if they WORK the same way on a crowd (drop, roll, topple, burst, holes, charge, chain), whatever they look like. One old trick may open a level, as something you know already; never two, and never the biggest fight.
6. **The list grows.** A note from play about a rebuilt level ends as a new row, a sharper row or a test. A row leaves only when the owner says so.
7. **Start with what we have.** The game already has more weapons, creatures and toys than one level can use. A level's tricks come from those first. A new one is put to the owner in a sentence before it goes into a drawing, and ideas for later levels stay out of this level's drawing (the owner, 2026-12-24: "you have some scope creep in your plan", "We have a ton of weapons already"). **An old trick may come back where it makes sense, with a twist or another job in the fight**, but not two levels in a row and not as the big moment twice ("you can reuse mechanics if it makes sense, I just don't want it to be 'oh look this again' over and over").

## The rows
| # | A rebuilt level | Why (who said it, or what went wrong) | Who asks |
|---|---|---|---|
| | **The fights** | | |
| 1 | Most of its monsters wait in pods, and nobody in a closet | "Most monsters should be in pods" | the map itself |
| 2 | The bell rings for a key or a new gun, and tolls every ten seconds; each toll opens three pods on every difficulty, ONLY IN THE ROOM THE PLAYER IS IN (a door, an arch or a window ends a room: podroom.js), those in sight first; one that waits for a key comes too when nothing else is left and it can be seen, so no pod hangs shut in plain sight while the bell strikes; HOWEVER MANY ARE ON THE PLAYER ALREADY (whoever wants to run and gather them all may: the owner, 2026-12-28); the bell you hear is pods opening: a beat with none to open is silent, and no pod opens by itself without the bell; WHILE THE ONLY ONES LEFT ARE FAR OFF AND OUT OF SIGHT THE CLOCK WAITS, silent, until the player sees one (podsight.js) | "we need a clear definition of what causes the bell to ring"; "PODS NEED TO OPEN to pressure the player, but only in the room they are in"; "we use the bell from the first level"; "it is too simple to just sit back and shoot them before they open, there's nothing 'pushing' you" *(toy)* | the map itself, `quay-bell` (the whole game at once), `pod-sight` |
| 3 | A key opens pods of its own, near enough to matter | the ring you caused should be the fight you get *(toy)* | the map itself, `waiting-pods` (the whole game at once) |
| 4 | Where five or more come for you, something can be brought down on them | "Give every big fight its own question" | the map itself |
| 5 | Every big fight has a trick, and the level before had another | level 2 must not be level 1 with other wallpaper | the map itself |
| 6 | Nothing heavy hangs for nobody, or comes down by accident | a skeleton hung there for nothing; a load fell on nobody | the map itself, `finished-levels` |
| 7 | No waves and no last stand: nobody appears out of thin air | "Trying to do the last stand again? You need a better idea than just standing waves!" | the map itself |
| 8 | A creature hits the same as on every other level | "makes balancing the game more difficult doesn't it?" | `finished-levels` (the whole game at once) |
| 9 | Easy bites and never kills: no bursts, no walk in the park (the owner’s own runs have the last word) | "I'm your baseline for EASY"; Normal 1.5 times, Hard 2; and no stretch of more than 15 robot seconds with nobody to shoot (level 6, 2026-12-29: 145 empty seconds in their own run) | the map itself, `finished-levels`, `quiet` |
| 10 | Easy has every creature that Normal has | "Easy keeps every creature" | the map itself |
| 11 | One creature steps forward that the level before did not have | "look at all the different mob types we have" *(toy)* | the map itself |
| 12 | Three creatures or more are at their old jobs, in two places or more | they stop the moment they notice you *(toy)* | the map itself |
| 13 | There is no spot from which you can shoot for ever and never be hit | nobody could climb to the landing over Dispatch | the map itself |
| 14 | It can be finished with fists | an empty gun is not the end | `fists` |
| 15 | Nobody is stuck, tangled or trapped | half way through the floor of the boat | `traps` (the whole game at once), `waiting-pods` (the whole game at once) |
| | **The place** | | |
| 16 | Everything breaks, falls or opens, except what holds the place up | "any prop should break"; walls stay solid | the map itself, `bare-walls`, `fair-shot`, `demolition` (breaks all of it) |
| 17 | Three marked crates or more, in two places or more; they always give, nothing else does | "I shot a lot of different barrels and boxes, only a few dropped any items" | the map itself |
| 18 | A window is a hole, for eyes, shots, Gaunts and Tollbearers, both ways: whoever is shut in a room the player shoots into can walk to a window and climb out | "Like a window." "BOTH WAYS!" "otherwise you can still just sit back and pick them off" *(toy)* | the map itself |
| 19 | Every roof is whole, and nothing is drawn across an open way | "Roof, part of a wall missing. Roof missing." | `roofs`, `bare-walls` |
| 20 | Nothing floats, pokes through or flickers | a strip of noise along a wall, planks on nothing | `floating` |
| 21 | It has one thing that no other level has, and it answers to you | the ferry, and the pod that takes you *(toy)* | the map itself |
| 22 | A high place you may climb or leave: over the floor, off the road, in sight, with something on it | seen early, chosen freely, rewarded *(toy)* | the map itself |
| 23 | It opens on a view that leads the eye | the first picture decides whether anybody stays | **eyes** |
| 24 | Its own baked light, up to date; no black floor; lamps that can be shot down | the light is painted for this level and no other | the map itself, `light-stale`, `lampbake` |
| 25 | Signs hang from something and can be read | a sign that hung on nothing | `pictures` (the whole game at once) |
| 26 | Doors close rooms, keys lock, secrets can be noticed | doors lead to closed rooms and keys really lock | `maps` (the whole game at once), `level-floors` (the whole game at once) |
| | **Telling the player** | | |
| 27 | The objective is never empty, and moves on when a key is taken | "Reach the ferry" from the first second to the last, with a key to find | the map itself |
| 28 | The objective names nothing that is not there | a line about something that had been taken out | the map itself |
| 29 | Each new thing is taught once, where it is safe | you learn it, then it hurts | **eyes** |
| 30 | Nothing covers what you shoot at, or a pickup card | nothing sits over what you are shooting at | `frame-loop` (the whole game at once), **eyes** |
| 31 | Its maps mark only what you can see | "enemies and pods marked on the minimap when you can see them" | `mapmarks` (the whole game at once) |
| 32 | The results page, with Save, comes before the next level | the flower, then the page with Save, then the next level | `wayout` (the whole game at once) |
| | **Sound and speed** | | |
| 33 | Music of its own, not the tune of the level before, with a peak you reach on Easy | "I don't think I ever hit crescendo" | the map itself, `crescendo` |
| 34 | The bell and the sounds never annoy | "Just don't make the bell sound annoying" | **eyes** |
| 35 | It starts at once and turns no painting into text | "level 1 and 2 load slow" | `load-speed`, `prebuild` |
| 36 | Nothing freezes the first time it happens | the first pod to open froze the picture | `late-shaders` |
| 37 | It gives its memory back | no memory leaks | `leaks` |
| 38 | A picture in under 16.7 ms on an imitated weak laptop | a cheap laptop is a player too | `node tools/dev/probe-weak.mjs`, by hand |
| 39 | A save brings everything back, broken things included | a broken window stays broken | `smash` (the whole game at once), `falls` (the whole game at once), `topple` (the whole game at once), `quay-bell` (the whole game at once) |
| | **Added on 2026-12-24, from an outside attack on this list** | | |
| 40 | A breath on arrival: nobody hurts you in the first three seconds | you may not lose health before you have seen the place | the map itself |
| 41 | No tar barrel beside the start, the exit, a door, a key or a new gun | an explosion in the only doorway | the map itself |
| 42 | With everything broken and fallen, the keys and the way out can still be reached | you break what you were going to need | the map itself |
| | **Added on 2026-12-25, from going over levels 3, 4 and 5 before the owner played them again** ("We need loops and all that other shit") | | |
| 43 | Every big fight has something to run round: one thing, and two where ten or more are after you | six came for you in the churchyard, and it was an empty yard | the map itself |
| 44 | The way out is fought for: three pods or more open for you in the last twenty-five seconds, or in the fight that unlocks it and ends in them | you took the last key and walked out; on level 5 the final fight could be skipped in three seconds | the map itself |
| | **Added on 2026-12-25, from drawing and building the new secrets** ("modern players need a true tease", "make sure it's something I would notice") | | |
| 45 | Every secret says what you missed, holds something, and nobody walks into it by accident | a results page that said "2 of 4" and nothing else; a counter that pays for walking past | the map itself |

## A secret: show the prize, hide the way in
**First of all (the owner, 2026-12-26, after finding 0 of 5 on level 5): "findable by me fairly easily".** Whoever stands before it and does the plain thing gets in: Use and a shot of any gun both open it, and what looks like a door says on the screen what Use does (`hand`). At most one or two a level may wait for something elsewhere, and then the spot says what. A new level goes into `tests/secrets-open.test.js`.
Row 45 asks what a map can say about itself. The rest is work for whoever draws a secret:
- **Two questions, both measured before the owner sees it.** Would they notice it: `node tools/dev/notice.mjs <targets.json> <ID>`, at least 1.5 seconds on a robot's screen. Would they get it: somebody who does not know the answer gets the pictures and the texts a player gets, and nothing else, and says what they would try.
- **What stands beside the road is not seen; what stands behind something you must look at is.** The open window of the Customs Hall was on screen for 0.7 seconds. Now the clerk's desk faces it, so whoever reads the paper looks out of it, and a Tollbearer stands in front of it with his back to you.
- **It opens with something the player already does** (shoot what hangs, press, pull, read), never with a new button. Whatever does not open it knocks, so they know there is something behind.
- **A place can count without a door, by four rules:** it is off the road; you chose to do something odd; something worth having lies there; and you LANDED on it. Flying over it is nothing.

## What this page cannot do
Passing every row makes a level sound. It does not make it good. The rows marked **eyes** and the owner's own play decide that, and the robot's numbers in row 9 are a robot's: the owner's run on Easy has the last word.
