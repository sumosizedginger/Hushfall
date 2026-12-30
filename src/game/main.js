// HUSHFALL runtime: state machine (title / playing / paused / dying / ending) around the headless engine + Three.js view.
import { loadProfile, saveProfile, recordFinish, keepFinds, finishedBefore, challengesOf, markName, keepForAgain, againCarry } from './profile.js';
import { earnedByFighting, earnsCheckpoint, safeToSave } from './checkpoints.js';
import { nextHint, keyNamer } from './hints.js';
import trainingSrc from '../../maps-dev/TRAINING.json';
import * as THREE from 'three';
import { openPaintings, titleArtUrl, endingArtUrl, endingArt2Url, coldTowerUrl, endingCoastUrl, endingLampDarkUrl } from '../render/textures.js';
import { GameView, LEVEL_OPTS } from '../render/view.js';
import { levelSteps } from '../render/levelmesh.js';
import { Prebuild } from './prebuild.js';
import { Levels } from './levels.js';
import { createWorld, step, drainEvents, useTarget } from '../engine/world.js';
import { handAt } from '../engine/cracks.js';
import { allFoes, bodyOf, hangBody, podCount } from '../engine/podbell.js';
import { holds, inPlay, leftBehind } from './totals.js';
import { ringsOf, quiet } from './finds.js';
import { PHOTO_HELP, PhotoCamera, photoName } from './photo.js';
import { PEELS } from '../render/xray.js';
import { castOff, rideCarry, stepRide } from '../engine/castoff.js';
import { freightCarry, LINE, stepFreight, takeUp } from '../engine/freight.js';
import { held, onNext, onWin } from './wayout.js';
import { lockBusy } from '../engine/airlock.js';
import { automated, askLock, retryLock, supportsPointerLock } from './lockpolicy.js';
import { detectCaps, planFor, goFullscreen, leaveFullscreen, touchUiVisible, lockWanted, isPlayKey, padTakesOver, IOS_HINT } from './mobile.js';
import { TouchDevice } from './touch.js';
import { TouchUI } from './touchui.js';
import { makeShellState } from './state.js';
import CAMPAIGN from '../../CAMPAIGN_MANIFEST.json';
import { nextMapId, mapName } from './campaign.js';
import { SOON, gate, shelf } from './release.js';
import { FixedLoop } from '../engine/loop.js';
import { makeSave, loadWorld, SaveStore, storeSave } from '../engine/save.js';
import { GhostRecorder, GhostRun, GhostShelf, beats, gapLine, raceLine } from './ghost.js';
import { payReplay, purseOf, replayCarry, replayPayLine, spendReplay } from './purse.js';
import { TICK, VIEW, WEAPONS, MELEE_ORDER, ENEMIES } from '../engine/defs.js';
import { newProgress, sanitizeProgress, earn, buy, buyMod, buyGunUp, rankAdvice, leanRun } from '../engine/progress.js';
import { UI, escHtml } from './ui.js';
import { holdForComms } from './commsqueue.js';
import { AudioEngine } from '../audio/engine.js';
import { automapModel } from '../engine/automap.js';
import { drawAutomap } from './automap.js';
import { loadSettings, saveSettings, SETTINGS_TABS, defaultSettings } from './settings.js';
import { applyRebind, defaultBindings, prettyCode, legendText } from './bindings.js';
import { RADIO_SOUND } from '../audio/events.js';
import { PadDevice, snapshotOf, padGlyph, padLegend, assistScale, rumbleFor, applyPadRebind, defaultPadBindings } from './gamepad.js';
import { Wheel, WHEEL_SLOTS, easeScale, timeScaleFor, wheelModel, wheelSvg } from './wheel.js';
import { pickNext, navDir, NavRepeat } from './padmenu.js';
import { TitleView } from './titleview.js';
import { RangeMeter } from './rangemeter.js';
import { ENDINGS, COLD_OPEN, endingFor, tally, startSequence, stepSequence, pressSequence, skipSequence, viewSequence } from './ending.js';
import { recordAdd, recordAtAdd, foundAdd, attemptReset, recordView, recordCounts, recordScenes, isDocument } from './record.js';
import { BugMenu, sendBug, takePicture } from './bugmenu.js';
import { bugReport } from './bugreport.js';
import { guardedFrame, makeReport, appendReport, reportText, loadErrors, saveErrors } from './errorlog.js';
import { journalLog, openTab, objectivesPage, itemsPage, tabAfter, journalPadStep, JOURNAL_TABS, placeOf } from './journal.js';
import { pauseInfo } from './pauseinfo.js';
import { keyMarks, keyObjective, lockedPrompt } from './keymarks.js';
import { SAVE_POINT_SLOT, continueLabel, readSavePoint } from './savepoint.js';
import { referenceRows } from './stats/schema.js';
import { statsHtml, deathLine } from './stats/page.js';
import { seenKinds, bestiaryPage } from './bestiary.js';
import { captionFor } from './captions.js';
import { GameObservatory } from './observatory.js';
import { firstRunLine, controlsCard } from './firstrun.js';
import { creditsLines, creditsHeight, creditsState } from './credits.js';
import { loadLog, saveLog, clearLog, addLevel, addSurvey, exportText, describe, addCrash } from './playlog.js';
import { drawMinimap, MINIMAP, nearbyCells, objectiveTarget } from './minimap.js';
import { MapMarks } from './mapmarks.js';
import { floorAt } from '../engine/terrain.js';
import { resolveScene, cameraAt, startScene, advanceScene, skipScene, subtitleAt, fadeAt, hasSeen, markSeen } from './cinematics.js';
import { SCENE, SCENES } from './scenes.js';

const canvas = document.getElementById('c'),
  mapCanvas = document.getElementById('automap'),
  miniCanvas = document.getElementById('minimap'),
  mapMarks = new MapMarks();
// every level's file is here, and none is opened before somebody asks for it (levels.js)
const levels = new Levels([...Object.values(import.meta.glob('../../maps/*.json', { eager: true, import: 'default' })), trainingSrc]),
  MAPS = levels.shelf;
// the dev-only weapons range lives in maps-dev/, never in maps/ (it is not a campaign map and no validation, status or test counts it); loaded only
// by the dev server
const devMapsReady = import.meta.env.DEV
  ? Promise.all(
      Object.values(import.meta.glob('../../maps-dev/*.json', { import: 'default' })).map((load) => load().then((src) => MAPS[src.id] || levels.add(src))),
    )
  : Promise.resolve();
const rangeMeter = new RangeMeter(),
  rangeEl = document.getElementById('range-hud');

const memory = new Map();
const storage = (() => {
  try {
    localStorage.setItem('_hf', '1');
    localStorage.removeItem('_hf');
    return localStorage;
  } catch {
    return { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v), removeItem: (k) => memory.delete(k) };
  }
})();
const store = new SaveStore(storage),
  film = new GhostRecorder(), // this run, written down as it is played (ghost.js)
  ghosts = new GhostShelf(storage);
const observatory = new GameObservatory({
  storage,
  endpoint: import.meta.env.VITE_OBSERVATORY_URL || '',
  build: import.meta.env.VITE_OBSERVATORY_BUILD || 'web',
});

const prefersReducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const { settings, notes: settingsNotes } = loadSettings(storage, prefersReducedMotion);

const audio = new AudioEngine(settings);
// browsers keep audio locked until a gesture: every real key/pointer press tries to unlock (idempotent, cheap once running)
for (const evt of ['pointerdown', 'keydown']) addEventListener(evt, () => audio.unlock(), { capture: true });
document.addEventListener('click', (e) => {
  if (e.target.closest?.('button')) audio.play('ui_click');
});
// one thing is chosen at a time: what the mouse points at takes the focus from what the keys or the pad had chosen
document.addEventListener('mouseover', (e) => {
  const b = e.target?.closest?.('.screen button'),
    had = document.activeElement;
  if (b && had !== b && had?.matches?.('.screen :is(button, summary, a)')) b.focus({ preventScroll: true });
});

/** a failure the player must be told about (instead of a title screen whose buttons do nothing) */
function fatal(msg) {
  for (const el of document.querySelectorAll('.screen')) el.classList.add('hidden');
  document.getElementById('error-text').textContent = msg;
  document.getElementById('screen-error').classList.remove('hidden');
}
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
} catch (err) {
  fatal(
    'WebGL is not available in this browser, so HUSHFALL cannot draw. Try a current Chrome, Edge or Firefox with hardware acceleration on. (' +
      err.message +
      ')',
  );
  throw err;
}
renderer.setPixelRatio(1);
renderer.autoClear = false;
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  g.mode = 'title';
  document.exitPointerLock?.();
  fatal('The graphics context was lost (a GPU reset or driver hiccup). Reload the page to continue: a quick save is not affected.');
});
const paint = openPaintings(), // they arrive behind the title, which waits for none of them; a level waits for its own (paintings.js)
  { tex } = paint;
for (const id of ['title-art', 'ending-art']) {
  const im = document.getElementById(id);
  im?.addEventListener?.('load', () => im.classList.toggle('hires', im.naturalWidth >= 640));
} // look polish 9: a plate painted large is shown smoothed, the small pixel plates stay pixelated
document.getElementById('title-art').src = titleArtUrl();
// FREEZE F9: the plates an epilogue changes to are fetched ahead, so a card never waits for its picture: the tower of a new player's opening now, those of the
// campaigns' ends (2 MB, hours away) once the levels have theirs
if (!settings.coldOpenSeen) new Image().src = coldTowerUrl();
const endingPlates = () => [endingArtUrl(), endingCoastUrl(), endingLampDarkUrl(), endingArt2Url()].forEach((u) => (new Image().src = u));

const isOut = gate(CAMPAIGN, import.meta.env.DEV && !new URLSearchParams(location.search).has('public')); // which levels may be entered (release.js)
const FIRST_MAP = 'C1E1M01'; // a new game always starts here (audit A17: it used to re-enter the last map played)
const g = makeShellState({ storage, settings, firstMap: FIRST_MAP });
g.profile = loadProfile(storage);

// THE STATS DATABASE (src/game/stats, design/STATS_DATABASE.md): sql.js starts in the background. The game never waits for it; if it cannot start,
// the stats are off this session and the stats screen says why.
g.stats = null;
g.statsOff = false;
g.statsNote = 'The stats are still starting.';
g.statsScope = 'pt';
g.statsLastRun = null;
import('./stats/boot.js')
  .then((m) => m.bootStats(referenceRows({ manifest: CAMPAIGN, maps: levels.files, weapons: WEAPONS, enemies: ENEMIES })))
  .then(
    (S) => {
      g.stats = S;
      g.statsNote = '';
      if (g.world && ['playing', 'paused', 'cinematic'].includes(g.mode)) statsBegin(g.world.time > 0);
      filePlays();
    }, // (a level started before the stats were ready is recorded from now on)
    (e) => {
      console.warn('stats off:', e);
      g.statsNote = 'The stats are off this session (' + String(e?.message ?? e).slice(0, 100) + ').';
    },
  );

g.pad = new PadDevice(settings.padBindings, settings.gamepad);
g.wheel = new Wheel();
g.touch = new TouchDevice(settings.touch); // the on-screen controls of a phone or tablet (touch.js, touchui.js, mobile.js)
const touchUi = new TouchUI(document.getElementById('touch-ui'), g.touch);
g.caps = detectCaps(window);
g.lastInput = null; // 'touch' | 'mouse' | 'key' | 'pad': what the player used last (the buttons hide for the others)
g.touchOn = false;
g.timeScale = 1;
g.padActive = false;
g.gp = null;
g.padWasConnected = false;
g.padSprint = false;
g.padSprintEngaged = false;
g.padSprintHeld = false;
g.capturePad = null;
g.wheelMuffled = false; // the controller and the weapon wheel (gamepad.js, wheel.js)

/** every painting in the order it will be needed: the likely level's, then the yard's and every level's after it, then what the ends of the campaigns show */
async function fetchPaintings() {
  const first = likelyMap(),
    order = CAMPAIGN.maps.map((m) => m.id).filter((id) => levels.files[id] && isOut(id)),
    from = Math.max(0, order.indexOf(first)),
    next = [...order.slice(from), ...order.slice(0, from)].map((id) => levels.files[id]);
  await paint.want(next[0]);
  await paint.rest([levels.files.TRAINING, ...next]);
  endingPlates();
  await paint.all();
}
/**
 * every button that leads into a level: the loading page is up before anything heavy starts, so the press is answered at once; its
 * paintings are sent for, and the level is built while they come (curtain waits for them). `idOf` names the level
 */
const begin =
  (go, idOf = () => null) =>
  (...a) => {
    if (g.manual) return go(...a); // the dev test hook wants its level now
    if (g.beginning) return;
    g.beginning = true;
    const file = levels.files[idOf(...a)];
    ui.show('loading', { name: file?.name });
    if (file) paint.want(file);
    requestAnimationFrame(() =>
      setTimeout(() => {
        g.beginning = false;
        try {
          go(...a);
        } catch (e) {
          crash(e, 1);
        }
      }),
    );
  };

