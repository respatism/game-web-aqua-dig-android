// Gestur sentuh/mouse dan hotkey. Tap = pakan/interaksi, usap = panen, lingkaran = magnet, tahan = tembak/rail.
import { GEARS, SP } from './config';
import type { Game } from './game';
interface Track { x: number; y: number; sx: number; sy: number; t0: number; mode: 'free' | 'fire' | 'rail' | 'used'; swipe: boolean; pts: number[] }
export class Input {
  on = false; mouse = { x: 0, y: 0 }; private tr = new Map<number, Track>();
  constructor(private cv: HTMLElement, private g: Game, private act: (k: string) => void) {
    cv.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); this.down(e); }); cv.addEventListener('pointermove', e => this.move(e));
    for (const n of ['pointerup', 'pointercancel'] as const) cv.addEventListener(n, e => this.up(e, n === 'pointercancel'));
    for (const n of ['contextmenu', 'selectstart']) cv.addEventListener(n, e => e.preventDefault());
    addEventListener('keydown', e => this.key(e));
  }
  private at(e: PointerEvent) { const r = this.cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / this.g.k, y: (e.clientY - r.top) / this.g.k }; }
  reset() { this.tr.clear(); this.g.charge = null; }
  private down(e: PointerEvent) {
    const p = this.mouse = this.at(e), g = this.g; if (!this.on && g.mode !== 'demo') return; try { this.cv.setPointerCapture(e.pointerId); } catch { }
    const t: Track = { ...p, sx: p.x, sy: p.y, t0: performance.now(), mode: 'free', swipe: false, pts: [p.x, p.y] }; this.tr.set(e.pointerId, t);
    if (!g.breedOn && !g.over) { const a = g.alienAt(p.x, p.y, g.form === 'rail' ? 60 : 22); if (a) { if (g.form === 'rail') { t.mode = 'rail'; g.charge = { ...p, t: 0 }; } else { t.mode = 'fire'; g.shoot(p.x, p.y); } return; } }
    if (g.sweep(p.x, p.y, p.x, p.y, 26)) t.mode = 'used';
  }
  private move(e: PointerEvent) {
    const p = this.at(e), g = this.g, t = this.tr.get(e.pointerId); this.mouse = p; if (!t || !this.on) return;
    if (t.mode === 'rail' && g.charge) { g.charge.x = p.x; g.charge.y = p.y; } else if (t.mode === 'free' || t.mode === 'used') { if (!t.swipe && Math.hypot(p.x - t.sx, p.y - t.sy) > 16) t.swipe = true; if (t.swipe) { g.sweep(t.x, t.y, p.x, p.y); const n = t.pts.length; if (Math.hypot(p.x - t.pts[n - 2], p.y - t.pts[n - 1]) > 12) { t.pts.push(p.x, p.y); if (t.pts.length > 160) t.pts.splice(0, 2); this.circle(t); } } }
    t.x = p.x; t.y = p.y;
  }
  /** Lingkaran = arah gerak berputar hampir penuh searah. */
  private circle(t: Track) {
    if (!this.g.up.magnet) return; const q = t.pts; let turn = 0, len = 0, prev = 0; for (let i = 2; i < q.length; i += 2) { const dx = q[i] - q[i - 2], dy = q[i + 1] - q[i - 1], a = Math.atan2(dy, dx); len += Math.hypot(dx, dy); if (i > 2) { let d = a - prev; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; turn += d; } prev = a; }
    if (Math.abs(turn) < 5.2 || len < 150) return; let cx = 0, cy = 0; const n = q.length / 2; for (let i = 0; i < q.length; i += 2) { cx += q[i] / n; cy += q[i + 1] / n; } this.g.pulse(cx, cy); t.pts = [q[q.length - 2], q[q.length - 1]];
  }
  private up(e: PointerEvent, cancel: boolean) {
    const t = this.tr.get(e.pointerId), g = this.g; if (!t) return; this.tr.delete(e.pointerId); if (t.mode === 'rail') { const c = g.charge; g.charge = null; if (c && !cancel) g.shoot(c.x, c.y, c.t > .22 ? c.t : 0); return; }
    if (cancel || t.swipe || t.mode !== 'free' || performance.now() - t.t0 > 700) return; g.tap(t.x, t.y);
  }
  /** Dipanggil tiap frame: tahan jari di alien untuk menembak beruntun. */
  tick() { for (const t of this.tr.values()) if (t.mode === 'fire' && this.g.fireCd <= 0 && performance.now() - t.t0 > 180) { this.g.shoot(t.x, t.y); this.g.fireCd = .19; } }
  private key(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test((e.target as HTMLElement).tagName)) return; const k = e.key.toLowerCase(), g = this.g;
    if (k === 'escape' || k === 'p') { this.act('esc'); return; } if (k === 'x') { this.act('mute'); return; } if (!this.on) return; const n = +k;
    if (n >= 1 && n <= 5) g.buy(SP[n - 1]); else if ('qwerty'.includes(k)) g.buy(GEARS[['q', 'w', 'e', 'r', 't', 'y'].indexOf(k)]);
    else if (k === 'u') g.buy('glass'); else if (k === 'b') g.buy('breed'); else if (k === 'g') g.buy('egg'); else if (k === 'f') g.burst(); else if (k === 'c') g.pulse(this.mouse.x, this.mouse.y); else if (k === 'm') this.act('mods'); else if (k === ' ') { g.synergy(); } else if (k === 'z') { const p = g.pets.find(p => p.cd <= 0); if (p) g.touchPet(p); } else return; e.preventDefault();
  }
}
