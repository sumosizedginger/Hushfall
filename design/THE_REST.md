# THE REST OF THE GAME: level by level, from Ferry Terminal to the last bell

The owner, 2026-12-29, after calling the first five levels "fun as hell": "we need a plan, level by level, for the rest of the levels. We need to use all monsters, place all guns, make all "mods" and "ammo types" available through secrets". And: "Remember we have been redoing all maps and placement of weapons to make it something that helps finish the loops within loops."

**Status: a drawing. Nothing in it is built.** `node tools/dev/rest-check.mjs` checks this page against the game: every level is here, every monster, gun, mod and ammo type has a place, no part comes before its gun, and no two levels in a row have the same big trick. Levels 1 to 5 and the Lighthouse Cellar are done and are not touched.

## 1. The loops, and what each prize is for

| Loop | How long | What feeds it |
|---|---|---|
| The clip | seconds | special ammo and mods change what a full clip can do |
| The fight | a minute | one question for each big fight, and one thing in the room that answers it |
| The level | minutes | a secret found EARLY holds the thing that makes the big fight LATER easier |
| The gun | three to eight levels | find the gun, find its ammo, find its part, better the part in the Locker, meet the fight that wants it |
| The campaign | hours | a monster or toy learned alone comes back in company, then in a boss |

**The rule for placing anything: the prize comes before the fight that wants it.** Penetrators lie on the level where the first armoured charger waits. Rime hits bells twice as hard, so it lies under the tower full of bells. The barbed bolt pins whoever charges, so it lies beside a railway line.

More rules:
- **Guns lie on the road**, where nobody can miss them. **Mods and special ammo lie in secrets.**
- At most one new thing on the road and one new thing in a secret, on any level.
- Nothing is needed to finish. Whoever finds no secret can still win.
- **A missed mod comes round once more** ("spare" below). Whoever has it already gets salvage towards its better version instead.
- Special ammo is used up, so secrets on later levels refill the kinds you have met.
- A gun, or its ammo, never appears first on a secret level.

### The road of the guns
| Gun | Found (road) | Its ammo (secrets) | Its part (secret) | Spare part |
|---|---|---|---|---|
| Flare cannon | the start | Rime: Bell Tower | Phosphor: Slurry Undercroft | Lantern Ossuary |
| Scattergun | level 1 | Rime: Brine Gate · Slag: Kiln Row | Double barrel: Lighthouse Cellar | Threshold Beach |
| Riveter | level 2 | Penetrator: Ferry Terminal · Slag: Grafting Floor | Spin-up: Customs Hall, level 2 (built) | Reliquary Road |
| Charge-arc lamp | level 4 | none | Long chain: Signal House | Drowned Choir |
| Harpoon rifle | level 5 | Rime: Gill Gardens · Penetrator: Marrow Nave | Barbed bolt: Rail Yard | Sounding Deep Gate |
| Carbine | Ferry Terminal | Penetrator: Landing Scar · Slag: Spore Foundry | ★ Kept brass: Mirror Array | none |
| Line-thrower | Evaporation Pans | none | ★ Trip line: Hive-Song Approach | none |
| Chainsaw | Kiln Row | needs none | none | none |
| Tuning-fork | Resonance Loom | needs none | ★ Second tine: Tuning Fork Fields | none |
| Fire axe | Cold Dock | needs none | none | none |
| Mortar | Bellwright Yard | none | Airburst: Echo Markets | Pulse Foundry |

What moved, and why: the line-thrower leaves Signal House (four new guns in four levels is a shopping list, and rockets in a small house kill you). The chainsaw comes out of its secret onto the road. The tuning-fork goes to the ship that is tuned with them. The axe waits by an airlock. The **bell-breaker mortar goes to the yard where bells are grown**, so Campaign 2 has a new gun of its own.

### ★ Three new parts, only with the owner's yes
Three guns have no mod at all, and without them the last thirty levels have almost nothing new to find.
- **Kept brass (carbine):** a kill by a head shot puts five rounds back in the clip. Aim well and you never reload.
- **Trip line (line-thrower):** the rocket trails its line, and everybody between you and where it lands is pulled off his feet.
- **Second tine (tuning-fork):** you hold two things at once: one to throw, one to hide behind.

## 2. What every level gets
The 45 laws of `design/LEVEL_REQUIREMENTS.md`, checked by machine. So: monsters in pods, the bell opening pods in the room you are in, windows both ways, everything breaks, three secrets or more (below is only the one with the prize), its own light, a peak in the music, a fight for the way out. A new tune goes to the owner as an mp3 first.

