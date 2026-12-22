# Paste into GitHub: Releases > Draft a new release

**Tag:** `v1.0.1`  (create it on the branch you merge to `main`)
**Release title:** `HUSHFALL 1.0.1: the movement update`

---

## The movement update

A first player said the game felt like it was missing a jump. So now it has one, plus a crouch and a slide, and the scenery is something you can climb.

### New
- **Hop** (`Space`, pad button 0): a real 1.4 m jump. You keep your running speed in the air and can steer a little. Press it a hair early and it still fires on landing.
- **Crouch** (`Ctrl` or `C`, pad button 1): lower view, slower walk, and enemies aim lower at you. Under a low roof you stay ducked until there is room. A setting turns crouch into a toggle.
- **Slide** (sprint, then crouch): a long skid that holds your speed, then settles into a crouched walk. No cooldown, so chain them. You can shoot throughout. Land a hop while holding crouch and sprint to dive straight into one.
- **Climb the scenery:** hop over crates, tables, carts, barrels and pews, or land on top and stand or walk across. Enemies cannot follow you up.
- New sounds and captions for the hop and the slide.

### Changed
- **Use is now `E`** (pad button 2). `Space` no longer opens doors, because it jumps.
- **Pad:** weapon load is unbound by default and the lamp moved to a rarely used button. Both can be rebound in settings.

### Fixed
- A hop could make you immune to a falling load. It now crushes you like anyone else.

### Good to know
- Hop is off on the 11 maps with open sky or vent plates, because their launch arcs use the same air system.
- If you never use the new moves, the game plays exactly as 1.0.0. 28 recorded route runs came out identical.
- No key gate on any of the 68 maps can be skipped by hopping (checked statically).
- Standing on props can change a fight, since creatures can't climb. Tell us about any room where it feels too easy.

### Status
Tested headless in the simulation and tuned from one round of play. Not yet checked on a second machine or a real controller. Feel numbers are in one block (`MOVE` in `src/engine/defs.js`).

**Full diff:** `v1.0.0...v1.0.1`
