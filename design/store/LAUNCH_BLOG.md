# I shipped a 68-map shooter that runs in a browser tab. Then I spent a month trying to break it.

**[▶ Play HUSHFALL free, right now: https://sumosizedginger.github.io/Hushfall/](https://sumosizedginger.github.io/Hushfall/)**

No download. No account. Open the link, click, play.

![The harbour at Port Marrow, the first night of the Hush. Title art, painted by code.](../../assets/baked/ui_title_art.png)
*The title screen. Every pixel of it is a program, not a person with a brush and not an image model.*

## What shipped

68 maps. Two campaigns. 62 main levels and 6 secret ones. 15 weapons, 21 kinds of creature, 7 bosses, 650 in-game messages, and a 9 MB build.

Those numbers are counted from the game's data by a script, not typed from memory. If I lie about the scale, the script is what catches me.

## What it is

HUSHFALL is an old-school first-person shooter. Levels you learn. Keys, switches, secrets behind walls that ring hollow. A handful of guns you swap between and get good at.

The setup: Port Marrow, the first night of the Hush. A low tone goes out over the town and everyone who hears it stops where they stand. You are Ines Calder, a Tide-Warden, and you can't hear it. You can only see what it does to people.

What it does is this. Alien invaders, the Vael, graft the stopped people into a silent army. Your neighbours, hauled back onto their feet.

**Campaign One** takes you from the harbour quay to the Gate in four episodes. **Campaign Two** takes you through the Gate and down.

The creatures have jobs, and each one has a tell you can learn to read. One sings in bursts. One wears plate and charges. One raises the dead. One mends the others. One takes aim and waits.

![A creature mid-fight in a Campaign One nave.](../../media/shot-combat.png)
*Fighting in the nave. This is a real frame from the real build, drawn as low-poly 3D, not sprites.*

The weapons are found, not handed out. The Harbour carbine. The Bell-breaker mortar. The Harpoon rifle. A Vael tuning-fork. A Shipwright's chainsaw. Three kinds of ammunition (fire, cold, piercing) change how a gun plays. Six mods change one for good.

Levels get a mechanic each: breathing doors, launch plates, airlocks, mirrors that carry a beam, a road that falls away behind you.

![A night rooftop with the hand lantern lit.](../../media/shot-lantern.png)
*Some maps are dark on purpose. You carry a lantern, and the oil runs out.*

It runs in the browser on keyboard and mouse or an Xbox or PlayStation pad. Three difficulties. Text size, sound captions, reduced flashing.

## How I built it, and who tried to break it

I'll say this first, because you'd find it anyway: I directed this and an AI coding agent, Claude, wrote it. The code, the story text, and the programs that paint and synthesise the art and sound. Every picture is baked by p5.js and p5.brush recipes. Every sound is synthesised in your browser by code. No image model or audio model made anything you see or hear. The details are in `design/store/AI_DISCLOSURE.md`.

"Made with AI" usually means five minutes and a prompt. This was not that, so I'll show the wreckage.

**The simulation is deterministic.** It runs on a fixed timestep, headless, with a seeded random number generator. The same inputs give the same game, bit for bit, whatever your frame rate. A route bot plays every one of the 68 maps to the exit on all three difficulties. More than 1,700 tests guard it, including 21 property tests that attack the rules with seeded random cases. One of them found a real bug in the arm solver that no shipped asset could trigger.

**Then I sent other AIs in to break it.** Different models, different blind spots, and none of them wrote a line of the game.

On 2026-10-14, Gemini and Grok got a prompt that said: attack this as the worst user who will ever download it. Their scripts are in `attack/`.

- Gemini filed ten defects and five leaks, two of them marked BLOCKER. One was a prototype-pollution crash in the shop code.
- Grok wrote 16 regression tests against the save loader. On the first run, 16 failed. The worst: a save the loader accepts could kill the frame loop, and the Continue button would load it again. Forever. A bricked game from a file.

Those are fixed. The tests are permanent now.

**Some of what they said was wrong, and that matters just as much.** Gemini reported a void softlock. I threw 1,740 random vent flights at every map with vents over open sky. 93 ended in the void. None ended with the player standing on ground over it. Gemini's script had teleported into a state play can't create. I rated it down and fixed the two lines anyway. In a later round, several of Gemini's claims did not survive a check against the code: a gamepad "locked out" of the Journal, and a rebinding function that supposedly corrupted its own arrays. The triage sheet (`design/audits/ROUND1_TRIAGE.md`) lists which claims were verified and which were only an agent's word.

On 2026-10-21 I added Codex. It found a load path where a null inside the saved projectile list passed the loader and threw on the first tick. I reproduced it, fixed it, then ran 985 honest saves from 14 maps through the new loader. All 985 loaded. It also caught the last Campaign Two map sending nine radio messages in about 25 seconds of walking. The queue needed about 62 seconds to say them. The ending's reunion scene never played live.

**Audio leaks.** Grok counted the sound graph: 600 plays, 2,000 sources started, 2,000 stopped. No leak proven, and the report says so plainly instead of inventing one. A different round found something real, though. A non-finite position handed to a sound would throw in a browser. That is guarded now and has a test.

**The art got torn apart too.** DeepSeek has no eyes, and said so at the top of its audit. It measured the pixels of the screenshots instead of looking at them. A Council of outside models then reviewed the art direction, and the verdict was: keep the direction, fix the finish. This week, real frames on the real graphics card showed a hit flash that washed creatures out to flat cream. The post pass multiplies light by 2.2, so a single hit blew past the tone curve. It's fixed, and a test now pins the ceiling.

And when Gemini told me two levels were pitch black, I rendered them. It had screenshotted a story scene's fade-in. Those maps are deliberately dark, and readable.

![The ending: a figure on a lit road toward a sun-wheel.](../../assets/baked/ui_ending_art.png)
*The ending art. I won't tell you what the road is.*

## What I don't know

Nobody outside my own machine has played this end to end. The bot walks a map in one to three minutes. A person takes several times that. I have never watched a stranger play it.

I haven't tested minimum graphics hardware, Safari, or a long sitting on a weak laptop. The build runs on one real GPU, headless, and my numbers come from that.

![A pair of suns over a wrong sky.](../../assets/baked/sky_marrow_wrong.png)
*One of the skies. The sky in Port Marrow stops being right.*

## Play it. Tell me what broke.

Open the link. Play ten minutes. Then tell me:

- where you got stuck,
- where you died and it felt cheap,
- what was too dark, too loud, too confusing,
- anything that crashed, froze, stuttered or looked wrong, and what browser and graphics card you had.

File it as an issue at [github.com/sumosizedginger/Hushfall/issues](https://github.com/sumosizedginger/Hushfall/issues). The code is MIT. The game and its art are mine.

Break it.