**What a level may leave out:** the quiet ones (marked) have no fights on purpose. After sixty levels of noise they are worth more than another arena.

**"Layout"** says how much moves: *keep* (dress it, fill it), *rework* (same place, new loops and heights), *redraw* (a new plan of the same place).

## 3. Episode 1, the end of it: the harbour

#### C1E1M06 Ferry Terminal
- **The one thing:** the tide. Every minute and a half it covers the south quay, and it does not care who stands there.
- **Big fight** `tide`: the hall empties onto the quay after you. Run out over the dry stones now, or hold the doorway until the water takes them?
- **Steps forward:** Warden-Graft. He charges in a straight line, and the quay has an edge.
- **Road:** Carbine. **Secret prize:** Penetrator for the riveter, in the porters' cage: you see it through the bars from the ticket hall. It goes through the Warden-Graft's front.
- **Layout:** rework.

#### C1E1M07 Signal House
- **The one thing:** you put the lights back on, room by room, and somebody real is on the radio upstairs.
- **Big fight** `dark`: the third fuse. Fight in the dark where they cannot see you either, or throw the switch and see all of them at once?
- **Steps forward:** Mender, in the dormitory. The kind-looking pod is the one to shoot first.
- **Road:** nothing. The level is a breath after the carbine. **Secret prize:** Long chain for the arc lamp, on the operator's workbench behind the relay cupboard: you hear it spark through the wall. A house of fuses is where one learns what current can do, and you have it before the third fuse.
- **Layout:** keep (played and liked).

#### C1E1M08 Bell Tower of St. Orrin
- **The one thing:** the climb. The Cantor hangs over your head from the first step, and you go round him all the way up.
- **Drawn 2026-12-30** (`design/LEVEL_8_DESIGN.md`), waits for the owner's yes.
- **Big fight** `choir`: six bells on the stair sing his song after him. Silence them on the way up, one fight each, or leave them: against you, and up your sleeve?
- **Steps forward:** Bell node and Cantor (boss).
- **Road:** nothing. **Secret prize:** Rime for the flare cannon, in Warden Calder's cupboard at the foot of the stair, with his note: keep the bells cold.
- **Layout:** redraw (four flights of stair round one deep well).

## 4. Episode 2: the Salt Works

#### C1E2M01 Brine Gate
- **The one thing:** a gate with two towers, and a ditch that goes under both.
- **Big fight** `nest`: riflemen in the towers, a crowd on the pan. Go up after them, or make the crowd your cover?
- **Steps forward:** Marksman, two of them, watching each other's backs.
- **Road:** nothing. **Secret prize:** Rime for the scattergun, in the ice house under the guardroom: frost comes out under the door.
- **Layout:** rework (a loop, and a gate you come back through).

#### C1E2M02 Evaporation Pans
- **The one thing:** a mile of white salt in moonlight, and your own shadow is the darkest thing on it.
- **Big fight** `sweep`: open a sluice and brine runs down the pans, one after another. Lead them low, or stay high and shoot?
- **Steps forward:** Sexton. On open ground you see him from far off, and every body you leave him.
- **Road:** Line-thrower, in the pump station, with the biggest crowd so far walking towards it. **Secret prize:** a refill.
- **Layout:** redraw (half the size, pans in steps).

#### C1E2M03 Rail Yard
- **The one thing:** a train that still runs. It crosses the shed on time, and whoever stands on the rails is gone.
- **Big fight** `train`: he charges, the signal bell rings. Can you make him stand on the line?
- **Steps forward:** Warden-Graft, and now you have something for him.
- **Road:** nothing. **Secret prize:** Barbed bolt, in the signal hut you see from the footbridge. It pins a charger for a moment: long enough for a train.
- **Layout:** keep (the best loops of the episode), with a footbridge.

#### C1E2M04 Kiln Row
- **The one thing:** you light the kilns. Each one opens a way and shuts another with fire.
- **Big fight** `heat`: two kilns, two doors, one crowd between them. Which one do you light?
- **Steps forward:** Bulwark, out of his strongbox, plated in front. The saw does not mind plate if you are behind him.
- **Road:** Chainsaw. **Secret prize:** Slag for the scattergun, in a cold kiln: the only one with a swept floor. **The hidden exit** to the Rime Vault is here.
- **Layout:** rework (kiln tops to stand on).

