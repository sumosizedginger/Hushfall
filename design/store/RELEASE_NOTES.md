# HUSHFALL release notes

## V1.0.1: the movement update

You asked for better movement. Three new moves, and the arena is yours to climb.

### New
- **Hop** (Space; pad: button 0). A real jump, 1.4 m high. You keep your running speed in the air and can steer a little. Press it slightly early and it still fires when you land.
- **Crouch** (Ctrl or C; pad: button 1). Lower view, slower walk, and enemies aim lower at you. Under a low roof you stay crouched until there is room to stand. New setting: crouch can be a toggle instead of a hold.
- **Slide** (sprint, then crouch). A long skid that holds your speed, then settles into a crouched walk. No cooldown: chain them as often as you can sprint back up to speed. You can shoot the whole way. Land a hop while holding crouch and sprint and you dive straight into one.
- **Climb the scenery.** Hop over crates, tables, carts, barrels and pews, or land on top of them and stand or walk across. Enemies cannot follow you up. Walking off the edge drops you to the floor.
- **New sounds** for the hop and the slide, and captions for both.

### Changed controls
- **Use is now E** (pad: button 2). Space no longer opens doors, because it jumps.
- **Pad:** weapon load is now unbound by default and the lamp moved to a rarely used button. Both can be rebound.

### Fixed
- A hop can no longer make you immune to a falling load. If you are under it when it lands, it still crushes you.

### Good to know
- Hop is switched off on maps with open sky or vent plates (11 maps today), because their launch arcs use the same air system.
- A player who never uses any of these moves plays exactly as in 1.0.0. All 28 recorded route runs checked came out identical.
- No key gate on any of the 68 maps can be skipped by hopping (checked statically with `tools/dev/skip-hunt.mjs`).

### Not in this update
- Touch buttons for hop and crouch on phones.
- Rooms built around crouching (no map has a low roof yet).

### Honest status
Built and tested in the headless simulation, and tuned from one round of play. Not yet checked on a second machine or a real controller. Numbers live in `MOVE` in `src/engine/defs.js`, so feel changes are cheap.
