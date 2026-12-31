// Simulasi murni: tidak menyentuh DOM, sehingga bisa dijalankan di Node untuk uji keseimbangan.
import {
  ALIENS, BREED_LVL, BUFFS, COINS, DRONE, EVENTS, FOOD, FORMS, GEAR, GLASS_COST, GLASS_LVL, GLASS_SWAP, LASER, LEVELS, MAGNET, MAX_FISH, MODS, MORPHS, PELLETS, PELLET_COST, PERK, PERKS, PETS, REFINE, SPECIES, STAGES,
  type Al, type Buff, type Ev, type Form, type Gear, type Glass, type Mod, type Perk, type PetId, type Sp,
} from './config';
import { L, T, num } from './i18n';
import type { Run, Stat } from './save';

export type Mode = 'demo' | 'adv' | 'zen';
export interface Hooks {
  snd(n: string, p?: number): void; tip(k: string): void; buzz(ms: number): void; stat(k: Stat, n: number): void;
  /** Mengembalikan true bila varian ini baru di Codex. */
  found(sp: Sp, m: number): boolean; choose(k: 'form' | 'glass'): void; banner(t: string, sub: string, c: string): void; toast(t: string): void; win(): void; lose(): void;
}
export interface Fish { sp: Sp; m: number; st: number; g: number; food: number; hp: number; x: number; y: number; vx: number; vy: number; face: number; tx: number; ty: number; wt: number; drop: number; combo: number; hurt: number; panic: number; dash: number; dashCd: number; tapN: number; tapT: number; breedCd: number; shield: number; ph: number; eat: number; heart: number; grow: number; puff: number; dead: boolean }
export interface Coin { k: number; x: number; y: number; vx: number; vy: number; rest: number; rolled: boolean; mult: number; pull: number; px: number; py: number; ph: number; up: number; got: boolean }
export interface Pellet { x: number; y: number; q: number; ph: number; rest: number; gone: boolean }
export interface Alien { k: Al; hp: number; max: number; x: number; y: number; vx: number; vy: number; r: number; face: number; dir: number; t: number; state: 'roam' | 'aim' | 'charge' | 'dizzy' | 'open'; st: number; slow: number; stun: number; hit: number; bite: number; sucked: number; cx: number; cy: number; flip: number; spawn: number; dead: boolean }
export interface Pet { k: PetId; x: number; y: number; vx: number; vy: number; dir: number; cd: number; pat: number; react: number; mood: number; act: number; tx: number; ty: number; wt: number; ph: number; auto: number; open: boolean; aim: Alien | null }
export interface Bubble { x: number; y: number; r: number; buff: Buff; ph: number; gone: boolean }
export interface Part { x: number; y: number; vx: number; vy: number; t: number; max: number; r: number; k: 'dot' | 'ring' | 'heart' | 'star' | 'bub' | 'ink' | 'skull'; c: string }
export interface Beam { pts: number[]; c: string; w: number; t: number; max: number; zig: boolean }
export interface Float { x: number; y: number; s: string; c: string; z: number; t: number }

const { random, min, max, abs, hypot, sin, cos, PI, sign, floor } = Math;
const rnd = (a: number, b: number) => a + random() * (b - a), any = <X>(a: readonly X[]) => a[floor(random() * a.length)], clamp = (v: number, a: number, b: number) => min(b, max(a, v));

export class Game {
  W = 820; H = 512; surf = 60; floor = 460; k = 1;
  mode: Mode = 'demo'; lvl = 1; money = 0; earned = 0; time = 0; over = false;
  up: Record<Gear, number> = { foodQ: 0, foodN: 0, drone: 0, laser: 0, magnet: 0, refiner: 0 }; form: Form | '' = ''; glass: Glass | '' = ''; mods: Mod[] = []; perks: Perk[] = [];
  eggs = 0; relief = false; threat = 0; wave = 0; warn: { x: number; y: number; t: number; list: Al[] } | null = null; boss: Alien | null = null; winT = 0;
  fish: Fish[] = []; coins: Coin[] = []; pellets: Pellet[] = []; aliens: Alien[] = []; pets: Pet[] = []; bubbles: Bubble[] = []; parts: Part[] = []; beams: Beam[] = []; floats: Float[] = [];
  gauge = 0; syn = 0; chain = 0; chainT = 0; frenzy = 0; boost = 0;
  ev: { k: Ev; t: number; dir: number } | null = null; evNext = 55;
  drone = { x: 400, vx: 0, t: 2, cd: 0, burst: 0, n: 0 };
  magCd = 0; fireCd = 0; charge: { x: number; y: number; t: number } | null = null;
  breedOn = false; pick: Fish | null = null; pair: { a: Fish; b: Fish; t: number } | null = null;
  shake = 0; freeze = 0; lastTap = { x: 0, y: 0 };
  constructor(public h: Hooks) { }

  /* ---------- Siklus hidup ---------- */
  size(W: number, H: number, surf: number, k: number) {
    const ow = this.W, os = this.surf, of = this.floor; this.W = W; this.H = H; this.surf = surf; this.floor = H - 40; this.k = k;
    // Putar layar: semua penghuni dipindah sebanding ke bentuk tangki yang baru
    const X = (x: number) => x / ow * W, Y = (y: number) => surf + (y - os) / (of - os) * (this.floor - surf);
    for (const l of [this.fish, this.coins, this.pellets, this.aliens, this.pets, this.bubbles]) for (const e of l as { x: number; y: number }[]) { e.x = X(e.x); e.y = Y(e.y); }
    for (const e of [...this.fish, ...this.pets]) { e.tx = X(e.tx); e.ty = Y(e.ty); }
    if (this.warn) { this.warn.x = X(this.warn.x); this.warn.y = Y(this.warn.y); } this.drone.x = X(this.drone.x); this.charge = null;
  }
  private clear() {
    this.fish = []; this.coins = []; this.pellets = []; this.aliens = []; this.pets = []; this.bubbles = []; this.parts = []; this.beams = []; this.floats = [];
    this.warn = null; this.boss = null; this.charge = null; this.ev = null; this.pick = null; this.pair = null; this.breedOn = false; this.over = false; this.winT = 0; this.gauge = 0; this.syn = 0; this.chain = 0; this.frenzy = 0; this.boost = 0; this.evNext = rnd(50, 70); this.magCd = 0; this.shake = 0; this.freeze = 0;
    this.drone = { x: this.W / 2, vx: 0, t: 2, cd: 0, burst: 0, n: 0 };
  }
  demo() { this.clear(); this.mode = 'demo'; this.lvl = 1; this.glass = ''; this.mods = []; this.perks = []; this.up = { foodQ: 2, foodN: 2, drone: 0, laser: 0, magnet: 0, refiner: 0 }; ([['gupi', 0, 3], ['gupi', 1, 2], ['pufo', 0, 2], ['angel', 0, 3], ['ray', 0, 2], ['gupi', 3, 2], ['fang', 0, 1], ['gupi', 7, 1]] as [Sp, number, number][]).forEach(([s, m, st]) => this.addFish(s, m, st)); }
  start(mode: 'adv' | 'zen', lvl: number, pets: PetId[], run: Run | null) {
    this.clear(); this.mode = mode; this.lvl = run?.lvl ?? lvl;
    const r = run ?? { money: mode === 'zen' ? 1500 : 200 + (this.lvl - 1) * 150, earned: 0, time: 0, wave: 0, threat: 0, eggs: 0, relief: false, up: { foodQ: 0, foodN: 0, drone: 0, laser: 0, magnet: 0, refiner: 0 }, form: '' as const, glass: '' as const, mods: [], pets, fish: [] };
    Object.assign(this, { money: r.money, earned: r.earned, time: r.time, wave: r.wave, threat: r.threat, eggs: r.eggs, relief: r.relief, up: { ...r.up }, form: r.form, glass: r.glass, mods: [...r.mods] });
    this.setPets(r.pets);
    if (run?.fish.length) for (const f of run.fish) { const n = this.addFish(f.sp, f.m, f.st); n.g = f.g; n.food = max(f.f, 35); n.hp = f.hp; }
    else if (!run) { this.addFish('gupi', 0, 0); this.addFish('gupi', 0, 0); }
  }
  snap(): Run {
    return { lvl: this.lvl, money: floor(this.money) + (this.eggs === 3 ? LEVELS[this.lvl - 1].egg : 0), // keluar saat boss: pecahan ketiga dikembalikan
      earned: floor(this.earned), time: floor(this.time), wave: this.wave, threat: min(.7, this.threat), eggs: min(2, this.eggs), relief: this.relief, up: { ...this.up }, form: this.form, glass: this.glass, mods: [...this.mods], pets: this.pets.map(p => p.k), fish: this.fish.map(f => ({ sp: f.sp, m: f.m, st: f.st, g: +f.g.toFixed(2), f: floor(f.food), hp: floor(f.hp) || 1 })) };
  }
  setPets(ids: PetId[]) {
    this.pets = ids.map((k, i) => ({ k, x: this.W * (.25 + i * .25), y: this.homeY(k), vx: 0, vy: 0, dir: 1, cd: 3, pat: 0, react: 0, mood: 100, act: 0, tx: this.W / 2, ty: this.homeY(k), wt: 0, ph: random() * 9, auto: 4, open: false, aim: null }));
    const roles = new Set(ids.map(k => PETS[k].role)); this.perks = PERK.filter(p => PERKS[p].need.every(r => roles.has(r)));
  }
  private homeY(k: PetId) { const h = this.floor - this.surf; return k === 'snail' || k === 'crab' || k === 'clam' ? this.floor - (k === 'clam' ? 4 : 8) : this.surf + h * (k === 'whale' ? .3 : k === 'jelly' ? .42 : .55); }

