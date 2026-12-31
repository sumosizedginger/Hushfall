# LEVEL 8, BELL TOWER OF ST. ORRIN

**A DRAWING, 2026-12-30. Nothing is built; it waits for the owner's yes to the plan, the three rules and a tune.** The page with pictures and both tunes: `review/tower/bell-tower.html` (on disk only; made again with `review/tower/source/`: `draft.mjs` the floor, `pics.sh` the pictures, `tunes.mjs` + `render.mjs` the tunes, `check.mjs` what was asked of the real rules, `page.mjs`). It grew from `design/THE_REST.md`. The owner, the same day: "lets finish out the first campaign, building the last levels up to "FUCK ME VIGOROUSLY" quality."

## The idea in one breath
You walk in at the bottom and the boss hangs asleep over your head. **You climb all the way round him, wake him from the top, and jump down after him.** One room, seen from below, from every side, from above, and then fought in.

## The second look, the same night (where this and the drawing below disagree, this wins)
The owner: "do you think this does that? Is this fuck me vigorously quality?" The answer was: not yet. What changes:
1. **Every flight teaches one thing about the song**, instead of four borrowed tricks. South: stand behind stone. West: hit a bell as it rears up and its song breaks. North: the same while a Sexton raises the dead. East: two bells out of step, beside the drop. The Cantor then asks for all of it. So an awake bell sings on the climb too.
2. **The tower answers.** A broken bell: its root goes slack, its light dies, he sags lower. From any step one sees what one has done.
3. **He knows you are there.** His shape turns in the pod to follow you.
4. **His four gold bands crash down and stay standing, whatever he sings: the only cover on that floor.** (Settled by the owner, 2026-12-30: "something a good player can outsmart". What drives the player out from behind them is whoever he calls out of the iron pods, never his song.) The floor in the drawing was empty, which was a mistake: his song had nothing to be hidden from behind.
5. **The end is silence first**, and you walk in it before anybody speaks.

**The order of building.** (a) Rough and ugly, but it plays. (b) A robot fights him with all six bells broken, with none, and with three; and the cost of a picture is measured, because nearly the whole level is in sight at once. If one way always wins, the idea is drawn again. (c) Only then the beautiful version. **(a) and (b) are done, the numbers stand at the top of `PRODUCTION_LOG.md`.** **Waits for the owner's word to begin.**

## Three rules the owner is asked about first
1. **A bell that still stands repeats his song** from its own flight, a moment after him.
2. **A bell is shut (bronze, a shot clanks) until the player stands on its flight, or he sings.** From the floor all six are in line of sight: without this the climb can be skipped.
3. **Whoever stays up on the stair during the fight is shot at.** Asked of the rules: standing still for 25 seconds she was hit 4 times on the floor and never at 6 m or at 11 m. He has toll-shots already (`shots`), today only below 40% of his life.

## The shape (cells of 2 m)
Yard x 16-44 z 40-54, open. A passage at x 37-38. The **well** x 20-34 z 13-27, floor at 0, roof at 24 m. Round it four flights, 4 cells wide, 3 m of climb each: south (z 29-32, going west), west (x 15-18, north), north (z 8-11, east), east (x 36-39, south) to 12 m. Between stair and well a row of arches: three cells open, one of stone, no railing. The way in crosses the well's floor, so whoever falls lands on known ground and walks up again; the player lands on their feet (12 m, no health lost, asked of the rules). `edges: true` as on level 5. One floor per spot: nothing here needs stacked floors.

## The fights
| Where | The question | Trick (`level-laws.mjs`) |
|---|---|---|
| Yard | the barrels now, or when more stand there? | `tar` (burst) |
| South flight | shoot them off the edge, or let them climb in behind you? | `lip` (fall) |
| West flight | cut the rope now, or once they are all behind you? | `casks` (roll) |
| North flight | go through them to the Sexton, or knock the dead over the edge where he cannot reach? | `raise` |
| East flight | a plate that charges beside a drop: how near to the edge dare you wait? | `plate` (flank) |
| The well | **silence his bells on the way up, one fight each, or leave them: against you, and up your sleeve?** | `choir`, new, the big one |

None of them works like one of level 7's (drop, current, mend, dark). That is why the old plan's bells that fall on him are gone (the lens did it), and the pod he throws (scope).

**The bells.** Six Bellflowers (pod 16) on the arches: one south, one west, two north, two east. Each is tied to him by a root. Broken on the way up: its toll opens the pods of that flight, once. Broken while he is awake: he staggers, and 6% of his life is torn out with the root. Standing: rule 1.

**Him.** The Chrysalis (pod 22) in the middle of the well, four gold bands. At the top of the stair the thick root he hangs by: cut it and he falls; the bands snap one by one, from the top, which is the time to pick your ground. The rest is the Cantor as he is.

## Prizes
- **Road:** no gun.
- **A, Warden Calder's cupboard**, at the foot of the stair: frost creeps out under the door. **Rime for the flare cannon** (twice the damage to a bell), with his note: keep the bells cold.
- **B, the ringers' room**, behind the north-west corner: one old rope still hangs in reach. Pull it.
- **C, the broken pier** in the well, 5 m high, a prize on top: only by a leap from the west flight. It counts by landing on it.

## Its story, in things
From the yard and through the slits of the outer wall one sees where one has been: the quay and its bell, the hill with the lamps one lit, the ferry terminal, one lit window at Signal House. At the end nothing rings, for the first time. SIGNAL HOUSE: "The tower has stopped, Calder. So why can I still hear a bell?" Only words: the bell of the quay does not sound (the bell you hear is pods opening). It is the last boss (`design/THE_LAST_BELL.md`).

## Music
The owner: "Both tunes are fantastic btw". Nobody on the Rope is for this level (`design/music/nobody-on-the-rope.mjs`); The Count is kept for a later one (`design/music/the-count.mjs`).

**Nobody on the Rope** (G minor, 100 / 148): six bells down the scale as ringers ring them, low on a piano, the men over it; in the fight the six notes are the riff. **The Count** (C minor, 104 / 152): a climb, every bar begins a step higher.

## As built (PT-158)
`src/render/works_tower.js` (what stands where), `towerkit.js` (the pieces), `towerview.js` (him in his bud, the six bronze flowers, the roots, the fallen bands), `towerrooms.js` (the three places). Tests: `choir`, `tower-look`, `tower-places`. The way out opens on his death. The boards in the ringers' room: "SIX BELLS / 5040 CHANGES / THREE HOURS", "STORM OF 1871 / NINE HOURS / NOBODY SAT", "THE LONG PEAL / SIX RANG / SIX WALKED HOME", "NEXT SUNDAY / AS EVER".

## Where it is weakest, and what would prove it
1. **Four corridors.** Failure = a picture of one flight taken for another. Each gets its own stone, light and dressing.
2. **The choice of the bells.** Failure = breaking all six, or none, wins on every difficulty. A robot plays both, and three and three, before it is shown.
3. **The stair as a safe seat** in the last fight: law 13.
4. **The walk back up** after a fall: `quiet-walks`; more than one long empty climb needs a way up from the floor half way.
5. **The way out** (law 44): the fight for him is the fight for the way out.
