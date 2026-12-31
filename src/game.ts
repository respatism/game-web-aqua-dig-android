import * as C from './config';
import { World, hash } from './world';
import { Save, Contract } from './save';
import { Sound } from './audio';
import { Input } from './input';
import { T } from './i18n';
import { plan } from './nav';

const { W, H, OFF, DOCKX, DX, DY } = C;
const rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
const pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0];
export const OPP = [2, 3, 0, 1];

export interface Creature { d: C.CreatureDef; x: number; y: number; cx: number; cy: number; ox: number; oy: number; k: number; moving: boolean; dir: number; hp: number; max: number; hit: number; mad: boolean; wait: number; t: number; alpha: boolean; stun: number }
export interface Fall { x: number; y: number; wait: number; done?: boolean }
export interface Bomb { x: number; y: number; t: number; max: number; r: number; mine: boolean }
export interface Item { x: number; y: number; t: number; vx: number; vy: number }
export interface Part { x: number; y: number; vx: number; vy: number; life: number; max: number; s: number; col: string; kind: 'chip' | 'bub' | 'spark' | 'fire' | 'ring' | 'ore'; o?: number }
export interface Txt { x: number; y: number; s: string; col: string; t: number; big: boolean }
export interface Stats { power: number; o2: number; hp: number; safe: number; cap: number; speed: number; light: number; magnet: number }
export interface Receipt { rows: { ore: number; n: number; sum: number }[]; total: number; rate: number }

export interface Hooks {
  toast(msg: string, kind?: 'info' | 'warn' | 'good' | 'quest'): void;
  tip(id: string, msg: string): void;
  quest(ch: number, goals: C.Goal[], pay: number, end: boolean): void; dock(r: Receipt, up: boolean): void; station(b: number, r: Receipt, first: boolean): void;
  relic(id: number): void; dead(cause: string, lost: number): void; win(): void; biome(b: number): void; sky(title: string, hint: string, col: string): void; save(): void;
}

export const has = (s: Save, k: C.BonusKey) => s.relics.reduce((a, id) => a + (C.RELICS[id].k === k ? C.RELICS[id].v : 0), 0);
export const sets = (s: Save) => [0, 1, 2, 3, 4].filter(b => [0, 1, 2].every(i => s.relics.includes(b * 3 + i))).length;
/** Nilai modul bila terpasang, 0 bila tidak. */
export const mod = (s: Save, id: C.ModId) => s.on.includes(id) ? C.modOf(id).v[(s.mods[id] ?? 1) - 1] : 0;
export const goalNow = (s: Save, g: C.Goal) => g.k === 'depth' ? s.best : g.k === 'relic' ? s.relics.length : g.k === 'job' ? s.done : g.k === 'heart' ? s.tier + (s.won ? 1 : 0) : g.k === 'sell' ? s.earned : g.k === 'up' ? s.bought
  : g.k === 'station' ? Math.max(0, ...s.stations) : g.k === 'fleet' ? Object.values(s.ships).filter(Boolean).length : g.k === 'mod' ? Object.keys(s.mods).length : g.k === 'mark' ? Math.max(...Object.values(s.ships)) : s.stat[g.k];
type Levels = Save['lv'];
/** Level terbaik tiap bagian di seluruh armada. */
export const fleetBest = (s: Save): Levels => { const m = { ...s.lv }; for (const q of C.SHIPS) if (s.ships[q.id] && s.lvs[q.id] && q.id !== s.ship) for (const k in m) m[k as C.UpKey] = Math.max(m[k as C.UpKey], s.lvs[q.id]![k as C.UpKey]); return m; };
/** Level sebuah kapal; yang belum dimiliki memakai level warisannya. */
export const levelsOf = (s: Save, id: C.ShipId): Levels => { if (id === s.ship) return s.lv; if (s.ships[id]) return s.lvs[id] ?? s.lv; const m = fleetBest(s); for (const k in m) m[k as C.UpKey] = Math.max(0, m[k as C.UpKey] - C.INHERIT); return m; };
/** Bab yang sedang berjalan (sama dengan jumlah bab bila semuanya tamat). */
export const chapterOf = (s: Save) => { const i = C.STORY.findIndex((c, ch) => c.goals.some((_, k) => !s.quest.includes(C.questId(ch, k)))); return i < 0 ? C.STORY.length : i; };
/** Misi yang dilacak di layar: pilihan pemain, atau misi pertama yang belum selesai. */
export const tracked = (s: Save) => { const ch = chapterOf(s), c = C.STORY[ch]; if (!c) return null; const open = c.goals.map((g, i) => ({ g, id: C.questId(ch, i) })).filter(q => !s.quest.includes(q.id)); return open.find(q => q.id === s.pin) ?? open[0]; };
export const met = (s: Save, g?: C.Goal) => !g || goalNow(s, g) >= g.n;
export const slotsOf = (s: Save) => 2 + C.SLOT_AT.filter(g => met(s, g)).length;
export function statsOf(s: Save): Stats {
  const l = s.lv, q = C.shipOf(s.ship), mk = 1 + (Math.max(1, s.ships[s.ship]) - 1) * .1, pc = (id: C.ModId) => 1 + mod(s, id) / 100;
  return {
    power: C.T_DRILL[l.drill] * (1 + has(s, 'drill')) * q.power * mk * pc('abyss'), o2: Math.round(C.T_O2[l.oxy] * (1 + has(s, 'o2')) * q.o2 * mk), hp: Math.round(C.T_HP[l.hull] * (1 + has(s, 'hp')) * q.hp * mk),
    safe: C.T_SAFE[l.hull], cap: Math.round((C.T_CARGO[l.cargo] + has(s, 'cargo')) * q.cap * mk * pc('press')), speed: C.calmSpeed(C.T_SPEED[l.engine] * (1 + has(s, 'speed')) * q.speed * (1 + (mk - 1) / 2) * pc('turbo')) * C.PACE[s.set.pace],
    light: C.T_LIGHT[l.lamp] * (1 + has(s, 'light')) * q.light * pc('eyes'), magnet: l.cargo >= 2 ? 2.2 : .75,
  };
}
/** Zona terdalam yang pernah dicapai (0 sampai 4). */
export const deepest = (s: Save) => Math.min(C.ZONES - 1, Math.floor(s.best / C.M / C.ZONE));
export const hasMats = (s: Save, need: number[]) => need.every((n, i) => s.mat[i] >= n);
export function price(s: Save, ore: number) {
  const o = C.ORES[ore], se = C.seasonAt(s.clock); let m = 1 + has(s, 'sell') + sets(s) * .05 + s.tier * .5 + mod(s, 'midas') / 100;
  if (se === 1) m *= 1.15;
  if (se === 3 && o.cat === 'permata') m *= 1.25;
  if ((o.cat === 'laut' || o.cat === 'logam') && s.lv.cargo >= 3) m *= 1.2;
  if (o.cat === 'permata') m *= (s.lv.cargo >= 4 ? 1.25 : 1) * (1 + has(s, 'gem'));
  if (o.cat === 'artefak' && s.lv.cargo >= 5) m *= 1.6;
  return Math.round((ore === C.MOON ? C.MOON_VAL[deepest(s)] : ore === C.TIDE ? C.TIDE_VAL[deepest(s)] : o.val) * m);
}

export class Game {
  w!: World; st!: Stats;
  mode: 'title' | 'play' | 'panel' | 'rise' | 'dead' = 'title';
  t = 0;
  p = { x: DOCKX, y: 0, cx: DOCKX, cy: 0, ox: DOCKX, oy: 0, k: 1, moving: false, dir: 1, flip: 1, hp: 1, o2: 1, shield: 0, inv: 0, drilling: 0, load: 0, reserve: true, sonar: 0, push: false, cd: 0, cdMax: 1, uses: 0, shell: 0, slip: 0, flare: 0, dash: 0, phoenix: true };
  creatures: Creature[] = []; falls: Fall[] = []; bombs: Bomb[] = []; items: Item[] = []; parts: Part[] = []; texts: Txt[] = [];
  combo = 0; comboT = 0; fever = 0; feverT = 0; shake = 0; hurtFlash = 0; riseT = 0; private riseY = 0; private riseLen = 1;
  /** Efek singkat untuk renderer: tentakel Octo dan petir modul. */
  arms: { x: number; y: number; t: number }[] = []; bolts: { x: number; y: number; tx: number; ty: number; t: number }[] = [];
  private tHurt = 0; private tGoal = 0; private dug = 0; private echoing = false; private dashDir = 0;
  private dig = { x: -1, y: -1, k: 0 };
  private tSpawn = 0; private tScan = 0; private tLow = 0; private tClank = 0; private tBub = 0; private tPart = 0; private tSave = 0; private lastBiome = -1; private shown = 0;
  private tKelp = 0; private tQuake = 0; private tIce = 0; private tMoon = 0; private wasNight = false; private wasSeason = -1; private bossDay = -1; ink = 0;
  get season() { return C.seasonAt(this.s.clock); }
  get night() { return C.isNight(this.s.clock); }
  get dig0() { return this.dig; }

  constructor(public s: Save, public input: Input, public snd: Sound, public hk: Hooks) { this.boot(s); }

  boot(s: Save) {
    this.s = s;
    const fresh = !s.grid;
    this.w = new World(s.seed, C.RELICS.map((_, i) => i).filter(i => !s.relics.includes(i)), s.grid);
    if (fresh) s.grid = this.w.dump();
    while (s.contracts.length < 3) s.contracts.push(this.newContract());
    for (const q of [...C.SHIPS, ...C.MODS]) if (met(s, q.need) && !s.seen.includes(q.id)) s.seen.push(q.id); // simpanan lama: tanpa rentetan pengumuman
    s.on = s.on.slice(0, slotsOf(s)); this.restat(); this.clear(); this.reload();
    const p = this.p;
    p.hp = s.p.hp > 0 ? Math.min(s.p.hp, this.st.hp) : this.st.hp; p.o2 = s.p.o2 > 0 ? Math.min(s.p.o2, this.st.o2) : this.st.o2;
    if (this.w.solid(s.p.x, s.p.y)) this.place(DOCKX, 0); else this.place(s.p.x, s.p.y);
    this.wasNight = this.night; this.wasSeason = this.season; this.dress(); this.ink = 0; this.bossDay = -1;
    this.lastBiome = s.p.y >= OFF ? C.biomeAt(s.p.y) : -1; this.ev = null;
  }
  restat() { this.st = statsOf(this.s); }
  private reload() { const p = this.p; p.cd = p.uses = p.shell = p.slip = p.flare = p.dash = 0; p.phoenix = true; }
  get markNow() { return Math.max(1, this.s.ships[this.s.ship]); }
  private clear() { this.arms = []; this.bolts = []; this.creatures = []; this.falls = []; this.bombs = []; this.items = []; this.parts = []; this.texts = []; this.combo = this.fever = this.feverT = 0; }
  place(x: number, y: number) { const p = this.p; p.x = p.cx = p.ox = x; p.y = p.cy = p.oy = y; p.k = 1; p.moving = false; this.dig.x = -1; }
  sync() { // salin keadaan ke simpanan
    const p = this.p; for (const f of this.falls) if (!f.done && f.wait <= 0 && this.w.get(f.x, Math.floor(f.y)) === C.EMPTY) this.w.set(f.x, Math.floor(f.y), C.BOULDER);
    this.s.grid = this.w.dump(); this.s.p = { x: p.cx, y: p.cy, hp: p.hp, o2: p.o2 };
  }
  get load() { return this.s.cargo.reduce((a, b) => a + b, 0); }
  get zone() { return C.biomeAt(this.p.cy); }
  get grade() { return C.GRADE[this.zone] * (1 + this.s.tier * .3); }

