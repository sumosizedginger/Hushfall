# Secrets, levels 1 to 5

**ALL FIVE LEVELS ARE BUILT (levels 1 and 2 on 2026-12-25, levels 3 to 5 the night after), NONE OF THE NEW ONES IS PLAYED** ("yes, build the secrets, start with levels 1 and 2 get them where your ego is satisfied"; "Yes, start tonight"). 10 secrets before, 21 now. Places are cells of the map; each was checked: a way on one side, free ground on the other.

**THE OWNER PLAYED THEM, 2026-12-26: "Your secrets are hard to find, I told you they need to be findable by me fairly easily."** On Easy: 3 of 4, 5 of 5, 3 of 4, 2 of 3, **0 of 5**. Missed: the ticket drawer (they stood in the room), the half-shut shop ("Cocktease! Makes you think you can get in, but you can't"), the wax cupboard, and all of level 5, where they blew the oil store open and never knew. **THE RULE NOW, above everything below: whoever stands before a secret and does the plain thing gets in.** Use and a shot of any gun both open it, and where it looks like a door the screen says what Use does (`hand`). Held by `tests/secrets-open.test.js`. The rest that changed: the light round a secret door is wider, reaches 36 m instead of 20 and breathes; the ticket drawer has the light of a door; the lamp door's board is three big words (LIGHT THE LAMP) and a hand lights a street lamp; the chalk door asks for three lamps, not nine; the hoist wears two lanterns and the ledge has a lamp; a wall that came down is said on the screen and is gold on the corner map. What still waits for something elsewhere: the hut's load, the rum, the dead letters' lever, the seven forms, the wave, the three lamps. (All but the last were found.) **What a robot had on its screen and what another AI understood from a picture predicted none of this.**

**Show the prize, hide the way in** (the owner, 2026-12-25: "modern players need a true tease"). Everybody sees that there is something, from the way they walk anyway; how to get in is the puzzle. Nothing needs timing. It opens with something the player already knows, and holds what was shown. Every level has an easy one and a nasty one, and no two new ones of a level open alike.

MEASURED on the owner's own saved runs up to 2026-12-25: 25 finished, 42 of 50 secrets found; on the first plays of the rebuilt levels 3, 4 and 5, five of six. The one missed was the wave (their F9 saves: panel 33,43 shut, 40,29 open), and they stood at its flap: they saw it and could not tell how it works. **So a tease has two tests: would they see it, and would they get it.** What they do without being told, from the same saves: shoot every hanging load (level 1: within 22 s, six runs of six), cut the rum casks (33 to 39 s, three of three), open cracks, try a flare on a wall. What they did not do: pick up the boat hook, light a street lamp.

SEEN = `node tools/dev/notice.mjs`: seconds on the screen of a robot that runs the main route. Known failures it catches: the first place of the dead letters (0.4 s, 27 m), the ledge (0 s), the iron flap (0.2 s), the lit room by the cage (0.2 s). It is strict the other way: the owner found three secrets that the robot never had on its screen.

## 1. Marrow Quay: 2 now, 4 after
The easy one stays the first one anybody finds. The hut opens with the thing you always do first: shoot whatever hangs.

| # | Secret | Where | The tease | You do | Inside | Checked | If missed, the results page says |
|---|---|---|---|---|---|---|---|
| 1 | **The net loft** (easy, there now) | [4,22] | The pilot’s log says the loft wall sounds hollow. | Press the wall. | Armour, and your father’s note. | You found both secrets of this level in 11 of your 14 finished runs. | The loft wall sounded hollow. |
| 2 | **The rope store** (fair, there now) | [40,5] | A wall cracked right through, in the back of the terminal. | One good shot. | Armour, and a big medkit. | You missed it once, before the game had shown what a cracked wall is. Not a problem since. | That crack in the terminal was not from damp. |
| 3 | **The crane gang’s hut** (fair, new) | [25,26] | A brick hut with no door, a barred window with a lamp in it, and a marked crate behind the bars. Over its roof somebody left a load hanging. The notice says: “Do NOT leave the load over the hut. This means you, Dunn.” | Shoot the cable. The load goes through the roof and takes the front wall with it. *(new rule 1)* | The crate you saw, a medkit, two mugs, and a view of the open sea. | On screen for 5.6 seconds, and the load for 6.6. In all six runs I have saves for, you shot a hanging load within 22 seconds, and in four of them both of the crane’s were gone within a minute. So the hut gets a load of its own. | Dunn left the load over the hut. |
| 4 | **The ticket drawer** (nasty, new) | [42,3] | A secret inside a secret. A strip of ferry tickets runs out from under the back wall and across the floor to your feet, with light under the same gap. | Press the wall the tickets come out of. | The ferry’s ticket roll: “212 torn off. The next one is already clipped.” And a little armour. | It runs to your feet as you come in. You have stood in this room and sent me a note about what is in it. | The tickets went under the wall. |