  /* ---------- Turunan ---------- */
  mod(m: Mod) { return this.mods.includes(m); }
  perk(p: Perk) { return this.perks.includes(p); }
  has(p: PetId) { return this.pets.some(x => x.k === p); }
  get power() { return 1 + (this.lvl - 1) * .5; }
  get coinMult() { return (this.mod('coin') ? 1.2 : 1) * (this.glass === 'prism' ? 1.12 : 1) * (this.perk('tidy') ? 1.15 : 1) * (this.ev?.k === 'surge' ? 1.5 : 1); }
  get pelletMax() { return PELLETS[this.up.foodN]; }
  get chainMult() { const m = this.mod('midas'); return min(m ? 3 : 2, 1 + max(0, this.chain - 2) * (m ? .1 : .05)); }
  /** Tier mod berikutnya yang siap dipilih, atau -1. */
  get modReady() { const i = this.mods.length; return this.mode !== 'demo' && i < MODS.length && this.earned >= MODS[i].need ? i : -1; }
  get canPulse() { return this.up.magnet > 0 && this.magCd <= 0; }
  avail(id: string): boolean {
    if (this.mode === 'zen') return id !== 'egg' && id !== 'laser';
    if (id in SPECIES) return SPECIES[id as Sp].lvl <= this.lvl; if (id in GEAR) return GEAR[id as Gear].lvl <= this.lvl;
    return id === 'glass' ? this.lvl >= GLASS_LVL : id === 'breed' ? this.lvl >= BREED_LVL : id === 'egg';
  }
  /** Harga sekarang; null berarti sudah maksimal. */
  price(id: string): number | null {
    if (id in SPECIES) return SPECIES[id as Sp].cost;
    if (id in GEAR) { const g = id as Gear; return GEAR[g].cost[this.up[g]] ?? null; }
    if (id === 'glass') return this.glass ? GLASS_SWAP : GLASS_COST;
    if (id === 'egg') return this.eggs < 3 ? LEVELS[this.lvl - 1].egg : null;
    return 0;
  }

  /* ---------- Belanja ---------- */
  private pay(c: number) { if (this.money < c) { this.h.snd('no'); this.h.toast(L(`Kurang $${num(Math.ceil(c - this.money))}`, `You need $${num(Math.ceil(c - this.money))} more`)); return false; } this.money -= c; return true; }
  buy(id: string): boolean {
    if (this.mode === 'demo' || this.over || !this.avail(id)) return false;
    if (id === 'breed') { this.breedOn = !this.breedOn; this.pick = null; if (this.breedOn) this.h.toast(L('Pilih dua ikan dewasa sejenis', 'Pick two adult fish of the same kind')); return true; }
    const c = this.price(id); if (c === null) { this.h.snd('no'); return false; }
    if (id in SPECIES) {
      if (this.fish.length >= MAX_FISH) { this.h.snd('no'); this.h.toast(L('Tangki penuh', 'The tank is full')); return false; }
      if (!this.pay(c)) return false;
      const m = random() < .05 ? this.rollMorph() : 0; const f = this.addFish(id as Sp, m, 0); f.x = rnd(this.W * .25, this.W * .75); f.y = this.surf + 20; f.vy = 130; f.wt = 0; this.splash(f.x); this.discover(f); this.h.snd('buy'); if (id === 'fang') this.h.tip('fang'); return true;
    }
    if (id === 'glass') { if (this.money < c) return this.pay(c); this.h.choose('glass'); return true; }
    if (id === 'laser' && this.up.laser === 1 && !this.form) { if (this.money < c) return this.pay(c); this.h.choose('form'); return true; }
    if (!this.pay(c)) return false;
    if (id === 'egg') {
      this.eggs++; this.h.snd('grow'); this.sparkle(this.W / 2, this.surf + 60, '#ffe9a8', 22);
      if (this.eggs === 3) { const b = ALIENS[LEVELS[this.lvl - 1].boss]; this.h.banner(L('BOSS DATANG', 'BOSS INCOMING'), `${T(b.name)}: ${T(b.hint)}`, '#ff6b6b'); this.h.snd('warn'); this.warn = { x: this.W / 2, y: this.surf + (this.floor - this.surf) * .45, t: 4, list: [LEVELS[this.lvl - 1].boss] }; }
      else this.h.toast(L(`Pecahan telur ${this.eggs}/3. Yang ketiga memanggil boss!`, `Egg shard ${this.eggs}/3. The third one calls the boss!`));
      return true;
    }
    this.up[id as Gear]++; this.h.snd('grow'); if (id === 'magnet' && this.up.magnet === 1) this.h.tip('magnet'); if (id === 'drone' && this.up.drone === 1) this.h.tip('drone'); return true;
  }
  setForm(f: Form) { const c = this.price('laser'); if (this.up.laser !== 1 || c === null || !this.pay(c)) return; this.up.laser++; this.form = f; this.h.snd('grow'); if (f === 'rail') this.h.tip('rail'); }
  setGlass(g: Glass) { if (g === this.glass || !this.pay(this.price('glass')!)) return; this.glass = g; this.h.snd('shield'); }
  addMod(m: Mod) { const i = this.modReady; if (i < 0 || !MODS[i].pick.includes(m)) return; this.mods.push(m); this.h.snd('grow'); }