  // ---------- Skill kapal ----------
  /** Benar bila titik dunia itu tepat di kapal (dan bukan di makhluk yang menempel). */
  onShip(wx: number, wy: number) { const p = this.p, d = Math.hypot(p.x + .5 - wx, p.y + .5 - wy); return this.mode === 'play' && d < .7 && !this.creatures.some(c => Math.hypot(c.x + .5 - wx, c.y + .5 - wy) < d); }
  cast() {
    if (this.mode !== 'play') return;
    const p = this.p, s = this.s, id = s.ship, mk = this.markNow, st = this.st, q = C.shipOf(id), no = (t: string) => { this.snd.deny(); this.text(p.x, p.y - .7, t, '#ffd3cc'); };
    if (id === 'goldfin') {
      if (p.uses >= mk) return no(T('Used up this dive'));
      if (p.o2 > st.o2 * .95 && (mk < 3 || p.hp > st.hp * .95)) return no(T('Not needed yet'));
      p.uses++; p.o2 = Math.min(st.o2, p.o2 + 15); if (mk >= 3) p.hp = Math.min(st.hp, p.hp + st.hp * .3);
      this.text(p.x, p.y - 1.1, '+15 O₂', '#a5f3ff', true); this.ring(p.x, p.y, '#a5f3ff', 2.4); this.snd.bubble();
      for (let i = 0; i < 16; i++) this.part({ x: p.x + rnd(.5, -.5), y: p.y + rnd(.4, -.4), vx: rnd(1.5, -1.5), vy: rnd(-1, -3), kind: 'bub', s: rnd(.16, .06), life: 1 });
      return this.hail(q);
    }
    if (p.cd > 0) return no(T('{0} s', Math.ceil(p.cd)));
    if (id === 'narwhal') { p.dash = [6, 9, 12][mk - 1]; this.dashDir = p.dir; this.snd.rise(); this.shake = Math.max(this.shake, .4); }
    if (id === 'hermit') { p.shell = [4, 6, 8][mk - 1]; this.snd.shield(); this.ring(p.x, p.y, '#ffd9a6', 2); }
    if (id === 'manta') { p.slip = [5, 7, 9][mk - 1]; this.snd.rise(); this.ring(p.x, p.y, '#96f5ff', 2.4); }
    if (id === 'lantern') {
      p.flare = 8; p.sonar = Math.max(p.sonar, 8); this.snd.sonar(); this.snd.fever(); this.ring(p.x, p.y, '#ffe45c', 10);
      for (const c of [...this.creatures]) if (Math.hypot(c.x - p.x, c.y - p.y) < 10) { c.stun = [3, 5, 5][mk - 1]; if (mk >= 3) { c.hp -= st.power * 2.5; c.hit = .4; if (c.hp <= 0) this.kill(c); } }
    }
    if (id === 'octo' && !this.grab([4, 5, 7][mk - 1], mk >= 3)) return no(this.load >= st.cap ? T('Cargo full!') : T('Nothing in reach'));
    p.cdMax = p.cd = (id === 'narwhal' && mk >= 3 ? 8 : q.cd) * (1 - mod(s, 'clock') / 100); this.hail(q);
  }
  private hail(q: C.Ship) { this.text(this.p.x, this.p.y - .8, T(q.skill) + '!', '#fff', true); this.vibe([20, 30, 40]); }
  private grab(r: number, chests: boolean) {
    const p = this.p, w = this.w, hit: [number, number, number][] = []; let n = 0;
    for (let y = p.cy - r; y <= p.cy + r; y++) for (let x = Math.max(0, p.cx - r); x <= Math.min(W - 1, p.cx + r); x++) { const t = w.get(x, y), d = Math.hypot(x - p.x, y - p.y); if (d <= r && (t >= C.ORE || t === C.BUBBLE || (chests && t === C.CHEST))) hit.push([d, x, y]); }
    this.echoing = true;
    for (const [, x, y] of hit.sort((a, b) => a[0] - b[0])) {
      const t = w.get(x, y); if (t >= C.ORE && this.load >= this.st.cap) continue; n++; this.arms.push({ x, y, t: .5 });
      if (t === C.BUBBLE) this.popBubble(x, y); else if (t === C.CHEST) this.breakTile(x, y, false); else { w.set(x, y, C.EMPTY); this.chips(x, y, this.colOf(t, y), 5); this.collect(t - C.ORE, x, y); }
    }
    this.items = this.items.filter(i => { if (this.load >= this.st.cap || Math.hypot(i.x - p.x, i.y - p.y) > r) return true; n++; this.arms.push({ x: i.x, y: i.y, t: .5 }); this.collect(i.t, i.x, i.y); return false; });
    this.echoing = false; return n;
  }
  private updateSkill(dt: number) {
    const p = this.p;
    for (const k of ['shell', 'slip', 'flare'] as const) p[k] = Math.max(0, p[k] - dt);
    if (p.cd > 0 && (p.cd -= dt) <= 0) { p.cd = 0; this.ring(p.x, p.y, '#ffe45c', 1.4); this.snd.click(); }
    for (const a of this.arms) a.t -= dt; this.arms = this.arms.filter(a => a.t > 0);
    for (const b of this.bolts) b.t -= dt; this.bolts = this.bolts.filter(b => b.t > 0);
    if ((this.tGoal += dt) > .5) { this.tGoal = 0; this.goals(); }
  }
  /** Mengumumkan kapal, modul, dan slot yang baru terbuka. */
  private goals() {
    const s = this.s; if (this.quests()) return;
    for (const q of C.SHIPS) if (!s.seen.includes(q.id) && met(s, q.need)) { s.seen.push(q.id); this.hk.sky(q.name, 'A new ship is waiting in the Hangar.', q.col); this.snd.relic(); return; }
    for (const m of C.MODS) if (!s.seen.includes(m.id) && met(s, m.need)) { s.seen.push(m.id); this.hk.toast(T('New in the Lab: {0}', T(m.name)), 'good'); this.snd.upgrade(); return; }
  }
  /** Membayar misi yang baru tercapai. Yang selesai bersamaan digabung menjadi satu kabar. */
  quests() {
    const s = this.s, ch = chapterOf(s), c = C.STORY[ch]; if (!c) return 0;
    const ok = c.goals.map((g, i) => [g, C.questId(ch, i)] as const).filter(([g, id]) => !s.quest.includes(id) && met(s, g)); if (!ok.length) return 0;
    let pay = c.pay * ok.length; for (const [, id] of ok) s.quest.push(id); const end = chapterOf(s) !== ch;
    if (end) { pay += c.pay * 2; for (const g of C.GADGETS) s.gad[g.key] = Math.min(C.GAD_MAX, s.gad[g.key] + 1); }
    this.money(pay); this.hk.quest(ch, ok.map(q => q[0]), pay, end); if (end) { this.snd.relic(); this.ring(this.p.x, this.p.y, '#ffd23f', 5); this.vibe([40, 40, 40, 40, 160]); } else this.snd.chest();
    return pay;
  }
  getShip(id: C.ShipId) {
    const q = C.shipOf(id), s = this.s; if (s.ships[id] || !met(s, q.need) || s.money < q.cost) return false;
    const lv = levelsOf(s, id); s.money -= q.cost; s.ships[id] = 1; s.lvs[id] = { ...lv }; return this.setShip(id);
  }
  setShip(id: C.ShipId) { const s = this.s; if (!s.ships[id]) return false; if (id !== s.ship) { const lv = { ...levelsOf(s, id) }; s.lvs[s.ship] = s.lv; delete s.lvs[id]; s.lv = lv; s.ship = id; } this.refill(); return true; }
  markUp() {
    const s = this.s, m = s.ships[s.ship]; if (m >= 3 || s.best < C.MARK_DEPTH[m - 1] || s.money < C.MARK_COST[m - 1] || !hasMats(s, C.MARK_MATS[m - 1])) return false;
    C.MARK_MATS[m - 1].forEach((n, i) => s.mat[i] -= n); s.money -= C.MARK_COST[m - 1]; s.ships[s.ship]++; this.refill(); return true;
  }
  modCost(m: C.Mod) { return m.cost * C.RANK_COST[this.s.mods[m.id] ?? 0]; }
  buyMod(id: C.ModId) {
    const m = C.modOf(id), s = this.s, r = s.mods[id] ?? 0, c = this.modCost(m); if (r >= 3 || !met(s, m.need) || s.money < c || !hasMats(s, C.modMats(m, r))) return false;
    C.modMats(m, r).forEach((n, i) => s.mat[i] -= n); s.money -= c; s.mods[id] = r + 1; if (!r && s.on.length < slotsOf(s)) s.on.push(id); this.refill(); return true;
  }
  toggleMod(id: C.ModId) {
    const s = this.s, i = s.on.indexOf(id); if (i < 0 && (!s.mods[id] || s.on.length >= slotsOf(s))) return false;
    if (i < 0) s.on.push(id); else s.on.splice(i, 1); this.refill(); return true;
  }

  // ---------- Autopilot (mode tap) ----------
  goal: { x: number; y: number; c?: Creature; home?: boolean } | null = null; path: number[] = []; waiting = false;
  private want = -1; private halted = false; private calm = new Set<Creature>(); private warned = { air: false, full: false, deep: false };

