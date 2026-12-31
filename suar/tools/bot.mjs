// Memainkan ratusan malam tanpa layar untuk mengukur tingkat kesulitan, dibagi ke semua inti CPU. node suar/tools/bot.mjs [jumlah]
import { build } from 'esbuild';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
const src = new URL('../src', import.meta.url).pathname;
const js = (await build({ stdin: { resolveDir: src, loader: 'ts', contents: "export * from './sim'; export * from './bot'; export * from './config'; export {embers} from './save';" }, bundle: true, write: false, format: 'esm' })).outputFiles[0].text;
const { Sim, Bot, rng, embers } = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
const N = Number(process.argv[2]) || 40; let bad = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'GAGAL ') + m); if (!c) bad++; };
function night(seed, skill, { aspect = 1, perks = {}, mods = [], cap = 14 } = {}) {
  const s = new Sim({ seed, perks, mods }), r = rng(seed + 5), b = new Bot(skill, r); s.resize(aspect); let n = 0, peak = 0;
  while (s.mode !== 'over' && s.wave <= cap && n++ < 60 * 60 * 25) { s.step(b.think(s)); s.ev.length = 0; peak = Math.max(peak, s.packets.length); if (s.mode === 'cards') { const o = s.offer(); s.take(o[r() * o.length | 0]); } }
  return { wave: s.wave, score: s.score, t: s.time, em: embers(s, false), peak, hung: s.mode !== 'over' && s.wave <= cap, wr: s.wrecks, dk: s.docked };
}
if (!isMainThread) parentPort.on('message', ({ id, a }) => parentPort.postMessage({ id, r: night(...a) }));
else {
  const jobs = [], done = new Map(); let next = 0;
  const run = (...a) => new Promise(r => { done.set(jobs.length, r); jobs.push({ id: jobs.length, a }); });
  const med = a => [...a].sort((x, y) => x - y)[a.length >> 1];
  async function group(name, skill, o) {
    const l = await Promise.all(Array.from({ length: N }, (_, i) => run(1000 + i * 37, skill, o))), w = l.map(x => x.wave);
    return { l, m: med(w), mean: w.reduce((a, b) => a + b) / N, text: `      ${name.padEnd(26)} gelombang median ${med(w)} (${Math.min(...w)}-${Math.max(...w)}), fajar ${(100 * w.filter(x => x > 10).length / N).toFixed(0)}%, skor ${med(l.map(x => x.score))}, bara ${med(l.map(x => x.em))}, ${(med(l.map(x => x.t)) / 60).toFixed(1)} mnt, paket maks ${Math.max(...l.map(x => x.peak))}` };
  }
  const all = Promise.all([group('pemula', .2, {}), group('biasa', .7, {}), group('mahir', 1.1, {}), group('biasa, portrait 0.62', .7, { aspect: .62 }), group('biasa, landscape 1.7', .7, { aspect: 1.7 }),
    group('biasa, bengkel penuh', .7, { perks: { 'p-tank': 3, 'p-lens': 3, 'p-heart': 2, 'p-buoy': 1 } }), group('biasa, semua risiko', .7, { mods: ['fog', 'surge', 'lean'] })]);
  const pool = Array.from({ length: Math.min(8, availableParallelism()) }, () => new Worker(new URL(import.meta.url)));
  for (const w of pool) { const feed = () => { if (next < jobs.length) w.postMessage(jobs[next++]); }; w.on('message', m => { done.get(m.id)(m.r); feed(); }); w.on('error', e => { throw e; }); feed(); }
  const g = await all; for (const w of pool) w.terminate(); for (const x of g) console.log(x.text);
  const [lo, mid, hi, po, la, full] = g;
  ok(g.every(g => g.l.every(x => !x.hung)), 'tidak ada malam yang macet');
  ok(JSON.stringify(night(77, .7)) === JSON.stringify(night(77, .7)), 'benih sama, hasil sama');
  ok(lo.m >= 2 && mid.m >= 5 && mid.m <= 11, 'kesulitan dalam rentang'); ok(hi.mean > lo.mean + 1, `keterampilan berpengaruh (${lo.mean.toFixed(1)} vs ${hi.mean.toFixed(1)})`);
  ok(Math.abs(po.mean - la.mean) < 1.8, `portrait dan landscape seimbang (${po.mean.toFixed(1)} vs ${la.mean.toFixed(1)})`); ok(full.mean > mid.mean, 'bengkel membantu');
  process.exitCode = bad ? 1 : 0;
}
