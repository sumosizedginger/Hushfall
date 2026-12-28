# THE TAKING: they are trying to convert you

The owner, 2026-12-23, after falling out of the pod into Fishmarket Rows: "FUCKING PERFECT!!!! ... we need to include that mechanic going further, they are actively trying to convert you!"

Status: the first one is built (Customs Hall's ending, `src/engine/freight.js`). Everything under "The road" is a proposal; nothing of it is built.

## Why it belongs
The Vael hang people in pods and graft them. Until now that happened to everybody but Ines. The player's own body already hangs in a pod after a death (`w.kept`, `podbell.js`). The Taking is the step between the two: alive, in the pod, with a gun and a clock.

## What never changes (so it is learned once)
1. **You can see it coming.** A pod that wants you hangs OPEN, lit from inside, and hums. One that is shut holds somebody else.
2. **It warns.** Step under it and it shivers and drops its petals round you for over a second. Walk out and it has missed.
3. **The flower is the clock.** The petals close; the light goes.
4. **The heart is the way out.** Shoot it and you fall.
5. **It never takes the gun.** You can always shoot from inside.
Never: a grab from behind, a grab with no way out, a last stand, waves. One per level at most, and not in every level: it has to stay an event.

## What does change: one new thing each time
| Where | The new thing | Why it is fun |
|---|---|---|
| C1E1M02 (built) | It takes you, and you fall into the next level | the lesson, with nothing at stake |
| C1E1M03 Fishmarket Rows | Nothing but the fall that begins it (decided 2026-12-24: level 2 ends with a pod that takes you, and a level must not use the last level's trick) | it stays an event |
| C1E1M05 Lamplighter Hill (built, 2026-12-25) | A pod you may step under ON PURPOSE: it carries you over the place, you shoot down from it, and you choose where to drop | the trap is a ride for whoever has understood it |
| The one after | Shut in too long, it leaves a mark: bronze on the back of your gun hand | they are getting somewhere |
| C1E1M08, the Cantor | It calls the pods down on you in the fight; the heart you shoot falls on IT | the lesson turned against the boss |
| Later episodes | The mark grows up the arm where you can see it; a bell's ring reaches you a little as it reaches them; a lamp burns it back | the story told on your own hands |
| Campaign 2's end | The Root Bell takes you whole, and you get out the same way as on the first night | the first lesson is the last answer |

## Whose pod is whose (the owner, 2026-12-25: "should we be putting Sextons and all other mobs inside of their own pod types as we go?")
(The whole cast, all 29 with the levels they go on, is `design/PODS.md`; where the two differ, that one holds.)

Yes, for whoever changes how you fight: you should know from across a yard what is about to come out. The crowd shares.
| Creature | Pod | Since |
|---|---|---|
| Tollbearer | the husk on its stalk | level 1 |
| Gaunt | the green egg clusters on the floor | level 1 |
| Bellhand | the amber lantern | level 1 |
| Big Bell Guy | the sealed one, opened by its key alone | level 2 |
| Sexton | the grave: out of the ground, violet | level 5 |
| Marksman, Zealot, Mender and the rest | their own, on the level that brings them forward | to come |

**A pod may stand guard** (`guards: true`, only on one that `waits`): no ring opens it. It opens when you come within thirteen metres, in its sight, with what it waits for. For the last door of a level, and for a fight that would otherwise walk off to meet you somewhere else. It is still the same definition a player learned on level 1: the key opens its own pods.

## The mark: rules before anybody builds it
- It is seen on the hands, never as a meter. It comes only from a flower that shut on you: always your own doing, never bad luck.
- It must not make the game harder for somebody who already struggles. First version: looks and sound only. Any effect on play waits for the owner's verdict on that.

## How we would know it is wrong
- A player is taken and does not know why: the warning has failed (rule 1 or 2).
- Players walk round every open pod: the ride is not worth it, or the drop is unfair.
- It feels like waiting: from grab to first possible shot must stay under three seconds inside a level (Customs Hall's ending takes seven, on purpose).
- It interrupts a fight that was going well: move it.
