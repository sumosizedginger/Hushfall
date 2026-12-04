# HUSHFALL

An original old-school first-person shooter for the desktop browser. Alien invaders graft captured people into a silent zombie army; you fight through 68 hand-built maps in two campaigns.

- **Play:** open the Pages link of this repository (Settings > Pages), or run it locally below.
- **Controls:** shown in the game's first level (WASD, mouse, `L` lantern where a map is dark). Gamepads (Xbox, PlayStation) work.
- **Look and sound:** every picture is baked by code (p5.js + p5.brush) and every sound is synthesised in the browser. No stock or generated art.

## Run it

```
npm ci
npm run dev        # http://localhost:5173/
npm run build      # production build to dist/
npm run play       # serve dist/ locally
```

## Tests

```
npm test           # the headless suite (simulation, maps, render frame loop)
npm run verify     # validate + full suite + build
```

## For developers

`ARCHITECTURE.md` is the code map. `AGENTS.md` holds the project rules, `PRODUCTION_LOG.md` the state of the work, `TESTING.md` how it is tested.

## Licence

Two parts (see `LICENSE`, `THIRD_PARTY_NOTICES.md`): the **code** (`src/`, `tools/`, `tests/`, build files) is MIT, so use it for anything, including your own game. The **game and its assets** (painted art, maps, story and lore, sound design, the name HUSHFALL) are all rights reserved.
