// Uji di browser meniru HP Android dan desktop; bagian-bagiannya berjalan bersamaan. Butuh Playwright. SHOTS=folder untuk tangkapan layar.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
if (!process.env.BASE) (await import('../../serve.mjs')).serve('suar/');
const BASE = process.env.BASE || `http://localhost:${process.env.PORT || 8080}/suar/`, OUT = process.env.SHOTS; if (OUT) mkdirSync(OUT, { recursive: true });
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'GAGAL ') + m); if (!c) bad++; };
const b = await chromium.launch(), PHONE = devices['Pixel 7'], LAND = devices['Pixel 7 landscape'];
async function open(opt = PHONE, save = { tut: true, opt: { lang: 'id' } }) {
  const x = await b.newContext(opt), p = await x.newPage(); p.on('pageerror', e => ok(false, 'error halaman: ' + e.message)); p.on('console', m => m.type() === 'error' && ok(false, 'console: ' + m.text()));
  if (save) await p.addInitScript(s => { if (!localStorage.getItem('suar-save-v1')) localStorage.setItem('suar-save-v1', s); }, JSON.stringify(save));
  await p.goto(BASE + '?debug'); await p.waitForSelector('.home'); return p;
}
const shot = (p, n) => OUT ? p.screenshot({ path: `${OUT}/${n}.png` }) : 0, mid = async (p, s) => { const r = await (await p.$(s)).boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height }; };
const finger = async p => { const c = await p.context().newCDPSession(p); return (type, ...pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) }); };
/** Bot bermain di dalam game sungguhan sampai gelombang n. */
const auto = (p, sec) => p.evaluate(sec => new Promise(r => { const s = suar.sim, bot = new suar.Bot(1), rd = suar.input.read; suar.input.read = () => bot.think(suar.sim); setTimeout(() => { suar.input.read = rd; r(s.score); }, sec * 1000); }), sec);
const T = {
  async kontrol() {
    const p = await open(); await p.tap('[data-act=play]'); await p.waitForTimeout(400); const t = await finger(p), d = await mid(p, '#dial'), a = await mid(p, '#pad0'), k = await mid(p, '#pad1'), ar = await mid(p, '#arena');
    await t('touchStart', [d.x + 50, d.y]); await t('touchStart', [d.x + 50, d.y], [k.x, k.y]); await p.waitForTimeout(500); let s = await p.evaluate(() => [suar.sim.ang, suar.sim.hue, suar.sim.packets.length]); ok(Math.abs(s[0]) < .05 && s[1] === 1 && s[2] > 5, `roda + toska bersamaan [${s}]`); await t('touchEnd');
    await p.waitForTimeout(100); ok(await p.evaluate(() => suar.sim.hue) === -1, 'lepas jari memadamkan cahaya');
    await t('touchStart', [a.x, a.y]); await t('touchEnd'); await p.waitForTimeout(250); await t('touchStart', [ar.x, ar.y + 120]); await p.waitForTimeout(500); s = await p.evaluate(() => [suar.sim.ang, suar.sim.hue]); ok(Math.abs(s[0] - Math.PI / 2) < .05 && s[1] === 0, `satu jari di arena [${s}]`); await t('touchEnd');
    await p.evaluate(() => { suar.sim.packets.length = 0; }); await p.evaluate(() => { suar.fx.freeze = .1; }); await t('touchStart', [k.x, k.y]); await t('touchEnd'); await p.waitForTimeout(350); ok(await p.evaluate(() => suar.sim.packets.some(q => q.c === 1)), 'ketukan saat hit-stop tidak hilang (buffer)');
    const sc = await p.context().newCDPSession(p); await sc.send('Input.synthesizePinchGesture', { x: 200, y: 400, scaleFactor: 2 }).catch(() => { }); await sc.send('Input.synthesizeScrollGesture', { x: 200, y: 500, yDistance: -300 }).catch(() => { });
    const z = await p.evaluate(() => [visualViewport.scale, scrollY, document.documentElement.scrollWidth <= innerWidth, getComputedStyle(document.body).touchAction]); ok(z[0] === 1 && !z[1] && z[2] && z[3] === 'none', `tidak bisa zoom atau gulir [${z}]`);
    await p.goBack().catch(() => { }); await p.waitForTimeout(150); ok(await p.isVisible('[data-act=resume]'), 'tombol kembali membuka jeda'); await shot(p, 'jeda');
    await p.tap('[data-act=set]'); await p.tap('[data-act="opt:left"]'); await p.tap('[data-act=back]'); await p.tap('[data-act=resume]'); const l = await mid(p, '#dial'), q = await mid(p, '#pads'); ok(l.x > q.x, 'mode kidal menukar jempol');
  },
  async tutorial() {
    const p = await open(PHONE, null); const t0 = Date.now(); await p.tap('[data-act=play]'); await p.waitForTimeout(900); ok(await p.evaluate(() => suar.sim.tut === 1 && suar.sim.ships.length === 1) && Date.now() - t0 < 5000 && !!(await p.textContent('#tip')), 'tutorial langsung menampilkan kapal'); await shot(p, 'tutorial1');
    await p.evaluate(() => { const s = suar.sim, rd = suar.input.read; suar.input.read = () => { const e = s.ships[0] || s.mobs[0]; if (!e || !s.tut) return { aim: null, turn: 0, hue: -1 }; const m = s.meet(e); return { aim: Math.atan2(m[1], m[0]), turn: 0, hue: s.ships[0] ? 0 : 1 }; }; window.rd = rd; });
    await p.waitForFunction(() => suar.sim.tut === 2, null, { timeout: 15000 }); await p.waitForTimeout(700); await shot(p, 'tutorial2'); await p.waitForFunction(() => suar.sim.tut === 0, null, { timeout: 15000 }); ok(await p.evaluate(() => JSON.parse(localStorage['suar-save-v1']).tut && suar.sim.wave === 1), 'tutorial selesai dan tidak terulang');
  },
  async layout() {
    const sizes = [['hp-tegak', 412, 839], ['hp-miring', 863, 412], ['hp-kecil', 360, 560], ['hp-kecil-miring', 640, 320], ['tablet', 800, 1180], ['desktop', 1440, 900], ['persegi', 700, 700]];
    const p = await open(); await shot(p, 'judul-hp-tegak'); const seen = [];
    const inside = () => { const bad = [], W = innerWidth, H = innerHeight, box = e => e.getBoundingClientRect(); for (const e of document.querySelectorAll('#status,#ups,#dial svg,#pad0,#pad1,#b-pause,.home>*,.box')) { const r = box(e); if (r.width && (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1)) bad.push(e.id || e.className || e.tagName); } const a = box(document.getElementById('arena')); if (document.body.dataset.mode !== 'title') for (const q of ['#pad0', '#pad1', '#dial svg', '#b-pause', '#score', '#hearts']) { const r = box(document.querySelector(q)); if (r.left < a.right - 1 && r.right > a.left + 1 && r.top < a.bottom - 1 && r.bottom > a.top + 1) bad.push(q + ' menutupi arena'); } return bad; };
    for (const [n, w, h] of sizes) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(200); const e = await p.evaluate(inside); ok(!e.length, `judul ${n} muat ${e}`); await shot(p, 'judul-' + n); }
    await p.setViewportSize({ width: 412, height: 839 }); await p.waitForTimeout(200); await p.tap('[data-act=play]'); await p.evaluate(() => { const S = suar.Sim; suar.use(new S({ seed: 9, perks: {}, mods: [], wave: 7, ups: { buoy: 2, wide: 1, focus: 2, fork: 1, call: 1, gold: 1 } })); }); await auto(p, 5);
    for (const [n, w, h] of sizes) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(150); await p.evaluate(() => { suar.sim.hearts = 5; }); await auto(p, 2.2); const e = await p.evaluate(inside); ok(!e.length, `main ${n} muat ${e}`); const f = await p.evaluate(() => { const s = suar.sim, v = suar.layout.v; seenOff = [...s.ships, ...s.mobs].filter(m => Math.abs(m.x) * suar.r.scale > v.aw / 2 + 14 || Math.abs(m.y) * suar.r.scale > v.ah / 2 + 14).length; return [document.body.dataset.layout, seenOff]; var seenOff; }); ok(f[1] === 0, `semua makhluk di dalam arena ${n}`); seen.push(f[0]); await shot(p, 'main-' + n); }
    ok(seen.includes('portrait') && seen.includes('landscape'), 'kedua susunan dipakai: ' + seen);
    for (const [n, w, h] of sizes.slice(0, 4)) { await p.setViewportSize({ width: w, height: h }); await p.evaluate(() => { suar.sim.queue.length = suar.sim.ships.length = suar.sim.mobs.length = 0; }); if (await p.evaluate(() => suar.mode) === 'play') await p.waitForSelector('.cards'); await p.waitForTimeout(500); ok(!(await p.evaluate(inside)).length, 'kartu muat ' + n); await shot(p, 'kartu-' + n); }
  },
  async malam() { // satu malam penuh lewat alur asli: gelombang, kartu, simpan, lanjut, kalah, ulang, fajar
    const p = await open(LAND); await p.tap('[data-act=play]'); await p.evaluate(() => { const s = suar.sim; s.queue.length = 0; s.ships.length = 0; s.mobs.length = 0; }); await p.waitForSelector('.cards'); await p.waitForTimeout(400); await p.reload(); await p.waitForSelector('[data-act=cont]'); await p.tap('[data-act=cont]'); ok(await p.isVisible('.cards'), 'muat ulang melanjutkan ke pilihan kartu');
    await p.tap('.card'); ok(await p.evaluate(() => suar.sim.wave === 2 && Object.keys(suar.sim.ups).length === 1 && suar.save.run.wave === 2), 'kartu terpasang, titik lanjut tersimpan');
    await p.evaluate(() => { suar.sim.score = 9000; suar.sim.hearts = 1; suar.sim.addShip(0, 0); const s = suar.sim.ships[0]; suar.sim.addMob('shade', 0, .93); }); await p.waitForSelector('[data-act=again]', { timeout: 6000 }); const e = await p.evaluate(() => [suar.save.best, suar.save.embers, suar.save.run]); ok(e[0] >= 9000 && e[1] > 30 && e[2] === null, `skor dan bara tersimpan [${e}]`); ok(await p.evaluate(() => { const b = document.querySelector('.end'); return b.scrollHeight <= b.clientHeight + 1; }), 'panel akhir muat di HP miring'); await shot(p, 'kalah');
    const em = e[1]; await p.tap('[data-act=shop]'); await p.tap('[data-act="buy:p-tank"]'); ok(await p.evaluate(() => suar.save.perks['p-tank']) === 1 && await p.evaluate(() => suar.save.embers) === em - 30, 'bengkel menjual peningkatan'); await shot(p, 'bengkel'); await p.tap('[data-act=back]');
    const ms = await p.evaluate(() => { const t = performance.now(); suar.act('again'); return [performance.now() - t, suar.mode, suar.sim.wave, suar.sim.s.tank]; }); ok(ms[0] < 50 && ms[1] === 'play' && ms[2] === 1 && ms[3] === 112, `ulang instan ${ms[0].toFixed(1)} ms`);
    await p.evaluate(() => { const S = suar.Sim; suar.use(new S({ seed: 4, perks: {}, mods: [], wave: 10, score: 20000 })); suar.sim.queue.length = 0; }); await p.waitForSelector('[data-act=endless]'); const g = await p.evaluate(() => suar.save.embers); await shot(p, 'fajar'); await p.tap('[data-act=endless]'); await p.tap('.card'); ok(await p.evaluate(() => suar.sim.wave) === 11, 'bisa lanjut setelah fajar');
    await p.evaluate(() => suar.act('quit')); await p.evaluate(() => suar.act('play')); ok(await p.evaluate(() => suar.save.embers) - g < 8, 'bara tidak dibayar dua kali');
    await p.evaluate(() => suar.act('quit')); await p.evaluate(() => suar.act('daily')); const d = await p.evaluate(() => [suar.sim.set.seed, suar.sim.set.mods.length, Object.keys(suar.sim.set.perks).length]); await p.evaluate(() => suar.act('restart')); ok(d[1] === 1 && d[2] === 0 && await p.evaluate(() => suar.sim.set.seed) === d[0], 'malam harian memakai benih tetap');
  },
  async performa() {
    const p = await open(); await p.tap('[data-act=play]'); await p.evaluate(() => { const S = suar.Sim; suar.use(new S({ seed: 3, perks: {}, mods: [], wave: 12, ups: { buoy: 3, fork: 1, wide: 3, thrift: 3, tank: 3 } })); }); await auto(p, 5);
    const m = await p.evaluate(() => { const s = suar.sim, bot = new suar.Bot(1), t = performance.now(); for (let i = 0; i < 300; i++) { s.hearts = 5; s.step(bot.think(s)); s.ev.length = 0; } return (performance.now() - t) / 300; }); ok(m < 2, `simulasi ${m.toFixed(3)} ms per langkah, gelombang 12`);
    const dr = await p.evaluate(() => { const s = suar.sim, t = performance.now(); for (let i = 0; i < 100; i++) suar.r.draw({ sim: s, fx: suar.fx, alpha: 1, time: i / 60, ghost: true, aim: true, hue: 0, coach: false }); return (performance.now() - t) / 100; }); ok(dr < 6, `perintah gambar ${dr.toFixed(2)} ms per frame`);
  },
  async pwa() {
    const p = await open(); const m = await p.evaluate(async () => { const r = await fetch('manifest.json'), j = await r.json(); for (const i of j.icons) { const q = await createImageBitmap(await (await fetch(i.src)).blob()); if (`${q.width}x${q.height}` !== i.sizes) return i.src; } await navigator.serviceWorker.ready; return [j.display, j.orientation]; }); ok(Array.isArray(m), 'manifest dan ikon benar ' + m);
    const c = await p.context().newCDPSession(p), er = await c.send('Page.getInstallabilityErrors'); ok(!er.installabilityErrors.filter(e => e.errorId !== 'in-incognito').length, 'Chrome menilai bisa dipasang ' + JSON.stringify(er.installabilityErrors)); await p.reload(); await p.context().setOffline(true); await p.reload(); ok(await p.isVisible('.home h1'), 'terbuka tanpa internet');
    const q = await open(PHONE, { perks: { 'p-tank': 99, x: 1 }, opt: { sfx: 'a' }, run: { wave: 'x' } }); ok(await q.evaluate(() => suar.save.perks['p-tank'] === 3 && suar.save.run === null && suar.save.opt.sfx === .8), 'data simpanan rusak diperbaiki');
  },
  async desktop() {
    const p = await open({ viewport: { width: 1440, height: 900 } }, { tut: true, opt: { lang: 'en' } }); ok((await p.textContent('h1')) === 'Slowlight', 'bahasa Inggris'); await p.click('[data-act=play]'); const a = await mid(p, '#arena'); await p.mouse.move(a.x - 200, a.y); await p.mouse.down({ button: 'right' }); await p.waitForTimeout(600); ok(await p.evaluate(() => suar.sim.hue === 1 && Math.abs(Math.abs(suar.sim.ang) - Math.PI) < .05), 'tetikus kanan = toska'); await p.mouse.up({ button: 'right' }); await p.waitForTimeout(250);
    await p.keyboard.down('j'); await p.keyboard.down('d'); await p.waitForTimeout(400); ok(await p.evaluate(() => suar.sim.hue === 0 && suar.sim.ang > -Math.PI && suar.sim.ang < 0), 'papan ketik memutar dan menyorot'); await p.keyboard.up('j'); await p.keyboard.up('d'); await p.keyboard.press('Escape'); ok(await p.isVisible('[data-act=resume]'), 'Esc menjeda'); await p.keyboard.press('Escape'); ok(await p.evaluate(() => suar.mode) === 'play', 'Esc melanjutkan');
  },
};
const only = process.argv.slice(2), run = Object.keys(T).filter(k => !only.length || only.includes(k));
const go = k => T[k]().catch(e => ok(false, `${k}: ${e.message.split('\n')[0]}`));
await Promise.all(run.filter(k => k !== 'performa').map(go)); if (run.includes('performa')) await go('performa'); // pengukuran waktu berjalan sendirian
await b.close(); console.log(bad ? `\n${bad} gagal` : '\nSemua lolos'); process.exit(bad ? 1 : 0);
