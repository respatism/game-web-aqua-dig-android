import * as C from './config';
import { hash } from './world';

export type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
/** Mencampur warna hex dengan hitam (a<0) atau putih (a>0). */
export function shade(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16), t = a < 0 ? 0 : 255, k = Math.abs(a);
  const f = (v: number) => Math.round(v + (t - v) * k);
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
export function rgba(hex: string, a: number) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
const poly = (c: Ctx, pts: number[], close = true) => { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); if (close) c.closePath(); };
const dot = (c: Ctx, x: number, y: number, r: number) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const rr = (c: Ctx, x: number, y: number, w: number, h: number, r: number | number[]) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

// ---------- Ubin tanah (dirender sekali lalu disimpan) ----------
const cache = new Map<string, HTMLCanvasElement>();
let cacheSize = 0;
export function tile(s: number, b: number, kind: number, v: number, mask: number) {
  if (cacheSize !== s) { cache.clear(); cacheSize = s; }
  const key = `${b}|${kind}|${v}|${mask}`; let cv = cache.get(key); if (cv) return cv;
  cv = document.createElement('canvas'); cv.width = cv.height = s;
  const c = cv.getContext('2d')!; c.scale(s, s); paintTile(c, b, kind, v, mask); cache.set(key, cv); return cv;
}
function paintTile(c: Ctx, b: number, kind: number, v: number, m: number) {
  const N = m & 1, E = m & 2, S = m & 4, L = m & 8, bi = C.BIOMES[b], R = .3;
  const col = kind === C.SOFT ? bi.soft : kind === C.HARD ? bi.hard : bi.med;
  const h = (i: number) => hash(v * 13 + i, kind * 7 + b, 77);
  rr(c, 0, 0, 1, 1, [N && L ? R : 0, N && E ? R : 0, S && E ? R : 0, S && L ? R : 0]); c.save(); c.clip();
  c.fillStyle = col; c.fillRect(-.01, -.01, 1.02, 1.02);
  const D = shade(col, -.18), DD = shade(col, -.36), LT = shade(col, .2); c.lineCap = 'round';
  if (kind === C.HARD) {
    if (b === 0) { c.strokeStyle = DD; c.lineWidth = .06; for (let i = 0; i < 4; i++) { const y = .14 + i * .24; c.beginPath(); c.moveTo(-.05, y); for (let x = 0; x < 5; x++) c.quadraticCurveTo(x * .25 + .06, y + (x % 2 ? .13 : -.13), x * .25 + .2, y); c.stroke(); } }
    else if (b === 1) { c.fillStyle = LT; c.fillRect(.04, .04, .92, .1); c.strokeStyle = DD; c.lineWidth = .04; c.strokeRect(.04, .04, .92, .92); c.fillStyle = DD; for (const [x, y] of [[.16, .22], [.84, .22], [.16, .84], [.84, .84]]) dot(c, x, y, .055); c.fillStyle = 'rgba(190,90,40,.5)'; c.beginPath(); c.ellipse(.3 + h(1) * .4, .5, .2, .12, h(2) * 3, 0, TAU); c.fill(); }
    else if (b === 2) { c.fillStyle = DD; c.beginPath(); c.ellipse(.5, .52, .38, .33, 0, 0, TAU); c.fill(); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + h(3), x = .5 + Math.cos(a) * .3, y = .52 + Math.sin(a) * .26; c.fillStyle = i % 2 ? '#f0a8ff' : '#d67af0'; poly(c, [x + Math.cos(a + 1.5) * .09, y + Math.sin(a + 1.5) * .09, .5 + Math.cos(a) * .08, .52 + Math.sin(a) * .08, x - Math.cos(a + 1.5) * .09, y - Math.sin(a + 1.5) * .09]); c.fill(); } }
    else if (b === 3) { c.fillStyle = shade(col, .14); poly(c, [.1, 1, .55, 0, .8, 0, .35, 1]); c.fill(); c.fillStyle = shade(col, .3); poly(c, [.42, 1, .87, 0, .93, 0, .5, 1]); c.fill(); c.strokeStyle = DD; c.lineWidth = .04; poly(c, [0, .6, .3, .4, .45, .75, 1, .3], false); c.stroke(); }
    else { c.strokeStyle = D; c.lineWidth = .05; c.strokeRect(.07, .07, .86, .86); c.strokeStyle = shade(col, -.45); c.lineWidth = .055; const g = Math.floor(h(4) * 3); c.beginPath(); if (g === 0) { c.arc(.5, .5, .2, 0, 5); c.moveTo(.5, .5); c.lineTo(.5, .3); } else if (g === 1) { c.moveTo(.3, .3); c.lineTo(.7, .3); c.lineTo(.5, .7); c.closePath(); } else { c.moveTo(.3, .35); c.quadraticCurveTo(.5, .1, .7, .35); c.moveTo(.3, .55); c.quadraticCurveTo(.5, .3, .7, .55); c.moveTo(.5, .5); c.lineTo(.5, .75); } c.stroke(); }
  } else if (kind === C.MED) {
    if (b === 0) { for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? D : LT; dot(c, h(i), h(i + 9), .07 + h(i + 20) * .09); c.fillStyle = col; dot(c, h(i), h(i + 9), .045); } }
    else if (b === 1) { for (let i = 0; i < 3; i++) { c.fillStyle = i === 1 ? shade(col, -.1) : col; c.fillRect(0, i / 3, 1, 1 / 3); c.fillStyle = DD; c.fillRect(0, (i + 1) / 3 - .04, 1, .04); c.strokeStyle = D; c.lineWidth = .025; c.beginPath(); c.moveTo(.1, i / 3 + .14); c.quadraticCurveTo(.5, i / 3 + .08 + h(i) * .12, .9, i / 3 + .16); c.stroke(); } const jx = .2 + h(5) * .6; c.fillStyle = DD; c.fillRect(jx, 1 / 3, .035, 1 / 3); dot(c, jx - .08, .5, .03); dot(c, jx + .12, .5, .03); }
    else if (b === 2) { c.fillStyle = D; poly(c, [0, 0, .45, .3, .2, 1, 0, 1]); c.fill(); c.fillStyle = LT; poly(c, [.45, .3, 1, 0, 1, .4, .65, .55]); c.fill(); c.fillStyle = shade(col, -.1); poly(c, [.45, .3, .65, .55, .55, 1, .2, 1]); c.fill(); }
    else if (b === 3) { c.strokeStyle = DD; c.lineWidth = .05; poly(c, [.33, -.1, .36, 1.1], false); c.stroke(); poly(c, [.7, -.1, .66, 1.1], false); c.stroke(); c.lineWidth = .035; for (let i = 0; i < 3; i++) { const y = .2 + h(i) * .6; poly(c, [i / 3 + .02, y, i / 3 + .34, y + .05], false); c.stroke(); } if (h(8) > .5) { c.strokeStyle = 'rgba(255,120,40,.75)'; c.lineWidth = .03; poly(c, [.1, .2, .25, .45, .18, .7], false); c.stroke(); } }
    else { c.strokeStyle = DD; c.lineWidth = .045; c.strokeRect(-.02, .02, 1.04, .48); c.strokeRect(-.52, .5, 1, .5); c.strokeRect(.48, .5, 1, .5); c.fillStyle = LT; c.fillRect(.04, .07, .5, .05); if (h(2) > .6) { c.fillStyle = 'rgba(150,230,120,.35)'; c.beginPath(); c.ellipse(h(3), .1, .25, .12, 0, 0, TAU); c.fill(); } }
  } else {
    c.strokeStyle = D; c.lineWidth = .045;
    for (let i = 0; i < 2; i++) { const x = .1 + h(i) * .5, y = .25 + i * .4 + h(i + 3) * .15; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + .15, y - .1, x + .32, y); c.stroke(); }
    for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? LT : D; dot(c, h(i + 11), h(i + 17), .025 + h(i + 30) * .03); }
    if (b === 1 && v === 1) { c.fillStyle = '#d8cfae'; rr(c, .3, .5, .34, .08, .04); c.fill(); dot(c, .3, .5, .05); dot(c, .3, .58, .05); }
    if (b === 0 && v === 2) { c.fillStyle = '#fff1d8'; poly(c, [.6, .3, .68, .48, .86, .48, .72, .6, .78, .78, .6, .67, .42, .78, .48, .6, .34, .48, .52, .48]); c.fill(); }
  }
  if (S) { c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(0, .87, 1, .13); }
  if (L) { c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(0, 0, .07, 1); }
  if (E) { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(.91, 0, .09, 1); }
  if (N) { c.fillStyle = shade(col, .38); c.beginPath(); c.moveTo(0, 0); c.lineTo(1, 0); c.lineTo(1, .12); c.bezierCurveTo(.8, .2, .7, .06, .5, .14); c.bezierCurveTo(.3, .22, .2, .07, 0, .12); c.fill(); }
  c.restore();
}