  /** Menuju titik dunia. Tap baru berarti pemain sudah melihat bahaya di sekitar, jadi makhluk yang sudah dekat tidak menghentikan kapal lagi. */
  goTo(wx: number, wy: number, fresh: boolean) {
    if (this.mode !== 'play') return;
    const p = this.p; let x = Math.max(0, Math.min(W - 1, Math.floor(wx))), y = Math.max(0, Math.min(H - 1, Math.floor(wy)));
    if (fresh) {
      this.halted = false; this.calm = new Set(this.creatures.filter(c => Math.hypot(c.x - p.x, c.y - p.y) < 5));
      const c = this.creatures.find(c => Math.hypot(c.x + .5 - wx, c.y + .5 - wy) < (c.d === C.BOSS ? 1.1 : .8)); if (c) { this.goal = { x: Math.round(c.x), y: Math.round(c.y), c }; this.replan(); return; }
    } else if (this.halted || this.goal?.c || (this.goal && this.goal.x === x && this.goal.y === y)) return;
    if (wy < .6 && Math.abs(x - DOCKX) <= 3) { x = DOCKX; y = 0; } // tap kapal induk = pulang
    if (x === p.cx && y === p.cy) { this.goal = null; this.path = []; return; }
    this.goal = { x, y }; const t = this.w.get(x, y);
    if (!this.replan()) { // tak terjangkau: pergi ke petak terdekat yang bisa dicapai
      const k = this.path[this.path.length - 1], req = C.HARD_REQ[C.biomeAt(y)];
      if (fresh) this.text(x, y, t === C.HARD && this.s.lv.drill < req ? T('Needs {0} drill', T(C.UPGRADES[0].tiers[req])) : T('No way through'), '#ffd3cc');
      this.goal = k === undefined ? null : { x: k % W, y: (k / W) | 0 };
    }
  }
  /** Tombol kapal induk: pulang lewat jalur tercepat. Tidak berhenti karena musuh, sebab diam di tengah jalan justru membuang udara. */
  goHome() {
    if (this.mode !== 'play') return;
    if (this.goal?.home) { this.goal = null; this.path = []; this.halted = true; return; }
    this.goal = { x: DOCKX, y: 0, home: true }; this.halted = true; this.replan(); this.snd.click();
  }
  private replan() { const g = this.goal!, r = plan(this.p.cx, this.p.cy, g.x, g.y, this.enterCost); this.path = r.path; return r.found; }
  /** Perkiraan detik untuk masuk ke satu petak, ditambah hukuman untuk yang berbahaya. */
  private enterCost = (x: number, y: number, dir: number) => {
    const w = this.w, t = w.get(x, y), lv = this.s.lv, g = this.goal, end = !!g && g.x === x && g.y === y, cu = w.current(x, y); let s = 1 / this.st.speed;
    if (t === C.BEDROCK || (t === C.HARD && lv.drill < C.HARD_REQ[C.biomeAt(y)]) || ((t === C.MINE || t === C.HEART) && !end)) return Infinity;
    if (cu && (dir === 1 || dir === 3) && (dir === 1 ? 1 : -1) !== cu && lv.engine < 2) s *= 2.6;
    if (C.isSolid(t)) s += this.hardness(t, y) / this.st.power + .04;
    if (t === C.MAGMA && lv.drill < 4) s += 6;
    if (!end && (t === C.STATION || (y === 0 && Math.abs(x - DOCKX) <= 2))) s += 8; // jangan mampir tanpa diminta
    if (w.get(x, y - 1) === C.BOULDER) s += 1.2;
    if (this.bombs.some(b => Math.hypot(b.x - x, b.y - y) < b.r)) s += 3;
    return s;
  };
  halt(why = '') { if (!this.goal) return; this.goal = null; this.path = []; this.halted = true; if (why) { this.text(this.p.x, this.p.y - .7, why, '#ffd3cc', true); this.snd.deny(); this.vibe(35); } }
  private clearLine(x: number, y: number) { const p = this.p, n = Math.ceil(Math.hypot(x - p.x, y - p.y) * 2); for (let i = 1; i < n; i++) if (this.w.solid(Math.round(p.x + (x - p.x) * i / n), Math.round(p.y + (y - p.y) * i / n))) return false; return true; }
  /** Alasan untuk berhenti total di tengah jalan. */
  private watch() {
    const g = this.goal, p = this.p, st = this.st, q = this.warned; if (!g) return;
    const up = g.y < p.cy, low = p.o2 < st.o2 * .25, full = this.load >= st.cap, deep = p.cy - OFF >= st.safe;
    const news = { air: low && !q.air && !up, full: full && !q.full && !up, deep: deep && !q.deep && !up }; if (!low) q.air = false; if (!full) q.full = false; if (!deep) q.deep = false;
    const foe = this.creatures.find(c => c !== g.c && !this.calm.has(c) && Math.hypot(c.x - p.x, c.y - p.y) < (c.d === C.BOSS ? 5.5 : 3.4) && this.clearLine(c.x, c.y));
    if (foe && !g.home) { this.calm.add(foe); this.halt(T('Enemy!')); this.hk.tip('auto', T('Autopilot stopped. Tap again to push on, or tap the creature to attack.')); }
    else if (news.air) { q.air = true; this.halt(T('Low air!')); } else if (news.deep) { q.deep = true; this.halt(T('Too deep!')); } else if (news.full) { q.full = true; this.halt(T('Cargo full!')); }
  }
  /** Bahaya sesaat di petak berikutnya: tunggu sampai lewat. */
  private risky(x: number, y: number) {
    const p = this.p, w = this.w;
    if (this.falls.some(f => f.x === x && f.x !== p.cx && f.y < y + .5 && y - f.y < 7)) return true;
    if (this.bombs.some(b => Math.hypot(b.x - x, b.y - y) < b.r + .3 && Math.hypot(b.x - p.cx, b.y - p.cy) >= b.r)) return true;
    for (let i = 1; i <= 4; i++) { const t = w.get(x, y + i); if (t === C.VENT) return x !== p.cx && w.get(x, y) !== C.VENT && this.ventPhase(x, y + i) > 0 && this.ventReach(x, y + i) >= i; if (C.isSolid(t)) break; }
    return false;
  }
  /** Arah kemudi saat ini: tombol/joystick selalu menang atas autopilot. */
  private steer() {
    const p = this.p, m = this.input.dir; this.waiting = false;
    if (m >= 0) { this.goal = null; this.path = []; return m; }
    const g = this.goal; if (!g) return -1;
    if (p.moving) { const d = this.dirOf(p.cx - p.ox, p.cy - p.oy); return this.path.length && this.path[0] === p.oy * W + p.ox ? OPP[d] : d; }
    if (g.c) {
      if (!this.creatures.includes(g.c)) { this.goal = null; this.path = []; return -1; }
      const dx = g.c.x - p.cx, dy = g.c.y - p.cy; g.x = Math.round(g.c.x); g.y = Math.max(1, Math.round(g.c.y));
      if (Math.hypot(dx, dy) < 1.3) return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
    } else if (p.cx === g.x && p.cy === g.y) { this.goal = null; this.path = []; return -1; }
    if (this.path[0] === p.cy * W + p.cx) this.path.shift();
    const k = this.path[0], near = k !== undefined && Math.abs(k % W - p.cx) + Math.abs(((k / W) | 0) - p.cy) === 1;
    // Rute dihitung ulang tiap tiba di petak, karena batu, rumput laut, dan bom mengubah peta
    if (!near || this.stale) { this.stale = false; if (!this.replan() && !g.c && !this.path.length) { this.goal = null; return -1; } }
    const n = this.path[0]; if (n === undefined) { if (!g.c) this.goal = null; return -1; }
    const x = n % W, y = (n / W) | 0; if (this.risky(x, y)) { this.waiting = true; return -1; }
    return this.dirOf(x - p.cx, y - p.cy);
  }
  private stale = false;

