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
export const seasonIcon = (i: number) => make('se' + i, c => {
  c.lineCap = c.lineJoin = 'round'; const T = Math.PI * 2;
  if (i === 0) { for (let k = 0; k < 5; k++) { const a = k / 5 * T - .3; c.fillStyle = '#ff9ec4'; c.beginPath(); c.ellipse(Math.cos(a) * .22, Math.sin(a) * .22, .2, .15, a, 0, T); c.fill(); } c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(0, 0, .12, 0, T); c.fill(); }
  if (i === 1) { c.strokeStyle = '#ff9238'; c.lineWidth = .09; for (let k = 0; k < 8; k++) { const a = k / 8 * T; c.beginPath(); c.moveTo(Math.cos(a) * .34, Math.sin(a) * .34); c.lineTo(Math.cos(a) * .43, Math.sin(a) * .43); c.stroke(); } c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(0, 0, .25, 0, T); c.fill(); }
  if (i === 2) { c.fillStyle = '#ff8a3c'; c.beginPath(); c.moveTo(.3, -.38); c.bezierCurveTo(.42, .1, .1, .34, -.2, .26); c.bezierCurveTo(-.34, -.06, -.1, -.34, .3, -.38); c.fill(); c.strokeStyle = '#a8431a'; c.lineWidth = .05; c.beginPath(); c.moveTo(-.36, .42); c.lineTo(.14, -.18); c.moveTo(-.1, .11); c.lineTo(-.12, -.08); c.moveTo(-.02, .02); c.lineTo(.18, .04); c.stroke(); }
  if (i === 3) { c.strokeStyle = '#8fdcff'; c.lineWidth = .08; for (let k = 0; k < 6; k++) { c.save(); c.rotate(k / 6 * T); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -.4); c.moveTo(-.1, -.34); c.lineTo(0, -.24); c.lineTo(.1, -.34); c.stroke(); c.restore(); } }
}, 72);
export const sunIcon = (night: boolean) => make('sun' + night, c => {
  if (night) { c.fillStyle = '#dbe8ff'; c.beginPath(); c.arc(0, 0, .36, .6, 5); c.arc(.16, -.1, .3, 4.6, 1, true); c.fill(); c.beginPath(); c.arc(.28, -.22, .05, 0, 7); c.fill(); }
  else { c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(0, .06, .26, 0, 7); c.fill(); c.fillStyle = '#4fd3d6'; c.fillRect(-.45, .16, .9, .24); c.fillStyle = '#d9ffff'; c.fillRect(-.3, .22, .35, .05); }
}, 72);
export const shipIcon = () => make('ship', c => {
  c.lineCap = c.lineJoin = 'round'; const f = (k: string, ...p: number[]) => { c.fillStyle = k; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); };
  f('#0e3a47', -.49, .08, .49, .08, .38, .36, -.4, .36); f('#e4563f', -.44, .12, .44, .12, .38, .23, -.39, .23); f('#fff3dc', -.38, .25, .37, .25, .35, .31, -.37, .31);
  f('#0e3a47', -.36, .08, -.33, -.2, .02, -.2, .05, .08); f('#fff3dc', -.31, .08, -.29, -.13, -.02, -.13, .0, .08); c.fillStyle = '#ffc933'; for (const x of [-.21, -.09]) { c.beginPath(); c.arc(x, -.02, .045, 0, 7); c.fill(); }
  f('#0e3a47', -.25, -.2, -.24, -.38, -.09, -.38, -.08, -.2); f('#ffc933', -.21, -.2, -.2, -.31, -.13, -.31, -.12, -.2);
  for (const [w, k] of [[.17, '#0e3a47'], [.085, '#17a57c']] as [number, string][]) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.moveTo(.25, .0); c.lineTo(.25, -.36); c.moveTo(.12, -.23); c.lineTo(.25, -.37); c.lineTo(.38, -.23); c.stroke(); }
}, 144);
export const mobIcon = () => make('mob', c => S.creature(c, 'fish', 0, true, '#fff'));
export const feverIcon = () => make('fev', c => { c.fillStyle = '#ff9238'; c.beginPath(); c.moveTo(.08, -.45); c.lineTo(-.27, .08); c.lineTo(-.02, .08); c.lineTo(-.1, .45); c.lineTo(.28, -.1); c.lineTo(.03, -.1); c.closePath(); c.fill(); c.strokeStyle = '#ffd23f'; c.lineWidth = .05; c.stroke(); });
export const depthIcon = () => make('dep', c => { c.strokeStyle = '#ff5a4e'; c.lineWidth = .13; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, -.36); c.lineTo(0, .32); c.moveTo(-.24, .08); c.lineTo(0, .34); c.lineTo(.24, .08); c.stroke(); });