// ---------- Harta ----------
export function ore(c: Ctx, i: number) { // ruang -.5 sampai .5
  const o = C.ORES[i], col = o.col, D = shade(col, -.35), L = shade(col, .5); c.lineJoin = 'round'; c.lineCap = 'round';
  const facet = (p: number[], inner: number) => { c.fillStyle = D; poly(c, p.map(v => v * 1.14)); c.fill(); c.fillStyle = col; poly(c, p); c.fill(); c.fillStyle = L; poly(c, p.map((v, k) => v * inner + (k % 2 ? -.05 : -.04))); c.fill(); };
  switch (o.shape) {
    case 'shell': c.fillStyle = D; c.beginPath(); c.arc(0, .08, .33, Math.PI, 0); c.lineTo(.08, .32); c.lineTo(-.08, .32); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(0, .08, .29, Math.PI, 0); c.lineTo(.06, .28); c.lineTo(-.06, .28); c.fill(); c.strokeStyle = '#f08a78'; c.lineWidth = .035; for (const x of [-.18, -.07, .07, .18]) { poly(c, [x * .25, .26, x, -.12 + Math.abs(x) * .5], false); c.stroke(); } break;
    case 'branch': for (const [w, k] of [[.17, D], [.1, col]] as [number, string][]) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.moveTo(0, .32); c.lineTo(0, -.05); c.lineTo(-.02, -.3); c.moveTo(0, .1); c.quadraticCurveTo(-.24, .08, -.25, -.18); c.moveTo(0, 0); c.quadraticCurveTo(.22, 0, .24, -.24); c.stroke(); } c.fillStyle = L; dot(c, -.02, -.3, .035); dot(c, .24, -.24, .035); dot(c, -.25, -.18, .035); break;
    case 'pearl': c.fillStyle = '#7d6f96'; dot(c, 0, 0, .3); c.fillStyle = col; dot(c, 0, 0, .26); c.fillStyle = '#ffd9ef'; c.beginPath(); c.arc(0, 0, .26, .3, 2.2); c.fill(); c.fillStyle = '#fff'; dot(c, -.09, -.1, .075); break;
    case 'ingot': c.fillStyle = D; rr(c, -.36, -.05, .72, .3, .07); c.fill(); c.fillStyle = col; poly(c, [-.32, .2, -.24, -.12, .24, -.12, .32, .2]); c.fill(); c.fillStyle = L; poly(c, [-.24, -.12, -.17, -.25, .17, -.25, .24, -.12]); c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; poly(c, [-.2, .14, -.14, -.06, -.06, -.06, -.12, .14]); c.fill(); break;
    case 'coin': for (const [x, y] of [[.1, .12], [-.12, .06], [.02, -.1]]) { c.fillStyle = D; dot(c, x, y + .02, .22); c.fillStyle = col; dot(c, x, y, .2); c.strokeStyle = D; c.lineWidth = .03; c.beginPath(); c.arc(x, y, .13, 0, TAU); c.stroke(); } c.fillStyle = L; dot(c, -.05, -.17, .035); break;
    case 'moon': c.fillStyle = 'rgba(190,220,255,.35)'; dot(c, 0, 0, .4); c.fillStyle = '#5d79b8'; dot(c, 0, 0, .29); c.fillStyle = col; dot(c, 0, 0, .25); c.fillStyle = '#8fb0e6'; dot(c, .08, .06, .06); dot(c, -.08, .11, .04); dot(c, .02, -.12, .035); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, .25, 2.4, 4.9); c.arc(.07, .06, .24, 4.6, 2.7, true); c.fill(); break;
    case 'hex': facet([0, -.32, .28, -.15, .28, .15, 0, .32, -.28, .15, -.28, -.15], .5); break;
    case 'cut': facet([-.2, -.24, .2, -.24, .34, -.05, 0, .32, -.34, -.05], .52); c.strokeStyle = D; c.lineWidth = .025; poly(c, [-.34, -.05, .34, -.05], false); c.stroke(); break;
    case 'star': facet([0, -.36, .1, -.1, .36, 0, .1, .1, 0, .36, -.1, .1, -.36, 0, -.1, -.1], .5); break;
    case 'tear': c.fillStyle = D; c.beginPath(); c.moveTo(0, -.4); c.bezierCurveTo(.12, -.12, .3, 0, .3, .12); c.arc(0, .1, .3, 0, Math.PI); c.bezierCurveTo(-.3, 0, -.12, -.12, 0, -.4); c.fill(); c.fillStyle = col; c.beginPath(); c.moveTo(0, -.32); c.bezierCurveTo(.1, -.1, .25, 0, .25, .11); c.arc(0, .1, .25, 0, Math.PI); c.bezierCurveTo(-.25, 0, -.1, -.1, 0, -.32); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(-.1, .08, .05, .1, .3, 0, TAU); c.fill(); break;
    case 'eye': c.fillStyle = '#17101f'; dot(c, 0, 0, .33); c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, .3, .17, 0, 0, TAU); c.fill(); c.fillStyle = '#ff6a2e'; dot(c, 0, 0, .13); c.fillStyle = '#17101f'; c.beginPath(); c.ellipse(0, 0, .04, .12, 0, 0, TAU); c.fill(); break;
    case 'tablet': c.fillStyle = D; rr(c, -.25, -.33, .5, .68, .08); c.fill(); c.fillStyle = col; rr(c, -.21, -.29, .42, .58, .06); c.fill(); c.strokeStyle = shade(col, -.6); c.lineWidth = .04; for (const y of [-.18, -.05, .08, .2]) { poly(c, [-.12, y, y === .08 ? .02 : .12, y], false); c.stroke(); } break;
  }
}