  /* ---------- Ikan ---------- */
  addFish(sp: Sp, m: number, st: number): Fish {
    const s = SPECIES[sp], x = rnd(60, this.W - 60), y = rnd(this.surf + 60, this.floor - 60);
    const f: Fish = { sp, m, st, g: st ? s.grow[st - 1] : 0, food: rnd(70, 85), hp: s.hp[st], x, y, vx: 0, vy: 0, face: random() < .5 ? 1 : -1, tx: x, ty: y, wt: 0, drop: s.every * rnd(.5, 1), combo: 0, hurt: 0, panic: 0, dash: 0, dashCd: 0, tapN: 0, tapT: 0, breedCd: 0, shield: 0, ph: random() * 9, eat: 0, heart: 0, grow: 0, puff: 0, dead: false };
    this.fish.push(f); return f;
  }
  private rollMorph() { let r = random() * MORPHS.reduce((s, m) => s + m.w, 0); for (let i = 0; i < MORPHS.length; i++) if ((r -= MORPHS[i].w) < 0) return i; return 1; }
  private discover(f: Fish) {
    if (!this.h.found(f.sp, f.m) || !f.m) return; const m = MORPHS[f.m], b = Math.round(SPECIES[f.sp].cost * (1 + 12 / m.w));
    this.gain(b); this.h.banner(L('VARIAN BARU!', 'NEW MORPH!'), `${T(SPECIES[f.sp].name)} ${T(m.name)} · +$${num(b)}`, '#ffd0ee'); this.h.snd('win'); this.sparkle(f.x, f.y, '#ffd0ee', 26);
  }
  private grow(f: Fish, n: number) {
    const s = SPECIES[f.sp]; f.g += n * (this.mod('bio') ? 1.3 : 1) * (this.glass === 'thermal' ? 1.2 : 1) * (this.frenzy > 0 ? 1.4 : 1);
    while (f.st < 3 && f.g >= s.grow[f.st] * (f.st === 2 && this.mod('royal') ? .65 : 1)) {
      f.st++; f.hp = s.hp[f.st]; f.grow = 1; this.h.snd('grow'); this.float(f.x, f.y - s.size[f.st] - 12, T(STAGES[f.st]) + '!', f.st === 3 ? '#ffd23f' : '#c9ffb0', f.st === 3 ? 24 : 18); this.sparkle(f.x, f.y, f.st === 3 ? '#ffd23f' : '#c9ffb0', f.st === 3 ? 26 : 12);
      if (f.st === 1) this.h.tip('coin'); if (f.st === 3) this.h.buzz(30);
    }
  }
  private hurtFish(f: Fish, dmg: number, by?: Alien) {
    if (f.shield > 0) { f.shield = 0; f.panic = 1.5; this.ring(f.x, f.y, '#a8f0ff', 40); this.h.snd('pop'); return; }
    f.hp -= dmg * (this.glass === 'aegis' ? .75 : 1) * (this.mod('scale') ? .7 : 1) * (this.perk('guard') ? .75 : 1); f.hurt = .5; f.panic = 2; f.combo = 0; this.h.snd('bite');
    if (by && this.mod('scale')) { this.damage(by, LASER[this.up.laser] * 2, by.x, by.y, false); this.beams.push({ pts: [f.x, f.y, by.x, by.y], c: '#7de8ff', w: 3, t: .18, max: .18, zig: true }); }
    if (f.hp <= 0) this.kill(f);
  }
  private kill(f: Fish) { if (f.dead) return; f.dead = true; this.h.snd('die'); this.h.buzz(40); this.parts.push({ x: f.x, y: f.y, vx: 0, vy: -32, t: 2.4, max: 2.4, r: SPECIES[f.sp].size[f.st] * .8, k: 'skull', c: '#dfe8ee' }); this.puff(f.x, f.y, 10); if (this.pick === f) this.pick = null; if (this.pair && (this.pair.a === f || this.pair.b === f)) this.pair = null; }
  hungry(f: Fish) { return f.food < 20 ? 2 : f.food < 42 ? 1 : 0; }

  private moveFish(f: Fish, dt: number) {
    const s = SPECIES[f.sp], r = s.size[f.st], demo = this.mode === 'demo'; let sp = s.speed * (1 - f.st * .06), ax = 0, ay = 0, seek = false;
    f.ph += dt; f.hurt = max(0, f.hurt - dt); f.panic = max(0, f.panic - dt); f.eat = max(0, f.eat - dt); f.heart = max(0, f.heart - dt); f.grow = max(0, f.grow - dt * 1.4); f.shield = max(0, f.shield - dt); f.dashCd = max(0, f.dashCd - dt); f.breedCd = max(0, f.breedCd - dt); f.dash = max(0, f.dash - dt); if ((f.tapT -= dt) < 0) f.tapN = 0;
    if (!demo) { f.food -= s.hunger * dt * (this.mode === 'zen' ? .55 : 1) * (this.mod('bio') ? .9 : 1); if (f.food < 42) { if (f.combo >= 3) f.combo = 0; if (f.food < 25) this.h.tip('hungry'); } if (f.food <= 0) { this.float(f.x, f.y - r, L('Kelaparan', 'Starved'), '#ffb0a0', 16); this.kill(f); return; } if (f.food > 45 && f.hp < s.hp[f.st]) f.hp = min(s.hp[f.st], f.hp + dt * 2.5); }
    // Lari dari alien terdekat
    let near: Alien | null = null, nd = 210; for (const a of this.aliens) if (ALIENS[a.k].look !== 'leech') { const d = hypot(a.x - f.x, a.y - f.y) - a.r; if (d < nd) { nd = d; near = a; } }
    f.puff += ((f.sp === 'pufo' && near && nd < 110 ? 1 : 0) - f.puff) * min(1, dt * 6);
    if (this.pair && (this.pair.a === f || this.pair.b === f)) { const o = this.pair.a === f ? this.pair.b : this.pair.a; ax = (this.pair.a.x + o.x) / 2 + (this.pair.a === f ? -r : r) - f.x; ay = (f.y + o.y) / 2 - f.y; seek = true; }
    else if (f.dash > 0) { ax = f.vx; ay = sin(f.ph * 9) * 80; sp *= 4.2; seek = true; }
    else if (near && f.sp !== 'pufo') { f.panic = max(f.panic, .4); ax = f.x - near.x; ay = f.y - near.y; if (f.x < 60 || f.x > this.W - 60) { ax *= .2; ay = ay || 1; ay *= 3; } sp *= 1.75; seek = true; }
    else if (s.meat) { if (f.food < 62) { let b: Fish | null = null, bd = 1e9; for (const o of this.fish) if (o.sp === 'gupi' && o.st === 0 && !o.dead) { const d = hypot(o.x - f.x, o.y - f.y); if (d < bd) { bd = d; b = o; } } if (b) { ax = b.x - f.x; ay = b.y - f.y; sp *= 1.7; seek = true; if (bd < r + 8) { b.dead = true; this.eatDone(f, 78, 1); this.puff(b.x, b.y, 8); } } } }
    else if (f.food < 72 || demo && this.pellets.length) { let b: Pellet | null = null, bd = 1e9; for (const p of this.pellets) if (!p.gone) { const d = hypot(p.x - f.x, p.y - f.y); if (d < bd) { bd = d; b = p; } } if (b) { ax = b.x - f.x; ay = b.y - f.y; sp *= f.food < 42 ? 2 : 1.6; seek = true; if (bd < r * .7 + 9) { b.gone = true; const q = FOOD[b.q]; this.eatDone(f, q.nut, q.grow); } } }
    if (!seek) { if ((f.wt -= dt) < 0 || hypot(f.tx - f.x, f.ty - f.y) < 20) { f.wt = rnd(3, 7); f.tx = rnd(r + 20, this.W - r - 20); f.ty = clamp(f.y + rnd(-120, 120), this.surf + r + 16, this.floor - r - 12); } ax = f.tx - f.x; ay = f.ty - f.y; if (this.hungry(f) === 2) sp *= .6; }
    const d = hypot(ax, ay) || 1, e = min(1, dt * (seek ? 4.5 : 1.8)); f.vx += (ax / d * sp - f.vx) * e; f.vy += (ay / d * sp * .8 - f.vy) * e;
    f.x = clamp(f.x + (f.vx + (this.ev?.k === 'current' ? this.ev.dir * 26 : 0)) * dt, r, this.W - r); f.y = clamp(f.y + (f.vy + sin(f.ph * 1.7) * 5) * dt, this.surf + r * .8, this.floor - r * .7);
    if (f.dash > 0 && (f.x <= r + 1 || f.x >= this.W - r - 1)) f.vx *= -1;
    if (abs(f.vx) > 6) f.face += clamp(sign(f.vx) - f.face, -dt * 7, dt * 7);
    if (demo) return;
    const kind = s.drop[f.st]; if (kind >= 0 && this.hungry(f) < 2 && (f.drop -= dt * (f.combo >= 3 ? (this.mod('over') ? 1.45 : 1.15) : 1)) <= 0) { f.drop = s.every * rnd(.85, 1.15); const luck = FOOD[this.up.foodQ].luck; this.addCoin(kind + (random() < luck && kind < 4 ? 1 : 0), f.x, f.y + r * .6, f.combo >= 3 ? 1.15 : 1); }
  }
  private eatDone(f: Fish, nut: number, g: number) {
    f.food = min(100, f.food + nut); f.eat = .35; f.combo++; this.h.snd('eat'); this.h.stat('fed', 1); this.grow(f, g);
    if (f.combo === 3) { this.float(f.x, f.y - 30, L('Kilau combo!', 'Combo sparkle!'), '#ffe98a', 15); this.sparkle(f.x, f.y, '#ffe98a', 10); }
  }

