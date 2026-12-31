---
name: look
description: Look at anything visible in HUSHFALL (a creature, a person, a prop, a gun, a room, a menu) the way the player will, before the owner sees it. Use after every change to how something looks.
---
# Look before they do

1. **Near and far, at the game's own size.** `node tools/dev/look-at.mjs review/<name>.png <ID> --point=x,y,z --size=<its height>` (metres) draws it from 1.5, 3, 5.5 and 9 m with the real ink. Then from the side (`--from=60`). A room: `tools/dev/rast-scene.mjs`; a gun: `rast-weapon.mjs`; Ines: `rast-ines.mjs`; a creature: `rast-creature.mjs`.
2. **Open the picture and say what is there before saying whether it is good.** What would somebody who hates AI art point at first? A face: are there two eyes, a nose, a mouth, and what is the mood? Hands: do they hold it as a person would? Does anything float, or stand in something else? Does it look like boxes?
3. **Mend the worst thing, look again.** Compare with the picture from before: a repair can take away what was good (the skull lost her pits and her nose together).
4. **When the fault could come back, a test holds it**: something measurable (how much light an eye takes, how far a hand is from its sleeve), shown to fail on the bad version.
5. **What these pictures cannot say**: movement, sun shadows, how it feels. The running game needs a browser: the guard asks the owner.
6. Show them one picture, before and after side by side, and name its weakest part. Say what a test picture is.
