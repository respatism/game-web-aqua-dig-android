import * as C from './config';
import * as S from './sprites';

const cache = new Map<string, string>();
/** Menggambar ikon dengan sprite game lalu menyimpannya sebagai URL gambar. */
function make(key: string, draw: (c: S.Ctx) => void, px = 112) {
  let u = cache.get(key); if (u) return u;
  const cv = document.createElement('canvas'); cv.width = cv.height = px; const c = cv.getContext('2d')!; c.scale(px, px); c.translate(.5, .5); draw(c); u = cv.toDataURL(); cache.set(key, u); return u;
}
export const oreIcon = (i: number) => make('o' + i, c => { c.scale(1.15, 1.15); S.ore(c, i); });
export const relicIcon = (i: number, known: boolean) => make(`r${i}${known}`, c => {
  S.relic(c, i); if (!known) { c.globalCompositeOperation = 'source-in'; c.fillStyle = '#8fb0b0'; c.fillRect(-1, -1, 2, 2); }
}, 144);
const FOCUS: Record<C.UpKey, [number, number, number]> = { drill: [.4, .03, 1.7], oxy: [-.08, -.2, 1.6], hull: [.02, 0, .85], cargo: [-.05, .16, 1.5], engine: [-.38, 0, 1.6], lamp: [.24, -.14, 1.8] };
export const upIcon = (k: C.UpKey, look: S.Look) => make(`u${k}${JSON.stringify(look)}`, c => { const [x, y, z] = FOCUS[k]; c.scale(z, z); c.translate(-x, -y); S.sub(c, look, 1.05, 0, false); });
export const gadIcon = (k: C.GadKey) => make('g' + k, c => {
  const T = Math.PI * 2, ci = (x: number, y: number, r: number, f: string) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, T); c.fill(); }, bx = (x: number, y: number, w: number, h: number, r: number, f: string) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  if (k === 'bomb') { bx(-.09, -.4, .18, .16, .03, '#5b7380'); ci(0, .07, .34, '#0b1d25'); ci(0, .06, .3, '#2c424e'); c.fillStyle = '#ff5a4e'; c.fillRect(-.3, .03, .6, .1); ci(-.11, -.08, .06, '#7f9aa7'); c.strokeStyle = '#ffd23f'; c.lineWidth = .05; c.lineCap = 'round'; c.beginPath(); c.moveTo(.02, -.4); c.quadraticCurveTo(.16, -.48, .24, -.36); c.stroke(); ci(.25, -.33, .055, '#ff9238'); }
  if (k === 'buoy') { c.lineWidth = .2; for (let i = 0; i < 8; i++) { c.strokeStyle = i % 2 ? '#ff5a4e' : '#fff'; c.beginPath(); c.arc(0, .06, .27, i * T / 8, (i + 1) * T / 8 + .02); c.stroke(); } c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(0, -.48); c.lineTo(.17, -.24); c.lineTo(-.17, -.24); c.fill(); }
  if (k === 'sonar') { ci(0, 0, .4, '#0b3b45'); c.strokeStyle = '#5cffc4'; c.lineWidth = .035; for (const r of [.14, .26, .37]) { c.beginPath(); c.arc(0, 0, r, 0, T); c.stroke(); } c.fillStyle = 'rgba(92,255,196,.5)'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, .37, -1.2, -.3); c.fill(); ci(.14, -.16, .05, '#ffd23f'); ci(-.18, .1, .035, '#fff'); }
  if (k === 'shield') { S.bubble(c, .4); c.scale(.6, .6); S.sub(c, { drill: 0, oxy: 0, hull: 0, cargo: 0, engine: 0, lamp: 0 }, 1, 0, false); }
  if (k === 'can') { bx(-.08, -.44, .16, .14, .03, '#5b7380'); bx(-.2, -.33, .4, .76, .16, '#0f5a66'); bx(-.16, -.29, .32, .68, .13, '#4fd3d6'); bx(-.16, -.02, .32, .18, 0, '#fff'); bx(-.11, -.22, .06, .16, .03, '#d9ffff'); ci(-.05, .07, .05, '#0f5a66'); ci(.07, .1, .035, '#0f5a66'); }
});
export const chestIcon = () => make('chest', c => { c.translate(-.5, -.5); S.special(c, C.CHEST, 0, 0, 0, 0); });
export const heartIcon = () => make('heart', c => { c.scale(.75, .75); c.translate(-.5, -.5); S.special(c, C.HEART, 4, 0, 0, 0); });
export const mobIcon = () => make('mob', c => S.creature(c, 'fish', 0, true, '#fff'));
export const feverIcon = () => make('fev', c => { c.fillStyle = '#ff9238'; c.beginPath(); c.moveTo(.08, -.45); c.lineTo(-.27, .08); c.lineTo(-.02, .08); c.lineTo(-.1, .45); c.lineTo(.28, -.1); c.lineTo(.03, -.1); c.closePath(); c.fill(); c.strokeStyle = '#ffd23f'; c.lineWidth = .05; c.stroke(); });
export const depthIcon = () => make('dep', c => { c.strokeStyle = '#ff5a4e'; c.lineWidth = .13; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, -.36); c.lineTo(0, .32); c.moveTo(-.24, .08); c.lineTo(0, .34); c.lineTo(.24, .08); c.stroke(); });