## 2. Customs Hall: 2 now, 5 after
The biggest building gets the most. This place counts and files people, so two of its secrets are paperwork.

| # | Secret | Where | The tease | You do | Inside | Checked | If missed, the results page says |
|---|---|---|---|---|---|---|---|
| 1 | **Lost property** (easy, there now) | [19,39] | A panel in the passage beside the hall. | Press it. | Rivets, armour, a medkit. | You found both old secrets of this level in 5 of 8 finished runs. | Nobody has collected the lost property. |
| 2 | **Seized goods** (fair, there now) | [51,33] | Bricked up at the east end of the hall, with a crack in it. | One good shot. | What Customs kept for itself. | As above. | Customs bricked something up. |
| 3 | **Out of the window** (easy, new) | [2,31] | One window at the end of the bond store has lost its glass. Right outside stand a chair, a bottle, and a vest on a nail. You can put a shot through that window, but not yourself. | Cut the rope on the rum casks. They roll the length of the room, over everybody in it, and take the window with them. *(new rule 1)* | The excise man’s own strip of quay, and the vest you were looking at. | You cut this rope 33 to 39 seconds in, in all three runs I have saves for since the rope is there. You will be looking straight at that window when it goes. | The excise man left his vest outside. |
| 4 | **Dead letters** (fair, new) | [36,49] | A wide hatch with DEAD LETTERS over it. Through the slats you see sacks of post and boxes of shells. No handle on this side. | Upstairs, a red lever with the same two words is on the wall beside the iron key. Pull it and you hear the hatch roll up below you. | Shells, and the letters nobody could deliver. One is for Warden Calder, sent back: “Not known here.” | Moved. My first place for it was 27 metres from where anybody walks. Now it is on screen for 7.8 seconds, and the lever for 4.1, next to a key you have to fetch. | The dead letters are still waiting. |
| 5 | **Seven forms** (nasty, new) | [54,23] | It starts with the first paper you read: a stamp thumps, and it says FORM 1 OF 7. Nothing tells you what for. In the last room is a steel door with seven slots. Yours are already filled, and each empty one names the room its paper is in. | Read all seven. It is the only door in the building that opens with paperwork. | The best shelf in the level. The menu counts the same seven documents. | You read six of the seven in one run and all seven in the next, without trying. The door is on screen for 2.1 seconds, now on the better wall. | The steel door is still short of forms. |

**BUILT, and not quite as drawn:**
- **The window.** On screen for 0.7 seconds of a robot's run: it lies beside the road. So the clerk's desk faces it now (whoever reads Form 2 looks out of it), and a Tollbearer stands at it with his back to you and counts the man outside, who is the vest on a post with a cap on top. He is also in the rum's way. A pod moved from [6,31] to [10,31]: out of the line of sight, and still in the rum's lane (law 4 objected to the first new place, [6,28]: the trap had nobody left in it). The room costs a robot on Easy what it did (9.3 damage for 10.9), on Normal 12.4 for 8.7.
- **Seven forms.** Six papers are the ones drawn. The seventh was the dispatch book, which lies on the road: the owner's own old runs would have opened the door without trying. It is a new one now, Ines's own arrival form, in the Collectors' room beside the road. Each paper hangs, lies or stands in the room its slot names, with its number on it, and is read by walking up to it.
- **Behind the steel door** hangs a board with a hook for every number from 190 to 213. Only 213, Ines's own, still has its tag.
- **The dead letters' room** has one letter for Warden Calder a year, seven of them, all in the same hand.

