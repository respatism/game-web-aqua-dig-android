import * as C from './config';
import { lookOf, sub } from './sprites';
import { Game } from './game';
import { Input } from './input';
import { Renderer } from './render';
import { Sound } from './audio';
import { UI } from './ui';
import { fresh, load, store } from './save';

const el = (id: string) => document.getElementById(id)!;
const cv = el('game') as HTMLCanvasElement, snd = new Sound();
let ui: UI;
const input = new Input(cv, el('stick'), el('pad'), k => ui.key(k));
ui = new UI(input, snd);
const game = new Game(load() ?? fresh(), input, snd, {
  quest: (ch, g, pay, end) => ui.quest(ch, g, pay, end), toast: (m, k) => ui.toast(m, k), tip: (i, m) => ui.tip(i, m), dock: (r, up) => { ui.dock(r, up); store(game.s); }, station: (b, r, f) => { ui.station(b, r, f); store(game.s); },
  relic: i => ui.relic(i), dead: (c, n) => ui.dead(c, n), win: () => { ui.win(); store(game.s); }, biome: b => ui.banner(b), sky: (t, h, c) => ui.sky(t, h, c), save: () => { store(game.s); },
});
ui.bind(game); ui.title();
const r = new Renderer(cv, game);
input.onPoint = (x, y, fresh) => { if (fresh && game.onShip(...r.toWorld(x, y))) return; const [wx, wy] = r.toWorld(x, y, fresh ? 110 : 0); game.goTo(wx, wy, fresh); };
input.onTap = (x, y) => { const [wx, wy] = r.toWorld(x, y); if (game.onShip(wx, wy)) game.cast(); };
r.resize(); addEventListener('resize', () => { r.resize(); input.reset(); });
if (new URLSearchParams(location.search).has('debug')) (window as any).palung = { game, ui, input, r, sub, look: lookOf };

let last = performance.now(), slowT = 0, slowN = 0;
function frame(now: number) {
  requestAnimationFrame(frame);
  // HP lambat: turunkan resolusi bertahap bila rata-rata di bawah sekitar 42 fps
  if (game.mode === 'play' && now - last < 250) { slowT += now - last; if (++slowN >= 90) { if (slowT / slowN > 24 && r.maxDpr > 1) { r.maxDpr = Math.max(1, Math.min(r.maxDpr, r.dpr) - .35); r.resize(); } slowT = slowN = 0; } }
  const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
  // Dua langkah kecil bila HP melambat, supaya gerakan dan tabrakan tetap akurat
  const n = dt > .022 ? 2 : 1; for (let i = 0; i < n; i++) game.update(dt / n);
  snd.biome = game.p.cy < 6 ? 0 : game.zone; snd.dark = game.night; snd.dive(game.mode === 'title' || game.p.y < .8 ? -1 : Math.max(0, game.p.y - C.OFF) / 300); snd.tick(); r.draw(dt); ui.hud(dt);
}
requestAnimationFrame(frame);

const persist = () => { if (game.mode === 'play' || game.mode === 'panel') game.sync(); store(game.s); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { persist(); if (game.mode === 'play') ui.act('pause'); snd.suspend(true); } else { snd.suspend(false); last = performance.now(); wake(); } });
addEventListener('pagehide', persist);
addEventListener('pointerdown', () => { snd.unlock(); wake(); });
addEventListener('contextmenu', e => { if ((e.target as HTMLElement).tagName !== 'TEXTAREA') e.preventDefault(); });
for (const t of ['gesturestart', 'dblclick']) document.addEventListener(t, e => e.preventDefault(), { passive: false });

// Layar tetap menyala selama bermain
let lock: any = null;
function wake() { if (lock || document.hidden) return; (navigator as any).wakeLock?.request('screen').then((l: any) => { lock = l; l.addEventListener('release', () => { lock = null; }); }).catch(() => { }); }

// Offline dan pemasangan sebagai aplikasi
if ('serviceWorker' in navigator && document.querySelector('link[rel=manifest]') && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('./sw.js').catch(() => { });
let prompt: any = null; const inst = el('t-inst');
addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; inst.hidden = false; });
inst.addEventListener('click', () => { prompt?.prompt(); prompt = null; inst.hidden = true; });
addEventListener('appinstalled', () => { inst.hidden = true; });
