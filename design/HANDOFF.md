# HANDOFF: start here in a new chat (written 2026-12-23)

For any AI (Claude, GPT, Gemini) picking up HUSHFALL with none of the earlier conversation. It says where things stand and which files to open. **The list of work lives in one place, `design/REMAINING_WORK.md`, "The list"; this file does not repeat it.**

## Paste this to start a new chat

```text
You are taking over HUSHFALL, a browser FPS in D:\Doom, on branch quay-bell. Read AGENTS.md first (the rules), then design/HANDOFF.md (where things stand), then "The list" at the top of design/REMAINING_WORK.md. Run git status. Tell me in five lines what you understand is next and what you would do first. Do not change anything until I say go.
```

**You are not expected to remember anything.** The rules are in `AGENTS.md`, what a machine can check is in `tests/`, taste is in `ART_BIBLE.md`, what a person saw is in `PLAYTEST_NOTES.md` and `D:\Doom_bugs`. Joseph has the last word. Leave what you learn in the same places (`AGENTS.md`, "Who carries what").

## Where it stands

- **Newest (2026-12-31): level 8, the Bell Tower, is built in full (PT-158) and waits for the owner's first Easy play of the beautiful version.** The whole cast and the last boss are sculpted (PT-152 to PT-157). After it: the rest of campaign 1, one level at a time, each drawn and its tune heard before it is built.

- **Newest (2026-12-30): level 7, Signal House, is built, played once on Easy and mended after it (PT-148); it waits for their second play. The factory stands (PT-149): guards, rules by part in `.claude/rules/`, recipes in `.claude/skills/`, the line between engine and game.** Not using Claude Code? Run `node tools/dev/guard.mjs` by hand (AGENTS.md, "The guards") and read the rules page of the part you touch. Pushing `quay-bell` is allowed when a piece is finished; `main` never without the owner's word.

