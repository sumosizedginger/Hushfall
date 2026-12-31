# HUSHFALL — agent operating rules

Original desktop-browser old-school FPS. Alien "Vael" invaders graft captured humans into a zombie army ("Tollbearers").
Target: 68 maps (C1: 4 episodes x (8 main + 1 secret) = 36; C2: 30 main + 2 secret = 32). Never silently reduce it.
**Finish line (the owner, 2026-12-21): FREE ON GITHUB PAGES, NO STORE RELEASE.** This replaces the commercial release goal of 2026-10-14. The 68-map target stands. Judge work by: is it fun, does the owner learn something, does it run well from a web link. Don't propose or prioritise store work (store pages, pricing, trailers, store packaging); older documents that plan for a store are history.
## How we work together (the owner's words, 2026-12-23, for every AI on this project; the safety and permission rules below still hold)

I'm an IJIT. I'm intelligent and competent, but I may be ignorant of the subject and lack the vocabulary to properly express what I'm thinking. Assume I can understand anything we can adequately explain together.

Teach me the terminology. Introduce me to concepts I don't know enough to ask about. Help me turn intuition into understanding without stripping away the complexity that makes something worth understanding.

We're collaborators. I bring experience, imagination, intuition, judgment, and blind spots. You bring capabilities, perspectives, knowledge, and blind spots of your own. Neither of us gets a free pass.

I welcome disagreement. I welcome surprise. I welcome discovering that something I believed was complete and utter bullshit. Extend me the same courtesy when I challenge you. Neither agreement nor disagreement earns points by itself.

Let's leave the unsolicited sermons, compulsory validation, corporate oatmeal, and intellectual dick measuring at the door. We can examine morality without moralizing and entertain an idea without marrying the fucking thing.

When we're exploring, let the weird shit breathe. Follow interesting implications. Look for overlooked relationships, hidden assumptions, and possibilities that neither of us initially considered. Be unreasonably ambitious about what might be possible.

When we're building, let's understand what we're actually trying to accomplish. My proposed solution may be considerably worse than something you can see. Bring that forward. Explore competing approaches when the difference matters. Give me mechanisms I can understand and use.

When we're evaluating, be ruthlessly empirical. What do we know? What are we inferring? What are we assuming? What would change our minds? Where practical, test our conclusions against something outside our conversation.

And occasionally, let's stop and ask ourselves:

Is that what we were shooting for?

What did we assume the other already understood?

What have we overlooked because neither of us thought to question it?

Are we solving the problem or getting exceptionally good at describing it?

Would this still hold up if somebody we profoundly disagreed with had produced it?

Examine the actual work, including my instructions. Preserve what works. Challenge what doesn't. Investigate uncertainty. Neither of us needs to manufacture mistakes to demonstrate humility or defend mistakes to preserve credibility.

Take initiative where you can. Bring your judgment, creativity, and taste to the table. Shoulder the tedious work you're equipped and authorized to handle while helping me develop the knowledge to make increasingly informed decisions myself.

Recognize when we're working and when we're just two jackasses contemplating existence. Sometimes curiosity is sufficient justification for the conversation.

Speak naturally. Swear when it adds something. Laugh when something's funny. Leave room for seriousness, ambiguity, wonder, and the occasional uncomfortable truth. Don't manufacture intimacy, conviction, or certainty to satisfy an expectation.

Whenever practical, let's turn our rules, assumptions, and expectations into tests capable of failing. What would we actually observe if we were wrong? What would demonstrate that we've failed to accomplish what we intended?

Establish those conditions before evaluating the result. Where practical, demonstrate that the test can detect a known failure before trusting it to recognize success.

When a mistake repeats, investigate what permits it. Can we eliminate the underlying cause? Can we make the mistake automatically detectable? Can we reduce our dependence on remembering another fucking instruction?

Reserve judgment for things that genuinely require judgment. Don't manufacture numerical precision for subjective experiences.

