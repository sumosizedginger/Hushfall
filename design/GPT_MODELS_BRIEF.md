# Refining the models with GPT (written 2026-12-23)

> **2026-12-31: out of date.** The whole cast is sculpted anew, a file each (`src/render/cast_<kind>.js`); kept for its rules only.
>
> **2026-12-23, later the same day: all thirteen of these monsters have new bodies now, the Marksman too.** So the test is no longer "replace a plain one" but "beat a good one": GPT redoes the Marksman without seeing ours, and the owner picks. Everywhere below, "still in its old body" is out of date, `models_choir.js` means `models_kept.js` for Marksman, Bulwark, Zealot, Acolyte, Mender and Weeping Mother and `models_great.js` for the Resonant, Sub-Cantor and the bosses. Triangle ceilings: 3,200, but Grand Cantor 4,800 and Gate Warden 4,100. Meshes: Gate Warden 40.

An experiment the owner wants to try: can another AI improve the monsters? The current ones are liked, so nothing is replaced unless the owner prefers the new one side by side.

## How to run it (for the owner)

1. Start with ONE monster, the **Marksman**. It still has its old body, it is the plainest one (a poncho on two sticks), and it first appears in Episode 2, level 2. Nothing the owner already likes is at risk.
2. If GPT can open the project folder (Codex), paste prompt A. If it is an ordinary chat, paste prompt B, with the picture and the code it asks for (Claude can prepare both).
3. Bring back what it made. Claude checks it against the rules, puts old and new side by side, and the owner picks.

**The trick worth learning:** have Claude redo the same monster from the same brief, then judge the two pictures without knowing whose is whose. That tells you which AI is better at this job, not which one you like more.

## Prompt A: GPT with the project folder

```text
You are a creature designer and Three.js modeller on HUSHFALL, an old-school browser FPS. Work in D:\Doom, but in your OWN git worktree and branch called gpt/marksman, made from the tip of branch quay-bell. Do not touch the main checkout, do not push, do not run a browser, do not stop any running program.

Read first: AGENTS.md, design/GPT_MODELS_BRIEF.md ("The rules a model must obey"), design/LOOK_BIBLE.md, and in src/render/models_choir.js the finished bodies tollbearer, gaunt, chorister and sexton. Those four are the quality bar.

Task: redesign ONE monster, the Marksman: the function marksman() in src/render/models_choir.js. Shape and poses only.

Before coding, give me three one-line ideas, each built on one unforgettable image, and say which you would pick and why. Then build that one without waiting.

Look at your work as you go:
node tools/dev/rast-creature.mjs out.png marksman --views=front,three,side,back,walk,dead
Do at least three rounds of look, criticise, fix. Run the checks listed in the brief.

Give me: the before and after pictures, what you changed, its weakest part, and any rule you could not meet. Never loosen a test to pass it.
```

## Prompt B: GPT in an ordinary chat

```text
You are a creature designer for HUSHFALL, an old-school browser FPS with a painterly, inked look. Monsters are captured people that aliens have turned into living musical instruments. They are built in code from simple shapes (tubes, cones, bells, lumps, cloth strips) and must be recognisable as a black silhouette from 20 metres.

Attached: pictures of one monster, the Marksman, and of four finished monsters that set the quality bar. The Marksman is an alien sniper with a reed-rifle and a lichen-grey cloak, 2.5 metres tall. It must keep its size and its rifle.

1. Say bluntly what is weak about the current body.
2. Give three redesigns, each built on one unforgettable image. For each: the silhouette in one sentence, how it stands, how it moves, how you can tell it is about to shoot, how it dies.
3. Pick one and describe it part by part, with rough sizes and positions in metres, so a programmer can build it from simple shapes.

No copyrighted characters. No gore for its own sake. If you cannot see something in the pictures, say so.
```

## The rules a model must obey

