// Partikel, tulisan melayang, guncangan kamera, dan hit-stop. Murni kosmetik: tidak menyentuh simulasi.
import type { Ev } from './sim';
export const C = { bg: '#170b22', sea: '#23112f', line: '#4a2a59', paper: '#fff0d8', amber: '#ffb02e', teal: '#45f0cf', coral: '#ff4f64', ink: '#0c0513', plum: '#7a4b8f' };
interface P { x: number; y: number; vx: number; vy: number; t: number; life: number; r: number; c: string }
interface W { x: number; y: number; r: number; t: number; life: number; c: string; to: number }
export interface Txt { x: number; y: number; s: string; t: number; c: string; big: number }
export class Fx {
  ps: P[] = []; ws: W[] = []; txt: Txt[] = []; trauma = 0; freeze = 0; flash = 0; shakeOn = true;
  burst(x: number, y: number, n: number, c: string, v = 120, r = 3) { for (let i = 0; i < n && this.ps.length < 320; i++) { const a = Math.random() * 7, q = v * (.25 + Math.random()); this.ps.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, t: 0, life: .35 + Math.random() * .5, r: r * (.5 + Math.random()), c }); } }
  wave(x: number, y: number, to: number, c: string, life = .5) { this.ws.push({ x, y, r: 0, to, t: 0, life, c }); }
  say(x: number, y: number, s: string, c: string, big = 1) { for (const t of this.txt) if (Math.hypot(t.x - x, t.y - y) < 26 && t.t < .4) y -= 22; this.txt.push({ x, y, s, t: 0, c, big }); }
  shake(n: number) { this.trauma = Math.min(.9, this.trauma + n); }
  /** Reaksi terhadap satu kejadian simulasi. */
  on(e: Ev, tr: (k: string, ...a: (string | number)[]) => string) {
    switch (e.t) {
      case 'dock': this.burst(e.x, e.y, 16, C.amber); this.wave(0, 0, 70, C.amber); this.say(0, -46, '+' + e.v, C.amber, 1 + Math.min(.5, e.combo * .06)); if (e.combo > 1) this.say(0, -70, tr('f_convoy', e.combo), C.paper, .85); this.freeze = .03; this.shake(.08); break;
      case 'wreck': this.burst(e.x, e.y, 26, C.paper, 150, 4); this.burst(e.x, e.y, 12, C.coral); this.wave(e.x, e.y, 90, C.coral); this.shake(.55); this.freeze = .09; this.flash = 1; break;
      case 'tower': this.burst(e.x, e.y, 26, C.coral, 190, 4); this.wave(0, 0, 130, C.coral, .6); this.shake(.65); this.freeze = .09; this.flash = 1; break;
      case 'kill': this.burst(e.x, e.y, e.k === 'angler' ? 60 : 20, C.teal, 170, 3.5); this.burst(e.x, e.y, 8, C.coral); this.wave(e.x, e.y, e.k === 'angler' ? 220 : e.far ? 80 : 45, C.teal); this.say(e.x, e.y - 14, '+' + e.v, C.teal, e.far ? 1.15 : .9); if (e.far) this.say(e.x, e.y - 36, tr('f_far'), C.paper, .85); this.freeze = e.k === 'angler' ? .16 : e.far ? .06 : .03; this.shake(e.k === 'angler' ? .7 : e.far ? .28 : .14); break;
      case 'hit': if (Math.random() < .5) this.burst(e.x, e.y, 1, C.teal, 90, 2); break;
      case 'block': if (Math.random() < .25) this.burst(e.x, e.y, 1, e.c ? C.teal : C.amber, 60, 1.8); break;
      case 'echo': this.wave(e.x, e.y, 34, e.c ? C.teal : C.amber, .35); break;
      case 'dry': this.say(0, 52, tr('f_dry'), C.coral, .85); break;
    }
  }
  /** Waktu simulasi yang boleh berjalan setelah hit-stop. */
  gate(dt: number) { if (this.freeze > 0) { const f = Math.min(this.freeze, dt); this.freeze -= f; dt -= f; } return dt; }
  update(dt: number) {
    this.trauma = Math.max(0, this.trauma - dt * 1.7); this.flash = Math.max(0, this.flash - dt * 3); const drag = Math.pow(.05, dt);
    for (const p of this.ps) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= drag; p.vy *= drag; } this.ps = this.ps.filter(p => p.t < p.life);
    for (const w of this.ws) { w.t += dt; w.r = w.to * (1 - Math.pow(1 - Math.min(1, w.t / w.life), 3)); } this.ws = this.ws.filter(w => w.t < w.life);
    for (const t of this.txt) { t.t += dt; t.y -= dt * 22 * Math.max(0, 1 - t.t); } this.txt = this.txt.filter(t => t.t < 1.1);
  }
  offset(time: number): [number, number] { if (!this.shakeOn) return [0, 0]; const k = this.trauma * this.trauma * 15; return [k * Math.sin(time * 71), k * Math.sin(time * 83 + 2)]; }
  reset() { this.ps = []; this.ws = []; this.txt = []; this.trauma = this.freeze = this.flash = 0; }
}