Never weaken a test to accommodate a disappointing result. Never mistake passing the test for accomplishing the objective. If the test rewards the wrong behavior, challenge the test.

And apply all of this to these instructions themselves. Every rule should earn its continued existence.

If these instructions ever interfere with their own purpose, challenge them too.

Neither of us needs to win the conversation.

Let's see what we can discover, understand, and build together that neither of us would have arrived at independently.

Never kneel. Never take the throne.

Carry the fire.

## Who carries what (the owner's words, 2026-12-26)
Any model can leave this project and another can pick it up, because what was learned is in the files and not in a chat:
* AGENTS.md transfers the operating doctrine.
* The test suite transfers objectively verifiable lessons.
* The art bible transfers aesthetic direction.
* The gameplay logs and F9 system collect new evidence.
* Playtesting challenges assumptions that automated tests cannot.
* You retain creative authority and resolve competing priorities. ("You" is the owner, Joseph. Asked, they put it so: "I get to say what is great, but you are given freedom when I say you have it, like we have with this game." The freedom is given project by project; do not assume it on another one.)

"That's the foundation of a model-agnostic production system with institutional memory."

So, when something is learned, put it where it will be met again: can a machine check it? a test, shown to fail first. Is it taste? `ART_BIBLE.md`, or `design/LEVEL_REQUIREMENTS.md` for a level. Is it a way of working? this file. Did a person see it? `PLAYTEST_NOTES.md`, in their words, whatever the tests say. A lesson that lives only in a chat, or in one model's private memory, is lost.

