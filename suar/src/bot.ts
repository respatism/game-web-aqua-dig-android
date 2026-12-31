// Pemain otomatis: menghidupkan layar judul dan dipakai tools/bot.mjs untuk mengukur kesulitan.
import type { Ctl, Mob, Ship, Sim } from './sim';
export class Bot {
  private t = 0; private e: Ship | Mob | null = null; private hue: 0 | 1 = 0; private off = 0;
  constructor(private skill = .8, private rnd: () => number = Math.random) { }
  think(s: Sim): Ctl {
    if (--this.t <= 0 || !this.alive(s)) {
      this.t = 14 + this.rnd() * 14 + 30 * Math.max(0, 1 - this.skill); this.off = (this.rnd() - .5) * .7 * Math.max(0, 1.1 - this.skill); this.e = null; let best = 0;
      for (const m of s.mobs) { if (m.under) continue; const [x, y, t] = s.meet(m), d = Math.hypot(m.x, m.y); if (this.blocked(s, x, y)) continue; const u = 400 / (d + 60) + t * .5 + (m.k === 'hunter' ? 1 : 0); if (u > best) { best = u; this.e = m; this.hue = 1; } }
      for (const h of s.ships) { const [x, y] = s.meet(h); if (h.pull > .75 || this.blocked(s, x, y, h.rad)) continue; const d = Math.hypot(h.x, h.y), u = 1.9 + 90 / (d + 40) + (h.pull > 0 ? .6 : 0); if (u > best && !s.mobs.some(m => this.near(m, x, y))) { best = u; this.e = h; this.hue = 0; } }
    }
    if (!this.e || s.oil < 4) return { aim: null, turn: 0, hue: -1 };
    const [x, y] = s.meet(this.e), aim = Math.atan2(y, x) + this.off, on = Math.abs(Math.atan2(Math.sin(aim - s.ang), Math.cos(aim - s.ang))) < .15;
    return { aim, turn: 0, hue: on ? this.hue : -1 };
  }
  private alive(s: Sim) { return !!this.e && ((s.mobs as unknown[]).includes(this.e) || (s.ships as unknown[]).includes(this.e)); }
  private near(m: Mob, x: number, y: number) { const d = Math.hypot(x, y) || 1, t = Math.max(0, Math.min(1, (m.x * x + m.y * y) / d / d)); return Math.hypot(m.x - x * t, m.y - y * t) < m.rad + 26; }
  private blocked(s: Sim, x: number, y: number, pad = 0) { const d2 = x * x + y * y || 1; return s.reefs.some(r => { const t = Math.max(0, Math.min(1, (r.x * x + r.y * y) / d2)); return Math.hypot(r.x - x * t, r.y - y * t) < r.rad + pad + (pad ? 5 : 0); }); }
}