#### C1E2M05 The Cradle Annex
- **The one thing:** everybody is asleep, and you must cross the room.
- **Big fight** `noise`: a feeder in the middle keeps filling the empty cradles. Creep to it with a blade, or shoot, and have the whole room?
- **Steps forward:** Cradle feeder, here first, so that you know it when three of them stand round their mother.
- **Road:** nothing. **Secret prize:** a refill.
- **Layout:** rework (a gallery above the sleepers).

#### C1E2M06 Pump Cathedral
- **The one thing:** a church built round a pump, and the pump still beats. With each stroke the water in the nave rises and falls.
- **Big fight** `conduct`: they wade when the water is up. One shot of the lamp takes everybody who stands in it. Wait for the stroke?
- **Steps forward:** Drone-Gill, over your head and over the catwalks.
- **Road:** nothing. **Secret prize:** a refill, charges for the arc lamp, in the engineer's office behind glass, seen from the first catwalk: enough to wait for the right stroke of the pump.
- **Layout:** keep, and the two empty rooms get a job.

#### C1E2M07 Slurry Undercroft
- **The one thing:** real darkness. What you light stays lit, and what you burn lights the room.
- **Big fight** `lantern`: they come at the only light. Where do you put it?
- **Steps forward:** Gaunt. You know him, but not like this: you hear three of them before you see one.
- **Road:** nothing. **Secret prize:** Phosphor for the flare cannon, by the first breaker: a green glow through a grating. Your fires burn twice as long, on the level that is made of dark.
- **Layout:** rework (a sump below, a catwalk above).

#### C1E2M08 The Grafting Floor
- **The one thing:** the line that makes them still runs, and it carries cradles past her all through the fight.
- **Big fight** `feed`: her front is plate. Feeders keep her company fed. Kill the feeders first, or walk behind a passing cradle and get to her back?
- **Steps forward:** Graft-Mother (boss).
- **Road:** nothing. **Secret prize:** Slag for the riveter, before the last door. It burns what cannot turn fast.
- **Layout:** rework (one real room instead of two boxes).

#### C1E2S01 The Rime Vault (secret level, quiet)
- **The one thing:** nobody. Cold, three valves, and what your father was hiding.
- **Big fight** `quiet`: none. ★ Open the vault and it thaws: you hear them dripping on your way out, and one opens.
- **Steps forward:** nobody.
- **Road:** nothing. **Secret prize:** a refill of all the rime you can carry.
- **Layout:** keep.

## 5. Episode 3: the Choir Ships

#### C1E3M01 Landing Scar
- **The one thing:** the ship has come down through a street. Half the houses are still standing in its side.
- **Big fight** `burst`: gas pockets in the crater's rim. They sing from above and pin you: blow the rim out from under them?
- **Steps forward:** Chorister. It pins you with a burst, then breathes. Move on the breath.
- **Road:** nothing. **Secret prize:** Penetrator for the carbine, in the cellar of the last house, seen through its broken floor.
- **Layout:** rework (hull to climb on one side, crater on the other).

#### C1E3M02 Ribbed Corridors
- **The one thing:** the doors breathe. In, open. Out, shut.
- **Big fight** `breathe`: a gate that shuts in five seconds. Which half of them do you want on your side of it?
- **Steps forward:** Mender, on the far side of a gate that is about to shut.
- **Road:** nothing. **Secret prize:** a refill, behind the one rib that does not move.
- **Layout:** rework (side ribs that make a ring).

#### C1E3M03 Gill Gardens
- **The one thing:** a greenhouse for people. They are kept calm by flowers, and the flowers work on the others too.
- **Big fight** `spores`: beds of spores choke whoever stands in them. Drive them in, or save the way through for yourself?
- **Steps forward:** Drone-Gill, in flocks. A shot on the float bursts it over its neighbours.
- **Road:** nothing. **Secret prize:** Rime for the harpoon, in the cold frame at the top of the garden, seen from the bottom.
- **Layout:** rework (a loop, terraces).

#### C1E3M04 Marrow Nave
- **The one thing:** a cathedral made of one animal. From the door you see her, far off, bent over like somebody at a grave.
- **Big fight** `raise`: she makes more for as long as she stands. Straight down the middle to her, or along the ribs and clean up first?
- **Steps forward:** Weeping Mother. She cannot be left for last.
- **Road:** nothing. **Secret prize:** Penetrator for the harpoon, on the high altar: two Bulwarks kneel in front of it. **The hidden exit** to the Choirless Chamber is here.
- **Layout:** rework (tighter).

