import * as C from './config';
import { Game, Receipt, Stats, chapterOf, goalNow, hasMats, levelsOf, met, mod, sets, slotsOf, statsOf, tracked } from './game';
import { Contract, ControlMode, decode, encode, fresh, store } from './save';
import * as I from './icons';
import { lookOf, sub, tile } from './sprites';
import { Input } from './input';
import { Sound } from './audio';
import { T, lang, setLang } from './i18n';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const loc = () => lang() === 'id' ? 'id-ID' : 'en-US';
const fmt = (n: number) => Math.round(n).toLocaleString(loc());
const dec = (n: number, d = 1) => n.toLocaleString(loc(), { minimumFractionDigits: d, maximumFractionDigits: d });
const short = (n: number) => n < 1e5 ? fmt(n) : n < 1e6 ? dec(n / 1e3, 0) + T('K') : dec(n / 1e6, n < 1e7 ? 2 : 1) + T('M');
const coin = '<i class="coin"></i>';
interface Note { m: string; h: string; k: string; col: string }
type Tab = 'up' | 'ship' | 'lab' | 'gad' | 'mus' | 'con' | 'map';

export class UI {
  g!: Game; private tab: Tab = 'up'; private pick: C.ShipId = 'goldfin'; private receipt: Receipt | null = null; private raf = 0; private last: Record<string, string> = {}; private confirm = '';
  private toastT = 0; private tipT = 0; private tips: string[] = [];
  constructor(private input: Input, private snd: Sound) {
    document.addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-a]'); if (!b) return; this.act(b.dataset.a!, b.dataset.v ?? '', b); if (e.detail) b.blur(); }); // fokus dilepas supaya Enter tidak mengulang pembelian terakhir
    const mq = matchMedia('(hover:hover) and (pointer:fine)'), pc = () => { document.body.classList.toggle('pc', mq.matches); }; pc(); mq.addEventListener('change', pc);
    // Alat hanya aktif bila diketuk lalu dilepas di tombol yang sama. Pakai pointerup (bukan click) supaya jari kedua tetap terbaca saat jari lain mengemudi.
    const gads = $('gads'); let held: { b: HTMLElement; id: number; x: number; y: number } | null = null;
    const drop = () => { held?.b.classList.remove('hold'); held = null; };
    for (const box of [gads, $('home')]) box.addEventListener('pointerdown', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-g]'); if (!b || held) return; e.preventDefault(); held = { b, id: e.pointerId, x: e.clientX, y: e.clientY }; b.classList.add('hold'); });
    addEventListener('pointermove', e => { if (held?.id === e.pointerId && Math.hypot(e.clientX - held.x, e.clientY - held.y) > 14) drop(); });
    addEventListener('pointerup', e => { if (held?.id !== e.pointerId) return; const k = held.b.dataset.g!; drop(); if (k === 'home') this.g.goHome(); else this.g.use(k as C.GadKey); });
    addEventListener('pointercancel', e => { if (held?.id === e.pointerId) drop(); });
    $<HTMLImageElement>('home-i').src = I.shipIcon();
    $('gads').innerHTML = C.GADGETS.map((g, i) => `<button data-g="${g.key}" id="gad-${g.key}" title="${i + 1}"><img src="${I.gadIcon(g.key)}" alt=""><kbd>${i + 1}</kbd><b></b></button>`).join('');
  }
  bind(g: Game) { this.g = g; this.applySet(); }
  /** Komputer dengan mouse atau trackpad: petunjuk keyboard tampil dan klik menjadi tujuan kapal. */
  get pc() { return document.body.classList.contains('pc'); }
  key(code: string) {
    if (code === 'KeyH') this.g.goHome();
    if (code === 'Space' && this.g.mode === 'play') this.g.cast();
    if (code === 'KeyM') this.act('mute');
    if (code === 'KeyF' && document.fullscreenEnabled) this.act('full');
    if (code === 'Enter' && document.activeElement?.tagName !== 'BUTTON' && document.activeElement?.tagName !== 'SUMMARY') document.querySelector<HTMLElement>('.panel:not([hidden]) .big')?.click();
    const n = /^Digit([1-5])$/.exec(code); if (n) this.g.use(C.GADGETS[+n[1] - 1].key);
    if (code === 'Escape' || code === 'KeyP') { if (this.g.mode === 'play') this.act('pause'); else if (!$('pause').hidden) this.act('resume'); }
  }

  // ---------- HUD ----------
  private put(id: string, v: string) { if (this.last[id] !== v) { this.last[id] = v; $(id).textContent = v; } }
  private bar(id: string, k: number) { const v = `scaleX(${Math.max(0, Math.min(1, k)).toFixed(3)})`; if (this.last[id] !== v) { this.last[id] = v; $(id).style.transform = v; } }
  private cls(id: string, c: string, on: boolean) { const k = id + '.' + c, v = on ? '1' : ''; if (this.last[k] !== v) { this.last[k] = v; $(id).classList.toggle(c, on); } }
  hud(dt: number) {
    const g = this.g, p = g.p, on = g.mode === 'play' || g.mode === 'rise';
    this.cls('hud', 'on', on); this.cls('ctl', 'on', on);
    if ((this.toastT -= dt) <= 0) { const n = this.notes.shift(); if (n) this.show(n); else this.cls('toast', 'on', false); }
    if ((this.tipT -= dt) <= 0) { const n = on ? this.tips.shift() : undefined; if (n) { this.put('tip', n); this.cls('tip', 'on', true); this.tipT = 5; } else { this.cls('tip', 'on', false); this.tipT = 0; } }
    if (!on) return;
    this.bar('o2', p.o2 / g.st.o2); this.put('o2n', String(Math.ceil(p.o2))); this.cls('o2w', 'low', p.o2 < g.st.o2 * .25);
    this.bar('hp', p.hp / g.st.hp); this.put('hpn', String(Math.ceil(Math.max(0, p.hp)))); this.cls('hpw', 'low', p.hp < g.st.hp * .3);
    this.put('money', short(g.s.money)); this.put('depth', p.cy < C.OFF ? '0 m' : `${C.depthM(p.cy)} m`); this.put('cargo', `${g.load}/${g.st.cap}`); this.cls('cargow', 'full', g.load >= g.st.cap);
    this.cls('quest', 'ev', !!g.ev);
    if (g.ev) { const e = g.ev, k = 'ev' + e.d.id + lang(), s = Math.ceil(e.t); this.cls('quest', 'on', true); if (this.last['q-t'] !== k) { this.last['q-t'] = k; $('q-t').textContent = T(e.d.name); } this.put('q-n', `${e.d.n - e.n}/${e.d.n} · ${C.depthM(e.y)} m · ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); this.bar('q-k', e.t / C.EVENT_TIME); this.cls('depthw', 'best', false); }
    else { const q = tracked(g.s), k = q ? `${q.id}${lang()}` : ''; this.cls('quest', 'on', !!q); if (q) { if (this.last['q-t'] !== k) { this.last['q-t'] = k; $('q-t').textContent = this.goalText(q.g); } const [a, b, u] = this.prog(q.g); this.put('q-n', `${short(a)}/${short(b)}${u}`); this.bar('q-k', a / b); } this.cls('depthw', 'best', p.cy > C.OFF + 9 && C.depthM(p.cy) >= g.s.best); }
    this.bar('fev', g.fever / 100); this.cls('fevw', 'on', g.fever > 1 || g.combo > 1); this.cls('fevw', 'max', g.feverT > 0); this.put('combo', g.feverT > 0 ? 'FEVER!' : g.combo > 1 ? T('Combo {0}×', g.combo) : 'Fever');
    const se = g.season, ni = g.night, sk = `${se}${ni}${lang()}`; if (this.last.sky !== sk) { this.last.sky = sk; $<HTMLImageElement>('sky-s').src = I.seasonIcon(se); $<HTMLImageElement>('sky-n').src = I.sunIcon(!ni); $('sky').setAttribute('aria-label', this.skyName()); $('sky').classList.toggle('night', ni); }
    { const k = g.s.clock % C.DAY / C.DAY; this.bar('sky-k', ni ? (k - C.NIGHT0) / (C.NIGHT1 - C.NIGHT0) : (k >= C.NIGHT1 ? k - C.NIGHT1 : k + 1 - C.NIGHT1) / (C.NIGHT0 + 1 - C.NIGHT1)); }
    this.cls('home', 'go', !!g.goal?.home);
    for (const d of C.GADGETS) { const b = $(`gad-${d.key}`).lastElementChild as HTMLElement, n = String(g.s.gad[d.key]); if (b.textContent !== n) { b.textContent = n; b.parentElement!.classList.toggle('off', n === '0'); } }
  }
  /** Semua kabar memakai satu tempat di bawah HUD dan bergantian, supaya tidak pernah bertumpuk menutupi kapal. */
  private notes: Note[] = []; private now = '';
  private show(n: Note) { const t = $('toast'), b = document.createElement('b'); this.now = n.m + n.h; b.textContent = n.m; b.style.color = n.col; t.replaceChildren(b, n.h && ' ' + n.h); t.dataset.k = n.k; this.cls('toast', 'on', true); this.toastT = n.h ? 3 : 2.2; }
  private note(n: Note) {
    if (this.toastT > 0 && this.now === n.m + n.h) return void (this.toastT = 2.2);
    if (this.toastT <= 0 || n.k === 'warn' || n.k === 'quest' || !this.input.enabled) return this.show(n); // bahaya dan misi menyela antrean
    if (!this.notes.some(q => q.m === n.m)) { this.notes.push(n); if (this.notes.length > 3) this.notes.shift(); }
  }
  toast(m: string, kind = 'info') { this.note({ m, h: '', k: kind, col: '' }); }
  tip(id: string, m: string) { if (this.g.s.tips.includes(id)) return; this.g.s.tips.push(id); this.tips.push(m); }
  banner(b: number) { const z = C.BIOMES[b]; this.sky(z.name, z.hint, z.accent); }
  /** Kabar berjudul: bioma, musim, malam, kapal baru. */
  sky(title: string, hint: string, col: string) { this.note({ m: T(title), h: T(hint), k: 'info', col }); }

  private skyName() { const s = this.g.s; return T('{0}, day {1} of {2}', T(C.SEASONS[this.g.season].name), Math.floor(s.clock / C.DAY) % C.SEASON_DAYS + 1, C.SEASON_DAYS) + ' · ' + (this.g.night ? T('Night') : T('Daytime')); }

  // ---------- Panel ----------
  private open(id: string) { for (const p of document.querySelectorAll<HTMLElement>('.panel')) p.hidden = p.id !== id; this.input.enabled = !id; $('toast').classList.toggle('low', !!id); if (id) { this.input.reset(); this.notes = this.notes.filter(n => n.k !== 'info'); if ($('toast').dataset.k === 'info') this.toastT = 0; } this.confirm = ''; }
  title() { this.open('title'); $('t-play').textContent = this.g.s.dives ? T('Continue') : T('Start diving'); $('t-info').textContent = this.g.s.dives ? T('Deepest {0} m, relics {1}/15', this.g.s.best, this.g.s.relics.length) : T('Dig, grab the treasure, surface before your air runs out.'); }
  dock(r: Receipt, up = false) {
    this.receipt = r; if (up) { this.input.enabled = false; setTimeout(() => { if (this.g.mode === 'panel' && this.g.p.cy === 0 && !document.querySelector('.panel:not([hidden])')) this.dock(r); }, 800); return; }
    if (r.total) this.snd.coin(); this.open('dock'); this.drawDock(); this.preview(); if (this.g.picked) this.toast(T('The richest waters this ship can reach are almost empty. Upgrade its hull, or find new waters under Routes.'), 'good'); }
  private drawDock() {
    const s = this.g.s; this.put('d-money', fmt(s.money));
    const r = this.receipt; $('d-rec').innerHTML = r && r.total ? `<div class="sold">${r.rows.map(x => `<span><img src="${I.oreIcon(x.ore)}" alt="${T(C.ORES[x.ore].name)}">×${x.n}</span>`).join('')}</div><strong>+${fmt(r.total)} ${coin}</strong>` : `<p>${T('Oxygen and hull are full again.')}</p>`;
    const se = C.SEASONS[this.g.season], ni = this.g.night; $('d-sky').innerHTML = `<img src="${I.seasonIcon(this.g.season)}" alt=""><p><b>${this.skyName()}</b>${T(se.bad)} ${T(se.good)}</p><button class="alt" data-a="rest" data-v="${ni ? 'day' : 'night'}"><img src="${I.sunIcon(!ni)}" alt="">${ni ? T('Sleep till dawn') : T('Wait for night')}</button>`;
    const badge: Partial<Record<Tab, number>> = { con: s.contracts.filter(c => c.have >= c.need).length, ship: C.SHIPS.filter(q => this.canGet(q)).length, map: +this.g.picked, lab: C.MODS.filter(m => !s.mods[m.id] && met(s, m.need) && s.money >= this.g.modCost(m)).length };
    $('d-tabs').innerHTML = ([['up', T('Upgrades')], ['ship', T('Hangar')], ['lab', T('Lab')], ['gad', T('Gear')], ['mus', T('Museum')], ['con', T('Missions')], ['map', T('Routes')]] as [Tab, string][]).map(([k, n]) => `<button role="tab" data-a="tab" data-v="${k}" aria-selected="${k === this.tab}">${n}${badge[k] ? `<em>${badge[k]}</em>` : ''}</button>`).join('');
    $('d-body').innerHTML = { up: () => this.vUp(), ship: () => this.vShip(), lab: () => this.vLab(), gad: () => this.vGad(), mus: () => this.vMus(), con: () => this.vCon(), map: () => this.vMap() }[this.tab]();
    $('dock').dataset.tab = this.tab; $('d-pre').hidden = !['up', 'ship', 'lab'].includes(this.tab); $('d-pre').classList.toggle('hang', this.tab === 'ship');
  }
  /** Bahan yang dibutuhkan, stoknya, dan tempat mencarinya bila kurang. */
  private mats(need: number[]) { const s = this.g.s; return need.some(Boolean) ? `<p class="mats">${need.map((n, i) => n ? `<span class="${s.mat[i] >= n ? '' : 'no'}"><i style="background:${C.MATS[i].col}"></i>${T(C.MATS[i].name)} ${s.mat[i]}/${n}${s.mat[i] >= n ? '' : ` · ${T(C.BIOMES[i].name)}`}</span>` : '').join('')}</p>` : ''; }
  private lack(need: number[]) { const s = this.g.s, i = need.findIndex((n, i) => s.mat[i] < n); return i < 0 ? '' : T('You need {0}. Look in chests and amber in {1}.', T(C.MATS[i].name), T(C.BIOMES[i].name)); }
  private btn(a: string, v: string, cost: number, was = 0, ready = true) { const ok = ready && this.g.s.money >= cost; return `<button class="buy" data-a="${a}" data-v="${v}" ${ok ? '' : 'aria-disabled="true"'}>${was ? `<s>${short(was)}</s>` : ''}${short(cost)} ${coin}</button>`; }
  private vUp() {
    const s = this.g.s;
    const val = (k: C.UpKey, st: Stats) => ({ drill: T('Power {0}', dec(st.power)), oxy: T('{0} seconds', st.o2), hull: st.safe > 900 ? T('{0} HP, safe at any depth', st.hp) : T('{0} HP, safe to {1} m', st.hp, st.safe * C.M), cargo: T('{0} slots', st.cap), engine: T('Speed {0}', dec(st.speed)), lamp: T('Sight {0} m', dec(st.light * C.M, 0)) })[k];
    const off = C.UPGRADES.some(u => this.g.upCost(u.key).off);
    return `<p class="fit"><b>${T('{0} upgrades', T(C.shipOf(s.ship).name))}</b> ${off ? T('{0}% off until this ship catches up with your best one.', C.CATCH_UP * 100) : ''}</p>` + '<ul class="rows">' + C.UPGRADES.map(u => {
      const lv = s.lv[u.key], max = lv >= 5, look = { ...s.lv, [u.key]: Math.min(5, lv + 1) }, next = statsOf({ ...s, lv: look });
      return `<li><img class="ic" src="${I.upIcon(u.key, look, s.ship, this.g.markNow)}" alt=""><div><h3>${T(u.name)} <small>${max ? T(u.tiers[5]) : `${T(u.tiers[lv])} → ${T(u.tiers[lv + 1])}`}</small></h3><p>${T(max ? u.perks[5] : u.perks[lv + 1])}</p><div class="pips" aria-label="${T('Level {0} of 5', lv)}">${[0, 1, 2, 3, 4].map(i => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}<span>${max ? val(u.key, this.g.st) : `${val(u.key, this.g.st)} → ${val(u.key, next)}`}</span></div></div>${max ? `<b class="max">${T('Max')}</b>` : this.btn('up', u.key, this.g.upCost(u.key).cost, this.g.upCost(u.key).off ? u.cost[lv] : 0)}</li>`;
    }).join('') + '</ul>';
  }
  private look(id = this.g.s.ship) { const s = this.g.s; return lookOf(levelsOf(s, id), s.on.map(id => ({ col: C.modOf(id).col, r: s.mods[id] ?? 1 }))); }
  /** Angka kemajuan misi; misi stasiun dihitung dalam meter. */
  private prog(g: C.Goal): [number, number, string] { const s = this.g.s; if (g.k === 'station') { const n = g.n * C.ZONE * C.M; return [met(s, g) ? n : Math.min(n - 1, s.best), n, ' m']; } return [Math.min(g.n, goalNow(s, g)), g.n, g.k === 'depth' ? ' m' : '']; }
  quest(ch: number, goals: C.Goal[], pay: number, end: boolean) {
    if (end) this.note({ m: T('Chapter complete: {0}!', T(C.STORY[ch].name)), h: `+${fmt(pay)}. ${T('Plus one of every gadget.')}`, k: 'quest', col: '' });
    else this.note({ m: goals.length > 1 ? T('{0} missions complete!', goals.length) : T('Mission complete: {0}', this.goalText(goals[0])), h: `+${fmt(pay)}`, k: 'quest', col: '' });
    this.last['q-t'] = ''; $('quest').classList.remove('done'); void $('quest').offsetWidth; $('quest').classList.add('done');
  }
  private vStory() {
    const s = this.g.s, ch = chapterOf(s), c = C.STORY[ch], now = tracked(s)?.id;
    const past = `<ol class="chaps" aria-label="${T('Chapters')}">${C.STORY.map((q, i) => `<li class="${i < ch ? 'ok' : i === ch ? 'now' : ''}">${i < ch ? '✓' : i + 1}</li>`).join('')}</ol>`;
    if (!c) return `<section class="story">${past}<h2>${T('Every mission complete')}</h2><p>${T(C.STORY[ch - 1].end)}</p></section>`;
    return `<section class="story">${past}<h2>${T('Chapter {0}: {1}', ch + 1, T(c.name))}</h2><p>${ch ? T(C.STORY[ch - 1].end) + ' ' : ''}${T(c.story)}</p><ul>${c.goals.map((g, i) => { const id = C.questId(ch, i), ok = s.quest.includes(id), [a, b, u] = this.prog(g); return `<li class="${ok ? 'ok' : ''}"><button data-a="pin" data-v="${id}" ${ok ? 'disabled' : ''} aria-pressed="${id === now}"><b>${this.goalText(g)}</b><span>${ok ? '✓' : `${fmt(a)}/${fmt(b)}${u}`}</span><div class="prog"><i style="width:${a / b * 100}%"></i></div>${id === now ? `<small>${T('Shown on screen')}</small>` : ''}</button></li>`; }).join('')}</ul><p class="gift">${T('Each mission pays {0} coins. Finish the chapter for {1} more and one of every gadget.', fmt(c.pay), fmt(c.pay * 2))}</p></section><h3 class="sub">${T('Jobs')}</h3>`;
  }
  private goalText(g: C.Goal) { return ({ sell: T('Earn {0} coins', fmt(g.n)), up: T('Buy {0} upgrades', g.n), station: T('Reach the station at {0} m', g.n * C.ZONE * C.M), fleet: T('Own {0} ships', g.n), mod: T('Own {0} modules', g.n), mark: T('Evolve a ship to Mark {0}', g.n > 2 ? 'III' : 'II'),  depth: T('Reach {0} m', g.n), relic: T('Find {0} relics', g.n), job: T('Finish {0} jobs', g.n), boss: T('Defeat the Nightmaw {0}×', g.n), alpha: T('Defeat {0} Alphas', g.n), kill: T('Defeat {0} creatures', g.n), fever: T('Trigger Fever {0} times', g.n), heart: T('Find the Heart of the Abyss') + (g.n > 1 ? ` ×${g.n}` : '') })[g.k]; }
  private goalBar(g: C.Goal) { const n = Math.min(g.n, goalNow(this.g.s, g)); return `<div class="goal"><span>${this.goalText(g)}</span><b>${fmt(n)}/${fmt(g.n)}</b><div class="prog"><i style="width:${n / g.n * 100}%"></i></div></div>`; }
  private canGet(q: C.Ship) { const s = this.g.s; return !s.ships[q.id] && met(s, q.need) && s.money >= q.cost; }
  private vShip() {
    const s = this.g.s, q = C.shipOf(this.pick), mk = s.ships[q.id], open = met(s, q.need), known = !!mk || open;
    const fleet = `<div class="fleet">${C.SHIPS.map(k => { const kn = !!s.ships[k.id] || met(s, k.need); return `<button data-a="pick" data-v="${k.id}" aria-pressed="${k.id === q.id}" aria-label="${kn ? T(k.name) : T('Unknown ship')}"><img src="${I.hullIcon(k.id, this.look(k.id), Math.max(1, s.ships[k.id]), !kn)}" alt="">${this.canGet(k) ? '<em>!</em>' : ''}${k.id === s.ship ? `<i>${T('In use')}</i>` : ''}</button>`; }).join('')}</div>`;
    if (!known) return `${fleet}<div class="berth"><h3>${T('Unknown ship')}</h3><p class="tease">${T(q.tease)}</p>${this.goalBar(q.need!)}<p>${q.cost ? T('Then {0} coins to bring it in.', fmt(q.cost)) : T('It joins you for free once you do this.')}</p></div>`;
    const m = Math.max(1, mk), pc = (n: number) => Math.round(n * (1 + (m - 1) * .1) * 100), st: [string, number][] = [[T('Drill'), pc(q.power)], [T('Speed'), Math.round(q.speed * (1 + (m - 1) * .05) * 100)], [T('Hull'), pc(q.hp)], [T('Cargo'), pc(q.cap)], [T('Oxygen'), pc(q.o2)]];
    const mark = (i: 0 | 1) => { const has = mk >= i + 2, next = mk === i + 1, deep = s.best >= C.MARK_DEPTH[i]; return `<li class="${has ? 'has' : ''}"><div><h3>Mark ${i ? 'III' : 'II'}</h3><p>${T(q.marks[i])} ${T('All stats +10%.')}</p>${has ? '' : this.mats(C.MARK_MATS[i])}</div>${has ? `<b class="max">${T('Done')}</b>` : !deep ? `<b class="max">${T('Reach {0} m', C.MARK_DEPTH[i])}</b>` : next && s.ship === q.id ? this.btn('mark', q.id, C.MARK_COST[i], 0, hasMats(s, C.MARK_MATS[i])) : `<b class="max">${short(C.MARK_COST[i])} ${coin}</b>`}</li>`; };
    return `${fleet}<div class="berth"><h3>${T(q.name)} <small>${T(q.role)}</small></h3><p><b>${T(q.skill)}.</b> ${T(q.does)}${q.id === 'goldfin' ? '' : ' ' + T('Recharges in {0} seconds.', dec((q.id === 'narwhal' && m >= 3 ? 8 : q.cd) * (1 - mod(s, 'clock') / 100), 0))}</p><p>${T(q.weak)}</p><p class="lvl">${T('Upgrades {0}/30', Object.values(levelsOf(s, q.id)).reduce((a, b) => a + b, 0))}${mk ? '' : '. ' + T('Starts {0} levels below your best upgrades. Catching up is {1}% off, and your other ships keep theirs.', C.INHERIT, C.CATCH_UP * 100)}</p>
      ${!mk ? `<button class="big" data-a="get" data-v="${q.id}">${q.cost ? `${T('Bring it in')} ${short(q.cost)} ${coin}` : T('Welcome aboard')}</button>` : s.ship === q.id ? '' : `<button class="alt sail" data-a="use" data-v="${q.id}">${T('Sail this ship')}</button>`}
      <dl class="stats">${st.map(([n, v]) => `<div><dt>${n}</dt><dd class="${v < 100 ? 'lo' : ''}"><i style="width:${Math.min(100, v / 1.8)}%"></i></dd><b>${v}%</b></div>`).join('')}</dl></div><ul class="rows">${mark(0)}${mark(1)}</ul>`;
  }
  private vLab() {
    const s = this.g.s, n = slotsOf(s), nx = C.SLOT_AT.find(g => !met(s, g)), val = (m: C.Mod, r: number) => T(m.desc, m.v[r].toLocaleString(loc()));
    const row = (m: C.Mod) => {
      const r = s.mods[m.id] ?? 0, on = s.on.includes(m.id), open = met(s, m.need), c = this.g.modCost(m);
      if (!open) return `<li class="lock"><img class="ic" src="${I.modIcon(m, false)}" alt=""><div><h3>${T(m.name)}</h3><p>${val(m, 0)}</p>${this.goalBar(m.need)}</div></li>`;
      return `<li class="${on ? 'has' : ''}"><img class="ic" src="${I.modIcon(m, true)}" alt=""><div><h3>${T(m.name)}</h3><p>${val(m, Math.max(0, r - 1))}${r && r < 3 ? ` <small>${T('Next: {0}', m.v[r].toLocaleString(loc()))}</small>` : ''}</p><div class="pips" aria-label="${T('Level {0} of 3', r)}">${[0, 1, 2].map(i => `<i class="${i < r ? 'on' : ''}"></i>`).join('')}</div>${this.mats(C.modMats(m, r))}</div><div class="acts">${r ? `<button class="alt" data-a="fit" data-v="${m.id}" aria-pressed="${on}">${on ? T('Fitted') : T('Fit')}</button>` : ''}${r < 3 ? this.btn('mod', m.id, c, 0, hasMats(s, C.modMats(m, r))) : `<b class="max">${T('Max')}</b>`}</div></li>`;
    };
    return `<div class="slots"><p><b>${T('Slots {0}/{1}', s.on.length, n)}</b> ${nx ? T('Next slot: {0}.', this.goalText(nx)) : T('All slots open.')}</p><div>${Array.from({ length: 5 }, (_, i) => `<span class="${i < n ? '' : 'shut'}">${s.on[i] ? `<img src="${I.modIcon(C.modOf(s.on[i]), true)}" alt="${T(C.modOf(s.on[i]).name)}">` : ''}</span>`).join('')}</div></div><ul class="rows">${[...C.MODS].sort((a, b) => +met(s, b.need) - +met(s, a.need) || goalNow(s, b.need) / b.need.n * +!met(s, b.need) - goalNow(s, a.need) / a.need.n * +!met(s, a.need)).map(row).join('')}</ul>`;
  }
  private skillTip() { const s = this.g.s, n = T(C.shipOf(s.ship).skill); this.tip('sk-' + s.ship, this.pc ? T('Press Space or click your ship to use {0}.', n) : T('Tap your ship to use {0}.', n)); }
  private vGad() { return '<ul class="rows">' + C.GADGETS.map(d => { const n = this.g.s.gad[d.key]; return `<li><img class="ic" src="${I.gadIcon(d.key)}" alt=""><div><h3>${T(d.name)} <small>${n}/${C.GAD_MAX}</small></h3><p>${T(d.desc)}</p></div>${n >= C.GAD_MAX ? `<b class="max">${T('Full')}</b>` : this.btn('gad', d.key, this.g.gadCost(d))}</li>`; }).join('') + '</ul>'; }
  private vMus() {
    const s = this.g.s;
    return `<p class="lead"><b>${T('{0} of 15 relics.', s.relics.length)}</b> ${T('Every relic grants a permanent bonus. Each completed hall raises sale prices by 5%. Use sonar to track relics down.')}${sets(s) ? ' ' + T('Hall bonus now: +{0}%.', sets(s) * 5) : ''}</p>` + C.BIOMES.map((b, i) => `<section class="hall" style="--c:${b.accent};--b:${b.back}"><h3>${T(b.name)}</h3><div>${[0, 1, 2].map(j => { const id = i * 3 + j, r = C.RELICS[id], k = s.relics.includes(id); return `<figure class="${k ? '' : 'un'}"><img src="${I.relicIcon(id, k)}" alt=""><figcaption>${k ? `<b>${T(r.name)}</b>${T(r.bonus)}` : `<b>${T('Not found yet')}</b>`}</figcaption></figure>`; }).join('')}</div></section>`).join('');
  }
  private cText(c: Contract): [string, string] {
    if (c.kind === 'ore') return [I.oreIcon(c.arg), T('Collect {0} × {1}', c.need, T(C.ORES[c.arg].name))];
    if (c.kind === 'chest') return [I.chestIcon(), T('Open {0} treasure chests', c.need)];
    if (c.kind === 'fever') return [I.feverIcon(), T('Trigger Fever {0} times', c.need)];
    if (c.kind === 'kill') return [I.mobIcon(), T('Defeat {0} creatures', c.need)];
    return [I.depthIcon(), T('Reach a depth of {0} m', c.need)];
  }
  private vCon() {
    return this.vStory() + '<ul class="rows">' + this.g.s.contracts.map((c, i) => { const [ic, tx] = this.cText(c), d = c.have >= c.need; return `<li class="${d ? 'done' : ''}"><img class="ic" src="${ic}" alt=""><div><h3>${tx}</h3><div class="prog"><i style="width:${Math.min(100, c.have / c.need * 100)}%"></i></div><p>${T('{0} of {1}', Math.min(c.have, c.need), c.need)}${c.kind === 'depth' ? ' m' : ''}</p></div>${d ? `<button class="buy" data-a="claim" data-v="${i}">${T('Claim')} ${short(this.g.payOf(c))} ${coin}</button>` : `<b class="max">${short(this.g.payOf(c))} ${coin}</b>`}</li>`; }).join('') + `</ul><p class="lead">${T('A new job appears as soon as you claim a reward. Finished so far: {0}.', this.g.s.done)}</p>`;
  }
  private vMap() {
    const s = this.g.s, left = this.g.tideLeft, ev = this.g.ev;
    return `<p class="lead">${T('Touch a station underwater to activate it, then descend straight to it from here.')}</p><ol class="map">${C.BIOMES.map((b, i) => { const on = i === 0 || s.stations.includes(i); return `<li style="--b:${b.back};--c:${b.soft}"><div><h3>${T(b.name)}</h3><p>${T('{0} to {1} m', i * C.ZONE * C.M, (i + 1) * C.ZONE * C.M)}</p>${i === s.tide.zone && s.tide.day === Math.floor(s.clock / C.DAY) && left ? `<p class="amber"><img src="${I.oreIcon(C.TIDE)}" alt="">${T('Golden Tide: {0} amber left today', left)}</p>` : ''}${ev && C.biomeAt(ev.y) === i ? `<p class="amber">${T(ev.d.name)} · ${C.depthM(ev.y)} m</p>` : ''}${on && i * C.ZONE >= this.g.st.safe ? `<p class="deep">${T('Too deep for this hull')}</p>` : ''}</div>${i === 0 ? `<button class="buy" data-a="dive">${T('Dive')}</button>` : on ? `<button class="buy" data-a="go" data-v="${i}">${T('To station')}</button>` : `<b class="max">${T('Not active')}</b>`}</li>`; }).join('')}</ol>
    <div class="sea"><p>${s.won ? T('You found the Heart of the Abyss. The next sea is fiercer, but all treasure is worth 50% more.') : T('Seabed picked clean? Move to new waters with fresh treasure and tunnels. You keep your upgrades, relics and stations.')}</p><button class="alt" data-a="sea">${this.confirm === 'sea' ? T('Sure? Tap again') : s.won ? T('Sail to Sea {0}', s.tier + 2) : T('Move to new waters')}</button></div>`;
  }
  /** Pratinjau kapal hidup di bengkel, selalu memakai peralatan yang terpasang. */
  private preview() {
    cancelAnimationFrame(this.raf); const cv = $<HTMLCanvasElement>('d-pre'), d = Math.min(2, devicePixelRatio || 1); let t0 = 0;
    const f = (t: number) => {
      if ($('dock').hidden) return; this.raf = requestAnimationFrame(f); if (cv.hidden || t - t0 < 30) return; t0 = t;
      const w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (!w) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      if (this.tab === 'ship') return this.berth(cv.getContext('2d')!, w, h, t / 1000);
      const c = cv.getContext('2d')!, s = this.g.s, b = Math.min(4, Math.floor(s.best / C.M / C.ZONE)), T = t / 1000, u = Math.round(h * .5); c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = C.BIOMES[b].back; c.fillRect(0, 0, w, h);
      const lr = (.9 + s.lv.lamp * .3) * u, cx = w * .42, cy = h * .5, gl = c.createRadialGradient(cx + u * .5, cy, 0, cx + u * .5, cy, lr * 1.6); gl.addColorStop(0, 'rgba(255,248,200,.5)'); gl.addColorStop(1, 'rgba(255,248,200,0)'); c.fillStyle = gl; c.fillRect(0, 0, w, h);
      const bx = Math.round(cx + u * .62); for (let y = -1; y < 3; y++) for (let x = 0; x * u + bx < w; x++) { if (y === 0 && x < 0) continue; const nm = 2; c.drawImage(previewTile(u, b, (x + y + 8) % 4 === 0 ? nm : 1, (x * 2 + y + 9) % 3, x === 0 ? 8 : 0), bx + x * u, Math.round(cy - u * .5 + y * u)); }
      for (let i = 0; i < 6; i++) { const q = (T * .5 + i / 6) % 1; c.strokeStyle = `rgba(230,255,255,${.7 * (1 - q)})`; c.lineWidth = d; c.beginPath(); c.arc(cx - u * .9 - q * u * 1.6, cy + Math.sin(i * 9) * u * .2 - q * u * .4, u * (.03 + (i % 3) * .025), 0, 7); c.stroke(); }
      c.save(); c.translate(cx, cy + Math.sin(T * 2.4) * u * .03); c.scale(u * 1.35, u * 1.35); const e = this.show3(t); if (e) { c.scale(e.z, e.z); c.translate(0, 0); } sub(c, this.look(), T, e ? 0 : 1, false, .4 + Math.sin(T * .9) * .3 + (e ? e.spin : 0), 0, s.ship, this.g.markNow); c.restore();
      if (e) this.party(c, cx, cy, u * 1.35, w, h, e.q);
      c.strokeStyle = ['#ffb36b', '#ffe08a', '#c2e6ff', '#d5ffff', '#ff9cf3', '#d6ff9a'][s.lv.drill]; c.lineWidth = u * .035; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 5 + s.lv.drill * 3; i++) { const a = Math.PI + (Math.random() - .5) * 2.4, r = u * (.1 + Math.random() * .4), x = bx, y = cy; c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.lineTo(x + Math.cos(a) * r * 1.4, y + Math.sin(a) * r * 1.4); } c.stroke();
    }; this.raf = requestAnimationFrame(f);
  }
  /** Panggung Hangar: kapal berputar pelan; yang masih misteri hanya tersingkap sepotong oleh sorot senter. */
  private mask = document.createElement('canvas');
  private berth(c: CanvasRenderingContext2D, w: number, h: number, t: number) {
    const s = this.g.s, q = C.shipOf(this.pick), known = !!s.ships[q.id] || met(s, q.need), cx = w / 2, cy = h * .53, z = h * .74, yaw = t * .7, look = known ? this.look(q.id) : { drill: 0, oxy: 0, hull: 0, cargo: 0, engine: 0, lamp: 0 };
    const paint = (x: CanvasRenderingContext2D) => { x.save(); x.translate(cx, cy + Math.sin(t * 1.8) * h * .02); x.scale(z, z); sub(x, look, t, 0, false, yaw, 0, q.id, Math.max(1, s.ships[q.id]), q.id === 'lantern' ? .3 : 0); x.restore(); };
    c.setTransform(1, 0, 0, 1, 0, 0); const g = c.createRadialGradient(cx, cy, 0, cx, cy, w * .6); g.addColorStop(0, known ? '#2a9fae' : '#0c3947'); g.addColorStop(1, known ? '#0d5666' : '#041a22'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(0,20,30,.3)'; c.beginPath(); c.ellipse(cx, h * .94, z * .5, h * .05, 0, 0, 7); c.fill(); if (known) { const e = this.show3(t * 1000); if (e) { c.save(); c.translate(cx, cy); c.rotate(0); c.scale(e.z, e.z); c.translate(-cx, -cy); } paint(c); if (e) { c.restore(); this.party(c, cx, cy, z, w, h, e.q); } return; }
    const m = this.mask; if (m.width !== w || m.height !== h) { m.width = w; m.height = h; } const x = m.getContext('2d')!; x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, w, h); paint(x); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#020f14'; x.fillRect(0, 0, w, h); c.drawImage(m, 0, 0);
    const lx = cx + Math.sin(t * .8) * z * .62, ly = cy + Math.sin(t * 1.27) * h * .2, R = h * .25, b = c.createRadialGradient(lx, ly, 0, lx, ly, R * 1.25); b.addColorStop(0, 'rgba(255,244,190,.42)'); b.addColorStop(.75, 'rgba(255,244,190,.2)'); b.addColorStop(1, 'rgba(255,244,190,0)'); c.fillStyle = b; c.fillRect(0, 0, w, h);
    c.save(); c.beginPath(); c.arc(lx, ly, R, 0, 7); c.clip(); paint(c); c.restore();
  }
  /** Perayaan setelah membeli: kapal berputar memamerkan bagian barunya, dengan nama dan percikan. */
  private fx: { t: number; name: string; col: string } | null = null;
  private cheer(name: string, col = '#ffd23f') { this.fx = { t: performance.now(), name, col }; }
  private show3(t: number) { if (!this.fx) return null; const q = (t - this.fx.t) / 1700; if (q >= 1) { this.fx = null; return null; } const k = Math.max(0, q), e = Math.min(1, k * 1.35); return { q: k, spin: (1 - (1 - e) ** 3) * Math.PI * 2, z: 1 + Math.sin(Math.min(1, k * 1.2) * Math.PI) * .22 }; }
  private party(c: CanvasRenderingContext2D, cx: number, cy: number, z: number, w: number, h: number, q: number) {
    const f = this.fx; if (!f) return; const o = Math.min(1, (1 - q) * 3); c.save(); c.globalAlpha = o * (1 - q); c.strokeStyle = f.col; c.lineWidth = z * .06 * (1 - q); c.beginPath(); c.arc(cx, cy, z * (.3 + q * 1.3), 0, 7); c.stroke();
    for (let i = 0; i < 26; i++) { const a = i * 2.4, d = z * (.35 + (1 - (1 - q) ** 2) * (.6 + (i % 5) * .16)), x = cx + Math.cos(a) * d * 1.3, y = cy + Math.sin(a) * d * .8, r = z * .05 * (1 - q) * (1 + i % 3 * .4); c.globalAlpha = o; c.fillStyle = i % 3 ? f.col : '#fff'; c.beginPath(); c.moveTo(x, y - r * 2); c.lineTo(x + r * .6, y); c.lineTo(x, y + r * 2); c.lineTo(x - r * .6, y); c.fill(); }
    const px = Math.round(Math.min(h * .19, w * .075)); c.globalAlpha = o; c.font = `${px}px "Lilita One", sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = px * .28; c.strokeStyle = '#06222b'; c.fillStyle = '#fff'; const y = h - px * .45 - Math.min(1, q * 6) * px * .1; c.strokeText(f.name, w / 2, y); c.fillText(f.name, w / 2, y); c.restore();
  }
  station(b: number, r: Receipt, first: boolean) {
    this.open('station'); $('s-t').textContent = first ? T('Station online!') : T('Depth station');
    $('s-b').innerHTML = `<p>${first ? T('You can now descend from the dock straight to: {0}.', T(C.BIOMES[b].name)) : T('Next below: {0}.', T(C.BIOMES[b].name))} ${T('Oxygen and hull fully restored.')}</p>` + (r.total ? `<div class="rec"><div class="sold">${r.rows.map(x => `<span><img src="${I.oreIcon(x.ore)}" alt="${T(C.ORES[x.ore].name)}">×${x.n}</span>`).join('')}</div><strong>+${fmt(r.total)} ${coin}</strong></div><p class="fine">${T('Stations pay 75% of dock prices.')}</p>` : '');
  }
  relic(id: number) { const r = C.RELICS[id]; this.g.mode = 'panel'; this.input.reset(); this.open('found'); $('f-b').innerHTML = `<img src="${I.relicIcon(id, true)}" alt=""><h2>${T(r.name)}</h2><p>${T(r.lore)}</p><strong>${T(r.bonus)}</strong>${sets(this.g.s) && [0, 1, 2].every(i => this.g.s.relics.includes(Math.floor(id / 3) * 3 + i)) ? `<p>${T('Museum hall complete: sale prices +5%.')}</p>` : ''}`; }
  dead(cause: string, lost: number) { setTimeout(() => { this.open('dead'); $('x-b').textContent = `${cause}. ${T('A rescue crew towed you to the dock.')}${lost ? ' ' + T('Cargo lost: {0}.', lost) : ''} ${T('Your coins, upgrades and relics are safe.')}`; }, 900); }
  win() { this.open('win'); $('w-b').innerHTML = `<img src="${I.heartIcon()}" alt=""><h2>${T('Heart of the Abyss')}</h2><p>${T('{0} meters down, you found what everyone was looking for. The dock pays well for the story, and a fiercer sea is now open under Routes.', C.ZONE * C.ZONES * C.M)}</p>`; }

  private keysHtml() {
    const k: [string, string][] = [[T('Click'), T('Go there, or attack a creature')], ['WASD', T('Steer (arrow keys work too)')], ['1–5', T('Use a gadget')], ['Space', T('Use your ship skill')], ['H', T('Return to ship')], ['Enter', T('Press the yellow button')], ['Esc', T('Pause')], ['M', T('Mute')], ['F', T('Full screen')]];
    return `<dl class="keys">${k.map(([a, b]) => `<div><dt><kbd>${a}</kbd></dt><dd>${b}</dd></div>`).join('')}</dl>`;
  }
  private setHtml() {
    const s = this.g.s.set, m: [ControlMode, string, string][] = [['stick', T('Joystick'), T('Touch and drag anywhere')], ['dpad', T('D-pad'), T('Four big buttons below')], ['tap', T('Tap to go'), T('The sub drives to that spot')]];
    const sw = (k: string, n: string) => `<button class="sw" role="switch" aria-checked="${(s as any)[k]}" data-a="set" data-v="${k}">${n}<i></i></button>`;
    $('p-b').innerHTML = `<h3>${T('Language')}</h3><div class="lang">${this.langs()}</div><h3>${T('Controls')}</h3>${this.pc ? this.keysHtml() : `<div class="modes">${m.map(([k, n, d]) => `<button data-a="mode" data-v="${k}" aria-pressed="${s.mode === k}"><b>${n}</b>${d}</button>`).join('')}</div>`}<h3>${T('Ship speed')}</h3><div class="modes">${[T('Relaxed'), T('Normal'), T('Fast')].map((n, i) => `<button data-a="pace" data-v="${i}" aria-pressed="${s.pace === i}"><b>${n}</b></button>`).join('')}</div><div class="sws">${sw('sfx', T('Sound effects'))}${sw('music', T('Music'))}${this.pc ? '' : sw('vibe', T('Vibration')) + sw('lefty', T('D-pad on the right'))}</div>${document.fullscreenEnabled ? `<button class="alt" data-a="full">${document.fullscreenElement ? T('Exit full screen') : T('Full screen')}</button>` : ''}
    <details><summary>${T('Move or erase progress')}</summary><p>${T('Copy this code to continue on another device or address. To load, paste a code and tap Load code.')}</p><textarea id="code" rows="3" spellcheck="false" aria-label="${T('Save code')}"></textarea><div class="two"><button class="alt" data-a="copy">${T('Copy code')}</button><button class="alt" data-a="load">${T('Load code')}</button></div><button class="alt danger" data-a="wipe">${T('Erase all progress')}</button></details>`;
  }
  applySet() {
    const s = this.g.s.set; setLang(s.lang); this.translate(); this.input.mode = s.mode; this.input.reset(); this.snd.sfx = s.sfx; this.snd.music = s.music; this.snd.apply();
    document.body.dataset.mode = s.mode; document.body.classList.toggle('lefty', s.lefty); for (const b of document.querySelectorAll<HTMLElement>('.mute')) { b.setAttribute('aria-pressed', String(!s.sfx && !s.music)); }
  }
  private backText() { $('p-r').textContent = this.back === 'play' ? T('Resume dive') : T('Back'); }
  private langs() { return ([['en', 'English'], ['id', 'Bahasa Indonesia']] as const).map(([k, n]) => `<button data-a="lang" data-v="${k}" lang="${k}" aria-pressed="${lang() === k}">${n}</button>`).join(''); }
  /** Menerapkan bahasa ke teks yang sudah ada di HTML. */
  private translate() {
    document.documentElement.lang = lang(); $('t-lang').innerHTML = this.langs();
    for (const e of document.querySelectorAll<HTMLElement>('[data-t]')) e.textContent = T(e.dataset.t!);
    $('home').setAttribute('aria-label', T('Return to ship'));
    for (const g of C.GADGETS) $(`gad-${g.key}`).setAttribute('aria-label', T(g.name));
    for (const e of document.querySelectorAll<HTMLElement>('[data-l], #game, #pad, button[aria-label][data-a]')) { e.dataset.l ??= e.getAttribute('aria-label')!; e.setAttribute('aria-label', T(e.dataset.l)); }
  }
  private save() { this.g.sync(); if (!store(this.g.s)) this.toast(T('Browser storage is blocked, so progress is not being saved.'), 'warn'); }

  private back: 'title' | 'dock' | 'play' = 'play';
  act(a: string, v = '', el?: HTMLElement) { this.run(a, v, el); if (['up', 'get', 'mark', 'mod', 'claim'].includes(a) && this.g.quests()) { this.redraw(); this.save(); } }
  private run(a: string, v: string, el?: HTMLElement) {
    const g = this.g, s = g.s; this.snd.unlock(); if (!['up', 'gad', 'get', 'use', 'mark', 'mod'].includes(a)) this.snd.click();
    if (a !== 'sea' && a !== 'wipe') this.confirm = '';
    switch (a) {
      case 'play': if (g.p.cy === 0) g.dock(); else { this.open(''); g.mode = 'play'; if (!s.dives) { s.dives = 1; } this.tip('move', this.pc ? T('Click a spot to go there, or steer with WASD or the arrow keys.') : { stick: T('Drag anywhere to move.'), dpad: T('Use the arrows below to move.'), tap: T('Tap any spot and the sub drives there. Tap a creature to attack it.') }[s.set.mode]); this.tip('dig', T('Push your drill into a block to dig.')); this.tip('home', T('Return to the ship to sell treasure and refill oxygen.')); } break;
      case 'tab': this.tab = v as Tab; if (v === 'ship') this.pick = s.ship; this.drawDock(); $('d-body').scrollTop = 0; break;
      case 'pin': s.pin = v; this.redraw(); this.save(); break;
      case 'up': if (g.buy(v as C.UpKey)) { const u = C.UPGRADES.find(q => q.key === v)!; this.cheer(`${T(u.name)}: ${T(u.tiers[s.lv[u.key]])}`); this.snd.upgrade(); g.vibe([20, 30, 40]); const y = $('d-body').scrollTop; this.drawDock(); $('d-body').scrollTop = y; const c = $('d-pre'); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); this.save(); } else this.poor(el); break;
      case 'gad': if (g.buyGad(v as C.GadKey)) { this.snd.coin(); const y = $('d-body').scrollTop; this.drawDock(); $('d-body').scrollTop = y; this.save(); } else this.poor(el); break;
      case 'pick': this.pick = v as C.ShipId; this.redraw(); break;
      case 'get': if (g.getShip(v as C.ShipId)) { this.cheer(T(C.shipOf(v as C.ShipId).name)); this.snd.relic(); g.vibe([40, 40, 120]); this.redraw(true); this.toast(T('{0} joins your fleet!', T(C.shipOf(v as C.ShipId).name)), 'good'); this.save(); } else this.poor(el); break;
      case 'use': if (g.setShip(v as C.ShipId)) { this.snd.upgrade(); this.redraw(true); this.save(); } break;
      case 'mark': if (g.markUp()) { this.cheer(`${T(C.shipOf(s.ship).name)} Mark ${g.markNow > 2 ? 'III' : 'II'}`); this.snd.relic(); g.vibe([40, 40, 120]); this.redraw(true); this.save(); } else this.poor(el, this.lack(C.MARK_MATS[g.markNow - 1] ?? [])); break;
      case 'mod': if (g.buyMod(v as C.ModId)) { const m = C.modOf(v as C.ModId); this.cheer(`${T(m.name)} ${'I'.repeat(s.mods[m.id]!)}`, m.col); this.snd.upgrade(); g.vibe([20, 30, 40]); this.redraw(); this.save(); } else this.poor(el, this.lack(C.modMats(C.modOf(v as C.ModId), s.mods[v as C.ModId] ?? 0))); break;
      case 'fit': if (g.toggleMod(v as C.ModId)) { this.redraw(); this.save(); } else { this.snd.deny(); this.toast(T('All slots are taken. Remove a module first.'), 'warn'); } break;
      case 'claim': { const n = g.claim(+v); if (n) { this.snd.chest(); this.toast(T('Job reward: +{0} coins', fmt(n)), 'good'); this.drawDock(); this.save(); } break; }
      case 'rest': g.rest(v === 'night'); this.drawDock(); this.save(); if (v === 'night') this.snd.night(); else this.snd.chest(); break;
      case 'dive': this.open(''); g.leave(); this.skillTip(); break;
      case 'go': this.open(''); g.travel(+v); this.banner(+v); this.skillTip(); break;
      case 'sea': if (this.confirm === 'sea') { this.confirm = ''; g.newSea(s.won); this.receipt = null; g.dock(); this.save(); this.toast(T('New waters stretch out below you.'), 'good'); } else { this.confirm = 'sea'; this.drawDock(); } break;
      case 'stay': this.open(''); g.mode = 'play'; this.save(); break;
      case 'surface': { const fee = 40 * Math.round((g.p.cy - C.OFF) / C.ZONE); this.open(''); s.money = Math.max(0, s.money - fee); g.dock(); break; }
      case 'home': this.open(''); g.dock(); break;
      case 'pause': this.back = g.mode === 'title' ? 'title' : g.mode === 'play' ? 'play' : 'dock'; if (g.mode === 'play') { g.mode = 'panel'; this.save(); } this.setHtml(); this.open('pause'); this.backText(); break;
      case 'resume': if (this.back === 'title') this.title(); else if (this.back === 'dock') { this.open('dock'); this.drawDock(); this.preview(); } else { this.open(''); g.mode = 'play'; } break;
      case 'mode': s.set.mode = v as ControlMode; this.applySet(); this.setHtml(); this.save(); break;
      case 'pace': s.set.pace = +v; g.restat(); this.setHtml(); this.save(); break;
      case 'set': { const k = v as 'sfx' | 'music' | 'vibe' | 'lefty'; s.set[k] = !s.set[k]; this.applySet(); this.setHtml(); this.save(); break; }
      case 'lang': if (v !== 'en' && v !== 'id') break; s.set.lang = v; this.applySet(); this.save(); if (!$('pause').hidden) { this.setHtml(); this.backText(); } else this.title(); break;
      case 'mute': { const on = !(s.set.sfx || s.set.music); s.set.sfx = s.set.music = on; this.applySet(); this.save(); break; }
      case 'full': (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' })).then(() => this.setHtml()).catch(() => this.toast(T('Full screen is not allowed here.'), 'warn')); break;
      case 'copy': { this.save(); const t = $<HTMLTextAreaElement>('code'); t.value = encode(s); t.select(); (navigator.clipboard?.writeText(t.value) ?? Promise.reject()).then(() => this.toast(T('Save code copied.'), 'good')).catch(() => this.toast(T('Press and hold the code to copy it.'))); break; }
      case 'load': { const n = decode($<HTMLTextAreaElement>('code').value); if (!n) { this.toast(T('That code was not recognized.'), 'warn'); break; } this.restart(n); this.toast(T('Progress loaded.'), 'good'); break; }
      case 'wipe': if (this.confirm === 'wipe') { const n = fresh(); n.set = { ...s.set }; this.restart(n); } else { this.confirm = 'wipe'; if (el) el.textContent = T('Sure? Everything will be lost. Tap again'); } break;
    }
  }
  /** Menggambar ulang dermaga tanpa menggeser posisi gulir. */
  private redraw(pop = false) { const y = $('d-body').scrollTop; this.drawDock(); $('d-body').scrollTop = y; if (pop) { const c = $('d-pre'); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } }
  private restart(n: ReturnType<typeof fresh>) { this.last = {}; this.g.boot(n); this.g.mode = 'title'; this.applySet(); this.save(); this.title(); }
  private poor(el?: HTMLElement, why = '') { this.snd.deny(); this.toast(why || T('Not enough coins.'), 'warn'); if (el) { el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); } }
}
let pvKey = 0; const pv = new Map<string, HTMLCanvasElement>();
/** Ubin pratinjau punya cache sendiri supaya tidak menggusur cache ubin dunia. */
function previewTile(u: number, b: number, k: number, v: number, m: number) {
  if (pvKey !== u) { pv.clear(); pvKey = u; } const key = `${b}${k}${v}${m}`; let c = pv.get(key);
  if (!c) { c = document.createElement('canvas'); c.width = c.height = u; c.getContext('2d')!.drawImage(tile(96, b, k, v, m), 0, 0, u, u); pv.set(key, c); } return c;
}
