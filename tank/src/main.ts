import { Sound } from './audio';
import { AREA } from './config';
import { Game } from './game';
import { Input } from './input';
import { Render } from './render';
import { fresh, load } from './save';
import { UI, type Device } from './ui';
declare const SINGLE: boolean;
const $ = (id: string) => document.getElementById(id)!;

/* ---------- Deteksi perangkat ---------- */
const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1; // iPadOS menyamar sebagai Mac
const dev: Device = { os: ios ? 'ios' : /Android/i.test(ua) ? 'android' : 'desktop', touch: matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1, app: matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches || (navigator as any).standalone === true };
document.body.classList.add(dev.os, dev.touch ? 'touch' : 'mouse');

const snd = new Sound(), save = load() ?? fresh(/^(id|ms|jv|su)/i.test(navigator.language) ? 'id' : 'en'); let ui: UI;
const g = new Game({
  snd: (n, p) => snd.play(n, p), tip: k => ui.tip(k), buzz: ms => { if (dev.touch && !save.mute) try { navigator.vibrate?.(ms); } catch { } }, stat: (k, n) => ui.stat(k, n), found: (s, m) => ui.found(s, m),
  choose: k => ui.show(k), banner: (t, s, c) => ui.banner(t, s, c), toast: t => ui.toast(t), win: () => ui.onWin(), lose: () => ui.show('lose'),
});
const cv = $('cv') as HTMLCanvasElement, r = new Render(cv, g); r.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const inp = new Input(cv, g, k => ui.act(k));

/* ---------- Tata letak: potret, lanskap, dan putar layar ---------- */
let lw = 0, lh = 0, lt = 0;
function layout() {
  const demo = g.mode === 'demo', vw = innerWidth, vh = innerHeight; document.body.classList.toggle('land', vw > vh); document.body.classList.toggle('short', vw > vh && vh < 560); document.body.classList.toggle('port', vw <= vh);
  const w = cv.parentElement!.clientWidth, h = cv.parentElement!.clientHeight; if (!w || !h) return; const hud = demo ? h * .06 : $('hud').getBoundingClientRect().bottom - cv.getBoundingClientRect().top, air = Math.min(h * .4, hud + (vh < 560 ? 34 : 46));
  if (w !== lw || h !== lh) { r.resize(w, h); lw = w; lh = h; } const k = Math.sqrt(w * (h - air) / AREA); g.size(w / k, h / k, air / k, k); lt = air;
}
ui = new UI(g, save, snd, dev, { layout, full: () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => { }); }, lock: on => { inp.on = !on; if (on) inp.reset(); } });
UI.fill(); ui.labels(); ui.boot(); layout(); new ResizeObserver(layout).observe(cv.parentElement!); new ResizeObserver(layout).observe($('hud')); addEventListener('orientationchange', () => setTimeout(layout, 250)); document.fonts?.ready.then(layout).catch(() => { });

/* ---------- Loop ---------- */
let last = 0, ut = 0, st = 0, slow = 0, n = 0;
function frame(now: number) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; const dt = Math.min(.05, Math.max(0, raw));
  if (!ui.paused) { for (let i = 0; i < (g.mode === 'zen' ? ui.speed : 1) && !g.over; i++) g.update(dt); inp.tick(); if (g.mode !== 'demo') ui.stat('time', dt); }
  r.draw(ui.paused ? 0 : dt); snd.danger = g.aliens.length > 0 || !!g.warn; snd.tick(); if ((ut += dt) > .1) { ut = 0; ui.tick(); } if ((st += dt) > 8) { st = 0; ui.save(); }
  // Perangkat lambat: turunkan resolusi dan matikan caustics secara otomatis
  if (!r.lite && raw < .2 && ++n > 60) { slow += raw > .027 ? 1 : -.6; if (slow < 0) slow = 0; if (slow > 90) { r.lite = true; r.resize(lw, lh); } }
}
requestAnimationFrame(t => { last = t; frame(t); });

/* ---------- Sistem ---------- */
for (const e of ['pointerdown', 'touchend', 'click', 'keydown']) addEventListener(e, () => snd.unlock(), { passive: true });
document.addEventListener('visibilitychange', () => { const h = document.hidden; snd.suspend(h); if (h) { ui.save(); if (g.mode !== 'demo' && !ui.panel) ui.show('pause'); } }); addEventListener('pagehide', () => ui.save());
for (const e of ['gesturestart', 'dblclick']) document.addEventListener(e, x => x.preventDefault()); // iOS: cegah cubit dan ketuk dua kali untuk zoom
document.addEventListener('touchmove', e => { if (!(e.target as Element).closest?.('.sheet,.dock')) e.preventDefault(); }, { passive: false });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ui.prompt = e; });
if (!SINGLE && 'serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));

/* ---------- Tes: tambahkan ?debug ke alamat ---------- */
if (new URLSearchParams(location.search).has('debug')) {
  (window as any).tank = { g, ui, r, save, layout, get air() { return lt; } };
  addEventListener('keydown', e => { if (!e.shiftKey || g.mode === 'demo') return; const k = e.code; if (k === 'KeyM') g.money += 5000; else if (k === 'KeyA') { g.callWave(); } else if (k === 'KeyG') for (const f of g.fish) { f.st = Math.min(3, f.st + 1); f.g = 99; } else if (k === 'KeyE') g.startEvent((['current', 'surge', 'storm'] as const)[Math.random() * 3 | 0]); else if (k === 'KeyS') g.gauge = 1; });
}