const ui = new UI({
  newGame: (d, { skipOffer = false, fresh = false } = {}) => {
    if (!fresh && canContinue()) return ui.askFresh(ui.h.continueLabel?.() ?? '', () => ui.h.newGame(d, { skipOffer, fresh: true }));
    g.replay = false;
    if (!skipOffer && !settings.trainingOffered) {
      settings.trainingOffered = true; // asked once, before the first new game
      saveSettings(storage, settings);
      ui.offerTraining(d);
      return;
    }
    g.progress = newProgress();
    audio.play('title_' + d, { gain: 0.8 }); // the bell in the harbour answers, once
    const go = begin(
      () => startLevel({ difficulty: d, seed: 1 + Math.floor(Math.random() * 1e6), replaceCampaign: true }),
      () => FIRST_MAP,
    );
    if (!settings.coldOpenSeen && settings.cinematics !== 'off') startColdOpen(go);
    else go();
  }, // the cold open plays before the first level of a new game, once
  backToCheckpoint: begin(
    () => {
      const s = checkpointSave();
      if (s) applySave(s, 'check');
      else restartLevel();
    },
    () => g.mapId,
  ),
  // the pause screen's page: where you are, this run, you, your arms, your best, what was said, the campaign (pauseinfo.js)
  pauseInfo: () =>
    g.world
      ? pauseInfo({
          world: g.world,
          map: MAPS[g.mapId],
          manifest: CAMPAIGN,
          mapId: g.mapId,
          profile: g.profile,
          progress: g.progress,
          unread: g.unread,
          files: levels.files,
          out: isOut,
        })
      : null,
  pauseJournal: () => openJournal(true),
  photo: () => openPhoto(),
  canAgain: () => !!g.profile.again,
  playAgain: (fresh = false) => {
    const carry = againCarry(g.profile);
    if (!carry) return;
    if (fresh !== true && canContinue()) return ui.askFresh(ui.h.continueLabel?.() ?? '', () => ui.h.playAgain(true));
    g.replay = false;
    g.progress = newProgress();
    g.progress = { ...g.progress, upgrades: { ...carry.upgrades } };
    begin(
      () => startLevel({ difficulty: 'hard', seed: 1 + Math.floor(Math.random() * 1e6), carry, replaceCampaign: true }),
      () => FIRST_MAP,
    )();
  },
  openMaps: () => {
    if (g.mode !== 'title') return;
    ui.mapsScreen(shelf(CAMPAIGN, levels.files, g.profile, isDocument, isOut, purseOf(store, CONTINUE_SLOTS)?.progress.records));
    ui.show('maps');
  },
  closeMaps: () => {
    if (ui.screen === 'maps') ui.show('title', { canContinue: canContinue() });
  },
  replayMap: (id, difficulty) => {
    if (!isOut(id)) return;
    if (id === FIRST_MAP && !finishedBefore(g.profile, id) && !canContinue()) return ui.h.newGame(difficulty); // (the first level for the first time is the game)
    const purse = purseOf(store, CONTINUE_SLOTS);
    g.progress = { ...newProgress(), ...(purse ? { upgrades: { ...purse.progress.upgrades } } : {}) };
    g.replay = true; // on its own: no Continue, no checkpoint, no next map; what is done better pays into the campaign (purse.js)
    begin(
      () => startLevel({ mapId: id, difficulty, seed: 1 + Math.floor(Math.random() * 1e6), carry: replayCarry(purse, MAPS[id]) }),
      () => id,
    )();
  },
  resetTab: (tab) => {
    const d = defaultSettings(prefersReducedMotion);
    for (const k of SETTINGS_TABS[tab]?.keys ?? []) ui.h.setSetting(k, d[k]);
    ui.syncSettings(settings);
  },
  training: (thenPlay = null) => {
    g.afterTraining = thenPlay;
    g.replay = true;
    g.progress = newProgress();
    begin(
      () => startLevel({ mapId: 'TRAINING', difficulty: 'normal', seed: 1 }),
      () => 'TRAINING',
    )();
  },
  keyOf: (a) => keyNamer(naming())(a),
  buyUpgrade: (track) => buyUpgrade(track),
  buyMod: (id) => buyModTier(id),
  buyGun: (kind, gun) => buyGun(kind, gun),
  obsEnabled: () => observatory.enabled,
  obsSharing: () => observatory.sharing,
  obsShare: async (yes) => {
    await observatory.share(yes);
    ui.syncSettings(settings);
  },
  bellSway: () => g.mode === 'title' && g.spare && behind.sway(g.spare),
  sound: (id) => audio.play(id),
  openPage: (name) => openPage(name),
  closePage: () => closePage(),
  openTerms: () => g.mode === 'title' && ui.show('terms'),
  closeTerms: () => ui.screen === 'terms' && ui.show('title', { canContinue: canContinue() }),
  continueGame: begin(
    () => {
      g.replay = false;
      const r = loadFirstSave();
      if (!r) ui.show('title', { canContinue: canContinue(), note: 'No usable save.' });
    },
    () => likelyMap(),
  ),
  crashToTitle: () => {
    ui.hideCrash();
    ui.show('title', { canContinue: canContinue(), note: '' });
  },
  journalTab: (tab) => {
    g.journalTab = JOURNAL_TABS.includes(tab) ? tab : 'map';
    ui.journalShowTab(g.journalTab);
  },
  resume: () => resume(),
  quickSave: () => quickSave(),
  quickLoad: () => quickLoad(),
  playRadio: () => audio.play(RADIO_SOUND),
  restartLevel: begin(
    () => restartLevel(),
    () => g.mapId,
  ),
  quitToTitle: () => quitToTitle(),
  nextLevel: begin(
    () => nextLevel(),
    () => g.nextId,
  ),
  savePoint: () => openSavePoint(),
  savedBack: () => closeSavePoint(),
  continueLabel: () => {
    const newest = newestSaves()[0];
    return newest ? continueLabel(newest[1].save, CAMPAIGN) : 'Continue';
  },
  // the newest save waits for a level that is not out yet: what is said on the button instead
  continueSoon: () => {
    const id = newestSaves()[0]?.[1].save.campaign?.mapId;
    return id && !isOut(id) ? `${mapName(CAMPAIGN, id)}: ${SOON.toLowerCase()}. What you carry is kept for it.` : null;
  },
  epiloguePress: () => epiloguePress(),
  openCredits: () => openCredits(),
  closeCredits: () => closeCredits(),
  openRecord: (from) => openRecord(from),
  closeRecord: () => closeRecord(),
  replayScene: begin(
    (id) => replayScene(id),
    (id) => SCENE[id]?.map,
  ),
  openStats: (from) => openStats(from),
  closeStats: () => closeStats(),
  statsScope: (sc) => {
    g.statsScope = sc === 'pt' ? 'pt' : 'life';
    syncStats();
  },
  statsExport: () => statsExport(),
  statsImport: (f) => statsImport(f),
  beginRebind: (action, slot) => {
    g.capture = { action, slot };
    ui.syncBindings(g.input.bindings, g.capture, 'Press a key, mouse button or wheel. Esc cancels.');
  },
  resetBindings: () => {
    g.capture = null;
    commitBindings(defaultBindings(), 'Controls reset to default.');
  },
  setPadSetting: (k, v) => {
    settings.gamepad[k] = v;
    saveSettings(storage, settings);
    g.pad.setSettings(settings.gamepad);
    if (k === 'glyphs') refreshLegends();
  },
  resetPadBindings: () => {
    g.capturePad = null;
    commitPadBindings(defaultPadBindings(), 'Controller buttons reset to default.');
  },
  beginPadRebind: (action) => {
    g.capture = null;
    g.capturePad = { action };
    ui.syncPadBindings(settings.padBindings, action, g.pad.family, 'Press a button on the pad. Esc cancels.');
  },
  playlogExport: () => {
    const blob = new Blob([exportText(g.playlog)], { type: 'application/json' }),
      a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'hushfall-playlog.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  playlogCopy: () => {
    navigator.clipboard?.writeText(exportText(g.playlog)).then(
      () => ui.playlogNote('Copied. ' + describe(g.playlog)),
      () => ui.playlogNote('Could not copy: use Export instead.'),
    );
  },
  playlogClear: () => {
    clearLog(storage);
    g.playlog = loadLog(storage);
    logMeta();
    ui.playlogNote('Cleared. ' + describe(g.playlog));
  },
  surveyAnswer: (k, v) => {
    g.survey ??= { answers: {}, note: '' };
    g.survey.answers[k] = v;
    commitSurvey();
    ui.survey(true, g.survey.answers, g.survey.note);
  },
  surveyNote: (t) => {
    g.survey ??= { answers: {}, note: '' };
    g.survey.note = t;
    commitSurvey();
  },
  setSetting: (k, v) => {
    settings[k] = v;
    saveSettings(storage, settings);
    if (k === 'aimToggle') g.input.setToggle('aim', v);
    if (k === 'autoReload') g.input.manualReload = !v;
    if (k === 'fireToggle') g.input.setToggle('fire', v);
    if (k === 'ghost' && g.view && g.world) raceGhost();
    if (k === 'sprintToggle') applySprintToggle();
    if (k === 'crouchToggle') g.input.setToggle('crouch', v);
    if (k === 'touch') {
      g.touch.setSettings(v);
      touchUi.layout();
    }
    if (k === 'masterVolume' || k === 'sfxVolume' || k === 'musicVolume') audio.applySettings(settings);
    if (k === 'internalWidth') {
      g.governor.reset(v);
      resize();
      g.view?.setEffects(0);
    }
    if (k === 'autoQuality') {
      resize();
      g.view?.setEffects(v !== false ? g.governor.effects : 0);
    }
    if (k === 'crosshair') ui.applyCrosshair(v);
    if (k === 'textSize' || k === 'reducedMotion' || k === 'hitMarks' || k === 'captionSize' || k === 'captionPlate') applyComfort();
    if (k === 'hitMarks') audio.applySettings(settings);
    if (k === 'captions' && !v) g.captions.clear();
    if (k === 'playLog') {
      if (v) logMeta();
      ui.playlogNote(describe(g.playlog));
    }
    if (k === 'minimap') {
      ui.setMinimap(v);
      g.miniModel = null;
    }
    if (
      (k === 'outline' ||
        k === 'paint' ||
        k === 'fov' ||
        k === 'brightness' ||
        k === 'reducedMotion' ||
        k === 'headBob' ||
        k === 'gore' ||
        k === 'palette' ||
        k === 'reduceFlashes') &&
      (g.view ?? g.spare)
    ) {
      (g.view ?? g.spare).setLook(settings);
      behind.redraw = true;
    }
  },
});
g.input.manualReload = !settings.autoReload;
g.input.setToggle('aim', settings.aimToggle);
applySprintToggle();
g.input.setToggle('crouch', settings.crouchToggle);
function commitBindings(b, note = '') {
  g.input.setBindings(b);
  settings.bindings = JSON.parse(JSON.stringify(g.input.bindings));
  saveSettings(storage, settings);
  ui.syncBindings(settings.bindings, null, note);
}
/** a device event while the remap screen is waiting: assign it (or cancel) */
function captureCode(code) {
  const { action, slot } = g.capture;
  g.capture = null;
  if (code === 'Escape') return ui.syncBindings(g.input.bindings, null, 'Cancelled.');
  const r = applyRebind(g.input.bindings, action, slot, code);
  if (!r.ok) return ui.syncBindings(g.input.bindings, null, r.reason + '.');
  commitBindings(r.bindings, r.displaced.length ? `${prettyCode(code)} taken from: ${r.displaced.join(', ')}.` : `${prettyCode(code)} assigned.`);
}
applyComfort();
ui.syncSettings(settings);
ui.syncCrosshair(settings.crosshair);
ui.syncBindings(settings.bindings);
ui.syncPadBindings(settings.padBindings, null, g.pad.family);

/* * the text size and the reduced-motion class of the page (the view reads reducedMotion through setLook) */
function applyComfort() {
  const c = document.body?.classList;
  if (!c?.toggle) return;
  c.toggle('ui-large', settings.textSize === 'large');
  c.toggle('ui-larger', settings.textSize === 'larger');
  c.toggle('reduced-motion', !!settings.reducedMotion);
  c.toggle('no-hitmarks', settings.hitMarks === false);
  c.toggle('cap-plate', settings.captionPlate !== false);
  if (document.body?.dataset) document.body.dataset.capsize = settings.captionSize ?? 'normal';
}

/** the secrets and the documents of this attempt, by name */
const findsOf = (w) => ({
  secrets: [...w.secretsFound],
  docs: w.map.messages.filter((m) => w.messagesSeen.includes(m.id) && isDocument(m.speaker || '')).map((m) => m.id),
});
/** an attempt is over, however it ended: what was found in it stays found */
function keepFound() {
  if (!g.world || !CAMPAIGN.maps.some((m) => m.id === g.mapId)) return;
  const p = keepFinds(g.profile, g.mapId, findsOf(g.world));
  if (p === g.profile) return;
  g.profile = p;
  saveProfile(storage, p);
}
/* * one finished attempt at a map goes into the play log, if the player turned the log on (never twice for one attempt) */
function logAttempt(outcome) {
  keepFound();
  shareAttempt(outcome);
  if (!settings.playLog || !g.world || g.attemptLogged) return;
  g.attemptLogged = true;
  const w = g.world,
    p = w.player,
    st = w.stats ?? {};
  g.playlog = addLevel(g.playlog, {
    map: g.mapId,
    difficulty: g.difficulty,
    outcome,
    seconds: w.time,
    kills: st.kills,
    damageTaken: st.damageTaken,
    secrets: st.secrets,
    items: st.items,
    deathAt: outcome === 'dead' ? [Math.floor(p.x / w.map.cell), Math.floor(p.z / w.map.cell)] : null,
    frames: g.hist.stats(renderWidth()),
    attempt: g.attempt,
  });
  saveLog(storage, g.playlog);
  ui.playlogNote(describe(g.playlog));
}
/** the anonymous summary of one finished attempt, unless the player switched that off (observatory.js decides) */
function shareAttempt(outcome) {
  if (!observatory.sharing || !g.world || g.attemptShared) return;
  g.attemptShared = true;
  const w = g.world,
    p = w.player,
    st = w.stats ?? {};
  observatory.attempt({
    map: g.mapId,
    difficulty: g.difficulty,
    outcome,
    seconds: w.time,
    kills: st.kills,
    damageTaken: st.damageTaken,
    secrets: st.secrets,
    items: st.items,
    deathAt: outcome === 'dead' ? [Math.floor(p.x / w.map.cell), Math.floor(p.z / w.map.cell)] : null,
    frames: g.hist.stats(renderWidth()),
    attempt: g.attempt,
  });
}
function logMeta() {
  try {
    const gl = renderer.getContext?.(),
      x = gl?.getExtension?.('WEBGL_debug_renderer_info');
    const ua = (navigator.userAgent || '').match(/(Edg|Chrome|Firefox|Version)\/(\d+)/);
    g.playlog.renderer = String((x && gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) || '').slice(0, 80);
    g.playlog.browser = ua ? (ua[1] === 'Version' ? 'Safari' : ua[1] === 'Edg' ? 'Edge' : ua[1]) + ' ' + ua[2] : '';
    g.playlog.day = new Date().toISOString().slice(0, 10);
  } catch {
    /* the log works without it */
  }
}
function commitSurvey() {
  if (!g.survey) return;
  g.playlog = addSurvey(g.playlog, g.mapId, g.attempt, g.survey.answers, g.survey.note);
  saveLog(storage, g.playlog);
  ui.playlogNote(describe(g.playlog));
}
logMeta();
ui.playlogNote(describe(g.playlog));
addEventListener('pagehide', () => {
  if (g.mode === 'playing' || g.mode === 'paused') {
    logAttempt('quit');
    statsEnd('quit');
  }
}); // closing the tab in the middle of a map is the commonest way to stop: it is an attempt too

// the stats: what the shell tells the recorder, and the stats screen ----
/** a stats call never breaks the game: an error switches the recording off for this session and the stats screen says so */
function statsTry(fn) {
  if (!g.stats || g.statsOff) return null;
  try {
    return fn(g.stats);
  } catch (e) {
    console.warn('stats error:', e);
    g.statsOff = true;
    g.statsNote = 'The stats stopped recording this session after an error (' + String(e?.message ?? e).slice(0, 100) + ').';
    return null;
  }
}
/**
 * a level begins (fresh, restarted or loaded): its run in the stats. The range and the dev maps are not recorded. The playthrough's number goes into
 * the progress, and so into every save.
 */
function statsBegin(fromSave) {
  statsTry((S) => {
    const w = g.world;
    if (!w || w.map.range || w.map.dev || !S.rec.levels.has(g.mapId)) return;
    const pt = g.progress.statsPt == null ? S.newPlaythrough(g.difficulty) : S.ensurePlaythrough(g.progress.statsPt, g.difficulty);
    if (pt !== g.progress.statsPt) g.progress = { ...g.progress, statsPt: pt };
    S.startRun({ levelId: g.mapId, difficulty: g.difficulty, pt, fromSave, time: w.time });
  });
}
/** the run in progress ends ('complete' | 'dead' | 'quit' | 'restart' | 'reloaded'); the stats are then saved */
function statsEnd(outcome) {
  const id = statsTry((S) => {
    const run = S.runId;
    return S.endRun(outcome, g.world) ? run : null;
  });
  if (id != null) {
    g.statsLastRun = id;
    statsSave();
    filePlays(outcome);
  }
}
/** the development build on this computer files every finished run where F9 reports go (playbox.js); a script-driven browser does not */
function filePlays(outcome = null) {
  if (!import.meta.env.DEV || automated() || !g.stats || !['localhost', '127.0.0.1'].includes(globalThis.location?.hostname)) return;
  const w = g.world,
    s = w?.stats,
    last =
      outcome && w
        ? {
            run: g.statsLastRun,
            mapVersion: w.mapVersion ?? null,
            seed: w.seed,
            seconds: Math.round(w.time),
            health: Math.round(w.player.hp),
            armour: Math.round(w.player.armor),
            stats: { ...s },
            bellRings: w.bell?.rings ?? null,
            frameMs: g.frameTimes?.at(-1) ?? null,
          }
        : null;
  import('./playbox.js').then((m) => m.sendPlays({ db: g.stats.db, storage: localStorage, last })).catch(() => {});
}
function statsSave() {
  statsTry((S) => {
    S.save().then(() => {
      if (ui.screen === 'stats') ui.statsStatus(g.statsOff ? g.statsNote : S.status);
    });
  });
}
const statsCard = () => statsTry((S) => S.runCard(g.statsLastRun, g.progress.statsPt ?? null));
/** YOUR STATS, from the title (the playthrough of the save Continue would load) or the pause menu (the one being played) */
function openStats(from) {
  g.statsFrom = from === 'title' ? 'title' : 'pause';
  syncStats();
}
function closeStats() {
  if (ui.screen !== 'stats') return;
  if (g.statsFrom === 'title') ui.show('title', { canContinue: canContinue() });
  else ui.show('pause', { canLoad: hasQuick() });
}
const statsWhere = (id, x, z) => {
  const m = MAPS[id],
    c = m?.cell ?? 2;
  return m ? placeOf(m, Math.floor(x / c), Math.floor(z / c)) : '';
};
function syncStats(note = '') {
  const S = g.stats,
    pt = (g.statsFrom === 'title' ? titleProgress() : g.progress).statsPt ?? null,
    scope = pt == null ? 'life' : g.statsScope;
  let m = null;
  if (S) {
    try {
      m = S.rundown(scope === 'pt' ? pt : null);
    } catch (e) {
      console.warn('stats read error:', e);
    }
  } // (reading still works when recording has stopped)
  const html = m
    ? statsHtml(m, S.story(m), { where: statsWhere, lifetime: scope !== 'pt', mapOf: (id) => MAPS[id] ?? null })
    : `<p class="st-none">${escHtml(g.statsNote || 'The stats are not available.')}</p>`;
  ui.show('stats', {
    html,
    scope,
    hasPt: pt != null,
    status: S ? (g.statsOff ? g.statsNote : S.status) : '',
    note,
    canImport: g.statsFrom === 'title' && !!S && !g.statsOff,
  });
}
/** the stats as a file (a SQLite database: any SQLite tool opens it), and back */
function statsExport() {
  let bytes = null;
  try {
    bytes = g.stats?.exportBytes() ?? null;
  } catch {
    bytes = null;
  }
  if (!bytes) {
    ui.statsStatus(null, 'Nothing to export: the stats are not running.');
    return;
  }
  const blob = new Blob([bytes], { type: 'application/x-sqlite3' }),
    a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `hushfall-stats-${new Date().toISOString().slice(0, 10)}.sqlite`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  ui.statsStatus(null, 'Exported. The file is a SQLite database: DB Browser for SQLite, or any SQLite tool, opens it.');
}
async function statsImport(file) {
  if (g.statsFrom !== 'title' || !g.stats || g.statsOff) return;
  let r;
  try {
    r = await g.stats.importBytes(new Uint8Array(await file.arrayBuffer()));
  } catch (e) {
    r = { ok: false, reason: String(e?.message ?? e) };
  }
  syncStats(
    r.ok
      ? `Imported: ${r.runs} recorded attempts replace the stats that were here.${r.saved ? '' : ' They could not be saved on this device yet.'}`
      : `Not imported: ${r.reason}. Your stats are unchanged.`,
  );
}