  /* ---------- Koin ---------- */
  addCoin(k: number, x: number, y: number, mult = 1, burst = 0): Coin { const a = rnd(-PI, 0), c: Coin = { k: clamp(k, 0, 4), x: clamp(x, 14, this.W - 14), y, vx: cos(a) * burst, vy: sin(a) * burst, rest: 0, rolled: false, mult, pull: 0, px: 0, py: 0, ph: random() * 9, up: 0, got: false }; this.coins.push(c); return c; }
  gain(v: number) { this.money += v; this.earned += v; this.h.stat('earned', v); }
  take(c: Coin, swipe = false) {
    if (c.got) return; c.got = true; let m = this.coinMult * c.mult;
    if (swipe) { this.chain = this.chainT > 0 ? this.chain + 1 : 1; this.chainT = 1; m *= this.chainMult; this.h.stat('chain', this.chain); if (this.chain === 5) this.h.tip('chain'); }
    const v = Math.round(COINS[c.k].v * m); this.gain(v); this.h.stat('coins', 1); this.h.snd('coin', swipe ? this.chain : c.k); this.float(c.x, c.y - 10, '+' + num(v), COINS[c.k].c, 14 + c.k * 2); this.sparkle(c.x, c.y, COINS[c.k].c, 4);
  }
  /** Kumpulkan koin sepanjang usapan jari. */
  sweep(x0: number, y0: number, x1: number, y1: number, r = 30) {
    let n = 0; for (const c of this.coins) if (!c.got && seg(c.x, c.y, x0, y0, x1, y1) < r) { this.take(c, true); n++; } for (const b of this.bubbles) if (!b.gone && seg(b.x, b.y, x0, y0, x1, y1) < b.r + 8) { this.popBubble(b); n++; } return n;
  }
  pulse(x: number, y: number) {
    if (!this.canPulse) { if (this.up.magnet) this.h.toast(L(`Magnet siap dalam ${Math.ceil(this.magCd)} dtk`, `Magnet ready in ${Math.ceil(this.magCd)}s`)); return false; }
    const m = MAGNET[this.up.magnet]; this.magCd = m.cd; this.suck(x, y, m.r); this.h.snd('magnet'); this.h.buzz(20); return true;
  }
  private suck(x: number, y: number, r: number) { for (let i = 0; i < 3; i++) this.parts.push({ x, y, vx: 0, vy: 0, t: .5 + i * .14, max: .5 + i * .14, r: r * (1 - i * .22), k: 'ring', c: '#7de8ff' }); for (const c of this.coins) if (hypot(c.x - x, c.y - y) < r) { c.pull = 1.3; c.px = x; c.py = y; } }
  private moveCoin(c: Coin, dt: number) {
    c.ph += dt; c.up = max(0, c.up - dt * 1.6);
    if (this.syn > 0 && c.pull <= 0) { c.pull = 1.2; c.px = this.W / 2; c.py = this.surf + 50; }
    if (c.pull > 0) { c.pull -= dt; const dx = c.px - c.x, dy = c.py - c.y, d = hypot(dx, dy); if (d < 24) { this.take(c, true); return; } const s = 420 + (1.3 - c.pull) * 500; c.x += dx / d * min(d, s * dt); c.y += dy / d * min(d, s * dt); c.rest = 0; return; }
    if (this.ev?.k === 'current') c.x = clamp(c.x + this.ev.dir * 74 * dt, 14, this.W - 14);
    c.vx *= 1 - min(1, dt * 2); c.vy += (52 - c.vy) * min(1, dt * 2.2); c.x = clamp(c.x + (c.vx + (c.rest ? 0 : sin(c.ph * 2.4) * 9)) * dt, 14, this.W - 14); c.y += c.vy * dt;
    if (!c.rolled && c.k < 4 && c.y > this.surf + (this.floor - this.surf) * .55 && c.vy > 0) { c.rolled = true; if (random() < REFINE[this.up.refiner]) { c.k++; c.up = 1; this.h.snd('refine'); this.sparkle(c.x, c.y, COINS[c.k].c, 9); this.ring(c.x, c.y, COINS[c.k].c, 26); } }
    if (c.y > this.floor - 4) { c.y = this.floor - 4; c.vy = 0; if ((c.rest += dt) > (this.mode === 'zen' ? 16 : 9)) c.got = true; }
  }

  /* ---------- Sentuhan ---------- */
  alienAt(x: number, y: number, pad = 26): Alien | null { let b: Alien | null = null, bd = 0; for (const a of this.aliens) { const d = hypot(a.x - x, a.y - y) - a.r; if (d < pad && (!b || d < bd)) { b = a; bd = d; } } return b; }
  /** Ketukan biasa: drone, pet, gelembung, ikan, lalu pelet. */
  tap(x: number, y: number) {
    if (this.over) return; this.lastTap = { x, y };
    if (this.up.drone && hypot(x - this.drone.x, y - this.surf + 14) < 42) { this.burst(); return; }
    if (!this.breedOn) for (const p of this.pets) if (hypot(x - p.x, y - p.y + 8) < PETS[p.k].r + 14) { this.touchPet(p); return; }
    for (const b of this.bubbles) if (hypot(x - b.x, y - b.y) < b.r + 14) { this.popBubble(b); return; }
    let f: Fish | null = null, fd = 1e9; for (const o of this.fish) { const d = hypot(o.x - x, o.y - y) - SPECIES[o.sp].size[o.st]; if (d < 8 && d < fd) { fd = d; f = o; } }
    if (this.breedOn) { if (f) this.breedPick(f); return; }
    // Ikan lapar yang diketuk tetap diberi makan; ikan kenyang dielus dan bisa Happy Dash
    if (f && this.mode !== 'demo' && (f.food >= 72 || SPECIES[f.sp].meat)) { this.petFish(f); return; }
    this.feed(x, y);
  }
  feed(x: number, y: number) {
    const free = this.frenzy > 0 || this.money < PELLET_COST || this.mode === 'demo';
    if (this.pellets.length >= this.pelletMax + (this.frenzy > 0 ? 8 : 0)) { this.h.snd('no'); this.float(x, max(y, this.surf + 20), L('Pelet penuh', 'Pellets maxed'), '#ffd9c2', 13); return false; }
    if (!free) this.money -= PELLET_COST; this.pellets.push({ x: clamp(x, 14, this.W - 14), y: clamp(y, this.surf + 6, this.floor - 30), q: this.up.foodQ, ph: random() * 9, rest: 0, gone: false }); this.h.snd('feed'); this.parts.push({ x, y: max(y, this.surf + 6), vx: 0, vy: 0, t: .35, max: .35, r: 16, k: 'ring', c: '#ffffff' }); return true;
  }
  private petFish(f: Fish) {
    f.heart = .6; f.tapN = f.tapT > 0 ? f.tapN + 1 : 1; f.tapT = 1; this.h.snd('pet'); this.parts.push({ x: f.x, y: f.y - 20, vx: rnd(-12, 12), vy: -40, t: .8, max: .8, r: 8, k: 'heart', c: '#ff7d9b' });
    if (f.tapN >= 3 && f.dashCd <= 0) { f.dash = 1.5; f.dashCd = 14; f.tapN = 0; f.vx = (f.face >= 0 ? 1 : -1) * 260; this.h.snd('dash'); this.h.stat('dash', 1); this.float(f.x, f.y - 34, 'Happy Dash!', '#ffb3e0', 18); const k = max(0, SPECIES[f.sp].drop[f.st]); if (f.st > 0) for (let i = 0; i < 3; i++) this.addCoin(max(0, k - 1), f.x, f.y, 1, 120); else this.addCoin(0, f.x, f.y); }
  }
  burst() {
    const d = this.drone; if (d.cd > 0) { this.h.snd('no'); this.h.toast(L(`Burst siap dalam ${Math.ceil(d.cd)} dtk`, `Burst ready in ${Math.ceil(d.cd)}s`)); return false; }
    if (!this.up.drone) return false; d.cd = 26; d.n = 6 + this.up.drone * 3; d.burst = 0; this.h.snd('dash'); this.float(clamp(d.x, 90, this.W - 90), this.surf + 24, 'Feeding Burst!', '#ffd23f', 20); return true;
  }

