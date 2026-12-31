// Uji asap di browser meniru HP Android. Butuh Playwright (npx -y playwright install chromium).
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const { serve } = await import('../serve.mjs'); if (!process.env.BASE) serve();
const BASE = process.env.BASE || `http://localhost:${process.env.PORT || 8080}`, OUT = process.env.SHOTS; if (OUT) mkdirSync(OUT, { recursive: true });
const b = await chromium.launch(); let bad = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'GAGAL ') + m); if (!c) bad++; };
async function open(opt = {}, set) {
  const x = await b.newContext({ ...devices['Pixel 7'], ...opt }), p = await x.newPage(); p.on('pageerror', e => ok(false, 'error halaman: ' + e.message)); p.on('console', m => m.type() === 'error' && ok(false, 'console: ' + m.text()));
  await p.goto(BASE + '/?debug'); if (set) await p.evaluate(set); return p;
}
const shot = (p, n) => OUT ? p.screenshot({ path: `${OUT}/${n}.png` }) : 0, pos = p => p.evaluate(() => [palung.game.p.cx, palung.game.p.cy]);
async function touch(p, seq, hold = 700) { // jari sungguhan lewat protokol Chrome
  const c = await p.context().newCDPSession(p); await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: seq[0][0], y: seq[0][1] }] });
  for (const [x, y] of seq.slice(1)) await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] }); await p.waitForTimeout(hold); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}
