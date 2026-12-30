// DOM UI: HUD, toasts and modal screens (title, pause, death, intermission). Pure presentation; game logic lives in main.js/engine.
import { SOON, linksHtml, soonHtml } from './release.js';
import { CHALLENGES } from './profile.js';
import { ofText } from './totals.js';
import { pauseInfoHtml, pauseWhereHtml } from './pauseinfo.js';
import { SAVED_LINE, notSavedLine, savedPageHtml, savedWhereHtml } from './savepoint.js';
import { missedHtml, resultRows, rowsHtml } from './stats/page.js';
import { gunShape } from './wheel.js';
import { withKeys } from './hints.js';
import { objectiveShown } from './objectivetext.js';
import { KEYS, PLAYER, AMMO_MAX, WEAPONS, SLOT_KEYS, MELEE_ORDER, ENEMIES, AMMO_LOADS, DIFFICULTY as DIFFS } from '../engine/defs.js';
import { killsShown } from '../engine/castoff.js';
import { allFoes } from '../engine/podbell.js';
import { activeLoad, loadsOf } from '../engine/ammoloads.js';
import { modMarks } from '../engine/mods.js';
import { gravTarget } from '../engine/gravity.js';
import { noiseHud } from '../engine/noisetell.js';

/* * the pixel-size setting in words (the world is drawn this many pixels wide and enlarged to the screen) */
const PIXEL_LABEL = {
  320: '320: very chunky (fastest)',
  400: '400: chunkier',
  480: '480: chunky pixels',
  640: '640: finer',
  800: '800: finer still',
  960: '960: sharp pixels (default)',
};
const AMMO_LABEL = { flare: 'Flares', shell: 'Shells', rivet: 'Rivets', bolt: 'Bolts', cell: 'Cells', round: 'Rounds', rocket: 'Rockets' };
// the pickup's outline beside its count (outside review 2026-11-27): shells stand (three posts), flares lie (one flat bar), so the box you run at matches the HUD
const AMMO_GLYPH = { shell: '▌▌▌ ', flare: '▬ ' };
/** how long the HUD names a new line in the Log before it steps aside (the count stays for the Journal) */
export const UNREAD_SHOW_MS = 8000;
/** the HUD in a quiet moment (hud.css): how long the guns stay after a change (ms), how long the goal hangs there (s of play), and how often it is hung out again */
export const QUIET = Object.freeze({ guns: 2600, goal: 12, again: 100, back: 7, letter: 22 });
/** is the goal on the screen `t` seconds after it was given: when it is new, and for a moment every hundred seconds for whoever has lost the thread */
export const goalShown = (t) => t < QUIET.goal || (t - QUIET.goal) % QUIET.again > QUIET.again - QUIET.back;
/* * what the later weapons say when they are picked up (the older ones are in TOASTS below) */
import { describeNext, RANK, TRACKS, modRows, gunRows, ammoCap } from '../engine/progress.js';
import { CLIPS, clipOf, clipSize } from '../engine/clips.js';
import { RESOLUTIONS, fovLabel } from './settings.js';
import { copy as obsCopy, smallPrint } from './observatory.js';
import { letter } from './hand.js';
import { stampHtml, STAMP_AT } from './stamp.js';
import { ACTION_LABELS, SLOTS, prettyCode, legendText } from './bindings.js';
import { PAD_ACTIONS, padGlyph } from './gamepad.js';
import { ACTIONS } from '../engine/input.js';
import { CommsQueue } from './commsqueue.js';
/**
 * text that is written into the page as HTML goes through this (FREEZE F6, round 1, Grok 6: the arrival card, the tally and the pickup card
 * interpolated map text raw; no shipped line has markup, so nothing changes today, and a future one cannot break a card)
 */
export const escHtml = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
import { difficultyNote } from './difficulty.js';
import { SURVEY } from './playlog.js';
import { creditsLines, lineHeightOf } from './credits.js';
import { pickupToast, pickupCard, cardIcon, pushToast, toastLabel, TOAST } from './toasts.js';
import { crosshairCss } from './crosshair.js';