#### C1E3M05 Resonance Loom
- **The one thing:** doors that listen, floors that rise and fall, and a new thing in your hand that needs no bullets.
- **Big fight** `throw`: everything in the room can be picked up and thrown, his own shots too. What do you throw first?
- **Steps forward:** Cantor Acolyte. Whoever stands near it takes half the hurt: pull it out of the crowd.
- **Road:** Tuning-fork. **Secret prize:** a refill, on a ledge that only a floor in motion reaches.
- **Layout:** rework (a loop round the loom).

#### C1E3M06 The Choir Loft
- **The one thing:** a theatre, and you are on the stage. They sit in rows and sing at you.
- **Big fight** `thin`: the pews are your cover, and each stands two volleys. Up the middle fast, or tier by tier?
- **Steps forward:** Reed. It throws the ring on to the next one. Break it and the ring dies there. You need this two levels from now.
- **Road:** nothing. **Secret prize:** a refill, under the conductor's desk.
- **Layout:** keep.

#### C1E3M07 The Spore Foundry
- **The one thing:** four vats that never stop. The level is as full as you let it be.
- **Big fight** `vats`: go to the vat, or hold your ground and drown?
- **Steps forward:** Brood Vat.
- **Road:** nothing. **Secret prize:** Slag for the carbine, in the slag pit under the first vat: you see it glow through the grate.
- **Layout:** rework (furnace tiers).

#### C1E3M08 The Cantor's Throat
- **The one thing:** you are in its throat, and it sings.
- **Big fight** `ring`: his ring runs over the floor and every reed throws it on. Hop it, or break the reeds and make the room yours? **He is the only boss who fights with rings.** Four of the seven do today.
- **Steps forward:** Grand Cantor (boss).
- **Road:** nothing. **Secret prize:** a refill.
- **Layout:** rework (ledges, so that hopping is not the only answer).

#### C1E3S01 The Choirless Chamber (secret level, quiet)
- **The one thing:** a ship without a sound. One of them speaks to you, and you choose what to do about it.
- **Big fight** `quiet`: none.
- **Steps forward:** nobody. The Quiet One is the only pod in the game that is empty and swept.
- **Road:** nothing. **Secret prize:** a refill.
- **Layout:** keep.

## 6. Episode 4: the Gate

#### C1E4M01 Ascent Tether
- **The one thing:** you leave the world. Each time round the cable the harbour is smaller, and the bell's light is still there.
- **Big fight** `fall`: a road with no rail, and loads coming down the cable. Who stands nearer the edge when the next one lands?
- **Steps forward:** Bellhand, on ledges below you: three throwers who shoot up.
- **Road:** nothing. **Secret prize:** a refill, in a stalled car on the outside of the cable.
- **Layout:** rework.

#### C1E4M02 Wreck Belt
- **The one thing:** jump and you fly. Ships of other worlds, and one that is an ordinary fishing boat.
- **Big fight** `float`: nobody weighs much here. A blast that would kill two throws eight of them into the dark. Shoot them, or shove them?
- **Steps forward:** Marksman, across a gulf, on a wreck you can reach by a vent behind him.
- **Road:** nothing. **Secret prize:** a refill, in the fishing boat's wheelhouse.
- **Layout:** rework (break the mirror).

#### C1E4M03 Cold Dock
- **The one thing:** air. Open the wrong door and everything in the room that is not tied down leaves by it.
- **Big fight** `vacuum`: they fill the lock behind you. Shut the inner door and open the outer?
- **Steps forward:** Warden-Graft, who does not fly out: he weighs too much, and he is angry.
- **Road:** Fire axe, in its glass case by the first airlock: break the glass. **Secret prize:** a refill.
- **Layout:** keep.

#### C1E4M04 Mirror Array
- **The one thing:** you turn a beam of light with your hands, and it opens the ship.
- **Big fight** `beam`: the beam burns what it crosses. Point it at the door you need, or at them?
- **Steps forward:** Cantor Acolyte, with a screen of singers. The beam does not care about the screen.
- **Road:** nothing. **Secret prize:** ★ Kept brass for the carbine, in the lens store: a wrong turn of the last mirror lights it. **The hidden exit** to the Quiet Room is here.
- **Layout:** keep.

#### C1E4M05 Drift Orchard
- **The one thing:** a tree as big as a town, and every fruit on it is one of us.
- **Big fight** `chain`: the ripe ones hang on one stalk. Cut the stalk, and all of it falls, and all of it opens. When?
- **Steps forward:** Bulwark, floating. He turns slower than you fly.
- **Road:** nothing. **Secret prize:** a refill, in the one fruit that is dark.
- **Layout:** rework (break the mirror).

