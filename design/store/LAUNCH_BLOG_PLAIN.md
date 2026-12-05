# I made a whole video game and put it on a web page. Here's the plain-English story.

**[▶ Play it free: https://sumosizedginger.github.io/Hushfall/](https://sumosizedginger.github.io/Hushfall/)**

Click the link and it plays. You don't download anything. You don't make an account.

![The harbour town where the game starts, at sunset.](../../assets/baked/ui_title_art.png)
*The title screen. A computer program drew this, not a person and not an image-making AI.*

## So what is it?

It's a first-person shooter. That means you see through the character's eyes and you point a gun at things. If you've ever seen someone play Doom, it's that general idea. Old-school style, but it's its own game with its own story.

**The story, short version:** a seaside town called Port Marrow. One night a low hum spreads over the town. Everyone who hears it freezes where they stand. You play Ines, a lighthouse-type guard called a Tide-Warden, and you can't hear the hum. So you're the only one still moving.

The hum comes from aliens called the Vael. They take the frozen people and turn them into a silent army. Your neighbours. You have to fight through them.

**How big is it?**
- **68 levels.** Think of a level as one stage: you start at the beginning, you find the exit.
- **Two campaigns.** A campaign is a long run of levels with one story. The first one takes you through the town to a giant gate. The second takes you through the gate and down.
- **6 secret levels** hidden inside that 68.
- **15 weapons.** A shotgun-style gun, a harpoon rifle, a mortar that lobs shells, a chainsaw, that kind of thing. You find them in the levels. They aren't handed to you.
- **21 kinds of enemy.** Each one has a "tell": a clue showing what it's about to do. One sings in bursts. One wears armour and charges. One brings the dead back. One heals the others. One aims carefully and waits.
- **7 bosses.**

![A fight in a big church-like hall.](../../media/shot-combat.png)
*A real picture from the real game. It's drawn in 3D, not flat cutouts.*

Some levels are dark on purpose. You carry a lantern, and the oil runs out.

![A night rooftop with the lantern lit.](../../media/shot-lantern.png)
*The lantern is the thing you're holding on the left.*

It works with a keyboard and mouse, or an Xbox or PlayStation controller. There are three difficulty settings. There are also options for bigger text, captions for sounds, and less screen flashing.

## Who made it, and how?

Straight answer first: **I directed it, and an AI coding assistant named Claude wrote it.** The code, the story text, and the programs that make the pictures and the sounds. I'm saying that up front so nobody feels tricked.

Here's the part people get wrong, though. No AI "image generator" made the art. The art is painted by programs that follow written recipes, the way a printer follows instructions. And no AI made the sounds. The browser builds every sound from scratch while you play, like a synthesizer. Nothing was copied from another game, stock-photo site, or sample pack.

## "AI made it" usually means sloppy. So how do I know this isn't?

Because I tried hard to break it, and I got other AIs to try as well.

First, some vocabulary so this makes sense:

- **A test** is a small program that checks one thing and says pass or fail. The game has more than 1,700 of them.
- **Deterministic** means that if you do the exact same things, you get the exact same result every time. The game's rules work like that. That's what lets a robot player replay a level and prove it can be finished.
- **A bug** is a mistake in the code.
- **A leak** is when a program keeps grabbing memory and never gives it back, so it slows down over time.
- **Fuzzing** is throwing huge amounts of weird, random, nasty input at a program to see what makes it crash.

**The robot player.** A bot walks every one of the 68 levels to the exit, on all three difficulty settings. If it can't, the level isn't called finished.

**The AI attackers.** In October I gave Gemini and Grok (two other companies' AI assistants) one job: attack this game like the worst possible user. Their scripts are saved in a folder called `attack/`. Neither wrote any of the game.

- Gemini reported ten bugs and five leaks. Two were crash-level.
- Grok wrote 16 tests aimed at the save-game loader. All 16 failed on the first run. The worst one: a damaged save file could crash the game, and the Continue button would load that same file again, so you'd crash again every time.

All of that is fixed now. The tests stay in the game forever, so the bug can't quietly come back.

**The AIs were sometimes wrong, too.** That's the useful part. Gemini said there was a bug that could trap a player in a bottomless pit. I tested it with 1,740 random jumps off launch pads. 93 landed in the pit. Not one left the player standing on ground above it, which is what "trapped" would need. Gemini's test had cheated by teleporting the player into a spot you can't reach by playing. So I checked the claims and rated that one down.

Later I added a third AI, Codex. It found that a broken save could crash the game on the first tick. I fixed that, then fed **985 normal, healthy saves** through the fixed loader to make sure I hadn't broken the good ones. All 985 still worked. Codex also noticed that on the very last level, the game queued up nine radio messages but needed about 62 seconds to say them, and you only walk for about 25 seconds. So the story's last reunion wouldn't play. Fixed.

**Sound.** Grok counted every sound the game starts and stops: 2,000 started, 2,000 stopped. It found no leak and said so, instead of making something up. Another round found a real problem: a sound given a nonsense position could crash in the browser. Fixed, and there's a test for it.

**The art.** An AI named DeepSeek has no eyes. It told me so at the start of its report. It looked at the pixels as numbers instead. A group of outside AIs also reviewed the art style. Their verdict: keep the style, tidy the rough edges.

Then last week, real screenshots caught a real problem. When you hit an enemy, it flashes. The flash was so bright it turned the creature into a flat cream blob for a moment. I made it far gentler and added a test to keep it that way.

And when Gemini said two levels were "pitch black," I rendered them myself. It had taken a screenshot during a fade-in. Those levels are dark on purpose, and you can see fine in them.

![The ending: a figure walking toward a huge glowing wheel.](../../assets/baked/ui_ending_art.png)
*The ending picture. No spoilers.*

## What I haven't checked

Honest list:

- Nobody outside my own computer has played the whole game start to finish. I have never watched a stranger play it.
- I haven't tested it on Safari, or on a weak or old laptop.
- The checks I ran used one real graphics card.

![Two suns in an odd-coloured sky.](../../assets/baked/sky_marrow_wrong.png)
*A sky from the game. In Port Marrow, the sky stops being right.*

## What I'd like from you

Open the link. Play for ten minutes. Then tell me:

- Where did you get stuck?
- Where did you die and think "that wasn't fair"?
- What was too dark, too loud, or too confusing?
- Did anything crash, freeze, stutter or look wrong? Tell me which browser and computer you used.

Report it at [github.com/sumosizedginger/Hushfall/issues](https://github.com/sumosizedginger/Hushfall/issues).

The code is free for anyone to use (MIT licence). The game itself, its art, its levels and its story belong to me.

Now go break it.
