# HUSHFALL release notes

## The next version (NOT RELEASED; a draft, kept up to date as we build)

### New
- **Marrow Quay, rebuilt.** A harbour with a ferry, a town and a lighthouse, real bounced light, and a bell that opens pods full of trouble.
- **Smash it.** On the first two levels crates, barrels, shelves, signs, lamps, pictures and nearly everything else that hangs on a wall breaks, boats sink, and windows shatter pane by pane. Crates with cream straps and an orange diamond always hold something.
- **Bullet holes** that suit brick, wood, metal and glass, on every level.
- **New bodies for the whole cast**, every boss included, and deaths that depend on how you killed them.
- **The harbour fights with you.** Drop the crane's load on somebody, shoot down a lamp, set off a tar barrel (red band). Climb the cargo for a better view.
- **The ferry leaves with you on it.** Finish Marrow Quay and the bell throws everything it has left. Shoot, or watch.
- **The bell tolls every ten seconds**, and for a moment every pod it reaches glows. Shoot it then and what falls out is half dead. Shoot it in the dark and it is not.
- **Big Bell Guy** runs at you through the furniture. Make him hit a wall.
- **Gaunts that move when you look away.**
- **A mark at the edge of the screen** shows where a hit came from.
- **The map shows creatures and pods**, as far as you can see them.
- **Fights you can win with the room.** Bring the whale down on them. Push over an archive, row after row (mind the pods that hang between them). Cut the rope on the rum.
- **More blood**, and it goes where the shot went.
- **X-ray.** Press X: the picture comes apart into shapes, paint, light and ink. In photo mode X stops at each layer.
- **Windows work both ways.** What you shoot at through one shoots back, and the thin ones come through it.
- **Customs Hall, rebuilt.** Every key sets off the pods that wait for it, and the last hall holds ten. Then you leave as freight.
- **Photo mode.** F7: fly, zoom, save the picture.
- **Sounds behind walls** and shut doors are muffled.
- **A bug button.** F9 takes a picture and a note.

### Changed
- **Louder, dirtier guns**, a longer harbour tune that no longer starts over after every fight, and a hit marker you can see.
- **Quick load is now F6.** F9 is the bug button.
- Monsters can hit a player who keeps moving. Normal and Hard are set against Easy: about one and a half times and twice as hard.
- The picture is sharper by default (960). A slow machine steps down by itself.
- Supplies you have no room for no longer follow you.
- Secret doors look like doors, and the way out is a lit passage.

### Fixed
- A monster could land inside you, and then you could not move.
- Flares have real drop, and cross your aim halfway along the arc.
- The short freezes at the first explosion and the first flare.
- Creatures stuck on ledges or inside benches.
- Broken shelves, signs and lamps stay broken when you load a save.
- Two causes of touch controls not working on phones.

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
- Rooms built around crouching (no map has a low roof yet).

### Honest status
Built and tested in the headless simulation, and tuned from one round of play. Not yet checked on a second machine or a real controller. Numbers live in `MOVE` in `src/engine/defs.js`, so feel changes are cheap.
