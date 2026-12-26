# THE POLISH LIST: levels 1 and 2, as beautiful as we can make them

The owner, 2026-12-23: "I think we just focus on building it as beautiful as we can, and focus on improving my skills. After all, this is my first game. And I still want to become the flash games of the modern age with multiple games. But for now, this one. Also level 1 and 2 load slow."

Then: "I don't wanna learn how to code from you, I'm working on my SWE for that at Maestro, I'm using you to create my masterpiece! This is just the 'Fuck around and find out' stage to find out how to build!"

So: no lessons. One game at a time, this one first, and room to try wild things and throw them away. It opens fast, as a Flash game did.

| # | What | Done when |
|---|---|---|
| 1 | It loads fast. **DONE 2026-12-23**, see the numbers in `PRODUCTION_LOG.md` | `tools/dev/probe-load.mjs`: levels 1 and 2 load as fast as level 3; `probe-build.mjs`: what a stranger waits for. Each level waits only for its own paintings (`src/render/paintings.js`), so a phone line gets level 1 as fast as this computer |
| 1b | Nothing piles up in memory. **DONE 2026-12-23** | `tools/dev/probe-leaks.mjs`: every number flat after the second round; `tests/leaks.test.js` |
| 2 | Nothing to see through (done), nothing floating, poking through or flickering (built 2026-12-23, `float-hunt.mjs`, awaits the owner's play) | a whole play without an F9 note about it |
| 3 | Game feel: each gun, each hit, each death (first pass 2026-12-23: wounds, sparks, the kill's kick, the burning flare; the owner has not felt it) | one creature in an empty room is fun to shoot |
| 4 | Composition: what the eye meets on entering each place (first pass 2026-12-23: pictures, joinery, the Customs House front) | the owner can say what each view wants them to look at |
| 5 | Every big fight asks its own question (built 2026-12-24, see the table below; `tests/finished-levels.test.js` holds it for every finished level) | the owner can tell the fights apart from memory |
| 6 | Sound: the space, the hits, the quiet | nothing annoys, nothing is missed with the eyes shut |
| 7 | Weak laptops and Firefox (first pass 2026-12-24, imitated: with this processor at a quarter of its speed both levels' worst views are under 12 ms, `probe-weak.mjs`; no real laptop, and there is no Firefox on this computer) | measured there, not assumed |
| 8 | Somebody new plays while the owner watches and says nothing | they finish both levels without help |

## The questions (2026-12-24, the owner: "YES!")

| Fight | What it asks |
|---|---|
| Marrow Quay, the yard | who do you drop the crane's load on, and from how high do you shoot? |
| Marrow Quay, the gun shed | when do you bring the whale down? |
| Marrow Quay, the hall | they shoot back and climb in through the windows: where do you stand? |
| Customs Hall, the bond store | can you hold the shot until they are in the lane? |
| Every pod on both levels | shoot it now, in the dark, and wake its neighbour, or wait for the glow? |
| Customs Hall, the Long Room | the brass key lets Big Bell Guy out: which wall do you make him hit? |
| Customs Hall, the registry | spend the stacks now, or keep them? |
| Customs Hall, Dispatch | ten pods on one cord: fight, or run for the shutter? |

## What the two levels taught, as a switch

**The whole standard is `design/LEVEL_REQUIREMENTS.md` since 2026-12-24: 44 rows, each with the owner's words behind it and what checks it.** `node tools/dev/level-card.mjs <ID> --all` tells any level how far it is from it.

A level says `smash: true` when it is rebuilt to this standard. From then on `FINISHED` in `tests/helpers.js` lists it, and every law asks it: something to bring down in each big fight, nothing that hangs for nobody, nothing that falls by accident, keys with pods of their own, most of them in pods, windows that are holes, no shader made in the middle of a fight, one fair shot, roofs and walls without gaps, light that is up to date. With `FULL_AUDIT=1` also the measure: Normal about one and a half times Easy, Hard about twice.

The bar for the public page is the owner's: "polish until I say FUCKIN' A HELL YEAH!"

Then level 3 (`design/THE_TAKING.md`), with the owner's Gemini tool (`agy`) as a second pair of eyes on its pictures, as on the night shift; every fault it names is checked before anything is built on it. Nothing goes to `main` until the owner says so.