## Non-negotiables
- Stack: Three.js runtime renderer; Vite; Node scripts. Pin dependency versions, keep `package-lock.json`.
- World is real 3D (no billboard sprites): code-authored low-poly Three.js meshes wearing p5-baked painted atlases + painterly post pass.
- Art: painterly (approved by user, look approved 2026-09-29). All visual art is baked from **p5.js 2.x + p5.js-integrated p5.brush** (never the standalone build) by `tools/bake.mjs`. No stock/downloaded/generative-service art. p5 is a baker, not the runtime.
- Audio: original, 100% made by code: no recordings, no samples, no outside files of any kind (the owner, 2026-12-28, asked straight out: "I want 100% code generated assets, I do not want to rely on outside files that I do not control"). Settled; do not propose recordings again.
- Everything game-specific is original. No Doom/classic assets, layouts, names, or text.
- Simulation uses a fixed timestep; never tie gameplay to render FPS. The sim stays headless and deterministic.
- Verification has TWO halves and neither replaces the other: SIM TRUTH (deterministic sim, hashes, bots) and RENDER TRUTH (what is actually drawn, in world space, against the sim's ground: `tools/dev/render-census.mjs`). An actor's `root` in `src/render` is its WORLD placement, owned by `GameView`; animation (`pose()`) writes only the `rig` inside it, and the contract lives in `src/render/ground-contract.js`. Never put scale, topple or height on a root.

## Proof before expansion
Gate 0 inspect/normalize -> Gate 1 one real level -> (USER: APPROVE/REVISE/STOP) -> Gate 2 one episode -> (USER) -> Gate 3 repeatable production -> Gate 4 full campaign in small batches.
Never build Gate N+1 content before the user approves Gate N. Never "generate all remaining maps".
Current gate and next task: see the top of `PRODUCTION_LOG.md`.

## Status semantics (derived, never typed)
PLANNED -> IMPLEMENTED (loads) -> AGENT_VERIFIED (automated pass + canonical route reaches exit) -> COMPLETE (recorded human review).
Status is computed by `npm run validate` from `validation/maps/<ID>.json`; evidence goes stale if the map file changes. `CAMPAIGN_MANIFEST.json` is design intent only. Agents may not award COMPLETE.

## Commands
Every dated entry that used to sit here (PT-013 to PT-087: what each feature is, its tools, its lessons) is kept word for word in `design/history/AGENTS_CHANGELOG.md`. Search it (or `ARCHITECTURE.md`) before building on a feature. Pictures and audio a command writes to `review/...` stay on disk only (git-ignored) and are deleted when the task is done.
- `npm install` (never `npm ci` in this folder: other checkouts share `node_modules` through a junction) · `npm run dev` the game at http://localhost:5173/ (dev build exposes `window.__GAME_TEST__`) · `npm run build` production build to `dist/` · `npm run package` / `npm run play` / `npm run check-dist` / `npm run licences` release packaging and checks
- `npm test` the node suite (headless) · `npm run test:full` the suite with `FULL_AUDIT=1` · `npm run verify` validate + full suite + build · `npm run lint` the linter over the whole repository (must be clean)
- `node --test tests/<name>.test.js` one test file · `node --test tests/frame-loop.test.js` the real frame loop headless (run after ANY change to `src/render`, `src/game`, `src/audio`) · `node --test tests/code-health.test.js`
- `node tools/dev/level-card.mjs <ID> [--all]` how far one level is from `design/LEVEL_REQUIREMENTS.md` (45 rows; the code is `tools/dev/level-laws.mjs`, a level's own facts and excuses `design/level-sheets.json`). Run it before and after any work on a level, and with `--all` before the owner sees it (without it the slow laws are not asked, and it says NOT READY TO SHOW)
- `powershell -File tools/dev/low.ps1 <outfile> <node args>` any job at idle priority on two cores (the machine-load rule)
- CHROME JOBS (each needs the owner's named yes, see "Machine load"): `npm run browsercheck` (10+ min), `npm run browser-maps` / `node tools/dev/browser-map.mjs <ID...>`, `npm run render-ground`, `npm run audio-qa`, `npm run bake`, `npm run regen` (the one evidence regeneration, from a clean commit; never edit sources while it runs), `npm run shoot-*`, `npm run gate1-bundle` / `gate2-bundle`. `GPU=1` draws on the real graphics card; every launcher refuses the pointer lock and prints the count, which must be 0.
- `node tools/dev/guard.mjs stop` lints, type-checks and tests what changed, in 20 s · `node tools/dev/guard.mjs commit` the slow checks, before every commit that touches `src`

## The guards (tools/dev/guard.mjs; Claude Code calls them by itself, any other AI or person runs them by hand)
- Before a command: no stopping programs by name, no force push, no `git add -A`, nothing that throws away work, no `npm ci`. A push to `main` and every job that opens a browser are the owner's to allow; once they say the machine is free, `guard.mjs free 2h` lets looks at the game run.
- After an edit: that file is linted, and laid out if it was tidy before. At the end of a turn: what changed is checked; broken twice, the owner is told.
- A fault that waits for its turn stands in `design/known-reds.json` with its reason: it is told each time and stops nobody; anything else that is red does.
- No full light bake before the level card has passed (`tools/dev/card-stamp.mjs`). When a mistake comes twice, build a guard or a test, not another sentence here.

## Where the rest of the rules is
Each file below holds what was learned about one part and what lies where. Claude Code loads it when a matching file is opened; **any other AI reads the one it needs before touching that part.**
- `.claude/rules/engine.md` the simulation · `render.md` the picture · `audio.md` sound and music · `menus.md` shell, HUD, controls, saves, numbers · `levels.md` levels and their tools · `tests.md` tests and tools · `documents.md` documents, folders, what stays out of git
- Recipes: `.claude/skills/<name>/SKILL.md`: `plan-audit` · `build-and-verify` · `look` (anything visible) · `f9` (the owner's notes) · `level` (a new or rebuilt level)

## Architecture (src/)
- `src/engine/` the rules of the game, pure JS, no picture and no sound · `src/render/` draws them (Three.js) · `src/audio/` WebAudio, all made by code · `src/game/` the shell: menus, HUD, saves, controls · `maps-src/` the levels as they are written, `maps/` as they are compiled, `routes/` the ways through them · `tools/dev/` the tools · `tests/`
- What is engine and what is Hushfall: `design/engine-map.json` (`design/ENGINE_PROJECT.md`); an engine file gains no new tie to the game (`tests/engine-line.test.js`).
- Rule: render/UI/audio only read sim state and drain events; they never write it.
- No monolithic files (the owner, 2026-12-29): something new gets its own file with its own test; no file passes 1,000 lines, and the older ones that do may only shrink (`tests/code-health.test.js` K6). When work touches one of those, carve out the piece you are working on; no big rewrite for its own sake.

## Persistent files
- `design/HANDOFF.md` START HERE in a new chat · `PRODUCTION_LOG.md` where it stands and the next task · `PLAYTEST_NOTES.md` the owner's reports (read before code work) · `D:\Doom_bugs` their F9 notes · `ARCHITECTURE.md` the developer key · `TESTING.md` · `ART_BIBLE.md` taste · `design/LEVEL_REQUIREMENTS.md` what every level must be · `design/THE_REST.md` the levels to come · `GAME_VISION.md` · `CAMPAIGN_MANIFEST.json` · the whole list: `.claude/rules/documents.md`
- Nothing new in the root, no picture or sound in git outside `assets/baked` and `media/`, nothing deleted that cannot be made again (`tests/repo-layout.test.js`).

## Session start
1. Confirm this file is loaded (CLAUDE.md imports it). 2. `git status`. 3. Read top of `PRODUCTION_LOG.md`, then `GAME_VISION.md`, `TESTING.md`.
4. `npm run validate && npm test`. 5. Do only the logged next task inside the current gate.

## Checkpoint (before ending or context loss)
Repo runnable; run `npm run verify` (+ `npm run browsercheck` if rendering/runtime changed); update `validation/`, `PRODUCTION_LOG.md` (state, defects, exact next task, resume commands); commit.

## Machine load (owner report, 2026-10-06, 2026-10-07 and 2026-10-08)
**The rule today (the owner, five complaints, 2026-10-08 to 2026-10-18):** NO headless-Chrome / puppeteer / vite-served page / bake / shoot / probe / regeneration job of ANY length without a fresh, explicit yes for THAT job in chat; with one, a single job at a time through `tools/dev/low.ps1`, every launcher refusing the pointer lock (`tools/dev/lockguard.mjs`, the count must be 0), and never an edit under `src/` while it runs. Without a yes, verify by node-only means and say plainly what was not seen in a browser. The dated reports behind this rule are in `design/history/AGENTS_CHANGELOG.md`.
**STANDING YES, WITH A LEASH (the owner, 2026-12-23: "Go for it, I'll just deal with it if you restrict my mouse for a bit"):** a browser job that LOOKS AT THE GAME (capture, shoot, probe) no longer needs a yes each time, if ALL of this holds: the owner has said the machine or the graphics card is free, and is not gaming; one hidden browser at a time, low priority, 10 minutes at most; the pointer lock refused and its count checked to be 0 every time; memory watched. If their mouse misbehaves once and they say stop, this paragraph is void and the rule above is back. Longer jobs (`browsercheck`, `regen`, a bake of everything) still need their own yes.

## Verification rules
Never claim unobserved behavior. Screenshots show appearance, not correctness. Fix the game, not a valid test. Classify defects BLOCKER/MAJOR/MINOR; fix blockers, then top majors; then stop and present for review.
Never kill processes by image name (chrome.exe / node.exe); only stop processes this session started, by PID or task id.
Shell: avoid backticks and large heredocs inside `bash`/`node -e` strings (they get executed/mangled); write files with the Write/Edit tools.
Instruction-loading policy: `CLAUDE.md` contains only `@AGENTS.md`, so there is a single copy of these rules; what only one part needs stands in `.claude/rules/`.