  // ---------- Siang, malam, musim ----------
  /** Menyesuaikan dunia dengan musim: es hanya di musim dingin, rumput laut hanya di musim semi. */
  private dress() {
    const g = this.w.g, se = this.season;
    for (let i = 0; i < g.length; i++) if ((g[i] === C.ICE && se !== 3) || (g[i] === C.KELP && se !== 0)) g[i] = C.EMPTY;
    if (se === 3) this.freeze(0);
  }
  private freeze(gap: number) { for (let y = 2; y <= 3; y++) for (let x = 0; x < W; x++) if (Math.abs(x - this.p.cx) + Math.abs(y - this.p.cy) > gap && !(x === this.p.ox && y === this.p.oy)) this.w.set(x, y, C.ICE); }
  /** Istirahat di dermaga: lompat ke pagi berikutnya atau ke malam. */
  rest(toNight: boolean) {
    const s = this.s, d = Math.floor(s.clock / C.DAY), k = s.clock % C.DAY / C.DAY;
    s.clock = toNight ? (d + (k < C.NIGHT0 ? 0 : 1) + C.NIGHT0 + .01) * C.DAY : (d + 1) * C.DAY + 1;
    this.wasNight = this.night; this.wasSeason = this.season; this.dress(); this.tideTurn(); this.sync();
  }
  // ---------- Pasang Emas dan acara perairan dangkal ----------
  /** Acara yang sedang berlangsung. `n`: langkah tersisa, `t`: detik tersisa. */
  ev: { d: C.SeaEvent; x: number; y: number; dir: number; n: number; t: number; tick: number } | null = null;
  private lastEv = '';
  /** Hari baru: ambar kemarin hanyut, ambar baru datang ke satu zona yang sudah dilewati. */
  private tideTurn() {
    const s = this.s, day = Math.floor(s.clock / C.DAY), top = deepest(s), g = this.w.g, p = this.p; if (s.tide.day === day || !top) return;
    for (let i = 0; i < g.length; i++) if (g[i] === C.ORE + C.TIDE) g[i] = C.SOFT;
    const pool = Array.from({ length: top }, (_, i) => i).filter(i => top === 1 || i !== s.tide.zone), zone = pick(pool); s.tide = { day, zone, at: rnd(.45, .12), done: false };
    const spot = (x: number, y: number) => { const t = this.w.get(x, y); return (t === C.SOFT || t === C.MED || (t === C.EMPTY && !this.w.current(x, y) && Math.abs(x - DOCKX) > 3)) && Math.hypot(x - p.cx, y - p.cy) > 3 && !(x === p.ox && y === p.oy); };
    for (let n = 0, i = 0; n < C.TIDE_N && i < 900; i++) { // berkelompok tiga-tiga, supaya enak dirangkai jadi kombo
      const x = (Math.random() * W) | 0, y = OFF + zone * C.ZONE + 4 + ((Math.random() * (C.ZONE - 9)) | 0);
      for (const [a, b] of [[0, 0], [1, 0], [0, 1]]) if (n < C.TIDE_N && spot(x + a, y + b)) { this.w.set(x + a, y + b, C.ORE + C.TIDE); n++; }
    }
    this.hk.sky('Golden Tide', T('Fresh amber washed into {0}. It drifts off at dawn.', T(C.BIOMES[zone].name)), '#ffc24d'); this.hk.tip('tide', T('Amber is worth more the deeper your record is, so the shallows stay worth a visit.'));
  }
  get tideLeft() { let n = 0; for (const t of this.w.g) if (t === C.ORE + C.TIDE) n++; return n; }
  get evPay() { return Math.round(C.EVENT_PAY[deepest(this.s)] * (1 + this.s.tier * .5)); }
  startEvent(id?: C.EventId) {
    const s = this.s, top = deepest(s), d = id ? C.EVENTS.find(e => e.id === id)! : pick(C.EVENTS.filter(e => e.id !== this.lastEv)); this.lastEv = d.id; s.tide.done = true;
    let x = DOCKX, y = 4; if (d.id !== 'whale') {
      const z = Math.min(top - 1, Math.random() < .6 ? 0 : 1); x = 5 + ((Math.random() * (W - 10)) | 0); y = OFF + Math.max(0, z) * C.ZONE + 10 + ((Math.random() * 38) | 0);
      for (let j = -1; j <= 1; j++) for (let i = -4; i <= 4; i++) { const t = this.w.get(x + i, y + j); if (t === C.SOFT || t === C.MED || t === C.HARD || t === C.BOULDER || t === C.KELP) this.w.set(x + i, y + j, C.EMPTY); } // ruang terbuka di sekitarnya
    }
    this.ev = { d, x, y, dir: 1, n: d.n, t: C.EVENT_TIME, tick: 0 }; this.hk.sky(d.name, d.hint, d.col); this.snd.rise(); this.vibe([40, 40, 40]);
  }
  private updateEvent(dt: number) {
    const s = this.s, p = this.p, st = this.st;
    if (!this.ev) { if (deepest(s) && !s.tide.done && s.clock % C.DAY / C.DAY >= s.tide.at && this.t > 3) this.startEvent(); return; }
    const e = this.ev, coin = (n: number) => { n = Math.round(n); this.money(n); this.text(p.x, p.y - .8, `+${n}`, '#ffe45c', true); };
    if ((e.t -= dt) <= 0) { this.creatures = this.creatures.filter(c => c.d.key !== 'raider'); this.ev = null; this.hk.toast(T('{0} is gone.', T(e.d.name))); return; }
    if (e.d.id === 'whale') { e.x += e.dir * dt * 1.2; if (e.x > W - 4) e.dir = -1; if (e.x < 3) e.dir = 1; }
    if (e.d.id === 'raid') {
      if (Math.abs(p.cy - e.y) < 9 && !this.creatures.some(c => c.d.key === 'raider')) {
        const free: number[][] = []; for (let y = e.y - 1; y <= e.y + 1; y++) for (let x = e.x - 4; x <= e.x + 4; x++) if (x >= 0 && x < W && !this.w.solid(x, y) && Math.hypot(x - p.x, y - p.y) > 1.5) free.push([Math.hypot(x - p.x, y - p.y), x, y]);
        for (const [, x, y] of free.sort((q, r) => r[0] - q[0]).slice(0, e.n)) {
          const c = this.spawnOf({ ...C.RAIDER, dmg: Math.max(12, st.hp * .1) }, x, y); c.hp = c.max = st.power * 2.4; this.creatures.push(c);
        }
      }
      return;
    }
    const near = e.d.id === 'wreck' ? Math.abs(p.x - e.x) < 3 && Math.abs(p.y - e.y) < 1.8 : Math.hypot(p.x - e.x, (p.y - e.y) * 1.2) < 3.4;
    if (!near || (e.tick += dt) < .6) return; e.tick = 0;
    if (e.d.id === 'wreck') { if (this.load < st.cap) this.collect(C.TIDE, e.x, e.y); else coin(price(s, C.TIDE) * .75); this.chips(e.x + rnd(2, -2), e.y, '#a87848', 6); }
    else { coin(this.evPay / 12); p.o2 = Math.min(st.o2, p.o2 + st.o2 * .12); this.ring(e.x, e.y, '#a5e8ff', 3); this.snd.gem(C.EVENTS[1].n - e.n); }
    this.evStep();
  }
  private evStep() {
    const e = this.ev!; if (--e.n > 0) return; const zone = e.d.id === 'whale' ? 0 : C.biomeAt(e.y), pay = this.evPay;
    this.ev = null; this.money(pay); this.addMat(zone); this.snd.relic(); this.ring(this.p.x, this.p.y, e.d.col, 5); this.vibe([40, 40, 120]);
    this.hk.toast(T('{0} complete! +{1}', T(e.d.name), pay.toLocaleString('en')), 'quest'); if (e.d.id === 'whale') this.chain(100); this.hk.save();
  }
  /** Bahan khas zona `z`, bila ada dan stoknya belum penuh. */
  private addMat(z: number) { const m = C.MATS[z], s = this.s; if (!m || s.mat[z] >= C.MAT_MAX) return; s.mat[z]++; this.text(this.p.x, this.p.y - 1.5, `+1 ${T(m.name)}`, m.col, true); this.hk.tip('mat', T('You found {0}. Ship evolutions and top modules need a little of it.', T(m.name))); }
  private updateSky(dt: number) {
    const s = this.s, p = this.p, w = this.w; s.clock += dt; this.ink = Math.max(0, this.ink - dt);
    const night = this.night, se = this.season;
    if (se !== this.wasSeason) { this.wasSeason = se; this.dress(); const q = C.SEASONS[se]; this.hk.sky(q.name, q.bad, q.col); this.snd.chest(); }
    if (night !== this.wasNight) {
      this.wasNight = night;
      if (night) { this.hk.sky('Nightfall', 'Fiercer creatures, double bounties, moon pearls.', '#a9c4ff'); this.snd.night(); }
      else { this.creatures = this.creatures.filter(c => !c.d.night); this.items = this.items.filter(i => i.t !== C.MOON); this.hk.sky('Daybreak', 'The night creatures slip away.', '#ffe08a'); this.snd.chest(); }
    }
    this.tideTurn(); this.updateEvent(dt);
    if (se === 3 && (this.tIce += dt) > 5) { this.tIce = 0; this.freeze(2); }
    if (p.cy < OFF + 3) return;
    if (se === 0 && (this.tKelp += dt) > 1.8) { // tumbuh hanya di terowongan galian, agak jauh dari kapal
      this.tKelp = 0; const c: number[][] = [];
      for (let y = Math.max(OFF + 1, p.cy - 14); y < Math.min(H, p.cy + 12); y++) for (let x = 0; x < W; x++) if (w.get(x, y) === C.EMPTY && !w.nat[y * W + x] && Math.hypot(x - p.x, y - p.y) > 3.5 && !this.creatures.some(q => (q.cx === x && q.cy === y) || (q.ox === x && q.oy === y))) c.push([x, y]);
      if (c.length > 6) { const [x, y] = pick(c); w.set(x, y, C.KELP); this.hk.tip('kelp', T('Spring kelp is closing your tunnels. Allow extra air for the way back.')); }
    }
    if (se === 2 && (this.tQuake += dt) > 30) { this.tQuake = rnd(9); this.quake(); }
    if (night) {
      if ((this.tMoon += dt) > 8) { this.tMoon = 0; if (this.items.filter(i => i.t === C.MOON).length < 4) this.spot(3.5, 9, (x, y) => { this.items.push({ x, y, t: C.MOON, vx: 0, vy: 0 }); this.hk.tip('moon', T('A moon pearl is glowing nearby. Grab it before dawn!')); }); }
      const d = Math.floor(s.clock / C.DAY), k = s.clock % C.DAY / C.DAY;
      if (this.bossDay !== d && k > .68 && k < .88 && p.cy > OFF + 8 && s.best > 40) this.spot(7, 11, (x, y) => { this.bossDay = d; this.creatures.push(this.spawnOf(C.BOSS, x, y)); this.hk.sky('Nightmaw', 'It has your scent. Fight it or run.', '#ff7d7d'); this.snd.night(); this.vibe([80, 60, 160]); });
    }
  }
  /** Mencari petak kosong acak pada jarak tertentu dari kapal. */
  private spot(min: number, max: number, use: (x: number, y: number) => void) {
    const p = this.p;
    for (let i = 0; i < 50; i++) { const x = (Math.random() * W) | 0, y = p.cy + Math.round(rnd(max, -max)), d = Math.hypot(x - p.x, y - p.y); if (y >= OFF + 2 && d >= min && d <= max && this.w.get(x, y) === C.EMPTY && !this.w.current(x, y)) return use(x, y); }
  }
  private quake() {
    const p = this.p, w = this.w, c: number[][] = [];
    for (let y = Math.max(OFF + 1, p.cy - 7); y <= p.cy + 3; y++) for (let x = Math.max(0, p.cx - 5); x <= Math.min(W - 1, p.cx + 5); x++) { const t = w.get(x, y); if ((t === C.SOFT || t === C.MED) && w.get(x, y + 1) === C.EMPTY && w.get(x, y + 2) !== C.STATION) c.push([x, y]); }
    this.shake = 1; this.snd.rumble(); this.snd.boom(); this.vibe([60, 40, 120]); this.hk.toast(T('Quake! Rocks are coming down.'), 'warn');
    for (let i = 0; i < 6 && c.length; i++) { const [x, y] = c.splice((Math.random() * c.length) | 0, 1)[0]; w.set(x, y, C.BOULDER); this.chips(x, y + .5, this.colOf(C.SOFT, y), 5); }
  }
  private spawnOf(d: C.CreatureDef, x: number, y: number, alpha = false): Creature {
    const hp = d.hp * C.GRADE[C.biomeAt(y)] * (1 + this.s.tier * .3) * (this.night && d !== C.BOSS ? 1.2 : 1) * (alpha ? 2 : 1);
    return { d, x, y, cx: x, cy: y, ox: x, oy: y, k: 1, moving: false, dir: d.beh === 'drift' ? pick([0, 2]) : pick([1, 3]), hp, max: hp, hit: 0, mad: false, wait: 0, t: rnd(9), alpha, stun: 0 };
  }

  // ---------- Kontrak ----------
  newContract(): Contract {
    const s = this.s, b = Math.min(4, Math.max(0, Math.floor((s.best / C.M) / C.ZONE))), used = s.contracts.map(c => c.kind);
    const kind = pick((['ore', 'ore', 'chest', 'fever', 'kill', 'depth'] as const).filter(k => k === 'ore' || (!used.includes(k) && (k !== 'depth' || s.best < C.ZONE * C.ZONES * C.M - 60))));
    const base = [90, 380, 1300, 4200, 12000][b] * (1 + s.tier * .5);
    if (kind === 'depth') { const need = Math.min(C.ZONE * C.ZONES * C.M - 6, Math.ceil((s.best + rnd(50, 25)) / 5) * 5); return { kind, arg: 0, need, have: 0, pay: Math.round(base * 1.2) }; }
    if (kind === 'ore' && s.best > 60 && Math.random() < .22 && !s.contracts.some(c => c.arg === C.MOON)) return { kind, arg: C.MOON, need: 3, have: 0, pay: Math.round(C.MOON_VAL[b] * 5) };
    if (kind === 'ore') { const arg = b * 3 + pick([0, 0, 1, 1, 2]), need = [6, 4, 2][arg % 3] + (Math.random() * 3 | 0); return { kind, arg, need, have: 0, pay: Math.round(C.ORES[arg].val * need * 1.1 / 5) * 5 + 30 }; }
    return { kind, arg: 0, need: kind === 'chest' ? 3 : kind === 'fever' ? 2 : 4 + b, have: 0, pay: Math.round(base) };
  }
  private event(kind: Contract['kind'], n: number, arg = 0) {
    for (const c of this.s.contracts) {
      if (c.kind !== kind || c.have >= c.need || (kind === 'ore' && c.arg !== arg)) continue;
      c.have = kind === 'depth' ? Math.max(c.have, n) : c.have + n;
      if (c.have >= c.need) { this.hk.toast(T('Job done! Collect your reward at the dock.'), 'good'); this.snd.coin(); }
    }
  }
  payOf(c: Contract) { return Math.round(c.pay * (1 + has(this.s, 'contract'))); }
  claim(i: number) {
    const c = this.s.contracts[i]; if (!c || c.have < c.need) return 0;
    const pay = this.payOf(c); this.money(pay); this.s.done++; this.s.contracts.splice(i, 1); this.s.contracts.splice(i, 0, this.newContract()); return pay;
  }
  money(n: number) { this.s.money += n; this.s.earned += n; }