/** Blok khusus: batu, magma, ranjau, peti, relik, geyser, jantung. Ruang 0..1. */
export function special(c: Ctx, t: number, b: number, time: number, x: number, y: number) {
  const bi = C.BIOMES[b];
  if (t === C.BOULDER) {
    const col = ['#b9a58c', '#8b9690', '#8fa2d6', '#80606a', '#7fa99a'][b]; c.fillStyle = shade(col, -.45); dot(c, .5, .52, .47); c.fillStyle = col; dot(c, .5, .49, .43); c.fillStyle = shade(col, .25); c.beginPath(); c.ellipse(.38, .32, .2, .12, -.5, 0, TAU); c.fill(); c.fillStyle = shade(col, -.2); dot(c, .66, .62, .09); dot(c, .4, .7, .06); dot(c, .72, .38, .05);
  } else if (t === C.MAGMA) {
    c.fillStyle = '#c9330f'; c.fillRect(0, 0, 1, 1); for (let i = 0; i < 4; i++) { const k = time * .7 + i * 1.7 + x + y; c.fillStyle = i % 2 ? '#ff7a1f' : '#ffc23d'; c.beginPath(); c.ellipse(.5 + Math.sin(k) * .3, .5 + Math.cos(k * .8 + i) * .3, .2, .13, k * .3, 0, TAU); c.fill(); }
  } else if (t === C.MINE) {
    c.strokeStyle = '#141c22'; c.lineWidth = .1; c.lineCap = 'round'; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; poly(c, [.5 + Math.cos(a) * .3, .5 + Math.sin(a) * .3, .5 + Math.cos(a) * .43, .5 + Math.sin(a) * .43], false); c.stroke(); } c.fillStyle = '#26343d'; dot(c, .5, .5, .33); c.fillStyle = '#4b626e'; c.beginPath(); c.ellipse(.4, .38, .13, .08, -.6, 0, TAU); c.fill(); c.fillStyle = Math.sin(time * 5 + x) > 0 ? '#ff4b3e' : '#7a1f1a'; dot(c, .5, .54, .09);
  } else if (t === C.CHEST) {
    c.fillStyle = '#3b2010'; rr(c, .08, .2, .84, .7, .1); c.fill(); c.fillStyle = '#a65d2a'; rr(c, .12, .5, .76, .36, .04); c.fill(); c.fillStyle = '#c4763a'; rr(c, .12, .24, .76, .26, [.16, .16, 0, 0]); c.fill(); c.fillStyle = '#ffd23f'; c.fillRect(.22, .24, .09, .62); c.fillRect(.69, .24, .09, .62); c.fillRect(.12, .47, .76, .06); rr(c, .41, .42, .18, .2, .04); c.fill(); c.fillStyle = '#3b2010'; dot(c, .5, .51, .035);
  } else if (t === C.RELIC) {
    const g = .5 + .5 * Math.sin(time * 2.5); c.fillStyle = shade(bi.hard, -.4); rr(c, .02, .02, .96, .96, .12); c.fill(); c.strokeStyle = '#ffe9a0'; c.lineWidth = .06; rr(c, .1, .1, .8, .8, .1); c.stroke(); c.fillStyle = `rgba(255,240,170,${.5 + g * .5})`; poly(c, [.5, .18, .59, .41, .82, .5, .59, .59, .5, .82, .41, .59, .18, .5, .41, .41]); c.fill(); c.fillStyle = '#fff'; dot(c, .5, .5, .07);
  } else if (t === C.VENT) {
    c.fillStyle = shade(bi.hard, -.3); poly(c, [0, 1, .12, .35, .3, .05, .7, .05, .88, .35, 1, 1]); c.fill(); c.fillStyle = shade(bi.hard, .1); poly(c, [.1, 1, .2, .4, .32, .15, .45, .15, .4, 1]); c.fill(); c.fillStyle = '#ffb05c'; c.beginPath(); c.ellipse(.5, .08, .19, .07, 0, 0, TAU); c.fill(); c.fillStyle = '#5a1408'; c.beginPath(); c.ellipse(.5, .08, .12, .04, 0, 0, TAU); c.fill();
  } else if (t === C.KELP) {
    c.fillStyle = 'rgba(20,80,50,.8)'; c.fillRect(0, 0, 1, 1); c.lineCap = 'round';
    for (let i = 0; i < 5; i++) { const bx = .1 + i * .2, w = Math.sin(time * 1.6 + i + x + y) * .07; c.strokeStyle = ['#2f8f4e', '#58c06a', '#3da65a', '#7bd67a', '#2f8f4e'][i]; c.lineWidth = .15; c.beginPath(); c.moveTo(bx, 1); c.bezierCurveTo(bx + .1 + w, .7, bx - .12 + w, .35, bx + w, 0); c.stroke(); }
  } else if (t === C.ICE) {
    c.fillStyle = '#bfeaf8'; c.fillRect(0, 0, 1, 1); c.fillStyle = '#e9fbff'; poly(c, [0, 0, .5, 0, .2, 1, 0, 1]); c.fill(); c.fillStyle = '#9fd6ec'; poly(c, [.7, 1, 1, .4, 1, 1]); c.fill(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = .035; poly(c, hashy(x, y) ? [.15, .3, .45, .5, .4, .85] : [.85, .1, .55, .4, .7, .7], false); c.stroke();
  } else if (t === C.HEART) {
    const k = 1 + Math.sin(time * 4) * .06; c.save(); c.translate(.5, .5); c.scale(k * 1.15, k * 1.15); c.fillStyle = '#0d5a4e'; heart(c, .5); c.fillStyle = '#5cffc4'; heart(c, .42); c.fillStyle = '#eafff5'; c.beginPath(); c.ellipse(-.15, -.12, .08, .05, -.6, 0, TAU); c.fill(); c.restore();
  }
}
const hashy = (x: number, y: number) => hash(x, y, 6) > .5;
function heart(c: Ctx, r: number) { c.beginPath(); c.moveTo(0, r * .9); c.bezierCurveTo(-r * 1.6, -r * .2, -r * .7, -r * 1.3, 0, -r * .4); c.bezierCurveTo(r * .7, -r * 1.3, r * 1.6, -r * .2, 0, r * .9); c.fill(); }