#### C1E4M06 Gatekeeper's Approach
- **The one thing:** five terraces, and on each stands somebody you have met alone. Now they know each other.
- **Big fight** `pick`: a healer, a shield, a singer and she who makes more, all at once. Who dies first? There is a right answer, and you were taught it.
- **Steps forward:** Weeping Mother, with a Mender behind her.
- **Road:** nothing. **Secret prize:** a refill, in the service lock.
- **Layout:** keep (played and liked).

#### C1E4M07 The Hollow Stair
- **The one thing:** a stair round nothing. You see the Gate from the first landing, and it sees you.
- **Big fight** `eyes`: a seal shields all of them while it is open. Look for the eye, not at the crowd.
- **Steps forward:** Seal, here first, so that you know what it is when three of them stand round the Warden.
- **Road:** nothing. **Secret prize:** a refill, under the stair: you must jump past it to see it.
- **Layout:** keep.

#### C1E4M08 Gate Warden
- **The one thing:** the boss is the door.
- **Big fight** `mirrors`: three seals, three mirrors, one beam. ★ You burn the seals shut with the light of the Array. He keeps his hands, loses his rings, and tries to turn your mirrors away.
- **Steps forward:** Gate Warden (boss).
- **Road:** nothing. **Secret prize:** a refill.
- **Layout:** rework.

#### C1E4S01 The Quiet Room (secret level, quiet)
- **The one thing:** a room somebody held for the rest of his life. Two chairs.
- **Big fight** `quiet`: none.
- **Steps forward:** nobody.
- **Road:** nothing. **Secret prize:** a refill.
- **Layout:** keep.

## 7. Campaign 2, Act A: the threshold

#### C2M01 Threshold Beach
- **The one thing:** a beach with no sea. The boats all point the same way, and yours is not among them.
- **Big fight** `hulls`: hulls lie on their sides, and a shot at the props rolls one down the beach. This one, or that one?
- **Steps forward:** Chorister, a whole line of them on the ridge, breathing together.
- **Road:** nothing. **Secret prize:** Double barrel (spare), in the hull with a Marrow name on it.
- **Layout:** keep.

#### C2M02 Glass Steppe
- **The one thing:** the sea turned to glass. Every step is heard, and there is something under it.
- **Big fight** `crack`: ★ the glass breaks under a weight. A Bulwark is a weight. Where do you make him walk?
- **Steps forward:** Bulwark, two of them, far apart, both coming.
- **Road:** nothing. **Secret prize:** a refill, seen through the glass under your feet.
- **Layout:** redraw (a third smaller, four real places).

#### C2M03 Cantor Outpost
- **The one thing:** you see them living. A table, a cup, somebody asleep. Then the bell.
- **Big fight** `windows`: they hold the fort and shoot out of it. In by the gate, or in by a window with a harpoon first?
- **Steps forward:** Vael civilian. After fourteen kinds of pod that all wanted shooting, this one asks whether you looked. Shoot one and nobody scolds you: the next ones hide from you.
- **Road:** nothing. **Secret prize:** a refill, from the Tender, if none of hers was hurt.
- **Layout:** rework.

#### C2M04 Tuning Fork Fields
- **The one thing:** a hill of standing forks that ring when you shoot, and call. Throw a noise somewhere else, and they call it there.
- **Big fight** `lure`: you choose where they go. Which fork do you ring?
- **Steps forward:** Sexton, among the graves on the slope, out of earshot.
- **Road:** nothing. **Secret prize:** ★ Second tine for the tuning-fork, in the one fork that gives no sound.
- **Layout:** keep (redrawn already).

#### C2M05 The Reliquary Road
- **The one thing:** the dead of seven worlds, each in what their own people buried them in.
- **Big fight** `graves`: every grave you break open is one he cannot use. Break them before you go down, and make noise, or go quietly and hope?
- **Steps forward:** Sexton, three, on one road with sixty-three graves.
- **Road:** nothing. **Secret prize:** Spin-up (spare), in the grave with a Marrow lantern on it.
- **Layout:** keep (redrawn already).

#### C2M06 Chitin Aqueduct
- **The one thing:** you walk up a river. It pushes you, and it pushes them.
- **Big fight** `current`: everything you kill, drop or knock over goes downstream. Stand above them, always. How do you get above them?
- **Steps forward:** Drone-Gill, which does not touch the water.
- **Road:** nothing. **Secret prize:** a refill, behind the fall.
- **Layout:** keep (redrawn already).

