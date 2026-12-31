// Bot memainkan game tanpa layar untuk memeriksa keseimbangan: node tools/balance.mjs [seed] [dasar|armada]
// Tanpa argumen kedua bot juga membeli kapal dan modul; `dasar` hanya peralatan lama; `armada` menguji semua kapal Mark III dengan semua modul
import { build } from 'esbuild';
const src = `export * from './game'; export * as C from './config'; export { fresh, encode, decode } from './save'; export { translated } from './i18n';`;
const out = (await build({ stdin: { contents: src, resolveDir: 'src', loader: 'ts' }, bundle: true, write: false, format: 'esm' })).outputFiles[0].text;
const { Game, C, levelsOf, fresh, encode, decode, translated } = await import('data:text/javascript;base64,' + Buffer.from(out).toString('base64'));
let sd = Number(process.argv[2]) || 1; Math.random = () => { sd = (sd * 1664525 + 1013904223) % 4294967296; return sd / 4294967296; };
// Setiap teks yang tampil harus punya terjemahan
import { readFileSync } from 'node:fs';
const texts = [...C.EVENTS.flatMap(e => [e.name, e.hint]), ...C.MATS.map(m => m.name), C.RAIDER.name, 'Golden Tide', ...C.STORY.flatMap(q => [q.name, q.story, q.end]), ...C.SEASONS.flatMap(q => [q.name, q.bad, q.good]), C.BOSS.name, ...C.SHIPS.flatMap(q => [q.name, q.role, q.weak, q.skill, q.does, ...q.marks, q.tease].filter(Boolean)), ...C.MODS.flatMap(m => [m.name, m.desc]), 'The richest waters this ship can reach are almost empty. Upgrade its hull, or find new waters under Routes.', 'A new ship is waiting in the Hangar.', 'Nightfall', 'Daybreak', ...C.BIOMES.flatMap(b => [b.name, b.hint]), ...C.ORES.map(o => o.name), ...C.UPGRADES.flatMap(u => [u.name, ...u.tiers, ...u.perks.filter(Boolean)]), ...C.GADGETS.flatMap(g => [g.name, g.desc]), ...C.RELICS.flatMap(r => [r.name, r.lore, r.bonus]), ...C.CREATURES.map(c => c.name)];
for (const f of ['ui', 'game', 'render']) for (const m of readFileSync(`src/${f}.ts`, 'utf8').matchAll(/\bT\((?:'([^']+)'|"([^"]+)")/g)) texts.push(m[1] ?? m[2]);
for (const m of readFileSync('src/index.html', 'utf8').matchAll(/data-t="([^"]+)"/g)) texts.push(m[1]);
const missing = texts.filter(t => !translated(t)); if (missing.length) throw new Error('Belum diterjemahkan: ' + missing.join(' | '));
const nil = new Proxy({}, { get: () => () => { } }), input = { dir: -1, update() { }, arrived() { }, reset() { this.dir = -1; } };
let questPay = 0; const chaps = [];
const plan = process.argv[3] ?? 'penuh', army = plan === 'armada', got = [], casts = {};
const s = fresh(); s.tips = []; let sky = {}, deaths = {}, won = 0, died = false, mins = 0, relics = 0, feverN = 0;
const g = new Game(s, input, nil, { toast: m => { if (m.startsWith('FEVER')) feverN++; }, tip() { }, dock() { }, station() { }, relic() { relics++; }, dead: c => { deaths[c] = (deaths[c] || 0) + 1; died = true; }, win() { won = mins; }, quest(ch, q, pay, end) { questPay += pay; if (end) chaps.push(`${mins.toFixed(0)}m bab ${ch + 1}`); }, biome() { }, sky(t) { sky[t] = (sky[t] || 0) + 1; }, save() { } });
const W = C.W; let path = [];
// Dijkstra sederhana: biaya = waktu gali/berenang
function route(goal, cap = 4000) {
  const { cx, cy } = g.p, dist = new Map([[cy * W + cx, 0]]), prev = new Map(), q = [[0, cy * W + cx]], pw = g.st.power, v = 1 / g.st.speed; let n = 0;
  while (q.length && n++ < cap) {
    let bi = 0; for (let i = 1; i < q.length; i++) if (q[i][0] < q[bi][0]) bi = i; const [d, k] = q[bi]; q[bi] = q[q.length - 1]; q.pop(); if (d > dist.get(k)) continue;
    const x = k % W, y = (k / W) | 0; if (goal(x, y, d)) { const r = []; let c = k; while (prev.has(c)) { r.unshift(c); c = prev.get(c); } return { r, d }; }
    for (let i = 0; i < 4; i++) { const nx = x + C.DX[i], ny = y + C.DY[i], t = g.w.get(nx, ny); if (nx < 0 || nx >= W || ny < 0 || t === C.BEDROCK || t === C.MINE || (t === C.MAGMA && s.lv.drill < 4)) continue; if (t === C.HARD && s.lv.drill < C.HARD_REQ[C.biomeAt(ny)]) continue;
      const gr = C.GRADE[C.biomeAt(ny)], c = d + v + (C.isSolid(t) ? (t === C.SOFT ? .24 : t === C.HARD ? 1.3 : t === C.BOULDER ? 3 : .5) * gr / pw : 0), nk = ny * W + nx; if (c < (dist.get(nk) ?? 1e9)) { dist.set(nk, c); prev.set(nk, k); q.push([c, nk]); } }
  } return null;
}
const log = [], order = ['drill', 'oxy', 'cargo', 'hull', 'engine', 'lamp']; let seas = 1, home = false, dives = 0, stuck = 0;
function lab() { for (const q of C.SHIPS) if (g.getShip(q.id)) got.push(`${mins.toFixed(0)}m ${q.name}`); const own = C.SHIPS.filter(q => s.ships[q.id]); { const sum = q => Object.values(levelsOf(s, q.id)).reduce((a, b) => a + b, 0), best = [...own].sort((a, b) => sum(b) - sum(a))[0]; g.setShip((dives % 4 === 3 ? own[(dives >> 2) % own.length] : best).id); } // kapal terkuat jadi andalan, yang lain bergantian
  for (const m of C.MODS) if (g.modCost(m) < s.money * .5 && g.buyMod(m.id)) got.push(`${mins.toFixed(0)}m ${m.name}${s.mods[m.id]}`); if (C.MARK_COST[s.ships[s.ship] - 1] < s.money * .5 && g.markUp()) got.push(`${mins.toFixed(0)}m ${s.ship} Mk${s.ships[s.ship]}`); }
function shop() { if (plan === 'penuh') lab(); for (let i = 0; i < 3; i++) if (s.contracts[i].have >= s.contracts[i].need) g.claim(i); for (; ;) { const main = C.SHIPS.every(q => Object.values(levelsOf(s, q.id)).reduce((a, b) => a + b, 0) <= Object.values(s.lv).reduce((a, b) => a + b, 0)); const k = [...order].sort((a, b) => up(a) - up(b))[0]; if (s.lv[k] >= 5 || (!main && g.upCost(k).cost > s.money * .3) || !g.buy(k)) break; log.push(`${mins.toFixed(0)}m ${k}${s.lv[k]}`); } if (plan === 'penuh' && g.picked) { g.newSea(false); seas++; } dives++; home = false; path = []; const st = Math.max(0, ...s.stations.filter(b => b * C.ZONE < g.st.safe - 10)); if (st) g.travel(st); else g.leave(); }
const up = k => s.lv[k] >= 5 ? 1e9 : C.UPGRADES.find(u => u.key === k).cost[s.lv[k]] * (k === 'lamp' ? 1.6 : 1);
function think() {
  const p = g.p;
  {
    if (path.length && path[0] === p.cy * W + p.cx) path.shift();
    if (path.length) { const k = path[0], dx = k % W - p.cx, dy = ((k / W) | 0) - p.cy; if (Math.abs(dx) + Math.abs(dy) !== 1) path = []; }
    if (!path.length) {
      const st = C.OFF + Math.floor((p.cy - C.OFF) / C.ZONE) * C.ZONE, up = s.stations.includes(C.biomeAt(p.cy)) && C.biomeAt(p.cy) > 0, back = route((x, y) => up ? x === C.DOCKX && y === st : y === 0 && Math.abs(x - C.DOCKX) < 2, 9000);
      if (g.load >= g.st.cap || !back || p.o2 < back.d * 1.35 + 9 || p.hp < g.st.hp * .3) home = true;
      if (home) path = back?.r ?? [];
      else { const safe = C.OFF + g.st.safe - 2, r = route((x, y, d) => { const t = g.w.get(x, y); return y < safe && (t >= C.ORE || t === C.CHEST || t === C.RELIC || (t === C.BUBBLE && p.o2 < g.st.o2 * .8) || t === C.HEART) && (y >= p.cy - 1 || d < 1) && d < 5; }, 500) || route((x, y) => y >= Math.min(safe, p.cy + 4)); path = r?.r.slice(0, 6) ?? []; if (!path.length) home = true; }
    }
    if (path.length) { const k = path[0], dx = k % W - p.cx, dy = ((k / W) | 0) - p.cy; input.dir = dy < 0 ? 0 : dx > 0 ? 1 : dy > 0 ? 2 : 3; } else { input.dir = -1; if (++stuck > 4000) { stuck = 0; g.mode = 'dead'; died = true; } }
  }
}
input.arrived = think; // bot membelok tepat saat tiba di petak
const spell = () => { if (Math.random() < 1 / 40 / 7) { const n = g.p.cd + g.p.uses; g.cast(); if (g.p.cd + g.p.uses !== n) casts[s.ship] = (casts[s.ship] || 0) + 1; } };
const sane = () => { const p = g.p; for (const k of ['x', 'y', 'hp', 'o2', 'cd']) if (!Number.isFinite(p[k])) throw new Error('NaN pada ' + k); if (p.o2 > g.st.o2 + .01 || g.load > g.st.cap + 1) throw new Error(`Melebihi batas o2 ${p.o2}/${g.st.o2} kargo ${g.load}/${g.st.cap}`); if (C.isSolid(g.w.get(p.cx, p.cy)) && g.mode === 'play') { const f = g.w.get(p.cx, p.cy); if (f !== C.BOULDER) throw new Error('Pemain di dalam blok ' + f); } };
if (army) {
  const N = C.MODS.length; let k = 0; for (const u of Object.keys(s.lv)) s.lv[u] = 4; for (const q of C.SHIPS) s.ships[q.id] = 3; for (const m of C.MODS) s.mods[m.id] = 3; s.best = 590; s.tier = 1; s.stations = [1, 2, 3, 4];
  for (const q of C.SHIPS) for (let z = 0; z < 5; z++) { s.cargo.fill(0); s.on = Array.from({ length: 5 }, (_, i) => C.MODS[(k * 5 + i) % N].id); k++; g.setShip(q.id); if (z) g.travel(z); else g.dock(), g.leave(); s.clock = k * 97; home = false; path = [];
    for (let i = 0; i < 40 * 60; i++) { if (g.mode === 'panel' || g.mode === 'dead') { died = false; home = false; path = []; if (won) { won = 0; g.newSea(false); g.setShip(q.id); } if (z) g.travel(z); else { g.dock(); g.leave(); } } if (!g.p.moving) think(); if (home) home = false; spell(); g.update(1 / 40); sane(); } }
  console.log(`ARMADA lolos: ${k} menit permainan | skill ${JSON.stringify(casts)} | kematian ${JSON.stringify(deaths)}`); process.exit(0);
}
g.mode = 'play'; const T0 = Date.now(), limit = 240;
while (mins < limit && !won && Date.now() - T0 < 40000) {
  if (g.mode === 'panel') { if (g.p.cy === 0) shop(); else if (g.p.cy > 5) { if (home) { s.money = Math.max(0, s.money - 80); g.dock(); } else { path = []; g.mode = 'play'; } } continue; }
  if (died) { died = false; g.dock(); continue; }
  const p = g.p;
  if (!p.moving) think();
  if (plan === 'penuh') spell(); g.update(1 / 40); mins += 1 / 40 / 60; sane();
}
const r = decode(encode(s)); if (!r || r.money !== s.money || r.grid !== s.grid) throw new Error('Simpanan tidak utuh');
console.log(`${won ? 'MENANG menit ' + won.toFixed(0) : 'berhenti menit ' + mins.toFixed(0)} | laut ${seas} | selam ${dives} | terdalam ${s.best} m | relik ${relics} | fever ${feverN} | kontrak ${s.done} | koin ${s.earned}\nlangit ${JSON.stringify(sky)}\nkematian ${JSON.stringify(deaths)}\n${log.join(', ')}\nLAB ${got.join(', ')}\nskill ${JSON.stringify(casts)}\nMISI ${s.quest.length} selesai, ${questPay} koin: ${chaps.join(', ')}`);