**SHOWN BLIND, THEN DRAWN AGAIN (the same night).** AGY got the pictures, the texts a player has read by then, and one question: what would you try? It was not told that anything is hidden. It would have walked past two of the five new ones of level 2 and misread two more:

| Place | The first time | What changed | The second time |
|---|---|---|---|
| The strip of tickets | "a rope or a fuse", 65% would try the wall | wide cards with a red edge and three figures, the torn end in front: FERRY 213 | the trail leads into the wall; 95% press it |
| The open window | never saw the man outside; "one rope", but two are drawn | an oilskin with sleeves and a cap: from the store it is a man. The text says two ropes, and that either lets all of it go | sees him; 95% shoot a rope |
| The grille | "a padlock: I need a key" | no padlock; a plate: OPENED FROM READING ROOM | goes up to the reading room |
| The lever | "an empty hook for the key" | an arm out of the wall with a red ball on it, on every level | pulls it, 100% |
| The steel door | "a checklist on the wall, I would walk on" | a leaf with a barred window (one sees what is behind), seven bolts, a rod to each from its slot on a board beside the door: DOOR OPENS ON ALL 7 FORMS | reads it as a hunt, names the rooms still missing |

Then looked at IN THE GAME (`tools/dev/shoot-spots.mjs`), which showed two things no offline picture had: the staggered links of the grille read as a brick wall from close by (upright bars now, a bigger plate), and the notice on the hut fell to bits at ten metres (NO LOADS OVER HUT / THIS MEANS YOU DUNN, in letters half as big again).

On the robot's screen now: the window 1.5 s (0.7 before), the grille 6.4, the lever 3.1, the steel door 1.7; the hut 5.1 and its load 6.8.

## 3. Fishmarket Rows: 2 now, 4 after
The market already carries its fish through a hole in the wall. Nobody could ever go and look.

| # | Secret | Where | The tease | You do | Inside | Checked | If missed, the results page says |
|---|---|---|---|---|---|---|---|
| 1 | **Let the wave take you** (fair, there now) | [33,43] | Shoot the red weight and the sea comes down the gutter. The first wave tears the iron flap at the end open, and it stays open. | Walk in after it, or stand in the gutter and let the sea throw you in. | The dry drain, as now. New is only that you get to see it first. | This is the one you missed. You stood right at the flap and wrote “No way to open this door?” It used to fall shut again. That was mended after your run, and my last drawing would have broken it again. | The sea leaves things behind the iron flap. |
| 2 | **The stallholder’s cupboard** (fair, there now) | [40,29] | A cracked wall in the brick house on the ice yard. | One good shot. | The good stuff, shut in from the inside. | You found it on your first run. | The brick house on the ice yard had a crack in it. |
| 3 | **Where the fish come from** (easy, new) | [10,9] | You climb onto the deck five metres from a hole in the wall. Every three seconds a leather curtain lifts and a fish as big as you rides out. Each time you see a lamp behind it, and a marked crate. | Walk in against the fish. *(new rule 2)* | The gutting room: boots, knives, and the crate. | My least sure one. It is in sight for 8 seconds, but only 0.9 on the robot’s screen, because it runs the other way. I also had it backwards: the fish come out of this hole, they do not go in. | The fish come from somewhere. |
| 4 | **The half-shut shop** (fair, new) | [38,6] | A shutter that stopped half a metre from the floor. Light comes out underneath, and you see the feet of a full shelf of ammunition. A chain runs from the shutter to a red weight. | Shoot the red weight. Red is what you shoot on this level: the sluice taught it. *(new rule 1)* | Ammunition and armour. | On screen for 6.4 seconds, and the weight as well. The iron ring is gone: it needed the boat hook, and you left that lying on the deck. | One shop was only half shut. |

## 4. The Drowned Chandlery: 2 now, 3 after
One of its secrets already hides a whole level, so three is enough. But no two alike.

