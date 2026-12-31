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
/** Ikon upgrade memotret bagian yang berubah pada kapal yang sedang dipakai. */
export const upIcon = (k: C.UpKey, look: S.Look, id: C.ShipId, mark: number) => make(`u${k}${id}${mark}${JSON.stringify(look)}`, c => {
  const r = S.RIG[id], at: Record<C.UpKey, [number, number, number]> = { drill: [r.nose[0] + .12, r.nose[1], id === 'narwhal' ? 1.15 : 1.6], oxy: [r.tank[0] + .12, r.tank[1] + .04, 1.7], hull: [0, 0, .85], cargo: [r.box[0], r.box[1] + .05, 1.7], engine: [r.jet[0] - .1, r.jet[1], 1.6], lamp: [r.lamp[1][0], r.lamp[1][1], 1.8] };
  const [x, y, z] = at[k]; c.scale(z, z); c.translate(-x, -y); S.sub(c, look, 1.05, 0, false, S.YAW, 0, id, mark);
});
/** Kapal di Hangar; `dark` menampilkan siluetnya saja. */
export const hullIcon = (id: C.ShipId, look: S.Look, mark: number, dark: boolean) => make(`h${id}${mark}${dark}${dark ? '' : JSON.stringify(look)}`, c => {
  c.scale(.72, .72); if (id === 'narwhal') { c.scale(.88, .88); c.translate(-.1, 0); } S.sub(c, dark ? { drill: 0, oxy: 0, hull: 0, cargo: 0, engine: 0, lamp: 0 } : look, 1.05, 0, false, S.YAW, 0, id, dark ? 1 : mark);
  if (dark) { c.globalCompositeOperation = 'source-in'; c.fillStyle = '#062630'; c.fillRect(-2, -2, 4, 4); }
}, 160);
const SYM: Record<C.ModId, string> = { // garis 24x24
  echo: 'M12 12h.01M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.5 5.5a9.2 9.2 0 0 0 0 13M18.5 5.5a9.2 9.2 0 0 1 0 13', ram: 'M4 19 12 4l8 15M8.5 19l3.5-7 3.5 7', gill: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11M9.5 14.5a2.7 2.7 0 0 0 2.5 2.5',
  patch: 'M12 5v14M5 12h14', clock: 'M12 7v5l3.5 2M20 12a8 8 0 1 1-2.6-5.9M20 3v4.5h-4.5', idol: 'M12 3l2.6 5.7 6.2.7-4.6 4.2 1.3 6.1L12 16.600l-5.5 3.1 1.3-6.100L3.2 9.400l6.2-.7z', turbo: 'M4 5l7 7-7 7M12 5l7 7-7 7',
  eyes: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12M12 9.500v5', thermal: 'M12 3c1 4 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2.5 1.5-3.5 2-5.5 1.5 1 2 2 2 3.5 1.5-2 2-5 1.5-9', hunter: 'M4 5c2 1 3 3 3 6 0 4 1 6 1 8 3-3 4-6 4-9 0 3 1 6 4 9 0-2 1-4 1-8 0-3 1-5 3-6',
  storm: 'M13 2.5 5 13.500h6l-1 8 8-11h-6z', midas: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M12 8v8M14.5 9.500c-1-1-5-1.2-5 .8s5 1.3 5 3.4-4 1.9-5 .8', press: 'M5 9l7-4 7 4v7l-7 4-7-4zM5 9l7 4 7-4M12 13v7', abyss: 'M5 5h14l-7 16zM7 9.500h10M9 14h6', phoenix: 'M12 20C5 15 3 12 3 8.500A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 9 1.500C21 12 19 15 12 20M7 11h3l1.5-3 2 5 1-2H17',
};
export const modIcon = (m: C.Mod, on: boolean) => make(`m${m.id}${on}`, c => {
  c.lineJoin = c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(Math.cos(i * Math.PI / 3) * .42, Math.sin(i * Math.PI / 3) * .42); c.closePath();
  c.lineWidth = .1; c.strokeStyle = on ? S.shade(m.col, -.45) : '#7d9a9c'; c.stroke(); c.fillStyle = on ? m.col : '#9db6b6'; c.fill();
  c.scale(.024, .024); c.translate(-12, -12); c.lineWidth = 2.3; c.strokeStyle = on ? '#fff' : '#dbe8e6'; c.stroke(new Path2D(SYM[m.id]));
});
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
