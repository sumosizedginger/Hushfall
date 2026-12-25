# PLAN: the lessons become requirements, then level 3 (Fishmarket Rows)

Status: **DRAFT, waiting for the owner. Nothing in here is built.** Written 2026-12-24.

The owner: "Provide me with the plan to include everything we've done to level 2, don't just do it. I want all the lessons learned made into requirements going forward in levels."

Two parts, in this order: first the requirements, then level 3 as the first level that has to meet them.

---

## Part 1. The requirements

### What is wrong today
- 12 test files check every finished level by themselves. 46 others name only levels 1 or 2. Most of those test shared machinery and are fine; about a dozen hold a real lesson that level 3 would never be asked about.
- Some rules pass when there is nothing to check. Level 3 has no windows, so it "passes" the window rule. It has no bell, so its key is never asked which pods it opens.
- Seven lessons exist only in notes, so they depend on somebody remembering them.

### The list
**AUTO** = a test already asks every finished level. **HALF** = tested only on levels 1 and 2, or passes when the thing is missing. **NOTES** = written down, checked by nothing. **EYES** = only a person can judge it.

| # | Every rebuilt level must | Today | Level 3 now |
|---|---|---|---|
| | **The fights** | | |
| 1 | keep most of its monsters in pods that face you; no closets | AUTO | fails: 0 of 43, and 2 closets |
| 2 | have the bell: it rings for a key, a new gun or a shot at it, and its toll makes pods glow | HALF | fails: no bell |
| 3 | open a key's own pods when that key is taken | HALF | fails: its key opens none |
| 4 | give every fight of five or more something to bring down on them | AUTO | fails: 36 in one open room |
| 5 | not repeat a fight question from the level before | NOTES | nothing to repeat yet |
| 6 | hang nothing for nobody, and drop nothing by accident | AUTO | empty pass |
| 7 | have no waves, no last stand, and nobody appearing out of thin air | HALF | fails: 10 creatures do |
| 8 | let a creature hit the same as on every other level | AUTO | passes |
| 9 | take the owner to about 60 health on Easy without killing them; Normal about 1.5 times, Hard about 2 | HALF | robot 20 / 25 / 70: Normal too soft, Hard too hard (8 runs each, rough) |
| 10 | have every Normal creature on Easy too | AUTO | passes |
| 11 | bring one less-used creature forward, or a new pairing | NOTES | fails: the three common ones |
| 12 | show at least three creatures at their old jobs until they notice you | NOTES | fails: none |
| 13 | have no spot from which you can shoot for ever in safety | HALF | not measured |
| 14 | be finishable with fists | AUTO | passes |
| 15 | never leave anybody stuck, tangled or trapped | AUTO | passes |
| | **The place** | | |
| 16 | let everything break or fall except walls and doors | HALF | fails: switched off |
| 17 | have marked crates that always give, and nothing else that does | HALF | fails: no marked crates |
| 18 | have windows that are real holes, for eyes, shots and Gaunts | AUTO | empty pass: no windows |
| 19 | have whole roofs, and nothing drawn across an open way | AUTO | fails 4 roof tests |
| 20 | have nothing that floats, pokes through or flickers | NOTES | the tool finds some, one of them 26 cm off the floor |
| 21 | own one thing that exists nowhere else and answers to you | NOTES | fails: none |
| 22 | offer a high place: seen early, chosen freely, rewarded, safe to leave | HALF | the boardwalk is the main road, not a choice |
| 23 | open on a view that leads the eye | EYES | known to be weak since November |
| 24 | have its own baked light, no black floor, and flames that can be shot down | HALF | fails: not baked |
| 25 | hang signs from something, readable | AUTO | passes |
| 26 | have doors that close rooms, keys that lock, secrets you can notice | AUTO | passes |
| | **Telling the player** | | |
| 27 | always say the next thing to do, and move on once it is done | NOTES | not checked |
| 28 | never mention what is not there | NOTES | not checked |
| 29 | teach each new thing once, where it is safe | EYES | to be designed |
| 30 | cover neither what you shoot at nor a pickup card | HALF | not measured |
| 31 | mark on its maps only what you can see | AUTO | passes |
| 32 | show the results page, with Save, before the next level | HALF | the plain page works |
| | **Sound and speed** | | |
| 33 | have music of its own, hummable, with a peak you reach on Easy | HALF | shares Customs Hall's tune |
| 34 | have a bell and sounds that never annoy | EYES | not played yet |
| 35 | start at once and load only its own paintings | HALF | passes |
| 36 | never freeze the first time something happens | AUTO | passes as it is; again after the rebuild |
| 37 | give its memory back | HALF | passes |
| 38 | draw a picture in under 16.7 ms on an imitated weak laptop | HALF | not measured |
| 39 | come back from a save exactly, broken things included | AUTO | passes as it is; again after the rebuild |

"Passes" for the shared rules (8, 10, 15, 25, 26, 31, 35, 37, 39) means the last full suite was green. The rest was measured on 2026-12-24 by telling the tests, in memory only, that level 3 is finished.