| # | Secret | Where | The tease | You do | Inside | Checked | If missed, the results page says |
|---|---|---|---|---|---|---|---|
| 1 | **The lighthouse stair** (fair, there now) | [71,17] | Warm air out of a wall that was under water when you came in. | Shoot the crack. The iron door behind it wants the iron key. | The way to the Lighthouse Keeper’s Cellar. | You found it on your first run. | Warm air, out of a wall that was under water. |
| 2 | **The smuggler’s cupboard** (easy, changed) | [6,13] | In the very first room: a gap in the boards as wide as a hand, and behind it one candle and a crate with no customs stamp. Every seam is sealed with white candle wax. Bullets only knock. | Melt it: a flare into the wax, or bring the burning lamp above it down. *(new rule 1)* | The crate without a customs stamp, as now. | You had it open 23 seconds into the level. And the first thing you tried was a flare, which is exactly what melts wax. | The cupboard in the first room is sealed with wax. |
| 3 | **The one that keeps pouring** (nasty, new) | [73,22] | The cistern is empty, but one hatch beside the gate still pours. Behind its bars a lamp is burning. | Press it. You have to stop three steps from the way out, with something on your heels. | A storeroom that was shut before the water came: cells for the arc lamp, a medkit, somebody’s sea chest. | On screen for 6.0 seconds, right beside the gate you have to reach. The lamp under the water is gone: that corner cannot be seen from above at all. | One hatch was still pouring. |

## 5. Lamplighter Hill: 2 now, 5 after
You played this whole hill without lighting a lamp. So the first new secret shows you how, and the last one asks for all nine.

| # | Secret | Where | The tease | You do | Inside | Checked | If missed, the results page says |
|---|---|---|---|---|---|---|---|
| 1 | **Open when lit** (easy, new) | [14,41] | The only lit window in the street, a bolted door, and a big dead lamp over it. The board says: “OPEN WHEN THE LAMP IS LIT.” | Put a flare in the lamp. It burns, the bolt slides back, and now you know what every dead lamp on this hill is for. | Flares, a medkit, and a drawing of the hill with nine crosses on it. | You finished this level without lighting a single lamp, because nothing showed you that you can. This door comes 29 seconds in and is on screen for 3.5. | One lamp hung right over a door. |
| 2 | **The oil store** (fair, there now) | [8,32] | Boards at the end of a yard in Rope Street. | One good shot. | Armour, a marked crate, special ammunition. | You found it on your first run. | Boards, at the end of the yard in Rope Street. |
| 3 | **The lamplighter’s locker** (fair, there now) | [41,29] | A panel in the wall of the last stair. | Press it. | Oil cans, a coat, his lamp still lit. | You found it on your first run. | The lamplighter left something in the wall. |
| 4 | **The crate over the edge** (easy, there, now counted) | [36,30] | On the last stair a small hoist holds a crate out over the drop, with a lantern on its arm. | Shoot it down, as you do with everything that hangs. It breaks open on a ledge you did not know was there. Step down after it. *(new rule 2)* | What fell out, the medkit that already lies there, and a drop into the ravine. The cage brings you back up. | You never knew about this ledge: its crate and its medkit were untouched when you finished. The hoist stands against the sky, in sight for 16 seconds and on screen for 2. | Something was hanging over the edge. |
| 5 | **The man behind the curtain** (nasty, new) | [46,56] | A lit window with a man’s shadow walking up and down behind the curtain. On the door are nine chalk strokes. Every street lamp you light crosses one out. | Light all nine. With the ninth, the bolt is drawn from the inside. | Nobody. The kettle is warm and the back window stands open. | On screen for 4.1 seconds, 5 metres from where you walk. The lit room beside the cage is gone: you rode that cage, and it would have been on your screen for a fifth of a second. | Somebody was waiting for the last lamp. |