export function bubble(c: Ctx, r: number) { c.fillStyle = 'rgba(170,240,255,.28)'; dot(c, 0, 0, r); c.strokeStyle = 'rgba(225,252,255,.9)'; c.lineWidth = r * .14; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(-r * .38, -r * .4, r * .24, r * .14, -.7, 0, TAU); c.fill(); }

export function station(c: Ctx, on: boolean, time: number) { // pusat 0,0; lantai di .5
  c.fillStyle = '#0a2b33'; rr(c, -1.05, .28, 2.1, .22, .08); c.fill(); c.fillStyle = '#e4563f'; rr(c, -.95, .2, 1.9, .16, .06); c.fill();
  c.fillStyle = 'rgba(160,240,255,.22)'; c.beginPath(); c.arc(0, .2, .82, Math.PI, 0); c.fill(); c.strokeStyle = '#ffd23f'; c.lineWidth = .08; c.beginPath(); c.arc(0, .2, .82, Math.PI, 0); c.stroke(); c.lineWidth = .04; c.beginPath(); c.ellipse(0, .2, .4, .82, 0, Math.PI, 0); c.stroke();
  c.fillStyle = on ? '#6dffb0' : `rgba(255,210,63,${.5 + .5 * Math.sin(time * 4)})`; dot(c, 0, -.72, .13); c.fillStyle = '#0a2b33'; rr(c, -.62, -.05, .2, .26, .03); c.fill(); rr(c, .42, -.05, .2, .26, .03); c.fill(); c.fillStyle = on ? '#6dffb0' : '#ffd23f'; c.fillRect(-.58, 0, .12, .06); c.fillRect(.46, 0, .12, .06);
}