  /* ---------- Laser ---------- */
  /** Tembak ke titik ini. power 0..1 hanya untuk Rail. */
  shoot(x: number, y: number, power = 0): boolean {
    if (this.fireCd > 0 || this.over) return false; const rail = this.form === 'rail' && power > 0, a = this.alienAt(x, y); if (!a && !rail) return false;
    this.fireCd = rail ? .25 : .1; const dmg = LASER[this.up.laser] * (this.boost > 0 ? 2 : 1) * (this.syn > 0 ? 1.4 : 1), col = this.form ? FORMS[this.form].c : '#ff5f7a', ox = this.turret(x), oy = this.surf - 6;
    if (rail) {
      const dx = x - ox, dy = y - oy, d = hypot(dx, dy) || 1, ex = ox + dx / d * 1600, ey = oy + dy / d * 1600; this.beams.push({ pts: [ox, oy, ex, ey], c: col, w: 6 + power * 12, t: .3, max: .3, zig: false }); this.h.snd('rail'); this.h.buzz(25); this.shake = max(this.shake, 4 + power * 6);
      // Titik kena di tiap alien: titik terdekat garis ke titik lemahnya bila terjangkau
      for (const t of [...this.aliens]) if (seg(t.x, t.y, ox, oy, ex, ey) < t.r) { const w = this.weak(t), aim = w && seg(w.x, w.y, ox, oy, ex, ey) < w.r + 8 ? w : near(t.x, t.y, ox, oy, ex, ey); this.hit(t, aim.x, aim.y, dmg * (1 + power * 8), 3); } return true;
    }
    if (!a) return false; const hx = clamp(x, a.x - a.r, a.x + a.r), hy = clamp(y, a.y - a.r, a.y + a.r);
    this.beams.push({ pts: [ox, oy, hx, hy], c: col, w: 4 + this.up.laser * .7, t: .12, max: .12, zig: this.form === 'chain' }); this.h.snd(this.form === 'chain' ? 'zap' : 'laser');
    if (this.form === 'twin') {
      this.hit(a, hx, hy, dmg * .7); const w = this.weak(a), seek = w && random() < .35, bx = seek ? w.x : hx + rnd(-14, 14), by = seek ? w.y : hy + rnd(-10, 10); this.beams.push({ pts: [this.W - ox, oy, bx, by], c: col, w: 4 + this.up.laser * .7, t: .12, max: .12, zig: false }); if (!a.dead) this.hit(a, bx, by, dmg * .7);
    } else if (this.form === 'chain') {
      this.hit(a, hx, hy, dmg * .95); let from = a; const done = new Set([a]); for (let i = 0; i < 3; i++) { let b: Alien | null = null, bd = 300; for (const o of this.aliens) if (!done.has(o) && !o.dead) { const d = hypot(o.x - from.x, o.y - from.y) - o.r; if (d < bd) { bd = d; b = o; } } if (!b) break; done.add(b); this.beams.push({ pts: [from.x, from.y, b.x, b.y], c: col, w: 3, t: .16, max: .16, zig: true }); this.damage(b, dmg * .7, b.x, b.y, false); from = b; }
    } else this.hit(a, hx, hy, dmg * (this.form === 'rail' ? .75 : 1));
    return true;
  }
  turret(x: number) { return x < this.W / 2 ? 26 : this.W - 26; }
  /** Titik lemah saat ini, atau null bila tertutup. */
  weak(a: Alien): { x: number; y: number; r: number } | null {
    const f = a.dir, r = a.r;
    switch (ALIENS[a.k].look) {
      case 'mini': return null;
      case 'mirror': return { x: a.x - f * r * .62, y: a.y + r * .05, r: r * .36 };
      case 'leech': return { x: a.x - f * r * .5, y: a.y + r * .1, r: r * (.34 + min(.16, a.sucked * .02)) };
      case 'pod': if (a.k === 'hive' && a.state !== 'open') return null; return { x: a.x + cos(a.t * 1.3) * r * .35, y: a.y + sin(a.t * 1.3) * r * .35, r: r * .36 };
      default: if (a.k === 'gulp') return { x: a.x - f * r * .5, y: a.y - r * .42, r: r * .38 }; return a.state === 'dizzy' ? { x: a.x + f * r * .35, y: a.y + r * .22, r: r * .42 } : null;
    }
  }
  private hit(a: Alien, x: number, y: number, dmg: number, critX = 2.2) {
    if (ALIENS[a.k].look === 'mirror' && a.stun <= 0 && (x - a.x) * a.dir > -a.r * .12) { // pantulan cangkang
      const ex = x + a.dir * 260, ey = y - rnd(60, 240); this.beams.push({ pts: [x, y, ex, ey], c: '#ffffff', w: 3, t: .16, max: .16, zig: false }); this.h.snd('clink'); this.float(x, y - 20, L('Terpantul!', 'Reflected!'), '#ffffff', 15); this.sparkle(x, y, '#ffffff', 5); this.h.tip('mirror');
      for (const f of this.fish) if (seg(f.x, f.y, x, y, ex, ey) < 30) f.panic = 2; return;
    }
    const w = this.weak(a), crit = !!w && hypot(w.x - x, w.y - y) < w.r + 6 || this.mod('clock') && random() < .2; if (a.state === 'dizzy') dmg *= 1.25;
    this.damage(a, dmg * (crit ? critX : 1), x, y, crit);
  }
  private damage(a: Alien, dmg: number, x: number, y: number, crit: boolean) {
    if (a.dead) return; a.hp -= dmg; a.hit = .12; const push = ALIENS[a.k].boss ? 4 : 16; a.vx += (a.x - x) * push * .05; this.sparkle(x, y, crit ? '#ffe14d' : '#ffb0c0', crit ? 9 : 3);
    this.float(x + rnd(-12, 12), y - 14, (crit ? 'CRIT ' : '') + Math.round(dmg), crit ? '#ffe14d' : '#ffffff', crit ? 21 : 14); if (crit) { this.h.snd('crit'); this.freeze = max(this.freeze, .05); this.shake = max(this.shake, 4); }
    if (a.hp <= 0) this.slay(a);
  }
  private slay(a: Alien) {
    a.dead = true; const d = ALIENS[a.k], loot = (this.mod('salvage') ? 2.5 : 1) * (this.perk('hunt') ? 1.5 : 1); this.ring(a.x, a.y, d.c, a.r * 2.4); this.puff(a.x, a.y, 14); this.sparkle(a.x, a.y, d.c, 18);
    for (let i = floor(a.sucked); i > 0; i--) this.addCoin(any([0, 1, 1]), a.x, a.y, 1.25, 170);
    if (a.k === 'mini') { this.h.snd('pop'); this.addCoin(0, a.x, a.y, loot, 60); return; }
    this.h.stat('kills', 1); this.h.snd('boom'); this.h.buzz(50); this.shake = max(this.shake, d.boss ? 18 : 8); this.freeze = max(this.freeze, d.boss ? .22 : .07);
    if (a.k === 'pod') for (let i = 0; i < 5; i++) { const m = this.addAlien('mini', a.x + cos(i * 1.26) * 30, a.y + sin(i * 1.26) * 30); m.vx = cos(i * 1.26) * 220; m.vy = sin(i * 1.26) * 220; }
    if (d.boss) { this.boss = null; for (const m of this.aliens) if (m !== a) { m.dead = true; this.puff(m.x, m.y, 8); } for (let i = 0; i < 14; i++) this.addCoin(any([1, 2, 2, 3]), a.x, a.y, loot, 260); this.h.stat('bosses', 1); this.winT = 4.5; this.h.banner(L('BOSS TUMBANG!', 'BOSS DOWN!'), L('Telur menetas... kumpulkan hadiahnya!', 'The egg is hatching... grab the loot!'), '#ffd23f'); this.h.snd('win'); }
    else for (let i = 0; i < 2 + floor(this.lvl / 2); i++) this.addCoin(this.lvl > 3 ? any([1, 2]) : 1, a.x, a.y, loot, 150);
  }

