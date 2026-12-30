# HUSHFALL

**A free old-school first-person shooter that plays in your browser. No download, no account, nothing to buy.**

## [>> PLAY HUSHFALL IN YOUR BROWSER <<](https://sumosizedginger.github.io/Hushfall/)

[![A fight on Marrow Quay, then one in the Customs Hall](media/hero.gif)](media/hero.mp4)

*(click for the full clip; a test robot is playing)*

It is the first night of the Hush, and every soul in Port Marrow has stopped running. The Vael came in with it: they graft the people they take into an army. You are Tide-Warden Ines Calder, the only one in town who cannot hear it, and you have a flare cannon.

## Where it stands

**Two levels are open: Marrow Quay and the Customs Hall.** A later level opens when it is finished, and the Levels page lists what is coming. 68 is the plan. Rough versions of the later ones are already in this repository, and each is rebuilt before it opens.

| | | |
|:--:|:--:|:--:|
| ![A Tollbearer swings on Marrow Quay](media/shot-fight.png) | ![A close shot in the Customs Hall](media/shot-customs-hall.png) | ![The form you get at the end of a level](media/shot-form.png) |
| Marrow Quay | The Customs Hall | What you get at the end of a level |

**Being rebuilt, not open yet:**

| | |
|:--:|:--:|
| ![A Gaunt on the ice blocks of the fish market](media/soon-3.png) | ![The flooded cellars, and something large in the roof](media/soon-4.png) |
| Fishmarket Rows | The Drowned Chandlery |
| ![The road up to the beacon at dusk](media/soon-5.png) | ![Unclaimed luggage, just after it came down](media/soon-6.png) |
| Lamplighter Hill | Ferry Terminal |

## Controls

Keyboard and mouse, an Xbox or PlayStation pad, or a touch screen.

| | |
|---|---|
| Move, look | WASD, mouse |
| Fire, aim | left button, right button |
| Reload, use | R, E |
| Jump, sprint, crouch or slide | Space, left Shift, C |
| Weapons | 1 to 0, or hold Q for the wheel |
| Map and journal, pause | Tab, Esc |

Every key can be changed in Settings.

## How it is made

- **Who made it:** designed and directed by Joseph R Long. The code, the story text and the programs that paint and synthesise everything were written by Claude, an AI agent, under that direction. The credits in the game say the same.
- **Pictures:** painted by programs in this repository (p5.js and p5.brush, in `tools/baker/`), then drawn as low-poly 3D with Three.js. No stock art and no image generator.
- **Sound and music:** synthesised in the browser while you play. No samples.
- **Tests:** a robot plays every level to its exit on all three difficulties.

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