**Where it lives.** Every monster is one function in `src/render/models_choir.js`, listed in `FACTORIES` at the end of that file (Resonant, Hive Cantor, Root Bell and Root Anchor are in `models_hive.js`). It calls `makeCreature(tex, build, pose)` from `src/render/choir_kit.js`: `build(R)` makes joints and shapes, `pose(p, J, R)` moves the joints. `mender()` is the shortest complete example.

**The shape kit** (`R.` in `build`): `joint limb cyl cone box ico sph lathe pleat bell tube lump rag tor echo ring`.

| Rule | Limit | Held by |
|---|---|---|
| Size stays: the drawn height matches `defs.js` | within 0.10 m | `hit-volume-fair` |
| The body fits the volume shots hit | 85% of it inside; the volume at most 0.15 m wider than that needs | `hit-volume-fair` |
| Cost | 32 meshes awake (Graft-Mother 56, Weeping Mother 46, Grand Cantor 40), 3,200 triangles | `choir-rigs` |
| Its own outline | overlaps any other monster by less than half | `silhouettes` |
| Paint | only the colours already in its own sheet (`choir_cells.js`); a new colour needs a repaint, which needs the owner's yes | `choir-rigs` |
| Feet on the ground, bodies on the floor | never write to `root`, only to joints and `rig` | `rig-grounding` |
| No sudden jumps | no joint turns more than 0.5 rad in one frame | `pose-smooth` |
| The attack warning must read | its timing is the simulation's; do not change `defs.js` or `src/engine` | `kills`, `pose-smooth` |

Taste, from `LOOK_BIBLE.md`: every creature is an instrument that has been tuned. Big shapes and big light-and-dark shifts survive the ink; hairlines do not. Teal is light, never paint. The front faces +z.

**The checks** (a few seconds, no browser):

```powershell
node --test tests/choir-rigs.test.js tests/silhouettes.test.js tests/rig-grounding.test.js tests/hit-volume-fair.test.js tests/pose-smooth.test.js tests/kills.test.js tests/entityflag.test.js
```

Then `node --test tests/frame-loop.test.js`. The offline picture has no ink and no final lighting: it judges shape, not the finished look.

## Which monsters, in order

Still in their old bodies, most useful first. "Levels" counts the levels that use it.

| Monster | Function | Levels | First met | Height |
|---|---|---|---|---|
| **Marksman** (the test case) | `marksman` | 7 | C1E2M02 | 2.5 m |
| Bulwark Shell | `bulwark` | 30 | C1E3M04 | 1.85 m |
| Zealot | `zealot` | 20 | C2M09 | 2.3 m |
| Cantor Acolyte | `acolyte` | 13 | C1E3M05 | 3.0 m |
| Mender | `mender` | 9 | C1E4M06 | 1.4 m |
| Weeping Mother | `weeping` | 8 | C1E3M04 | 3.3 m |
| Gate Warden (boss) | `gatewarden` | 1 | C1E4M08 | 7.2 m |
| Root Bell (the last boss) | `rootbell` | 2 | C2M29 | 4.7 m |
| Grand Cantor (boss) | `grandcantor` | 1 | C1E3M08 | 6.2 m |
| Graft-Mother (boss) | `graftmother` | 1 | C1E2M08 | 4.2 m |
| Hive Cantor (boss) | `hivecantor` | 1 | C2M24 | 3.9 m |
| Sub-Cantor | `subcantor` | 1 | C2M16 | 3.8 m |
| Resonant (a man chained to a gong) | `resonant` | 3 | C2M21 | 2.55 m |
| Brood Vat, Reed, Seal, Bell node, Cradle feeder, Root anchor, Vael civilian | same names | few | | |

Already redesigned, and the quality bar: Tollbearer, Bellhand, Gaunt, Drone-Gill, Chorister, Sexton, Warden-Graft, Cantor. Only touch these if the owner asks.

Weapons and props can go the same way later: guns are in `src/render/models_*.js` (look with `rast-weapon.mjs`), Marrow Quay's props in `src/render/props_quay.js` (changing those means baking the light again).
