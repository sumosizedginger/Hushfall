---
name: level
description: Draw, build or rework a HUSHFALL level, or change anything in a map. The order from drawing to the owner's play, and why the light is baked last.
---
# A level, in this order

1. **The drawing**: `design/LEVEL_<n>_DESIGN.md`: one idea, the big fight and its question, the creature that steps forward, the gun, the secrets, what the story says. Start from `design/THE_REST.md` and from weapons, creatures and toys we have. Never the trick of the level before. **Show it, with the tune as an mp3, and wait for the owner's yes.**
2. **The map**: `npm run map:new -- <ID>`, `maps-src/<ID>.level.mjs`, `npm run build-map -- <ID>`, routes with `tools/dev/write-routes.mjs`.
3. **The place**: its own `src/render/works_<name>.js`; every piece looked at close up and from the way (`look`).
4. **The play**: `route-story`, `beat-sheet`, `pod-balance --runs=60`. Easy is the owner's level; nobody stuck, no stretch of 15 s with nobody to shoot, every shut thing says what it wants.
5. **Two rounds of outside eyes** when the owner wants them for this level (they are shown only what a player sees).
6. **The card**: `node tools/dev/level-card.mjs <ID> --all`. Mend until only row 24 (old light) fails.
7. **Then the light**: `node tools/dev/bake-box.mjs <ID> --jobs=6`, about 25 minutes, idle. It refuses without the card. Touch nothing in the level while it runs, or it was for nothing.
8. **The card again**, the slow checks, the commit. Then the owner plays it on Easy, and `f9`.

A small change to a finished level is steps 4, 6, 7 and 8. The layouts of levels 1 to 5 and 7 are liked: no wall moves.