### How they become requirements that cannot be forgotten
1. **One page of law:** `design/LEVEL_REQUIREMENTS.md`, the table above without the level 3 column. `AGENTS.md` points to it, so every AI that works here reads it first.
2. **Every HALF and NOTES row becomes a test that asks every finished level.** Each new test must first be seen to fail on a level with the fault put back in.
3. **An empty pass counts as a fail.** No windows, no bell, no jobs: the level fails, unless its file says why in one sentence ("a cave has no windows"). That sentence is on show in the report.
4. **A report card:** one command prints all 39 rows for one level: pass, fail, excused (with the reason) or needs eyes.
5. **Every F9 note about a rebuilt level ends as a row or a test.** The list grows; nothing leaves it without the owner.

### Where I disagree with "all of them, everywhere"
Fairness, honesty, speed and wholeness hold on every level with no excuse. Toys do not. If every level has a crane, a window fight and a falling row, level 9 will feel like level 2 with other wallpaper. So the toy rows (2, 18, 21, 22) may be excused in writing, and row 5 forbids repeating the last level's trick.

---

## Part 2. Level 3, Fishmarket Rows

**Replaced on 2026-12-24 by `design/LEVEL_3_DESIGN.md`** (the drawing, attacked twice by AGY). Kept for the reasoning.

### What it is now
One field of 48 by 30 squares with the same stall row five times, two wall switches, and an auction hall. The robot walks it in about 180 seconds. The owner has only ever stood in it for a few seconds.

### What stays
- The fall out of the pod into it ("FUCKING PERFECT!!!!"). It is not touched.
- The idea: the town tried to run, and was kept in the rows "till the tone finds them all".
- The boardwalk, the gutters that slow you, the two hoists that open the auction hall, both secrets, the boat hook.

### The new shape: one field becomes five places
| Place | The fight's question | Made from |
|---|---|---|
| **The Landing**, where you fall in | none: the first toll, the first glow, a view over the market to the lit auction hall | what exists |
| **The Rows**, stall lanes with a gallery above | which lane do you shut? A stall row goes over, crushes who is behind it and blocks that lane | the falling rows of level 2, taught to stalls: new work |
| **The Boardwalk**, with a Marksman at its far end | when do you cross? He aims with a line of light, the line freezes, then he fires. Move after it freezes | the Marksman exists; the fish hoist over him can be shot down |
| **The Smokehouse**, dark, racks of fish, oil barrels | do you light it before they come out, or after? | tar barrels, fire |
| **The Auction Hall**, windows on three sides | they come through the windows: where do you stand? | level 1's windows, asked from the inside this time |

- **The new creature is the Marksman.** Today he first appears in Episode 2. If he comes here first, the story there has to treat him as somebody you know. That repair is mine.
- **No Big Bell Guy here.** Level 2 has just taught him. My pick for the first pair of him is level 5, so he is missed first.
- **The new toy is the ride** (`design/THE_TAKING.md`): an open, lit, humming pod on the market's line that you may step into on purpose. It carries you over the stalls, you shoot down from it, and shooting its heart drops you where you choose. Optional; it skips no key and no fight that counts.
- **The thing only this place has: the fish scales.** A great dial over the rows. Its needle swings to the weight of whoever stands on the plate, you or a monster, and the slate beside it already has a price for a person.
- **The high place:** the ice house roof. You see it from the Landing, reach it by crates or by the ride, find armour on it, and can drop off anywhere.
- **The way out:** the results page with Save, then level 4. No second pod ride out; that belongs to level 2.
- **Music:** its own piece with its own band.

### The order of work
| Step | What happens | Finished when |
|---|---|---|
| 1. The law | the requirements page, the tests, the report card | levels 1 and 2 pass every row or carry a written reason; level 3 is red on purpose |
| 2. The drawing | a plan of level 3 from above, with every fight, pod, key and road on it | **the owner says yes or changes it** |
| 3. The place | walls, heights, roofs, windows, roads | the robot finishes both roads on all three difficulties |
| 4. The fights | bell, pods, keys, Marksman, stall rows, scales, the ride | every fight row of the card is green |
| 5. The look and sound | set pieces, pictures, signs, baked light, opening view, music | filmed along the whole road, and I have fixed what I see |
| 6. Second eyes | AGY (Gemini Hydrogen) judges the pictures; I check each claim before touching anything | its true findings are fixed |
| 7. The full check | every test, the deep audit, speed, memory, saves | all green, or the exception is told to the owner |
| 8. The owner plays it on Easy | F9 notes, fixes, again | their word |

- Levels 1 and 2 keep their balance. If a new test finds a fault there, the fault is fixed and the fights are left alone.
- Each step is saved on this computer. Nothing is pushed.
- No new gun, no stacked floors.

### If it grows too big, this goes first
1. The scales become a prop that only swings, without the slate's story.
2. The ride moves to a later level.
Not cut: the pods, the bell, the questions, the light.

### Biggest risks
- **The ride is the largest new piece.** Level 2's ride happens after the level is won and nothing attacks; this one runs in the middle of a fight, with saves.
- **A Marksman in an open market can feel cheap.** Test: the robot that keeps moving is hit by fewer than one shot in five; the one that stands still is hit nearly every time.
- **39 rules can make 66 levels alike.** That is what row 5 and the written excuses are for.

### After level 3
Every later level goes through the same eight steps and the same card, and adds what it taught.
