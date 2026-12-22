// The DOM half of the touch controls: draws touch.js's layout as round buttons and floating-stick rings in #touch-ui and turns pointer events into
// TouchDevice events. It owns no rules (touch.js does) and never touches the simulation; main.js polls the device and feeds InputState.
// Not covered by a node test beyond "it imports and its pure helpers work": what it LOOKS and FEELS like is for a real phone (design/MOBILE_PLAN.md).
export class TouchUI {
  constructor(el, device) {
    this.el = el;
    this.dev = device;
    this.nodes = new Map(); // button id -> element
    this.state = new Map(); // button id -> 'down latched' class string last written
    this.visible = false;
    this.base = document.createElement('div');
    this.base.className = 'stick';
    this.knob = document.createElement('div');
    this.knob.className = 'stick knob';
    el.append(this.base, this.knob);
    this.built = '';
    this.probe = document.createElement('div');
    this.probe.style.cssText =
      'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
    document.body.append(this.probe);
    const fwd = (type) => (e) => {
      if (!this.visible) return;
      if (type === 'down') {
        try {
          el.setPointerCapture(e.pointerId);
        } catch {
          /* a synthetic pointer */
        }
      }
      if (this.dev.event({ type, id: e.pointerId, x: e.clientX, y: e.clientY })) e.preventDefault();
    };
    el.addEventListener('pointerdown', fwd('down'));
    el.addEventListener('pointermove', fwd('move'));
    el.addEventListener('pointerup', fwd('up'));
    el.addEventListener('pointercancel', fwd('cancel'));
    el.addEventListener('lostpointercapture', fwd('cancel'));
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  /** the notch and home-bar insets in pixels */
  insets() {
    const cs = getComputedStyle(this.probe),
      n = (v) => parseFloat(v) || 0;
    return { top: n(cs.paddingTop), right: n(cs.paddingRight), bottom: n(cs.paddingBottom), left: n(cs.paddingLeft) };
  }
  /** call on a window resize or a settings change */
  layout() {
    this.dev.resize(innerWidth, innerHeight, this.insets());
    this.el.style.setProperty('--tk-op', String(this.dev.settings.opacity));
    this.rebuild();
  }
  rebuild() {
    const v = this.dev.view(),
      key = JSON.stringify(v.buttons.map((b) => [b.id, Math.round(b.x), Math.round(b.y), Math.round(b.r)]));
    if (key === this.built) return;
    this.built = key;
    for (const n of this.nodes.values()) n.remove();
    this.nodes.clear();
    this.state.clear();
    for (const b of v.buttons) {
      const n = document.createElement('div');
      n.className = 'tb';
      n.dataset.id = b.id;
      n.textContent = b.label;
      n.style.cssText = `left:${b.x}px;top:${b.y}px;width:${b.r * 2}px;height:${b.r * 2}px`;
      this.el.append(n);
      this.nodes.set(b.id, n);
    }
  }
  setVisible(on) {
    if (on === this.visible) return;
    this.visible = on;
    this.el.classList.toggle('on', on);
    document.body.classList.toggle('touch-ui', on);
    if (on) this.layout();
    else this.dev.reset(); // the caller has already released InputState (pause, a menu): nothing from a held finger may fire later
  }
  /** once a frame while visible: the held, latched and stick states */
  sync() {
    if (!this.visible) return;
    const v = this.dev.view();
    for (const b of v.buttons) {
      const cls = 'tb' + (b.down ? ' down' : '') + (b.latched ? ' latched' : '');
      if (this.state.get(b.id) !== cls) {
        this.state.set(b.id, cls);
        const n = this.nodes.get(b.id);
        if (n) n.className = cls;
      }
    }
    const s = v.stick;
    if (!s) {
      this.base.style.display = this.knob.style.display = 'none';
      return;
    }
    const place = (n, [x, y], r) => {
      n.style.cssText = `display:block;left:${x}px;top:${y}px;width:${r * 2}px;height:${r * 2}px`;
    };
    place(this.base, s.base, s.r);
    place(this.knob, s.knob, s.r * 0.45);
  }
}