  // ---------- Dermaga ----------
  sell(rate = 1): Receipt {
    const rows: Receipt['rows'] = []; let total = 0;
    this.s.cargo.forEach((n, ore) => { if (n) { const sum = Math.round(price(this.s, ore) * n * rate); rows.push({ ore, n, sum }); total += sum; this.s.cargo[ore] = 0; } });
    this.money(total); return { rows, total, rate };
  }
  refill() { this.restat(); this.p.hp = this.st.hp; this.p.o2 = this.st.o2; this.p.reserve = true; this.reload(); }
  /** `up`: baru saja muncul dari dalam air, jadi beri waktu melihat permukaan sebelum panel dibuka. */
  dock(up = false) {
    this.clear(); this.place(DOCKX, 0); this.p.flip = 1; this.p.dir = 1; this.refill(); this.lastBiome = -1;
    const r = this.sell(); this.mode = 'panel'; this.input.reset(); while (this.quests()); this.sync(); if (up) this.splash(); this.hk.dock(r, up);
  }
  private splash() { this.snd.splash(); for (let i = 0; i < 26; i++) this.part({ x: this.p.x + rnd(.6, -.6), y: this.p.y + .1, vx: rnd(3, -3), vy: rnd(-1.5, -5), kind: 'bub', s: rnd(.17, .05), life: rnd(1, .5) }); this.ring(this.p.x, this.p.y, '#eafffb', 2.2); }
  leave() { // dari dermaga kembali ke laut
    if (this.p.cy === 0) { this.place(DOCKX, 1); this.s.dives++; this.p.dir = 2; this.splash(); }
    this.refill(); this.mode = 'play'; this.sync(); this.hk.save();
  }
  travel(b: number) { this.clear(); this.place(DOCKX, OFF + b * C.ZONE); this.refill(); this.lastBiome = b - 1; this.mode = 'play'; this.s.dives++; this.sync(); this.hk.save(); }
  /** Laut hampir terkuras: saatnya menawarkan perairan baru. */
  /** Perairan terkaya kapal ini (satu zona terakhir di atas batas amannya) hampir habis. */
  get picked() { const end = Math.min(C.ZONES * C.ZONE, this.st.safe), from = Math.max(0, end - C.ZONE); let n = 0; for (let i = (OFF + from) * W; i < (OFF + end) * W; i++) if (this.w.g[i] >= C.ORE) n++; return n < 25; }
  newSea(next: boolean) {
    if (next) { this.s.tier++; this.s.won = false; }
    this.s.seed = (Math.random() * 1e9) | 0; this.s.grid = ''; this.s.tide.day = -1; this.s.p = { x: DOCKX, y: 0, hp: -1, o2: -1 }; this.boot(this.s);
  }
  /** Harga level berikutnya; lebih murah selama masih mengejar kapal terbaik. */
  upCost(key: C.UpKey) { const lv = this.s.lv[key], full = C.UPGRADES.find(u => u.key === key)!.cost[lv] ?? 0, off = lv < fleetBest(this.s)[key]; return { full, off, cost: off ? Math.round(full * (1 - C.CATCH_UP)) : full }; }
  buy(key: C.UpKey) {
    const lv = this.s.lv[key], { cost } = this.upCost(key);
    if (lv >= 5 || this.s.money < cost) return false;
    this.s.money -= cost; this.s.lv[key]++; this.s.bought++; this.refill(); return true;
  }
  gadCost(g: C.Gadget) { return Math.round(g.cost * (1 + Math.floor((this.s.best / C.M) / C.ZONE) * .8) / 5) * 5; }
  buyGad(key: C.GadKey) {
    const g = C.GADGETS.find(v => v.key === key)!, c = this.gadCost(g);
    if (this.s.gad[key] >= C.GAD_MAX || this.s.money < c) return false;
    this.s.money -= c; this.s.gad[key]++; return true;
  }

  // ---------- Gadget ----------
  use(key: C.GadKey) {
    if (this.mode !== 'play') return;
    const s = this.s, p = this.p;
    if (!s.gad[key]) { this.snd.deny(); this.hk.toast(T('None left. Buy more at the dock.'), 'warn'); return; }
    if (key === 'shield' && p.shield > 1) return;
    if (key === 'sonar' && p.sonar > 1) return;
    if (key === 'can' && p.o2 > this.st.o2 * .95) { this.hk.toast(T('Oxygen is already full.')); return; }
    if (key === 'buoy' && p.cy < 2) return;
    s.gad[key]--;
    if (key === 'bomb') { this.bombs.push({ x: Math.round(p.x), y: Math.round(p.y), t: 1.4, max: 1.4, r: 2.6, mine: false }); this.snd.click(); this.hk.tip('bomb', T('Charge set. Get clear!')); }
    if (key === 'buoy') { this.mode = 'rise'; this.riseT = 0; this.riseY = this.p.y; this.riseLen = Math.min(3.8, 1.6 + this.p.y * .009); this.input.reset(); this.snd.drill(false, 0, 0); this.snd.rise(this.riseLen); }
    if (key === 'sonar') { p.sonar = 12; this.snd.sonar(); this.ring(p.x, p.y, '#8ff4ff', 9); }
    if (key === 'shield') { p.shield = 8; this.snd.shield(); this.ring(p.x, p.y, '#fff', 2); }
    if (key === 'can') { p.o2 = Math.min(this.st.o2, p.o2 + this.st.o2 * .6); this.snd.bubble(); this.text(p.x, p.y - .6, '+O₂', '#8ff4ff', true); }
  }

  // ---------- Efek ----------
  part(q: Partial<Part> & { x: number; y: number; kind: Part['kind'] }) { if (this.parts.length > 240) this.parts.shift(); const l = q.life ?? .6; this.parts.push({ vx: 0, vy: 0, s: .1, col: '#fff', ...q, life: l, max: l }); }
  chips(x: number, y: number, col: string, n: number, v = 3) { for (let i = 0; i < n; i++) this.part({ x: x + rnd(.4, -.4), y: y + rnd(.4, -.4), vx: rnd(v, -v), vy: rnd(v * .6, -v), s: rnd(.17, .06), col, kind: 'chip', life: rnd(.8, .35) }); }
  ring(x: number, y: number, col: string, r: number) { this.part({ x, y, kind: 'ring', col, s: r, life: .7 }); }
  text(x: number, y: number, s: string, col = '#fff', big = false) { if (this.texts.length > 14) this.texts.shift(); this.texts.push({ x, y, s, col, t: 1.1, big }); }
  vibe(ms: number | number[]) { if (this.s.set.vibe) try { navigator.vibrate?.(ms); } catch { /* tidak didukung */ } }