const only = process.argv[2];
const T = {
  async kontrol() {
    const p = await open(); await p.tap('#t-play'); let a = await pos(p); await touch(p, [[200, 600], [200, 630], [200, 660]]); let c = await pos(p); ok(c[1] > a[1], `joystick menggerakkan kapal ${a} -> ${c}`);
    await p.evaluate(() => palung.ui.act('mode', 'dpad')); a = await pos(p); const r = await (await p.$('#pad')).boundingBox(); await touch(p, [[r.x + r.width * .15, r.y + r.height / 2]]); c = await pos(p); ok(c[0] < a[0], `D-pad kiri ${a} -> ${c}`); await shot(p, 'dpad');
    await p.evaluate(() => palung.ui.act('mode', 'tap')); a = await pos(p); await touch(p, [[380, 380]], 60); await p.waitForTimeout(900); c = await pos(p); ok(c[0] === a[0] + 1, `tap singkat = satu petak ${a} -> ${c}`);
    const z = await p.evaluate(() => [visualViewport.scale, scrollX, scrollY, document.documentElement.scrollWidth <= innerWidth]); ok(z[0] === 1 && !z[1] && !z[2] && z[3], 'viewport terkunci');
    const n = await p.evaluate(() => palung.game.s.gad.sonar); await p.evaluate(() => { palung.game.p.cy = 5; }); await p.tap('#gad-sonar'); ok(await p.evaluate(() => palung.game.s.gad.sonar) === n - 1, 'tombol sonar');
    const gads = () => p.evaluate(() => JSON.stringify(palung.game.s.gad)), g0 = await gads(), k = await (await p.$('#gad-bomb')).boundingBox(); await touch(p, [[k.x + 20, k.y + 20], [k.x + 40, k.y + 60], [k.x + 60, k.y + 120]], 100);
    await p.evaluate(() => palung.ui.act('mode', 'stick')); for (const [x, y] of [[380, 800], [320, 800], [380, 720], [320, 640]]) await touch(p, [[x, y], [x + 5, y + 20]], 60); ok(await gads() === g0, 'geseran jari dan area jempol tidak memakai alat');
    const cd = await p.context().newCDPSession(p), s1 = { x: 200, y: 650, id: 1 }, s2 = { x: k.x + 20, y: k.y + 20, id: 2 }; for (const [type, touchPoints] of [['touchStart', [s1]], ['touchMove', [{ ...s1, y: 700 }]], ['touchStart', [{ ...s1, y: 700 }, s2]], ['touchEnd', [s2]]]) await cd.send('Input.dispatchTouchEvent', { type, touchPoints }); ok(await p.evaluate(() => palung.game.s.gad.bomb === 1 && palung.input.dir === 2), 'bom bisa dipakai sambil mengemudi'); await cd.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  },
  async bioma() {
    const p = await open({}, () => { const s = palung.game.s; Object.assign(s.lv, { drill: 4, oxy: 4, hull: 5, cargo: 3, engine: 3, lamp: 3 }); s.stations = [1, 2, 3, 4]; s.tips = ['mob', 'fall', 'cur', 'combo', 'mine', 'mag', 'low', 'bomb', 'move', 'dig', 'home']; palung.game.restat(); });
    await p.tap('#t-play'); for (let i = 1; i < 5; i++) { await p.evaluate(b => { palung.ui.act('go', b); }, i); await p.keyboard.down('ArrowDown'); await p.waitForTimeout(2300); await p.keyboard.up('ArrowDown'); await p.keyboard.down(i % 2 ? 'ArrowRight' : 'ArrowLeft'); await p.waitForTimeout(1000); await shot(p, 'bioma' + i); await p.keyboard.up(i % 2 ? 'ArrowRight' : 'ArrowLeft'); if (await p.evaluate(() => palung.game.mode) !== 'play') await p.evaluate(() => { for (const e of document.querySelectorAll('.panel')) e.hidden = true; palung.input.enabled = true; palung.game.mode = 'play'; }); }
    ok(await p.evaluate(() => palung.game.p.cy) > 246, 'mencapai Kota Tenggelam');
    const ms = await p.evaluate(() => { const g = palung.game, r = palung.r, t = performance.now(); for (let i = 0; i < 60; i++) { g.update(1 / 60); r.draw(1 / 60); } return (performance.now() - t) / 60; }); console.log(`      skrip per frame ${ms.toFixed(2)} ms (render perangkat lunak)`);
  },
  async bahaya() {
    const p = await open({}, () => { palung.game.s.tips = ['mob', 'fall', 'move', 'dig', 'home']; }); await p.tap('#t-play');
    let r = await p.evaluate(() => { const g = palung.game, w = g.w; for (let y = 28; y < 36; y++) for (let x = 5; x < 12; x++) w.set(x, y, 1); for (let y = 30; y < 34; y++) w.set(8, y, 0); w.set(8, 30, 4); g.place(8, 33); g.creatures = []; const h = g.p.hp; for (let i = 0; i < 100; i++) g.update(1 / 60); return h - g.p.hp; }); ok(r > 10, `batu jatuh melukai (${r.toFixed(0)})`);
    r = await p.evaluate(() => { const g = palung.game; g.p.hp = 60; g.p.inv = 0; g.creatures = []; g.w.set(8, 35, 20); g.use('bomb'); g.p.shield = 9; for (let i = 0; i < 100; i++) g.update(1 / 60); return [g.w.get(8, 35), g.items.length + g.load, g.p.hp]; }); ok(r[0] === 0 && r[1] > 0 && r[2] > 50, `bom membuka blok, harta selamat, perisai menahan [${r}]`);
    r = await p.evaluate(() => { const g = palung.game; g.s.cargo[0] = 4; g.p.shield = 0; g.use('buoy'); for (let i = 0; i < 400 && g.mode === 'rise'; i++) g.update(1 / 60); return [g.mode, g.p.cy, g.s.money, g.load]; }); ok(r[0] === 'panel' && r[1] === 0 && r[2] > 40 && r[3] === 0, `pelampung sampai dermaga dan menjual [${r}]`);
    await p.evaluate(() => { const g = palung.game; palung.ui.act('dive'); g.place(8, 40); g.w.set(8, 40, 0); g.s.cargo[1] = 6; g.p.o2 = .1; g.p.hp = 3; }); await p.waitForTimeout(2200); ok(await p.isVisible('#dead') && await p.evaluate(() => palung.game.load) === 3, 'kehabisan oksigen: panel penyelamatan, separuh kargo hilang'); await shot(p, 'mati'); await p.tap('#dead .big'); ok(await p.isVisible('#dock'), 'kembali ke dermaga');
  },
  async simpan() {
    const p = await open(); await p.tap('#t-play'); await p.evaluate(() => { const g = palung.game; g.s.money = 5000; g.s.relics = [2]; g.dock(); });
    await p.tap('[data-a=up][data-v=drill]'); await p.tap('[data-a=up][data-v=drill]'); await p.tap('[data-v=gad][role=tab]'); await p.tap('[data-a=gad][data-v=bomb]'); await p.reload(); const r = await p.evaluate(() => { const s = palung.game.s; return [s.lv.drill, s.gad.bomb, s.money, s.relics.length]; }); ok(r[0] === 2 && r[1] === 3 && r[2] < 5000 && r[3] === 1, `progres bertahan setelah muat ulang [${r}]`);
    const code = await p.evaluate(() => { palung.ui.act('pause'); palung.ui.act('copy'); return document.getElementById('code').value; }); const q = await open(); await q.evaluate(c => { palung.ui.act('pause'); document.getElementById('code').value = c; palung.ui.act('load'); }, code); ok(await q.evaluate(() => palung.game.s.lv.drill) === 2, 'kode simpanan pindah ke perangkat lain');
    const z = await b.newContext(), w = await z.newPage(); w.on('pageerror', e => ok(false, 'simpanan rusak: ' + e.message)); await w.addInitScript(() => localStorage.setItem('palung-save-v1', '{"v":1,"money":"x","lv":7,"grid":5,"cargo":null}')); await w.goto(BASE + '/?debug'); await w.click('#t-play'); ok(await w.evaluate(() => palung.game.mode === 'play' && palung.game.s.money === 0), 'simpanan rusak tidak membuat game macet');
  },
  async waktu() {
    const p = await open({}, () => { palung.game.s.tips = ['mob', 'fall', 'cur', 'move', 'dig', 'home', 'kelp', 'moon', 'ink', 'alpha', 'low']; }); await p.tap('#t-play');
    const run = f => p.evaluate(f);
    // Tiap musim: tampilan permukaan dan kendalanya
    for (const se of [0, 1, 2, 3]) { await p.evaluate(se => { const g = palung.game; g.s.clock = se * 420 + 40; g.update(1 / 60); g.place(11, 1); g.p.o2 = 40; }, se); await p.waitForTimeout(500); await shot(p, 'musim' + se); }
    let r = await run(() => { const g = palung.game; return [g.season, g.w.get(11, 2), g.w.get(3, 3)]; }); ok(r[0] === 3 && r[1] === 15 && r[2] === 15, `musim dingin membekukan permukaan [${r}]`);
    r = await run(() => { const g = palung.game; g.place(11, 5); g.p.o2 = 40; palung.input.keys = [0]; for (let i = 0; i < 300 && g.mode === 'play'; i++) g.update(1 / 60); palung.input.reset(); return [g.mode, g.p.cy]; }); ok(r[0] === 'panel' && r[1] === 0, `es bisa dibor untuk pulang [${r}]`);
    r = await run(() => { const g = palung.game; g.s.clock = 10; g.wasSeason = 3; palung.ui.act('dive'); for (let y = 6; y < 30; y++) { g.w.set(8, y, 0); g.w.nat[y * 22 + 8] = 0; } g.place(8, 29); let n = 0; for (let i = 0; i < 1500; i++) { g.p.o2 = 40; g.p.hp = 60; g.creatures = []; g.update(1 / 60); } for (const t of g.w.g) if (t === 14) n++; return [n, g.w.g.includes(15), g.w.get(g.p.cx, g.p.cy)]; }); ok(r[0] > 3 && !r[1] && r[2] !== 14, `rumput laut tumbuh, es mencair [${r}]`);
    r = await run(() => { const g = palung.game; g.s.clock = 2 * 420 + 5; g.update(.01); let b = 0; const f = g.w.set.bind(g.w); g.w.set = (x, y, t) => { if (t === 4) b++; f(x, y, t); }; g.tQuake = 40; g.p.o2 = 40; g.update(1 / 60); g.w.set = f; return [b, g.w.g.includes(14)]; }); ok(r[0] > 0 && !r[1], `gempa menjatuhkan batu, rumput laut layu [${r}]`);
    r = await run(() => { const g = palung.game; g.s.best = 200; g.s.clock = 420 + 210 * .57; g.s.lv.lamp = 2; g.restat(); for (let y = 40; y < 50; y++) for (let x = 3; x < 19; x++) g.w.set(x, y, 0); g.place(11, 45); for (let i = 0; i < 30 * 60 && !g.creatures.some(c => c.d.key === 'maw'); i++) { g.p.o2 = 50; g.p.hp = 60; g.p.shield = 5; g.update(1 / 60); } g.p.shield = 0; const m = g.creatures.find(c => c.d.key === 'maw'); if (m) { m.x = m.cx = m.ox = 13.6; m.y = m.cy = m.oy = 44; m.mad = true; m.dir = 3; m.k = 1; m.moving = false; m.wait = 2; g.creatures = [m]; const q = g.spawnOf(m.d, 8, 46); q.d = { ...m.d, key: 'squid' }; q.wait = 9; q.cx = q.ox = q.x = 8; g.creatures.push(q); } g.items.push({ x: 10, y: 42, t: 15, vx: 0, vy: 0 }); g.mode = 'panel'; return [g.night, !!m, g.items.some(i => i.t === 15)]; }); ok(r.every(Boolean), `malam: Nightmaw dan mutiara bulan muncul [${r}]`); await p.waitForTimeout(600); await shot(p, 'malam');
    r = await run(() => { const g = palung.game; g.mode = 'play'; g.s.clock = 420 + 210 * .969; for (let i = 0; i < 60; i++) { g.p.o2 = 50; g.p.shield = 3; g.update(1 / 60); } return [g.night, g.creatures.some(c => c.d.key === 'maw'), g.items.some(i => i.t === 15)]; }); ok(r.every(v => !v), 'fajar mengusir makhluk malam');
    await run(() => { palung.game.dock(); }); await p.tap('[data-a=rest]'); ok(await run(() => palung.game.night), 'tunggu malam di dermaga'); await p.waitForTimeout(700); await shot(p, 'dermaga'); await p.tap('[data-a=rest]'); ok(await run(() => !palung.game.night), 'tidur sampai pagi'); await run(() => palung.ui.act('rest', 'night')); await run(() => palung.ui.act('dive')); await p.waitForTimeout(400); await shot(p, 'laut-malam');
  },
  async bahasa() {
    const x = await b.newContext({ ...devices['Pixel 7'], viewport: { width: 360, height: 700 } }), p = await x.newPage(); p.on('pageerror', e => ok(false, 'bahasa: ' + e.message)); await p.goto(BASE + '/?debug');
    const txt = () => p.evaluate(() => document.body.innerText); let t = await txt(); ok(await p.title() === 'Fathom: Deep Sea Digger' && t.includes('Start diving') && await p.evaluate(() => document.documentElement.lang) === 'en', 'bawaan bahasa Inggris'); await shot(p, 'en-judul');
    const wide = () => p.evaluate(() => [...document.querySelectorAll('.panel:not([hidden]) *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).length);
    for (const l of ['en', 'id']) {
      await p.evaluate(l => palung.ui.act('lang', l), l); await p.evaluate(() => { const g = palung.game; g.s.money = 9000; g.s.relics = [0, 3, 13]; g.s.cargo[1] = 3; g.dock(); });
      for (const k of ['up', 'gad', 'mus', 'con', 'map']) { await p.tap(`[role=tab][data-v=${k}]`); await shot(p, `${l}-${k}`); const n = await wide(); if (n) ok(false, `${l}/${k}: ${n} elemen melewati layar`); }
      await p.evaluate(() => palung.ui.act('pause')); await p.waitForTimeout(100); await shot(p, l + '-jeda'); if (l === 'en') { await p.tap('#p-b [data-v=id]'); t = await txt(); ok(t.includes('Efek suara') && t.includes('Jeda') && t.includes('Kembali'), 'ganti ke Indonesia langsung dari pengaturan'); }
      await p.evaluate(() => palung.ui.title());
    }
    await p.reload(); ok((await txt()).match(/Lanjutkan|Mulai menyelam/), 'pilihan bahasa bertahan setelah muat ulang');
  },
  async tamat() {
    const p = await open(); await p.tap('#t-play'); await p.evaluate(() => { const g = palung.game; g.s.stations = [4]; g.s.lv.drill = g.s.lv.hull = 5; g.travel(4); let y = 0; for (let i = 0; i < g.w.g.length; i++) if (g.w.g[i] === 8) { y = i; break; } g.w.set(11, 247, 8); g.s.relics = [0]; }); await p.keyboard.down('ArrowDown'); await p.waitForSelector('#found', { state: 'visible', timeout: 9000 }); await p.keyboard.up('ArrowDown'); ok(await p.isVisible('#found'), 'relik ditemukan'); await shot(p, 'relik'); await p.tap('#found .big');
    await p.evaluate(() => { const g = palung.game; g.place(11, 304); g.w.set(11, 304, 0); }); await p.keyboard.down('ArrowDown'); await p.waitForSelector('#win', { state: 'visible', timeout: 15000 }); await p.keyboard.up('ArrowDown'); ok(await p.isVisible('#win'), 'Jantung Palung memicu tamat'); await shot(p, 'tamat'); await p.tap('#win .big'); await p.tap('[data-v=map]'); await p.tap('[data-a=sea]'); await p.tap('[data-a=sea]'); ok(await p.evaluate(() => palung.game.s.tier === 1 && !palung.game.s.won), 'berlayar ke Laut 2');
  },
  async pwa() {
    const p = await open({ viewport: { width: 800, height: 360 } }); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(500); await p.reload(); await p.context().setOffline(true); await p.reload(); await p.waitForTimeout(400); ok(await p.isVisible('#t-play'), 'terbuka tanpa internet');
    const m = await p.evaluate(async () => { const m = await (await fetch('manifest.json')).json(); for (const i of m.icons) { const g = new Image(); g.src = i.src; await g.decode(); if (`${g.width}x${g.height}` !== i.sizes) return 'ikon salah'; } return m.display; }); ok(m === 'fullscreen', 'manifest dan ikon sah'); await p.evaluate(() => palung.ui.act('mode', 'dpad')); await p.evaluate(() => palung.ui.title()); await p.tap('#t-play'); await p.waitForTimeout(600); await shot(p, 'lanskap'); await p.tap('[data-a=pause]'); await p.waitForTimeout(200); await shot(p, 'jeda');
    const q = await open({ viewport: { width: 360, height: 640 } }); await q.evaluate(() => palung.ui.act('mode', 'dpad')); await q.tap('#t-play'); await q.waitForTimeout(500); await shot(q, 'kecil'); const o = await q.evaluate(() => { const a = document.getElementById('pad').getBoundingClientRect(), b = document.getElementById('gads').getBoundingClientRect(); return b.bottom <= a.top && b.right <= innerWidth; }); ok(o, 'D-pad dan tombol alat tidak bertumpuk di layar 360 px');
  },
};
await Promise.all(Object.entries(T).filter(([n]) => !only || n === only).map(([n, f]) => f().catch(e => ok(false, `${n}: ${e.message.split('\n')[0]}`))));
await b.close(); console.log(bad ? `\n${bad} gagal` : '\nSemua lolos'); process.exit(bad ? 1 : 0);