// ---------- Makhluk ----------
export function creature(c: Ctx, key: string, t: number, mad: boolean, col: string) { // menghadap kanan, pusat 0,0
  const eye = (x: number, y: number, r: number) => { c.fillStyle = '#fff'; dot(c, x, y, r); c.fillStyle = mad ? '#d41f2a' : '#10222b'; dot(c, x + r * .3, y, r * .55); };
  const w = Math.sin(t * 9); c.lineCap = 'round';
  switch (key) {
    case 'jelly': { const k = 1 + Math.sin(t * 4) * .08; c.strokeStyle = 'rgba(255,170,215,.9)'; c.lineWidth = .05; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * .11, .02); c.quadraticCurveTo(i * .11 + Math.sin(t * 5 + i) * .1, .22, i * .12, .42); c.stroke(); } c.fillStyle = '#c23b84'; c.beginPath(); c.ellipse(0, .02, .36 * k, .36 / k, 0, Math.PI, 0); c.fill(); c.fillStyle = '#ff7fbe'; c.beginPath(); c.ellipse(0, 0, .32 * k, .31 / k, 0, Math.PI, 0); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(-.13, -.17, .07, .05, -.5, 0, TAU); c.fill(); c.fillStyle = '#4a1030'; dot(c, -.08, -.06, .035); dot(c, .08, -.06, .035); break; }
    case 'fish': c.fillStyle = '#1d5f8a'; poly(c, [-.25, 0, -.48, -.2 + w * .06, -.4, 0, -.48, .2 + w * .06]); c.fill(); poly(c, [-.1, -.18, .05, -.38, .16, -.18]); c.fill(); c.fillStyle = '#2f8fc4'; c.beginPath(); c.ellipse(0, 0, .38, .24, 0, 0, TAU); c.fill(); c.fillStyle = '#d5f3ff'; c.beginPath(); c.ellipse(.02, .09, .3, .13, 0, 0, Math.PI); c.fill(); { const o = mad ? .12 : .05; c.fillStyle = '#5a0f1a'; poly(c, [.38, .02 - o * .4, .12, .06, .36, .05 + o]); c.fill(); c.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { poly(c, [.18 + i * .06, .05, .21 + i * .06, .11, .24 + i * .06, .04]); c.fill(); } } eye(.18, -.08, .075); break;
    case 'eel': for (const [lw, k] of [[.24, '#5b6413'], [.16, '#d9e04a']] as [number, string][]) { c.strokeStyle = k; c.lineWidth = lw; c.beginPath(); for (let i = 0; i <= 10; i++) { const x = -.5 + i * .085, y = Math.sin(t * 8 - i * .8) * .1; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } { const y = Math.sin(t * 8 - 8) * .1; eye(.34, y - .05, .06); if (mad) { c.strokeStyle = '#9ffcff'; c.lineWidth = .035; const j = Math.sin(t * 40) * .06; poly(c, [-.3, -.25 + j, -.15, -.35, -.05, -.22, .1, -.34 + j], false); c.stroke(); } } break;
    case 'crab': c.strokeStyle = '#1f5d7a'; c.lineWidth = .06; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(s * .2, .1); c.lineTo(s * (.34 + i * .06), .06 + i * .06); c.lineTo(s * (.3 + i * .07), .38 + Math.sin(t * 10 + i * 2 + s) * .04); c.stroke(); } c.fillStyle = '#1f5d7a'; c.beginPath(); c.ellipse(0, .08, .33, .24, 0, 0, TAU); c.fill(); c.fillStyle = '#49c9e0'; c.beginPath(); c.ellipse(0, .05, .29, .19, 0, 0, TAU); c.fill(); c.fillStyle = '#c8fbff'; poly(c, [-.14, -.08, -.06, -.36, .02, -.08]); c.fill(); poly(c, [.02, -.1, .12, -.28, .16, -.06]); c.fill(); for (const s of [-1, 1]) { c.fillStyle = '#ff7a9c'; c.beginPath(); c.arc(s * .4, -.1 + (mad ? w * .05 : 0), .12, s > 0 ? -.9 : 3.9, s > 0 ? 4.4 : 9.2); c.lineTo(s * .4, -.1); c.fill(); } eye(-.09, .04, .055); eye(.1, .04, .055); break;
    case 'worm': for (let i = 5; i >= 0; i--) { const x = .2 - i * .13, y = Math.sin(t * 7 - i * .9) * .07; c.fillStyle = '#6b1a0c'; dot(c, x, y, .21 - i * .018); c.fillStyle = i % 2 ? '#ff9a2e' : '#e2491b'; dot(c, x, y, .17 - i * .018); } c.fillStyle = '#fff0b8'; for (let i = 0; i < 5; i++) { const a = -.9 + i * .45; poly(c, [.3 + Math.cos(a) * .04, Math.sin(a) * .1 + .03, .46, Math.sin(a) * .15 + .03, .3 + Math.cos(a) * .05, Math.sin(a) * .1 + .09]); c.fill(); } eye(.18, -.09, .055); break;
    case 'squid': { const k = 1 + Math.sin(t * 5) * .07; c.strokeStyle = '#3c2a6b'; c.lineWidth = .07; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-.05, -.12 + i * .06); c.quadraticCurveTo(-.25, -.2 + i * .1 + Math.sin(t * 6 + i) * .08, -.48, -.2 + i * .1 + Math.sin(t * 6 + i + 1) * .1); c.stroke(); } c.fillStyle = '#3c2a6b'; poly(c, [.25, -.26, .5, 0, .25, .26]); c.fill(); c.beginPath(); c.ellipse(.13, 0, .3 * k, .22 / k, 0, 0, TAU); c.fill(); c.fillStyle = '#7a5fd0'; c.beginPath(); c.ellipse(.14, -.02, .26 * k, .17 / k, 0, 0, TAU); c.fill(); c.fillStyle = '#c9b8ff'; dot(c, .28, -.08, .03); dot(c, .2, -.12, .02); c.fillStyle = mad ? '#ff5a6e' : '#ffe27a'; dot(c, .02, -.03, .075); c.fillStyle = '#1a1030'; c.beginPath(); c.ellipse(.02, -.03, .065, .02, 0, 0, TAU); c.fill(); break; }
    case 'maw': { const o = mad ? .16 + Math.abs(w) * .06 : .06; c.fillStyle = '#0d1c30'; poly(c, [-.3, 0, -.62, -.32 + w * .06, -.5, 0, -.6, .26 + w * .06]); c.fill(); poly(c, [-.12, -.2, -.02, -.48, .14, -.2]); c.fill(); poly(c, [-.05, .16, -.2, .4, .12, .2]); c.fill(); c.beginPath(); c.ellipse(0, 0, .5, .28, 0, 0, TAU); c.fill(); c.fillStyle = '#2b4668'; c.beginPath(); c.ellipse(0, -.03, .46, .22, 0, 0, TAU); c.fill(); c.fillStyle = '#7fa3c4'; c.beginPath(); c.ellipse(.02, .11, .38, .12, 0, 0, Math.PI); c.fill(); c.fillStyle = '#4d0a16'; poly(c, [.5, -.02 - o * .5, .12, .06, .46, .06 + o]); c.fill(); c.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { const x = .2 + i * .075; poly(c, [x, .04 - o * .12 * i, x + .035, .11, x + .07, .02 - o * .13 * i]); c.fill(); } c.strokeStyle = '#0d1c30'; c.lineWidth = .025; for (const x of [-.12, -.06, 0]) { c.beginPath(); c.moveTo(x, -.08); c.quadraticCurveTo(x - .04, 0, x, .08); c.stroke(); } c.strokeStyle = '#c98a94'; poly(c, [.1, -.2, .26, -.08], false); c.stroke(); c.fillStyle = '#ff3b4e'; dot(c, .22, -.09, .055); c.fillStyle = '#ffe9a0'; dot(c, .23, -.09, .022); break; }
    case 'angler': c.fillStyle = '#132d38'; poly(c, [-.25, 0, -.5, -.22 + w * .05, -.42, .02, -.5, .24 + w * .05]); c.fill(); c.fillStyle = '#1f4a57'; c.beginPath(); c.ellipse(0, .04, .4, .32, 0, 0, TAU); c.fill(); c.fillStyle = '#07161c'; c.beginPath(); c.ellipse(.22, .1, .2, mad ? .22 : .1, 0, 0, TAU); c.fill(); c.fillStyle = '#eafff5'; for (let i = 0; i < 4; i++) { const x = .07 + i * .08; poly(c, [x, .1 - (mad ? .18 : .08), x + .03, .1, x + .06, .1 - (mad ? .18 : .08)]); c.fill(); poly(c, [x, .1 + (mad ? .19 : .09), x + .03, .12, x + .06, .1 + (mad ? .19 : .09)]); c.fill(); } eye(.08, -.14, .07); c.strokeStyle = '#1f4a57'; c.lineWidth = .04; c.beginPath(); c.moveTo(0, -.25); c.quadraticCurveTo(.15, -.6, .45, -.38); c.stroke(); c.fillStyle = col; dot(c, .46, -.34, .09); c.fillStyle = '#fff'; dot(c, .46, -.34, .045); break;
  }
}

// ---------- Kapal selam ----------
export interface Look { drill: number; oxy: number; hull: number; cargo: number; engine: number; lamp: number }
export const HULL = ['#ffc933', '#ff9238', '#f2564f', '#38b6a4', '#eef3ee', '#5f86cf'];
const DRILL = [['#c98a4b', '#f2be85'], ['#93a3ad', '#dbe6ea'], ['#5d9fd6', '#c2e6ff'], ['#58e0e6', '#f2ffff'], ['#e04fd0', '#ffc9f8'], ['#8fd44a', '#fff3a0']];
type V3 = [number, number, number];
export const YAW = .38; // sudut istirahat: sedikit serong supaya volume kapal selalu terlihat
/**
 * Kapal selam 3D ringan: tiap bagian punya posisi (maju, bawah, samping), diputar lalu diproyeksikan dan diurutkan menurut kedalaman.
 * yaw 0 = kanan, PI/2 = menghadap layar, PI = kiri. pitch positif = menukik.
 */