#### C2M07 Bellwright Yard
- **The one thing:** where bells are grown. Small ones, big ones, and the empty bed of one very big one.
- **Big fight** `bells`: a bell that ripens rings, and opens the yard. Break them green. You cannot reach them all in time, unless something can throw over the wall.
- **Steps forward:** Bell node, eight, at eight stages of growing.
- **Road:** Mortar, on the wall over the first bed. **Secret prize:** a refill, in the kiln house.
- **Layout:** keep (redrawn already).

#### C2M08 Threshold Ascent
- **The one thing:** a city as a stair, and on the way up the last word from home.
- **Big fight** `lift`: the lift is slow and open. Ride it with them, or send it up full of them?
- **Steps forward:** Warden-Graft, on a landing three metres wide.
- **Road:** nothing. **Secret prize:** a refill, on a roof you see from the first lift and pass from the second.
- **Layout:** keep.

## 8. Campaign 2, Act B: the Sounding Deep

#### C2M09 Sounding Deep Gate
- **The one thing:** you come out of a tunnel with a lamp in your hand, and there is a city, lit, under the ground.
- **Big fight** `leap`: he jumps. What do you put between you, and what is behind you when he lands?
- **Steps forward:** Zealot. He chose this, and says so once.
- **Road:** nothing new to shoot with: the hand lantern. **Secret prize:** Barbed bolt (spare): it pins a leap in the air.
- **Layout:** keep.

#### C2M10 Echo Markets
- **The one thing:** a market where everybody whispers. Forty people, and most are not your enemy.
- **Big fight** `crowd`: guards among shoppers. Shoot and the hall knows. Blade, bolt, or wait until he is alone?
- **Steps forward:** Vael civilian. They run, hide, and one shuts a door for you if you were careful at the Outpost.
- **Road:** nothing. **Secret prize:** Airburst for the mortar, on a stall behind a curtain: the seller looks at it when you pass.
- **Layout:** keep (redrawn already).

#### C2M11 Undercantor Halls
- **The one thing:** two wings, two ways through, and it is remembered.
- **Big fight** `sides`: the guards' wing is a war, the quiet wing is a favour. Which one do you owe?
- **Steps forward:** Zealot, in pairs. One leaps while the other waits for you to dodge.
- **Road:** nothing. **Secret prize:** a refill, different by wing.
- **Layout:** keep (redrawn already).

#### C2M12 The Drowned Choir
- **The one thing:** a drowned cathedral, full pews, and all of them have Marrow boots on.
- **Big fight** `flood`: they rise row by row as you walk up the nave. All in one water. Now, or one more row?
- **Steps forward:** Tollbearer, thirty-eight. The first monster of the game, and the only level where he is the big one.
- **Road:** nothing. **Secret prize:** Long chain (spare), at the font by the door. **The hidden exit** to the Silent Orchard is here.
- **Layout:** keep (squeezed already).

#### C2M13 Lantern Ossuary
- **The one thing:** your oil burns down while you walk down. Eleven people from Marrow came this way before you.
- **Big fight** `oil`: light holds the singers back and brings the guards. Lamp lit, or lamp out?
- **Steps forward:** Mender, the only pod that gives light. It hurts to shoot it.
- **Road:** nothing. **Secret prize:** Phosphor (spare), by Pellew's last lantern.
- **Layout:** keep.

#### C2M14 Harmonic Gardens
- **The one thing:** a garden that plays, and answers if you play it back.
- **Big fight** `tune`: a wrong note opens a bed of pods. So does a right one, somewhere else. You know which now?
- **Steps forward:** Drone-Gill, grown here on purpose, in rows.
- **Road:** nothing. **Secret prize:** a refill, for whoever plays the bell's own two notes.
- **Layout:** keep (redrawn already).

#### C2M15 Ash Basilica
- **The one thing:** five rooms, five sermons, and each is preached by somebody you must kill.
- **Big fight** `curtain`: ash falls, and what stands in it cannot be seen. Nor can you.
- **Steps forward:** Weeping Mother, and under her roof all the elites, one to a room.
- **Road:** nothing. **Secret prize:** a refill, before the third door.
- **Layout:** keep (redrawn already).

