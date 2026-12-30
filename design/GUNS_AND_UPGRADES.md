# Clips, reloads, salvage and the Locker: the whole system

Written 2026-12-27, because the owner asked: "each time you get an "upgrade" for a gun you can start purchasing ways to make it better as you progress. WE need a
full write up for that system". Their verdict after playing levels 1 and 2 with it on Easy: "giving it ammo and reload changed the game quite a bit".

The tables are held to the code by `tests/upgrades-doc.test.js`: change a number in the game and that test prints the row to paste here.

## In one breath

You find a gun. It has a clip, and you reload it by hand. You finish a level, and the Harbour Board pays you in **salvage** (scrap, the game's money) for how well you
did. Between levels you open **the Locker** and spend it on the guns you carry. Now and then you find a **mod**, a part that changes how one gun fires, and that opens a
stronger version of the part in the Locker. Next level.

Four loops, one inside the other:

| Loop | How long | What it asks |
|---|---|---|
| The clip | seconds | Shoot now, or reload first? |
| The fight | a minute | Which gun, and is there room to reload it? |
| The level | five minutes | Look for the secret, or go for the time? Both pay. |
| The campaign | hours | Which gun do I make mine? |

## 1. The clip and the reload

| Gun | Clip | Bigger clips (tier 1, 2) | Empty to full | Most you carry |
|---|---|---|---|---|
| Flare cannon | 6 | 8, 10 | 4.3 s | 30 |
| Tidewarden scattergun | 2 | none | 1.9 s | 40 |
| Riveter | 60 | 75, 90 | 2.7 s | 200 |
| Harpoon rifle | 5 | 7, 10 | 4.1 s | 24 |
| Charge-arc lamp | 40 | 50, 60 | 2.7 s | 100 |
| Harbour carbine | 45 | 55, 65 | 2.8 s | 180 |
| Rocket line-thrower | 1 | none | 2.1 s | 12 |
| Bell-breaker mortar | 2 | none | 3.1 s | 12 |

- R reloads. "Reload when empty" is on by default; off, an empty gun clicks and waits for R.
- The flare cannon and the harpoon are loaded one at a time, so topping one up is short and can be broken off.
- A gun that is not quite empty loads quicker than one run dry, where the hands also have to work the bolt.
- Switching, sprinting or a punch breaks a reload off. Nothing is ever lost.
- A bigger clip changes how long you can fire, not how much you carry. The fork has no clip: it needs no ammunition.

| Difficulty | Reload time |
|---|---|
| Easy | x 1 |
| Normal | x 0.92 |
| Hard | x 0.92 |

However many quicker hands are stacked, a reload never drops below 0.55 of its time: the owner has to be able to see it ("they seem VERY fast").

## 2. Salvage: what a level pays

A level gets a score from 0 to 1: kills count 40%, time 35%, secrets 25% (without secrets on the map: kills 55%, time 45%). The score gives the rank, the rank pays.

| Rank | Score from | Salvage |
|---|---|---|
| S | 0.92 | 3 |
| A | 0.78 | 2 |
| B | 0.55 | 1 |
| C | less | 0 |

Secrets pay on top: up to 2 each, and 4 for all of a level's secrets together. So a level pays 7 at the very most.

Playing a level again pays only what you did better than last time, so nobody has to grind and nothing pays twice.

**From the Levels page** (since 2026-12-29, `src/game/purse.js`, held by `tests/purse.test.js`):

- You start with the guns and ammunition the level was built for, and with **your own upgrades and parts**. A gun from a later level stays behind; a part for a gun
  the level does give you works the moment you pick that gun up.
- A better run pays into your campaign, and the Locker is on the results page: what you buy there is in the level Continue opens.
- Your campaign must have finished that level once. Before that it pays nothing, and the results page says so: the pay waits for the campaign.
- The Levels page says how much of a level's salvage you have had ("Salvage 5 of 7").

## 3. The Locker: what you can buy

It is on the results page, between levels. **Only guns you carry are listed, so every gun you find opens its own shelf.**

| Sold | Salvage per tier | What it does |
|---|---|---|
| Bigger clip | 4, 8 | see the table of guns |
| Quicker reload | 4, 8 | 15%, then 28% |
| Plate carrier | 3, 5, 8, 12, 18 | armour 100 to 200, 20 at a time |

Clip and hands are bought for one gun at a time. The scattergun, the line-thrower and the mortar have no bigger clip: two barrels are two barrels.

## 4. Mods: found, then made better

A mod lies on a level and belongs to one gun. You have it for good from the moment you pick it up. Only then does the Locker sell its second tier.

| Mod | Gun | Found on | What it does | Second tier | Salvage |
|---|---|---|---|---|---|
| Double barrel | Tidewarden scattergun | C1E1S01 | Both barrels at once: twice the pellets for two shells, and a quicker reload. | A quicker reload still. | 8 |
| Spin-up | Riveter | C1E3M06 | The rate climbs while you hold the trigger, and the spread tightens at full speed. | The spread no longer grows as you fire. | 12 |
| Long chain | Charge-arc lamp | C1E4M05 | The arc chains two more jumps. | One more jump. | 12 |
| Barbed bolt | Harpoon rifle | C2M09 | A bolt pins a lunging or charging creature for a moment and staggers a Bulwark. | A longer pin, and the wound bleeds. | 12 |
| Phosphor | Flare cannon | C2M13 | The burning ground lasts twice as long, and its light reaches further. | A wider light. | 12 |
| Airburst | Bell-breaker mortar | C2M21 | The shell bursts a little wider. | Wider again. | 12 |

Special ammunition is a third thing. It is found, never bought, and T changes to it: **Slag** burns, **Rime** chills and slows, **Penetrator** goes through plate.

Not to be mixed up: every scattergun holds two shells and fires them one after the other. With the double barrel one pull fires both.

## 5. The first five levels, as a player meets it

| Level | New gun | The Locker afterwards |
|---|---|---|
| 1 Marrow Quay | Tidewarden scattergun | flare cannon, scattergun, plate |
| 2 Customs Hall | Riveter | and the riveter |
| 3 Fishmarket Rows | none (the boathook, a melee weapon) | the same |
| 4 The Drowned Chandlery | Charge-arc lamp | and the lamp |
| 5 Lamplighter Hill | Harpoon rifle | and the harpoon |

A good run pays about 5 or 6 a level: one purchase after each, sometimes two. That is the point. You choose, and somebody else chooses differently.

Everything in the Locker costs 270 salvage. The most the whole game can pay is 438. A player who mostly gets A and finds about half of the secrets can fill it towards the end.

## 6. Where it is weak (my view, nothing here is built or promised)

1. **No mod lies on levels 1 to 5.** The first, the double barrel, is on the secret level behind the hidden exit of level 4: whoever misses
   that exit has none. So the best half of the system, find a part and then improve it, is missing from
   everything a stranger can play today. The first thing I would change: one mod out in the open by level 3. The old levels' places are not sacred.
2. **Everything on sale is a number.** 15% quicker is felt less than a gun that does something new. A second tier should change what the gun does, as Barbed does.
3. **Airburst and Phosphor are thin.** "A little wider" is not a sentence anyone tells a friend.
4. **The gun does not show what was bought.** A bigger clip should look bigger in the hand.

## 7. Adding to it

- A gun: a row in `CLIPS` (`src/engine/clips.js`) with its size, steps and, if it has them, `sizes`; its motion in `src/render/reload-guns.js`. The Locker lists it by itself.
- A mod: a row in `MODS` (`src/engine/defs.js`), what it does in `src/engine/mods.js`, a pickup `mod_<id>` on a map.
- A price: `GUN_UPS` in `clips.js`, `TRACKS` and `RANK` in `src/engine/progress.js`, `tier2.cost` in `MODS`.
- Rules that stay: nothing bought is ever lost; nothing needed to finish a level is for sale; no gun and no ammunition first appears on a secret level; a new kind of
  upgrade is put to the owner in one sentence first.
- What holds it: `tests/clips.test.js`, `tests/progress.test.js`, `tests/mods.test.js`, `tests/ammoloads.test.js`, `tests/reload-look.test.js`, `tests/upgrades-doc.test.js`.
- Older records: `design/WEAPONS_AND_CONTROLS_PLAN.md` sections 15 and 16. Where they differ, this file is right.