export function sub(c: Ctx, l: Look, t: number, drilling: number, fever: boolean, yaw = YAW, pitch = 0) {
  const h = HULL[l.hull], D = shade(h, -.38), cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), ct = Math.cos(.2), st = Math.sin(.2);
  // Arah vektor -> ruang kamera (x kanan, y bawah, z ke pemain), kamera sedikit dari atas
  const dir = (f: number, d: number, s: number): V3 => { const x = f * cp - d * sp, y = f * sp + d * cp, X = x * cy - s * sy, Z = x * sy + s * cy; return [X, y * ct + Z * st, Z * ct - y * st]; };
  const pt = (f: number, d: number, s: number): V3 => { const v = dir(f, d, s), k = 1 + v[2] * .32; return [v[0] * k, v[1] * k, v[2]]; };
  const F = dir(1, 0, 0), lit = (n: V3) => Math.max(0, -n[0] * .35 - n[1] * .72 + n[2] * .6);
  const tone = (col: string, n: V3, bias = 0) => { const k = lit(n); return shade(col, (k < .5 ? (k - .5) * .85 : (k - .5) * .5) + bias); };
  const path = (p: V3[]) => { c.beginPath(); p.forEach((v, i) => i ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1])); };
  const face = (p: V3[], col: string) => { path(p); c.closePath(); c.fillStyle = c.strokeStyle = col; c.lineWidth = .008; c.fill(); c.stroke(); };
  const tube = (a: V3, b: V3, w: number, col: string) => { for (const [lw, k, o] of [[w + .035, shade(col, -.55), 0], [w, col, 0], [w * .3, shade(col, .55), -w * .2]] as [number, string, number][]) { c.strokeStyle = k; c.lineWidth = lw; c.beginPath(); c.moveTo(a[0] + o * .4, a[1] + o); c.lineTo(b[0] + o * .4, b[1] + o + .0001); c.stroke(); } };
  const ring = (f: number, r: number, i: number, n: number, off = 0) => { const a = i / n * TAU + off; return pt(f, Math.cos(a) * r, Math.sin(a) * r); };
  const parts: [number, () => void][] = [], add = (z: number, fn: () => void) => parts.push([z, fn]);
  c.lineCap = c.lineJoin = 'round';

  // Badan elipsoid dengan cahaya dari kiri atas
  const A = .365, B = .25;
  add(0, () => {
    const p = Math.min(1, Math.hypot(F[0], F[1])), len = Math.sqrt(A * A * p * p + B * B * (1 - p * p)), ang = Math.atan2(F[1], F[0]);
    c.fillStyle = shade(h, -.6); c.beginPath(); c.ellipse(0, 0, len + .02, B + .02, ang, 0, TAU); c.fill();
    const g = c.createRadialGradient(-.09, -.13, .01, -.02, -.02, .4); g.addColorStop(0, shade(h, .6)); g.addColorStop(.25, shade(h, .12)); g.addColorStop(.6, h); g.addColorStop(1, shade(h, -.55));
    c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, len, B, ang, 0, TAU); c.fill();
    // Sabuk melingkar: hanya sisi yang menghadap pemain
    for (const f of l.hull >= 3 ? [-.24, -.15, .22] : [-.2, .22]) {
      const q = Math.sqrt(1 - (f / A) ** 2), n = 28; c.strokeStyle = l.hull === 5 ? '#ffd23f' : D; c.lineWidth = .028; c.beginPath(); let on = false;
      for (let i = 0; i <= n; i++) { const a = i / n * TAU, m = dir(f / A / A, Math.cos(a) * q / B, Math.sin(a) * q / B); if (m[2] <= 0) { on = false; continue; } const v = dir(f, Math.cos(a) * B * q, Math.sin(a) * B * q); on ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1]); on = true; } c.stroke();
    }
  });
  // Jendela di kedua sisi, penyelam ikut berputar bersama kapal
  for (const s of [-1, 1]) {
    const n = dir(0, 0, s); if (n[2] < .06) continue;
    add(.12 + n[2] * .1, () => {
      const o = pt(.07, -.025, s * .225), dn = dir(0, 1, 0); c.save(); c.transform(F[0], F[1], dn[0], dn[1], o[0], o[1]);
      c.fillStyle = '#22363f'; dot(c, 0, 0, .165); c.fillStyle = shade(h, .45); dot(c, 0, 0, .148); c.fillStyle = '#22363f'; dot(c, 0, 0, .132); c.fillStyle = '#8fe6f5'; dot(c, 0, 0, .122);
      c.beginPath(); c.arc(0, 0, .122, 0, TAU); c.clip(); c.fillStyle = '#e4563f'; rr(c, -.1, .075, .2, .1, .05); c.fill(); c.fillStyle = '#ffd9b3'; dot(c, .01, .02, .078); c.fillStyle = '#6a3a20'; c.beginPath(); c.arc(0, .002, .083, Math.PI, 0); c.fill();
      c.fillStyle = '#20323a'; if (t % 3.4 > .12) { dot(c, .022, .032, .014); dot(c, .064, .032, .014); } else { c.fillRect(.01, .03, .028, .01); c.fillRect(.05, .03, .028, .01); }
      c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(-.045, -.062, .042, .02, -.6, 0, TAU); c.fill(); c.restore();
    });
  }
  // Sirip ekor di empat sisi
  for (const [d, s] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) add(dir(-.3, d * .22, s * .22)[2], () => { const n = dir(0, s, d), k = n[2] < 0 ? [-n[0], -n[1], -n[2]] as V3 : n, p = [pt(-.17, d * .19, s * .19), pt(-.42, d * .3, s * .3), pt(-.36, d * .05, s * .05)]; c.strokeStyle = shade(h, -.6); c.lineWidth = .045; path(p); c.closePath(); c.stroke(); face(p, tone(h, k, -.22)); });
  // Baling-baling
  add(dir(-.46, 0, 0)[2], () => {
    tube(pt(-.33, 0, 0), pt(-.45, 0, 0), .06, '#5b7380'); const col = l.engine >= 4 ? '#ff7a3d' : l.engine >= 2 ? '#cfe3ea' : '#e9b04a', r = .17 + l.engine * .013, n = l.engine >= 3 ? 4 : 3;
    for (let i = 0; i < n; i++) { const a = t * 16 + i / n * TAU, w = .3; face([pt(-.46, 0, 0), pt(-.445, Math.cos(a - w) * r, Math.sin(a - w) * r), pt(-.475, Math.cos(a + w) * r, Math.sin(a + w) * r)], shade(col, i % 2 ? -.18 : .1)); }
    if (l.engine >= 3) { path(Array.from({ length: 21 }, (_, i) => ring(-.46, r + .025, i, 20))); c.strokeStyle = '#334a55'; c.lineWidth = .035; c.stroke(); }
  });
  // Tangki O2 di punggung
  const nt = 1 + Math.min(2, Math.ceil(l.oxy / 2));
  for (let i = 0; i < nt; i++) { const s = (i - (nt - 1) / 2) * .115; add(dir(-.1, -.27, s)[2] + .02, () => tube(pt(-.21, -.275 + Math.abs(s) * .25, s), pt(.02, -.275 + Math.abs(s) * .25, s), .085, l.oxy >= 4 ? '#6ff0bd' : '#5cc9e0')); }
  // Kargo di perut
  add(dir(-.06, .27, 0)[2] - .02, () => {
    const L = .15 + l.cargo * .016, y0 = .17, y1 = .27 + l.cargo * .013, W2 = .1 + l.cargo * .008, m = -.06, col = l.cargo >= 5 ? '#ffd23f' : l.cargo >= 2 ? '#d1495b' : '#b5763c';
    const P = (f: number, d: number, s: number) => pt(m + f * L, d ? y1 : y0, s * W2), box: [V3, V3[]][] = [[[1, 0, 0], [P(1, 0, -1), P(1, 0, 1), P(1, 1, 1), P(1, 1, -1)]], [[-1, 0, 0], [P(-1, 0, -1), P(-1, 0, 1), P(-1, 1, 1), P(-1, 1, -1)]], [[0, 0, 1], [P(-1, 0, 1), P(1, 0, 1), P(1, 1, 1), P(-1, 1, 1)]], [[0, 0, -1], [P(-1, 0, -1), P(1, 0, -1), P(1, 1, -1), P(-1, 1, -1)]], [[0, 1, 0], [P(-1, 1, -1), P(1, 1, -1), P(1, 1, 1), P(-1, 1, 1)]], [[0, -1, 0], [P(-1, 0, -1), P(1, 0, -1), P(1, 0, 1), P(-1, 0, 1)]]];
    const vis = box.map(([n, p]) => [dir(...n), p] as [V3, V3[]]).filter(([n]) => n[2] > 0); for (const [, p] of vis) { path(p); c.closePath(); c.strokeStyle = '#3f2412'; c.lineWidth = .04; c.stroke(); } for (const [n, p] of vis) face(p, tone(col, n));
  });
  // Duri lambung
  if (l.hull >= 2) for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const f = -.16 + i * .15; add(dir(f, -.2, s * .2)[2], () => face([pt(f - .035, -.15, s * .17), pt(f, -.225, s * .245), pt(f + .035, -.15, s * .17)], l.hull === 5 ? '#ffd23f' : D)); }
  // Dua lampu depan
  for (const s of [-1, 1]) add(dir(.24, -.17, s * .1)[2] + .01, () => { const p = pt(.24, -.18, s * .1); tube(pt(.15, -.17, s * .1), p, .06, '#4b626e'); c.fillStyle = l.lamp >= 5 ? '#fff' : '#fff2a8'; if (F[2] > -.3) dot(c, p[0], p[1], .036 + l.lamp * .005); });
  // Mata bor: kerucut bersegi dengan ulir berputar
  add(dir(.42, 0, 0)[2], () => {
    const [a, b] = fever ? ['#ffb52e', '#fffbd0'] : DRILL[l.drill], bl = .23 + l.drill * .016, bh = .145 + l.drill * .012 + (l.drill === 5 ? .04 : 0), f0 = .3 + (drilling > 0 ? Math.sin(t * 70) * .012 : 0), n = 16, spin = t * (drilling > 0 ? 26 : 5), rows = 5;
    const col = (i: number, j: number) => { const an = (i + .5) / n * TAU, m = dir(bh / bl * .8, Math.cos(an), Math.sin(an)), u = ((an * 2 + spin + j * 1.6) % TAU + TAU) % TAU; return [m, tone(u < TAU * .42 ? b : a, m)] as [V3, string]; };
    const hull = [...Array.from({ length: n }, (_, i) => ring(f0, bh, i, n)), pt(f0 + bl, 0, 0)]; c.strokeStyle = '#22363f'; c.lineWidth = .045; path(hull.slice(0, n)); c.closePath(); c.stroke(); for (let i = 0; i < n; i += 2) { path([hull[i], hull[n]]); c.stroke(); }
    if (F[2] < 0) { path(hull.slice(0, n)); c.closePath(); c.fillStyle = '#22363f'; c.fill(); }
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const [m, k] = col(i, j); if (m[2] <= 0) continue; const r0 = bh * (1 - j / rows), r1 = bh * (1 - (j + 1) / rows); face([ring(f0 + bl * j / rows, r0, i, n), ring(f0 + bl * j / rows, r0, i + 1, n), ring(f0 + bl * (j + 1) / rows, r1, i + 1, n), ring(f0 + bl * (j + 1) / rows, r1, i, n)], k); }
  });
  parts.sort((a, b) => a[0] - b[0]); for (const p of parts) p[1]();
}