#### C2M16 Sounding Deep Heart
- **The one thing:** a black lake and a shut flower in it, lit from under the water.
- **Big fight** `drain`: break a fork and the water drops: new floor to stand on, for both of you. He is frightened, and he runs. Which fork leaves him nowhere to go?
- **Steps forward:** Sub-Cantor (boss). No rings on the floor any more.
- **Road:** nothing. **Secret prize:** a refill.
- **Layout:** rework.

#### C2S01 The Silent Orchard (secret level, quiet)
- **The one thing:** a graveyard kept by somebody who likes her work.
- **Big fight** `quiet`: none.
- **Steps forward:** nobody.
- **Road:** nothing. **Secret prize:** a refill, one bed for each kind you have found.
- **Layout:** keep.

## 9. Campaign 2, Act C: the Hive-Song

#### C2M17 The Hive-Song Approach
- **The one thing:** a gorge that swells every second and a half. By the end you walk in time and have not noticed.
- **Big fight** `pass`: ribs open and shut on the beat, and you have cover for as long as one is shut. Go on which one?
- **Steps forward:** Chorister, ten, all on the beat. You know when they breathe.
- **Road:** nothing. **Secret prize:** ★ Trip line for the line-thrower, in a side passage behind a rib that is late. A long gorge, and all of them in a row.
- **Layout:** rework (shorter, side loops).

#### C2M18 Nerve Cathedral
- **The one thing:** you walk on nerves. What you step on lights up, and something far off feels it.
- **Big fight** `pulse`: the light runs ahead of the heat. Lead them onto a strand and step off?
- **Steps forward:** Bell node, hung in the lattice, with nothing under it.
- **Road:** nothing. **Secret prize:** a refill, on the strand with a harbour badge in it.
- **Layout:** rework.

#### C2M19 Bone Loom
- **The one thing:** a floor that carries you, and them, and the parts of them.
- **Big fight** `belts`: turn the lever and every belt runs the other way. Who is standing on one?
- **Steps forward:** Bulwark, on a belt: he cannot turn round in time, and he is coming anyway.
- **Road:** nothing. **Secret prize:** a refill, riding round on a belt. Catch it.
- **Layout:** keep (broken up already).

#### C2M20 Vein Rail
- **The one thing:** a fight between two moving trains.
- **Big fight** `cars`: their car draws level for six seconds. Jump over, shoot across, or uncouple it?
- **Steps forward:** Marksman, on the roof of the car behind.
- **Road:** nothing. **Secret prize:** a refill, at the station where the car does not stop.
- **Layout:** keep (redrawn already).

#### C2M21 Pulse Foundry
- **The one thing:** a wheel of furnaces, and three singers melted into one body on every ring.
- **Big fight** `company`: its ring hurts more the more friends it has. Kill the friends, and it is nearly harmless. Or drop something on all of them.
- **Steps forward:** Resonant.
- **Road:** nothing. **Secret prize:** Airburst (spare), on the skiff over the pit.
- **Layout:** keep (reshaped already).

#### C2M22 Mourning Halls (nearly quiet)
- **The one thing:** you lose people you know. You cannot stop it, and the game does not pretend you could.
- **Big fight** `spare`: eight shots, five of them. After sixty levels of plenty, count.
- **Steps forward:** Vael civilian, the ones you met in the halls. If you took their side there, there are six. If not, three.
- **Road:** nothing. **Secret prize:** a refill, and it is a sad one: they left it for you.
- **Layout:** keep, smaller fights.

#### C2M23 The Reprise
- **The one thing:** Marrow Quay, from memory, by somebody who was never there. The tower is right. Its frame is empty.
- **Big fight** `memory`: you know where they all were on level 1. So do they, this time.
- **Steps forward:** Resonant, standing where the first Tollbearer stood.
- **Road:** nothing. **Secret prize:** a refill, exactly where your first secret was. **The hidden exit** to Ines's Lamp is the only warm light on the level.
- **Layout:** keep, brought up to today's Marrow Quay.

#### C2M24 Choir of One
- **The one thing:** an orchestra, and you are in the pit.
- **Big fight** `unison`: all of them strike on one beat, and the blow you cannot dodge comes on the fourth. Each singer you kill takes a line out of the tune, and the beat gets easier to hear, and faster.
- **Steps forward:** Hive Cantor (boss).
- **Road:** nothing. **Secret prize:** a refill.
- **Layout:** rework.

#### C2S02 Ines's Lamp (secret level, quiet)
- **The one thing:** a pier into glass, a post, and the lamp from the first picture of the game.
- **Big fight** `quiet`: none.
- **Steps forward:** nobody.
- **Road:** nothing. **Secret prize:** a refill, and the lamp: it burns without oil.
- **Layout:** keep.