  /* ---------- Alien ---------- */
  addAlien(k: Al, x: number, y: number): Alien {
    const d = ALIENS[k], hp = d.hp * (d.boss ? this.power ** 1.15 * (1 + (this.lvl - 1) * .18) * (this.mod('salvage') ? .85 : 1) : this.power * (1 + this.wave * .03)), n: Alien = { k, hp, max: hp, x, y, vx: 0, vy: 0, r: d.r, face: 1, dir: random() < .5 ? 1 : -1, t: 0, state: 'roam', st: d.boss ? 3.5 : 0, slow: 0, stun: 0, hit: 0, bite: 1, sucked: 0, cx: 0, cy: 0, flip: 0, spawn: .6, dead: false };
    n.face = n.dir; this.aliens.push(n); if (d.boss) this.boss = n; return n;
  }
  callWave() {
    this.wave++; const pool = LEVELS[this.lvl - 1].pool, n = min(3, 1 + floor((this.lvl - 1) / 3) + (this.wave > 4 ? 1 : 0)), list = Array.from({ length: n }, () => any(pool)); if (this.wave === 1) list[0] = pool[pool.length - 1]; // gelombang pertama memperkenalkan alien baru
    this.warn = { x: rnd(this.W * .2, this.W * .8), y: rnd(this.surf + 90, this.floor - 90), t: 3, list }; const a = ALIENS[list[0]]; this.h.banner(L('ALIEN MENDEKAT', 'ALIENS INBOUND'), `${T(a.name)}: ${T(a.hint)}`, '#ff8f7a'); this.h.snd('warn'); this.h.buzz(60); this.h.tip('alien');
  }
  private moveAlien(a: Alien, dt: number) {
    const d = ALIENS[a.k], boss = !!d.boss, slow = a.stun > 0 ? 0 : a.slow > 0 ? .4 : 1; a.t += dt; a.hit = max(0, a.hit - dt); a.slow = max(0, a.slow - dt); a.stun = max(0, a.stun - dt); a.spawn = max(0, a.spawn - dt); a.bite -= dt; a.flip -= dt;
    if (a.spawn > 0) return; let sp = d.speed * slow, tx = this.W / 2 + sin(a.t * .5) * this.W * .35, ty = (this.surf + this.floor) / 2 + sin(a.t * .8) * 80, tf: Fish | null = null;
    if (d.look === 'leech') { let b: Coin | null = null, bd = 1e9; for (const c of this.coins) if (!c.got) { const q = hypot(c.x - a.x, c.y - a.y); if (q < bd) { bd = q; b = c; } if (q < a.r * 2.2 && slow > .5) { c.x += (a.x - c.x) * dt * 3; c.y += (a.y - c.y) * dt * 3; } } if (b) { tx = b.x; ty = b.y; if (bd < a.r * .8 && slow > 0) { b.got = true; a.sucked = min(14, a.sucked + 1); this.h.snd('pop'); if (boss) { const h = min(a.max - a.hp, a.max * .025); a.hp += h; if (h > 1) this.float(a.x, a.y - a.r, '+' + Math.round(h), '#ff9b9b', 16); } } } }
    if (d.bite) { let bd = 1e9; for (const f of this.fish) { const q = hypot(f.x - a.x, f.y - a.y); if (q < bd) { bd = q; tf = f; } } if (tf && d.look !== 'leech' && a.slow <= 0) { tx = tf.x; ty = tf.y; } if (tf && bd < a.r + SPECIES[tf.sp].size[tf.st] * .5 && a.bite <= 0 && slow > 0 && a.state !== 'dizzy') { a.bite = .8; if (tf.sp === 'pufo' && tf.st > 0) { this.damage(a, (8 + tf.st * 8) * this.power, tf.x, tf.y, false); a.vx += sign(a.x - tf.x) * 120; } this.hurtFish(tf, d.bite * (1 + (this.lvl - 1) * .13), a); } }
    // Pola khusus boss
    if (boss && a.stun <= 0) {
      a.st -= dt;
      if (a.k === 'maw' || a.k === 'void') {
        if (a.state === 'roam' && a.st <= 0) { a.state = 'aim'; a.st = 1; const f = tf ?? { x: this.W / 2, y: a.y }; const q = hypot(f.x - a.x, f.y - a.y) || 1; a.cx = (f.x - a.x) / q; a.cy = (f.y - a.y) / q; a.dir = a.cx >= 0 ? 1 : -1; this.h.snd('warn'); }
        else if (a.state === 'aim' && a.st <= 0) { a.state = 'charge'; a.st = .95; this.h.snd('roar'); }
        else if (a.state === 'charge') { a.x += a.cx * 470 * dt * slow; a.y += a.cy * 470 * dt * slow; a.bite = min(a.bite, .1); if (a.st <= 0 || a.x < a.r || a.x > this.W - a.r) { a.state = 'dizzy'; a.st = 2.8; this.shake = 9; } }
        else if (a.state === 'dizzy' && a.st <= 0) { a.state = 'roam'; a.st = rnd(3, 4.5); if (a.k === 'void') this.brood(a, 3); }
      } else if (a.k === 'hive') { if (a.state === 'roam' && a.st <= 0) { a.state = 'open'; a.st = 3.4; this.brood(a, 3 + floor(this.lvl / 4)); } else if (a.state === 'open' && a.st <= 0) { a.state = 'roam'; a.st = rnd(2.6, 3.6); } }
    }
    if (a.state === 'aim' || a.state === 'dizzy' || a.state === 'open') sp *= .12; if (a.state !== 'charge') { const q = hypot(tx - a.x, ty - a.y) || 1, e = min(1, dt * 2); a.vx += (((tx - a.x) / q) * sp - a.vx) * e; a.vy += (((ty - a.y) / q) * sp - a.vy) * e; a.x += a.vx * dt; a.y += a.vy * dt + sin(a.t * 3) * .3; }
    a.x = clamp(a.x, a.r * .6, this.W - a.r * .6); a.y = clamp(a.y, this.surf + a.r * .7, this.floor - a.r * .6);
    // Cermin berbalik lambat, memberi jendela untuk menembak punggungnya
    if (a.state !== 'aim' && a.state !== 'charge' && a.state !== 'dizzy' && a.stun <= 0 && a.flip <= 0 && abs(a.vx) > 8 && sign(a.vx) !== a.dir) { a.dir = sign(a.vx); a.flip = d.look === 'mirror' ? 2.6 : .5; }
    a.face += clamp(a.dir - a.face, -dt * 6, dt * 6);
  }
  private brood(a: Alien, n: number) { for (let i = 0; i < n && this.aliens.length < 14; i++) { const m = this.addAlien('mini', a.x, a.y); m.vx = rnd(-240, 240); m.vy = rnd(-160, 200); m.spawn = 0; } this.h.snd('ink'); }