const CONTINUE_SLOTS = ['quick', 'check', 'auto'];
const canContinue = () => CONTINUE_SLOTS.some((s) => store.read(s).ok);
/** a level played on its own (Levels) keeps its quick save in a place of its own: Continue never sees it, so it cannot become the campaign */
const quickSlot = () => (g.world?.map.training ? 'training' : g.replay ? 'solo' : 'quick');
const hasQuick = () => store.read(quickSlot()).ok;
/**
 * Continue: the NEWEST readable slot wins (quick-save and auto-save both exist; the auto-save is rewritten at every level entry, so an old F5 must
 * not shadow it, audit A18); a corrupt one falls through to the next
 */
const newestSaves = () =>
  CONTINUE_SLOTS.map((slot) => [slot, store.read(slot)])
    .filter(([, r]) => r.ok)
    .sort((a, b) => (b[1].save.savedAt ?? 0) - (a[1].save.savedAt ?? 0));
function loadFirstSave() {
  if (ui.h.continueSoon()) return null; // never an older save instead of the one the button names
  for (const [slot, r] of newestSaves()) if (applySave(r.save, slot)) return true;
  return null;
}
// the Record: every message received, replayed from the pause menu and the title ----
/** the progress the title's Record shows: the newest readable save's (what Continue would load), else whatever this session holds */
const titleProgress = () => {
  const slots = CONTINUE_SLOTS.map((slot) => store.read(slot))
    .filter((r) => r.ok)
    .sort((a, b) => (b.save.savedAt ?? 0) - (a.save.savedAt ?? 0));
  return slots.length ? sanitizeProgress(slots[0].save.progress) : g.progress;
};
/** how many documents there are to find today: on every level that is out, and on a secret one once something was heard there */
const tallyDocs = (view) => inPlay(CAMPAIGN, isOut, (id) => view.some((v) => v.mapId === id)).reduce((n, m) => n + holds(levels.files[m.id]).docs, 0);
function openRecord(from) {
  g.recordFrom = from === 'title' ? 'title' : 'pause';
  const view = recordView(CAMPAIGN, levels.files, g.recordFrom === 'title' ? titleProgress() : g.progress);
  ui.show('record', {
    view,
    counts: { ...recordCounts(view), docsTotal: tallyDocs(view) },
    current: g.recordFrom === 'pause' ? g.mapId : null,
    scenes:
      g.recordFrom === 'title'
        ? [...(settings.coldOpenSeen ? [{ id: 'cold-open', title: 'Port Marrow', map: null }] : []), ...recordScenes(titleProgress(), SCENES)]
        : [],
  });
}
/* * the credits roll, from the title: a screen on the wall clock (the roll's own pace), nothing in the world moves */
function openCredits() {
  if (g.mode !== 'title') return;
  g.credits = { t: 0, h: creditsHeight(creditsLines()) };
  ui.show('credits');
}
function closeCredits() {
  if (ui.screen !== 'credits') return;
  g.credits = null;
  ui.show('title', { canContinue: canContinue() });
}
function stepCredits(dt) {
  const c = g.credits;
  if (!c) return;
  c.t += dt;
  const st = creditsState(c.t, globalThis.innerHeight || 600, c.h);
  ui.creditsFrame(st.offset);
  if (st.done) closeCredits();
}
/** a page over the title or the pause menu (the settings, the licences): it goes back to where it was opened from */
const PAGES = ['settings', 'licences'];
function openPage(name) {
  g.pageFrom = g.mode === 'paused' ? 'pause' : 'title';
  ui.show(name);
  document.querySelector(`#screen-${name} button`)?.focus?.();
}
function closePage() {
  const was = ui.screen;
  if (!PAGES.includes(was)) return;
  if (g.capture) captureCode('Escape');
  if (g.capturePad) cancelPadCapture('');
  if (g.pageFrom === 'title') ui.show('title', { canContinue: canContinue() });
  else ui.show('pause', { canLoad: hasQuick() });
  document.getElementById(`btn-${was}${g.pageFrom === 'title' ? '-title' : ''}`)?.focus?.();
}
/** Esc, or B on a pad, in a menu that has something behind it. True when there was */
function menuBack() {
  if (PAGES.includes(ui.screen)) closePage();
  else if (ui.screen === 'terms') ui.h.closeTerms();
  else if (ui.screen === 'maps') ui.h.closeMaps();
  else if (ui.screen === 'title' && ui.menu !== 'main') ui.titleMenu('main');
  else return false;
  return true;
}
function closeRecord() {
  if (ui.screen !== 'record') return;
  if (g.recordFrom === 'title') ui.show('title', { canContinue: canContinue() });
  else ui.show('pause', { canLoad: hasQuick() });
}
/** the way out, once the level is won: the ferry adrift (castoff.js) or the line (freight.js) */
const way = (w) => w?.ride ?? w?.freight ?? null;
/** a gate, a key, a silenced bell: the game keeps a checkpoint by itself, the moment it is safe to */
/** a save of this moment: the world, and what only the picture knows is smashed */
const saveHere = () => makeSave(g.world, 'mid-level', { now: Date.now(), progress: g.progress, decor: g.view?.decor?.state() ?? null });
function keepCheckpoint(events) {
  if (settings.checkpoints === false || g.replay || way(g.world)) return;
  if (earnsCheckpoint(events) || earnedByFighting(g.world, { at: g.checkAt ?? -99, kills: g.checkKills })) g.checkPending = true;
  if (!g.checkPending || !safeToSave(g.world, g.checkAt ?? -99)) return;
  g.checkPending = false;
  g.checkAt = g.world.time;
  g.checkKills = g.world.stats.kills;
  if (!storeSave(store, 'check', () => saveHere())) ui.toast('Checkpoint');
}
const checkpointSave = () => {
  if (settings.checkpoints === false || g.replay) return null;
  const r = store.read('check');
  return r.ok && r.save.campaign?.mapId === g.mapId ? r.save : null;
};
/** the first time a system matters, a line that names the player's own key; shown once, ever */
function showHint(events) {
  if (settings.hints === false || g.world.map.range || !ui.tipFree()) return;
  // one lesson at a time: at least 20 s of play between two (a hint the player already knows is marked without a word, at any time)
  const t = g.world.time,
    spaced = !(t - (g.hintAt ?? -99) < 20 && t >= (g.hintAt ?? -99));
  const h = nextHint({
    world: g.world,
    events,
    firing: g.input.down.has('fire'),
    down: g.input.down,
    seen: settings.hintsSeen,
    last: (g.hintLast ??= {}),
    blockHelp: settings.blockHelp !== false,
    keyOf: keyNamer(naming()),
  });
  if (!h || (!h.silent && !spaced)) return;
  if (h.again)
    g.hintLast[h.id] = t; // (this one comes back until they have done it once)
  else {
    settings.hintsSeen = { ...settings.hintsSeen, [h.id]: true };
    saveSettings(storage, settings);
  }
  if (h.silent) return;
  g.hintAt = t;
  ui.tip(h.text, 0, 8000);
}
/** a message just reached the player: remember it in the run's progress (the range is no part of the campaign) */
function recordMessages(ev) {
  if (g.world?.map.range) return;
  for (const e of ev) {
    if (e.type === 'message') {
      g.progress = recordAdd(g.progress, g.mapId, e.id);
      {
        const p = g.world.player,
          S = g.world.map.cell;
        g.progress = recordAtAdd(g.progress, g.mapId, e.id, g.world.time, Math.floor(p.x / S), Math.floor(p.z / S));
      }
      g.unread.add(e.id);
      ui.setUnread(g.unread.size);
    } else if (e.type === 'pickup' || e.type === 'weapon_pickup') {
      const p = g.world.player,
        S = g.world.map.cell;
      g.progress = foundAdd(g.progress, g.mapId, e.kind, g.world.time, Math.floor(p.x / S), Math.floor(p.z / S));
    } else if (e.type === 'door_remote' && e.forms) g.finds.forms = true;
    else if (e.type === 'door_locked' && e.key && !g.keysAsked.has(e.key)) {
      g.keysAsked.add(e.key);
      if (keyMarks(g.world, new Set([e.key])).length) g.objectives.push(keyObjective(e.key));
    } else if (e.type === 'objective') {
      g.objectives.push(e.text);
      if (g.objectives.length > 60) g.objectives.shift();
    } else if (e.type === 'choice') g.progress = { ...g.progress, choices: { ...(g.progress.choices ?? {}), [e.id]: e.value } };
  }
} // a choice the player made is kept in the progress at once (the next map's world starts with it)
function applySave(save, slot) {
  if (!isOut(save.campaign?.mapId)) return false; // (the title says so: continueSoon)
  let r;
  try {
    r = loadWorld(save, (id) => MAPS[id]);
  } catch (e) {
    r = { ok: false, reason: 'corrupt', detail: String(e.message ?? e) };
  } // a broken save must never take the shell down (audit A08)
  if (!r.ok) {
    ui.show(g.mode === 'paused' ? 'pause' : 'title', { canContinue: canContinue(), note: `Could not load ${slot}: ${r.reason} ${r.detail}` });
    return false;
  }
  g.progress = sanitizeProgress(save.progress); // the salvage, upgrades and records the save was made with
  startLevel({ world: r.world, note: r.degraded, atStart: save.kind === 'level-start' || !!r.degraded });
  if (save.kind === 'mid-level' && !r.degraded && !g.replay) {
    const stored = store.read('check');
    const check = stored.ok ? stored.save : null;
    const kept = check?.world && check.campaign.mapId === g.mapId && check.campaign.seed === g.seed && check.world.tick <= g.world.tick;
    if (check && !kept) store.clear('check');
    g.checkAt = kept ? check.world.time : -99;
    g.checkKills = kept ? check.world.stats.kills : 0;
    g.checkPending = false;
  }
  if (save.kind === 'mid-level' && !r.degraded) g.view?.decor?.restore(g.world, save.decor);
  g.loadedSlot = slot;
  g.sinceLoad = 0;
  return true;
}

// the width the quality governor says (the player's own choice until the frames run slow)
const renderWidth = () => (settings.autoQuality !== false ? g.governor.width : settings.internalWidth);
function resize() {
  if (g.view) g.view.setSize(innerWidth, innerHeight, renderWidth());
  else if (g.spare && behind.live) {
    g.spare.setSize(innerWidth, innerHeight, renderWidth());
    behind.redraw = true;
  } else renderer.setSize(innerWidth, innerHeight, false);
}
addEventListener('resize', () => {
  resize();
  if (g.touchOn) touchUi.layout();
});
addEventListener('orientationchange', () => setTimeout(() => dispatchEvent(new Event('resize')), 250));
// ---- phones and tablets: what was used last, fullscreen, the home-screen hint (mobile.js) ----
addEventListener(
  'pointerdown',
  (e) => {
    g.lastInput = e.pointerType === 'mouse' ? 'mouse' : 'touch';
    if (g.mode === 'cinematic' && g.lastInput === 'touch') skipCinematic(); // a story scene has no key to press on a phone: a tap skips it
  },
  { capture: true },
);
addEventListener(
  'keydown',
  (e) => {
    if (isPlayKey(e)) g.lastInput = 'key';
  },
  { capture: true },
);
{
  const plan = planFor(g.caps, storage.getItem('hushfall.a2hs') === '1'),
    $id = (i) => document.getElementById(i);
  if (plan.fullscreenButton) $id('btn-fullscreen').classList.remove('hidden');
  $id('btn-fullscreen').onclick = async () => {
    if (document.fullscreenElement) await leaveFullscreen(window);
    else await goFullscreen(window);
    $id('btn-fullscreen').textContent = document.fullscreenElement ? 'Leave fullscreen' : 'Play fullscreen';
  };
  // on a phone or tablet, the first tap on a title-screen button also goes fullscreen and sideways (a browser only allows it inside a tap)
  if (plan.touchDevice && plan.fullscreenButton)
    $id('screen-title').addEventListener(
      'click',
      (e) => {
        if (document.fullscreenElement || e.target.closest?.('#btn-fullscreen') || !e.target.closest?.('button')) return;
        goFullscreen(window);
      },
      { capture: true },
    );
  document.addEventListener('fullscreenchange', () => {
    $id('btn-fullscreen').textContent = document.fullscreenElement ? 'Leave fullscreen' : 'Play fullscreen';
    resize();
  });
  if (plan.installHint) {
    $id('a2hs-text').textContent = IOS_HINT;
    $id('a2hs-hint').classList.remove('hidden');
    $id('btn-a2hs-ok').onclick = () => {
      storage.setItem('hushfall.a2hs', '1');
      $id('a2hs-hint').classList.add('hidden');
    };
  }
}

// atStart: the level is at its beginning, which a save written there is too (Continue from the save between levels used to skip the level's title
// card, keep the last map's checkpoint and count as a resumed run)
/** the same level from its beginning: the world remembers what it began with (also after a load) */
function restartLevel() {
  if (g.mode === 'playing' || g.mode === 'paused') logAttempt('restart');
  startLevel({ mapId: g.mapId, difficulty: g.difficulty, seed: g.seed, carry: g.world?.levelStart ?? null });
}
/** the level the title's buttons most likely lead to: what Continue would load, or the first one */
const likelyMap = () => {
  const id = newestSaves()[0]?.[1].save.campaign?.mapId;
  return levels.files[id] && isOut(id) ? id : FIRST_MAP;
};
/** the next level's mesh, built a slice a frame while the player reads or rides (prebuild.js) */
const ahead = new Prebuild((id) => levelSteps(MAPS[id], tex, LEVEL_OPTS));
/**
 * a frame's slice of it, and what is probably next: behind the title (and the picture a new player gets before the first level) the likely level, after a win
 * or on the way out of a level the one that follows
 */
