// Membuat ikon PWA secara prosedural. Butuh Playwright.
import { writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch(), p = await b.newPage();
const icon = ([n, mask]) => {
  const cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d'); g.scale(n, n); if (!mask) { g.beginPath(); g.roundRect(0, 0, 1, 1, .22); g.clip(); }
  g.fillStyle = '#2b1538'; g.fillRect(0, 0, 1, 1); const k = mask ? .78 : 1; g.translate(.5, .5); g.scale(k, k); g.lineCap = 'round';
  g.strokeStyle = '#5b366c'; g.lineWidth = .014; for (let r = .2; r < .9; r += .1) { g.beginPath(); g.arc(0, 0, r, r * 7, r * 7 + 5.2); g.stroke(); }
  // Dua lengan spiral: cahaya yang terlambat
  for (const [c, a0] of [['#ffb02e', -.5], ['#45f0cf', -.5 + Math.PI]]) for (let i = 0; i < 90; i++) { const r = .15 + i / 90 * .5, a = a0 - i / 90 * 2.1, w = .3; g.fillStyle = c; g.globalAlpha = .55 + .45 * i / 90; g.beginPath(); g.arc(0, 0, r + .009, a - w, a + w); g.arc(0, 0, r, a + w, a - w, true); g.fill(); }
  g.globalAlpha = 1; g.fillStyle = '#0c0513'; g.beginPath(); g.arc(0, 0, .19, 0, 7); g.fill(); g.fillStyle = '#fff0d8'; g.beginPath(); g.arc(0, 0, .16, 0, 7); g.fill(); g.fillStyle = '#ff4f64'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, .16, i * Math.PI / 2, i * Math.PI / 2 + Math.PI / 4); g.fill(); } g.fillStyle = '#0c0513'; g.beginPath(); g.arc(0, 0, .1, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, .055, 0, 7); g.fill();
  return cv.toDataURL().split(',')[1];
};
for (const [f, n, m] of [['icon-192', 192, false], ['icon-512', 512, false], ['icon-maskable-512', 512, true]]) await writeFile(new URL(`../public/${f}.png`, import.meta.url), Buffer.from(await p.evaluate(icon, [n, m]), 'base64'));
await b.close(); console.log('Ikon tersimpan di suar/public/');