## 10. Campaign 2, Act D: the Root Bell

#### C2M25 Root Bell Descent
- **The one thing:** you jump down a well thirty metres deep, on purpose, six times. Something beats at the bottom.
- **Big fight** `anchor`: a fist of root holds the plate you must jump from. It lets go finger by finger, and they come up the well after you.
- **Steps forward:** Root anchor, here first, alone.
- **Road:** nothing. **Secret prize:** a refill, on the ledge you fly past: you get one chance to fall short.
- **Layout:** rework.

#### C2M26 Silent Roots
- **The one thing:** nobody speaks, and for once nobody makes you.
- **Big fight** `hush`: eleven guards at a table laid for forty. Every knife in the game, or one shot and all of them?
- **Steps forward:** Zealot, asleep in his armour.
- **Road:** nothing. **Secret prize:** a refill, from the Silent, if you were never heard.
- **Layout:** rework.

#### C2M27 Fault Line
- **The one thing:** the road falls away behind you, a strip a second, and you hear it before you see it.
- **Big fight** `collapse`: stand and fight and lose the floor, or run past them and have them behind you, on the strip that goes next?
- **Steps forward:** Gaunt. The only one as fast as you.
- **Road:** nothing. **Secret prize:** a refill, on the ledge that falls last.
- **Layout:** keep (redrawn already).

#### C2M28 Last Tide
- **The one thing:** the pier of your childhood, built too small. The tide comes in on it, and there is no sea.
- **Big fight** `stroke`: **no more waves of monsters.** Every pod on the pier is there from the start, on nine steps. Each stroke of the bell raises the water one step and opens what it reaches, and YOU pull the rope. Ring early and take two steps at once, or clear each step first?
- **Steps forward:** Mender. On every second step hangs one, and the water reaches it last.
- **Road:** nothing. **Secret prize:** a refill, under the pier: only before the third stroke.
- **Layout:** rework.

#### C2M29 The Root Bell
- **The one thing:** a heart as big as a house. It is afraid of a lamp.
- **Big fight** `heart`: four fists hold its chain. Free one and it swings lower, nearer to you, and easier to hit. How near do you dare to have it?
- **Steps forward:** Root anchor, four, and the Root Bell (boss). When it stops, the stalk it hung from is alive, and goes up.
- **Road:** nothing. **Secret prize:** a refill, under the seats.
- **Layout:** rework.

#### C2M30 The Unrung Gate (the title card says MARROW QUAY)
- **The one thing:** level 1 at first light, from the ferry back to the bell, just as you left it. What you broke is still broken.
- **Big fight** `bell`: the bell you have shot at since the first minute tips up and looks at you. Open, it can be hurt, and it wakes everything. Every toy of the quay is still there: crane, whale, windows. What did you leave standing?
- **Steps forward:** the bell in the tower (the last boss, `design/THE_LAST_BELL.md`).
- **Road:** all you ever found. **Secret prize:** a refill, in the rope store where the first one was.
- **Layout:** redraw (today it is a silent walk).

## 11. The order, and what I would do

1. **Finish Episode 1 first: Ferry Terminal, Signal House, Bell Tower.** Eight levels, a boss and an ending is a whole small game. That is what makes a stranger tell another one.
2. **One level at a time** (the owner, 2026-12-29: "Go one level at a time"). I build one, the owner plays it, F9, repair, the next one.
3. **Before each level: a page of drawings and its tune as mp3**, so that wrong ideas die on paper. Nothing is built before the owner has seen and heard them.
4. **Bosses get their own turn**, with nothing else beside them.

**The arithmetic nobody likes:** at one level a week, these 62 take 62 weeks: until March 2028. That is a fine rhythm for the public (a new level every week for a year is a reason to come back). It only works if building runs ahead of releasing.

## 12. The weak spots of this plan
1. **Campaign 2 is long.** After the mortar there is no new gun in 23 levels, and that is with the three ★ parts. The levels must carry it with places and bosses.
2. **The older toys have never been held to today's standard** (trains, belts, mirrors, low gravity and so on). They exist and they work for the robot, and the owner liked some of those levels in their old form. Nobody has met them together with pods, clips and the bell.
3. **The later a level, the less this page knows.** Episode 2 is a plan. Act D is a promise. Each is drawn again when its turn comes, with what we have learned by then.