**BUILT, levels 3 to 5, and what the blind test changed (2026-12-26).** AGY saw pictures only and was asked what it would try:
- **People press first and shoot later.** At the wax cupboard 95% would press E, at the chalk door 85%. So a sealed door ANSWERS now (`says` on a secret): "Sealed with wax, a finger thick. By the candles it is soft." It names the obstacle, never the way in.
- **The pouring hatch** did not read as water: it is threads that thin out now, seen from the gate.
- **The lamp door's board** is bigger and its letters glow by themselves; the nine strokes are thicker, each with a small lamp beside it.
- **The hanging crate** was understood (85% look down, 75% shoot it). From the ledge back up to the last stair is 24 seconds: the cage has a lever at the bottom, four steps from where you land.
- **On the robot's screen, main route:** half shop 4.2 s, fish hole 0.6 s, pouring hatch 4.0 s, lamp door 3.6 s, chalk door 4.9 s. The wax cupboard is 0.0 s for the robot, which turns away at once: so the level STARTS looking at it, with flares lying in front of it.

## Three small additions (BUILT with levels 1 and 2)
1. **Picky walls.** A sealed wall can name the one thing that opens it: a falling load, rolling casks or fire. Anything else only makes it knock, so you know something is behind it.
2. **A place can be a secret,** by four rules: off the road; you chose to do something odd; something worth having lies there; and you landed on it (flying over it is nothing). Only two use it: the crate over the edge on level 5, and the hole the fish come from on level 3, which has to earn it with somebody in there who shoots.
3. **The results page teases.** For each secret you missed it says one line, such as “One hatch was still pouring.” It tells you what you walked past, never how to get in.

## What stays as it is
- **The pay.** All the secrets of a level together pay four salvage, the same as now. Without that, twice the secrets would hand out twice the upgrades.
- **The fights.** One creature and one pod of Customs Hall moved, measured before and after; nothing else. Rooms hold small supplies and a piece of story. No gun, and no ammunition for a gun you do not have yet.
- **The menus.** They read the levels, so “2 / 2” turns into “4 / 4” by itself. An old “Every secret” mark is lifted until the new ones are found.

## Where this could be wrong
- **The numbers.** They come from a robot that runs straight through and looks at whatever attacks it. They prove a thing was on the screen, not that you would care. Only your play proves that.
- **The pictures.** They are plain boxes put into the real levels, seen from your eye height. The finished things will look better, but they stand where you see them.
- **Seven forms.** It could still feel like an errand. If it does, the door will take five.

## For whoever builds it
- Where it lives: `src/engine/cracks.js` (what breaks which wall; what a secret needs), `huts.js` (a hut whose roof a load goes through), `forms.js` (papers and the door that counts them); drawn by `src/render/quayhut.js`, `deadletters.js`, `formdoor.js`; tests `cracks`, `hut-look`, `customs-secrets`. Levels 3 to 5: `src/engine/shops.js` (the half-shut shop), `src/render/marketrooms.js`, `cellarrooms.js`, `hillrooms.js`; tests `market-rooms`, `cellar-rooms`, `hill-rooms`, `door-says`.
- Works today: a panel a switch or a trigger opens (`open: 'switch'`), `lamps:9`, `msg:<id>` for each document, a panel to press, a hook you shoot that works a switch (`plug.js`: the half-shut shop). Rule 1 = a `by` on a secret, read where `openCrack` is called (`weapons.js`) and by `falls.js` and `topple.js`; rule 2 = a secret without `panel` (`mapformat.js`, `place.js`). New and small: a trigger for ONE lamp (today `lamps:N` counts); one of the nine moves to the door in Rope Street, so nine stay nine.
- Pay: `salvageFor` gives 2 for each secret today; it becomes 4 for the level, shared out by how many were found. `RANK` itself does not change (a quarter of the rank is the share of secrets found).
- Level 1: the hut has its own hoist and load, the two crane loads stay as they are. The ferry passes at z 59.5 m: check `castoff` before the hut is drawn. Level 5: the crate on the hoist lands on the ledge [36,30], 5.5 m down, where a crate stands today.
- Level 3: the bodies in the ice stay out of every secret (nothing is ever gained by breaking them out).
- `tests/secret-tell.test.js` holds the soot and the candles of the smuggler's cupboard: the wax needs its own check. Each new secret needs three checks: `notice.mjs` has what it shows on the screen for at least 1.5 s on the main route (or the owner's saves say they do it anyway), a robot opens it, and nothing else opens it.
- The lines in quotes are drafts, held to `design/LORE.md`; none of them explains the bell.