function lookAhead(asked = false) {
  if ((g.manual || automated()) && !asked) return;
  if (g.mode === 'title' || g.coldThen) {
    if (g.spare) return drawAhead();
    if (g.view) return;
    if (!ahead.id) ahead.want(likelyMap());
    if (ahead.step(13)) warmUp(); // (a page to read stands still: most of each frame may go into the level)
  } else if ((g.mode === 'complete' || (g.mode === 'playing' && way(g.world))) && g.nextId && levels.files[g.nextId] && isOut(g.nextId)) {
    ahead.want(g.nextId);
    ahead.step(g.mode === 'playing' ? 2 : 6);
  }
}
/** the shaders of that view a few at a time; then, once, its first picture where nobody sees it: the card has its shapes and paintings too (0.4 s of a still page) */
function drawAhead() {
  const v = g.spare;
  if (!v.askSlowly() || v.drawn || !paint.here(levels.files[v.map.id])) return;
  v.drawn = true;
  v.render(v.world, 1, 0);
  renderer.setRenderTarget(null);
  renderer.clear();
}
/** the harbour behind the title (titleview.js): the level its buttons lead to, once it has been drawn, in place of the painting */
const behind = new TitleView((live) => document.body.classList.toggle('harbour', live));
function stepTitle(raw) {
  if (g.mode !== 'title' || !g.spare?.drawn) return;
  const { redraw } = behind;
  behind.redraw = false;
  behind.step(g.spare, raw, { aspect: innerWidth / innerHeight, still: !!settings.reducedMotion, redraw });
}
/** the whole view of the level the title's buttons lead to: made from the mesh above, and the card starts on its shaders while the player reads the menu */
function warmUp(id = likelyMap()) {
  if (g.view || g.spare) return;
  try {
    const world = createWorld(MAPS[id], { seed: 1, difficulty: g.difficulty });
    g.spare = new GameView(renderer, tex, MAPS[id], world, ahead.take(id));
    g.spare.setSize(innerWidth, innerHeight, renderWidth());
    g.spare.setLook(settings);
    g.spare.getReady(world, [], false);
  } catch (e) {
    console.warn('warm-up skipped:', e);
    g.spare = null;
  }
}
/** the loading page stays over a level until its paintings are here, the card has its shaders and the first picture is drawn behind it. True while it is up */
function curtain(now) {
  if (!g.curtain) return false;
  const { at, lift } = g.curtain;
  if (!g.manual && g.view) {
    const file = levels.files[g.mapId];
    if (!paint.here(file)) {
      const lost = paint.missing(file);
      if (!lost) return (ui.loaded(now - at > 1500 ? paint.share(file) : 1), true); // (a number only for a wait worth one)
      g.curtain = null;
      quitToTitle();
      fatal(`The painting ${lost} did not arrive: the connection seems to be down. Reload the page to try again; your saves are kept.`);
      return true;
    }
    if (!g.view.ready && now - at < 10000) return true;
    if (!g.curtain.drawn) {
      g.curtain.drawn = true;
      g.view.render(g.world, 1, 0);
      return true;
    }
  }
  g.curtain = null;
  lift();
  return false;
}
function startLevel({
  mapId = FIRST_MAP,
  difficulty = g.difficulty,
  seed = g.seed,
  carry = null,
  world = null,
  note = '',
  noStats = false,
  atStart = !world,
  replaceCampaign = false,
} = {}) {
  statsEnd(world ? 'reloaded' : 'restart');
  g.statsLastRun = null; // an attempt still open ends here (a load closes it as 'reloaded': what happened after the save still happened)
  g.cine = null;
  ui.cine(null); // a level never starts under the overlay of a story scene that was playing
  g.loadedSlot = null;
  g.banked = false;
  ui.dim(0);
  g.sinceLoad = 0;
  g.unread = new Set();
  ui.setUnread(0); // (applySave sets them again after this: a save that breaks the game in its first three seconds is set aside,)
  const held = []; // what the last level's scenery wore: freed once this level has asked for its shaders, so the ones both use are not made twice
  g.view?.dispose(held);
  g.view = null;
  const map = MAPS[world ? world.mapId : mapId];
  g.world = world || createWorld(map, { seed, difficulty, carry, choices: g.progress?.choices ?? null });
  g.mapId = g.world.mapId;
  paint.want(levels.files[g.mapId]);
  if (g.body) hangBody(g.world, g.body);
  g.body = null; // (another level, or a second load: it is not there any more)
  if (atStart) g.progress = attemptReset(g.progress, g.mapId);
  g.difficulty = g.world.difficulty;
  g.seed = g.world.seed;
  g.objectives = g.world.objective ? [g.world.objective] : [];
  g.keysAsked = new Set();
  g.finds = { quiet: false, forms: false };
  g.miniModel = null;
  if (!noStats) statsBegin(!atStart); // (before the auto-save below, so the save carries the playthrough's number)
  const { spare } = g;
  g.spare = null;
  spare?.setCinematic(null);
  behind.reset();
  if (spare?.map === map) {
    g.view = spare;
    spare.take(g.world);
  } else g.view = new GameView(renderer, tex, map, g.world, ahead.take(g.mapId));
  resize();
  g.view.setLook(settings);
  g.view.setEffects(settings.autoQuality !== false ? g.governor.effects : 0);
  if (g.world.tick === 0) film.begin(g.world);
  else film.rejoin(g.world);
  g.race = null;
  raceGhost();
  g.view.getReady(g.world, held);
  if (spare !== g.view) spare?.dispose();
  g.loop = new FixedLoop(stepOnce);
  g.input.releaseAll();
  g.timer = 0;
  g.mapOpen = false;
  g.padSprint = g.padSprintHeld = false;
  cancelWheel();
  rangeMeter.reset();
  g.devScale = 1;
  let saveNote = '';
  if (atStart) {
    if (!g.replay && !replaceCampaign) store.clear('check'); // a checkpoint belongs to one attempt at one map
    g.checkAt = -99;
    g.checkKills = 0;
    g.checkPending = false;
  }
  if (!world && !map.range && !g.replay) {
    // (the range never overwrites the campaign's Continue; a loaded world is already on disk)
    const err = storeSave(store, 'auto', () => makeSave(g.world, 'level-start', { now: Date.now(), progress: g.progress }));
    if (!err && replaceCampaign) {
      store.clear('quick');
      store.clear('check');
    }
    // a full store used to throw here, after the old view was disposed and before play began
    if (err) saveNote = 'Progress could not be saved: ' + err;
  }
  g.attempt++;
  g.attemptLogged = false;
  g.attemptShared = false;
  g.hist.reset();
  g.survey = null; // a new attempt for the play log
  g.mode = 'playing';
  ui.clearOverlays();
  if (carry?.fall) ui.dim(1); // you fall straight from one level into the next: a blink, not a page
  ui.show(carry?.fall ? null : 'loading', { name: map.name });
  g.curtain = { at: performance.now(), drawn: false, lift: () => welcome(map, atStart, [note, saveNote]) };
  if (g.manual) curtain();
  audio.newLevel();
  requestLock();
}
/** a level played again: the best run of it is out there too, if there is one and the setting has not sent it away */
function raceGhost() {
  const on = g.replay && settings.ghost !== false && !g.world.map.training;
  if (on && !g.race) {
    const best = ghosts.read(MAPS[g.mapId], g.difficulty);
    g.race = best && new GhostRun(best);
  }
  g.view.race(on ? g.race : null);
}
/** the film goes on by a tick; where the best run passed a key or a door too, how far apart the two are */
function filmStep(ev) {
  for (const mark of film.tick(g.world, ev)) {
    const gap = settings.ghost !== false && g.race ? g.race.gap(mark, g.world.tick / 60) : null;
    if (gap !== null) ui.toast(gapLine(gap));
  }
}
/** a finished run: is it the one to race from now on? What the results page says about it */
function keepGhost() {
  const mine = g.world.map.range ? null : film.finish(g.world, g.lastEarn.result.score, MAPS[g.mapId]);
  film.stop();
  if (!mine) return null;
  const old = g.race?.g ?? ghosts.read(MAPS[g.mapId], g.difficulty),
    kept = beats(mine, old) && ghosts.write(mine);
  return settings.ghost === false ? null : raceLine(old, mine, kept);
}
/** the level is on the screen: the loading page goes, and what the player is told at its start is said */
function welcome(map, atStart, notes) {
  if (ui.screen === 'loading') ui.show(null);
  ui.dim(0);
  for (const n of notes) if (n) ui.toast(n);
  if (g.race && atStart && settings.ghost !== false) ui.toast('Your best run is out there with you.');
  if (atStart) {
    ui.card(map.intro);
    const first = !settings.firstRunSeen,
      // a new profile also gets one line about the objective and the Journal
      legend = g.padActive ? padLegend(settings.padBindings, g.pad.family) : legendText(g.input.bindings);
    // the controls card: a new profile's first level and Marrow Quay only, in the lower left corner (never over the picture's middle); firing hides it
    const card = controlsCard({
      legend,
      firstRun: first,
      mapId: g.mapId,
      firstLine: first ? firstRunLine(naming()) : '',
    });
    if (card) {
      ui.controls(card, 4000, first ? 24000 : 16000, () => {
        if (!first) return;
        settings.firstRunSeen = true;
        saveSettings(storage, settings);
      });
    }
  } // title card and controls reminder only on a fresh run, not when resuming a save
}
/**
 * the level after the one just finished (a secret exit goes to the secret map; a secret map returns to the main route), carrying the inventory over
 */
function nextLevel() {
  const id = g.nextId;
  if (!id || !isOut(id)) return quitToTitle();
  const fall = onNext(g.world, MAPS[id]) === 'fall'; // (out of the air she is held in: wayout.js)
  startLevel({ mapId: id, difficulty: g.difficulty, seed: g.seed + 1, carry: { ...nextCarry(), ...(fall ? { fall } : {}) } });
}
/** the inventory the next level starts with: what the player holds, with the upgrade tiers as bought in the Locker */
const nextCarry = () => ({ ...(freightCarry(g.world) ?? rideCarry(g.world)), upgrades: { ...g.progress.upgrades } });
/** the win is written down, once: the rank, the salvage it pays (only the improvement over this map's best), the record, the next level's save */
function bankLevel() {
  if (g.banked) return;
  g.banked = true;
  g.nextId = g.replay ? null : nextMapId(CAMPAIGN, g.mapId, g.world.endStats?.dest, (id) => !!levels.files[id]);
  g.lastEarn = earn(g.progress, g.mapId, g.world.endStats, MAPS[g.mapId].par?.time);
  g.purse = g.replay && !g.world.map.range ? payReplay(store, CONTINUE_SLOTS, g.mapId, g.world.endStats, MAPS[g.mapId].par?.time) : null;
  if (!g.replay) g.progress = g.lastEarn.progress;
  g.lockerNote = '';
  g.carrySaveFailed = false;
  g.bestBefore = g.profile.maps[g.mapId]?.byDiff[g.difficulty]?.time ?? 0;
  g.profile = recordFinish(g.profile, g.mapId, g.difficulty, {
    end: g.world.endStats,
    rank: g.lastEarn.result.rank,
    par: MAPS[g.mapId].par?.time,
    podsLeft: podCount(g.world).left,
    ...findsOf(g.world),
  });
  saveProfile(storage, g.profile);
  g.raceLine = keepGhost();
  if (!g.replay) commitProgress();
  logAttempt('complete');
}
/** the level after this one, if it is not out yet: { name, kept } (played on its own from the levels page, nothing is kept for it) */
function comingNext() {
  const id = nextMapId(CAMPAIGN, g.mapId, g.world.endStats?.dest, (x) => !!levels.files[x]);
  return id && !isOut(id) ? { name: mapName(CAMPAIGN, id), kept: !g.replay && !g.carrySaveFailed } : null;
}
/** the intermission screen's data: the stats, the rank this run earned, the salvage it paid, the Locker */
function completeData() {
  const m = MAPS[g.mapId],
    e = g.purse ?? g.lastEarn,
    own = g.purse && purseOf(store, CONTINUE_SLOTS), // (a level played again: the Locker is the campaign's)
    pods = podCount(g.world);
  return {
    card: statsCard(),
    pods,
    foes: allFoes(g.world),
    docs: { found: findsOf(g.world).docs.length, total: holds(levels.files[g.mapId] ?? m).docs },
    missed: leftBehind(levels.files[g.mapId] ?? m, g.profile.maps[g.mapId]),
    best: g.bestBefore,
    marks: Object.keys(challengesOf(g.world.endStats, m.par?.time, pods.left))
      .filter((k) => k !== 'lean') // (that one has a stamp of its own)
      .map(markName),
    nextName: g.nextId ? mapName(CAMPAIGN, g.nextId) : null,
    stats: g.world.endStats,
    ride: g.world.ride ? { sent: g.world.ride.sent, sky: g.world.ride.sky } : null,
    line: g.world.freight ? { n: g.world.freight.n } : null,
    par: m.par?.time,
    difficulty: g.difficulty,
    mapName: m.name,
    outro: m.outro,
    hasNext: !!g.nextId && isOut(g.nextId),
    carrySaveFailed: g.carrySaveFailed,
    replay: g.replay,
    soon: comingNext(),
    campaignEnd: !g.replay && !!endingFor(CAMPAIGN, g.mapId, g.world?.endStats?.dest),
    survey: settings.playLog ? { answers: g.survey?.answers ?? {}, note: g.survey?.note ?? '' } : null,
    rank: e.result.rank,
    score: e.result.score,
    advice: rankAdvice(e.result),
    lean: leanRun(g.world.endStats),
    gain: e.gain,
    record: e.record,
    race: g.raceLine,
    pay: g.purse ? replayPayLine(g.purse) : null,
    progress: own?.progress ?? g.progress,
    lockerNote: g.lockerNote || '',
    mods: own?.mods ?? Object.keys(g.world?.player?.mods ?? {}),
    guns: own?.guns ?? g.world?.player?.weapons ?? [],
  };
}
/**
 * write the NEXT level's start as the auto-save, with the progress as it stands: closing the game on the intermission loses neither the salvage nor a
 * purchase (Continue enters the next level)
 */
function commitProgress() {
  if (!g.nextId || !g.world?.endStats) return null; // (`nextId` stays set after a level: a scene in the middle of the next one must not write over Continue)
  try {
    const w = createWorld(MAPS[g.nextId], { seed: g.seed + 1, difficulty: g.difficulty, carry: nextCarry(), choices: g.progress?.choices ?? null });
    store.write(SAVE_POINT_SLOT, makeSave(w, 'level-start', { now: Date.now(), progress: g.progress }));
    if (g.carrySaveFailed) g.lockerNote = '';
    g.carrySaveFailed = false;
    return null;
  } catch (e) {
    g.carrySaveFailed = true;
    g.lockerNote = 'Progress could not be saved: ' + e.message;
    return e.message;
  }
}
/** the save screen between levels: writes the next level's start again, reads it back the way Continue will, and says what it found */
function openSavePoint() {
  if (g.mode !== 'complete' || !g.nextId) return;
  if (!isOut(g.nextId)) {
    if (g.carrySaveFailed) {
      commitProgress();
      ui.show('complete', completeData());
    }
    return;
  }
  const failed = commitProgress();
  statsSave();
  const result = failed
    ? { ok: false, why: failed }
    : readSavePoint({
        store,
        nextId: g.nextId,
        maps: MAPS,
        manifest: CAMPAIGN,
        profile: g.profile,
        files: levels.files,
        out: isOut,
      });
  ui.show('saved', { result, nextName: mapName(CAMPAIGN, g.nextId) });
}
function closeSavePoint() {
  if (g.mode === 'complete' && ui.screen === 'saved') ui.show('complete', completeData());
}
/** one purchase at the Locker: from what is in hand, or from the campaign's saves after a level played again (purse.js) */
function shop(buyIn, done) {
  if (g.mode !== 'complete' || !g.lastEarn || (g.replay && !g.purse)) return;
  const p = g.world?.player,
    r = g.replay ? spendReplay(store, CONTINUE_SLOTS, buyIn) : buyIn(g.progress, { guns: p?.weapons ?? [], mods: Object.keys(p?.mods ?? {}) });
  const says = { salvage: 'Not enough salvage.', unsaved: 'That could not be saved, so nothing was bought.', maxed: done, bought: done };
  g.lockerNote = r.ok ? '' : (says[r.reason] ?? '');
  if (r.ok && !g.replay) {
    g.progress = r.progress;
    commitProgress();
  }
  ui.show('complete', completeData());
}
/** tier two of a mod you carry */
const buyModTier = (id) => shop((progress, own) => buyMod(progress, id, own.mods), 'Already bought.');
/** a bigger clip or quicker hands for one gun you carry */
const buyGun = (kind, gun) => shop((progress, own) => buyGunUp(progress, kind, gun, own.guns), 'Already fully upgraded.');
const buyUpgrade = (track) => shop((progress) => buy(progress, track), 'Already fully upgraded.');
/**
 * the end of a campaign: the finale's exit shows the epilogue (cards typed over the Gate's picture, then the tally of the whole campaign), THEN the
 * intermission (rank, Locker, next map) as for any map.
 * The records are already written when it starts (earn + commitProgress ran at the exit), so closing the game here loses nothing.
 */
