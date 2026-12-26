// THE F9 BUG BUTTON, the part that needs a page: the picture (the world and the text over it, glued together), and sending it. The game draws its world
// on one canvas and its text as page elements on top; a browser will not photograph both, so the text layer is copied, with every style it has
// right now, into an SVG picture and drawn over the world.
import { BUG_TAGS, bugFolder } from './bugreport.js';

const LAYERS =
  '#automap,#cross,#cross-note,#charge,#minimap,#toasts,#pickup-card,#comms,#card,#hint,#objective,#boss,#use-hint,#tips,#controls-card,#captions,#cine,#hud,#wheel,#range-hud,.screen';

/** our typefaces as text: an SVG picture may load nothing by address, and drew every page in the browser's own letters */
let faces = null;
const typefaces = () =>
  (faces ??= Promise.all(
    [...document.styleSheets]
      .flatMap((s) => [...s.cssRules])
      .filter((r) => r instanceof CSSFontFaceRule)
      .map(async (r) => {
        const at = /url\("?([^")]+)"?\)/.exec(r.cssText)[1],
          data = await (await fetch(new URL(at, r.parentStyleSheet.href ?? location.href))).blob(),
          url = await new Promise((ok) => Object.assign(new FileReader(), { onload: (e) => ok(e.target.result) }).readAsDataURL(data));
        return r.cssText.replace(/url\([^)]*\)/, () => `url(${url})`);
      }),
  )
    .then((l) => l.join(''))
    .catch(() => ''));

function copyStyled(el) {
  const cs = getComputedStyle(el);
  if (cs.display === 'none') return null;
  let out;
  if (el instanceof HTMLCanvasElement) {
    out = document.createElement('img');
    if (!el.width || !el.height) return null;
    out.setAttribute('src', el.toDataURL());
  } else if (el instanceof HTMLImageElement)
    out = document.createElement('div'); // (a picture by address cannot load inside an SVG picture)
  else out = el.cloneNode(false);
  out.removeAttribute('id');
  out.removeAttribute('class');
  let css = '';
  for (const k of cs) css += k + ':' + cs.getPropertyValue(k) + ';';
  out.setAttribute('style', css + 'animation:none;transition:none;');
  if (!(el instanceof HTMLCanvasElement))
    for (const c of el.childNodes) {
      const q = c.nodeType === 3 ? document.createTextNode(c.data) : c.nodeType === 1 ? copyStyled(c) : null;
      if (q) out.appendChild(q);
    }
  return out;
}

const load = (src) =>
  new Promise((ok, no) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = () => no(new Error('the text layer would not draw'));
    im.src = src;
  });

/**
 * Take the picture. The world part must be copied in the same turn as the frame that drew it (WebGL forgets it), so call this straight after a
 * render. Returns { canvas, done }: `done` resolves to { hud: true | false } once the text has been laid over it.
 */
export function takePicture(worldCanvas) {
  const W = innerWidth,
    H = innerHeight,
    out = document.createElement('canvas');
  out.width = W;
  out.height = H;
  const c = out.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.drawImage(worldCanvas, 0, 0, W, H);
  let text = null;
  try {
    const root = document.createElement('div');
    root.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
    root.setAttribute('style', `position:relative;width:${W}px;height:${H}px;overflow:hidden`);
    for (const el of document.querySelectorAll(LAYERS)) {
      const q = copyStyled(el);
      if (q) root.appendChild(q);
    }
    text = new XMLSerializer().serializeToString(root);
  } catch {
    /* the world alone is still a picture */
  }
  const done = (async () => {
    if (!text) return { hud: false };
    try {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><style>${await typefaces()}</style><foreignObject width="100%" height="100%">${text}</foreignObject></svg>`,
        im = await load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)),
        test = document.createElement('canvas');
      test.width = test.height = 1;
      const t = test.getContext('2d');
      t.drawImage(im, 0, 0);
      t.getImageData(0, 0, 1, 1); // a browser that forbids it says so here, before the good picture is spoiled
      c.drawImage(im, 0, 0);
      return { hud: true };
    } catch {
      return { hud: false };
    }
  })();
  return { canvas: out, done };
}

const download = (name, href) => {
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  a.click();
};

/** write the report: to the project's folder when the game runs on this computer, else as downloads. Resolves to a line for the player. */
export async function sendBug({ report, save, canvas, mapId, now = new Date() }) {
  const folder = bugFolder(now, mapId),
    png = canvas?.toDataURL('image/png') ?? null;
  if (['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) {
    const r = await fetch('/__bug', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ folder, report, save, png: png?.split(',')[1] ?? null }),
    }).catch(() => null);
    const a = await r?.json().catch(() => null);
    if (a?.ok) return 'Bug saved: ' + a.folder;
    if (r && r.status !== 404 && a) throw new Error(a.reason);
  }
  if (png) download(folder + '.png', png);
  const url = URL.createObjectURL(new Blob([JSON.stringify({ report, save }, null, 2)], { type: 'application/json' }));
  download(folder + '.json', url);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return 'Bug saved to your Downloads';
}

/** the menu's elements, wired once */
export class BugMenu {
  constructor({ onSave, onCancel }) {
    this.$ = (id) => document.getElementById(id);
    this.tags = new Set();
    for (const t of BUG_TAGS) {
      const b = document.createElement('button');
      b.textContent = t;
      b.onclick = () => {
        if (!this.tags.delete(t)) this.tags.add(t);
        b.classList.toggle('on', this.tags.has(t));
      };
      this.$('bug-tags').appendChild(b);
    }
    this.$('btn-bug-save').onclick = () => onSave();
    this.$('btn-bug-cancel').onclick = () => onCancel();
  }
  open(canvas) {
    this.tags.clear();
    for (const b of this.$('bug-tags').children) b.classList.remove('on');
    this.$('bug-note').value = '';
    this.$('bug-status').textContent = '';
    this.busy(false);
    this.preview(canvas);
  }
  preview(canvas) {
    const v = this.$('bug-shot');
    v.width = 480;
    v.height = Math.round((480 * canvas.height) / canvas.width);
    v.getContext('2d').drawImage(canvas, 0, 0, v.width, v.height);
  }
  busy(on) {
    this.$('btn-bug-save').disabled = on;
  }
  status(text) {
    this.$('bug-status').textContent = text;
  }
  get note() {
    return this.$('bug-note').value;
  }
}