  // ---------- Loop utama ----------
  update(dt: number) {
    this.t += dt; this.shake = Math.max(0, this.shake - dt * 2.4); this.hurtFlash = Math.max(0, this.hurtFlash - dt * 2);
    this.updateFx(dt);
    if (this.mode === 'rise') return this.updateRise(dt);
    if (this.mode !== 'play') { this.goal = null; this.path = []; this.snd.drill(false, 0, 0); return; }
    const p = this.p;
    p.inv = Math.max(0, p.inv - dt); p.shield = Math.max(0, p.shield - dt); p.sonar = Math.max(0, p.sonar - dt);
    p.drilling = Math.max(0, p.drilling - dt * 6); p.push = false;
    this.updateSkill(dt); this.updateSky(dt); this.input.update(dt); this.move(dt);
    if (this.mode !== 'play') return;
    p.x = p.ox + (p.cx - p.ox) * p.k; p.y = p.oy + (p.cy - p.oy) * p.k;
    this.snd.drill(p.push, this.s.lv.drill, this.feverT > 0 ? 1 : p.load);
    this.life(dt); if (this.mode !== 'play') return;
    this.updateFalls(dt); this.updateBombs(dt); this.updateItems(dt); this.updateVents(); this.updateCreatures(dt); this.spawner(dt);
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; } else if (this.feverT <= 0) this.fever = Math.max(0, this.fever - dt * 5);
    if (this.feverT > 0) { this.feverT -= dt; this.fever = Math.max(0, this.feverT / this.feverLen * 100); }
    if ((this.tSave += dt) > 12) { this.tSave = 0; this.sync(); this.hk.save(); }
  }
  get feverLen() { return 8 + has(this.s, 'fever'); }

  private updateRise(dt: number) {
    const p = this.p; this.riseT += dt; p.dir = 0;
    // Melaju lalu mengerem, supaya terasa melewati tiap lapisan air sampai muncul ke permukaan
    const u = Math.min(1, this.riseT / this.riseLen); p.y = this.riseY * (1 - u * u * (3 - 2 * u)); p.cy = Math.round(p.y); for (let i = 0; i < 3; i++) this.part({ x: p.x + rnd(.4, -.4), y: p.y + .6, vy: 2, kind: 'bub', s: rnd(.2, .06), life: .9 });
    if (u >= 1) { p.y = 0; this.dock(true); }
  }

  private move(dt: number) {
    const p = this.p, slip = p.slip > 0; let left = dt;
    this.watch();
    for (let guard = 0; guard < 4 && left > 1e-5; guard++) {
      if (p.dash > 0 && !p.moving && !this.lance()) p.dash = 0;
      const d = this.want = p.dash > 0 ? this.dashDir : this.steer();
      if (p.moving) {
        const md = this.dirOf(p.cx - p.ox, p.cy - p.oy);
        if (d === OPP[md] && !this.w.solid(p.ox, p.oy)) { [p.cx, p.ox] = [p.ox, p.cx];[p.cy, p.oy] = [p.oy, p.cy]; p.k = 1 - p.k; this.face(d); }
        const dir = this.dirOf(p.cx - p.ox, p.cy - p.oy);
        let v = this.st.speed * (this.season === 3 ? .92 : 1); const cu = this.w.current(p.cx, p.cy);
        if (slip) v *= 2;
        if (cu && (dir === 1 || dir === 3) && !(slip && (dir === 1 ? 1 : -1) !== cu)) { const along = (dir === 1 ? 1 : -1) === cu; v *= along ? (this.season === 2 ? 2.1 : 1.7) : this.s.lv.engine >= 2 ? (this.season === 2 ? .75 : 1) : this.season === 2 ? .3 : .42; }
        if (d < 0 && cu) v = Math.min(v, 2);
        if (dir === 0 && this.s.lv.engine >= 4) v *= 1.5;
        if (this.feverT > 0) v *= 1.15;
        if (p.dash > 0) v = 24;
        const need = (1 - p.k) / v;
        if (need > left) { p.k += v * left; return; }
        left -= need; p.k = 1; p.moving = false; this.arrive(); if (this.mode !== 'play') return;
        continue;
      }
      if (d < 0) {
        const cu = this.w.current(p.cx, p.cy);
        if (cu && this.s.lv.engine < 2 && !slip && !this.w.solid(p.cx + cu, p.cy)) { this.go(p.cx + cu, p.cy); continue; }
        this.dig.k = Math.max(0, this.dig.k - left); return;
      }
      this.face(d);
      const nx = p.cx + DX[d], ny = p.cy + DY[d];
      if (ny < 0) return;
      if (this.w.solid(nx, ny)) { this.drill(nx, ny, d, left); return; }
      this.go(nx, ny);
    }
  }
  /** Satu petak terjangan Narwhal: menembus apa pun yang sanggup dibor. */
  private lance() {
    const p = this.p, w = this.w, d = this.dashDir, x = p.cx + DX[d], y = p.cy + DY[d], t = w.get(x, y);
    if (x < 0 || x >= W || y < 0 || t === C.BEDROCK || t === C.STATION || t === C.RELIC || t === C.HEART || t === C.MINE || (t === C.HARD && this.s.lv.drill < C.HARD_REQ[C.biomeAt(y)])) return false;
    if (C.isSolid(t)) { this.breakTile(x, y, t !== C.MAGMA); this.shake = Math.max(this.shake, .3); }
    if (p.dash <= .5) return false;
    p.dash = p.dash > 1 ? p.dash - 1 : .5; // .5 = petak terakhir, tetap secepat terjangan
    this.go(x, y); this.face(d); return true;
  }
  private dirOf(dx: number, dy: number) { return dy < 0 ? 0 : dx > 0 ? 1 : dy > 0 ? 2 : 3; }
  private face(d: number) { this.p.dir = d; if (d === 1) this.p.flip = 1; if (d === 3) this.p.flip = -1; }
  private go(x: number, y: number) { const p = this.p; p.ox = p.cx; p.oy = p.cy; p.cx = x; p.cy = y; p.k = 0; p.moving = true; }

  private arrive() {
    const p = this.p, s = this.s, w = this.w; this.input.arrived(); this.stale = true;
    if (p.cy === 0 && Math.abs(p.cx - DOCKX) <= 2) return this.dock(true);
    const t = w.get(p.cx, p.cy);
    if (t === C.BUBBLE) this.popBubble(p.cx, p.cy);
    if (t === C.STATION) {
      const b = Math.round((p.cy - OFF) / C.ZONE), first = !s.stations.includes(b);
      if (first) { s.stations.push(b); this.snd.relic(); }
      this.refill(); const r = this.sell(.75); this.place(p.cx, p.cy); this.mode = 'panel'; this.input.reset(); this.sync(); this.hk.station(b, r, first); return;
    }
    const m = C.depthM(p.cy);
    if (p.cy >= OFF && m > s.best) { s.best = m; this.event('depth', m); }
    if (p.cy >= OFF) { const b = this.zone; if (b !== this.lastBiome) { this.lastBiome = b; this.hk.biome(b); } }
    if (p.cy >= OFF + 9) this.hk.tip('gauge', T('The bar on the right shows how deep you are. The red flag marks your mission.'));
    if (w.current(p.cx, p.cy)) this.hk.tip('cur', T('Strong current! Ride it for speed, or slip out above or below.'));
  }
  private popBubble(x: number, y: number) {
    this.w.set(x, y, C.EMPTY);
    const g = Math.max(14, this.st.o2 * .16) * (1 + has(this.s, 'bubble')) * (this.s.lv.oxy >= 3 ? 2 : 1);
    this.p.o2 = Math.min(this.st.o2, this.p.o2 + g); this.snd.bubble(); this.text(x, y - .4, `+${Math.round(g)} O₂`, '#a5f3ff');
    for (let i = 0; i < 8; i++) this.part({ x: x + rnd(.3, -.3), y: y + rnd(.3, -.3), vx: rnd(1.5, -1.5), vy: rnd(-1, -3), kind: 'bub', s: rnd(.16, .06), life: 1 });
  }

  private hardness(t: number, y: number) {
    if (t === C.ICE) return this.st.power * .5; // selalu sekitar setengah detik, apa pun bornya
    if (t === C.KELP) return C.GRADE[C.biomeAt(y)] * .13;
    const b = t >= C.ORE && t < C.ORE + C.MOON ? Math.max(C.biomeAt(y), Math.floor((t - C.ORE) / 3)) : C.biomeAt(y), g = C.GRADE[b];
    return g * (t === C.SOFT ? .24 : t === C.HARD ? 1.3 : t === C.VENT ? 1.2 : t === C.BOULDER ? 1 : t === C.RELIC ? 2.2 : t === C.HEART ? 5 : t === C.MINE ? .3 : t === C.CHEST ? .7 : t === C.MAGMA ? .5 : .48);
  }
  private drill(x: number, y: number, d: number, dt: number) {
    const p = this.p, t = this.w.get(x, y), lv = this.s.lv.drill;
    p.push = true; p.drilling = 1;
    const tipX = p.cx + DX[d] * .55, tipY = p.cy + DY[d] * .55;
    const req = t === C.HARD ? C.HARD_REQ[C.biomeAt(y)] : 0;
    if (t === C.BEDROCK || lv < req) {
      p.load = 0; if ((this.tClank -= dt) <= 0) { this.tClank = .28; this.snd.clank(); this.sparks(tipX, tipY, d, 3); if (t !== C.BEDROCK) this.text(x, y - .3, T('Needs {0} drill', T(C.UPGRADES[0].tiers[req])), '#ffd3cc'); }
      return;
    }
    if (this.dig.x !== x || this.dig.y !== y) this.dig = { x, y, k: 0 };
    const h = this.hardness(t, y); p.load = Math.min(1, h / this.st.power / 1.2);
    this.dig.k += dt * this.st.power * (this.feverT > 0 ? 2.6 : 1) / h;
    if ((this.tPart -= dt) <= 0) { this.tPart = .045; this.chips(tipX, tipY, this.colOf(t, y), 1, 2.5); if (lv > 0 || this.feverT > 0) this.sparks(tipX, tipY, d, lv >= 4 ? 2 : 1); }
    if (this.dig.k >= 1) {
      this.dig.x = -1; this.dig.k = 0; this.breakTile(x, y, true);
      const extra: number[][] = [];
      if (lv >= 3) extra.push([x + DX[d], y + DY[d]]);
      if (lv >= 5) extra.push([x + DY[d], y + DX[d]], [x - DY[d], y - DX[d]]);
      for (const [ex, ey] of extra) {
        const e = this.w.get(ex, ey);
        if (e === C.SOFT || e === C.MED || e >= C.ORE || e === C.CHEST || (e === C.HARD && lv >= C.HARD_REQ[C.biomeAt(ey)])) this.breakTile(ex, ey, true);
      }
    }
  }
  private sparks(x: number, y: number, d: number, n: number) {
    const lv = this.s.lv.drill, cols = this.feverT > 0 ? ['#fff', '#ffe45c', '#ff9d2e'] : [['#ffb36b'], ['#ffe9a8', '#ffb347'], ['#d8f0ff', '#8fd0ff'], ['#fff', '#9ffcff'], ['#ff8cf0', '#ffd0fb'], ['#b9ff9e', '#ffe27a']][lv];
    for (let i = 0; i < n; i++) this.part({ x, y, vx: -DX[d] * rnd(5, 1) + rnd(4, -4), vy: -DY[d] * rnd(5, 1) + rnd(4, -4), kind: 'spark', col: pick(cols), s: rnd(.09, .04), life: rnd(.35, .15) });
  }
  colOf(t: number, y: number) { const b = C.BIOMES[C.biomeAt(y)]; return t >= C.ORE ? C.ORES[t - C.ORE].col : t === C.HARD || t === C.VENT ? b.hard : t === C.MAGMA ? '#ff8a2e' : t === C.KELP ? '#58c06a' : t === C.ICE ? '#d8f6ff' : t === C.SOFT ? b.soft : b.med; }

  /** Modul Storm Coil: petir menyambar makhluk dulu, lalu harta terdekat. */
  private storm(n: number) {
    const p = this.p, bolt = (tx: number, ty: number) => { this.bolts.push({ x: p.x, y: p.y, tx, ty, t: .28 }); this.sparks(tx, ty, 0, 5); };
    for (const c of [...this.creatures].filter(c => Math.hypot(c.x - p.x, c.y - p.y) < 6).slice(0, n)) { n--; bolt(c.x, c.y); c.hp -= this.st.power * 1.6; c.hit = .3; if (c.hp <= 0) this.kill(c); }
    const ore: number[][] = []; for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (this.w.get(p.cx + x, p.cy + y) >= C.ORE) ore.push([Math.hypot(x, y), p.cx + x, p.cy + y]);
    for (const [, x, y] of ore.sort((a, b) => a[0] - b[0]).slice(0, n)) { bolt(x, y); this.breakTile(x, y, true); }
    this.snd.boom(); this.shake = Math.max(this.shake, .25);
  }
  breakTile(x: number, y: number, mine: boolean) {
    const t = this.w.get(x, y), w = this.w; if (t === C.EMPTY || t === C.BEDROCK || t === C.STATION || (t === C.HEART && !mine)) return;
    w.set(x, y, C.EMPTY); this.chips(x, y, this.colOf(t, y), t === C.SOFT ? 7 : 11);
    this.part({ x, y, vy: -1.6, kind: 'bub', s: rnd(.13, .06), life: 1.1 });
    if (t === C.BUBBLE) return;
    if (mine && !this.echoing && mod(this.s, 'storm') && ++this.dug >= 12) { this.dug = 0; this.echoing = true; this.storm(mod(this.s, 'storm')); this.echoing = false; }
    if (mine) { this.snd.crack(t === C.HARD || t === C.BOULDER); if (t !== C.SOFT) this.shake = Math.max(this.shake, .12); }
    if (t >= C.ORE) this.treasure(t - C.ORE, x, y, mine);
    else if (t === C.CHEST) {
      const b = C.biomeAt(y), c = Math.round([45, 170, 520, 1500, 4200][b] * rnd(1.4, .7) * (1 + has(this.s, 'chest')) * (this.season === 2 ? 1.6 : 1) * (1 + this.s.tier * .5));
      this.money(c); this.snd.chest(); this.text(x, y - .4, `+${c}`, '#ffe45c', true); this.event('chest', 1); if (Math.random() < C.MAT_CHEST) this.addMat(b); this.chain(11); this.ring(x, y, '#ffe45c', 1.6);
      for (let i = 0; i < 12; i++) this.part({ x, y, vx: rnd(3, -3), vy: rnd(-1, -5), kind: 'spark', col: '#ffd23f', s: .1, life: .7 });
      if (Math.random() < .35) { const g = pick(C.GADGETS); if (this.s.gad[g.key] < C.GAD_MAX) { this.s.gad[g.key]++; this.hk.toast(T('The chest held: {0}!', T(g.name)), 'good'); } }
    } else if (t === C.RELIC) {
      const b = C.biomeAt(y), left = [0, 1, 2].map(i => b * 3 + i).filter(i => !this.s.relics.includes(i));
      if (left.length) { const id = pick(left); this.s.relics.push(id); this.restat(); this.snd.relic(); this.chain(20); this.ring(x, y, '#fff6c8', 3); this.vibe([40, 40, 80]); this.hk.relic(id); this.hk.save(); }
      else { this.money(500 * (b + 1)); this.snd.chest(); }
    } else if (t === C.MINE) { if (mine) this.halt(T('Live mine!')); this.bombs.push({ x, y, t: mine ? .75 : .15, max: .75, r: 2.1, mine: true }); this.snd.low(); this.hk.tip('mine', T('Live mine! Back off before it blows.')); }
    else if (t === C.MAGMA && mine) { if (this.s.lv.drill < 4) { this.hurt(8, T('Magma burned through your hull'), this.heat()); this.hk.tip('mag', T('Magma burns your hull. A Plasma drill keeps you safe.')); } }
    else if (t === C.HEART) { this.s.won = true; this.money(60000 * (1 + this.s.tier * .5)); this.snd.relic(); this.shake = 1; this.ring(x, y, '#b8ffcf', 6); this.mode = 'panel'; this.input.reset(); this.sync(); this.hk.win(); }
  }
  private treasure(ore: number, x: number, y: number, mine: boolean) {
    if (ore === C.TIDE && Math.random() < C.MAT_AMBER) this.addMat(C.biomeAt(y));
    if (mine && this.load < this.st.cap) {
      this.collect(ore, x, y); let n = this.echoing ? 0 : mod(this.s, 'echo'); if (!n) return;
      this.echoing = true; const q = [[x, y]]; // menjalar ke harta sejenis yang bersentuhan
      for (let i = 0; i < q.length && n > 0; i++) for (let d = 0; d < 4 && n > 0; d++) { const a = q[i][0] + DX[d], b = q[i][1] + DY[d]; if (this.w.get(a, b) === C.ORE + ore) { n--; q.push([a, b]); this.breakTile(a, b, true); } }
      this.echoing = false;
    }
    else { this.items.push({ x, y, t: ore, vx: rnd(1, -1), vy: rnd(0, -1) }); if (this.items.length > 80) this.items.shift(); if (mine) this.full(); }
  }
  private full() { if (this.t - this.shown > 4) { this.shown = this.t; this.hk.toast(T('Cargo full! Head back to the dock or a station.'), 'warn'); this.snd.deny(); } }
  private collect(ore: number, x: number, y: number) {
    this.s.cargo[ore]++; if (Math.random() * 100 < mod(this.s, 'idol') && this.load < this.st.cap) { this.s.cargo[ore]++; this.event('ore', 1, ore); this.text(x, y + .3, '×2', '#a6f08a', true); }
    this.p.o2 = Math.min(this.st.o2, this.p.o2 + mod(this.s, 'gill')); this.chain(7); this.snd.gem(this.combo); this.event('ore', 1, ore);
    this.part({ x, y, kind: 'ore', o: ore, life: .55, s: .7 });
    const o = C.ORES[ore]; this.text(x, y - .3, T(o.name), o.col);
    if (this.feverT > 0) { const c = Math.ceil(price(this.s, ore) * .5); this.money(c); this.text(x, y - .8, `+${c}`, '#ffe45c'); }
    else if (this.combo >= 3) { const c = Math.ceil(price(this.s, ore) * .04 * this.combo); this.money(c); this.text(x, y - .8, `+${c}`, '#ffe45c'); }
    if (this.load >= this.st.cap) this.full();
  }
  private chain(f: number) {
    this.combo++; this.comboT = 6; if (this.combo === 3) this.hk.tip('combo', T('Combo! Keep finding treasure to fill the Fever bar.'));
    if (this.feverT > 0) return;
    this.fever += f; if (this.fever >= 100) { this.fever = 100; this.feverT = this.feverLen; this.snd.fever(); this.hk.toast(T('FEVER! Lightning drill and bonus coins.'), 'good'); this.ring(this.p.x, this.p.y, '#ffe45c', 4); this.event('fever', 1); this.s.stat.fever++; this.vibe([30, 30, 30, 30, 60]); }
  }
  private heat() { return (this.s.lv.hull >= 4 ? .4 : 1) * (1 - mod(this.s, 'thermal') / 100); }

  hurt(n: number, cause: string, mul = 1) {
    const p = this.p; if (p.inv > 0 || p.dash > 0 || mul <= 0 || this.mode !== 'play') return;
    if (p.shield > 0 || p.shell > 0) { this.ring(p.x, p.y, '#fff', 1.2); p.inv = .4; return; }
    // Kerusakan naik lebih landai daripada kekerasan blok
    const v = n * mul * (1 + this.zone * .45) * (1 + this.s.tier * .3) * (1 - has(this.s, 'armor'));
    p.hp -= v; p.inv = 1; this.tHurt = this.t; this.shake = Math.max(this.shake, .45); this.hurtFlash = 1; this.snd.hurt(); this.vibe(60); this.text(p.x, p.y - .6, `-${Math.round(v)}`, '#ff8d84', true);
    if (p.hp <= 0) this.die(cause);
  }
  private die(cause: string) {
    if (this.mode !== 'play') return;
    const ph = mod(this.s, 'phoenix'), q = this.p;
    if (ph && q.phoenix) { q.phoenix = false; q.hp = this.st.hp * ph / 100; q.o2 = Math.max(q.o2, this.st.o2 * .4); q.inv = 2; q.shield = Math.max(q.shield, 3); this.ring(q.x, q.y, '#ff9d4d', 4); this.snd.fever(); this.shake = 1; this.hk.toast(T('Phoenix Cell! You get one more chance.'), 'good'); return; }
    let lost = 0; this.s.cargo = this.s.cargo.map(n => { const keep = Math.floor(n / 2); lost += n - keep; return keep; });
    this.mode = 'dead'; this.input.reset(); this.snd.drill(false, 0, 0); this.snd.boom(); this.shake = 1; this.vibe([120, 60, 200]); this.chips(this.p.x, this.p.y, '#ffc933', 24, 5);
    this.p.hp = 0; this.s.p = { x: DOCKX, y: 0, hp: -1, o2: -1 }; this.s.grid = this.w.dump(); this.hk.save(); this.hk.dead(cause, lost);
  }
  private life(dt: number) {
    const p = this.p, st = this.st, lv = this.s.lv;
    if (p.cy <= 1) p.o2 = Math.min(st.o2, p.o2 + dt * 30);
    else {
      const ease = .9 * Math.min(1, C.PACE[this.s.set.pace]); let r = 1; if (p.push) r = this.feverT > 0 ? 0 : lv.drill >= 2 ? 1.05 : 1.3; else if (lv.oxy >= 2) r = .7;
      if (this.season === 1) r *= 1.18;
      if (p.slip > 0 && this.markNow >= 3) r = 0;
      p.o2 -= dt * r * ease;
    }
    if (mod(this.s, 'patch') && this.t - this.tHurt > 5 && p.o2 > 0 && !this.crushed && p.hp > 0) p.hp = Math.min(st.hp, p.hp + dt * st.hp * mod(this.s, 'patch') / 100);
    if (p.o2 < st.o2 * .25 && p.o2 > 0) { this.hk.tip('low', T('Oxygen is low! Find a bubble or use the buoy.')); if ((this.tLow -= dt) <= 0) { this.tLow = p.o2 < st.o2 * .1 ? .7 : 1.6; this.snd.low(); } }
    if (p.o2 <= 0) {
      if (lv.oxy >= 4 && p.reserve) { p.reserve = false; p.o2 = st.o2 * .3; this.hk.toast(T('Reserve lung kicked in!'), 'good'); this.snd.bubble(); }
      else { p.o2 = 0; p.hp -= dt * st.hp * .16; this.hurtFlash = Math.max(this.hurtFlash, .5); if (p.hp <= 0) return this.die(T('You ran out of oxygen')); }
    }
    const over = p.cy - OFF - st.safe;
    if (over > 0 && p.shield <= 0 && p.shell <= 0) {
      p.hp -= dt * (2.5 + over * .22); this.shake = Math.max(this.shake, .06);
      if (this.t - this.shown > 5) { this.shown = this.t; this.hk.toast(T('The pressure is crushing you! Your hull needs an upgrade.'), 'warn'); this.snd.rumble(); }
      if (p.hp <= 0) this.die(T('The pressure crushed you'));
    }
  }
  get crushed() { return this.p.cy - OFF > this.st.safe; }

  // ---------- Bahaya dunia ----------
  private near(x: number, y: number, r: number) { return Math.abs(this.p.x - x) < r && Math.abs(this.p.y - y) < r; }
  private updateFalls(dt: number) {
    const w = this.w, py = this.p.cy;
    if ((this.tScan += dt) > .1) {
      this.tScan = 0;
      for (let y = Math.max(OFF, py - 12); y < Math.min(H - 1, py + 12); y++) for (let x = 0; x < W; x++)
        if (w.get(x, y) === C.BOULDER && !w.solid(x, y + 1) && w.get(x, y + 1) !== C.STATION && !this.falls.some(f => f.x === x && Math.abs(f.y - y) < .5)) {
          this.falls.push({ x, y, wait: .65 }); if (this.near(x, y, 6)) { this.snd.rumble(); this.hk.tip('fall', T("Loose rock! Don't stay under it.")); }
        }
    }
    for (const f of this.falls) {
      if (f.wait > 0) {
        if (w.get(f.x, f.y) !== C.BOULDER) { f.done = true; continue; }
        if ((f.wait -= dt) <= 0) w.set(f.x, f.y, C.EMPTY);
        continue;
      }
      const ny = f.y + dt * 8.5, cell = Math.floor(ny) + 1;
      if (this.near(f.x, ny, .72) && this.p.y > f.y - .2) { this.hurt(24, T('A rock fell on you')); this.crumble(f, ny); continue; }
      const c = this.creatures.find(c => Math.abs(c.x - f.x) < .7 && Math.abs(c.y - ny) < .7);
      if (c) { this.kill(c); this.text(f.x, ny - .5, T('Squash!'), '#fff', true); }
      if (w.solid(f.x, cell) || w.get(f.x, cell) === C.STATION) { w.set(f.x, cell - 1, C.BOULDER); f.done = true; if (this.near(f.x, cell, 8)) { this.snd.crack(true); this.shake = Math.max(this.shake, .15); this.chips(f.x, cell - .6, this.colOf(C.BOULDER, cell), 5); } }
      else { if (w.get(f.x, cell) === C.BUBBLE) w.set(f.x, cell, C.EMPTY); f.y = ny; }
    }
    this.falls = this.falls.filter(f => !f.done);
  }
  private crumble(f: Fall, y: number) { f.done = true; this.chips(f.x, y, this.colOf(C.BOULDER, Math.max(OFF, Math.round(y))), 14, 4); this.snd.crack(true); }
  private updateBombs(dt: number) {
    for (const b of this.bombs) if ((b.t -= dt) <= 0) {
      this.snd.boom(); this.shake = Math.max(this.shake, .9); this.vibe(90); this.ring(b.x, b.y, '#fff3c4', b.r + .8);
      for (let i = 0; i < 26; i++) this.part({ x: b.x, y: b.y, vx: rnd(8, -8), vy: rnd(8, -8), kind: 'fire', s: rnd(.5, .2), col: pick(['#fff3c4', '#ffb347', '#ff5a36']), life: rnd(.6, .25) });
      const R = Math.ceil(b.r);
      for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) if (x * x + y * y <= b.r * b.r) { const cx = b.x + x, cy = b.y + y; if (this.w.get(cx, cy) !== C.RELIC) this.breakTile(cx, cy, false); }
      for (const c of [...this.creatures]) if (Math.hypot(c.x - b.x, c.y - b.y) < b.r + .5) this.kill(c);
      if (Math.hypot(this.p.x - b.x, this.p.y - b.y) < b.r) this.hurt(b.mine ? 20 : 16, T('You were caught in a blast'));
    }
    this.bombs = this.bombs.filter(b => b.t > 0);
  }
  private updateItems(dt: number) {
    const p = this.p, room = this.load < this.st.cap;
    this.items = this.items.filter(i => {
      const dx = p.x - i.x, dy = p.y - i.y, d = Math.hypot(dx, dy);
      if (this.load < this.st.cap && d < .75) { this.collect(i.t, i.x, i.y); return false; }
      if (room && d < this.st.magnet && this.st.magnet > 1) { i.vx += dx / d * dt * 30; i.vy += dy / d * dt * 30; }
      else if (!this.w.solid(Math.round(i.x), Math.floor(i.y + 1))) i.vy += dt * 2;
      else { i.vy = 0; i.y += (Math.round(i.y) - i.y) * dt * 5; }
      i.vx *= 1 - dt * 3; i.vy *= 1 - dt * 2;
      const nx = i.x + i.vx * dt; if (!this.w.solid(Math.round(nx), Math.round(i.y))) i.x = nx; else i.vx *= -.4;
      const ny = i.y + i.vy * dt; if (!this.w.solid(Math.round(i.x), Math.round(ny))) i.y = ny; else i.vy = 0;
      return true;
    });
    if (this.st.magnet > 1) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (Math.hypot(x, y) <= this.st.magnet && this.w.get(p.cx + x, p.cy + y) === C.BUBBLE && p.o2 < this.st.o2 * .9) this.popBubble(p.cx + x, p.cy + y);
  }
  /** Fase geyser: 0 tidur, 1 peringatan, 2 menyembur. */
  ventPhase(x: number, y: number) { const s = this.season === 1 ? 1.6 : 0, k = (this.t + hash(x, y, 5) * 5.5) % (5.5 - s); return k < 3.2 - s ? 0 : k < 4.3 - s ? 1 : 2; }
  ventReach(x: number, y: number) { let n = 0; while (n < 4 && !this.w.solid(x, y - 1 - n)) n++; return n; }
  private updateVents() {
    const p = this.p; if (p.cy < OFF + 2 * C.ZONE - 4) return;
    for (let y = Math.round(p.y) + 1; y <= Math.round(p.y) + 4; y++) {
      const x = Math.round(p.x), t = this.w.get(x, y);
      if (t === C.VENT) { if (this.ventPhase(x, y) === 2 && this.ventReach(x, y) >= y - Math.round(p.y)) this.hurt(17, T('A geyser scalded you'), this.heat()); break; }
      if (C.isSolid(t)) break;
    }
  }

  // ---------- Makhluk ----------
  private spawner(dt: number) {
    const p = this.p, w = this.w, b = this.zone;
    this.creatures = this.creatures.filter(c => Math.abs(c.y - p.y) < 16 && Math.hypot(c.x - p.x, c.y - p.y) < 20);
    if ((this.tSpawn += dt) > (this.night ? .9 : 1.4) && p.cy >= OFF + 4) {
      this.tSpawn = 0;
      if (this.creatures.length < 4 + b + (this.night ? 2 : 0)) for (let i = 0; i < 24; i++) {
        const x = (Math.random() * W) | 0, y = p.cy + Math.round(rnd(13, -11));
        if (y < OFF + 4 || Math.hypot(x - p.x, y - p.y) < 6.5 || w.get(x, y) !== C.EMPTY || (w.solid(x - 1, y) && w.solid(x + 1, y) && w.solid(x, y - 1) && w.solid(x, y + 1))) continue;
        const zb = C.biomeAt(y), pool = C.CREATURES.filter(d => !d.night || this.night).flatMap(d => d.zones.filter(z => z === zb).map(() => d)); if (!pool.length) break;
        const d = y < OFF + (this.night ? 9 : 18) ? C.CREATURES[0] : pick(pool), alpha = this.night && y > OFF + 14 && Math.random() < .16;
        this.creatures.push(this.spawnOf(d, x, y, alpha)); if (alpha) this.hk.tip('alpha', T('Red glow means an Alpha: twice as tough, triple the bounty.')); break;
      }
    }
    if ((this.tBub += dt) > (this.season === 0 ? 4.5 : 9) && p.cy > OFF) { // gelembung baru muncul dari retakan
      this.tBub = 0;
      for (let i = 0; i < 20; i++) { const x = (Math.random() * W) | 0, y = p.cy + Math.round(rnd(9, -9)); if (y > OFF && w.get(x, y) === C.EMPTY && !w.current(x, y) && Math.hypot(x - p.x, y - p.y) > 4) { w.set(x, y, C.BUBBLE); break; } }
    }
  }
  private kill(c: Creature) {
    const bounty = (this.night ? 2 * (1 + mod(this.s, 'eyes') / 100) : 1) * (c.alpha ? 3 : 1);
    const i = this.creatures.indexOf(c); if (i < 0) return; this.creatures.splice(i, 1);
    const coin = Math.round(c.d.coin * bounty * C.GRADE[C.biomeAt(c.cy)] * (1 + this.s.tier * .5)); this.money(coin);
    this.text(c.x, c.y - .4, `+${coin}`, '#ffe45c'); this.chips(c.x, c.y, '#ffb3a8', 10, 4); this.snd.coin(); this.event('kill', 1); this.chain(9);
    const st = this.s.stat; st.kill++; if (c.alpha) st.alpha++; if (c.d === C.BOSS) st.boss++;
    if (c.d.key === 'raider' && this.ev?.d.id === 'raid') { const n = Math.round(this.evPay / 3); this.money(n); this.text(c.x, c.y - 1, `+${n}`, '#ffe45c', true); this.items.push({ x: c.x, y: c.y, t: C.TIDE, vx: 0, vy: 0 }); this.evStep(); }
    const o = mod(this.s, 'hunter'); if (o) { this.p.o2 = Math.min(this.st.o2, this.p.o2 + o); this.text(this.p.x, this.p.y - .8, `+${o} O₂`, '#a5f3ff'); }
  }
  private updateCreatures(dt: number) {
    const p = this.p, dir = this.want;
    for (const c of [...this.creatures]) {
      c.t += dt; c.hit = Math.max(0, c.hit - dt); c.wait -= dt; c.stun = Math.max(0, c.stun - dt);
      const dx = p.x - c.x, dy = p.y - c.y, d = Math.hypot(dx, dy);
      const seen = d < (c.d === C.BOSS ? 14 : (c.d.beh === 'hunt' ? 7 : 6) + (this.night ? 2 : 0)) && p.cy >= OFF && p.slip <= 0 && c.stun <= 0;
      c.mad = c.d.beh === 'patrol' ? seen && Math.abs(dy) < .6 && this.clearRow(c.cx, p.cx, c.cy) : c.d.beh !== 'drift' && seen;
      if (!c.moving && c.wait <= 0 && c.stun <= 0) this.think(c, dx, dy);
      if (c.moving && c.stun <= 0) { c.k += dt * c.d.spd * .92 * Math.min(1, C.PACE[this.s.set.pace]) * (c.mad ? 1.45 : 1) * (this.night ? 1.12 : 1); if (c.k >= 1) { c.k = 1; c.moving = false; } }
      c.x = c.ox + (c.cx - c.ox) * c.k; c.y = c.oy + (c.cy - c.oy) * c.k;
      // Bor adalah senjata: makhluk di depan mata bor terluka
      const front = dir >= 0 && dir === p.dir && (dx * -DX[dir] + dy * -DY[dir]) > .15 && Math.abs(dx * DY[dir]) + Math.abs(dy * DX[dir]) < .6;
      if (p.dash > 0 && d < 1.15) { c.hp -= this.st.power * 4; c.hit = .3; this.sparks(c.x, c.y, dir, 6); if (c.hp <= 0) this.kill(c); else { c.stun = 1; p.dash = 0; } continue; }
      if (front && d < 1.25) {
        c.hp -= dt * this.st.power * 2.4 * (1 + has(this.s, 'attack') + mod(this.s, 'ram') / 100) * (this.feverT > 0 ? 2.5 : 1); c.hit = .12; p.drilling = 1; p.push = true; this.sparks((c.x + p.x) / 2, (c.y + p.y) / 2, dir, 1);
        if (c.hp <= 0) { this.kill(c); continue; }
        if (Math.random() < dt * 5) this.bounce(c, dir);
      } else if (d < .7 && c.stun <= 0) {
        if (p.shell > 0 && this.markNow >= 3) { c.hp -= this.st.power * 1.5; c.hit = .3; }
        if (this.s.lv.hull >= 2 && p.inv <= 0) { c.hp -= this.st.power * .6; c.hit = .2; }
        if (c.d.key === 'squid' && p.inv <= 0 && p.shield <= 0) { this.ink = 5; this.hk.tip('ink', T('Ink! Your lamp is smothered for a few seconds.')); }
        this.hurt(c.d.dmg * (c.alpha ? 1.3 : 1), T('Attacked by: {0}', T(c.d.name))); if (this.mode !== 'play') return;
        if (!this.goal?.home && c !== this.goal?.c && !this.calm.has(c)) { this.calm.add(c); this.halt(T('Enemy!')); }
        this.hk.tip('mob', T('Point your drill at creatures to fight back!'));
        this.bounce(c, dx > 0 ? 3 : 1); if (c.hp <= 0) this.kill(c);
      }
    }
  }
  private clearRow(a: number, b: number, y: number) { for (let x = Math.min(a, b); x <= Math.max(a, b); x++) if (this.w.solid(x, y)) return false; return true; }
  private bounce(c: Creature, d: number) { const x = Math.round(c.x) + DX[d], y = Math.round(c.y) + DY[d]; if (!this.w.solid(x, y) && y >= OFF) { c.ox = c.x; c.oy = c.y; c.cx = x; c.cy = y; c.k = 0; c.moving = true; } c.dir = d; c.wait = .7; }
  private think(c: Creature, dx: number, dy: number) {
    const w = this.w, open = (d: number) => { const y = c.cy + DY[d]; return y >= OFF && !w.solid(c.cx + DX[d], y) && w.get(c.cx + DX[d], y) !== C.STATION; };
    let d = c.dir;
    if (c.d.beh === 'drift') { if (!open(d)) d = open(OPP[d]) ? OPP[d] : pick([0, 1, 2, 3]); else if (Math.random() < .12) d = pick([0, 1, 2, 3]); }
    else if (c.d.beh === 'patrol') { if (c.mad) d = dx > 0 ? 1 : 3; if (!open(d)) d = open(OPP[d]) ? OPP[d] : pick([0, 2]); else if (d === 0 || d === 2) d = pick([1, 3]); }
    else if (c.mad) {
      const pref = Math.abs(dx) > Math.abs(dy) ? [dx > 0 ? 1 : 3, dy > 0 ? 2 : 0] : [dy > 0 ? 2 : 0, dx > 0 ? 1 : 3];
      const can = pref.find(open);
      if (can !== undefined) d = can;
      else if (c.d.beh === 'worm') { // menggali sendiri menembus tanah lunak
        const x = c.cx + DX[pref[0]], y = c.cy + DY[pref[0]], t = w.get(x, y);
        if (t === C.SOFT || t === C.MED) { w.set(x, y, C.EMPTY); this.chips(x, y, '#ff8a2e', 6); d = pref[0]; c.wait = .35; c.dir = d; return; }
      }
    }
    if (!open(d)) { const o = [0, 1, 2, 3].filter(open); if (!o.length) { c.wait = .5; return; } d = o.length > 1 ? pick(o.filter(v => v !== OPP[c.dir])) ?? o[0] : o[0]; }
    c.dir = d; c.ox = c.cx; c.oy = c.cy; c.cx += DX[d]; c.cy += DY[d]; c.k = 0; c.moving = true;
  }

  private updateFx(dt: number) {
    for (const q of this.parts) {
      q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt;
      if (q.kind === 'chip') { q.vy += dt * 7; q.vx *= 1 - dt * 2.5; } else if (q.kind === 'bub') { q.vy -= dt * 2; q.x += Math.sin(this.t * 6 + q.s * 90) * dt * .4; } else if (q.kind === 'fire') { q.vx *= 1 - dt * 4; q.vy *= 1 - dt * 4; }
      else if (q.kind === 'ore') { const k = 1 - q.life / q.max; q.x += (this.p.x - q.x) * k * .35; q.y += (this.p.y - q.y) * k * .35; }
    }
    this.parts = this.parts.filter(q => q.life > 0);
    for (const t of this.texts) { t.t -= dt; t.y -= dt * .9; } this.texts = this.texts.filter(t => t.t > 0);
  }
}