/**
 * the exit of a campaign's last map waits (at most FINALE_HOLD_S) while the strip is still saying something; any other map's exit never waits. Enter,
 * Space, Esc, A or B ends the wait (g.holdSkip).
 */
function finaleHolds(dt) {
  const r = holdForComms({ finale: !!endingFor(CAMPAIGN, g.mapId, g.world.endStats?.dest), busy: ui.comq.busy, held: g.commsHold, dt, skip: g.holdSkip });
  g.commsHold = r.held;
  if (!r.hold) g.holdSkip = false;
  return r.hold;
}
function startEpilogue(ending) {
  g.input.releaseAll();
  g.ending = { def: ending, seq: startSequence(), tallied: false };
  g.mode = 'epilogue';
  g.artKey = null;
  ui.show('ending', { ending });
  syncEpilogue();
  audio.play(ending.coldOpen ? 'bell_strike' : 'gate_chord'); // each campaign's own picture (syncEpilogue sets it, a card may name its own:)
}
/** show what the sequence says now: the card being typed, or (once the last card has been read) the tally */
function syncEpilogue() {
  const e = g.ending;
  if (!e) return;
  const v = viewSequence(e.seq, e.def.cards);
  {
    const key = (!v.tally && e.def.cards[v.index]?.art) || e.def.art || (e.def.campaign === 2 ? 'ending2' : 'ending1');
    if (key !== g.artKey) {
      g.artKey = key;
      document.getElementById('ending-art').src =
        key === 'tower'
          ? coldTowerUrl()
          : key === 'title'
            ? titleArtUrl()
            : key === 'ending2'
              ? endingArt2Url()
              : key === 'coast'
                ? endingCoastUrl()
                : key === 'lampdark'
                  ? endingLampDarkUrl()
                  : endingArtUrl();
    }
  } // the picture behind the card
  if (v.tally && e.def.coldOpen) {
    finishColdOpen();
    return;
  } // the cold open has no tally: on to the level, or back to the title for a replay
  if (v.tally && e.def.dev) {
    g.ending = null;
    quitToTitle();
    return;
  } // a dev map's draft epilogue ends at the title, with no tally of a campaign nobody finished
  if (v.tally) {
    if (!e.tallied) {
      e.tallied = true;
      ui.endingTally(
        tally(CAMPAIGN, g.progress, e.def.campaign, { out: isOut, files: levels.files }),
        e.def,
        statsTry((S) => S.story(S.rundown(g.progress.statsPt ?? null))) ?? [],
      );
    }
  } else ui.endingView(v); // the playthrough told from the stats
}
/** Enter, Space, a click or the pad's A: finish the card, go on, or (in the tally) leave for the intermission */
function epiloguePress() {
  const e = g.ending;
  if (g.mode !== 'epilogue' || !e) return;
  if (e.tallied) {
    if (ui.canAct()) finishEpilogue();
    return;
  }
  e.seq = pressSequence(e.seq, e.def.cards);
  syncEpilogue();
}
const epilogueSkip = () => {
  const e = g.ending;
  if (g.mode !== 'epilogue' || !e || e.tallied) return;
  e.seq = skipSequence(e.seq, e.def.cards);
  syncEpilogue();
};
/*
 * the cold open, as the epilogue's machinery (cards typed over a picture) with a different end: `then` runs when the last card has been read or Esc
 * has skipped it
 */
function startColdOpen(then) {
  g.coldThen = then;
  startEpilogue({ campaign: 1, ...COLD_OPEN });
}
function finishColdOpen() {
  const then = g.coldThen;
  g.coldThen = null;
  g.ending = null;
  g.artKey = null;
  if (!settings.coldOpenSeen) {
    settings.coldOpenSeen = true;
    saveSettings(storage, settings);
  }
  if (then) then();
  else quitToTitle();
}
function finishEpilogue() {
  g.ending = null;
  g.mode = 'complete';
  ui.show('complete', completeData());
}
/**
 * (R13, workstream L): A STORY SCENE. The world stands still (no tick is stepped while one plays), the view's eye is the scene's camera
 * (cinematics.js `cameraAt`), the HUD is gone, and the WALL clock runs the sequencer: the simulation is never slowed or sped for a scene.
 * A scene plays the first time by default (`settings.cinematics`: once | always | off; `progress.cinematicsSeen`), Esc / Enter / Space / the pad's A
 * or B skips it, and a skip runs the actions that had not run, so a skipped scene and a watched one leave the same world.
 */
function startCinematic(id, replay = false, after = null) {
  const scene = SCENE[id],
    w = g.world;
  if (!scene || !w || scene.map !== g.mapId || w.map.range) return;
  const how = settings.cinematics ?? 'once';
  if (!replay && (how === 'off' || (how === 'once' && hasSeen(g.progress, id)))) return;
  cancelWheel();
  g.input.releaseAll();
  g.mode = 'cinematic';
  g.mapOpen = false;
  g.cine = { scene, resolved: resolveScene(scene, w, (x, z) => floorAt(w, x, z)), st: startScene(scene), replay, after };
  syncCinematic();
}
/** the camera, the subtitle and the black for the scene's clock now */
function syncCinematic() {
  const c = g.cine;
  if (!c || !g.view) return;
  g.view.setCinematic(cameraAt(c.resolved, c.st.t));
  const sub = subtitleAt(c.scene, c.st.t);
  ui.cine({ who: sub?.who ?? '', text: sub?.text ?? '', k: sub?.k ?? 1, fade: fadeAt(c.scene, c.st.t) });
}
function runSceneActions(list) {
  for (const a of list) {
    if (a.cue) audio.handleEvents([{ type: 'cue', name: a.cue }]);
    else if (a.shake) g.view?.handleEvents([{ type: 'shake', amount: a.shake }]);
  }
}
function stepCinematic(dt) {
  const c = g.cine;
  if (!c) return;
  const r = advanceScene(c.scene, c.st, dt);
  c.st = r.state;
  runSceneActions(r.run);
  if (c.st.done) endCinematic();
  else syncCinematic();
}
function skipCinematic() {
  const c = g.cine;
  if (g.mode !== 'cinematic' || !c) return;
  const r = skipScene(c.scene, c.st);
  c.st = r.state;
  runSceneActions(r.run);
  endCinematic();
}
/*
 * watch a scene again from the Record (the title only: no game is in hand there). It builds a world of the scene's map that nothing writes to, plays
 * the scene on it, and goes back to the title; no save, no record and no setting changes.
 */
function replayScene(id) {
  if (id === 'cold-open') {
    if (g.mode === 'title' && settings.coldOpenSeen) startColdOpen(() => quitToTitle());
    return;
  } // the cold open is not a world: the epilogue's cards over the title picture, then the title again
  const sc = SCENE[id],
    map = sc && MAPS[sc.map];
  if (g.mode !== 'title' || !sc || !map || !hasSeen(titleProgress(), id)) return;
  const keep = { difficulty: g.difficulty, seed: g.seed, progress: g.progress };
  startLevel({ world: createWorld(map, { seed: 1, difficulty: 'normal', choices: null }), noStats: true });
  startCinematic(id, true, 'title');
  if (g.cine) g.cine.keep = keep;
  else {
    quitToTitle();
    Object.assign(g, { difficulty: keep.difficulty, seed: keep.seed, progress: keep.progress });
  }
}
function endCinematic() {
  const c = g.cine;
  g.cine = null;
  g.view?.setCinematic(null);
  ui.cine(null);
  if (!c) return;
  if (!c.replay) {
    g.progress = markSeen(g.progress, c.scene.id);
    commitProgress();
  }
  if (c.after === 'title') {
    quitToTitle();
    if (c.keep) Object.assign(g, { difficulty: c.keep.difficulty, seed: c.keep.seed, progress: c.keep.progress });
    return;
  }
  g.mode = 'playing';
  requestLock();
}
function quitToTitle() {
  ui.dim(0);
  if (g.mode === 'playing' || g.mode === 'paused') logAttempt('quit');
  statsEnd('quit');
  cancelWheel();
  g.mapOpen = false;
  g.ending = null;
  g.afterTraining = null;
  g.cine = null;
  ui.cine(null);
  ui.controlsHide();
  g.view?.dispose();
  g.view = null;
  g.world = null;
  g.mode = 'title';
  document.exitPointerLock?.();
  renderer.setRenderTarget(null);
  renderer.clear();
  behind.redraw = true;
  audio.newLevel();
  ui.show('title', { canContinue: canContinue() });
}
function pause() {
  if (g.mode !== 'playing') return;
  cancelWheel();
  audio.setMuffled(true);
  g.mode = 'paused';
  g.input.releaseAll();
  document.exitPointerLock?.();
  ui.show('pause', { canLoad: hasQuick() });
  statsSave();
}
/*
 * F9: the game stops, the picture is taken BEFORE the menu is up, and Save or Cancel puts the player back exactly where they were (in play, or in the
 * menu they had open)
 */
const bug = new BugMenu({ onSave: () => saveBug(), onCancel: () => closeBug() });
function openBug() {
  if (ui.screen === 'bug' || g.mode === 'cinematic' || g.mode === 'photo') return;
  const back = { mode: g.mode, screen: ui.screen };
  if (g.view && g.world) g.view.render(g.world, 1, 0, null); // WebGL forgets a frame once it is shown: one drawn now (behind a menu too) can be photographed
  const shot = takePicture(canvas);
  g.bug = { back, shot };
  if (back.mode === 'playing') {
    cancelWheel();
    audio.setMuffled(true);
    g.mode = 'paused';
  }
  g.input.releaseAll();
  document.exitPointerLock?.();
  ui.screen = 'bug';
  document.getElementById('screen-bug').classList.remove('hidden');
  bug.open(shot.canvas);
  shot.done.then(() => {
    if (g.bug?.shot === shot) bug.preview(shot.canvas);
  });
}
/* PHOTO MODE (photo.js): F7 in play or from the pause menu. The world stands still; Esc goes back to where it was opened from */
function openPhoto() {
  if (!g.view || !g.world || (g.mode !== 'playing' && g.mode !== 'paused')) return;
  const back = g.mode,
    c = g.view.cam;
  cancelWheel();
  g.input.releaseAll();
  audio.setMuffled(true);
  g.photo = { back, cam: new PhotoCamera({ x: c.position.x, y: c.position.y, z: c.position.z, yaw: c.rotation.y, pitch: c.rotation.x, fov: c.fov }) };
  g.mode = 'photo';
  ui.show(null);
  photoHelp();
  if (!g.locked) requestLock(true);
}
const photoHelp = () => ui.photo(!!g.photo, g.photo?.cam.help ? (g.padActive ? PHOTO_HELP.pad : PHOTO_HELP.keys) : '');
function closePhoto() {
  const back = g.photo?.back;
  g.photo = null;
  photoHelp();
  if (g.view) g.view.xray = null;
  g.view?.setCinematic(null);
  g.mode = 'paused';
  if (back === 'playing' && (g.locked || g.lockFailed || g.padActive)) return resume();
  document.exitPointerLock?.(); // (a menu needs its pointer back, whichever key closed the camera)
  ui.show('pause', { canLoad: hasQuick() });
}
/** the picture as it stands, without a word on it, into the player's downloads */
function takePhoto() {
  g.view.setCinematic(g.photo.cam.pose);
  g.view.render(g.world, 1, 0, null); // (WebGL forgets a frame once it is shown: drawn again, then read at once)
  const name = photoName(MAPS[g.mapId].name, new Date());
  canvas.toBlob((b) => {
    if (!b) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 20000);
  }, 'image/png');
  g.photo.cam.shots++;
  ui.photoFlash();
  audio.play('phys_hit', { gain: 0.4 });
}
/** X: in photo mode the next of the X-ray's pictures, in play the sweep (xray.js) */
function peel() {
  if (!g.view) return;
  if (g.mode === 'photo') g.view.xray = PEELS[(g.photo.cam.peel = (g.photo.cam.peel + 1) % PEELS.length)];
  else if (g.mode === 'playing') g.view.xray = g.view.xray ? null : { mode: 1, at: 0 };
}
const isXray = (e) => (g.input.bindings.xray || []).includes(e.code);
function photoKey(e) {
  const P = g.photo.cam;
  e.preventDefault();
  if (e.code === 'Escape' || (g.input.bindings.photo || []).includes(e.code)) closePhoto();
  else if (e.code === 'Enter') takePhoto();
  else if (isXray(e)) peel();
  else if (e.code === 'KeyH') {
    P.help = !P.help;
    photoHelp();
  } else P.key(e.code, true);
}
function closeBug(toast = '') {
  if (!g.bug) return;
  const { back } = g.bug;
  g.bug = null;
  document.getElementById('screen-bug').classList.add('hidden');
  ui.screen = back.screen; // whatever menu was under it never went away
  if (back.mode === 'playing') resume();
  if (toast) ui.toast(toast);
}
async function saveBug() {
  const b = g.bug;
  if (!b) return;
  bug.busy(true);
  bug.status('Saving…');
  try {
    await b.shot.done;
    const report = bugReport({
      world: g.world,
      mapId: g.mapId,
      difficulty: g.difficulty,
      mode: b.back.mode,
      tags: [...bug.tags],
      note: bug.note,
      errors: loadErrors(storage),
      size: [innerWidth, innerHeight],
      frameMs: g.frameTimes.at(-1),
    });
    let save = null;
    try {
      if (g.world) save = JSON.stringify(saveHere());
    } catch {
      /* dead or finished: there is no moment to go back to */
    }
    const said = await sendBug({ report, save, canvas: b.shot.canvas, mapId: g.mapId });
    if (g.bug === b) closeBug(said);
  } catch (e) {
    bug.busy(false);
    bug.status('Not saved: ' + e.message + '. Your note is still here.');
  }
}
/*
 * Tab opens the Journal and PAUSES (no clock change for text, decided 2026-10-15): it opens on the Log when a message has not been read, otherwise on
 * the Map; what was unread has now been put in front of the player
 */
