# MUSIC: a tune for every place, a version for every level (planned 2026-12-23; Episode 1 is written and waits for the owner's ear)

**The owner, 2026-12-23:** "I love the update to the music, but I really think we should have more than one track, especially for 68 maps."

## Where it stands

- **Eight tunes cover 68 levels** (`THEMES` in `src/audio/score.js`): harbour, works, choir, gate, threshold, deep, hive, root. Each has a calm version and a battle version of the same tune, and the music follows the fight.
- So a whole episode shares one tune. Nine levels in a row sound the same.
- Only the harbour tune had its second pass (five phrases in an order, over two minutes before it repeats, a 24-bar fight). The other seven are still short loops.
- **No boss has music of its own.** All seven bosses fight to their episode's tune.
- Everything is played by code. No recordings, no samples. That stays.

## The plan in one line

16 place tunes, 7 boss pieces, and small changes that give each of the 68 levels its own version.

**Why not 68 separate tunes?** You remember a tune because it comes back. 68 of them would be 68 you forget. 16 good ones, dressed differently each time, sound like a score somebody meant.

## 1. The 16 place tunes

Eight exist and get the harbour's treatment (more phrases, a longer fight). Eight are new:

| Tune | Where | What it sounds like |
|---|---|---|
| harbour *(done)* | Marrow Quay, Ferry Terminal | accordion-slow, a hymn for people who left |
| haul *(done, approved by ear 2026-12-24)* | Fishmarket Rows | men hauling a net: one low voice calls, all answer |
| ebb *(done, approved by ear 2026-12-24)* | The Drowned Chandlery | the pump: three notes and a breath, a horn calls and low men answer on the breath; the drain is the same three notes, one step lower each time |
| **streets** *(new)* | Customs Hall, Drowned Chandlery, Lamplighter Hill | a clerk's waltz with one beat missing |
| **tower** *(new)* | Signal House, Bell Tower of St. Orrin, Lighthouse Cellar | one bell and a voice on the radio that nearly makes a tune |
| works | Rail Yard, Kiln Row, Pump Cathedral | machines keeping time, brass on top |
| **salt** *(new)* | Brine Gate, Evaporation Pans, Rime Vault | thin glass notes, wide open, too bright |
| **graft** *(new)* | Cradle Annex, Slurry Undercroft, The Grafting Floor | a lullaby played on a saw |
| choir | Landing Scar to the Choirless Chamber | voices in the walls |
| gate | Ascent Tether to the Quiet Room | long horns, very little under your feet |
| threshold | Threshold Beach, Glass Steppe, Cantor Outpost, Reliquary Road, Threshold Ascent | a new shore, the harbour's tune upside down |
| **bellwright** *(new)* | Tuning Fork Fields, Chitin Aqueduct, Bellwright Yard | people at work who are not your enemies: a dance |
| deep | Sounding Deep Gate to the Drowned Choir | low, wet, far apart |
| **lantern** *(new)* | Lantern Ossuary, Harmonic Gardens, Ash Basilica | one small light: a plucked string in a huge room |
| hive | Hive-Song Approach to Pulse Foundry | a pulse that never lands where you expect |
| **mourning** *(new)* | Mourning Halls, The Reprise, Silent Orchard, Ines's Lamp | the harbour tune played by somebody who can hardly bear to |
| root | Root Bell Descent to Fault Line | the harbour's hymn, lower and slower |
| **last light** *(new)* | Last Tide, The Unrung Gate | everything taken away but the tune |

## 2. The seven boss pieces

Same rule for all: the boss's piece is the place's tune **taken over by the boss's own instrument**, and it changes when the fight does (half health, the last phase, the kill).

| Level | Boss | Its instrument |
|---|---|---|
| Bell Tower of St. Orrin | the Cantor | a choir that breathes in before every ring |
| The Grafting Floor | the Graft-Mother | a cello, sawn. She plays herself; her bow stroke is on the beat |
| The Cantor's Throat | the Grand Cantor | one enormous horn, answered by a small voice inside it |
| Gate Warden | the Gate Warden | two hands clapping, very slowly, and a held high light |
| Sounding Deep Heart | the Sub-Cantor | five small voices, out of tune because he is frightened |
| Choir of One | the Hive Cantor | every line sung at once, one line lost with each singer you kill |
| The Root Bell | the Root Bell | Marrow Quay's bell, wrong |

## 3. A version for each level

A level names a tune and a few changes, so a version costs four lines and not a new piece:

```json
"music": { "tune": "streets", "key": -2, "tempo": 0.94, "lead": "music_box", "without": ["bass"], "from": 2 }
```

- **key** (higher or lower), **tempo**, **lead** (which instrument carries the tune), **without** (parts left out), **from** (which phrase it opens on).
- **The rule for a run of levels:** never the same lead instrument twice in a row, and the first level of an episode plays its tune the plainest.
- **Secret levels** play their tune with no fight version until something attacks.

**As built:** the versions live in `src/audio/themes_e1.js` (`E1_LEVELS`), not in the map files: a map file's change makes its evidence stale, and music is not a rule of the game.

## 4. Order of work

1. **Episode 1.** ON since the owner's yes (`E1_ON`, 2026-12-23). First set 2026-12-23: they kept the waltz (`streets`: the Chandlery, Lamplighter Hill) and binned the rest ("town music for an RPG", "the first song reworked", "too slow"). Second set the same day: `count`, `signal`, `chant` and the Cantor's fight, each with a band of its own. **A new piece must bring its own drums, bass, moving figure, second melody and lead: new notes on the harbour's band sound like the harbour.** The owner said yes to the second set. **Their ear:** loves the fight beats and low voices, dislikes shrill leads and long slow openings.
   Level 6 has `undertow` (the owner's pick, 2026-12-29). `aboard` (Two Hundred Aboard) has their yes too and waits for a later level: `design/music/two-hundred-aboard.mjs`.
   Level 7 has `goahead` (the owner's pick, 2026-12-30: "I like go ahead just a little bit better"); its riff is Morse, K then R: *go ahead*, *received*. `breaker` (The Breaker) is liked too and waits: `design/music/the-breaker.mjs`.
2. The second pass on `works`, `choir` and `gate`, with `salt` and `graft`, and bosses two to four.
3. Campaign 2, act by act.

Each tune is written as notes in `score.js`, rendered to a file on the owner's computer with `node tools/dev/score-preview.mjs`, and listened to **before** it goes in the game.

## 5. How it is checked

- `tests/` already hold the score's rules (nothing starts in the past, the fight begins on the beat). New: every level names a tune that exists, no two neighbours sound the same, no tune repeats itself within 90 seconds.
- Loudness: the same average level as the harbour, measured, not guessed.
- **Whether it is any good is the owner's ear.** An AI can count notes but cannot tell you if a tune gives you goosebumps.
