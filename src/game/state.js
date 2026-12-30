// The shell's running state, in one place, by what it is for. main.js owns it; the dev test hook reads it. Nothing here is saved (saves are the world
// and the progress).
import { InputState } from '../engine/input.js';
import { newProgress } from '../engine/progress.js';
import { FrameHistogram, loadLog } from './playlog.js';
import { QualityGovernor } from './quality.js';
import { CaptionFeed } from './captions.js';

export function makeShellState({ storage, settings, firstMap }) {
  return {
    // the session: what is being played
    mode: 'title', // title | playing | paused | dying | dead | ending | complete | epilogue | cinematic | photo
    world: null,
    view: null,
    spare: null, // the level the title warmed up behind itself (main.js warmUp): its shaders are made, and kept until a level has its own
    curtain: null, // the loading page is up over a level that is built but not yet drawn: { at, drawn, lift }
    beginning: false, // a way into a level has been pressed and is waiting for the loading page to show
    loop: null,
    mapId: firstMap,
    nextId: undefined,
    difficulty: 'normal',
    seed: 1,
    timer: 0,
    // the campaign run's salvage, upgrade tiers and per-map records (engine/progress.js); saved with every save, reset by a new game
    progress: newProgress(),
    lastEarn: undefined,
    purse: null, // a level played again: what it paid into the campaign's saves (purse.js payReplay), or null
    bestBefore: 0, // the best time on this level and difficulty before the run that was just finished, in seconds (0: none)
    banked: false, // this level's win is written down (main.js bankLevel): at the end, or as the ferry leaves with the player on her
    lineTold: false, // on the line (engine/freight.js): the word about the player's own cord has been said
    lockerNote: undefined,
    carrySaveFailed: false, // the next level still needs to be saved before leaving the results
    loadedSlot: undefined,
    sinceLoad: undefined,
    ending: undefined,
    credits: undefined,
    cine: undefined,
    coldThen: undefined,
    artKey: undefined,
    holdSkip: undefined,
    commsHold: undefined,
    replay: false, // a finished map played again from the map select: no Continue, no checkpoint, no next map
    race: null, // the ghost out there with you (ghost.js GhostRun), or null
    raceLine: null, // what the results page says about the race
    profile: undefined, // the best on every map, across every campaign run (profile.js)
    afterTraining: null, // the difficulty a new game waits on while the training yard is walked
    checkAt: undefined,
    checkKills: 0, // how many were dead at that moment (checkpoints.js earnedByFighting)
    checkPending: undefined,

    // input: the keyboard, the mouse and the pad all reach the simulation through `input`
    input: new InputState(settings.bindings),
    settings,
    locked: false,
    lockFailed: false,
    lockClick: undefined,
    lockDenials: undefined,
    lockDeniedAt: undefined, // when the browser last refused the lock (performance.now), so a later click can ask again (retryLock)
    aimToggleOn: undefined,
    capture: null,
    capturePad: undefined,
    pad: undefined,
    gp: undefined,
    padActive: undefined,
    padSprint: undefined,
    padSprintHeld: undefined,
    padSprintEngaged: undefined,
    padWasConnected: undefined,
    wheel: undefined,
    wheelMuffled: undefined,
    touch: undefined, // the on-screen controls' device (touch.js)
    caps: undefined, // what this browser can do (mobile.js detectCaps)
    lastInput: null, // 'touch' | 'mouse' | 'key' | 'pad': decides whether the on-screen buttons show
    touchOn: false, // the on-screen buttons are up and in play (no pointer lock is asked while they are)

    // screens: the Journal, the maps and the text over the game
    mapOpen: false,
    unread: new Set(),
    journalTab: 'map',
    hintLast: undefined, // when each lesson that comes back (hints.js `again`) was last said, by its id
    hintAt: undefined, // the world time the last lesson (hints.js) was shown: the next waits 20 s of play
    keysAsked: new Set(), // the keys whose locked doors have been tried in this attempt (keymarks.js)
    finds: { quiet: false, forms: false }, // what the map may ring: nobody is left, the steel door was asked (finds.js)
    photo: null, // the flying camera of photo mode: { cam (photo.js), back: 'playing' | 'paused' }
    bug: null, // the open F9 report: { back: where the player was, shot: the picture } (bugmenu.js)
    body: null, // the player's body after a death, until the next try of that level hangs it in a pod (engine/podbell.js)
    journalFromPause: false, // the Journal was opened from the pause menu: it closes back to it
    journalPins: undefined,
    objectives: [],
    recordFrom: undefined,
    pageFrom: undefined, // 'title' | 'pause': where the settings or the licences were opened from, and go back to
    miniN: 0,
    miniModel: null,
    captions: new CaptionFeed(),

    // timing: the clock the simulation is fed, and what the frames measured
    timeScale: undefined,
    devScale: undefined,
    manual: false, // the dev test hook owns the clock
    frameTimes: [],
    last: performance.now(),
    governor: new QualityGovernor(settings.internalWidth),
    hist: new FrameHistogram(),

    // the play log and the stats database
    playlog: loadLog(storage),
    attempt: 0,
    attemptLogged: true,
    attemptShared: true, // the anonymous summary of this attempt has gone to observatory.js (once per attempt)
    survey: null,
    stats: undefined,
    statsOff: undefined,
    statsNote: undefined,
    statsLastRun: undefined,
    statsFrom: undefined,
    statsScope: undefined,

    // the dev test hook
    events: [], // every event this session (the hook reads and clears it)
  };
}