function openJournal(fromPause = false) {
  if (g.mode !== (fromPause ? 'paused' : 'playing') || !g.world) return;
  g.journalFromPause = fromPause; // closed, it goes back to where it was opened from
  cancelWheel();
  audio.setMuffled(true);
  g.mode = 'paused';
  g.input.releaseAll();
  document.exitPointerLock?.();
  const log = journalLog({ maps: levels.files, progress: g.progress, mapId: g.mapId, unread: g.unread, seen: g.world.messagesSeen, manifest: CAMPAIGN });
  g.journalTab = openTab(log.newCount);
  g.journalPins = log.pins; // the Log by level, with a pin on the Map page for every line said on this one
  ui.show('journal', {
    log,
    objectives: objectivesPage({ current: g.world.objective, history: g.objectives }),
    items: itemsPage({
      player: g.world.player,
      upgrades: g.world.upgrades ?? g.progress.upgrades,
      found: g.progress.found?.[g.mapId] ?? [],
      map: MAPS[g.mapId],
    }),
    bestiary: bestiaryPage(g.progress.bestiary),
    mapName: MAPS[g.mapId]?.name ?? g.mapId,
    tab: g.journalTab,
  });
  g.unread = new Set();
  ui.setUnread(0);
}
function resume() {
  if (g.mode !== 'paused') return;
  if (g.journalFromPause && ui.screen === 'journal') {
    g.journalFromPause = false;
    ui.show('pause', { canLoad: hasQuick() });
    return;
  } // a Journal opened from the pause menu closes back to the menu, never into the fight
  audio.setMuffled(false);
  g.mode = 'playing';
  ui.show(null);
  requestLock();
}
function quickSave() {
  if (!g.world) return;
  if (way(g.world)) return ui.toast('Your win is already saved');
  const playing = g.mode === 'playing'; // F5 during play: save and keep playing, tell the player with a toast
  statsSave();
  try {
    store.write(quickSlot(), saveHere());
    if (playing) ui.toast('Quick saved');
    else ui.show('pause', { note: 'Saved.', canLoad: true });
  } catch (e) {
    if (playing) ui.toast('Save failed: ' + e.message);
    else ui.show('pause', { note: 'Save failed: ' + e.message, canLoad: hasQuick() });
  }
}
function quickLoad() {
  const r = store.read(quickSlot());
  if (!r.ok) {
    if (g.mode === 'playing') return ui.toast('No quick save yet');
    return ui.show(g.mode === 'paused' ? 'pause' : g.mode === 'dying' || g.mode === 'dead' ? 'dead' : 'title', {
      note: `No quick save (${r.reason}).`,
      canContinue: canContinue(),
      canLoad: false,
    });
  }
  applySave(r.save, quickSlot());
}
function lockDenied(error) {
  // browsers refuse a re-lock for ~1 s after Esc: that must not disable the mouse for the whole session
  g.lockDeniedAt = performance.now();
  if (g.lockClick) g.lockDenials = (g.lockDenials || 0) + 1;
  if (error?.name === 'NotSupportedError' || (g.lockDenials || 0) >= 2) {
    g.lockFailed = true; // not final: a later click asks again (retryLock), and a granted lock clears it
    ui.setPointerHint(
      error?.name === 'NotSupportedError'
        ? 'This browser cannot capture the mouse. Hold a button and drag to look.'
        : 'The browser refused to capture the mouse: hold a button and drag to look, or click again in a moment',
    );
  } else ui.setPointerHint('Click the game to capture the mouse');
}
function requestLock(fromClick = false, retry = false) {
  if (g.lockFailed && !retry) return;
  // (not g.touchOn: a level starts or resumes a frame BEFORE the thumb controls come up, so every phone used to be asked for a mouse)
  if (!lockWanted({ automated: automated(), touchUi: touchUiVisible(settings.touch.ui, g.caps, g.lastInput) })) {
    if (automated()) g.lockFailed = true; // (a finger never asks for the lock either, but it must not disable the mouse for later)
    return;
  } // a script-driven browser never asks for the pointer lock (it can hide and confine the real cursor; see lockpolicy.js)
  g.lockClick = fromClick;
  askLock(canvas, settings.rawMouse !== false, lockDenied);
}

/**
 * what the player is playing with right now, for every text that names a control: the touch controls while they are up, the pad while it is the
 * last thing used, otherwise the keyboard and mouse. The hints, the first-run line and the Use prompts all ask this one place.
 */
function naming() {
  const touch = !!g.touchOn;
  return { bindings: g.input.bindings, padBindings: settings.padBindings, family: g.pad.family, pad: !touch && !!g.padActive, touch };
}
/** the Use control's short name for a prompt: [E], [A] or [USE] */
function useName() {
  const n = naming();
  return n.touch ? 'USE' : n.pad ? padGlyph(settings.padBindings.use?.[0], g.pad.family) : prettyCode(g.input.bindings.use?.[0]);
}

/**
 * the level is won (what follows what: wayout.js). Where a ferry waits, the win is written down and the tide takes her with the player on her deck
 * (engine/castoff.js): play goes on till the ride is over or Enter ends it. True while she, or the line, is under way
 */
function rideOn() {
  const w = g.world,
    r = way(w),
    now = onWin(w, g.manual);
  if (r) {
    if (now === 'riding') {
      const roof = w.freight ? 1.25 - Math.abs(r.t - LINE.out + 0.55) / 0.75 : 0; // (it is dark inside the roof)
      const shut = !w.freight || r.cut != null ? 0 : Math.max(r.t - LINE.tight, r.laps ? 1 - (r.t - LINE.again) / 1.2 : 0); // (it closed on you; it opens)
      ui.dim(Math.max(w.freight ? roof : 1 - r.t / 1.3, shut, held(w) ? 0 : (r.t - r.end + 1.4) / 1.4));
      // the flower is the clock and its heart the hint; only somebody it has already closed on is told in words
      if (w.freight?.laps && !g.lineTold) {
        g.lineTold = true;
        ui.tip('It opens again. The flower that holds you is over your head, and its heart is lit.', 1500, 7000);
      }
      return true;
    }
    ui.dim(held(w) ? 0 : 1);
    return false;
  }
  if (now === 'page') return false;
  statsEnd('complete');
  bankLevel();
  if (now === 'line') {
    takeUp(w);
    g.lineTold = false;
    ui.tip(`Counted, and taken. The gun is still in your hands. ${hurryName()} skips this.`, 4200, 6000);
    return true;
  }
  castOff(w);
  ui.dim(1);
  ui.tip(`Her lines have parted: the tide has her. The bell throws pods: shoot them out of the air. ${hurryName()} ends it.`, 1200, 7000);
  return true;
}
/** One fixed simulation tick. Everything (keyboard, mouse, bot, test hook) reaches the sim through g.input. */
function stepOnce() {
  if (g.mode !== 'playing') return;
  {
    const wantToggle = WEAPONS[g.world.player.weapon]?.kind === 'melee' ? !!settings.guardToggle : settings.aimToggle;
    if (g.aimToggleOn !== wantToggle) {
      g.input.setToggle('aim', wantToggle);
      g.aimToggleOn = wantToggle;
    }
  } // with a melee weapon in hand Aim is the GUARD, and a guard is always a HOLD, whatever the aim-toggle setting says
  const cmd = g.input.sample();
  if (cmd.pause) {
    pause();
    return;
  }
  if (cmd.map) {
    if (settings.journalPause !== false) {
      openJournal();
      return;
    }
    g.mapOpen = !g.mapOpen;
  } // UI-only toggle: the sim keeps running under the map
  try {
    g.view.beforeStep(g.world);
    if (g.world.freight) stepFreight(g.world, cmd);
    else if (g.world.ride) stepRide(g.world, cmd);
    else step(g.world, cmd);
  } catch (e) {
    // a corrupt world must end the session with a reason, not freeze the loop (audit R13)
    console.error(e);
    statsEnd('quit');
    const aside = quarantineLoaded();
    g.input.releaseAll();
    document.exitPointerLock?.();
    g.mode = 'title';
    g.world = null;
    g.view?.dispose();
    g.view = null;
    ui.show('title', {
      canContinue: canContinue(),
      note:
        'The simulation stopped (' +
        String(e.message ?? e).slice(0, 80) +
        '). The save or level state was damaged.' +
        (aside ? ' The "' + aside + '" save was set aside; Continue will use the next one.' : ''),
    });
    return;
  }
  g.sinceLoad = (g.sinceLoad ?? 0) + 1;
  if (g.world.tick % 30 === 0 && !g.world.map.range) {
    const met = seenKinds(g.progress.bestiary, g.world.enemies);
    if (met.length && met !== g.progress.bestiary) g.progress = { ...g.progress, bestiary: met };
  } // b: the Bestiary fills when a creature is first met
  const ev = drainEvents(g.world);
  filmStep(ev);
  if (!g.finds.quiet && !way(g.world) && (ev.length || g.world.tick % 15 === 0) && quiet(g.world)) {
    g.finds.quiet = true;
    const n = ringsOf(g.world, { quiet: true }).length;
    if (n) ui.toast(`Quiet now. ${n === 1 ? 'One secret' : n + ' secrets'} left: ringed on your map.`);
  }
  if (ev.length) statsTry((S) => S.events(ev, g.world));
  if (g.world.tick % 7200 === 0) statsSave(); // the stats hear every event; saved every two minutes of play as well
  // a lesson can be due on the world's state alone (a creature awake in front of you), so the hints look every quarter second as well as on events
  if (ev.length || g.world.tick % 15 === 0) showHint(ev);
  if (g.input.down.has('fire')) ui.controlsHide({ onlyVisible: true });
  if (ev.length) {
    if (g.world.map.range) rangeMeter.events(ev);
    g.view.handleEvents(ev);
    ui.events(ev);
    keepCheckpoint(ev);
    recordMessages(ev);
    audio.handleEvents(ev);
    rumbleEvents(ev);
    if (settings.captions) for (const e of ev) g.captions.push(captionFor(e, g.world.player), g.world.time);
    if (import.meta.env.DEV) {
      g.events.push(...ev);
      if (g.events.length > 4000) g.events.splice(0, g.events.length - 4000);
    }
  }
  if (g.world.status === 'dead') {
    g.body = bodyOf(g.world); // the Vael keep it: the next try of this level finds it in a pod (podbell.js)
    statsEnd('dead');
    cancelWheel();
    g.mode = 'dying';
    g.timer = 1.4;
    g.input.releaseAll();
    document.exitPointerLock?.();
  } else if (g.world.status === 'complete' && !rideOn()) {
    statsEnd('complete');
    cancelWheel();
    g.mode = 'ending';
    g.timer = held(g.world) ? 0.25 : 0.9;
    g.commsHold = 0;
    g.holdSkip = false;
    g.input.releaseAll();
    document.exitPointerLock?.();
  } else {
    const sc = ev.find((e) => e.type === 'cinematic');
    if (sc) startCinematic(sc.id);
  } // a map's trigger named a story scene
}

// ---- devices ---------------------------------------------------------------
document.addEventListener('pointerlockchange', () => {
  g.locked = document.pointerLockElement === canvas;
  if (g.locked) {
    g.lockDenials = 0;
    g.lockFailed = false;
    ui.setPointerHint('');
  } else if (g.mode === 'playing') pause();
  else if (g.mode === 'photo') closePhoto(); // (Esc gives the mouse back: the browser takes that key for itself)
});
document.addEventListener('pointerlockerror', lockDenied);
let dragging = false;
function pointerDown(code, canHold) {
  switch (g.input.byCode.get(code)) {
    case 'photo':
      openPhoto();
      return;
    case 'bug':
      openBug();
      return;
    case 'quickSave':
      quickSave();
      return;
    case 'quickLoad':
      quickLoad();
      return;
    case 'weaponLast':
      if (canHold) {
        lastWeaponDown();
        return;
      }
      break;
  }
  g.input.keyDown(code);
}
// in photo mode a click takes the picture (this listener only; the one below is the game's)
canvas.addEventListener('mousedown', () => {
  if (g.mode !== 'photo' || g.touchOn) return;
  if (g.locked) takePhoto();
  else if (g.lockFailed) dragging = true;
  else requestLock(true);
});
canvas.addEventListener('mousedown', (e) => {
  if (g.mode !== 'playing' || g.touchOn) return; // (a finger's own emulated mouse press is not a mouse: no lock, no shot)
  if (!g.locked && !g.lockFailed) {
    requestLock(true);
    return;
  }
  // the drag still works on this click; if the browser now grants the lock, the mouse look takes over
  if (!g.locked && supportsPointerLock(canvas) && retryLock({ failed: g.lockFailed, automated: automated(), now: performance.now(), deniedAt: g.lockDeniedAt }))
    requestLock(true, true);
  if (g.wheel.open) return; // the wheel owns the mouse while it is open
  g.padActive = false;
  dragging = true;
  pointerDown('Mouse' + e.button, true);
});
addEventListener('mouseup', (e) => {
  dragging = false;
  const code = 'Mouse' + e.button;
  if (g.input.byCode.get(code) === 'weaponLast') lastWeaponUp();
  g.input.keyUp(code);
});
document.addEventListener(
  'mousedown',
  (e) => {
    if (g.capture && !e.target.closest?.('button.bind')) {
      e.preventDefault();
      captureCode('Mouse' + e.button);
    }
  },
  true,
);
document.addEventListener(
  'wheel',
  (e) => {
    if (g.capture) {
      e.preventDefault();
      captureCode(e.deltaY < 0 ? 'WheelUp' : 'WheelDown');
    }
  },
  { passive: false, capture: true },
);
let wheelAcc = 0,
  wheelAt = 0,
  wheelStepAt = 0;
