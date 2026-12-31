import type { ControlMode } from './save';

/** Menyatukan joystick mengambang, D-pad, tap arah, dan keyboard menjadi satu arah (0-3, atau -1). */
export class Input {
  mode: ControlMode = 'stick';
  enabled = false;
  /** Ketukan singkat tanpa geser, di semua mode: dipakai untuk mengetuk kapal sendiri. */
  onTap: (x: number, y: number) => void = () => { };
  /** Mode tap: titik layar yang dituju. `fresh` benar saat jari baru menyentuh, salah saat jari digeser. */
  onPoint: (x: number, y: number, fresh: boolean) => void = () => { };
  private touch = -1; private pid: number | null = null;
  private bx = 0; private by = 0;
  private keys: number[] = [];
  private drag = false; private tapping = false;
  private lastX = 0; private lastY = 0;

  constructor(cv: HTMLElement, private stick: HTMLElement, private pad: HTMLElement, onKey: (k: string) => void) {
    let tap: { id: number; x: number; y: number; t: number } | null = null;
    cv.addEventListener('pointerdown', e => { if (this.enabled && e.button === 0) tap = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }; });
    cv.addEventListener('pointerup', e => { const q = tap; if (q?.id !== e.pointerId) return; tap = null; if (this.enabled && performance.now() - q.t < 300 && Math.hypot(e.clientX - q.x, e.clientY - q.y) < 14) this.onTap(q.x, q.y); });
    cv.addEventListener('pointerdown', e => {
      if (!this.enabled || this.pid !== null) return;
      // Mouse selalu memakai klik-tujuan, apa pun mode sentuh yang dipilih
      const mouse = e.pointerType === 'mouse'; if (mouse ? e.button !== 0 : this.mode === 'dpad') return;
      this.tapping = mouse || this.mode === 'tap';
      this.pid = e.pointerId; this.drag = false;
      try { cv.setPointerCapture(e.pointerId); } catch { /* pointer sudah lepas */ }
      this.bx = e.clientX; this.by = e.clientY;
      if (!this.tapping) { this.showStick(0, 0); stick.style.display = 'block'; } else { this.lastX = e.clientX; this.lastY = e.clientY; this.onPoint(e.clientX, e.clientY, true); }
    });
    cv.addEventListener('pointermove', e => {
      if (e.pointerId !== this.pid) return;
      if (this.tapping) { if (Math.hypot(e.clientX - this.bx, e.clientY - this.by) > 22) this.drag = true; this.lastX = e.clientX; this.lastY = e.clientY; return; }
      let dx = e.clientX - this.bx, dy = e.clientY - this.by; const d = Math.hypot(dx, dy), max = 52;
      if (d > max) { this.bx += dx * (1 - max / d); this.by += dy * (1 - max / d); dx *= max / d; dy *= max / d; }
      this.touch = d < 12 ? -1 : this.axis(dx, dy); this.showStick(dx, dy);
    });
    const end = (e: PointerEvent) => {
      if (e.pointerId !== this.pid) return;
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
      if ((e.target as HTMLElement)?.tagName === 'TEXTAREA' || e.ctrlKey || e.metaKey || e.altKey) return;
      const d = map[e.code];
      if (e.code === 'Space' && this.enabled) { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); } // jangan sampai menekan tombol yang terakhir diklik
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
  private showStick(dx: number, dy: number) {
    this.stick.style.transform = `translate(${this.bx}px,${this.by}px)`;
    (this.stick.firstElementChild as HTMLElement).style.transform = `translate(${dx}px,${dy}px)`;
  }
  /** Pemain mengarahkan dengan titik, jadi kamera harus setenang mungkin. */
  get aiming() { return this.tapping || this.mode === 'tap'; }
  get dir() { return this.keys.length ? this.keys[this.keys.length - 1] : this.touch; }
  /** Hanya jari yang benar-benar digeser yang menuntun kapal; jari yang sekadar menempel tidak mengubah tujuan. */
  update(_dt: number) { if (this.tapping && this.pid !== null && this.drag) this.onPoint(this.lastX, this.lastY, false); }
  /** Dipanggil game tiap kapal tiba di petak (dipakai bot di tools/balance.mjs). */
  arrived() { }
  reset() { this.touch = -1; this.pid = null; this.tapping = false; this.keys = []; this.stick.style.display = 'none'; this.pad.dataset.d = '-1'; }
}
