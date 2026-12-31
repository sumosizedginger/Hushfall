---
name: build-and-verify
description: How a change in HUSHFALL is built, checked, written down, committed and backed up. Use for any change to src, tools, tests or maps.
---
# Build and verify

1. **See the fault first**: a failing test, a picture, or the numbers from the owner's own run.
2. **Build it**, new things in their own file. Never edit `src/` while a browser or vite job of yours reads it.
3. **Test only what changed**: `node --test tests/<name>.test.js`; independent files at the same time. After `src/render`, `src/game` or `src/audio`: `tests/frame-loop.test.js`. After a map: the `level` skill.
4. **Break it on purpose** and see the new test go red; put it back.
5. **Anything visible**: the `look` skill, before anybody else sees it.
6. **Write it down** where it will be met again (AGENTS.md, "Who carries what"): the top of `PRODUCTION_LOG.md`, the owner's words in `PLAYTEST_NOTES.md`, a lesson in the matching `.claude/rules/` page only if no test can hold it.
7. **`node tools/dev/guard.mjs commit`**, then `git add` the files by name, commit, `git push origin quay-bell`. Never `main` without the owner's word.
8. **Report**: what they will notice, what is weakest, what was not seen in the running game. An honest 7 of 10 ships.

The whole suite runs once before a release, not for every change.