- **Newest (2026-12-29, evening): melee is a way to play, blocking is taught in the fight, and a brute out of a pod is no longer three rounds (PT-139).** Next: the owner's Easy play of levels 5 and 6 with the hammer.
- **Before that (2026-12-29, afternoon): level 6, Ferry Terminal, was played twice on Easy and reworked after both** (`PLAYTEST_NOTES.md`, PT-137 and PT-138 in `PRODUCTION_LOG.md`); it waits for a third play. Run `level-card.mjs <ID> --all` before the owner sees a level.
- **Before that (2026-12-29): the owner on levels 1 to 5: "First five levels feel fun as hell!"** They asked for a plan for all the others: `design/THE_REST.md`, a drawing, nothing of it built. Their word: "Go one level at a time, so work on ferry terminal." It is drawn (`design/LEVEL_6_DESIGN.md`, the page `review/ferry/ferry-terminal.html`) and has two tunes to choose from. Next: their yes to the drawing and their pick of the tune; only then is it built.
- **Before that (2026-12-28, night): the owner calls levels 1 and 2 DONE.** Levels 3, 4 and 5 had their round the same night, layouts untouched at the owner's word (the bell waits until there is a pod to see, checkpoints after a long fight, dressing, light): the list is at the top of `PLAYTEST_NOTES.md`. NOT PLAYED. Next: their Easy play of 3, 4 and 5.
- **Before that (2026-12-26, evening): every gun has a clip and is reloaded by hand, all eight guns are recut, the Locker sells clips and quicker hands (PT-126). Not played.** Next: their Easy play of levels 1 to 3.
- **Before that (2026-12-26, afternoon): the owner played levels 1 to 5 on Easy and found 13 of 21 secrets, none of five on level 5; now E or any gun opens every one (PT-123). The HUD is rebuilt to belong to the harbour (PT-124, `ART_BIBLE.md` "The HUD").** Next: their play of level 5 on Easy with the new HUD on.
- **Before that (2026-12-26, morning): levels 3, 4 and 5 have their secrets too (21 over five levels) and their weak spots mended (PT-122). Not played.** Next: the owner's Easy play of levels 1 to 5. A sealed door answers when it is pressed (`says`).
- **Before that (2026-12-25, night): the secrets of levels 1 and 2 are BUILT, nine of them, and not played (PT-121).** Next: the owner's Easy play of both; then the secrets of levels 3 to 5 (`design/SECRETS_1_TO_5.md`, their yes is there). The laws are 45 now: every secret says what you missed, holds something, and nobody walks into it by accident. Eyes and blows stop at the whole of a shelf, not at a circle in its middle (levels 2 to 5).
- **Before that (2026-12-25, late): the owner played levels 2 to 5 and the Lighthouse Cellar on Easy; their fifteen notes are fixed, and levels 3, 4 and 5 were rebuilt after two rounds with AGY (PT-117, PT-118).** Next: their second play, on Easy. The laws are 44 now. **Nothing is pushed, on any branch, until the owner says push** ("No push", 2026-12-24).
- **Newest (2026-12-25, later): levels 3, 4 and 5 are BUILT and none of them is played.** Level 5, Lamplighter Hill: `design/LEVEL_5_DESIGN.md`. The owner said yes to its tune (theme `round`, in the level) and to the pod that carries you (in the winch yard; PT-115). A body that goes over an edge falls and is hurt: ON, their play decides (`edges: true` in the map turns it off). **LEVEL 6 IS A NO-GO until they say so ("no go on level 6 yet", 2026-12-25), not even a drawing.** They asked for promo pictures and videos instead: `review/promo/` (on disk only, not in git). A new tune is always sent as an mp3 BEFORE it goes into a level.
- **Before that (2026-12-24, night): levels 1 and 2 are played and liked, their balance settled; what they taught is law (`design/LEVEL_REQUIREMENTS.md`, 42 rows with tests); level 3, Fishmarket Rows, is BUILT (`design/LEVEL_3_DESIGN.md`) and waits for the owner's play.** They want as many levels as possible in three days (from 2026-12-24): one is played while the next is built. **The bell of level 1 is the last boss** (`design/THE_LAST_BELL.md`). Level 4 is a drawing that waits for their yes (`design/LEVEL_4_DESIGN.md`). A stranger will see only the levels that are out, and no legal screen (below). All of it is local: the owner said "No push", which stands over the line about pushing below.
- **The public game is version 1.0.1** (`main`). Everything since is on branch `quay-bell`; GitHub has an older state of it as a backup. No push at all since 2026-12-24 until the owner says so; never push `main` without the owner's word, because the website publishes from it.
- **Newest (the night of 2026-12-23): levels 1 and 2 load at once, on a phone line too (each level fetches only its own paintings), leak nothing, are dressed, and hits show (PT-104). NOT PLAYED.** Next: the owner plays both on Easy.
- **The work is on level 2, Customs Hall (C1E1M02), since 2026-12-23 at the owner's word.** They played version 5 (PT-101) and approved a plan for more. Version 6 and Marrow Quay version 21 were PLAYED (PT-103): they love the pod and the fall. Its notes are fixed. Next: polish levels 1 and 2 (`design/POLISH.md`); level 3 waits, with `design/THE_TAKING.md`.
- **Last full test run (2026-12-23, after round 1): 1,950 pass, 1 known failure; after rounds 2 and 3, 1,949 of 1,954 with everything but this one then fixed and rerun**. The known failure was C2M27 Fault Line's bridge, fixed since (`54435a5`).
- **The browser evidence is stale** (AGENT_VERIFIED 0 of 68) until one long regeneration, which needs the owner's named yes.
- **The owner's last two full runs, on Easy:** 45 and 9 damage, both ending on full health and armour, about 60 frames a second. That was with luck deciding the loot; since round 1 only 8 marked crates drop anything. Watch whether Easy has its bite back.
- **Before that (2026-12-23): Marrow Quay version 20 is built and NOT PLAYED:** the ferry ending, photo mode (F7), the stone dock, gulls and smoke, saves that keep broken things broken, sounds muffled by walls (PT-099). Next: the owner plays it on Easy and keeps or bins the ferry ride.
- **Before that (2026-12-23, evening): the owner played version 18 and called it close to 8/10.** Their five reports are fixed in version 19 (PT-098); what they want next is their answer to the suggestions there.
- **What was in flight before that:** rounds 1 to 3, the climb (map version 18) and thirteen new monster bodies are BUILT, the monsters SEEN in the real game, and NOT PLAYED. Next: the owner plays Marrow Quay and looks at the monsters (a pictures sheet of old beside new); fix what they report.
- **Shaders:** `glsl-check.mjs C1E1M01` passed on the owner's card for version 20.

## Letting levels out, one a week (the owner, 2026-12-24)