  /* ---------- Pet ---------- */
  touchPet(p: Pet) {
    p.react = .9; this.h.snd('pet'); this.h.buzz(12); for (let i = 0; i < 3; i++) this.parts.push({ x: p.x + rnd(-12, 12), y: p.y - 24, vx: rnd(-20, 20), vy: rnd(-60, -30), t: .9, max: .9, r: 8, k: 'heart', c: '#ff7d9b' });
    if (p.pat <= 0) { p.pat = 2.5; if (this.syn <= 0) { this.gauge = min(1, this.gauge + .07 * (this.perk('harmony') ? 2 : 1)); if (this.gauge >= 1) this.h.tip('syn'); } }
    if (p.k === 'shark' && p.mood < 60) { if (this.money >= 20) { this.money -= 20; p.mood = 100; this.float(p.x, p.y - 34, L('Nyam! -$20', 'Yum! -$20'), '#ffd23f', 16); this.h.snd('eat'); } return; }
    if (p.k === 'clam') { if (p.open) { p.open = false; p.cd = PETS.clam.cd; const c = this.addCoin(3, p.x, p.y - 20, .7 + this.lvl * .1); this.take(c); this.coins.pop(); } return; }
    if (p.cd > 0) return; const cd = PETS[p.k].cd;
    switch (p.k) {
      case 'snail': p.act = 6; p.cd = cd; this.h.snd('dash'); break;
      case 'crab': if (!this.coins.length) return; p.act = .8; p.cd = cd; this.suck(p.x, p.y - 26, 340); this.h.snd('magnet'); break;
      case 'jelly': p.act = 1; p.cd = cd; for (const f of this.fish) f.shield = 14; this.ring(p.x, p.y, '#a8f0ff', 400); this.h.snd('shield'); break;
      case 'octo': if (!this.aliens.length) return; p.act = .8; p.cd = cd; for (const a of this.aliens) this.ink(p, a, 5); break;
      case 'shark': if (!this.aliens.length) return; p.act = 5; p.cd = cd; this.h.snd('dash'); break;
      case 'horse': p.act = 1; p.cd = cd; for (const f of this.fish) { f.hp = SPECIES[f.sp].hp[f.st]; this.sparkle(f.x, f.y, '#9dffb0', 5); } this.h.snd('shield'); break;
      case 'whale': if (!this.aliens.length) return; p.act = 1; p.cd = cd; for (const a of this.aliens) a.stun = ALIENS[a.k].boss ? 1.6 : 3.2; for (let i = 0; i < 3; i++) this.ring(p.x, p.y, '#c8d8ff', 260 + i * 160); this.h.snd('magnet'); break;
    }
  }
  private ink(p: Pet, a: Alien, t: number) { a.slow = max(a.slow, t); this.beams.push({ pts: [p.x, p.y, a.x, a.y], c: '#2c1a4d', w: 9, t: .25, max: .25, zig: false }); for (let i = 0; i < 7; i++) this.parts.push({ x: a.x + rnd(-20, 20), y: a.y + rnd(-20, 20), vx: rnd(-30, 30), vy: rnd(-30, 30), t: 1.4, max: 1.4, r: rnd(9, 20), k: 'ink', c: '#2c1a4d' }); this.h.snd('ink'); }
  synergy() { if (this.gauge < 1 || this.syn > 0) return false; this.gauge = 0; this.syn = 10; this.h.banner('SYNERGY!', L('Pet super cepat, koin tersedot, laser +40%', 'Pets go turbo, coins fly in, laser +40%'), '#ffb3e0'); this.h.snd('win'); return true; }
  private movePet(p: Pet, dt: number) {
    const fast = this.syn > 0 ? 3 : 1, near = <E extends { x: number; y: number }>(l: E[], ok: (e: E) => boolean = () => true) => { let b: E | null = null, bd = 1e9; for (const e of l) if (ok(e)) { const d = hypot(e.x - p.x, e.y - p.y); if (d < bd) { bd = d; b = e; } } return b; };
    p.ph += dt; p.cd = max(0, p.cd - dt * fast); p.pat = max(0, p.pat - dt); p.react = max(0, p.react - dt); p.act = max(0, p.act - dt); p.auto -= dt * fast; let tx = p.tx, ty = p.ty, sp = 34;
    if ((p.wt -= dt) < 0) { p.wt = rnd(3, 7); p.tx = rnd(50, this.W - 50); p.ty = this.homeY(p.k) + (this.homeY(p.k) > this.floor - 20 ? 0 : rnd(-50, 50)); }
    const pick = (r: number) => { for (const c of this.coins) if (!c.got && c.pull <= 0 && abs(c.x - p.x) < r && abs(c.y - p.y + 10) < r) this.take(c); };
    switch (p.k) {
      case 'snail': { const c = near(this.coins, c => !c.got && c.y > this.surf + (this.floor - this.surf) * .45); if (c) tx = c.x; sp = (p.act > 0 ? 210 : 56) * (fast > 1 ? 1.5 : 1); pick(32); break; }
      case 'crab': sp = 44 * fast; pick(34); break;
      case 'clam': sp = 0; if (p.cd <= 0 && !p.open) { p.open = true; this.sparkle(p.x, p.y - 14, '#ffeef4', 8); } break;
      case 'jelly': for (const f of this.fish) if (hypot(f.x - p.x, f.y - p.y) < 165) this.grow(f, dt * .055 * fast); if (p.auto <= 0) { p.auto = 9; for (const f of this.fish) if (hypot(f.x - p.x, f.y - p.y) < 165 && f.shield <= 0) f.shield = 8; } break;
      case 'octo': { const a = near(this.aliens); if (a && p.auto <= 0 && a.spawn <= 0) { p.auto = 6; this.ink(p, a, 2.4); p.act = .5; } break; }
      case 'shark': {
        const a = p.mood >= 25 ? near(this.aliens, a => a.k === 'mini') ?? near(this.aliens) : null; p.mood = max(0, p.mood - dt * (a ? 1.6 : .7)); if (p.mood < 60) this.h.tip('shark');
        if (a) { tx = a.x; ty = a.y; sp = p.act > 0 ? 340 : 190; if (hypot(a.x - p.x, a.y - p.y) < a.r + 22 && p.auto <= 0) { p.auto = p.act > 0 ? .28 : .65; this.damage(a, 13 * this.power * (p.act > 0 ? 1.4 : 1), a.x, a.y, false); this.h.snd('bite'); p.x -= p.dir * 14; } } break;
      }
      case 'horse': if (p.auto <= 0) { p.auto = 7; const f = this.fish.filter(f => f.food < 60 && !SPECIES[f.sp].meat).sort((a, b) => a.food - b.food)[0]; if (f) { tx = p.tx = clamp(f.x, 50, this.W - 50); this.pellets.push({ x: p.x + p.dir * 18, y: p.y, q: this.up.foodQ, ph: 0, rest: 0, gone: false }); p.act = .4; } } break;
      case 'whale': sp = 20; break;
    }
    const onFloor = this.homeY(p.k) > this.floor - 20; if (onFloor) ty = p.y = this.homeY(p.k); const dx = tx - p.x, dy = ty - p.y, d = hypot(dx, dy) || 1, go = d > 5 ? sp : 0, e = min(1, dt * 4); p.vx += (dx / d * go - p.vx) * e; p.vy += (dy / d * go - p.vy) * e; p.x = clamp(p.x + p.vx * dt, 26, this.W - 26); if (!onFloor) p.y = clamp(p.y + p.vy * dt, this.surf + 34, this.floor - 24); if (abs(p.vx) > 5) p.dir = sign(p.vx);
  }

  /* ---------- Breeding ---------- */
  private breedPick(f: Fish) {
    const no = (id: string, en: string) => { this.h.snd('no'); this.h.toast(L(id, en)); };
    if (f.st < 1) return no('Ikan ini masih kecil', 'This fish is still small'); if (f.breedCd > 0) return no('Ikan ini sedang istirahat', 'This fish is resting');
    if (!this.pick) { this.pick = f; f.heart = 1; this.h.snd('pet'); return; } if (this.pick === f) { this.pick = null; return; } if (this.pick.sp !== f.sp) return no('Pilih ikan yang sejenis', 'Pick the same kind of fish'); if (this.fish.length >= MAX_FISH) return no('Tangki penuh', 'The tank is full');
    const fee = this.breedFee(f.sp); if (!this.pay(fee)) return; this.pair = { a: this.pick, b: f, t: 3 }; this.pick = null; this.breedOn = false; this.h.snd('pet');
  }
  breedFee(sp: Sp) { return Math.round(SPECIES[sp].cost * .5); }
  private hatch(a: Fish, b: Fish) {
    a.breedCd = b.breedCd = 30; const r = random(), m = r < .32 ? a.m : r < .64 ? b.m : this.rollMorph(), f = this.addFish(a.sp, m, 0); f.x = (a.x + b.x) / 2; f.y = (a.y + b.y) / 2; f.grow = 1; this.sparkle(f.x, f.y, '#ffb3e0', 20); this.h.stat('bred', 1); this.h.snd('grow');
    this.float(f.x, f.y - 30, `${T(SPECIES[f.sp].name)} ${T(MORPHS[m].name)}`, '#ffd0ee', 17); this.discover(f);
  }

  /* ---------- Cuaca ---------- */
  startEvent(k: Ev) { const e = EVENTS[k]; this.ev = { k, t: e.t, dir: random() < .5 ? -1 : 1 }; this.evNext = rnd(55, 85); this.h.banner(T(e.name), T(e.info), e.c); this.h.snd('event'); }
  private popBubble(b: Bubble) {
    if (b.gone) return; b.gone = true; this.h.snd('pop'); this.h.buzz(10); const B = BUFFS[b.buff]; this.ring(b.x, b.y, B.c, b.r * 2); this.float(b.x, b.y - 12, T(B.name), B.c, 17);
    if (b.buff === 'cash') for (let i = 0; i < 5; i++) this.addCoin(any([0, 1, 1, this.lvl > 3 ? 2 : 1]), b.x, b.y, 1, 130); else if (b.buff === 'frenzy') this.frenzy = 10; else if (b.buff === 'over') this.boost = 15; else for (const f of this.fish) f.shield = 12;
  }