canvas.addEventListener(
  'wheel',
  (e) => {
    // wheel = weapon cycle (tap-latched). A mouse notch is ~100 units; a trackpad flick is many small events: accumulate, then step once with a short
    // cooldown
    if (g.mode === 'photo') {
      e.preventDefault();
      g.photo.cam.zoom(-Math.sign(e.deltaY));
    }
    if (g.mode !== 'playing') return;
    e.preventDefault();
    const now = performance.now();
    if (now - wheelAt > 250) wheelAcc = 0;
    wheelAt = now;
    wheelAcc += e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY;
    if (Math.abs(wheelAcc) < 80) return;
    const code = wheelAcc < 0 ? 'WheelUp' : 'WheelDown';
    wheelAcc = 0;
    if (now - wheelStepAt < 160) return;
    wheelStepAt = now;
    if (g.wheel.open) return;
    pointerDown(code, false);
    g.input.keyUp(code);
  },
  { passive: false },
);
canvas.addEventListener('contextmenu', (e) => e.preventDefault()); // right button is Aim
// sensitivity follows the zoom: at full ADS the same hand movement turns the view by the same on-screen amount
const adsSensScale = () => {
  const a = g.world?.player.ads ?? 0,
    r = Math.tan(((WEAPONS[g.world?.player.weapon]?.adsFov ?? VIEW.adsFov) * Math.PI) / 360) / Math.tan((VIEW.fov * Math.PI) / 360);
  return 1 + (r * (settings.adsSens ?? 1) - 1) * a;
}; // the zoom RATIO is constant, so this holds at any base FOV
addEventListener('mousemove', (e) => {
  if (g.mode === 'photo' && (g.locked || (g.lockFailed && dragging)))
    g.photo.cam.look(...[e.movementX, settings.mouseInvertY ? -e.movementY : e.movementY].map((v) => v * 0.0022 * settings.sensitivity));
  if (g.mode === 'playing' && (g.locked || (g.lockFailed && dragging))) {
    if (g.wheel.open) g.wheel.feed(e.movementX, e.movementY);
    else {
      if (e.movementX || e.movementY) g.padActive = false;
      g.input.addMouse(e.movementX, settings.mouseInvertY ? -e.movementY : e.movementY, 0.0022 * settings.sensitivity * adsSensScale());
    }
  }
});
addEventListener('keydown', (e) => {
  if (g.capturePad) {
    e.preventDefault();
    e.stopPropagation();
    if (e.code === 'Escape') cancelPadCapture('Cancelled.');
    return;
  }
  if (ui.screen === 'bug') {
    if (e.code === 'Escape') {
      e.preventDefault();
      closeBug();
    }
    return;
  } // typing a note is not playing
  if (g.mode === 'photo') {
    if (!e.repeat) photoKey(e);
    return;
  }
  if ((g.input.bindings.photo || []).includes(e.code) && !g.capture && (g.mode === 'playing' || (g.mode === 'paused' && ui.screen === 'pause'))) {
    e.preventDefault();
    if (!e.repeat) openPhoto();
    return;
  }
  if (isXray(e) && !g.capture && g.mode === 'playing') {
    e.preventDefault();
    if (!e.repeat) peel();
    return;
  }
  if ((g.input.bindings.bug || []).includes(e.code) && !g.capture) {
    e.preventDefault();
    if (!e.repeat) openBug();
    return;
  }
  if (g.capture) {
    e.preventDefault();
    e.stopPropagation();
    if (!e.repeat) captureCode(e.code);
    return;
  }
  // F5 and F6 are the browser's too: with a level open they never reload the page, however long they are held or whatever menu is up
  const saves = (g.input.bindings.quickSave || []).includes(e.code);
  if (g.world && (saves || (g.input.bindings.quickLoad || []).includes(e.code))) e.preventDefault();
  if (e.repeat) return;
  if (ui.screen === 'credits') {
    if (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      closeCredits();
    }
    return;
  }
  if (ui.screen === 'stats') {
    if (e.code === 'Escape' || (g.mode === 'paused' && (g.input.bindings.pause || []).includes(e.code))) {
      e.preventDefault();
      closeStats();
    }
    return;
  } // the stats screen, like the Record
  if (e.code === 'Escape' || (PAGES.includes(ui.screen) && (g.input.bindings.pause || []).includes(e.code) && !typing(e)))
    if (menuBack()) return void e.preventDefault();
  if (PAGES.includes(ui.screen) || ['title', 'maps', 'pause', 'dead', 'complete', 'saved'].includes(ui.screen))
    if (ARROWS[e.code] && !typing(e)) return (e.preventDefault(), moveFocus(ARROWS[e.code])); // (at once: it only looks, it presses nothing)
  if (PAGES.includes(ui.screen)) return;
  if (ui.screen === 'record') {
    if (e.code === 'Escape' || (g.mode === 'paused' && (g.input.bindings.pause || []).includes(e.code))) {
      e.preventDefault();
      closeRecord();
    }
    return;
  } // the Record is read, not played: Esc (or the pause key) goes back to where it was opened from
  if (ui.screen === 'journal' && g.mode === 'paused' && (e.code === 'ArrowRight' || e.code === 'ArrowLeft')) {
    e.preventDefault();
    ui.h.journalTab(tabAfter(g.journalTab, e.code === 'ArrowRight' ? 1 : -1));
    return;
  } // left and right turn the Journal's pages
  if (ui.screen === 'journal' && g.mode === 'paused' && (g.input.bindings.map || []).includes(e.code)) {
    e.preventDefault();
    resume();
    return;
  } // the map key (Tab) that opened the Journal closes it; Esc and the pause key already do (next line)
  if (g.mode === 'paused' && (e.code === 'Escape' || (g.input.bindings.pause || []).includes(e.code))) {
    resume();
    return;
  } // any key bound to Pause also resumes
  const chosen = document.activeElement?.closest?.('button, input, select, summary'); // (Enter and Space on a button are that button's)
  if (g.mode === 'dead' && (e.code === 'Enter' || e.code === 'Space') && ui.canAct()) {
    if (chosen) return;
    if (checkpointSave()) ui.h.backToCheckpoint();
    else ui.h.restartLevel();
    return;
  }
  // ends the finale's wait for the last transmission (finaleHolds)
  if (g.mode === 'ending' && (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Space')) g.holdSkip = true;
  if (g.mode === 'cinematic') {
    e.preventDefault();
    if (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Space') skipCinematic();
    return;
  } // a story scene: any of the three skips it
  if (g.mode === 'epilogue') {
    if (e.code === 'Escape') {
      e.preventDefault();
      epilogueSkip();
    } else if ((e.code === 'Enter' || e.code === 'Space') && ui.canAct()) {
      e.preventDefault();
      epiloguePress();
    }
    return;
  }
  if (ui.screen === 'saved') {
    // Enter and Space press the button that has the focus; nothing here may start the next level unasked
    if (e.code === 'Escape') {
      e.preventDefault();
      closeSavePoint();
    }
    return;
  }
  if (g.mode === 'complete' && (e.code === 'Enter' || e.code === 'Space') && ui.canAct()) {
    if (!chosen) ui.h.nextLevel(); // (Save game would have been skipped)
    return;
  }
  if (saves && (g.mode === 'playing' || (g.mode === 'paused' && ui.screen === 'pause'))) {
    quickSave();
    return;
  }
  if ((g.input.bindings.quickLoad || []).includes(e.code) && (g.mode === 'playing' || g.mode === 'paused')) {
    e.preventDefault();
    quickLoad();
    return;
  }
  if (g.mode === 'playing' && way(g.world) && e.code === 'Enter') {
    e.preventDefault();
    return hurryAway();
  }
  if (g.mode === 'playing' && (g.input.bindings.weaponLast || []).includes(e.code)) {
    e.preventDefault();
    g.padActive = false;
    lastWeaponDown();
    return;
  } // tap = last weapon, hold = the wheel
  if (g.mode === 'playing') {
    g.padActive = false;
    g.input.keyDown(e.code);
    if (g.input.byCode.has(e.code)) e.preventDefault();
  }
});
addEventListener('keyup', (e) => {
  if ((g.input.bindings.weaponLast || []).includes(e.code)) lastWeaponUp();
  g.photo?.cam.key(e.code, false);
  g.input.keyUp(e.code);
});
addEventListener('blur', () => (g.mode === 'photo' ? g.photo.cam.down.clear() : pause()));
addEventListener('gamepadconnected', () => {
  g.padWasConnected = false;
});
addEventListener('gamepaddisconnected', () => {
  if (g.mode === 'playing' && g.padActive) pause();
}); // the pad you were playing with went away: pause, do not let the game run on without you
// headphones pulled out: the sound goes on through whatever is left
navigator.mediaDevices?.addEventListener?.('devicechange', () => audio.resume?.());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
  audio.sleep(document.hidden); // (nothing hums on behind another tab)
});
// a run is under way: the browser asks before it closes the page (it only does so for somebody who has clicked or pressed something)
addEventListener('beforeunload', (e) => {
  if (g.world && !automated() && ['playing', 'paused', 'photo'].includes(g.mode)) e.preventDefault();
});

// ---- controller and weapon wheel -------------------------------------------------------------
function refreshLegends() {
  ui.legends(g.padWasConnected ? padLegend(settings.padBindings, g.pad.family) : '');
  ui.syncPadBindings(settings.padBindings, g.capturePad?.action ?? null, g.pad.family);
}
function commitPadBindings(b, note = '') {
  settings.padBindings = b;
  g.pad.setBindings(b);
  saveSettings(storage, settings);
  ui.syncPadBindings(b, null, g.pad.family, note);
}
function cancelPadCapture(note) {
  g.capturePad = null;
  ui.syncPadBindings(settings.padBindings, null, g.pad.family, note);
}
function cancelWheel() {
  g.wheel.cancel();
  if (g.wheelMuffled) {
    g.wheelMuffled = false;
    audio.setMuffled(false);
  }
  g.timeScale = 1;
  ui.setWheel(null);
}
/**
 * equip the wheel's choice: the same slot action the number keys press (the sim ignores a weapon you do not own); choosing the melee slot while
 * already in it stays put instead of cycling
 */
function wheelPick(index) {
  const slot = WHEEL_SLOTS[index],
    p = g.world?.player;
  if (!slot || !p) return;
  if (slot.id === 'melee' ? WEAPONS[p.weapon]?.kind === 'melee' : p.weapon === slot.id) return;
  g.input.press('weapon' + (slot.slot + 1));
  g.input.release('weapon' + (slot.slot + 1));
}
function lastWeaponDown() {
  if (settings.wheelToggle) {
    if (g.wheel.open) lastWeaponUp(true);
    else g.wheel.forceOpen(performance.now());
    return;
  }
  g.wheel.press(performance.now());
}
function lastWeaponUp(force = false) {
  if (settings.wheelToggle && !force) return;
  const r = g.wheel.release();
  if (r.tap) {
    if (g.mode === 'playing') {
      g.input.press('weaponLast');
      g.input.release('weaponLast');
    }
  } else wheelPick(r.pick);
}
function updateWheelUI() {
  if (g.mode !== 'playing' || !g.world || !g.wheel.open) {
    ui.setWheel(null);
    return;
  }
  ui.setWheel(
    wheelSvg(wheelModel(g.world.player, g.wheel.sel, WEAPONS, MELEE_ORDER)),
    !settings.wheelSlow ? '' : g.difficulty === 'easy' ? 'TIME FROZEN' : 'TIME SLOWED',
  );
}
const navRepeat = new NavRepeat();
const menuItems = () => {
  const scr = document.querySelector('.screen:not(.hidden)');
  return scr ? [...scr.querySelectorAll('button, input, select, summary, a[href]')].filter((el) => !el.disabled && el.offsetParent !== null) : [];
};
const ARROWS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
/** a box that wants the arrows and letters for itself */
const typing = (e) => !!e.target?.closest?.('input, select, textarea');
/** the focus goes to what lies that way (the arrow keys, the D-pad, the stick) */
function moveFocus(d, items = menuItems()) {
  if (!items.length) return;
  const cur = items.indexOf(document.activeElement),
    n =
      cur < 0
        ? 0
        : pickNext(
            items.map((e, i) => {
              const r = e.getBoundingClientRect();
              return { id: i, x: r.x, y: r.y, w: r.width, h: r.height };
            }),
            cur,
            d,
          );
  if (n === cur) return;
  items[n].focus({ focusVisible: true });
  items[n].scrollIntoView?.({ block: 'nearest' });
}
/**
 * the pad in a menu: D-pad or left stick moves the focus, A / Cross confirms (fixed, so the menus always work whatever is rebound), B / Circle or the
 * pause button backs out of the pause menu
 */
function padMenu(out, dt) {
  // A or B ends the finale's wait for the last transmission (finaleHolds)
  if (g.mode === 'ending' && (out.pressed.includes('Pad0') || out.pressed.includes('Pad1'))) g.holdSkip = true;
  if (g.mode === 'cinematic') {
    if (out.pressed.includes('Pad0') || out.pressed.includes('Pad1')) skipCinematic();
    return;
  }
  if (g.mode === 'epilogue') {
    if (out.pressed.includes('Pad0') && ui.canAct()) epiloguePress();
    else if (out.pressed.includes('Pad1')) epilogueSkip();
    return;
  } // the epilogue is one screen with one answer: A goes on, B skips
  if (ui.screen === 'credits') {
    if (out.pressed.includes('Pad0') || out.pressed.includes('Pad1')) closeCredits();
    return;
  }
  if (ui.screen === 'stats') {
    // up and down scroll the stats, left and right move between the buttons, A presses one, B goes back
    const d = navRepeat.update(navDir(g.pad.down, out.move), dt),
      body = document.getElementById('stats-body'),
      items = menuItems();
    if (body && d === 'up') body.scrollTop -= 90;
    else if (body && d === 'down') body.scrollTop += 90;
    else if ((d === 'left' || d === 'right') && items.length) {
      const cur = items.indexOf(document.activeElement);
      items[cur < 0 ? 0 : (cur + (d === 'right' ? 1 : -1) + items.length) % items.length].focus();
    }
    if (out.pressed.includes('Pad0') && items.includes(document.activeElement)) document.activeElement.click();
    if (out.pressed.includes('Pad1')) closeStats();
    return;
  }
  if (ui.screen === 'record') {
    // the Record: up and down scroll it, A or B goes back
    const d = navRepeat.update(navDir(g.pad.down, out.move), dt),
      list = document.getElementById('record-list');
    if (list && d === 'up') list.scrollTop -= 90;
    else if (list && d === 'down') list.scrollTop += 90;
    if (out.pressed.includes('Pad0') || out.pressed.includes('Pad1')) closeRecord();
    return;
  }
  if (ui.screen === 'journal' && g.mode === 'paused') {
    const step = journalPadStep(out.pressed, settings.padBindings);
    if (step) {
      ui.h.journalTab(tabAfter(g.journalTab, step));
      return;
    }
  } // the bumpers turn the Journal's pages
  const d = navRepeat.update(navDir(g.pad.down, out.move), dt),
    items = menuItems();
  if (out.pressed.includes('Pad1') && menuBack()) return;
  if (!items.length) return;
  const cur = items.indexOf(document.activeElement);
  if (cur < 0) {
    if (d || out.pressed.length) items[0].focus();
    return;
  }
  if (d) {
    const el = items[cur];
    if (el.type === 'range' && (d === 'left' || d === 'right')) {
      const step = Number(el.step) || 1,
        v = Number(el.value) + (d === 'right' ? step : -step);
      el.value = Math.min(Number(el.max), Math.max(Number(el.min), v));
      el.dispatchEvent(new Event('input', { bubbles: true }));
    } else moveFocus(d, items);
  }
  if (out.pressed.includes('Pad0')) items[cur].click();

  if (ui.screen === 'saved' && out.pressed.includes('Pad1')) closeSavePoint();
  if (g.mode === 'paused' && (out.pressed.includes('Pad1') || (settings.padBindings.pause || []).some((c) => out.pressed.includes(c)))) resume();
}
function padPress(a) {
  if (a === 'use' && way(g.world)) return hurryAway();
  if (a === 'weaponLast') return lastWeaponDown();
  if (a === 'sprint' && !settings.sprintToggle) {
    g.padSprint = !g.padSprint;
    g.padSprintEngaged = Math.hypot(g.input.analog[0], g.input.analog[1]) > 0.25;
    return;
  } // a click of the stick cannot be held while steering it: on a pad sprint is a toggle that ends when you let go of the stick
  g.input.press(a);
}
/**
 * the sprint toggle is InputState's own (it ends a run when no movement KEY is down); the on-screen run button is a latch of its own that ends when
 * the stick is let go, so while the touch controls are up the toggle stays off
 */
function applySprintToggle() {
  g.input.setToggle('sprint', !!settings.sprintToggle && !g.touchOn);
}
/** the ride out of a level, cut short: the picture goes dark and the results come up. Enter does it; a finger or a pad has its Use control */
function hurryAway() {
  const r = way(g.world);
  if (r && r.t < r.end - 1.4) r.end = r.t + 1.4;
}
const hurryName = () => {
  const n = naming();
  return n.touch || n.pad ? useName() : prettyCode('Enter');
};
function touchPress(a) {
  if (a === 'use' && way(g.world)) return hurryAway();
  if (a === 'weaponLast') return lastWeaponDown();
  g.input.press(a);
}
function touchRelease(a) {
  if (a === 'weaponLast') return lastWeaponUp();
  g.input.release(a);
}
/** the touch device, once a frame, after the pad: the same InputState calls the pad makes (analog move, look, actions) */
function pollTouch() {
  if (import.meta.env.DEV && g.manual) return; // the dev test hook owns the input
  const fingers = touchUiVisible(settings.touch.ui, g.caps, g.lastInput),
    want = g.mode === 'playing' && fingers;
  document.body.classList.toggle('fingers', fingers); // (no page names a key, and none offers what only keys can leave)
  if (want !== g.touchOn) {
    g.touchOn = want;
    touchUi.setVisible(want);
    applySprintToggle();
    if (!want) return;
  }
  if (!want) return;
  const scale = adsSensScale() * (g.world && !g.wheel.open ? assistScale(g.world, settings.gamepad.assist) : 1),
    out = g.touch.poll(scale, true);
  for (const a of out.actions.released) touchRelease(a);
  for (const a of out.actions.pressed) if (!(g.wheel.open && (a === 'fire' || a === 'aim' || a === 'melee'))) touchPress(a);
  g.input.setAnalog(out.move[0], out.move[1]);
  if (g.wheel.open) {
    if (out.wheel) g.wheel.stick(out.wheel[0], out.wheel[1]);
  } else if (out.look[0] || out.look[1]) {
    g.input.addYaw(out.look[0]);
    g.input.addPitch(out.look[1]);
  }
  touchUi.sync();
}
function padRelease(a) {
  if (a === 'weaponLast') return lastWeaponUp();
  if (a === 'sprint' && !settings.sprintToggle) return;
  g.input.release(a);
}
function pollPad(dt) {
  if (import.meta.env.DEV && g.manual) {
    g.input.setAnalog(0, 0);
    return;
    // the dev test hook owns the clock: a controller that happens to be plugged into the machine (a stick at rest is never exactly zero) must not
    // steer
    // a bot or a still (found 2026-10-10: every real-game route stalled, the same commits that had passed)
  }
  const list = navigator.getGamepads ? Array.from(navigator.getGamepads()) : [],
    gp = list.find((x) => x && x.connected && x.mapping === 'standard') ?? list.find((x) => x && x.connected) ?? null;
  g.gp = gp;
  const playing = g.mode === 'playing',
    scale = playing ? adsSensScale() * settings.sensitivity * (g.world && !g.wheel.open ? assistScale(g.world, settings.gamepad.assist) : 1) : 1;
  const out = g.pad.poll(snapshotOf(gp), dt, scale);
  if (out.connected !== g.padWasConnected) {
    g.padWasConnected = out.connected;
    refreshLegends();
  }
  for (const a of out.actions.released) if (playing) padRelease(a);
  if (!out.connected) {
    if (g.padSprintHeld) {
      g.input.release('sprint');
      g.padSprintHeld = false;
    }
    g.padSprint = false;
    g.input.setAnalog(0, 0);
    return;
  }
  if (padTakesOver(out, g.lastInput)) {
    g.padActive = true;
    g.lastInput = 'pad';
  } else if (g.lastInput === 'touch') {
    // a finger is playing: this pad's sticks steer nothing until one of its buttons is pressed
    g.padActive = false;
    if (g.padSprintHeld) g.input.release('sprint');
    g.padSprintHeld = g.padSprint = false;
    g.input.setAnalog(0, 0);
    return;
  }
  if (g.capturePad) {
    if (out.pressed.length) {
      const r = applyPadRebind(settings.padBindings, g.capturePad.action, out.pressed[0]);
      if (r.ok) {
        g.capturePad = null;
        commitPadBindings(
          r.bindings,
          r.displaced.length
            ? padGlyph(out.pressed[0], g.pad.family) + ' taken from: ' + r.displaced.join(', ') + '.'
            : padGlyph(out.pressed[0], g.pad.family) + ' assigned.',
        );
      } else cancelPadCapture(r.reason + '.');
    }
    return;
  }
  if (g.mode === 'photo') {
    const v = (i) => gp?.buttons?.[i]?.value ?? 0;
    g.photo.pad = { side: out.move[0], fwd: out.move[1], up: v(7) - v(6) };
    g.photo.cam.look(-out.look[0], -out.look[1]);
    if (out.pressed.includes('Pad12')) g.photo.cam.zoom(2);
    if (out.pressed.includes('Pad13')) g.photo.cam.zoom(-2);
    if (out.pressed.includes('Pad2')) peel();
    if (out.pressed.includes('Pad0')) takePhoto();
    else if (out.pressed.includes('Pad1')) closePhoto();
    return;
  }
  if (!playing) {
    g.input.setAnalog(0, 0);
    padMenu(out, dt);
    return;
  }
  // the wheel owns the triggers while it is open
  for (const a of out.actions.pressed) if (!(g.wheel.open && (a === 'fire' || a === 'aim' || a === 'melee'))) padPress(a);
  g.input.setAnalog(out.move[0], out.move[1]);
  if (g.wheel.open) g.wheel.stick(out.stick[0], out.stick[1]);
  else if (out.look[0] || out.look[1]) {
    g.input.addYaw(out.look[0]);
    g.input.addPitch(out.look[1]);
  }
  const moving = Math.hypot(out.move[0], out.move[1]) > 0.25;
  if (g.padSprint) {
    if (moving) g.padSprintEngaged = true;
    else if (g.padSprintEngaged) g.padSprint = false;
  } // armed by the click, kept while the stick is still neutral, ended by letting go of it after it has been pushed
  const wantSprint = g.padSprint && moving;
  if (wantSprint && !g.padSprintHeld) {
    g.input.press('sprint');
    g.padSprintHeld = true;
  } else if (!wantSprint && g.padSprintHeld) {
    g.input.release('sprint');
    g.padSprintHeld = false;
  }
}
let lastRumble = 0;
function rumbleEvents(ev) {
  if (!g.padActive || !settings.gamepad.vibration || !g.gp?.vibrationActuator) return;
  for (const e of ev) {
    const r = rumbleFor(e);
    if (!r) continue;
    const t = performance.now();
    if (r.ms < 60 && t - lastRumble < 70) continue;
    lastRumble = t;
    try {
      g.gp.vibrationActuator.playEffect('dual-rumble', { startDelay: 0, duration: r.ms, weakMagnitude: r.weak, strongMagnitude: r.strong });
    } catch {
      /* not every pad can */
    }
  }
}

// ---- frame loop --------------------------------------------------------------
/*
 * a throw anywhere in a frame (errorlog.js guardedFrame): log it, put the game back on the title and say so plainly. A save that broke the game
 * within its first three seconds of play is set aside, so Continue does not load it again.
 */
function crash(e, n) {
  console.error(e);
  const report = makeReport(e, {
    mode: g.mode,
    map: g.mapId,
    tick: g.world?.tick,
    difficulty: g.difficulty,
    seed: g.seed,
    repeats: n,
    slot: g.loadedSlot ?? '',
  });
  const list = appendReport(loadErrors(storage), report);
  saveErrors(storage, list);
  if (settings.playLog) {
    g.playlog = addCrash(g.playlog, report);
    saveLog(storage, g.playlog);
  }
  const aside = quarantineLoaded();
  try {
    g.input.releaseAll();
    document.exitPointerLock?.();
    cancelWheel();
  } catch {
    /* best effort */
  }
  g.mode = 'title';
  g.world = null;
  try {
    g.view?.dispose();
  } catch {
    /* best effort */
  }
  g.view = null;
  ui.showCrash({ message: report.message, text: reportText(list.slice(-1)), halted: n >= 3, aside });
}
/**
 * the save this session was loaded from, if it broke the game before it had proved itself (about three seconds of play): set aside as `<slot>.bad`
 * and cleared, so the older one is used next
 */
function quarantineLoaded() {
  const slot = g.loadedSlot;
  if (!slot || (g.sinceLoad ?? 0) >= 180) return '';
  g.loadedSlot = null;
  try {
    return store.quarantine(slot) ? slot : '';
  } catch {
    return '';
  }
}
function frameBody(now) {
  const raw = (now - g.last) / 1000,
    dt = Math.min(0.1, raw);
  g.last = now;
  if (curtain(now)) return;
  lookAhead();
  stepTitle(raw);
  // dt is clamped for the simulation's sake; the RECORDED frame time is not (a hitch must be visible in the stats)
  g.frameTimes.push(raw * 1000);
  if (g.frameTimes.length > 900) g.frameTimes.shift();
  if (g.mode === 'playing') g.hist.add(raw * 1000);
  if (g.mode === 'playing' && g.view && settings.autoQuality !== false) {
    if (g.governor.sample(raw * 1000, raw)) resize();
    const fx = g.governor.takeFx();
    if (fx != null) g.view.setEffects(fx);
  } else g.governor.forget(); // only frames of real play count
  pollPad(dt);
  pollTouch();
  let alpha = 0;
  if (g.mode === 'playing') {
    if (g.wheel.tick(now)) g.input.release('fire'); // the wheel opened (the last-weapon key has been held): stop shooting
    const open = g.wheel.open,
      target = open ? timeScaleFor(g.difficulty, settings.wheelSlow) : 1;
    // Easy: frozen, Normal: 15%, Hard: 5% (owner decision D7); the clock the simulation is fed, never the simulation
    g.timeScale = easeScale(g.timeScale, target, raw);
    if (open !== g.wheelMuffled) {
      g.wheelMuffled = open;
      audio.setMuffled(open);
    }
    // (g.devScale: the range's slow motion, F8: the real game, the real renderer, slowed, to watch a swing)
    alpha = g.manual ? 1 : g.loop.advance(dt * g.timeScale * (g.devScale ?? 1)).alpha;
  } // g.manual: the dev test hook owns the clock
  else if (g.mode === 'dying') {
    g.timer -= dt;
    if (g.timer <= 0) {
      logAttempt('dead');
      g.mode = 'dead';
      ui.show('dead', { canLoad: hasQuick(), canCheck: !!checkpointSave(), deathLine: deathLine(statsCard()) });
    }
  } else if (g.mode === 'ending') {
    g.timer -= dt;
    if (g.timer <= 0 && MAPS[g.mapId].training) {
      settings.trainingDone = true;
      saveSettings(storage, settings);
      const then = g.afterTraining;
      g.afterTraining = null;
      quitToTitle();
      if (then) ui.h.newGame(then, { skipOffer: true, fresh: true });
    } else if (g.timer <= 0 && (MAPS[g.mapId].range || MAPS[g.mapId].dev)) {
      const de = MAPS[g.mapId].devEnding;
      if (de && ENDINGS[de.ending] && g.world.endStats?.dest === de.dest) startEpilogue({ campaign: de.ending, ...ENDINGS[de.ending], dev: true });
      else quitToTitle();
    } // the dev range has no scoring, salvage or next map: its exit just goes back to the title
    else if (g.timer <= 0 && finaleHolds(dt)) {
      /* a campaign's last transmission is still being said: it finishes before the epilogue (round 1, Codex 4) */
    } else if (g.timer <= 0) {
      bankLevel();
      const ending = g.replay ? null : endingFor(CAMPAIGN, g.mapId, g.world.endStats?.dest);
      if (ending) {
        g.profile = keepForAgain(g.profile, nextCarry());
        saveProfile(storage, g.profile);
      } // a campaign's last map: the epilogue first
      if (ending) startEpilogue(ending);
      else {
        g.mode = 'complete';
        ui.show('complete', completeData());
      }
    }
  } else if (g.mode === 'epilogue' && g.ending) {
    g.ending.seq = stepSequence(g.ending.seq, g.ending.def.cards, dt);
    syncEpilogue();
  } else if (g.mode === 'title' && ui.screen === 'credits') stepCredits(raw > 0.25 ? 0 : dt);
  else if (g.mode === 'photo') g.view.setCinematic(g.photo.cam.step(Math.min(raw, 0.05), g.photo.pad));
  else if (g.mode === 'cinematic') {
    if (!g.manual) stepCinematic(raw > 0.25 ? 0 : dt);
    // (g.manual: the dev test hook owns the clock) // (a long hitch, a background tab: the scene waits, it does not leap)
  }
  audio.update(g.mode === 'playing' || g.mode === 'dying' || g.mode === 'cinematic' ? g.world : null, dt, MAPS[g.mapId]);
  const showMap = g.world && ((g.mapOpen && (g.mode === 'playing' || g.mode === 'dying')) || (ui.screen === 'journal' && g.journalTab === 'map'));
  mapCanvas.classList.toggle('hidden', !showMap);
  if (showMap) {
    const mdl = automapModel(g.world);
    mdl.keyMarks = [...keyMarks(g.world, g.keysAsked), ...ringsOf(g.world, g.finds)];
    mdl.marks = mapMarks.update(g.world);
    if (ui.screen === 'journal' && g.journalPins?.length) mdl.pins = g.journalPins;
    drawAutomap(mapCanvas, mdl);
  }
  {
    const mm = settings.minimap ?? 'small';
    miniCanvas.classList.toggle('hidden', !!showMap || !!way(g.world) || g.mode === 'cinematic' || g.mode === 'photo');
    if (!showMap && g.world && g.mode === 'playing' && mm !== 'off' && !way(g.world)) {
      if (!g.miniModel || g.miniN++ % MINIMAP.every === 0) {
        g.miniModel = automapModel(g.world);
        g.miniModel.keyMarks = [...keyMarks(g.world, g.keysAsked), ...ringsOf(g.world, g.finds)];
        g.miniModel.marks = mapMarks.update(g.world);
        g.miniModel.near = nearbyCells(g.world.map, g.world.player);
        g.miniModel.target = objectiveTarget(g.miniModel);
        drawMinimap(miniCanvas, g.miniModel, mm);
      }
    } else g.miniModel = null;
  } // the corner map, redrawn every few frames from the same model as the big one
  if (g.view && g.world) {
    g.view.render(
      g.world,
      g.mode === 'playing' ? alpha : 1,
      g.mode === 'photo' ? 0 : dt,
      g.mode === 'playing' && !g.manual ? g.input.pendingLook(alpha) : null,
    );
    if (g.view.decor?.said.length) audio.handleEvents(g.view.decor.heard()); // a lamp, a shelf: what only the picture knows has broken
    ui.hud(g.world, g.mode !== 'title' && g.mode !== 'cinematic' && g.mode !== 'photo');
    ui.captions(settings.captions && g.mode === 'playing' ? g.captions.lines(g.world.time) : []);
  } else {
    ui.hud(null, false);
    ui.captions([]);
  }
  updateWheelUI();
  ui.useHint(g.mode === 'playing' && g.world ? doorPrompt(g.world) : '');
  rangePanel();
}
/* * the weapons range's readout: shown only while a range map is being played */
function rangePanel() {
  const w = g.world,
    on = !!(w && w.map.range && !w.map.training && g.mode === 'playing' && rangeEl);
  rangeEl?.classList.toggle('hidden', !on);
  if (!on) return;
  rangeMeter.update(w);
  rangeEl.textContent = rangeMeter.lines(w).join('\n') + `\nTIME ${Math.round((g.devScale ?? 1) * 100)}%   (F8: 100 / 50 / 25 / 10)`;
}
/**
 * what pressing Use would do right now, as text ('' = nothing): a closed door says how to open it, a locked one says what it needs. A secret one can
 * see (`hand`, cracks.js) says what the hand does; a panel in a wall never advertises itself.
 */
function doorPrompt(w) {
  const t = useTarget(w);
  if (t?.lamp !== undefined) return `[${useName()}] light the lamp`;
  if (handAt(w, t)) return `[${useName()}] ${handAt(w, t)}`;
  if (t?.mirrorId) return `[${useName()}] turn the mirror`;
  if (t?.chimeProp)
    // a chime or the tree
    return `[${useName()}] ${t.chimeProp.kind === 'chime' ? 'strike the chime' : 'hear the tree'}`;
  if (t?.interlock && t.target === 0 && t.open <= 0.05 && lockBusy(w, t))
    return t.want ? 'The airlock is cycling: it opens by itself' : `[${useName()}] the airlock is cycling: it opens by itself when the air has settled`;
  if (t?.breath && !t.secret) return t.open > 0.05 ? '' : 'It opens when the ship breathes in';
  if (t?.soundlock && !t.secret && t.target !== 1 && t.open <= 0.05 && w.noise && w.time - w.noise.t < t.soundlock.quiet)
    return 'The lock is listening: be quiet';
  if (!t || t.secret || t.target === 1 || t.open > 0.05) return '';
  if (t.key && !w.player.keys.includes(t.key))
    return lockedPrompt(
      t.key,
      keyMarks(w, g.keysAsked).some((m) => m.key === t.key),
    );
  return `[${useName()}] open`;
}
fetchPaintings();
resize();
ui.show('title', { canContinue: canContinue(), note: settingsNotes.join(' ') });
// the next frame is scheduled BEFORE the body runs: no throw can end the page loop (errorlog.js)
const frame = guardedFrame({ body: frameBody, schedule: (f) => requestAnimationFrame(f), onCrash: crash }).frame;
requestAnimationFrame(frame);

if (import.meta.env.DEV) {
  // dev-only title-screen level picker (index.html #dev-levels): any map, any difficulty, no need to play Episode 1 first
  const box = document.getElementById('dev-levels'),
    sel = document.getElementById('dev-map'),
    diff = document.getElementById('dev-diff'),
    go = document.getElementById('dev-go');
  if (box && sel && diff && go) {
    devMapsReady.then(() => {
      sel.innerHTML = Object.keys(MAPS)
        .sort((a, b) => (MAPS[b].range ? 1 : 0) - (MAPS[a].range ? 1 : 0) || a.localeCompare(b))
        .map((id) => `<option value="${id}">${id} ${MAPS[id].name ?? ''}</option>`)
        .join('');
      box.classList.remove('hidden');
    }); // the range first
    go.onclick = () => {
      g.progress = sanitizeProgress({ salvage: Number(document.getElementById('dev-salvage')?.value) || 0 });
      begin(
        () => startLevel({ mapId: sel.value, difficulty: diff.value, seed: 1 + Math.floor(Math.random() * 1e6) }),
        () => sel.value,
      )();
    }; // a dev run starts with the salvage typed in the box (to try the Locker without playing ten maps)
  }
}
if (import.meta.env.DEV)
  addEventListener('keydown', (e) => {
    if (e.code === 'F8' && g.world?.map.range) {
      e.preventDefault();
      const steps = [1, 0.5, 0.25, 0.1],
        i = steps.indexOf(g.devScale ?? 1);
      g.devScale = steps[(i + 1) % steps.length];
    }
  }); // the range's slow motion: watch a swing at a tenth of its speed in the real game
if (import.meta.env.DEV)
  Promise.all([import('./testhook.js'), paint.all()]).then(([m]) =>
    m.installTestHook({
      lookAhead,
      curtain,
      g,
      MAPS,
      audio,
      store,
      startLevel,
      stepOnce,
      pause,
      resume,
      quickSave,
      quickLoad,
      renderer,
      ui,
      TICK,
      startEpilogue,
      epiloguePress,
      epilogueSkip,
      syncEpilogue,
      finishEpilogue,
      openRecord,
      closeRecord,
      startCinematic,
      stepCinematic,
      skipCinematic,
      openStats,
      closeStats,
      quitToTitle,
    }),
  );
