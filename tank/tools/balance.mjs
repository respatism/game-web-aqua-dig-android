// Bot sederhana memainkan simulasi tanpa browser untuk mengecek lama level dan kesulitan.
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
const r = await build({ stdin: { contents: "export * from './game'; export * from './config';", resolveDir: fileURLToPath(new URL('../src', import.meta.url)), loader: 'ts' }, bundle: true, write: false, format: 'esm' });
const { Game, LEVELS, SPECIES, PELLET_COST } = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].contents).toString('base64'));
const skill = Number(process.argv[2]) || .7, dt = 1 / 30, unlocked = []; let bad = 0; // skill: seberapa sering bot bertindak tepat
function play(lvl) {
  let end = '', kills = 0, g; const forms = ['twin', 'chain', 'rail'];
  g = new Game({ snd() { }, tip() { }, buzz() { }, stat(k) { if (k === 'kills') kills++; }, found: () => false, banner() { }, toast() { }, win() { end = 'menang'; }, lose() { end = 'kalah'; }, choose(k) { if (k === 'form') g.setForm(forms[lvl % 3]); else if (!g.glass) g.setGlass(['thermal', 'prism', 'aegis'][lvl % 3]); } });
  g.size(820, 512, 60, 1); const team = unlocked.slice(-3); g.start('adv', lvl, team, null); let act = 0, deaths = 0, prev = g.fish.length, boss = 0;
  while (!end && g.time < 3000) {
    g.update(dt); if (g.fish.length < prev) deaths++; prev = g.fish.length; if (g.boss && !boss) boss = g.time; if (g.modReady >= 0) g.addMod(g.mods.length % 2 ? 'clock over salvage'.split(' ').find(m => { const n = g.mods.length; g.addMod(m); return g.mods.length > n; }) : 'bio');
    if ((act -= dt) > 0) continue; act = .16 / skill;
    if (g.aliens.length) { const a = g.aliens.reduce((b, x) => x.hp < b.hp ? x : b), w = g.weak(a); if (w && Math.random() < skill * .7) g.form === 'rail' ? g.shoot(w.x, w.y, .3) : g.shoot(w.x, w.y); else g.shoot(a.x - a.dir * a.r * .3, a.y); for (const p of g.pets) if (p.cd <= 0 && Math.random() < .1) g.touchPet(p); }
    if (Math.random() < skill * .55) { const c = g.coins[0]; if (c) g.sweep(c.x, c.y, c.x + 60, c.y); }
    const h = g.fish.filter(f => f.food < 55 && !SPECIES[f.sp].meat).sort((a, b) => a.food - b.food)[0]; if (h && g.pellets.length < Math.min(g.pelletMax, g.fish.length)) g.feed(h.x, h.y + 20); if (g.gauge >= 1) g.synergy(); if (g.up.drone && g.drone.cd <= 0 && g.fish.filter(f => f.food < 60).length > 4) g.burst();
    if (g.aliens.length > 1 || Math.random() > .1) continue; const n = g.fish.length, best = Object.keys(SPECIES).filter(s => s !== 'fang' && g.avail(s)).pop(), want = [];
    if (n < 7) want.push('gupi'); if (n < 7 + lvl) want.push(best); for (const u of ['foodN', 'foodQ', 'laser', 'drone', 'refiner', 'glass', 'magnet']) { const p = g.price(u); if (g.avail(u) && p !== null && p < LEVELS[lvl - 1].egg * 1.1 && !(u === 'glass' && g.glass)) want.push(u); } if (n >= 6 && !g.aliens.length && !want.some(u => g.price(u) < g.price('egg') * .6)) want.unshift('egg');
    const w = want.find(u => g.money >= g.price(u) + PELLET_COST * 4 * lvl); if (w) g.buy(w);
  }
  if (g.coins.some(c => !isFinite(c.x)) || !isFinite(g.money)) { bad++; console.log('GAGAL: angka rusak'); }
  console.log(`L${lvl} ${end || 'waktu habis'} ${(g.time / 60).toFixed(1)} mnt | boss ${boss ? (g.time - boss - 4.5).toFixed(0) + ' dtk' : '-'} | ikan ${g.fish.length}, mati ${deaths}, alien ${kills}, gelombang ${g.wave} | $${g.earned | 0} | laser ${g.up.laser} ${g.form} pakan ${g.up.foodQ}`); return end === 'menang';
}
for (let i = 1; i <= LEVELS.length; i++) { let ok = 0; for (let j = 0; j < 3; j++) if (play(i)) ok++; if (!ok) bad++; unlocked.push(LEVELS[i - 1].pet); }
console.log(bad ? `${bad} masalah` : 'Semua level bisa dimenangkan'); process.exit(bad ? 1 : 0);