  /* ---------- Langkah ---------- */
  update(dt: number) {
    if (this.freeze > 0) { this.freeze -= dt; return; } const play = this.mode !== 'demo'; this.time += play ? dt : 0;
    for (const k of ['fireCd', 'magCd', 'chainT', 'frenzy', 'boost', 'syn'] as const) this[k] = max(0, this[k] - dt); this.shake = max(0, this.shake - dt * 28); if (this.chainT <= 0) this.chain = 0;
    if (this.charge) { const p = this.charge.t; this.charge.t = min(1, p + dt * (this.mod('clock') ? 1.7 : 1.15)); if (floor(p * 8) !== floor(this.charge.t * 8)) this.h.snd('charge', p); }
    for (const f of [...this.fish]) if (!f.dead) this.moveFish(f, dt); for (const c of this.coins) if (!c.got) this.moveCoin(c, dt); for (const a of this.aliens) if (!a.dead) this.moveAlien(a, dt); for (const p of this.pets) this.movePet(p, dt);
    for (const p of this.pellets) { p.ph += dt; p.y += 38 * dt; p.x += sin(p.ph * 3) * 8 * dt; if (p.y > this.floor - 4) { p.y = this.floor - 4; if ((p.rest += dt) > 2.5) p.gone = true; } }
    for (const b of this.bubbles) { b.ph += dt; b.y -= 46 * dt; b.x += sin(b.ph * 2) * 22 * dt; if (b.y < this.surf) b.gone = true; }
    if (this.pair && (this.pair.t -= dt) < 0) { const { a, b } = this.pair; this.pair = null; this.hatch(a, b); } else if (this.pair && random() < dt * 8) this.parts.push({ x: (this.pair.a.x + this.pair.b.x) / 2 + rnd(-20, 20), y: this.pair.a.y - 16, vx: 0, vy: -40, t: .9, max: .9, r: 7, k: 'heart', c: '#ff7d9b' });
    if (play && !this.over) { this.runDrone(dt); this.runThreat(dt); this.runWeather(dt); if (this.modReady >= 0) this.h.tip('mod'); }
    for (const p of this.parts) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.k === 'dot' || p.k === 'star') { p.vx *= 1 - dt * 2; p.vy *= 1 - dt * 2; } } for (const b of this.beams) b.t -= dt; for (const f of this.floats) { f.t -= dt; f.y -= 34 * dt; }
    this.fish = this.fish.filter(f => !f.dead); this.coins = this.coins.filter(c => !c.got); this.pellets = this.pellets.filter(p => !p.gone); this.aliens = this.aliens.filter(a => !a.dead); this.bubbles = this.bubbles.filter(b => !b.gone); this.parts = this.parts.filter(p => p.t > 0); this.beams = this.beams.filter(b => b.t > 0); this.floats = this.floats.filter(f => f.t > 0);
    if (this.parts.length > 260) this.parts.splice(0, this.parts.length - 260);
    if (!play || this.over) return; if (this.winT > 0 && (this.winT -= dt) <= 0) { for (const c of this.coins) this.take(c); this.over = true; this.h.win(); return; }
    if (!this.fish.length && this.winT <= 0 && this.money < SPECIES.gupi.cost && !this.coins.length) { if (this.mode === 'zen') { this.money += 300; this.h.toast(L('Hadiah laut: +$300', 'A gift from the sea: +$300')); } else { this.over = true; this.h.snd('lose'); this.h.lose(); } }
  }
  /** Bantuan sekali per tangki saat bangkrut. */
  rescue() { if (this.relief) return; this.relief = true; this.over = false; this.money = max(this.money, 100); this.addFish('gupi', 0, 1); this.addFish('gupi', 0, 1); for (const a of this.aliens) if (!ALIENS[a.k].boss) a.dead = true; this.aliens = this.aliens.filter(a => !a.dead); this.threat = 0; }
  private runDrone(dt: number) {
    if (!this.up.drone) return; const d = this.drone, hungry = this.fish.filter(f => !SPECIES[f.sp].meat && f.food < 66).sort((a, b) => a.food - b.food)[0], tx = d.n > 0 ? this.W / 2 + sin(this.time * 3) * this.W * .4 : hungry ? hungry.x : this.W / 2 + sin(this.time * .4) * this.W * .3;
    d.cd = max(0, d.cd - dt); d.vx += (clamp((tx - d.x) * 2, -260, 260) - d.vx) * min(1, dt * 3); d.x = clamp(d.x + d.vx * dt, 40, this.W - 40); const drop = () => this.pellets.push({ x: d.x + rnd(-14, 14), y: this.surf + 8, q: this.up.foodQ, ph: random() * 9, rest: 0, gone: false });
    if (d.n > 0) { if ((d.burst -= dt) <= 0) { d.burst = .11; d.n--; drop(); this.h.snd('feed'); } return; } if ((d.t -= dt) <= 0 && hungry && abs(d.x - hungry.x) < 90 && this.pellets.length < this.pelletMax + 3) { d.t = DRONE[this.up.drone]; drop(); }
  }
  private runThreat(dt: number) {
    if (this.warn) { if ((this.warn.t -= dt) <= 0) { const w = this.warn; this.warn = null; w.list.forEach((k, i) => this.addAlien(k, clamp(w.x + (i - (w.list.length - 1) / 2) * 110, 60, this.W - 60), w.y + (i % 2) * 40)); this.h.snd('roar'); this.shake = 8; this.threat = 0; } return; }
    if (this.mode === 'zen' || this.aliens.length || this.eggs >= 3 || this.winT > 0) return;
    this.threat += dt / (max(48, 76 - this.lvl * 3) * (this.wave ? 1 : 1.25)) * (this.glass === 'aegis' ? .8 : 1) * (this.has('whale') ? .8 : 1); if (this.threat > .75) for (const f of this.fish) if (random() < dt * .25) f.panic = max(f.panic, .7); if (this.threat >= 1) { this.threat = 1; this.callWave(); }
  }
  private runWeather(dt: number) {
    if (this.ev) { const e = this.ev; if ((e.t -= dt) <= 0) { this.ev = null; return; } if (e.k === 'storm' && random() < dt * 1.5) this.bubbles.push({ x: rnd(40, this.W - 40), y: this.floor, r: rnd(19, 27), buff: any(this.mode === 'zen' ? ['cash', 'cash', 'frenzy', 'shield'] as Buff[] : ['cash', 'cash', 'frenzy', 'over', 'shield'] as Buff[]), ph: random() * 9, gone: false }); return; }
    if (this.boss || this.eggs >= 3 || this.time < 45) return; if ((this.evNext -= dt) <= 0) this.startEvent(any(['current', 'surge', 'storm'] as Ev[]));
  }

  /* ---------- Efek ---------- */
  float(x: number, y: number, s: string, c: string, z: number) { if (this.floats.length > 40) this.floats.shift(); this.floats.push({ x: clamp(x, 34, this.W - 34), y, s, c, z, t: 1 }); }
  ring(x: number, y: number, c: string, r: number) { this.parts.push({ x, y, vx: 0, vy: 0, t: .5, max: .5, r, k: 'ring', c }); }
  sparkle(x: number, y: number, c: string, n: number) { for (let i = 0; i < n; i++) { const a = random() * 7, v = rnd(30, 170), t = rnd(.3, .8); this.parts.push({ x, y, vx: cos(a) * v, vy: sin(a) * v, t, max: t, r: rnd(2, 5), k: random() < .4 ? 'star' : 'dot', c }); } }
  puff(x: number, y: number, n: number) { for (let i = 0; i < n; i++) { const t = rnd(.6, 1.5); this.parts.push({ x: x + rnd(-14, 14), y: y + rnd(-10, 10), vx: rnd(-30, 30), vy: rnd(-90, -30), t, max: t, r: rnd(3, 8), k: 'bub', c: '#dffaff' }); } }
  private splash(x: number) { this.puff(x, this.surf + 14, 12); this.ring(x, this.surf + 6, '#ffffff', 50); }
}
function near(px: number, py: number, x0: number, y0: number, x1: number, y1: number) { const dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy, t = l ? clamp(((px - x0) * dx + (py - y0) * dy) / l, 0, 1) : 0; return { x: x0 + dx * t, y: y0 + dy * t }; }
function seg(px: number, py: number, x0: number, y0: number, x1: number, y1: number) { const q = near(px, py, x0, y0, x1, y1); return hypot(px - q.x, py - q.y); }
