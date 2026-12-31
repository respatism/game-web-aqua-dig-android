// Simulasi murni: tanpa DOM, langkah tetap 1/60 detik, acak berbenih. Dipakai game, layar judul, dan uji keseimbangan.
import { AREA, CARDS, DOCK, EMIT, FINAL, MOBS, SEG, SHIPS, TOWER, stats, type MobKind, type ModId, type Stats } from './config';

export { SEG };
export const DT = 1 / 60, TAU = Math.PI * 2, FULL = (1 << SEG) - 1;
export const wrap = (a: number) => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; };
export const clamp = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v;
export function rng(seed: number) { let a = seed >>> 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

/** Warna cahaya: 0 ambar (panggil), 1 toska (dorong + bakar), 2 cahaya palsu milik Ikan Lentera. */
export type Hue = 0 | 1 | 2;
export interface Packet { ox: number; oy: number; a: number; w: number; r: number; c: Hue; m: number; age: number; str: number; gen: number; src: number; max: number; seq: number; prev: Packet | null; dead: boolean }
interface Body { id: number; x: number; y: number; px: number; py: number; lit: number }
export interface Ship extends Body { k: number; pull: number; push: number; tx: number; ty: number; h: number; rad: number }
export interface Mob extends Body { k: MobKind; hp: number; max: number; rad: number; spd: number; t: number; under: boolean; lure: number; cold: number; burn: number; far: boolean; dir: number; tx: number; ty: number }
export interface Reef { nx: number; ny: number; x: number; y: number; rad: number; seed: number }
export interface Buoy { id: number; nx: number; ny: number; x: number; y: number; cd: number }
export interface Ring { ox: number; oy: number; c: Hue; str: number; max: number; age: number; gen: number; src: number; left: number; last: (Packet | null)[] }
export type Ev =
  | { t: 'dock'; x: number; y: number; v: number; combo: number } | { t: 'wreck'; x: number; y: number }
  | { t: 'kill'; x: number; y: number; v: number; far: boolean; k: MobKind; combo: number } | { t: 'hit'; x: number; y: number; far: boolean }
  | { t: 'tower'; x: number; y: number } | { t: 'echo'; x: number; y: number; c: Hue } | { t: 'block'; x: number; y: number; c: Hue }
  | { t: 'spawn'; x: number; y: number; k: MobKind } | { t: 'dry' } | { t: 'clear' } | { t: 'over' };
export interface Ctl { aim: number | null; turn: number; hue: -1 | 0 | 1 }
interface Spawn { t: number; a: number; ship?: number; mob?: MobKind }
export interface Setup { seed: number; perks: Record<string, number>; mods: ModId[]; tutorial?: boolean; ups?: Record<string, number>; wave?: number; score?: number; hearts?: number }

export class Sim {
  a = AREA; b = AREA; time = 0; tick = 0;
  ang = -Math.PI / 2; hue: -1 | 0 | 1 = -1; oil = 100; dry = false;
  hearts = 5; score = 0; combo = 0; comboT = 0; wave = 0; mode: 'play' | 'cards' | 'over' = 'play';
  s: Stats; ups: Record<string, number>; cur = 1; waveT = 0; tut = 0; docked = 0; farKills = 0; bestCombo = 0; wrecks = 0;
  packets: Packet[] = []; ships: Ship[] = []; mobs: Mob[] = []; reefs: Reef[] = []; buoys: Buoy[] = []; rings: Ring[] = [];
  queue: Spawn[] = []; ev: Ev[] = [];
  private ids = 1; private last: (Packet | null)[] = [null, null]; private seq = 0; private late = 0;

  constructor(public set: Setup) {
    this.ups = { ...set.ups }; this.s = stats(this.ups, set.perks, set.mods);
    this.hearts = set.hearts ?? this.s.hearts; this.score = set.score ?? 0; this.oil = this.s.tank;
    const r = rng(set.seed ^ 0x51ab); let base = r() * TAU;
    for (let i = 0; i < 6; i++) { // enam karang disiapkan, dimunculkan bertahap
      const a = base + (i * 2 % 6) * TAU / 6 + (r() - .5) * .6, d = .45 + r() * .3; this.reefs.push({ nx: Math.cos(a) * d, ny: Math.sin(a) * d, x: 0, y: 0, rad: 19 + r() * 9, seed: r() * 1e6 | 0 });
    }
    this.allReefs = this.reefs; this.reefs = []; this.startWave(set.wave ?? 1);
    if (set.tutorial) this.startTutorial();
  }
  private allReefs: Reef[] = [];

  /** Bentuk arena ikut rasio layar; luasnya tetap supaya tingkat kesulitan sama di portrait dan landscape. */
  resize(aspect: number) {
    const k = Math.sqrt(clamp(aspect, .58, 1.85)), a = AREA * k, b = AREA / k, fx = a / this.a, fy = b / this.b;
    if (Math.abs(fx - 1) < 1e-4) return; this.a = a; this.b = b;
    for (const e of [...this.ships, ...this.mobs]) { e.x *= fx; e.px *= fx; e.tx *= fx; e.y *= fy; e.py *= fy; e.ty *= fy; }
    for (const p of this.packets) { p.ox *= fx; p.oy *= fy; } for (const p of this.rings) { p.ox *= fx; p.oy *= fy; }
    this.place();
  }
  private place() { for (const e of [...this.allReefs, ...this.buoys]) { e.x = e.nx * this.a; e.y = e.ny * this.b; } }

  startTutorial() { this.tut = 1; this.reefs = []; this.queue = []; this.cur = .13; this.addShip(0, -.5); }

  startWave(n: number) {
    this.wave = n; this.waveT = 0; this.late = 0; this.mode = 'play';
    const r = rng(this.set.seed + n * 7919), surge = this.set.mods.includes('surge') ? 1.6 : 1;
    this.cur = (n % 2 ? 1 : -1) * (.1 + Math.min(.09, n * .009)) * surge;
    this.reefs = this.allReefs.slice(0, Math.min(6, 1 + Math.ceil(n / 2)));
    this.syncBuoys(); this.place(); this.queue = [];
    const nShip = Math.min(9, 2 + Math.floor(n * .55)), span = 15 + Math.min(16, n * 1.6);
    for (let i = 0; i < nShip; i++) { const q = r(); this.queue.push({ t: 1 + i * span / nShip + r() * 1.5, a: r() * TAU, ship: n >= 3 && q < .22 ? 1 : n >= 4 && q > .78 ? 2 : 0 }); }
    let bud = 2.2 + n * 1.75 + Math.max(0, n - FINAL) * 1.6 + this.s.extra; const kinds = (Object.keys(MOBS) as MobKind[]).filter(k => MOBS[k].from <= n);
    const boss = n % 5 === 0; if (boss) { bud *= .6; this.queue.push({ t: 3, a: r() * TAU, mob: 'angler' }); }
    let i = 0, side = r() * TAU; const list: Spawn[] = [];
    while (bud > .5) { let k = kinds[r() * kinds.length | 0]; if (MOBS[k].from === n && i === 0) k = kinds[kinds.length - 1]; if (i === 0) k = kinds[kinds.length - 1]; if (r() < .35) side = r() * TAU; list.push({ t: 0, a: side + (r() - .5) * .9, mob: k }); bud -= MOBS[k].cost; i++; }
    list.forEach((e, j) => { e.t = 3 + (j + r() * .7) * span / list.length; });
    this.queue.push(...list); this.queue.sort((p, q) => p.t - q.t);
  }
  private syncBuoys() {
    const r = rng(this.set.seed ^ 0xb0b0);
    while (this.buoys.length < this.s.buoys) {
      let best: number[] = [0, 0], bd = -1;
      for (let i = 0; i < 24; i++) { const a = r() * TAU, d = .42 + r() * .16, x = Math.cos(a) * d, y = Math.sin(a) * d; let m = 9; for (const e of [...this.allReefs, ...this.buoys]) m = Math.min(m, Math.hypot(e.nx - x, e.ny - y)); if (m > bd) { bd = m; best = [x, y]; } }
      this.buoys.push({ id: this.ids++, nx: best[0], ny: best[1], x: best[0] * this.a, y: best[1] * this.b, cd: 0 });
    }
  }
  /** Tiga pilihan kartu, ditentukan benih supaya tantangan harian adil. */
  offer(roll = 0): string[] {
    const r = rng(this.set.seed * 31 + this.wave * 977 + roll * 101), out: string[] = [], n = this.wave;
    const ok = CARDS.filter(c => c.from <= n && (this.ups[c.id] || 0) < c.max && (c.id !== 'mend' || this.hearts < this.s.hearts) && (c.id !== 'glass' || this.hearts > 3));
    const pick = (l: typeof ok) => { l = l.filter(c => !out.includes(c.id)); if (l.length) out.push(l[r() * l.length | 0].id); };
    const good = ok.filter(c => c.branch !== 'curse'), curse = ok.filter(c => c.branch === 'curse');
    pick(good.filter(c => c.branch === 'lens')); pick(good.filter(c => c.branch !== 'lens')); pick(curse.length && r() < .45 ? curse : good); while (out.length < 3 && out.length < good.length) pick(good);
    return out;
  }
  take(id: string) {
    if (id === 'mend') this.hearts = Math.min(this.s.hearts, this.hearts + 2);
    else { this.ups[id] = (this.ups[id] || 0) + 1; this.s = stats(this.ups, this.set.perks, this.set.mods); this.hearts = Math.min(this.hearts, this.s.hearts); }
    this.oil = this.s.tank; this.startWave(this.wave + 1);
  }

  addShip(k: number, a: number) { const x = Math.cos(a) * this.a * .93, y = Math.sin(a) * this.b * .93; this.ships.push({ id: this.ids++, k, x, y, px: x, py: y, lit: 0, pull: 0, push: 0, tx: 0, ty: 0, h: a + Math.PI / 2, rad: SHIPS[k].rad }); }
  addMob(k: MobKind, a: number, d = 1.04) {
    const m = MOBS[k], x = Math.cos(a) * this.a * d, y = Math.sin(a) * this.b * d, hp = m.hp * (1 + Math.max(0, this.wave - 1) * .07 + Math.max(0, this.wave - FINAL) * .1) * (k === 'angler' && this.wave > 5 ? 1.35 : 1);
    this.mobs.push({ id: this.ids++, k, x, y, px: x, py: y, lit: 0, hp, max: hp, rad: m.rad, spd: m.spd * (1 + Math.min(.35, this.wave * .015)), t: 0, under: false, lure: 0, cold: 0, burn: 0, far: false, dir: -Math.sign(this.cur) || 1, tx: 0, ty: 0 });
    this.ev.push({ t: 'spawn', x, y, k });
  }

  /** Perkiraan posisi t detik dari sekarang. */
  at(e: Ship | Mob, t: number): [number, number] {
    if (!('hp' in e)) { if (e.pull > .1) return toward(e.x, e.y, e.tx, e.ty, SHIPS[e.k].call * this.s.call * Math.min(t, e.pull * 1.2)); return this.spin(e.x, e.y, this.cur * SHIPS[e.k].drift * t, 0); }
    const v = e.spd * (e.cold > 0 ? 1 - this.s.slow : 1);
    if (e.k === 'eel' || e.k === 'angler') return this.spin(e.x, e.y, e.dir * (e.k === 'eel' ? .42 : .16) * v / e.spd * t, v * t);
    return toward(e.x, e.y, e.tx, e.ty, v * t);
  }
  /** Titik temu: tempat target berada saat cahaya yang dipancarkan sekarang tiba. */
  meet(e: Ship | Mob): [number, number, number] { for (let t = .05; t < 3.4; t += .05) { const p = this.at(e, t); if (Math.hypot(p[0], p[1]) <= this.s.c * t) return [p[0], p[1], t]; } const p = this.at(e, 3); return [p[0], p[1], 3]; }
  private spin(x: number, y: number, da: number, inward: number): [number, number] {
    const nx = x / this.a, ny = y / this.b, c = Math.cos(da), s = Math.sin(da); x = (nx * c - ny * s) * this.a; y = (nx * s + ny * c) * this.b;
    const d = Math.hypot(x, y) || 1, k = Math.max(0, d - inward) / d; return [x * k, y * k];
  }

  step(ctl: Ctl) {
    this.tick++; this.time += DT; if (this.mode === 'over') { this.fly(); return; }
    // Lensa punya bobot: berputar cepat, tapi tidak seketika
    if (ctl.aim !== null) { const d = wrap(ctl.aim - this.ang), m = 11 * DT; this.ang = wrap(this.ang + clamp(d, -m, m)); }
    if (ctl.turn) this.ang = wrap(this.ang + ctl.turn * 3.4 * DT);
    this.shine(ctl.hue);
    if (this.mode === 'play') this.script();
    this.moveShips(); this.moveMobs(); this.fly();
    if (this.comboT > 0 && (this.comboT -= DT) <= 0) this.combo = 0;
    if (this.mode === 'play' && !this.tut && !this.queue.length && !this.ships.length && !this.mobs.length) { this.mode = 'cards'; this.score += 50 * this.wave; this.ev.push({ t: 'clear' }); }
  }

  private script() {
    this.waveT += DT;
    if (this.tut) {
      if (this.tut === 1 && !this.ships.length) { if (this.docked) { this.tut = 2; this.addMob('eel', -2.4, .98); this.mobs[0].hp = this.mobs[0].max = 12; } else this.addShip(0, -.5); }
      else if (this.tut === 2 && !this.mobs.length) { this.tut = 0; this.startWave(1); }
      return;
    }
    while (this.queue.length && this.queue[0].t <= this.waveT) { const q = this.queue.shift()!; if (q.mob) this.addMob(q.mob, q.a); else this.addShip(q.ship!, q.a); }
    // Berlama-lama mengundang bayang tambahan
    if (!this.queue.length && this.ships.length && !this.mobs.length && (this.late += DT) > 7) { this.late = 0; this.addMob('shade', this.time * 2.4); }
  }

  private shine(hue: -1 | 0 | 1) {
    const s = this.s; if (this.dry && this.oil > s.tank * .18) this.dry = false;
    if (hue >= 0 && !this.dry) { this.oil -= (hue ? 24 : 15) * s.cost * DT; if (this.oil <= 0) { this.oil = 0; this.dry = true; this.ev.push({ t: 'dry' }); } this.hue = hue; }
    else { this.hue = -1; this.oil = Math.min(s.tank, this.oil + s.regen * DT * (this.tut ? 3 : 1)); }
    if (this.tick % EMIT) return;
    this.seq++;
    for (let i = 0; i <= s.fork; i++) this.last[i] = this.hue < 0 ? null : this.emit(0, 0, this.ang + i * Math.PI, s.width, this.hue as Hue, i ? .6 : 1, 0, 0, 0, 1200, this.last[i], TOWER * .6);
    for (const g of this.rings) { const n = g.last.length; for (let i = 0; i < n; i++) g.last[i] = this.emit(g.ox, g.oy, i * TAU / n, Math.PI / n, g.c, g.str, g.age, g.gen, g.src, g.max, g.last[i], 4); g.left--; }
    if (this.rings.length) this.rings = this.rings.filter(g => g.left > 0);
  }
  private emit(ox: number, oy: number, a: number, w: number, c: Hue, str: number, age: number, gen: number, src: number, max: number, prev: Packet | null, r: number) {
    const p: Packet = { ox, oy, a, w, r, c, m: FULL, age, str, gen, src, max, seq: this.seq, prev: prev && !prev.dead && prev.seq === this.seq - 1 ? prev : null, dead: false }; this.packets.push(p); return p;
  }
  ring(ox: number, oy: number, c: Hue, str: number, max: number, age: number, gen: number, src: number) { this.rings.push({ ox, oy, c, str, max, age, gen, src, left: 4, last: Array(14).fill(null) }); }

  private moveShips() {
    for (const e of this.ships) {
      e.px = e.x; e.py = e.y; e.lit = Math.max(0, e.lit - DT * 2); const k = SHIPS[e.k], free = e.pull > 0 || e.push > 0 ? .3 : 1;
      [e.x, e.y] = this.spin(e.x, e.y, this.cur * k.drift * free * DT, 0);
      if (e.pull > 0) { const d = Math.hypot(e.tx - e.x, e.ty - e.y) || 1, v = k.call * this.s.call * Math.min(1, e.pull * 2.5) * DT; e.x += (e.tx - e.x) / d * v; e.y += (e.ty - e.y) / d * v; e.pull = Math.max(0, e.pull - DT / 1.35); }
      if (e.push > 0) { const d = Math.hypot(e.x, e.y) || 1, v = 58 * Math.min(1, e.push * 2.5) * DT; e.x += e.x / d * v; e.y += e.y / d * v; e.push = Math.max(0, e.push - DT); }
      const n = Math.hypot(e.x / this.a, e.y / this.b); if (n > .95) { e.x *= .95 / n; e.y *= .95 / n; }
      const dx = e.x - e.px, dy = e.y - e.py; if (dx * dx + dy * dy > 1e-5) e.h += wrap(Math.atan2(dy, dx) - e.h) * .12;
    }
    this.ships = this.ships.filter(e => {
      if (Math.hypot(e.x, e.y) < DOCK) { this.docked++; this.bump(); const v = this.pts(SHIPS[e.k].val * this.s.gold); this.oil = Math.min(this.s.tank, this.oil + 14); this.ev.push({ t: 'dock', x: e.x, y: e.y, v, combo: this.combo }); if (this.s.nova) this.ring(0, 0, 1, .5 + .35 * this.s.nova, 130 + 60 * this.s.nova, 1, 2, 0); return false; }
      if (this.reefs.some(r => Math.hypot(r.x - e.x, r.y - e.y) < r.rad + e.rad * .55) || this.mobs.some(m => !m.under && Math.hypot(m.x - e.x, m.y - e.y) < m.rad + e.rad * .6)) { this.wrecks++; this.ev.push({ t: 'wreck', x: e.x, y: e.y }); this.hurt(1); return false; }
      return true;
    });
  }
  private moveMobs() {
    for (const e of this.mobs) {
      e.px = e.x; e.py = e.y; e.t += DT; e.lit = Math.max(0, e.lit - DT * 3); e.lure = Math.max(0, e.lure - DT); e.cold = Math.max(0, e.cold - DT);
      if (e.burn > 0) { e.burn -= DT; e.hp -= this.s.burn * DT; }
      e.tx = e.ty = 0;
      if (e.k === 'hunter') { let d = 1e9; for (const s of this.ships) { const q = Math.hypot(s.x - e.x, s.y - e.y); if (q < d) { d = q; e.tx = s.x; e.ty = s.y; } } }
      if (e.k === 'diver') e.under = e.t % 3 > 1.75;
      if (e.k === 'angler') { const near = this.ships.filter(s => s.pull < .3).sort((p, q) => Math.hypot(p.x - e.x, p.y - e.y) - Math.hypot(q.x - e.x, q.y - e.y))[0]; if (near && e.t % 3.2 < .45 && this.tick % EMIT === 0) { this.emit(e.x, e.y, Math.atan2(near.y - e.y, near.x - e.x), .3, 2, 1, 0, 9, e.id, 420, null, e.rad); } }
      [e.x, e.y] = this.at(e, DT * (e.lure > 0 && e.k !== 'angler' ? 1.45 : 1));
    }
    this.mobs = this.mobs.filter(e => {
      if (e.hp <= 0) { if (e.far) { this.farKills++; } this.bump(e.far ? 1 : 0); const v = this.pts(MOBS[e.k].score * (e.far ? 2 : 1)); this.ev.push({ t: 'kill', x: e.x, y: e.y, v, far: e.far, k: e.k, combo: this.combo }); return false; }
      if (Math.hypot(e.x, e.y) < TOWER + e.rad * .5) { this.ev.push({ t: 'tower', x: e.x, y: e.y }); this.hurt(e.k === 'angler' ? 2 : 1); if (e.k === 'angler') { const a = Math.atan2(e.y, e.x); e.x = e.px = Math.cos(a) * this.a; e.y = e.py = Math.sin(a) * this.b; return true; } return false; }
      return true;
    });
  }
  private bump(n = 1) { this.combo = Math.min(16, this.combo + n); if (n || this.combo) this.comboT = 8; this.bestCombo = Math.max(this.bestCombo, this.combo); }
  get mult() { return 1 + Math.max(0, this.combo - 1) * .25; }
  private pts(n: number) { const v = Math.round(n * this.mult / 5) * 5; this.score += v; return v; }
  private hurt(n: number) { this.combo = 0; if (this.tut) return; this.hearts -= n; if (this.hearts <= 0 && this.mode !== 'over') { this.hearts = 0; this.mode = 'over'; this.hue = -1; this.ev.push({ t: 'over' }); } }

  private fly() {
    const v = this.s.c * DT, lim = Math.hypot(this.a, this.b) * 1.25;
    for (const p of this.packets) {
      const r0 = p.r; p.r += v; p.age += DT;
      if (p.r > p.max || p.r > lim || !p.m) { p.dead = true; p.prev = null; continue; }
      if (p.c !== 2) for (const f of this.reefs) { const dx = f.x - p.ox, dy = f.y - p.oy, d = Math.hypot(dx, dy); if (Math.abs(d - p.r) > f.rad) continue; for (let k = 0; k < SEG; k++) if (p.m >> k & 1) { const a = segAng(p, k), x = p.ox + Math.cos(a) * p.r - f.x, y = p.oy + Math.sin(a) * p.r - f.y; if (x * x + y * y < f.rad * f.rad) { p.m &= ~(1 << k); if (this.tick % 5 === 0) this.ev.push({ t: 'block', x: f.x + x, y: f.y + y, c: p.c }); } } }
      if (p.gen < 3) for (const b of this.buoys) if (b.cd <= 0 && b.id !== p.src && this.touch(p, r0, b.x, b.y, b.x, b.y, 14) >= 0) { b.cd = .9; this.ring(b.x, b.y, p.c, .75, 165, p.age, p.gen + 1, b.id); this.ev.push({ t: 'echo', x: b.x, y: b.y, c: p.c }); }
      for (const e of this.ships) {
        if (p.c === 2 && e.pull > .9) continue;
        if (this.touch(p, r0, e.x, e.y, e.px, e.py, e.rad) < 0) continue; e.lit = 1;
        if (p.c === 1) { e.push = Math.min(1, e.push + .22 * p.str); e.pull = Math.max(0, e.pull - .3); }
        else { e.pull = Math.min(1, e.pull + .3 * p.str); e.push = 0; if (p.c === 2) { e.tx = p.ox; e.ty = p.oy; } else { e.tx = 0; e.ty = 0; } }
      }
      if (p.c !== 2) for (const e of this.mobs) {
        if (e.under) continue; const k = this.touch(p, r0, e.x, e.y, e.px, e.py, e.rad); if (k < 0) continue; e.lit = 1;
        if (p.c === 0) { e.lure = .5; if (e.k === 'gulper') { p.m &= ~(1 << k); e.hp = Math.min(e.max * 1.5, e.hp + 1.5); e.rad = MOBS.gulper.rad * (.7 + .3 * Math.min(1.5, e.hp / e.max)); } }
        else { const far = p.age > 1.25; e.hp -= this.s.dmg * p.str * ripe(p.age, this.s.mature); e.far = far; if (this.s.slow) e.cold = 1.5; if (this.s.burn) e.burn = 2; this.ev.push({ t: 'hit', x: e.x, y: e.y, far }); }
      }
    }
    for (const b of this.buoys) b.cd -= DT;
    if (this.tick % 4 === 0) this.packets = this.packets.filter(p => !p.dead);
  }
  /** Ruas paket yang melewati benda pada langkah ini, atau -1. */
  private touch(p: Packet, r0: number, x: number, y: number, px: number, py: number, rad: number) {
    const dx = x - p.ox, dy = y - p.oy, d = Math.hypot(dx, dy); if (p.r < d || r0 > d + 8 || r0 >= Math.hypot(px - p.ox, py - p.oy)) return -1;
    const da = wrap(Math.atan2(dy, dx) - p.a), m = Math.min(.6, rad * .7 / (d + 1)); if (Math.abs(da) > p.w + m) return -1;
    const k = clamp(Math.floor((da + p.w) / (2 * p.w) * SEG), 0, SEG - 1); return p.m >> k & 1 ? k : -1;
  }
}
/** Cahaya "matang": makin lama merambat, makin kuat. */
export const ripe = (age: number, mature: number) => .35 + mature * Math.min(1, age / 2);
export const segAng = (p: Packet, k: number) => p.a - p.w + (k + .5) * 2 * p.w / SEG;
const toward = (x: number, y: number, tx: number, ty: number, v: number): [number, number] => { const dx = tx - x, dy = ty - y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, v / d); return [x + dx * k, y + dy * k]; };