Their words: maps that are not done are "setup as "Being refined and reworked, to be released soon"? So we can work week by week". On the finished page only the levels in `OUT` (`src/game/release.js`) can be entered. The rest stand on the Levels page, locked, with those words.
1. The owner plays a rebuilt level and says it is good. Only that puts its id into `OUT`; `tests/release.test.js` refuses a level that is not rebuilt, or a gap in the order.
2. Who finished the last open level finds what comes next and a big **Follow / Notify me** button on the results screen itself (their words: "Don't hide it in a menu"). What they carry is saved for the locked level, so Continue walks them in with it on the day it opens, whatever was rebuilt meanwhile.
3. On this computer everything is open. `http://localhost:5173/?public` shows the game as a stranger gets it.
4. **Before the first push to `main`:** the owner's word; the README and the page's description still say 68 maps can be played now; one regeneration of the browser evidence (its own yes); a check of the finished build (`npm run check-dist`, `probe-build.mjs`). Whoever has an old save deep in the campaign sees Continue locked, and a new game writes over that save.

## Decisions already made (do not reopen)

| Subject | The rule |
|---|---|
| Difficulty | Easy is the measure ("challenging but not overwhelming"). Normal about 1.5 times that, Hard about 2 times. Easy keeps every creature. |
| Secrets | Hidden things must be NOTICEABLE. Reviewers call them too obvious; the owner wants them so. |
| Breaking things | Walls stay solid (a cracked secret wall falls down). Any prop, light or window pane should break. Wreckage clears itself. |
| Loot | Crates that are marked ALWAYS drop, everything else breaks for fun. In the map: `supply: true` on a prop. |
| The bell | It opens the nearest pods. It rings when the player takes a key or a new weapon, when things go quiet, and (new, the owner, 2026-12-23) when it is SHOT. It cannot be destroyed until the last level, where shooting it down wins the game: it IS the last boss, the flower of the Root Bell (the owner, 2026-12-24; `design/THE_LAST_BELL.md`). It must never be an annoying sound. |
| Tone | An old-school shooter first: "the shooting is the point". Not a Doom copy. |
| Release | Free on GitHub Pages. No store. |
| Art | Made by code only: Three.js shapes wearing textures painted by p5.js. No downloaded or AI-generated pictures or models. |

## Working with the owner

- Not a coder. Explain in plain words, define jargon, be blunt, have an opinion. Hand over finished things to play, not chores.
- They run the critique loops: give the thing, its weakest part and one ready-to-paste review brief.
- They play and press F9. Read the newest folders in `D:\Doom_bugs` (`note.txt`, `report.json`, `shot.png`); folders ending in `-play` are the record of a whole run.
- Ask before: money, deleting, publishing or pushing, heavy graphics-card use, an overnight run, any headless-Chrome job, a real question of taste.

## Traps that cost time

- **Short hidden-browser looks at the game are allowed (standing yes, 2026-12-23, limits in AGENTS.md "Machine load"); long Chrome jobs still need a fresh yes.** `tools/dev/shoot-beasts.mjs` films the monsters. Check without a browser instead: `node tools/dev/rast-scene.mjs` (a picture of a level), `rast-creature.mjs` (a monster), `glsl-check.mjs C1E1M01` (do the shaders compile), `sfx-render.mjs <folder> <sound,...>` (a sound as a WAV, with numbers).
- **The baked light belongs to one version of the level.** Change the map, `quayworks.js`, `props_quay.js` or the bake tool, then run `node tools/bake-light.mjs C1E1M01` (about 3 minutes).
- **The owner's own game server is running.** Never stop it, and never kill node or Chrome by name.
- **Line endings are mixed.** Do not run prettier over `src/render` as a whole, and do not use `sed -i` on documents.
- **Leave alone:** `GAMEPLAY.MD` and the `.mp4` in the root. They are the owner's, and are not to be committed.
- After any change in `src/render`, `src/game` or `src/audio`: `node --test tests/frame-loop.test.js`.
- The monsters live in a file each, `src/render/cast_<kind>.js`; `models_choir.js` is only the list (`FACTORIES`). All twenty-eight are sculpted since 2026-12-31 (PT-152 to PT-156 in `PRODUCTION_LOG.md`). The last boss, `cast_lastbell.js` (PT-157), is made too but stands in no level yet, and is kept out of that list (`APART` in `choir_cells.js`).

## Which file answers what

| Question | File |
|---|---|
| What is left to do | `design/REMAINING_WORK.md`, "The list" |
| What happened, and why | `PRODUCTION_LOG.md`, newest first |
| What the owner reported, in their words | `PLAYTEST_NOTES.md`, PT-089 to PT-096 are Marrow Quay |
| How the code fits together | `ARCHITECTURE.md` |
| Refining the monster and weapon models with GPT | `design/GPT_MODELS_BRIEF.md` |
| The story facts | `design/LORE.md` |
| The latest outside reviews, word for word | `design/audits/GEMINI_VIDEO_REVIEW_2026-12-23.md`, `design/audits/GPT_LIVING_WORLD_2026-12-23.md` (not instructions) |