// ---------- Relik ----------
export function relic(c: Ctx, id: number) { // ruang -.5 sampai .5
  const G = '#ffd23f', GD = '#a86a14', K = '#23323a'; c.lineCap = c.lineJoin = 'round';
  const st = (p: number[], w: number, k: string) => { c.strokeStyle = k; c.lineWidth = w; poly(c, p, false); c.stroke(); };
  const fl = (p: number[], k: string) => { c.fillStyle = k; poly(c, p); c.fill(); }, ci = (x: number, y: number, r: number, k: string) => { c.fillStyle = k; dot(c, x, y, r); };
  const bx = (x: number, y: number, w: number, h: number, r: number | number[], k: string) => { c.fillStyle = k; rr(c, x, y, w, h, r); c.fill(); };
  switch (id) {
    case 0: ci(0, -.36, .08, GD); ci(0, .04, .38, GD); ci(0, .04, .33, G); ci(0, .04, .26, '#fff8e2'); fl([0, -.18, .07, .04, -.07, .04], '#e4563f'); fl([0, .26, .07, .04, -.07, .04], K); ci(0, .04, .03, G); break;
    case 1: bx(-.3, -.36, .6, .74, [.2, .2, .3, .3], '#a83a4c'); bx(-.26, -.32, .52, .66, [.17, .17, .27, .27], '#ff7c6b'); ci(-.12, -.05, .09, '#5a1626'); ci(.12, -.05, .09, '#5a1626'); fl([-.12, .17, .12, .17, .06, .25, -.06, .25], '#5a1626'); st([-.18, -.3, -.24, -.46], .07, '#ff7c6b'); st([.18, -.3, .24, -.46], .07, '#ff7c6b'); st([0, -.32, 0, -.47], .07, '#ff7c6b'); ci(0, -.2, .05, G); break;
    case 2: c.fillStyle = '#b06a55'; c.beginPath(); c.moveTo(.4, -.3); c.quadraticCurveTo(.45, .3, .05, .32); c.quadraticCurveTo(-.3, .3, -.44, -.02); c.quadraticCurveTo(-.2, -.1, .4, -.3); c.fill(); c.fillStyle = '#ffd7bd'; c.beginPath(); c.moveTo(.36, -.24); c.quadraticCurveTo(.38, .24, .05, .27); c.quadraticCurveTo(-.26, .24, -.38, 0); c.quadraticCurveTo(-.1, -.07, .36, -.24); c.fill(); c.fillStyle = '#ff8f8a'; c.beginPath(); c.ellipse(.28, 0, .07, .2, .25, 0, TAU); c.fill(); for (const x of [-.22, -.08, .06]) st([x, -.03 - (x + .3) * .2, x + .05, .2], .03, '#e39a7c'); break;
    case 3: for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; st([Math.cos(a) * -.44, Math.sin(a) * -.44, Math.cos(a) * .44, Math.sin(a) * .44], .07, '#7a4320'); } c.strokeStyle = '#a8622f'; c.lineWidth = .1; c.beginPath(); c.arc(0, 0, .28, 0, TAU); c.stroke(); ci(0, 0, .1, G); break;
    case 4: bx(-.05, -.46, .1, .14, .03, GD); fl([-.2, -.2, -.1, -.36, .1, -.36, .2, -.2, .26, .2, .36, .3, -.36, .3, -.26, .2], GD); fl([-.16, -.18, -.08, -.32, .08, -.32, .16, -.18, .21, .19, -.21, .19], G); ci(0, .35, .08, K); st([-.09, -.2, -.13, .1], .04, '#fff3b8'); break;
    case 5: c.save(); c.rotate(.5); bx(-.17, -.14, .34, .56, .1, '#2c6d5c'); bx(-.13, -.1, .26, .48, .08, '#7fd6b4'); bx(-.07, -.36, .14, .26, .03, '#7fd6b4'); bx(-.07, -.46, .14, .13, .03, '#b5763c'); bx(-.08, 0, .16, .28, .02, '#fff3d0'); st([-.04, .08, .04, .08], .025, GD); st([-.04, .16, .04, .16], .025, GD); c.restore(); break;
    case 6: st([-.17, -.42, -.17, -.05], .1, '#6fb8dc'); st([.17, -.42, .17, -.05], .1, '#6fb8dc'); c.strokeStyle = '#6fb8dc'; c.lineWidth = .1; c.beginPath(); c.arc(0, -.05, .17, 0, Math.PI); c.stroke(); st([0, .12, 0, .42], .1, '#d6f3ff'); c.strokeStyle = '#8ff4ff'; c.lineWidth = .03; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * .2, -.25, .14, s > 0 ? -.8 : 2.3, s > 0 ? .8 : 3.9); c.stroke(); } break;
    case 7: c.strokeStyle = GD; c.lineWidth = .05; c.beginPath(); c.arc(0, -.25, .16, Math.PI, 0); c.stroke(); bx(-.24, -.28, .48, .1, .03, GD); bx(-.24, .3, .48, .12, .03, GD); bx(-.2, -.19, .4, .5, .05, '#4a2a68'); fl([0, -.14, .13, .05, .08, .27, -.08, .27, -.13, .05], '#e58bff'); fl([0, -.06, .05, .08, 0, .22, -.05, .08], '#fff'); break;
    case 8: fl([-.12, -.45, .04, -.2, -.02, .36, -.22, .36, -.28, -.2], '#46b9d8'); fl([-.12, -.45, -.12, .36, -.22, .36, -.28, -.2], '#b7f7ff'); fl([.18, -.25, .32, -.05, .27, .38, .07, .38, .04, -.05], '#c65fb0'); fl([.18, -.25, .17, .38, .07, .38, .04, -.05], '#ffc4f0'); break;
    case 9: c.save(); c.rotate(.6); bx(-.05, -.15, .1, .6, .03, '#7a4320'); bx(-.3, -.4, .6, .28, .06, K); bx(-.26, -.36, .52, .2, .04, '#7b6270'); st([-.16, -.32, -.06, -.22, .02, -.3, .14, -.2], .04, '#ff7a2e'); c.restore(); break;
    case 10: c.fillStyle = '#7a1d12'; c.beginPath(); c.ellipse(0, .04, .3, .4, 0, 0, TAU); c.fill(); c.fillStyle = '#e4482a'; c.beginPath(); c.ellipse(-.01, .02, .26, .36, 0, 0, TAU); c.fill(); for (const [x, y] of [[-.1, -.12], [.08, -.12], [0, .02], [-.16, .04], [.15, .04], [-.08, .18], [.1, .18]]) { c.strokeStyle = '#ffb23d'; c.lineWidth = .035; c.beginPath(); c.arc(x, y, .07, .2, Math.PI - .2); c.stroke(); } ci(-.1, -.22, .04, '#fff'); break;
    case 11: c.strokeStyle = '#3a2c45'; c.lineWidth = .1; c.beginPath(); c.arc(0, -.25, .14, 0, TAU); c.stroke(); st([0, -.1, 0, .4], .1, '#3a2c45'); st([0, .36, .18, .36], .09, '#3a2c45'); st([0, .2, .14, .2], .09, '#3a2c45'); st([-.025, -.08, -.025, .36], .025, '#b9a2d8'); ci(0, -.25, .06, '#ff7a2e'); break;
    case 12: st([0, .46, 0, -.1], .07, GD); st([-.2, -.35, -.2, -.12, -.08, .02, .08, .02, .2, -.12, .2, -.35], .07, G); st([0, 0, 0, -.38], .07, G); for (const x of [-.2, 0, .2]) fl([x - .07, -.32, x, -.48, x + .07, -.32], '#fff3b8'); ci(0, .05, .06, '#38b6a4'); break;
    case 13: fl([-.38, .25, -.42, -.2, -.2, 0, 0, -.36, .2, 0, .42, -.2, .38, .25], GD); fl([-.33, .2, -.36, -.1, -.19, .06, 0, -.27, .19, .06, .36, -.1, .33, .2], G); bx(-.38, .2, .76, .13, .04, GD); ci(0, .26, .045, '#e4563f'); ci(-.2, .26, .035, '#38b6a4'); ci(.2, .26, .035, '#38b6a4'); ci(0, -.36, .05, '#8ff4ff'); break;
    case 14: bx(-.28, -.44, .56, .1, .03, GD); bx(-.28, .34, .56, .1, .03, GD); fl([-.2, -.34, .2, -.34, .03, 0, .2, .34, -.2, .34, -.03, 0], '#bff4ea'); fl([-.15, -.3, .15, -.3, .07, -.13, -.07, -.13], G); fl([-.08, .34, .08, .34, 0, .2], G); st([0, -.1, 0, .2], .02, G); break;
  }
}
