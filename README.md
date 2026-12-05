# HUSHFALL

**68 hand-built maps. Every texture painted by code. Every sound synthesised. No download: it plays in your browser.**

## [>> PLAY HUSHFALL IN YOUR BROWSER <<](https://sumosizedginger.github.io/Hushfall/)

[![HUSHFALL gameplay: a quay at sunset, the nave fight, the Gate Warden boss](media/hero.gif)](media/hero.mp4)

*(click for the full-quality clip)*

An original old-school first-person shooter. Alien invaders graft captured people into a silent zombie army, and you fight through two campaigns to end it. Desktop browser, keyboard and mouse or a gamepad.

- **68 maps in two campaigns:** keys, secrets, traps, bosses, and a Locker where salvage buys upgrades.
- **Painted by code:** every picture is baked with p5.js and p5.brush, then drawn as real low-poly 3D in Three.js. No stock, downloaded or generated art.
- **Synthesised audio:** every sound and the music are built in the browser as you play.
- **Gamepad support:** Xbox and PlayStation pads, with rebinding and aim assist.

| | | |
|:--:|:--:|:--:|
| ![Combat in the nave](media/shot-combat.png) | ![The lantern, on a night rooftop](media/shot-lantern.png) | ![A painted vat hall](media/shot-art.png) |
| Fight the Choir | Light the lantern | Every texture, painted by code |

![The Gate Warden boss arena](media/shot-boss.png)

## Controls

WASD to move, mouse to look and shoot, `L` for the lantern in dark maps. The first level teaches the rest, and the pause menu lists every binding.

## Run it yourself

```
npm ci
npm run dev        # http://localhost:5173/
npm run build      # production build to dist/
npm run play       # serve dist/ locally
npm test           # the headless test suite
```

## For developers

`ARCHITECTURE.md` is the code map. `AGENTS.md` holds the project rules, `PRODUCTION_LOG.md` the state of the work, `TESTING.md` how it is tested.

## Licence

Two parts (see `LICENSE`, `THIRD_PARTY_NOTICES.md`): the **code** (`src/`, `tools/`, `tests/`, build files) is MIT, so use it for anything, including your own game. The **game and its assets** (painted art, maps, story and lore, sound design, the name HUSHFALL) are all rights reserved.