const $ = (id) => document.getElementById(id);
const fmtLong = (s) => `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/** what the steel door is short of: its empty slots, by the rooms their papers are in */
export const formsLeft = ({ missing, where }) =>
  missing.length === 1 && where
    ? `One form short. It is ${where}: marked on your map.`
    : missing.length > 3
      ? `It wants ${missing.length} more forms. They are marked on your map.`
      : `It wants ${missing.length === 1 ? 'one more form' : missing.length + ' more forms'}: ${missing.join(', ').toLowerCase()}. Marked on your map.`;
const TOASTS = {
  pickup: (e) => pickupToast(e.kind), // amounts come from PICKUPS (toasts.js)
  door_unsold: () => 'Not sold yet. The hand must come round.',
  switch_need: (e, ui) => `It needs: ${e.missing.map((k) => (ui.keyLabels[k] ?? KEYS[k].name).toLowerCase()).join(', ')}.`,
  // (the card of toasts.js shows the details; this is only the fallback when the page has no card element)
  weapon_pickup: (e) => pickupCard(e.kind)?.title ?? 'Weapon',
};

/** an old iron key, bow up */
const KEY_SVG =
  '<svg viewBox="0 0 22 40"><path fill="var(--kc)" stroke="#0b0d12" stroke-width="1.5" fill-rule="evenodd" d="M11 1a9 9 0 0 1 3 17.5V38H8V18.500A9 9 0 0 1 11 1zM11 6a4 4 0 1 0 0 8a4 4 0 1 0 0-8zM14 27h6v4h-6zM14 33h4.500v4H14z"/></svg>';

export class UI {
  constructor(handlers) {
    this.h = handlers;
    this.screen = null;
    this.toastQueue = [];
    this.comq = new CommsQueue();
    this.shownAt = 0;
    this._useHint = null;
    this.keyLabels = {};
    $('btn-easy').onclick = () => this.h.newGame('easy');
    $('btn-normal').onclick = () => this.h.newGame('normal');
    $('btn-hard').onclick = () => this.h.newGame('hard');
    {
      const note = $('difficulty-note');
      // every answer lies in the same place, one of them seen: the place is as tall as the longest, so nothing under it moves while a hand goes over the words
      const KEYS = [null, 'easy', 'normal', 'hard'];
      note.innerHTML = KEYS.map((k) => `<p>${difficultyNote(k)}</p>`).join('');
      const say = (k) => [...(note.children ?? [])].forEach((p, i) => p.classList.toggle('on', KEYS[i] === k));
      say(null); // what a difficulty changes, in the game's own numbers
      for (const k of ['easy', 'normal', 'hard']) {
        const b = $('btn-' + k),
          on = () => (say(k), this.h.bellSway?.()); // (and the bell in the harbour behind it moves on its beam)
        b.onmouseenter = on;
        b.onfocus = on;
        b.onmouseleave = () => say(null);
        b.onblur = () => say(null);
      }
    }
    for (const el of document.querySelectorAll('.hand')) letter(el, el.textContent);
    this.menu = 'main';
    $('btn-play').onclick = () => this.titleMenu('play');
    $('btn-extras').onclick = () => this.titleMenu('extras');
    for (const b of document.querySelectorAll('#screen-title .back')) b.onclick = () => this.titleMenu('main');
    for (const [id, name] of [
      ['btn-settings-title', 'settings'],
      ['btn-settings', 'settings'],
      ['btn-licences-title', 'licences'],
      ['btn-licences', 'licences'],
    ])
      $(id).onclick = () => this.h.openPage(name);
    for (const name of ['settings', 'licences']) $(`btn-${name}-back`).onclick = () => this.h.closePage();
    $('btn-continue').onclick = () => this.h.continueGame();
    $('btn-crash-title').onclick = () => this.h.crashToTitle();
    $('btn-crash-copy').onclick = () => this.copyCrash();
    for (const k of ['map', 'objectives', 'log', 'items', 'bestiary']) $('btn-journal-' + k).onclick = () => this.h.journalTab(k);
    $('btn-journal-close').onclick = () => this.h.resume();
    $('btn-journal-record').onclick = () => this.h.openRecord('pause');
    $('btn-resume').onclick = () => this.h.resume();
    $('btn-photo').onclick = () => this.h.photo();
    $('btn-pause-journal').onclick = () => this.h.pauseJournal();
    $('btn-save').onclick = () => this.h.quickSave();
    $('btn-load').onclick = () => this.h.quickLoad();
    $('btn-reset-keys').onclick = () => this.h.resetBindings();
    $('btn-restart').onclick = () => this.h.restartLevel();
    $('btn-quit').onclick = () => this.h.quitToTitle();
    $('btn-retry').onclick = () => this.h.restartLevel();
    $('btn-dead-load').onclick = () => this.h.quickLoad();
    $('btn-next').onclick = () => this.h.nextLevel();
    $('btn-savepoint').onclick = () => this.h.savePoint();
    $('btn-saved-quit').onclick = () => this.h.quitToTitle();
    $('btn-saved-next').onclick = () => this.h.nextLevel();
    $('btn-saved-retry').onclick = () => this.h.savePoint();
    $('btn-saved-back').onclick = () => this.h.savedBack();
    $('record-list').onclick = (e) => {
      const b = e.target?.closest?.('button[data-scene]');
      if (b) this.h.replayScene(b.dataset.scene);
    };
    $('btn-stats').onclick = () => this.h.openStats('pause');
    $('btn-stats-title').onclick = () => this.h.openStats('title');
    $('btn-stats-close').onclick = () => this.h.closeStats(); // the stats database's screen
    $('btn-stats-pt').onclick = () => this.h.statsScope('pt');
    $('btn-stats-life').onclick = () => this.h.statsScope('life');
    $('btn-stats-export').onclick = () => this.h.statsExport();
    $('btn-stats-import').onclick = () => $('stats-file').click();
    $('stats-file').onchange = (e) => {
      const f = e.target.files?.[0];
      e.target.value = '';
      if (f) this.h.statsImport(f);
    };
    const list = (id, lines) => ($(id).innerHTML = lines.map((t) => `<li>${t}</li>`).join(''));
    $('terms-head').textContent = obsCopy.termsHead;
    list('terms-list', obsCopy.terms);
    $('terms-headline').textContent = obsCopy.headline;
    $('terms-lead').textContent = obsCopy.lead;
    list('terms-sent', obsCopy.sent);
    list('terms-never', obsCopy.never);
    $('terms-honest').textContent = obsCopy.honest;
    $('obs-setting-note').textContent = `${obsCopy.lead} "Terms and data" on the title lists every number.`;
    for (const id of ['set-observatory', 'terms-share']) $(id).onchange = (e) => this.h.obsShare(e.target.checked);
    $('btn-terms').onclick = () => this.h.openTerms();
    $('btn-terms-back').onclick = () => this.h.closeTerms();
    $('btn-record').onclick = () => this.h.openRecord('pause');
    $('btn-record-title').onclick = () => this.h.openRecord('title');
    $('btn-credits-title').onclick = () => this.h.openCredits();
    $('btn-training').onclick = () => this.h.training();
    $('btn-maps').onclick = () => this.h.openMaps();
    for (const el of document.querySelectorAll('.links')) el.innerHTML = linksHtml();
    $('btn-again').onclick = () => this.h.playAgain();
    $('btn-maps-back').onclick = () => this.h.closeMaps();
    $('btn-dead-check').onclick = () => this.h.backToCheckpoint();
    $('set-checkpoints').onchange = (e) => this.h.setSetting('checkpoints', e.target.checked);
    for (const b of document.querySelectorAll('.set-tab-btn'))
      b.onclick = () => {
        for (const q of document.querySelectorAll('.set-tab-btn, .set-tab')) q.classList.toggle('on', q.dataset.tab === b.dataset.tab);
      };
    for (const b of document.querySelectorAll('.set-defaults')) b.onclick = () => this.h.resetTab(b.dataset.tab);
    $('btn-offer-train').onclick = () => {
      this.h.training(this._offerFor);
    };
    $('btn-fresh').onclick = () => this._fresh?.();
    $('btn-offer-skip').onclick = () => {
      this.h.newGame(this._offerFor, { skipOffer: true, fresh: true }); // (whoever has a game to lose was asked before this page)
    };
    $('set-blockhelp').onchange = (e) => this.h.setSetting('blockHelp', e.target.checked);
    $('set-ghost').onchange = (e) => this.h.setSetting('ghost', e.target.checked);
    $('set-hints').onchange = (e) => this.h.setSetting('hints', e.target.checked);
    $('set-firetoggle').onchange = (e) => this.h.setSetting('fireToggle', e.target.checked);
    $('set-guardtoggle').onchange = (e) => this.h.setSetting('guardToggle', e.target.checked);
    $('set-reduceflashes').onchange = (e) => this.h.setSetting('reduceFlashes', e.target.checked);
    $('set-palette').onchange = (e) => this.h.setSetting('palette', e.target.value);
    $('set-captionsize').onchange = (e) => this.h.setSetting('captionSize', e.target.value);
    $('set-captionplate').onchange = (e) => this.h.setSetting('captionPlate', e.target.checked);
    $('screen-credits').onclick = () => this.h.closeCredits();
    $('btn-record-close').onclick = () => this.h.closeRecord();
    $('screen-ending').onclick = () => this.h.epiloguePress();
    // a click anywhere goes on (the button is only a label for it); the mouse must not focus it, or Enter would press it twice
    $('btn-ending').onmousedown = (e) => e.preventDefault();
    $('locker').onclick = (e) => {
      const b = e.target.closest?.('button[data-track]');
      if (b && !b.disabled) this.h.buyUpgrade(b.dataset.track);
      const m = e.target.closest?.('button[data-mod]');
      if (m && !m.disabled) this.h.buyMod(m.dataset.mod);
      const u = e.target.closest?.('button[data-gun]');
      if (u && !u.disabled) this.h.buyGun(u.dataset.kind, u.dataset.gun);
    };
    $('set-sens').oninput = (e) => {
      this.h.setSetting('sensitivity', Number(e.target.value));
      $('set-sens-num').value = e.target.value;
    };
    $('set-sens-num').onchange = (e) => {
      const v = Math.min(4, Math.max(0.1, Number(e.target.value) || 1));
      this.h.setSetting('sensitivity', v);
      $('set-sens').value = v;
      e.target.value = v;
    };
    $('set-adssens').oninput = (e) => this.h.setSetting('adsSens', Number(e.target.value));
    $('set-mouseinvert').onchange = (e) => this.h.setSetting('mouseInvertY', e.target.checked);
    $('set-rawmouse').onchange = (e) => this.h.setSetting('rawMouse', e.target.checked);
    $('set-headbob').onchange = (e) => this.h.setSetting('headBob', e.target.value);
    $('set-hitmarks').onchange = (e) => this.h.setSetting('hitMarks', e.target.checked);
    $('set-gore').onchange = (e) => this.h.setSetting('gore', e.target.value);
    $('set-vol').oninput = (e) => this.h.setSetting('masterVolume', Number(e.target.value));
    $('set-sfx').oninput = (e) => this.h.setSetting('sfxVolume', Number(e.target.value));
    $('set-music').oninput = (e) => this.h.setSetting('musicVolume', Number(e.target.value));
    $('set-fov').oninput = (e) => {
      this.h.setSetting('fov', Number(e.target.value));
      this.showFov(Number(e.target.value));
    };
    $('set-bright').oninput = (e) => this.h.setSetting('brightness', Number(e.target.value));
    {
      const xh =
        (key, conv = (v) => v) =>
        (e) => {
          this.xh = { ...this.xh, [key]: conv(e.target.value) };
          this.h.setSetting('crosshair', this.xh);
        }; // / V2: the crosshair's style, size, colour and opacity (crosshair.js)
      $('set-xh-style').onchange = xh('style');
      $('set-xh-size').onchange = xh('size');
      $('set-xh-color').onchange = xh('color');
      $('set-xh-opacity').oninput = xh('opacity', Number);
    }
    $('set-res').innerHTML = RESOLUTIONS.map((r) => `<option value="${r}">${PIXEL_LABEL[r] ?? r + ' wide'}</option>`).join('');
    $('set-res').onchange = (e) => this.h.setSetting('internalWidth', Number(e.target.value));
    $('set-aimtoggle').onchange = (e) => this.h.setSetting('aimToggle', e.target.checked);
    $('set-sprinttoggle').onchange = (e) => this.h.setSetting('sprintToggle', e.target.checked);
    $('set-crouchtoggle').onchange = (e) => this.h.setSetting('crouchToggle', e.target.checked);
    $('set-wheelslow').onchange = (e) => this.h.setSetting('wheelSlow', e.target.checked);
    $('set-autoreload').onchange = (e) => this.h.setSetting('autoReload', e.target.checked);
    $('set-wheeltoggle').onchange = (e) => this.h.setSetting('wheelToggle', e.target.checked);
    $('set-playlog').onchange = (e) => this.h.setSetting('playLog', e.target.checked);
    $('btn-playlog-export').onclick = () => this.h.playlogExport();
    $('btn-playlog-copy').onclick = () => this.h.playlogCopy();
    $('btn-playlog-clear').onclick = () => this.h.playlogClear();
    this.buildSurvey();
    $('set-autoquality').onchange = (e) => this.h.setSetting('autoQuality', e.target.checked);
    $('set-textsize').onchange = (e) => this.h.setSetting('textSize', e.target.value);
    $('set-reducedmotion').onchange = (e) => this.h.setSetting('reducedMotion', e.target.checked);
    $('set-captions').onchange = (e) => this.h.setSetting('captions', e.target.checked);
    $('set-journalpause').onchange = (e) => this.h.setSetting('journalPause', e.target.checked);
    $('set-minimap').onchange = (e) => this.h.setSetting('minimap', e.target.value);
    $('set-cinematics').onchange = (e) => this.h.setSetting('cinematics', e.target.value);
    $('set-pad').onchange = (e) => this.h.setPadSetting('enabled', e.target.checked);
    $('set-padlook').oninput = (e) => this.h.setPadSetting('lookRate', Number(e.target.value));
    $('set-paddz').oninput = (e) => this.h.setPadSetting('deadzone', Number(e.target.value));
    $('set-padinvert').onchange = (e) => this.h.setPadSetting('invertY', e.target.checked);
    $('set-padassist').oninput = (e) => this.h.setPadSetting('assist', Number(e.target.value));
    $('set-padvib').onchange = (e) => this.h.setPadSetting('vibration', e.target.checked);
    $('set-padglyph').onchange = (e) => this.h.setPadSetting('glyphs', e.target.value);
    $('btn-reset-pad').onclick = () => this.h.resetPadBindings();
    // the touch controls (touch.js): one object setting, written whole
    const touchSet = (k, v) => {
      this.tch = { ...(this.tch ?? {}), [k]: v };
      this.h.setSetting('touch', this.tch);
    };
    $('set-touchui').onchange = (e) => touchSet('ui', e.target.value);
    $('set-touchsize').oninput = (e) => touchSet('size', Number(e.target.value));
    $('set-touchopacity').oninput = (e) => touchSet('opacity', Number(e.target.value));
    $('set-touchlook').oninput = (e) => touchSet('lookSens', Number(e.target.value));
    $('set-touchinvert').onchange = (e) => touchSet('invertY', e.target.checked);
    $('set-touchhand').onchange = (e) => touchSet('leftHanded', e.target.checked);
    $('set-outline').onchange = (e) => this.h.setSetting('outline', e.target.checked);
    $('set-paint').onchange = (e) => this.h.setSetting('paint', e.target.checked);
  }
  /** the crosshair's look from the player's settings (crosshair.js): `data-style` and three CSS variables on #cross; index.html does the drawing */
  applyCrosshair(ch) {
    const el = $('cross');
    if (!el) return;
    const { style, vars } = crosshairCss(ch);
    el.dataset.style = style;
    for (const [k, v] of Object.entries(vars)) {
      if (el.style.setProperty) el.style.setProperty(k, v);
      else el.style[k] = v;
    }
  }
  syncCrosshair(ch) {
    this.xh = { ...ch };
    $('set-xh-style').value = this.xh.style;
    $('set-xh-size').value = this.xh.size;
    $('set-xh-color').value = this.xh.color;
    $('set-xh-opacity').value = this.xh.opacity;
    this.applyCrosshair(this.xh);
  }
  /*
   * the Journal: Map is the automap the page draws behind it; Objectives, Log, Items and Bestiary are text pages built from pure models (journal.js,
   * bestiary.js). Every text is escaped.
   */
  journalOpen({ log, objectives = { current: null, done: [] }, items = null, bestiary = null, mapName, tab }) {
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    $('card').classList.add('hidden'); // the arrival card is not left ghosted behind the dimmed Journal (seen in the probe's still)
    $('journal-title').textContent = mapName ?? '';
    $('journal-new').textContent = log.newCount ? `(${log.newCount} new)` : '';
    // the Log by LEVEL: this level first (what was said on this attempt, newest first, each with the time into the level, a place in words and the
    // number of its pin on the Map page), then every earlier level the Record holds, the most recent first
    const rec = (e) =>
      `<div class="rec${e.document ? ' doc' : ''}${e.isNew ? ' new' : ''}"><b>${e.n ? `<i class="pin">${e.n}</i>` : ''}${esc(e.speaker || 'unsigned')}</b>${e.when ? `<small class="meta">${esc(e.when)} into the level${e.where ? ' · ' + esc(e.where) : ''}</small>` : ''}<p>${esc(e.text)}</p></div>`;
    $('journal-list').innerHTML =
      `<h3 class="lvl">${esc(mapName ?? '')} <small>this level</small></h3>` +
      (log.entries.length ? log.entries.map(rec).join('') : '<div id="journal-empty">Nothing said on this level yet.</div>') +
      ((log.levels ?? []).length
        ? log.levels
            .map(
              (l) =>
                `<details class="lvlbox"><summary>${esc(l.name)} <small>${l.entries.length} said</small></summary>${l.entries.map(rec).join('')}</details>`,
            )
            .join('')
        : log.earlier
          ? `<div id="journal-empty">${log.earlier} more from earlier levels are in the Record.</div>`
          : '');
    $('journal-objectives').innerHTML =
      `<h3>Now</h3>${objectives.current ? `<div class="goal">${esc(objectives.current)}</div>` : '<div class="gap">No objective yet.</div>'}` +
      (objectives.done.length ? `<h3>Earlier on this map</h3>${objectives.done.map((t) => `<div class="goal done">${esc(t)}</div>`).join('')}` : '');
    if (items) {
      // what you carry and how to use it, then what you picked up on this level and when
      const W = items.weapons
        .map(
          (w) =>
            `<div class="item"><div class="row"><b>${esc(w.key || '-')}</b><span>${esc(w.name)}${w.role ? ` <small class="role">${esc(w.role)}</small>` : ''}</span>${w.ammo ? `<small>${w.ammo.have} / ${w.ammo.cap} ${esc(w.ammo.type)}</small>` : ''}</div><p>${esc(w.use || w.line)}</p><small class="meta">${w.from ? 'Picked up at ' + esc(w.from.when) + ' · ' + esc(w.from.where) : 'Carried from before'}</small></div>`,
        )
        .join('');
      const K = items.keys.length
        ? items.keys
            .map(
              (k) =>
                `<div class="item"><div class="row"><span><i class="swatch" style="background:${/^#[0-9a-f]{3,8}$/i.test(k.color) ? k.color : '#c9a44c'}"></i>${esc(k.name)}</span></div>${k.use ? `<p>${esc(k.use)}</p>` : ''}</div>`,
            )
            .join('')
        : '<div class="gap">No keys.</div>';
      const U = items.upgrades.map((u) => `<div class="row"><span>${esc(u.name)}</span><small>tier ${u.tier} of ${u.max}</small></div>`).join('');
      const D = (items.ledger ?? []).length
        ? items.ledger
            .map(
              (r) =>
                `<div class="item${r.tier === 'minor' ? ' minor' : ''}"><div class="row"><b>${r.count > 1 ? r.count + '×' : '1'}</b><span>${esc(r.name)}</span><small>${r.count > 1 ? 'first ' : ''}${esc(r.first.when)} · ${esc(r.first.where)}${r.count > 1 ? ', last ' + esc(r.last.when) : ''}</small></div>${r.use ? `<p>${esc(r.use)}</p>` : ''}</div>`,
            )
            .join('')
        : '<div class="gap">Nothing picked up on this level yet.</div>';
      const A = `<div class="row"><span>${items.armor.value} of ${items.armor.cap}</span></div>`,
        O = items.lamp
          ? `<h3>Lantern</h3><div class="row"><span>${items.lamp.oil} of ${items.lamp.max} oil</span></div><p class="help">${esc(items.lamp.use)}</p>`
          : '';
      $('journal-items').innerHTML = `<h3>Weapons</h3>${W}<h3>Keys</h3>${K}<h3>Armour</h3>${A}${O}<h3>Picked up on this level</h3>${D}<h3>The Locker</h3>${U}`;
    }
    if (bestiary)
      $('journal-bestiary').innerHTML =
        (bestiary.entries.length
          ? bestiary.entries.map((b) => `<div class="beast"><b>${esc(b.name)} <small>${b.hp} hp</small></b><p>${esc(b.line)}</p></div>`).join('')
          : '<div class="gap">Nothing met yet.</div>') + (bestiary.unmet ? `<div class="gap">${bestiary.unmet} of ${bestiary.total} still to meet.</div>` : '');
    for (const id of ['journal-objectives', 'journal-log', 'journal-items', 'journal-bestiary']) $(id).scrollTop = 0;
    this.journalShowTab(tab);
  }
  journalShowTab(tab) {
    const tabs = ['map', 'objectives', 'log', 'items', 'bestiary'],
      t = tabs.includes(tab) ? tab : 'map';
    $('screen-journal').classList.toggle('map', t === 'map');
    for (const k of tabs) {
      $('btn-journal-' + k).classList.toggle('on', k === t);
      if (k !== 'map') $('journal-' + k).classList.toggle('hidden', k !== t);
    }
  }
  /** the corner map's mode (settings.minimap): the body says which, the stylesheet places it and moves the toast column under it */
  setMinimap(mode) {
    document.body.dataset.minimap = ['off', 'small', 'large'].includes(mode) ? mode : 'small';
  }
  /** the HUD's count of messages not yet read in the Journal (main.js keeps the number) */
  setUnread(n) {
    // the outside playtest of 2026-11-18: the badge never seemed to clear and sat beside the weapon bar for the whole level. A new line now shows it
    // for eight seconds and it steps aside; the count stays for the Journal's Log tab and the pause page, and opening the Journal clears it
    const more = n > (this.unread ?? 0);
    this.unread = n;
    $('hud-log-n').textContent = String(n);
    $('hud-log-key').textContent = this.h.keyOf?.('map') ?? 'Tab';
    clearTimeout(this.unreadTimer);
    $('hud-log').classList.toggle('hidden', !n || !more);
    if (n && more) this.unreadTimer = setTimeout(() => $('hud-log').classList.add('hidden'), UNREAD_SHOW_MS);
  }
  /** the crash screen (errorlog.js): over everything, plain words, the report text can be copied for a bug report */
  showCrash({ message, text, halted, aside }) {
    this.crashText = text;
    $('crash-text').textContent =
      (halted
        ? 'The game stopped itself because the same thing kept going wrong. Reload the page to start again.'
        : 'The game hit a problem and went back to the title. Your progress up to your last save is safe.') +
      (aside ? ` The "${aside}" save was set aside as damaged.` : '');
    $('crash-detail').textContent = message;
    $('btn-crash-title').classList.toggle('hidden', !!halted);
    $('btn-crash-copy').textContent = 'Copy the report';
    $('screen-crash').classList.remove('hidden');
  }
  hideCrash() {
    $('screen-crash').classList.add('hidden');
  }
  copyCrash() {
    const t = this.crashText ?? '';
    try {
      navigator.clipboard.writeText(t).then(
        () => {
          $('btn-crash-copy').textContent = 'Copied';
        },
        () => {
          $('crash-detail').textContent = t;
        },
      );
    } catch {
      $('crash-detail').textContent = t;
    }
  }
  showFov(v) {
    const a = (globalThis.innerWidth || 16) / (globalThis.innerHeight || 9);
    $('set-fov-val').textContent = fovLabel(v, a);
  }
  syncSettings(s) {
    const obsOn = !!this.h.obsEnabled?.();
    const sharing = !!this.h.obsSharing?.();
    $('set-observatory').checked = $('terms-share').checked = sharing;
    $('terms-data').classList.toggle('hidden', !obsOn);
    $('small-print-text').textContent = smallPrint(obsOn, sharing);
    $('btn-terms').textContent = obsOn ? 'Terms and data' : 'Terms';
    $('terms-title').textContent = obsOn ? obsCopy.title : obsCopy.termsHead;
    $('terms-head').classList.toggle('hidden', !obsOn);
    const row = $('set-observatory')?.closest?.('label'),
      note = $('obs-setting-note');
    if (row) row.style.display = obsOn ? '' : 'none';
    if (note) note.style.display = obsOn ? '' : 'none';
    $('set-playlog').checked = !!s.playLog;
    $('set-autoquality').checked = s.autoQuality !== false;
    $('set-textsize').value = s.textSize ?? 'normal';
    $('set-reducedmotion').checked = !!s.reducedMotion;
    $('set-captions').checked = !!s.captions;
    $('set-minimap').value = s.minimap ?? 'small';
    $('set-cinematics').value = s.cinematics ?? 'once';
    this.setMinimap(s.minimap);
    $('set-sens').value = s.sensitivity;
    $('set-sens-num').value = s.sensitivity;
    $('set-adssens').value = s.adsSens ?? 1;
    $('set-mouseinvert').checked = !!s.mouseInvertY;
    $('set-rawmouse').checked = s.rawMouse !== false;
    $('set-headbob').value = s.headBob ?? 'full';
    $('set-hitmarks').checked = s.hitMarks !== false;
    $('set-blockhelp').checked = s.blockHelp !== false;
    $('set-ghost').checked = s.ghost !== false;
    $('set-hints').checked = s.hints !== false;
    $('set-firetoggle').checked = !!s.fireToggle;
    $('set-guardtoggle').checked = !!s.guardToggle;
    $('set-reduceflashes').checked = !!s.reduceFlashes;
    $('set-palette').value = s.palette ?? 'standard';
    $('set-captionsize').value = s.captionSize ?? 'normal';
    $('set-captionplate').checked = s.captionPlate !== false;
    $('set-checkpoints').checked = s.checkpoints !== false;
    $('set-gore').value = s.gore ?? 'full';
    $('set-fov').value = s.fov;
    this.showFov(s.fov);
    $('set-bright').value = s.brightness;
    $('set-vol').value = s.masterVolume;
    $('set-sfx').value = s.sfxVolume;
    $('set-music').value = s.musicVolume;
    $('set-res').value = s.internalWidth;
    $('set-aimtoggle').checked = s.aimToggle;
    $('set-sprinttoggle').checked = s.sprintToggle;
    $('set-crouchtoggle').checked = s.crouchToggle;
    $('set-outline').checked = s.outline;
    $('set-paint').checked = s.paint;
    $('set-wheelslow').checked = s.wheelSlow;
    $('set-autoreload').checked = s.autoReload;
    $('set-wheeltoggle').checked = s.wheelToggle;
    $('set-journalpause').checked = s.journalPause;
    const G = s.gamepad;
    $('set-pad').checked = G.enabled;
    $('set-padlook').value = G.lookRate;
    $('set-paddz').value = G.deadzone;
    $('set-padinvert').checked = G.invertY;
    $('set-padassist').value = G.assist;
    $('set-padvib').checked = G.vibration;
    $('set-padglyph').value = G.glyphs;
    const T = (this.tch = { ...s.touch });
    $('set-touchui').value = T.ui;
    $('set-touchsize').value = T.size;
    $('set-touchopacity').value = T.opacity;
    $('set-touchlook').value = T.lookSens;
    $('set-touchinvert').checked = T.invertY;
    $('set-touchhand').checked = T.leftHanded;
  }
  /** interactive remap list: one row per action, two clickable slots each. `capturing` = {action, slot} highlights the slot awaiting a key. */
  syncBindings(b, capturing = null, note = '') {
    $('controls').innerHTML = ACTIONS.map(
      (a) =>
        `<div><b>${ACTION_LABELS[a] || a}</b><span>${Array.from({ length: SLOTS }, (_, i) => `<button class="bind${capturing && capturing.action === a && capturing.slot === i ? ' capturing' : ''}" data-a="${a}" data-i="${i}">${capturing && capturing.action === a && capturing.slot === i ? 'press a key…' : prettyCode(b[a]?.[i])}</button>`).join('')}</span></div>`,
    ).join('');
    for (const el of document.querySelectorAll('#controls button.bind')) el.onclick = () => this.h.beginRebind(el.dataset.a, Number(el.dataset.i));
    this.kbLegend = legendText(b);
    this.legends();
    $('bind-note').textContent = note;
  }
  /** the controls reminder under the title and the pause menu: the keyboard line, and the pad's line (in its own glyphs) while a pad is connected */
  legends(pad = this.padLegendText ?? '') {
    this.padLegendText = pad;
    $('legend-pause').textContent = pad ? this.kbLegend + '\n' + pad : this.kbLegend;
  }
  /** the controller's button list: one row per action, the pad's glyph on a button; `capturing` = the action waiting for a press */
  syncPadBindings(b, capturing = null, family = 'xbox', note = '') {
    $('padcontrols').innerHTML = PAD_ACTIONS.map(
      (a) =>
        `<div><b>${ACTION_LABELS[a] || a}</b><span><button class="bind${capturing === a ? ' capturing' : ''}" data-pa="${a}">${capturing === a ? 'press a button…' : b[a]?.[0] ? padGlyph(b[a][0], family) : '—'}</button></span></div>`,
    ).join('');
    for (const el of document.querySelectorAll('#padcontrols button.bind')) el.onclick = () => this.h.beginPadRebind(el.dataset.pa);
    $('pad-note').textContent = note;
  }
  /** the weapon wheel (an SVG string), or null to hide it; `note` says what the clock is doing */
  setWheel(svg, note = '') {
    const el = $('wheel');
    if (!svg) {
      el.classList.add('hidden');
      document.body.classList.remove('wheel-open');
      this._wheelSvg = null;
      return;
    }
    el.classList.remove('hidden');
    document.body.classList.add('wheel-open');
    if (svg + note !== this._wheelSvg) {
      el.innerHTML = svg + (note ? `<div class="wnote">${note}</div>` : '');
      this._wheelSvg = svg + note;
    }
  }
  /** the loading page on a slow line: how much of the level's paintings is here (0 to 1) */
  loaded(share) {
    $('loading-sub').textContent = share < 1 ? `Loading ${Math.floor(share * 100)}%` : 'Loading';
  }
  show(name, data = {}) {
    for (const el of document.querySelectorAll('.screen')) el.classList.add('hidden');
    this.screen = name;
    document.body.dataset.screen = name || '';
    this.shownAt = performance.now();
    if (!name || name === 'loading' || name === 'ending') this.menu = 'main'; // (whoever comes back to the title starts at its first list)
    if (!name) return;
    $('screen-' + name).classList.remove('hidden');
    if (name === 'terms') $('btn-terms-back').focus();
    if (name === 'loading') {
      $('loading-name').textContent = data.name ?? '';
      this.loaded(1);
    }
    if (name === 'title') {
      $('btn-continue').style.display = data.canContinue ? '' : 'none';
      const soon = data.canContinue ? this.h.continueSoon?.() : null;
      $('continue-where').textContent = soon || (data.canContinue && this.h.continueLabel?.()?.replace(/^Continue(: )?/, '')) || '';
      $('btn-continue').disabled = !!soon;
      this.titleMenu(this.menu, false);
      $('title-note').textContent = data.note || '';
      $('btn-again').style.display = this.h.canAgain?.() ? '' : 'none';
    }
    if (name === 'pause') {
      $('pause-note').textContent = data.note || '';
      $('btn-load').style.display = data.canLoad ? '' : 'none';
      const info = this.h.pauseInfo?.();
      $('pause-where').innerHTML = info ? pauseWhereHtml(info) : '';
      $('pause-info').innerHTML = info ? pauseInfoHtml(info) : '';
    }
    if (name === 'dead') {
      $('btn-dead-load').style.display = data.canLoad ? '' : 'none';
      $('btn-dead-check').style.display = data.canCheck ? '' : 'none';
      if ('deathLine' in data) $('dead-stats').textContent = data.deathLine ?? '';
    }
    if (name === 'complete') {
      this.strike(data);
      this.survey(!!data.survey, data.survey?.answers, data.survey?.note);
      $('stat-rows').innerHTML = rowsHtml(resultRows(data, RANK.time[0][0]));
      $('rank-line').innerHTML =
        stampHtml(data.rank) +
        `<span class="said">${data.replay ? (data.pay ? `<b>${data.pay}</b>` : '') : `<b>${data.gain > 0 ? `${data.gain}\u00a0salvage paid` : 'No new salvage'}</b>`}${data.record && data.record.rank !== data.rank ? `Your best here is ${data.record.rank}. ` : ''}${data.advice ? escHtml(data.advice) : ''}${data.race ? `<i class="race">${escHtml(data.race)}</i>` : ''}${data.marks?.length ? `<i class="won">${data.marks.map((m) => `<u class="mark on">${escHtml(m)}</u>`).join('')}</i>` : ''}</span>` +
        (data.lean ? `<span class="lean"><b>LEAN</b>${data.lean.items} supplies in all</span>` : '');
      const till = !data.replay || !!data.pay; // (a level played again without a campaign has no Locker to go to)
      $('locker-box').hidden = !till;
      if (till) this.locker(data.progress, data.lockerNote ?? '', data.mods ?? [], data.guns ?? []);
      letter($('complete-title'), data.mapName + ', cleared');
      $('complete-watch').textContent = DIFFS[data.difficulty]?.name ?? '';
      $('complete-outro').textContent = data.outro || '';
      $('complete-missed').innerHTML = missedHtml(data.missed);
      $('complete-end').textContent = data.campaignEnd && !data.hasNext ? 'That is the end of the game.' : '';
      $('complete-soon').classList.toggle('hidden', !data.soon);
      $('complete-soon').innerHTML = data.soon ? soonHtml(data.soon.name, data.soon.kept) : '';
      $('btn-next').textContent = data.hasNext ? 'Next: ' + data.nextName : 'Back to title';
      $('btn-savepoint').style.display = data.hasNext || data.carrySaveFailed ? '' : 'none';
      $('btn-savepoint').textContent = data.carrySaveFailed ? 'Retry save' : 'Save game';
      const saveNote = $('result-save-note');
      saveNote.hidden = !data.carrySaveFailed;
      saveNote.textContent = data.carrySaveFailed ? 'Progress could not be saved. If you leave, Continue uses your last save.' : '';
    }
    if (name === 'saved') this.savedOpen(data);
    if (name === 'ending') this.endingOpen(data.ending);
    if (name === 'record') this.recordOpen(data.view, data.counts, data.current, data.scenes ?? []);
    if (name === 'journal') this.journalOpen(data);
    if (name === 'credits') this.creditsOpen();
    if (name === 'stats') this.statsOpen(data);
  }
  /** the desk stamps the form as it is handed in: once for each watch kept, not again when something is bought or a save is come back from */
  strike(data) {
    const first = this._stamped !== data.stats;
    this._stamped = data.stats;
    $('screen-complete').classList.toggle('struck', first);
    if (!first) return;
    STAMP_AT.slice(0, data.lean ? 2 : 1).forEach((s) => setTimeout(() => this.screen === 'complete' && this.h.sound?.('ui_stamp'), s * 1000));
  }
  /* * the save screen between levels: `result` is what savepoint.js found when it read the save back */
  savedOpen({ result, nextName }) {
    const ok = result.ok;
    $('saved-title').textContent = ok ? 'SAVED' : 'NOT SAVED';
    $('saved-where').innerHTML = ok ? savedWhereHtml(result.info) : '';
    $('saved-line').textContent = ok ? SAVED_LINE : notSavedLine(result.why);
    $('saved-info').innerHTML = ok ? savedPageHtml(result) : '';
    $('btn-saved-quit').textContent = ok ? 'Quit to title' : 'Quit to title without saving';
    $('btn-saved-next').textContent = 'Keep playing: ' + nextName;
    $('btn-saved-retry').style.display = ok ? 'none' : '';
    $(ok ? 'btn-saved-quit' : 'btn-saved-retry').focus?.();
  }
  /*
   * YOUR STATS: `html` is stats/page.js statsHtml (escaped there); `scope` 'pt' | 'life'; `hasPt` = there is a playthrough to show; `canImport` only
   * on the title (no level in hand)
   */
  statsOpen({ html, scope, hasPt, status, note = '', canImport }) {
    $('btn-stats-pt').classList.toggle('on', scope === 'pt');
    $('btn-stats-life').classList.toggle('on', scope !== 'pt');
    $('btn-stats-pt').disabled = !hasPt;
    $('stats-body').innerHTML = html;
    $('stats-body').scrollTop = 0;
    $('btn-stats-import').style.display = canImport ? '' : 'none';
    this.statsStatus(status, note);
    $('btn-stats-close').focus?.();
  }
  statsStatus(status, note) {
    $('stats-status').textContent = status ?? '';
    if (note != null) $('stats-note').textContent = note;
  }
  /*
   * the credits roll (credits.js): every line is given its height here, so the roll's height is the sum credits.js computes and no measuring is
   * needed
   */
  creditsOpen() {
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    $('credits-roll').innerHTML = creditsLines()
      .map((l) => {
        const h = lineHeightOf(l.kind);
        return `<div class="c-${l.kind === 'gap' ? 'gap' : l.kind}" style="height:${h}px;line-height:${h}px">${l.text ? esc(l.text) : ''}</div>`;
      })
      .join('');
    this.creditsFrame(globalThis.innerHeight || 600);
  }
  creditsFrame(offset) {
    $('credits-roll').style.transform = `translateY(${Math.round(offset)}px)`;
  }
  /*
   * the Record: a heading per map with entries, each message under its speaker; found documents are set apart; the map being played is scrolled into
   * view
   */
  recordOpen(view, counts, current, scenes = []) {
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    $('record-sub').textContent = counts.all
      ? `${counts.all} messages received. Documents found: ${counts.docs} of ${counts.docsTotal}. Each is kept the first time it reaches you.`
      : '';
    const sceneRows = scenes.length
      ? `<h3>Story scenes<small>watch again</small></h3>` +
        scenes.map((s) => `<div class="rec scene"><b>${esc(s.title)}</b><p><button data-scene="${esc(s.id)}">Watch again</button></p></div>`).join('')
      : ''; // only offered from the title, where no game is in hand
    $('record-list').innerHTML =
      sceneRows +
      (view.length
        ? view
            .map(
              (gr) =>
                `<h3 data-map="${gr.mapId}"${gr.mapId === current ? ' class="cur"' : ''}>${esc(gr.name)}${gr.docs.total ? `<small>documents ${ofText(gr.docs)}</small>` : ''}</h3>` +
                gr.entries.map((e) => `<div class="rec${e.document ? ' doc' : ''}"><b>${esc(e.speaker || 'unsigned')}</b><p>${esc(e.text)}</p></div>`).join(''),
            )
            .join('')
        : scenes.length
          ? ''
          : '<div id="record-empty">Nothing yet. What you hear and read along the way is kept here.</div>');
    $('record-list').scrollTop = 0;
    const cur = $('record-list').querySelector('h3.cur');
    if (cur) cur.scrollIntoView?.({ block: 'start' });
    $('btn-record-close').focus?.();
  }
  /* * the campaign epilogue: the heading and an empty card; main.js feeds it `endingView` every frame, then `endingTally` */
  endingOpen(e) {
    $('screen-ending').classList.remove('is-tally');
    $('ending-tally').classList.add('hidden');
    $('ending-kicker').textContent = e.kicker;
    $('ending-title').textContent = e.title;
    $('ending-who').textContent = '';
    $('ending-text').textContent = '';
    this._endingCard = -1;
  }
  /** one frame of the sequence (ending.js viewSequence): a new card fades in under its speaker, its text is typed */
  endingView(v) {
    if (v.tally) return;
    const card = $('ending-card');
    if (v.index !== this._endingCard) {
      this._endingCard = v.index;
      card.className = '';
      void card.offsetWidth;
      card.className = 'in';
      card.dataset.who = v.who || 'narrator';
      $('ending-who').textContent = v.who;
    }
    if ($('ending-text').textContent !== v.text) $('ending-text').textContent = v.text;
    card.classList.toggle('typing', !v.full);
  }
  /*
   * a story scene (cinematics.js,): `v` = { who, text, k, fade } (the subtitle being typed, the black over the picture) or null to take the overlay
   * down. main.js feeds it every frame while a scene plays.
   */
  cine(v) {
    const root = $('cine'),
      on = !!v;
    if (root.classList.contains('hidden') === on) {
      root.classList.toggle('hidden', !on);
      document.body.classList.toggle('in-cine', on);
      if (on) {
        this._cineAt = performance.now();
        clearTimeout(this._pumpT);
      } // a scene hides the strip: the queue's clock stands still so no line is read to nobody (round 1, Codex 4)
      else {
        const d = this._cineAt == null ? 0 : performance.now() - this._cineAt;
        this._cineAt = null;
        this.comq.shift(d);
        this.pumpComms();
      }
    }
    if (!v) return;
    const who = v.who || 'narrator',
      shown = v.text ? v.text.slice(0, Math.max(1, Math.ceil(v.text.length * (v.k ?? 1)))) : '',
      sub = $('cine-sub');
    if (sub.dataset.who !== who) sub.dataset.who = who;
    if ($('cine-who').textContent !== (v.who ?? '')) $('cine-who').textContent = v.who ?? '';
    if ($('cine-text').textContent !== shown) $('cine-text').textContent = shown;
    $('cine-fade').style.opacity = String(v.fade ?? 0);
  }
  /** the whole campaign at a glance (ending.js tally): a row per episode with a disc per map, the totals, and what comes next */
  endingTally(t, e, story = []) {
    $('screen-ending').classList.add('is-tally');
    $('ending-tally').classList.remove('hidden');
    this.shownAt = performance.now(); // (a held key cannot skip it)
    $('tally-title').textContent = `${e.kicker.replace(/^End of /, '')} · ${e.name}`;
    $('tally-sub').textContent = `${t.cleared} of ${t.total} levels finished`;
    $('tally-eps').innerHTML = t.episodes
      .map(
        (ep) =>
          `<div class="ep"><b>${escHtml(ep.title)}</b><span class="discs">${ep.maps.map((m) => `<i class="disc${m.rank ? ' r-' + escHtml(m.rank) : ''}" title="${escHtml(m.name)}">${escHtml(m.rank ?? '·')}</i>`).join('')}</span><span class="sec${ep.secretMapsFound ? ' found' : ''}">${ep.secretMaps ? (ep.secretMapsFound ? 'secret found' : 'secret unfound') : ''}</span></div>`,
      )
      .join('');
    const ranks = ['S', 'A', 'B', 'C'].map((r) => `${r} ${t.ranks[r]}`).join(' · ');
    $('tally-totals').innerHTML = [
      ['Ranks', ranks],
      ['Kills', String(t.kills)],
      ['Secrets found', ofText(t.secretsOf)],
      ['Documents found', ofText(t.docsOf)],
      ...(t.secretMaps ? [['Secret levels', `${t.secretMapsFound} / ${t.secretMaps}`]] : []),
      ['Time', fmtLong(t.time)],
      ['Salvage in hand', String(t.salvage)],
    ]
      .map(([k, v]) => `<div><b>${escHtml(k)}</b><span>${escHtml(v)}</span></div>`)
      .join('');
    $('tally-note').textContent = "The best you have done on each level. The time is the sum of each level's fastest finish, not one sitting.";
    // report.js story, every line a fact from the stats database
    $('tally-story').innerHTML = story.length ? `<small>YOUR PLAYTHROUGH, FROM YOUR STATS</small>${story.map((l) => `<p>${escHtml(l)}</p>`).join('')}` : '';
    $('tally-next').innerHTML = `<small>${escHtml(e.next.kicker)}</small><strong>${escHtml(e.next.name)}</strong><em>${escHtml(e.next.line)}</em>`;
  }
  /** the clip under the number: up to ten rounds are drawn one by one, a drum is a bar; `rest` = what is still on the belt */
  clip(on, n, size, rest, busy) {
    const bar = $('hud-clip'),
      box = $('hud-ammo-box');
    $('hud-rest').textContent = on ? rest : '';
    bar.classList.toggle('off', !on || size < 2);
    box.classList.toggle('empty', on && n === 0 && rest > 0);
    box.classList.toggle('busy', on && busy);
    if (!on) return;
    bar.classList.toggle('rounds', size <= 10);
    bar.style.setProperty('--n', String(size));
    bar.style.setProperty('--clip', Math.round((n / Math.max(1, size)) * 1000) / 10 + '%');
  }
  /**
   * the Locker on the intermission: one row per upgrade track (the next tier, what it gives, what it costs) and the salvage in hand. Buying is the
   * shell's job (h.buyUpgrade).
   */
  locker(p, note = '', mods = [], guns = []) {
    $('locker-salvage').textContent = `${p.salvage} salvage`;
    $('locker').innerHTML =
      gunRows(p, guns)
        .map((g) => {
          const b = g.ups.map((u) =>
            u.cost == null
              ? `<span class="done">${u.text}</span>`
              : `<button class="buy" data-gun="${g.gun}" data-kind="${u.kind}"${p.salvage < u.cost ? ' disabled' : ''}>${u.text} <i>${u.cost} salvage</i></button>`,
          );
          return `<div class="gun"><b>${g.name}</b><span class="ups">${b.join('')}</span></div>`;
        })
        .join('') +
      Object.keys(TRACKS)
        .filter((t) => !TRACKS[t].retired)
        .map((t) => {
          const d = describeNext(p, t);
          return `<div><b>${d.name} · tier ${d.tier}/${TRACKS[t].costs.length}</b><span class="cost">${d.cost == null ? 'maxed' : `${d.cost} salvage<button class="buy" data-track="${t}"${p.salvage < d.cost ? ' disabled' : ''}>Buy</button>`}</span><span class="what">${d.text}</span></div>`;
        })
        .join('') +
      modRows(p, mods)
        .map(
          (m) =>
            `<div><b>${m.name} · tier ${m.tier}/2</b><span class="cost">${m.cost == null ? 'bought' : `${m.cost} salvage<button class="buy" data-mod="${m.id}"${p.salvage < m.cost ? ' disabled' : ''}>Buy</button>`}</span><span class="what">${m.text}</span></div>`,
        )
        .join(''); // tier two of every mod you own
    $('locker-note').textContent = note;
  }
  /*
   * a MAJOR pickup (a gun, a key) gets a card at lower centre, not a toast in the column: the icon, the name, one line of what it does (toasts.js
   * pickupCard). -> true when it showed one
   */
  showPickupCard(kind) {
    const c = pickupCard(kind, this.keyLabels, this.h.keyOf),
      el = c && $('pickup-card');
    if (!el) return false;
    el.innerHTML = `<i>${cardIcon(c.icon)}</i><div><b>${escHtml(c.title)}</b><span>${escHtml(c.line)}</span></div>`;
    if (el.style.setProperty) el.style.setProperty('--card', c.color);
    else el.style['--card'] = c.color;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    el.onanimationend = () => {
      el.classList.remove('show');
      el.innerHTML = '';
    }; // a finished card leaves no animation behind (the HUD going away for a cinematic and coming back replayed the last card of the session)
    return true;
  }
  /* * a toast joins the model (toasts.js): equal consecutive ones merge, three at most; the DOM below only draws it */
  toast(text) {
    this.toasts = pushToast(this.toasts, text, performance.now() / 1000);
    this.renderToasts();
    setTimeout(() => this.renderToasts(), TOAST.life * 1000 + 60);
  }
  renderToasts() {
    const now = performance.now() / 1000;
    this.toasts = (this.toasts ?? []).filter((t) => t.until > now);
    $('toasts').replaceChildren(
      ...this.toasts.map((t) => {
        const d = document.createElement('div');
        d.textContent = toastLabel(t);
        return d;
      }),
    );
  }
  /**
   * hotkeys (Enter/Space on the death and complete screens) are ignored for half a second after a screen appears, so a held fire key cannot skip it
   */
  canAct() {
    return performance.now() - this.shownAt > 500;
  }
  /** the crosshair's answers: a tick when you hit, red when it dies, grey on plate; a call-out for the guard and the pin */
  hitMark(kind) {
    const el = $('hitmark');
    if (!el) return;
    el.className = '';
    void el.offsetWidth;
    el.className = 'on ' + kind;
  }
  crossNote(text, color) {
    const el = $('cross-note');
    if (!el) return;
    el.textContent = text;
    el.style.color = color || '';
    el.className = '';
    void el.offsetWidth;
    el.className = 'on';
  }
  events(events) {
    let mark = '';
    for (const e of events) {
      if (e.type === 'enemy_died') {
        if (!e.folk) mark = 'kill';
      } else if (e.type === 'armor_hit') {
        if (mark !== 'kill') mark = 'plate';
      } else if (e.type === 'headshot') {
        if (mark !== 'kill') mark = e.killed ? 'kill' : 'crit';
      } else if (e.type === 'enemy_hit' || e.type === 'melee_hit') {
        if (!mark) mark = 'hit';
        if (e.riposte) this.crossNote('RIPOSTE', '#ffd45a');
      } else if (e.type === 'parry') this.crossNote('PARRY', '#ffd45a');
      else if (e.type === 'block') this.crossNote('BLOCK', '#c4d4d0');
      else if (e.type === 'guard_break') this.crossNote('GUARD BROKEN', '#e0583a');
      else if (e.type === 'pin') this.crossNote('PINNED', '#7ffff0');
    }
    if (events.some((e) => e.type === 'secret')) this._found = true; // (the stamp waits for hud(): it says which one of how many)
    if (mark) this.hitMark(mark === 'hit' ? '' : mark);
    for (const e of events) {
      if ((e.type === 'pickup' || e.type === 'weapon_pickup') && this.showPickupCard(e.kind)) continue;
      if (e.type === 'message') this.comms(e);
      else if (e.type === 'kept_rise') this.toast('They kept you.');
      else if (e.type === 'exit_locked') this.toast('The gate is sealed.');
      else if (e.type === 'door_open' && e.cracked && !e.hand) this.toast('That wall was hiding something. Look inside.');
      else if (e.type === 'door_remote')
        this.toast(e.says ?? (e.sea ? 'Iron, rusted shut. Only the sea hits that hard.' : e.forms ? formsLeft(e.forms) : 'Opened from elsewhere.'));
      else if (e.type === 'form')
        this.toast(
          e.where
            ? `${e.have} of ${e.of} forms filed. The last is ${e.where}.`
            : e.have < e.of
              ? `${e.have} of ${e.of} forms filed`
              : `All ${e.of} forms filed. In Dispatch, a steel door opens.`,
        );
      else if (e.type === 'door_breath') this.toast('It opens when the ship breathes in.');
      else if (e.type === 'door_listen') this.toast('The lock is listening. Be quiet.');
      else if (e.type === 'lamp_out') this.toast('The lantern has burned dry.');
      else if (e.type === 'lamp_dry') this.toast('No oil.');
      else if (e.type === 'switch_dead') this.toast('Already used.');
      else if (e.type === 'dry_feed') this.toast('Out of ammunition: the cannon feed clanks a flare home');
      else if (e.type === 'node_severed') this.toast('A bell falls silent.');
      else if (e.type === 'enemy_revived') this.toast('A Sexton raised the fallen!');
      else if (e.type === 'innocent') this.toast('It had no weapon.');
      else if (e.type === 'pickup' && e.label) this.toast(e.label);
      else {
        const f = TOASTS[e.type];
        if (f) this.toast(f(e, this));
      }
    }
  }
  /**
   * In-world transmissions/notes are shown IN ORDER, one at a time, each long enough to read (55 ms per character, 4 s minimum, then a short gap),
   * never on top of the title card.
   * The radio blip plays when a message is actually shown.
   */
  comms(e) {
    this.comq.push(e);
    this.pumpComms();
  }
  /** drive the (pure, unit-tested) queue from the wall clock: show/hide when it says so, and wake up again for its next deadline */
  pumpComms() {
    clearTimeout(this._pumpT);
    if (this._cineAt != null) return; // (a story scene is playing: cine() starts it again with the scene's time added back)
    const r = this.comq.update(performance.now()),
      box = $('comms');
    if (r.hide) box.classList.add('hidden');
    if (r.show) {
      const e = r.show;
      box.classList.remove('hidden');
      box.classList.toggle('note', /NOTE|LOG|MANIFEST/.test(e.speaker));
      box.classList.toggle('ines', e.speaker === 'INES'); // (a pen, and no paper)
      $('comms-who').textContent = e.speaker;
      const said = withKeys(e.text, this.h.keyOf ?? ((a) => a));
      $('comms-text').textContent = said;
      this._tape = e.speaker === 'INES' || document.body.classList.contains?.('reduced-motion') ? null : { said, at: performance.now(), n: -1 };
      this.h.playRadio?.();
    }
    if (this.comq.current || this.comq.pending)
      this._pumpT = setTimeout(
        () => this.pumpComms(),
        Math.max(30, Math.min(500, Math.max(this.comq.until, this.comq.current ? 0 : this.comq.blockedUntil) - performance.now() + 20)),
      );
  }
  /** level title card at the start of a fresh run */
  card(intro) {
    const c = $('card');
    if (!intro) return c.classList.add('hidden');
    $('card-title').textContent = intro.title;
    $('card-lines').innerHTML = intro.lines.map((l) => `<div>${escHtml(withKeys(l, this.h.keyOf ?? ((a) => a)))}</div>`).join('');
    c.classList.remove('hidden');
    c.style.animation = 'none';
    void c.offsetWidth;
    c.style.animation = '';
    this.comq.blockUntil(performance.now() + 4300);
    this.pumpComms();
  }
  clearOverlays() {
    clearTimeout(this._pumpT);
    clearTimeout(this._tipT);
    this.controlsHide();
    this.comq.clear();
    $('toasts').replaceChildren();
    $('comms').classList.add('hidden');
    this._tape = null;
    this._found = false;
    $('found')?.classList.remove('on');
    $('card').classList.add('hidden');
    $('tips').classList.add('hidden');
    const pc = $('pickup-card');
    if (pc) {
      pc.classList.remove('show');
      pc.innerHTML = '';
    }
  }
  /** the contextual prompt under the crosshair ('' hides it) */
  useHint(text) {
    if (text === this._useHint) return;
    this._useHint = text;
    const el = $('use-hint');
    el.textContent = text;
    const key = /^\[([^\]]+)\] (.*)$/.exec(text ?? '');
    if (key) el.innerHTML = `<kbd>${escHtml(key[1])}</kbd>${escHtml(key[2])}`;
    el.classList.toggle('hidden', !text);
  }
  /** a controls reminder that appears after `delay` ms and stays `dur` ms (cancelled by clearOverlays) */
  /* * the sound captions (captions.js): up to three lines in the top band, never over the picture's middle; redrawn only when the words change */
  captions(lines) {
    const sig = lines.map((l) => (l.danger ? '!' : '') + l.text).join('|');
    if (sig === this._capSig) return;
    this._capSig = sig;
    const el = $('captions');
    el.classList.toggle('hidden', !lines.length);
    el.innerHTML = lines
      .map((l) => `<div class="${l.danger ? 'danger' : ''}">${l.text.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])}</div>`)
      .join('');
  }
  /* * the five questions after a map (playlog.js SURVEY); each answer is saved at once by the shell, the note too */
  buildSurvey() {
    $('survey-rows').innerHTML = SURVEY.map(
      ([k, q]) =>
        `<div class="q" data-k="${k}"><span>${q}</span>${[
          ['yes', 'Yes'],
          ['some', 'Somewhat'],
          ['no', 'No'],
        ]
          .map(([v, t]) => `<button data-v="${v}">${t}</button>`)
          .join('')}</div>`,
    ).join('');
    for (const row of $('survey-rows').children ?? [])
      for (const b of row.children ?? []) if (b.dataset?.v) b.onclick = () => this.h.surveyAnswer(row.dataset.k, b.dataset.v);
    $('survey-note').oninput = (e) => this.h.surveyNote(e.target.value);
  }
  survey(show, answers = {}, note = '') {
    $('survey').classList.toggle('hidden', !show);
    if (!show) return;
    $('survey-note').value = note;
    for (const row of $('survey-rows').children ?? [])
      for (const b of row.children ?? []) if (b.dataset?.v) b.classList.toggle('on', answers[row.dataset.k] === b.dataset.v);
  }
  playlogNote(t) {
    $('playlog-note').textContent = t;
  }
  /** no tip is showing or waiting */
  /** the map select: every finished map, its best on each difficulty, and a way back into it */
  /** the levels page (release.js shelf): what is out can be played on any difficulty, what is not says so */
  mapsScreen(groups) {
    const esc = escHtml,
      DIFF = [
        ['easy', 'Easy'],
        ['normal', 'Normal'],
        ['hard', 'Hard'],
      ],
      NAME = Object.fromEntries(DIFF),
      best = (b) => (b ? `${b.rank}, ${b.time}` : 'not yet'),
      found = (what, c) => (c.total ? `<span${c.found >= c.total ? ' class="all"' : ''}>${what} <b>${ofText(c)}</b></span>` : '');
    const row = (m) => {
      const head = `<b>${m.n}. ${esc(m.name)}</b>`;
      if (m.soon) return `<div class="m soon">${head}<small>${SOON}</small></div>`;
      return (
        `<div class="m">${head}${m.par ? ` <small class="par">par ${m.par} · gold ${m.gold}</small>` : ''}` +
        `<div class="holds">${found('Secrets', m.secrets)}${found('Documents', m.docs)}${m.pay ? found('Salvage', m.pay) : ''}</div>` +
        `<div class="marks">${m.marks.map((k) => `<u class="mark${k.on ? ' on' : ''}" title="${esc(CHALLENGES[k.key])}">${esc(k.name)}${k.on ? `, ${NAME[k.on]}` : ''}</u>`).join('')}</div>` +
        `<div class="row">${DIFF.map(([d, name]) => `<button data-replay="${m.id}" data-diff="${d}">${name}<small>${best(m.diffs[d])}</small></button>`).join('')}</div></div>`
      );
    };
    const sum = (g) =>
      `<div class="holds sum">${found('Levels finished', g.sum.levels)}${found('Secrets', g.sum.secrets)}${found('Documents', g.sum.docs)}${found('Marks', g.sum.marks)}` +
      `${g.hidden ? `<span>${g.hidden === 1 ? 'One secret level' : g.hidden + ' secret levels'} not found yet</span>` : ''}</div>`;
    // what each mark asks, in words: a phone has no mouse to hover with
    const asks = Object.values(CHALLENGES)
      .filter((c) => c.includes(': '))
      .map((c) => c.replace(/^(.*?): /, '<b>$1</b>: '))
      .join('. ');
    $('maps-list').innerHTML = groups
      .map(
        (g) =>
          `<h3>${esc(g.title)}</h3>` +
          (g.open
            ? sum(g) + `<div class="asks">${asks}.</div>` + g.rows.map(row).join('')
            : `<div class="m soon"><b>${g.count} levels</b><small>${SOON}</small></div>`),
      )
      .join('');
    for (const b of $('maps-list').querySelectorAll('button[data-replay]')) b.onclick = () => this.h.replayMap(b.dataset.replay, b.dataset.diff);
  }
  /** a new game writes over the one Continue would open: said once, before it happens. `where` = that game */
  askFresh(where, go) {
    this._fresh = go;
    $('fresh-where').textContent = where.replace(/^Continue(: )?/, '') || 'the game you have';
    this.titleMenu('fresh');
  }
  offerTraining(difficulty) {
    this._offerFor = difficulty;
    this.titleMenu('offer');
  }
  /** the title's list of words: 'main', 'play' (the difficulties), 'offer' (the training yard, once) or 'extras' */
  titleMenu(which, focus = true) {
    this.menu = which;
    const lists = { main: 'tm-main', play: 'tm-play', offer: 'training-offer', fresh: 'fresh-start', extras: 'tm-extras' };
    for (const [k, id] of Object.entries(lists)) $(id).classList.toggle('hidden', k !== which);
    if (which !== 'main') $('title-note').textContent = '';
    if (focus) [...($(lists[which]).querySelectorAll?.('button') ?? [])].find((b) => !b.disabled && b.offsetParent)?.focus?.();
  }
  tipFree() {
    return !(this._tipUntil > performance.now()) && !this.comq.current && !this.comq.pending; // (and never while somebody is talking)
  }
  /** the controls card (firstrun.js controlsCard): lower left, `delay` ms after the start, for `dur` ms or until controlsHide (the first shot) */
  controls(text, delay, dur, onShow) {
    this.controlsHide();
    this._ctlT = setTimeout(() => {
      const el = $('controls-card');
      el.textContent = text;
      el.classList.remove('hidden');
      onShow?.();
      this._ctlT = setTimeout(() => this.controlsHide(), dur);
    }, delay);
  }
  /** photo mode: everything over the picture goes (as in a story scene) but one line of help, or none when `text` is '' */
  photo(on, text = '') {
    document.body.classList.toggle('in-cine', on);
    $('photo-help').classList.toggle('hidden', !on || !text);
    $('photo-help').textContent = text;
  }
  /** the picture was taken */
  photoFlash() {
    const el = $('photo-flash');
    el.style.transition = 'none';
    el.style.opacity = '0.7';
    void el.offsetWidth;
    el.style.transition = '';
    el.style.opacity = '0';
  }
  /** black over the picture, 0..1 (the ferry's cut from the pier to her deck) */
  dim(k) {
    k = Math.min(1, Math.max(0, k));
    if (k === this._dim) return;
    this._dim = k;
    $('dim').style.opacity = String(k);
  }
  controlsHide({ onlyVisible = false } = {}) {
    const card = $('controls-card');
    if (onlyVisible && card?.classList.contains('hidden')) return;
    clearTimeout(this._ctlT);
    card?.classList.add('hidden');
  }
  tip(text, delay, dur) {
    clearTimeout(this._tipT);
    this._tipUntil = performance.now() + delay + dur;
    this._tipT = setTimeout(() => {
      const el = $('tips');
      el.textContent = text;
      el.classList.remove('hidden');
      this._tipT = setTimeout(() => el.classList.add('hidden'), dur);
    }, delay);
  }
  /** the tape comes out of the machine letter by letter; its whole length is there from the start, so nothing on it moves */
  runTape() {
    const T = this._tape;
    if (!T) return;
    const n = Math.min(T.said.length, Math.floor((performance.now() - T.at) / QUIET.letter));
    if (n === T.n) return;
    T.n = n;
    $('comms-text').innerHTML = `${escHtml(T.said.slice(0, n))}<s>${escHtml(T.said.slice(n))}</s>`;
    if (n === T.said.length) this._tape = null;
  }
  /** a stamp comes down: which secret, of how many */
  stampFound(w) {
    this._found = false;
    const el = $('found');
    $('found-n').textContent = `${w.stats.secrets} of ${w.stats.total.secrets} on this level`;
    el.classList.remove('on');
    void el.offsetWidth;
    el.classList.add('on');
  }
  hud(w, visible) {
    this.keyLabels = w?.map?.keyLabels || {};
    $('hud').classList.toggle('hidden', !visible);
    if (!visible) return;
    this.runTape();
    if (this._found) this.stampFound(w);
    const p = w.player,
      now = performance.now();
    document.body.dataset.stance = p.sprinting ? 'sprint' : p.guarding ? 'guard' : p.ads > 0.5 ? 'ads' : 'hip';
    $('cross').classList.toggle('ripo', (p.riposteT || 0) > 0);
    $('cross').classList.toggle('supp', (p.suppT || 0) > 0); // suppressed: the crosshair opens red, as your guns do
    {
      const gt = WEAPONS[p.weapon]?.grav ? gravTarget(w) : null;
      $('cross').classList.toggle('grab', gt === 'prop' || gt === 'creature');
      $('cross').classList.toggle('held', gt === 'held');
    } // the tuning-fork's crosshair: wide when it can take something, solid when it holds something
    {
      const lampEl = $('hud-lamp'),
        L = p.lamp;
      lampEl.classList.toggle('hidden', !L); // the oil gauge, shown only where the map has a lantern; amber while it burns, red when nearly dry
      if (L) {
        $('hud-oil').textContent = L.eternal ? '∞' : Math.ceil(L.oil);
        $('hud-oil-label').textContent = L.on ? 'OIL · LIT' : 'OIL · L';
        lampEl.classList.toggle('lit', !!L.on);
        lampEl.classList.toggle('low', !L.eternal && L.oil < 10);
      }
    }
    {
      const nt = $('hud-noise'),
        on = !!w.map.noiseTell;
      // the noise tell: QUIET or LOUD for the weapon in hand, and how far a shot carries (only a map that says noiseTell)
      nt.classList.toggle('hidden', !on);
      if (on) {
        const n = noiseHud(w);
        $('hud-noise-v').textContent = n.value;
        $('hud-noise-label').textContent = n.label;
        nt.classList.toggle('loud', n.loud);
      }
    }
    $('hud-hp').textContent = Math.ceil(p.hp);
    {
      const plate = $('hud-hp').parentElement;
      plate.classList.toggle('low', p.hp <= 25);
      plate.style?.setProperty?.('--hp', Math.min(100, Math.max(0, p.hp)) + '%');
      if (p.hp < (this._hp ?? 0) - 0.5) this._hitT = now + 280; // (the plate is knocked when you are)
      this._hp = p.hp;
      document.body.classList?.toggle('hit', now < (this._hitT ?? 0));
    }
    $('hud-armor').parentElement.classList.toggle('hidden', p.armor < 0.5);
    $('hud-armor').textContent = Math.ceil(p.armor);
    const wd = WEAPONS[p.weapon],
      melee = wd.kind === 'melee',
      noAmmo = melee || wd.kind === 'tool',
      have = noAmmo ? 0 : (p.ammo[wd.ammo] ?? 0),
      fed = !noAmmo && !!CLIPS[p.weapon],
      inGun = fed ? Math.min(have, clipOf(p, p.weapon, w.upgrades)) : have,
      holds = fed ? clipSize(p.weapon, w.upgrades) : 0,
      stalled = !!wd.saw && (p.saw?.stall ?? 0) > 0;
    $('hud-ammo-box').classList.toggle('hidden', noAmmo && !wd.saw); // (a fist needs none, and says so by saying nothing)
    $('hud-ammo').textContent = wd.saw ? (stalled ? 'STALL' : Math.round((p.saw?.heat ?? 0) * 100) + '%') : noAmmo ? '' : inGun;
    this.clip(fed && !wd.saw, inGun, holds, have - inGun, !!p.rl && p.rl.gun === p.weapon);
    $('hud-ammo-label').textContent = wd.saw
      ? 'Engine heat'
      : noAmmo
        ? ''
        : (AMMO_GLYPH[wd.ammo] ?? '') +
          (AMMO_LABEL[wd.ammo] || wd.ammo.toUpperCase()) +
          (p.mods && modMarks(p, w, p.weapon) ? ' · ' + modMarks(p, w, p.weapon) : '');
    $('hud-ammo-box').classList.toggle('low', (!noAmmo && have === 0) || stalled || (!!wd.saw && (p.saw?.heat ?? 0) > 0.75));
    {
      const ld = $('hud-load'),
        gl = !noAmmo && p.loads?.[p.weapon],
        // the load readout: the one in use (its colour, its count), or the standard with the key that changes it
        has = !!gl && Object.values(gl).some((c) => c > 0);
      ld.classList.toggle('hidden', !has);
      if (has) {
        const id = activeLoad(p, p.weapon),
          L = id ? AMMO_LOADS[id] : null;
        $('hud-load-n').textContent = id ? gl[id] : loadsOf(p, p.weapon).reduce((n, k) => n + gl[k], 0);
        $('hud-load-label').textContent = L ? L.name.toUpperCase() : `LOADS · ${this.h.keyOf?.('load') ?? 'T'}`;
        $('hud-load-n').style.color = $('hud-load-label').style.color = L ? L.color : '#8fa5a2';
      }
    }
    {
      const C = wd.charge,
        bar = $('charge');
      const lo = melee ? 0.12 : C ? C.min : 0,
        f = C ? Math.min(1, Math.max(0, ((p.charge || 0) - lo) / (C.max - lo))) : 0,
        on = !!C && (p.charge || 0) > lo && (melee || have > 0);
      bar.classList.toggle('on', on);
      bar.classList.toggle('fist', melee);
      bar.classList.toggle('full', on && f >= 1);
      bar.firstElementChild.style.width = Math.round(f * 100) + '%';
    }
    {
      const mid = melee ? p.weapon : MELEE_ORDER.includes(p.meleeWeapon) ? p.meleeWeapon : 'fists';
      const chip = (id, i, on) => {
        const a = WEAPONS[id].ammo,
          share = a ? Math.min(1, (p.ammo[a] ?? 0) / Math.max(1, ammoCap(a, w.upgrades))) : null;
        return `<span class="w${on ? ' on' : ''}${share === 0 ? ' dry' : ''}" title="${WEAPONS[id].name}"><i>${(i + 1) % 10}</i><svg viewBox="0 0 100 40">${gunShape(id)}</svg>${share != null ? `<u style="width:${Math.round(share * 86)}%"></u>` : ''}</span>`;
      };
      const html = SLOT_KEYS.map((id, i) => (id === 'melee' ? chip(mid, i, melee) : p.weapons.includes(id) ? chip(id, i, id === p.weapon) : '')).join('');
      if (html !== this._weaponsHtml) {
        this._weaponsHtml = html;
        $('hud-weapons').innerHTML = html;
      }
      const held = [p.weapon, mid, ...p.weapons].join(); // a change of hands, or a new gun: the strip is there, and gone again
      if (held !== this._held || w !== this._heldW) this._gunsT = now + QUIET.guns;
      this._held = held;
      this._heldW = w;
      $('hud-weapons').classList.toggle('on', now < this._gunsT && !p.rl); // (out of the way of the hands: a reload is worth seeing)
    }
    // the keys you hold: a key you can see, and its name
    const keysHtml = p.keys
      .map((k) => {
        const name = String(this.keyLabels[k] ?? KEYS[k].name);
        return `<span style="--kc:${KEYS[k].color}" title="${name}">${KEY_SVG}<small>${name.split(' ')[0]}</small></span>`;
      })
      .join('');
    if (keysHtml !== this._keysHtml) $('hud-keys').innerHTML = this._keysHtml = keysHtml;
    if (w.objective !== this._objText || w !== this._objW) {
      this._objW = w;
      this._objText = w.objective;
      this._objAt = w.time;
    }
    const objNow = objectiveShown(w.objective, w.time - (this._objAt ?? 0)); // whole when new, then its first sentence (objectivetext.js)
    const hung = goalShown(w.time - (this._objAt ?? 0));
    $('objective').textContent = objNow;
    $('objective').classList.toggle('gone', !hung);
    const boss = w.enemies.find((e) => ENEMIES[e.kind].boss && e.state !== 'dead' && e.state !== 'idle' && !e.hold),
      bossEl = $('boss');
    bossEl.classList.toggle('hidden', !boss);
    $('objective').style.top = boss ? '64px' : ''; // the objective panel must not sit on the boss bar (audit A15)
    {
      const key = objNow + hung + (boss ? '|b' : '') + '|' + (globalThis.innerHeight ?? 0);
      if (key !== this._objKey) {
        this._objKey = key;
        const ob = $('objective'),
          b = ob.textContent && hung ? (ob.offsetTop || 0) + (ob.offsetHeight || 0) : boss ? 52 : 0;
        globalThis.document?.documentElement?.style?.setProperty?.('--obj-b', b + 'px');
      }
    } // look polish 8: the message box sits under the objective (CSS --obj-b), measured only when the objective or the window changes
    if (boss) {
      const BD = ENEMIES[boss.kind],
        unison = BD.unison ? w.enemies.filter((n) => n.group === BD.unison.group && n.state !== 'dead').length : 0,
        nodes = BD.unison ? unison : w.enemies.filter((n) => ENEMIES[n.kind].node && n.state !== 'dead').length,
        shielded = BD.unison ? unison > 0 : !!BD.shield && nodes > 0;
      $('boss-name').textContent = ENEMIES[boss.kind].name.toUpperCase();
      $('boss-fill').style.width = Math.max(0, boss.hp / (ENEMIES[boss.kind].hp * DIFFS[w.difficulty].enemyHp)) * 100 + '%';
      bossEl.classList.toggle('shielded', shielded);
      const NL = BD.unison ? ['SINGER', 'SINGERS', 'STILL SING'] : (BD.shield?.note ?? ['BELL', 'BELLS', 'STILL RING']);
      $('boss-note').textContent = shielded
        ? `SHIELDED: ${nodes} ${nodes === 1 ? NL[0] : NL[1]} ${NL[2]}`
        : boss.stunT > 0
          ? 'STAGGERED'
          : BD.open && (boss.pulseT ?? -1) >= 0
            ? 'OPEN: IT SINGS'
            : BD.listen
              ? (boss.listenUntil ?? -1) > w.time
                ? 'LISTENING: OPEN'
                : 'GUARDED: RING A FORK'
              : BD.echoReeds && nodes > 0
                ? `${nodes} ${nodes === 1 ? 'REED SINGS' : 'REEDS SING'}: A SECOND RING`
                : '';
      // the wording is the boss's: bells ring, feeders feed // the Hive Cantor's shield is its choir (unison): the count is the singers still standing
    }
    const kills = killsShown(w);
    $('hud-kills').textContent = `${kills.level}/${allFoes(w)}`;
    $('hud-ride').textContent = kills.ride == null ? '' : `Ferry ${kills.ride}`;
    $('hud-secrets').textContent = `${w.stats.secrets}/${w.stats.total.secrets}`;
  }
  setPointerHint(text) {
    $('hint').textContent = text || '';
  }
}
export { AMMO_MAX, PLAYER };
