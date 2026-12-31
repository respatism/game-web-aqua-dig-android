import type { ControlMode } from './save';

/** Menyatukan joystick mengambang, D-pad, tap arah, dan keyboard menjadi satu arah (0-3, atau -1). */
export class Input {
  mode: ControlMode = 'stick';
  enabled = false;
  /** Posisi kapal di layar (px CSS), diisi renderer untuk mode tap. */
  sx = 0; sy = 0; tile = 40;
  private touch = -1; private pid: number | null = null;
  private bx = 0; private by = 0; private t0 = 0;
  private keys: number[] = [];
  private pulse = -1; private pulseT = 0;
  private lastX = 0; private lastY = 0;

  constructor(cv: HTMLElement, private stick: HTMLElement, private pad: HTMLElement, onKey: (k: string) => void) {
    cv.addEventListener('pointerdown', e => {
      if (!this.enabled || this.pid !== null || this.mode === 'dpad') return;
      this.pid = e.pointerId; this.t0 = performance.now(); this.pulse = -1;
      try { cv.setPointerCapture(e.pointerId); } catch { /* pointer sudah lepas */ }
      this.bx = e.clientX; this.by = e.clientY;
      if (this.mode === 'stick') { this.showStick(0, 0); stick.style.display = 'block'; } else this.tap(e);
    });
    cv.addEventListener('pointermove', e => {
      if (e.pointerId !== this.pid) return;
      if (this.mode === 'tap') return this.tap(e);
      let dx = e.clientX - this.bx, dy = e.clientY - this.by; const d = Math.hypot(dx, dy), max = 52;
      if (d > max) { this.bx += dx * (1 - max / d); this.by += dy * (1 - max / d); dx *= max / d; dy *= max / d; }
      this.touch = d < 12 ? -1 : this.axis(dx, dy); this.showStick(dx, dy);
    });
    const end = (e: PointerEvent) => {
      if (e.pointerId !== this.pid) return;
      if (this.mode === 'tap' && performance.now() - this.t0 < 260) { this.pulse = this.touch; this.pulseT = 2.5; }
      this.pid = null; this.touch = -1; stick.style.display = 'none';
    };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('lostpointercapture', end);

    const padMove = (e: PointerEvent) => {
      const r = pad.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
      this.touch = Math.hypot(dx, dy) < r.width * .09 ? -1 : this.axis(dx, dy); pad.dataset.d = String(this.touch);
    };
    pad.addEventListener('pointerdown', e => { if (!this.enabled || this.pid !== null) return; this.pid = e.pointerId; try { pad.setPointerCapture(e.pointerId); } catch { /* abaikan */ } padMove(e); });
    pad.addEventListener('pointermove', e => { if (e.pointerId === this.pid) padMove(e); });
    const padEnd = (e: PointerEvent) => { if (e.pointerId === this.pid) { this.pid = null; this.touch = -1; pad.dataset.d = '-1'; } };
    pad.addEventListener('pointerup', padEnd); pad.addEventListener('pointercancel', padEnd); pad.addEventListener('lostpointercapture', padEnd);

    const map: Record<string, number> = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 };
    addEventListener('keydown', e => {
      if ((e.target as HTMLElement)?.tagName === 'TEXTAREA') return;
      const d = map[e.code];
      if (d === undefined) { if (!e.repeat) onKey(e.code); return; }
      if (!this.enabled) return;
      e.preventDefault(); if (!this.keys.includes(d)) this.keys.push(d);
    });
    addEventListener('keyup', e => { const d = map[e.code]; if (d !== undefined) this.keys = this.keys.filter(k => k !== d); });
    addEventListener('blur', () => this.reset());
  }
  /** Sumbu dominan dengan sedikit histeresis supaya arah tidak bergetar di diagonal. */
  private axis(dx: number, dy: number) {
    const horiz = this.touch === 1 || this.touch === 3, bias = this.touch < 0 ? 1 : 1.3;
    const h = horiz ? Math.abs(dx) * bias > Math.abs(dy) : Math.abs(dx) > Math.abs(dy) * bias;
    return h ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
  }
  private tap(e: PointerEvent) { this.lastX = e.clientX; this.lastY = e.clientY; this.aim(); }
  private aim() {
    const dx = this.lastX - this.sx, dy = this.lastY - this.sy;
    this.touch = Math.hypot(dx, dy) < this.tile * .45 ? -1 : this.axis(dx, dy);
  }
  private showStick(dx: number, dy: number) {
    this.stick.style.transform = `translate(${this.bx}px,${this.by}px)`;
    (this.stick.firstElementChild as HTMLElement).style.transform = `translate(${dx}px,${dy}px)`;
  }
  get dir() { return this.keys.length ? this.keys[this.keys.length - 1] : this.touch >= 0 ? this.touch : this.pulse; }
  update(dt: number) {
    if (this.pulse >= 0 && (this.pulseT -= dt) <= 0) this.pulse = -1;
    if (this.mode === 'tap' && this.pid !== null) this.aim();
  }
  /** Tap singkat berarti satu petak: selesai begitu kapal tiba. */
  arrived() { this.pulse = -1; }
  reset() { this.touch = -1; this.pid = null; this.keys = []; this.pulse = -1; this.stick.style.display = 'none'; this.pad.dataset.d = '-1'; }
}
