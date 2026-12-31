---
paths:
  - "src/audio/**"
  - "design/music/**"
  - "tests/foundry.test.js"
  - "tests/made.test.js"
---
# Sound and music (src/audio)

## Learned here (each cost us something once)
- Code only, for good: no recordings, no samples, and no simulated voices ("we need noises that do what is needed").
- A new tune or sound is sent to the owner to hear BEFORE it goes into the game. Nothing they dislike goes in.
- Music: hummable, dread, epic. No RPG town music, no slow openings, nothing shrill. Low men's voices, fight beats, big changes; every piece its own band.
- A shot is a POP and then a BOOM: full in every octave, no sliding note (that is a laser), no lone low thump (that is a kick drum).
- The bell must never become annoying: it is heard only when pods open in the player's own room.
- No AI judges a sound: the numbers say whether it is broken, the owner says whether it is good.
- Node does not run the audio engine's live half: `tests/frame-loop.test.js` does, with a stand-in. Run it after any change here.

## What is where
- `audio/foundry/` the sounds being made again, sample by sample in plain JS (materials, throats, guns, beds, band; `second.js` = the second round; `third.js` = noises made for the job each one does, with `flesh.js`, no voices at all: the owner's word); nothing goes into the game before the owner has heard it and said yes; what has their yes is listed in `audio/made.js` (made while the menus are up, played from memory) and `audio/bandroom.js` (a theme played by the foundry's band). `flare.js` = the flare's shot and burst; every pick is in the game, nothing waits (what they like: metal, wire, chain, torn skin, starting at once; never a voice). Tests `tests/foundry.test.js` `tests/made.test.js`
- `audio/` WebAudio, all procedural: `synth.js` (recipes, run on any context), `events.js` (sim event -> sounds, pure/testable), `engine.js` (graph, unlock, positional play, footsteps, tension), `music.js`, `ambience.js`. It only reads sim state and drained events.
