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
    case 'amber': c.fillStyle = 'rgba(255,190,60,.3)'; dot(c, 0, 0, .42); c.fillStyle = '#8f4a08'; c.beginPath(); c.ellipse(0, .02, .32, .27, -.4, 0, TAU); c.fill(); c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, .28, .23, -.4, 0, TAU); c.fill(); c.fillStyle = '#ffe08a'; c.beginPath(); c.ellipse(-.03, .06, .17, .1, -.4, 0, TAU); c.fill(); c.strokeStyle = '#6b3206'; c.lineWidth = .035; c.beginPath(); c.arc(.03, .02, .07, 0, 4.6); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(-.1, -.1, .08, .045, -.6, 0, TAU); c.fill(); break;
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
    case 'raider': c.strokeStyle = '#1a1012'; c.lineWidth = .05; c.fillStyle = '#1a1012'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(-.45, s * .1, .04, .12 * Math.abs(Math.sin(t * 14 + s)) + .03, 0, 0, TAU); c.fill(); } poly(c, [-.12, -.2, -.08, -.42, .14, -.42, .16, -.2]); c.fill(); c.fillStyle = '#1a1012'; c.beginPath(); c.ellipse(0, 0, .43, .27, 0, 0, TAU); c.fill(); c.fillStyle = '#b8322c'; c.beginPath(); c.ellipse(0, 0, .39, .23, 0, 0, TAU); c.fill(); c.fillStyle = '#7c1c1f'; c.beginPath(); c.ellipse(0, .03, .38, .2, 0, 0, Math.PI); c.fill(); c.fillStyle = '#d9dfe2'; poly(c, [.33, -.13, .56, 0, .33, .13]); c.fill(); poly(c, [.33, -.13, .56, 0, .33, .13]); c.stroke(); c.fillStyle = '#ffe08a'; dot(c, .13, -.04, .1); c.fillStyle = '#1a1012'; dot(c, .16, -.04, .045); c.fillStyle = '#fff'; dot(c, -.14, -.02, .09); c.fillStyle = '#1a1012'; dot(c, -.175, -.03, .024); dot(c, -.105, -.03, .024); c.fillRect(-.17, .03, .06, .025); break; // tengkorak kecil di lambung
    case 'maw': { const o = mad ? .16 + Math.abs(w) * .06 : .06; c.fillStyle = '#0d1c30'; poly(c, [-.3, 0, -.62, -.32 + w * .06, -.5, 0, -.6, .26 + w * .06]); c.fill(); poly(c, [-.12, -.2, -.02, -.48, .14, -.2]); c.fill(); poly(c, [-.05, .16, -.2, .4, .12, .2]); c.fill(); c.beginPath(); c.ellipse(0, 0, .5, .28, 0, 0, TAU); c.fill(); c.fillStyle = '#2b4668'; c.beginPath(); c.ellipse(0, -.03, .46, .22, 0, 0, TAU); c.fill(); c.fillStyle = '#7fa3c4'; c.beginPath(); c.ellipse(.02, .11, .38, .12, 0, 0, Math.PI); c.fill(); c.fillStyle = '#4d0a16'; poly(c, [.5, -.02 - o * .5, .12, .06, .46, .06 + o]); c.fill(); c.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { const x = .2 + i * .075; poly(c, [x, .04 - o * .12 * i, x + .035, .11, x + .07, .02 - o * .13 * i]); c.fill(); } c.strokeStyle = '#0d1c30'; c.lineWidth = .025; for (const x of [-.12, -.06, 0]) { c.beginPath(); c.moveTo(x, -.08); c.quadraticCurveTo(x - .04, 0, x, .08); c.stroke(); } c.strokeStyle = '#c98a94'; poly(c, [.1, -.2, .26, -.08], false); c.stroke(); c.fillStyle = '#ff3b4e'; dot(c, .22, -.09, .055); c.fillStyle = '#ffe9a0'; dot(c, .23, -.09, .022); break; }
    case 'angler': c.fillStyle = '#132d38'; poly(c, [-.25, 0, -.5, -.22 + w * .05, -.42, .02, -.5, .24 + w * .05]); c.fill(); c.fillStyle = '#1f4a57'; c.beginPath(); c.ellipse(0, .04, .4, .32, 0, 0, TAU); c.fill(); c.fillStyle = '#07161c'; c.beginPath(); c.ellipse(.22, .1, .2, mad ? .22 : .1, 0, 0, TAU); c.fill(); c.fillStyle = '#eafff5'; for (let i = 0; i < 4; i++) { const x = .07 + i * .08; poly(c, [x, .1 - (mad ? .18 : .08), x + .03, .1, x + .06, .1 - (mad ? .18 : .08)]); c.fill(); poly(c, [x, .1 + (mad ? .19 : .09), x + .03, .12, x + .06, .1 + (mad ? .19 : .09)]); c.fill(); } eye(.08, -.14, .07); c.strokeStyle = '#1f4a57'; c.lineWidth = .04; c.beginPath(); c.moveTo(0, -.25); c.quadraticCurveTo(.15, -.6, .45, -.38); c.stroke(); c.fillStyle = col; dot(c, .46, -.34, .09); c.fillStyle = '#fff'; dot(c, .46, -.34, .045); break;
  }
}

/** Paus kecil dan besar; menghadap kanan, panjang sekitar 1 satuan. */
export function whale(c: Ctx, t: number) {
  const w = Math.sin(t * 2.2) * .07; c.fillStyle = '#16384f'; poly(c, [-.4, w * .4, -.68, -.17 + w, -.58, w, -.68, .16 + w]); c.fill(); c.beginPath(); c.moveTo(.5, 0); c.bezierCurveTo(.48, -.26, .02, -.28, -.5, w * .5); c.bezierCurveTo(-.1, .24, .46, .26, .5, 0); c.fill();
  c.fillStyle = '#3b7ea6'; c.beginPath(); c.moveTo(.47, -.01); c.bezierCurveTo(.44, -.22, .02, -.24, -.44, w * .5); c.bezierCurveTo(-.1, .1, .3, .1, .47, -.01); c.fill(); c.fillStyle = '#d9eef2'; c.beginPath(); c.moveTo(.46, .03); c.bezierCurveTo(.3, .12, 0, .12, -.2, .1); c.bezierCurveTo(.05, .22, .42, .2, .46, .03); c.fill();
  c.strokeStyle = '#8fb8c6'; c.lineWidth = .012; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(.36 - i * .1, .11); c.lineTo(.3 - i * .1, .165); c.stroke(); } c.fillStyle = '#16384f'; poly(c, [.1, .1, -.04, .32 + w, .2, .14]); c.fill(); c.fillStyle = '#fff'; dot(c, .33, .02, .028); c.fillStyle = '#0c1c26'; dot(c, .337, .022, .017);
}
/** Kapal karam hanyut, lebar sekitar 5 petak, pusat 0,0. */
export function wreck(c: Ctx, t: number, left: number) {
  c.save(); c.rotate(-.1 + Math.sin(t * .8) * .03); const D = '#2a1a10'; c.lineJoin = 'round'; c.lineWidth = .1; c.strokeStyle = D; c.lineCap = 'round';
  c.strokeStyle = '#4a2f1b'; c.lineWidth = .16; c.beginPath(); c.moveTo(-.5, -.1); c.lineTo(-.3, -1.45); c.moveTo(.9, -.1); c.lineTo(1.05, -.95); c.stroke(); c.fillStyle = 'rgba(232,222,196,.85)'; poly(c, [-.3, -1.35, .55, -1.05, .35, -.8, .5, -.55, -.4, -.5]); c.fill();
  c.strokeStyle = D; c.lineWidth = .1; c.fillStyle = '#8a5a33'; c.beginPath(); c.moveTo(-2.3, -.65); c.quadraticCurveTo(-2, .75, -.9, .85); c.lineTo(1.1, .85); c.quadraticCurveTo(2, .7, 2.4, -.35); c.lineTo(1.5, -.2); c.lineTo(-1.4, -.2); c.closePath(); c.stroke(); c.fill();
  c.strokeStyle = '#5f3b20'; c.lineWidth = .05; for (const y of [.1, .38, .64]) { c.beginPath(); c.moveTo(-1.9 + y * .5, y); c.lineTo(2 - y * .6, y); c.stroke(); } c.fillStyle = '#1c100a'; c.beginPath(); c.ellipse(.5, .3, .62, .34, .1, 0, TAU); c.fill();
  for (let i = 0; i < left; i++) { c.save(); c.translate(.12 + (i % 4) * .26, .42 - Math.floor(i / 4) * .22); c.scale(.42, .42); ore(c, C.TIDE); c.restore(); } for (const x of [-1.35, -.75]) { c.fillStyle = '#1c100a'; dot(c, x, .25, .15); c.strokeStyle = '#d9a441'; c.lineWidth = .05; c.beginPath(); c.arc(x, .25, .15, 0, TAU); c.stroke(); } c.restore();
}

// ---------- Kapal selam ----------
export interface Look { drill: number; oxy: number; hull: number; cargo: number; engine: number; lamp: number; gem?: { col: string; r: number }[] }
export const lookOf = (lv: Record<C.UpKey, number>, gem: { col: string; r: number }[]): Look => ({ ...lv, gem });
export const HULL = ['#ffc933', '#ff9238', '#f2564f', '#38b6a4', '#eef3ee', '#5f86cf'];
const DRILL = [['#c98a4b', '#f2be85'], ['#93a3ad', '#dbe6ea'], ['#5d9fd6', '#c2e6ff'], ['#58e0e6', '#f2ffff'], ['#e04fd0', '#ffc9f8'], ['#8fd44a', '#fff3a0']];
type V3 = [number, number, number];
export const YAW = .38; // sudut istirahat: sedikit serong supaya volume kapal selalu terlihat
/**
 * Kapal selam 3D ringan: tiap bagian punya posisi (maju, bawah, samping), diputar lalu diproyeksikan dan diurutkan menurut kedalaman.
 * yaw 0 = kanan, PI/2 = menghadap layar, PI = kiri. pitch positif = menukik.
 */
/** Titik pasang tiap kapal: badan [f, d, A, B], tangki [f, d, panjang, tebal], peti [f, d, skala], mesin [f, d, s], lampu [pangkal, ujung], moncong bor. */
type P3 = [number, number, number];
interface Rig { body: [number, number, number, number]; tank: [number, number, number, number]; box: P3; jet: P3; lamp: [P3, P3]; nose: [number, number] }
export const RIG: Record<C.ShipId, Rig> = {
  goldfin: { body: [0, 0, .365, .25], tank: [-.21, -.275, .23, .085], box: [-.06, .2, 1], jet: [-.24, .1, .25], lamp: [[.15, -.17, .1], [.24, -.18, .1]], nose: [.3, 0] },
  narwhal: { body: [0, 0, .4, .195], tank: [-.2, -.2, .2, .065], box: [-.07, .16, .85], jet: [-.24, .03, .2], lamp: [[.16, -.13, .08], [.27, -.14, .1]], nose: [.33, 0] },
  hermit: { body: [-.1, -.05, .3, .29], tank: [-.3, -.36, .2, .07], box: [-.12, .23, 1.1], jet: [-.3, -.1, .24], lamp: [[.2, 0, .06], [.27, -.2, .1]], nose: [.32, .08] },
  manta: { body: [0, 0, .36, .155], tank: [-.24, -.15, .2, .06], box: [.02, .15, 1.15], jet: [-.24, .02, .15], lamp: [[.2, .04, .09], [.3, .05, .13]], nose: [.31, 0] },
  lantern: { body: [0, 0, .31, .285], tank: [-.2, -.29, .16, .07], box: [-.04, .25, .9], jet: [-.17, .1, .28], lamp: [[.12, -.2, .13], [.2, -.23, .15]], nose: [.25, .06] },
  octo: { body: [.03, -.03, .28, .27], tank: [-.12, -.31, .18, .07], box: [0, .21, .9], jet: [-.1, .08, .27], lamp: [[.12, -.22, .1], [.22, -.25, .12]], nose: [.27, 0] },
};
/** Warna tiap tingkat, supaya setiap pembelian langsung terlihat. */
const TRIM = ['', '#c3d2d9', '#ff8f7d', '#3fdcc4', '#fff4e2', '#ffd23f'];
const TANK: [number, number, string][] = [[1, .8, '#5cc9e0'], [2, .85, '#5cc9e0'], [2, 1.1, '#4a9bf0'], [3, 1.1, '#3fd6c2'], [3, 1.25, '#8bf07a'], [4, 1.3, '#ffd86b']];
const BOX = ['#a87848', '#d2934c', '#d1495b', '#3f86c4', '#9250cf', '#ffd23f'];
const JET = ['', '#c08a3a', '#8fa9b6', '#e6f1f5', '#ff7a3d', '#8a6bff'];
const LAMP = ['#ffd98a', '#fff6c8', '#8dffc0', '#bff4ff', '#dfa8ff', '#ffffff'];
export function sub(c: Ctx, l: Look, t: number, drilling: number, fever: boolean, yaw = YAW, pitch = 0, ship: C.ShipId = 'goldfin', mark = 1, tuck = 0) {
  const rig = RIG[ship], gold = ship === 'goldfin', h = gold ? HULL[l.hull] : C.shipOf(ship).col, D = shade(h, -.38), cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cam = ship === 'manta' ? .62 : .2, ct = Math.cos(cam), st = Math.sin(cam); // sayap Manta dilihat lebih dari atas
  // Arah vektor -> ruang kamera (x kanan, y bawah, z ke pemain), kamera sedikit dari atas
  const dir = (f: number, d: number, s: number): V3 => { const x = f * cp - d * sp, y = f * sp + d * cp, X = x * cy - s * sy, Z = x * sy + s * cy; return [X, y * ct + Z * st, Z * ct - y * st]; };
  const pt = (f: number, d: number, s: number): V3 => { const v = dir(f, d, s), k = 1 + v[2] * .32; return [v[0] * k, v[1] * k, v[2]]; };
  const F = dir(1, 0, 0), lit = (n: V3) => Math.max(0, -n[0] * .35 - n[1] * .72 + n[2] * .6);
  const tone = (col: string, n: V3, bias = 0) => { const k = lit(n); return shade(col, (k < .5 ? (k - .5) * .85 : (k - .5) * .5) + bias); };
  const path = (p: V3[]) => { c.beginPath(); p.forEach((v, i) => i ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1])); };
  const face = (p: V3[], col: string) => { path(p); c.closePath(); c.fillStyle = c.strokeStyle = col; c.lineWidth = .008; c.fill(); c.stroke(); };
  const tube = (a: V3, b: V3, w: number, col: string) => { for (const [lw, k, o] of [[w + .035, shade(col, -.55), 0], [w, col, 0], [w * .3, shade(col, .55), -w * .2]] as [number, string, number][]) { c.strokeStyle = k; c.lineWidth = lw; c.beginPath(); c.moveTo(a[0] + o * .4, a[1] + o); c.lineTo(b[0] + o * .4, b[1] + o + .0001); c.stroke(); } };
  const ring = (f: number, r: number, i: number, n: number, off = 0, d0 = 0) => { const a = i / n * TAU + off; return pt(f, d0 + Math.cos(a) * r, Math.sin(a) * r); };
  const parts: [number, () => void][] = [], add = (z: number, fn: () => void) => parts.push([z, fn]);
  c.lineCap = c.lineJoin = 'round';

  c.save(); { const z = { goldfin: 1, narwhal: .9, hermit: .94, manta: .95, lantern: .95, octo: .88 }[ship]; c.scale(z, z); }
  // ---------- Komponen bersama ----------
  /** Badan elipsoid berpusat di (f0, d0) dengan cahaya dari kiri atas dan sabuk melingkar di sisi yang menghadap pemain. */
  const body = (A: number, B: number, col: string, belts: number[], beltCol: string, f0 = 0, d0 = 0, belly = '', z = 0) => add(z || dir(f0, d0, 0)[2], () => {
    const o = pt(f0, d0, 0), p = Math.min(1, Math.hypot(F[0], F[1])), len = Math.sqrt(A * A * p * p + B * B * (1 - p * p)), ang = Math.atan2(F[1], F[0]); c.save(); c.translate(o[0], o[1]);
    c.fillStyle = shade(col, -.6); c.beginPath(); c.ellipse(0, 0, len + .02, B + .02, ang, 0, TAU); c.fill();
    const k = B / .25, g = c.createRadialGradient(-.09 * k, -.13 * k, .01, -.02, -.02, .4 * Math.max(k, A / .365)); g.addColorStop(0, shade(col, .6)); g.addColorStop(.25, shade(col, .12)); g.addColorStop(.6, col); g.addColorStop(1, shade(col, -.55));
    c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, len, B, ang, 0, TAU); c.fill();
    if (belly) { const v = dir(0, 1, 0); c.save(); c.clip(); c.fillStyle = belly; c.beginPath(); c.ellipse(v[0] * B * .95, v[1] * B * .95 + .02, len * 1.05, B * .72, ang, 0, TAU); c.fill(); c.restore(); }
    for (const f of belts) {
      const q = Math.sqrt(1 - (f / A) ** 2), n = 28; c.strokeStyle = beltCol; c.lineWidth = .028; c.beginPath(); let on = false;
      for (let i = 0; i <= n; i++) { const a = i / n * TAU, m = dir(f / A / A, Math.cos(a) * q / B, Math.sin(a) * q / B); if (m[2] <= 0) { on = false; continue; } const v = dir(f, Math.cos(a) * B * q, Math.sin(a) * B * q); on ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1]); on = true; } c.stroke();
    } c.restore();
  });
  /** Jendela di kedua sisi, penyelam ikut berputar bersama kapal. */
  const windows = (f0: number, d0: number, s0: number, r = 1, z = 0) => { for (const s of [-1, 1]) {
    const n = dir(0, 0, s); if (n[2] < .06) continue;
    add(.12 + n[2] * .1 + z, () => {
      const o = pt(f0, d0, s * s0), dn = dir(0, 1, 0); c.save(); c.transform(F[0] * r, F[1] * r, dn[0] * r, dn[1] * r, o[0], o[1]);
      c.fillStyle = '#22363f'; dot(c, 0, 0, .165); c.fillStyle = shade(h, .45); dot(c, 0, 0, .148); c.fillStyle = '#22363f'; dot(c, 0, 0, .132); c.fillStyle = '#8fe6f5'; dot(c, 0, 0, .122);
      c.beginPath(); c.arc(0, 0, .122, 0, TAU); c.clip(); c.fillStyle = '#e4563f'; rr(c, -.1, .075, .2, .1, .05); c.fill(); c.fillStyle = '#ffd9b3'; dot(c, .01, .02, .078); c.fillStyle = '#6a3a20'; c.beginPath(); c.arc(0, .002, .083, Math.PI, 0); c.fill();
      c.fillStyle = '#20323a'; if (t % 3.4 > .12) { dot(c, .022, .032, .014); dot(c, .064, .032, .014); } else { c.fillRect(.01, .03, .028, .01); c.fillRect(.05, .03, .028, .01); }
      c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(-.045, -.062, .042, .02, -.6, 0, TAU); c.fill(); c.restore();
    });
  } };
  /** Lembaran tipis (sirip, sayap, capit): bergaris luar dan diterangi dari dua sisi. */
  const fin = (p: [number, number, number][], n0: V3, col: string, z = 0) => { const m = p.reduce((a, v) => a + dir(...v)[2], 0) / p.length; add(m + z, () => { const n = dir(...n0), k = n[2] < 0 ? [-n[0], -n[1], -n[2]] as V3 : n, q = p.map(v => pt(...v)); c.strokeStyle = shade(col, -.6); c.lineWidth = .045; path(q); c.closePath(); c.stroke(); face(q, tone(col, k, -.12)); }); };
  /** Selang lentur (tentakel, ekor, kaki) yang menipis ke ujung. */
  const pipe = (p: [number, number, number][], w: number, col: string, z = 0) => add(p.reduce((a, v) => a + dir(...v)[2], 0) / p.length + z, () => {
    const q = p.map(v => pt(...v)), n = q.length, pts: V3[] = [];
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < 5; j++) { const u = j / 5, A = q[Math.max(0, i - 1)], B = q[i], D2 = q[i + 1], E = q[Math.min(n - 1, i + 2)], h2 = (k: number) => .5 * (2 * B[k] + (D2[k] - A[k]) * u + (2 * A[k] - 5 * B[k] + 4 * D2[k] - E[k]) * u * u + (3 * B[k] - A[k] - 3 * D2[k] + E[k]) * u * u * u); pts.push([h2(0), h2(1), 0]); } pts.push(q[n - 1]);
    const draw = (k: number, pad: number, o: number, cl: string) => { c.strokeStyle = cl; for (let i = 1; i < pts.length; i++) { c.lineWidth = w * k * (1 - i / pts.length * .45) + pad; c.beginPath(); c.moveTo(pts[i - 1][0], pts[i - 1][1] + o); c.lineTo(pts[i][0], pts[i][1] + o); c.stroke(); } };
    draw(1, .036, 0, shade(col, -.58)); draw(1, 0, 0, col); draw(.3, 0, -w * .2, shade(col, .5));
  });
  const propeller = (f0: number, r0: number) => add(dir(f0, 0, 0)[2], () => {
    tube(pt(f0 + .13, 0, 0), pt(f0 + .01, 0, 0), .06, '#5b7380'); const col = l.engine >= 4 ? '#ff7a3d' : l.engine >= 2 ? '#cfe3ea' : '#e9b04a', r = r0 + l.engine * .013, n = l.engine >= 3 ? 4 : 3;
    for (let i = 0; i < n; i++) { const a = t * 16 + i / n * TAU, w = .3; face([pt(f0, 0, 0), pt(f0 + .015, Math.cos(a - w) * r, Math.sin(a - w) * r), pt(f0 - .015, Math.cos(a + w) * r, Math.sin(a + w) * r)], shade(col, i % 2 ? -.18 : .1)); }
    if (l.engine >= 3) { path(Array.from({ length: 21 }, (_, i) => ring(f0, r + .025, i, 20))); c.strokeStyle = '#334a55'; c.lineWidth = .035; c.stroke(); }
  });
  const lampAt = (a: P3, b: P3, col = '#4b626e') => add(dir(...b)[2] + .01, () => {
    const p = pt(...b), L = l.lamp, k = LAMP[L], R = .036 + L * .008; tube(pt(...a), p, .055 + L * .005, L >= 5 ? '#ffd23f' : L >= 3 ? '#e6f1f5' : col); if (F[2] <= -.3) return;
    if (L) { const H = .07 + L * .035 + Math.sin(t * 5) * .004, g = c.createRadialGradient(p[0], p[1], .01, p[0], p[1], H); g.addColorStop(0, rgba(k, .75)); g.addColorStop(1, rgba(k, 0)); c.fillStyle = g; dot(c, p[0], p[1], H); }
    if (L >= 3) { const e = pt(b[0] + .3 + L * .05, b[1] + .02, b[2]), u = pt(b[0] + .3 + L * .05, b[1] - .16, b[2]), g = c.createLinearGradient(p[0], p[1], e[0], e[1]); g.addColorStop(0, rgba(k, .4)); g.addColorStop(1, rgba(k, 0)); c.fillStyle = g; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(u[0], u[1]); const v = pt(b[0] + .3 + L * .05, b[1] + .18, b[2]); c.lineTo(v[0], v[1]); c.fill(); }
    c.fillStyle = '#22363f'; dot(c, p[0], p[1], R + .014); c.fillStyle = k; dot(c, p[0], p[1], R);
  });
  /** Mata bor: kerucut bersegi dengan ulir berputar. Warna mengikuti tingkat bor. */
  const bit = (f1: number, kl = 1, kh = 1, d0 = 0) => add(dir(f1 + .12, d0, 0)[2], () => {
    const [a, b] = fever ? ['#ffb52e', '#fffbd0'] : DRILL[l.drill], bl = (.23 + l.drill * .016) * kl, bh = (.145 + l.drill * .012 + (l.drill === 5 ? .04 : 0)) * kh, f0 = f1 + (drilling > 0 ? Math.sin(t * 70) * .012 : 0), n = 16, spin = t * (drilling > 0 ? 26 : 5), rows = kl > 1.5 ? 8 : 5;
    const col = (i: number, j: number) => { const an = (i + .5) / n * TAU, m = dir(bh / bl * .8, Math.cos(an), Math.sin(an)), u = ((an * 2 + spin + j * 1.6) % TAU + TAU) % TAU; return [m, tone(u < TAU * .42 ? b : a, m)] as [V3, string]; };
    const hull = [...Array.from({ length: n }, (_, i) => ring(f0, bh, i, n, 0, d0)), pt(f0 + bl, d0, 0)]; c.strokeStyle = '#22363f'; c.lineWidth = .045; path(hull.slice(0, n)); c.closePath(); c.stroke(); for (let i = 0; i < n; i += 2) { path([hull[i], hull[n]]); c.stroke(); }
    if (l.drill >= 4 || fever) { const m = pt(f0 + bl * .55, d0, 0), g = c.createRadialGradient(m[0], m[1], .02, m[0], m[1], .34); g.addColorStop(0, rgba(a, .55)); g.addColorStop(1, rgba(a, 0)); c.fillStyle = g; dot(c, m[0], m[1], .34); }
    if (F[2] < 0) { path(hull.slice(0, n)); c.closePath(); c.fillStyle = '#22363f'; c.fill(); }
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const [m, k] = col(i, j); if (m[2] <= 0) continue; const r0 = bh * (1 - j / rows), r1 = bh * (1 - (j + 1) / rows); face([ring(f0 + bl * j / rows, r0, i, n, 0, d0), ring(f0 + bl * j / rows, r0, i + 1, n, 0, d0), ring(f0 + bl * (j + 1) / rows, r1, i + 1, n, 0, d0), ring(f0 + bl * (j + 1) / rows, r1, i, n, 0, d0)], k); }
    if (l.drill >= 2) { path(Array.from({ length: n + 1 }, (_, i) => ring(f0 - .005, bh + .012, i, n, 0, d0))); c.strokeStyle = l.drill >= 4 ? '#ffd23f' : '#e6f1f5'; c.lineWidth = .02 + l.drill * .004; c.stroke(); }
  });
  const tanks = (f0: number, d0: number, len: number, w = .085) => {
    const [nt, k, col] = TANK[l.oxy], L = len * k; for (let i = 0; i < nt; i++) { const s = (i - (nt - 1) / 2) * w * 1.35, d = d0 + Math.abs(s) * .25, a = f0 + (len - L) / 2; add(dir(a + L / 2, d, s)[2] + .02, () => { tube(pt(a, d, s), pt(a + L, d, s), w, col); if (l.oxy >= 2) { const u = pt(a + L * .5, d, s), v = pt(a + L * .5 + .012, d, s); c.lineCap = 'butt'; c.strokeStyle = '#f4fbff'; c.lineWidth = w; c.beginPath(); c.moveTo(u[0] - (v[0] - u[0]), u[1] - (v[1] - u[1])); c.lineTo(v[0], v[1]); c.stroke(); c.lineCap = 'round'; } }); }
    if (l.oxy >= 4) add(dir(f0, d0 - .08, 0)[2] + .05, () => { const p = pt(f0 + len * .1, d0 - w, 0), R = l.oxy === 5 ? .06 : .04, k2 = l.oxy === 5 ? '#ff6f91' : '#d8ffd0', g = c.createRadialGradient(p[0], p[1], .01, p[0], p[1], R * 2.6); g.addColorStop(0, rgba(k2, .8)); g.addColorStop(1, rgba(k2, 0)); c.fillStyle = g; dot(c, p[0], p[1], R * (2.4 + Math.sin(t * 4) * .2)); c.fillStyle = '#22363f'; dot(c, p[0], p[1], R + .012); c.fillStyle = k2; dot(c, p[0], p[1], R); c.fillStyle = '#fff'; dot(c, p[0] - R * .3, p[1] - R * .3, R * .3); });
  };
  /** Titik di kulit badan: `a` sudut dari puncak, `k` jarak dari kulit. */
  const skin = (f: number, a: number, k = 1): P3 => { const [f0, d0, A, B] = rig.body, q = B * Math.sqrt(Math.max(0, 1 - (f / A) ** 2)) * k; return [f0 + f, d0 - Math.cos(a) * q, Math.sin(a) * q]; };
  const patch = (f1: number, f2: number, a1: number, a2: number, col: string) => { const n = dir((f1 + f2) / 2 / rig.body[2], -Math.cos((a1 + a2) / 2), Math.sin((a1 + a2) / 2)); if (n[2] < .05) return; add(.1 + n[2] * .1, () => { const q: V3[] = [], N = 5; for (let i = 0; i <= N; i++) q.push(pt(...skin(f1, a1 + (a2 - a1) * i / N, 1.05))); for (let i = N; i >= 0; i--) q.push(pt(...skin(f2, a1 + (a2 - a1) * i / N, 1.05))); path(q); c.closePath(); c.strokeStyle = shade(col, -.6); c.lineWidth = .03; c.stroke(); face(q, tone(col, n)); for (const f of [f1, f2]) { const v = pt(...skin(f * .8 + (f1 + f2) * .1, (a1 + a2) / 2, 1.06)); c.fillStyle = shade(col, -.45); dot(c, v[0], v[1], .012); } }); };
  /** Kit upgrade yang sama untuk semua kapal: pelat lambung, peti kargo, mesin samping, dan permata modul. */
  const kit = () => {
    const A = rig.body[2], H = l.hull;
    for (const s of [-1, 1]) {
      if (H >= 1) patch(-A * .62, -A * .42, s * 1.0, s * 2.1, TRIM[H]);
      if (H >= 3) patch(A * .5, A * .7, s * .75, s * 2.3, TRIM[H]);
      if (H >= 4) patch(-A * .36, -A * .1, s * 2.0, s * 2.6, TRIM[H]);
      if (H >= 5) patch(-A * .36, A * .4, s * .35, s * .62, TRIM[H]);
      if (H >= 2) for (let i = 0; i < (H >= 4 ? 4 : 3); i++) { const f = A * (-.45 + i * .3), u = skin(f, s * .8, 1.32); add(dir(...u)[2] + .02, () => { const q = [pt(...skin(f - .035, s * .8, .98)), pt(...u), pt(...skin(f + .035, s * .8, .98))]; path(q); c.closePath(); c.strokeStyle = '#3a2a2a'; c.lineWidth = .03; c.stroke(); face(q, TRIM[H]); }); }
    }
    { // peti kargo
      const [m, y0, z] = rig.box, g = l.cargo, L = (.1 + g * .02) * z, y1 = y0 + (.075 + g * .017) * z, W2 = (.075 + g * .012) * z, col = BOX[g];
      add(dir(m, y1, 0)[2] - .02, () => {
        const P = (f: number, d: number, s: number) => pt(m + f * L, d ? y1 : y0, s * W2), box: [V3, V3[]][] = [[[1, 0, 0], [P(1, 0, -1), P(1, 0, 1), P(1, 1, 1), P(1, 1, -1)]], [[-1, 0, 0], [P(-1, 0, -1), P(-1, 0, 1), P(-1, 1, 1), P(-1, 1, -1)]], [[0, 0, 1], [P(-1, 0, 1), P(1, 0, 1), P(1, 1, 1), P(-1, 1, 1)]], [[0, 0, -1], [P(-1, 0, -1), P(1, 0, -1), P(1, 1, -1), P(-1, 1, -1)]], [[0, 1, 0], [P(-1, 1, -1), P(1, 1, -1), P(1, 1, 1), P(-1, 1, 1)]], [[0, -1, 0], [P(-1, 0, -1), P(1, 0, -1), P(1, 0, 1), P(-1, 0, 1)]]];
        const vis = box.map(([n, p]) => [dir(...n), p, n] as [V3, V3[], V3]).filter(([n]) => n[2] > 0); for (const [, p] of vis) { path(p); c.closePath(); c.strokeStyle = '#3f2412'; c.lineWidth = .04; c.stroke(); } for (const [n, p] of vis) face(p, tone(col, n));
        for (const s of [-1, 1]) if (dir(0, 0, s)[2] > .1) { const at = (f: number, d: number) => pt(m + f * L, y0 + (y1 - y0) * d, s * W2 * 1.02), ln = (cl: string, w: number, ...q: V3[]) => { path(q); c.strokeStyle = cl; c.lineWidth = w; c.stroke(); };
          if (g === 1) ln(shade(col, -.4), .014, at(-.95, .5), at(.95, .5)); if (g === 2) { ln('#f4fbff', .03, at(-.35, .3), at(-.35, .7), at(.35, .7), at(.35, .3)); } if (g >= 3) for (const f of [-.62, .62]) ln(g === 5 ? '#fff6c8' : '#e6f1f5', .022, at(f, .05), at(f, .95));
          if (g >= 4) face([at(-.3, .5), at(0, .15), at(.3, .5), at(0, .88)], g === 5 ? '#ff5f8a' : '#7df0ff'); }
      });
    }
    if (l.engine) for (const s of [-1, 1]) { // mesin samping dan semburannya
      const [f, d, s0] = rig.jet, e = l.engine, w = .05 + e * .009, L = .12 + e * .014, col = JET[e], z = dir(f - L / 2, d, s * s0)[2];
      if (e >= 3) add(z - .015, () => { const n = (e === 5 ? .4 : e === 4 ? .3 : .2) * (1 + Math.sin(t * 30 + s) * .12), hot = ['#cfffff', '#ffcf6b', '#b9a2ff'][e - 3], a = pt(f - L, d - w * .55, s * s0), b = pt(f - L, d + w * .55, s * s0), q = pt(f - L - n, d, s * s0), o = pt(f - L, d, s * s0), g = c.createLinearGradient(o[0], o[1], q[0], q[1]); g.addColorStop(0, '#ffffff'); g.addColorStop(.3, rgba(hot, .95)); g.addColorStop(1, rgba(hot, 0)); c.fillStyle = g; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo((a[0] + q[0]) / 2, (a[1] + q[1]) / 2, q[0], q[1]); c.lineTo(b[0], b[1]); c.fill(); });
      add(z + .01, () => { tube(pt(f, d, s * s0), pt(f - L, d, s * s0), w, col); if (e >= 2) { const a = pt(f - L * .85, d, s * s0), b = pt(f - L, d, s * s0); tube(a, b, w * 1.25, shade2(col, -.35)); } });
      if (e === 2 || e >= 4) fin([[f - .01, d - w * .4, s * s0], [f - L, d - w * 2.1, s * s0 * 1.08], [f - L * .9, d - w * .4, s * s0]], [0, 0, 1], col, .02);
    }
    (l.gem ?? []).forEach((g, i) => { for (const s of [-1, 1]) { const f = A * (.42 - i * .21), a = s * 2.02, n = dir(f / A, -Math.cos(a), Math.sin(a)); if (n[2] > .08) add(.2 + n[2] * .1, () => { const R = .024 + g.r * .006, p = pt(...skin(f, a, 1.07)); if (g.r >= 3) { const h2 = c.createRadialGradient(p[0], p[1], .01, p[0], p[1], .085); h2.addColorStop(0, rgba(g.col, .9)); h2.addColorStop(1, rgba(g.col, 0)); c.fillStyle = h2; dot(c, p[0], p[1], .085); } for (const [q, k] of [[R + .014, '#1b2f38'], [R, g.col], [R * .42, '#ffffff']] as [number, string][]) { c.fillStyle = k; c.beginPath(); c.moveTo(p[0], p[1] - q); c.lineTo(p[0] + q, p[1]); c.lineTo(p[0], p[1] + q); c.lineTo(p[0] - q, p[1]); c.fill(); } }); } });
  };
  const wave = (sp0: number, o = 0) => Math.sin(t * sp0 + o);
  const trim = l.hull ? TRIM[l.hull] : D;
  if (mark >= 3) { const g = c.createRadialGradient(0, 0, .2, 0, 0, .72 + wave(3) * .03); g.addColorStop(0, rgba(shade2(h, .4), .55)); g.addColorStop(1, rgba(h, 0)); c.fillStyle = g; dot(c, 0, 0, .78); }

  if (gold) {
    body(.365, .25, h, l.hull >= 3 ? [-.24, -.15, .22] : [-.2, .22], trim); windows(.07, -.025, .225);
    // Sirip ekor di empat sisi
    for (const [d, s] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) add(dir(-.3, d * .22, s * .22)[2], () => { const n = dir(0, s, d), k = n[2] < 0 ? [-n[0], -n[1], -n[2]] as V3 : n, p = [pt(-.17, d * .19, s * .19), pt(-.42, d * .3, s * .3), pt(-.36, d * .05, s * .05)]; c.strokeStyle = shade(h, -.6); c.lineWidth = .045; path(p); c.closePath(); c.stroke(); face(p, tone(h, k, -.22)); });
    propeller(-.46, .17);
    bit(.3);
  }
  if (ship === 'narwhal') {
    const w = wave(5) * .07;
    body(.4, .195, h, l.hull >= 3 ? [-.27, -.2, .26] : [-.24, .26], trim, 0, 0, '#e6f5ff'); windows(.1, -.025, .175, .82);
    fin([[-.33, -.03, 0], [-.6, -.25, w], [-.52, 0, w * .8], [-.61, .23, w], [-.33, .04, 0]], [0, 0, 1], shade2(h, -.2)); // ekor
    fin([[.0, -.17, 0], [-.26, -.36, 0], [-.21, -.13, 0]], [0, 0, 1], shade2(h, -.15));
    for (const s of [-1, 1]) fin([[.08, .1, s * .15], [-.17, .22 + w * .5, s * .38], [-.1, .1, s * .15]], [0, 1, 0], shade2(h, -.15));
    bit(.33, 2, .56);
  }
  if (ship === 'hermit') {
    const q = tuck * .2, col = '#f39a5f', B = .29;
    body(.24, .15, col, [], '', .16 - q, .09, '', -.02);
    body(.3, B, h, l.hull >= 3 ? [-.17, -.02, .13] : [-.1, .1], trim, -.1, -.05, '', .01);
    for (const [f, a] of [[-.27, -.5], [-.27, .5], [-.1, 0], [.05, -.55], [.05, .55]]) { const u = Math.cos(a), v = Math.sin(a), r = B * Math.sqrt(1 - ((f + .1) / .3) ** 2) * .92; add(dir(f, -u * r, v * r)[2] + .06, () => { const p = [pt(f - .06, -.05 - u * r, v * r), pt(f - .03, -.05 - u * (r + .16), v * (r + .16)), pt(f + .06, -.05 - u * r, v * r)]; path(p); c.closePath(); c.strokeStyle = '#6b2a1c'; c.lineWidth = .04; c.stroke(); face(p, l.hull >= 2 ? trim : '#ffd9a6'); }); }
    windows(-.03, -.06, .27, .95);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const f = -.24 + i * .13, m = wave(7, i * 2 + s) * .03 * (1 - tuck); pipe([[f, .17, s * .13], [f - .03 + m, .29 - q * .5, s * .27], [f + m, .37 - q, s * .25]], .05, col); }
    for (const s of [-1, 1]) { // capit
      const o = .05 + (wave(4, s) + 1) * .025 * (1 - tuck), f = .4 - q * 1.6, z = s * .25; pipe([[.18 - q, .14, s * .13], [.3 - q, .22, z], [f, .17, z]], .06, col);
      fin([[f - .03, .17, z], [f + .02, .06 - o, z], [f + .2, .1 - o, z], [f + .09, .145 - o * .4, z]], [0, 0, 1], '#ff9468', .02); fin([[f - .03, .18, z], [f + .02, .27 + o, z], [f + .17, .24 + o, z], [f + .08, .2 + o * .4, z]], [0, 0, 1], '#ff9468', .02);
    }
 bit(.32 - q, .85, .8, .08);
  }
  if (ship === 'manta') {
    const w = wave(drilling ? 5 : 3.2) * .1, y = (k: number) => -.02 - k * .05 + w * k * k * 1.5;
    for (const s of [-1, 1]) { fin([[.24, -.02, s * .08], [.06, y(.6), s * .36], [-.2, y(1), s * .64], [-.24, y(.55), s * .34], [-.3, 0, s * .06]], [0, 1, 0], shade2(h, s * .0 - .06), -.02); fin([[.2, 0, s * .1], [.36, -.06, s * .19], [.3, 0, s * .08]], [0, 1, 0], shade2(h, .1)); add(dir(-.1, y(.7), s * .4)[2] + .05, () => { const a = pt(.02, y(.5) - .015, s * .3), b = pt(-.17, y(.95) - .015, s * .57); c.strokeStyle = trim === D ? '#bdf2ff' : trim; c.lineWidth = .025; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }); }
    pipe([[-.3, 0, 0], [-.48, .02 + w * .3, wave(3) * .04], [-.64, w * .8, wave(3, .6) * .09], [-.82, .02 - w * .4, wave(3, 1.3) * .15]], .055, shade2(h, -.1));
    body(.36, .155, h, l.hull >= 3 ? [-.24, -.16, .24] : [-.2, .24], trim, 0, 0, '#eae6ff'); windows(.1, -.075, .07, .8, .2); bit(.31, 1, .72);
  }
  if (ship === 'lantern') {
    const w = wave(4) * .05, b = wave(2.4) * .02, tip: [number, number, number] = [.4, -.4 + b, 0];
    propeller(-.45, .14); fin([[-.24, -.06, 0], [-.44, -.27, w], [-.38, 0, w * .6], [-.44, .26, w], [-.24, .06, 0]], [0, 0, 1], shade2(h, -.15));
    body(.31, .285, h, l.hull >= 3 ? [-.2, -.12] : [-.17], trim, 0, 0, 'rgba(255,190,225,.35)'); windows(.02, -.05, .26, 1.02);
    for (const s of [-1, 1]) fin([[-.02, .12, s * .24], [-.2, .26 + w, s * .4], [-.16, .1, s * .24]], [0, .6, .6], shade2(h, .05));
    bit(.25, 1.1, .85, .06); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, u = Math.cos(a), v = Math.sin(a); add(dir(.3, .06 + u * .19, v * .19)[2] + .04, () => { const p = [pt(.21, .06 + Math.cos(a - .24) * .2, Math.sin(a - .24) * .2), pt(.35, .06 + u * .15, v * .15), pt(.21, .06 + Math.cos(a + .24) * .2, Math.sin(a + .24) * .2)]; path(p); c.closePath(); c.strokeStyle = '#3a1740'; c.lineWidth = .03; c.stroke(); face(p, '#fff7e2'); }); }
    pipe([[.0, -.26, 0], [.1, -.44, 0], [.27, -.5 + b * .5, 0], tip], .045, '#c879bf');
    add(dir(...tip)[2] + .1, () => { const p = pt(...tip), R = .2 + l.lamp * .02 + tuck * .4 + wave(6) * .012, g = c.createRadialGradient(p[0], p[1], .01, p[0], p[1], R); g.addColorStop(0, 'rgba(255,240,150,.9)'); g.addColorStop(1, 'rgba(255,220,90,0)'); c.fillStyle = g; dot(c, p[0], p[1], R); c.fillStyle = '#4a2a10'; dot(c, p[0], p[1], .078); c.fillStyle = '#ffe45c'; dot(c, p[0], p[1], .06); c.fillStyle = '#fff'; dot(c, p[0] - .018, p[1] - .02, .024); });
  }
  if (ship === 'octo') {
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .5, u = Math.cos(a), v = Math.sin(a), w = wave(4, i * 1.3) * .06, m = wave(4, i * 1.3 + 1.2) * .07; pipe([[-.12, u * .15, v * .15], [-.3, u * .23 + w, v * .23], [-.47, u * .2 - w, v * .2 + m], [-.62, u * .26 + m, v * .26]], .085, shade2(h, i % 2 ? -.14 : 0)); }
    body(.28, .27, h, l.hull >= 3 ? [-.08, .17, .22] : [.18], trim === D ? '#ffd23f' : trim, .03, -.03);
    for (const [f, u, s, r] of [[-.12, -.6, .5, .035], [-.05, -.9, -.2, .028], [-.15, -.3, -.75, .032], [-.02, -.85, .4, .022], [-.14, .3, .8, .028]]) { const n = dir(f / .1, u, s); if (n[2] > .1) add(.05, () => { const p = pt(.03 + f, -.03 + u * .25, s * .25); c.fillStyle = shade(h, -.28); dot(c, p[0], p[1], r); }); }
    windows(.07, -.05, .245, 1); bit(.27, 1, .95);
  }
  { const q = ship === 'hermit' ? tuck * .2 : 0, [a, b] = rig.lamp; tanks(...rig.tank); kit(); for (const s of [-1, 1]) lampAt([a[0] - q, a[1], s * a[2]], [b[0] - q, b[1] + q, s * b[2]], ship === 'hermit' ? '#f39a5f' : undefined); if (l.lamp >= 3 && ship !== 'manta') lampAt([a[0] - .04 - q, a[1] - .03, 0], [b[0] - .02 - q, b[1] - .07 + q, 0]); }
  // Tanda evolusi: Mark II berjambul emas, Mark III bermahkota tiga
  if (mark >= 2) for (const f of mark >= 3 ? [-.16, -.04, .08] : [-.04]) { const y = { goldfin: -.23, narwhal: -.18, hermit: -.33, manta: -.14, lantern: -.27, octo: -.28 }[ship], k = f === -.04 ? 1 : .7; fin([[f - .06, y, 0], [f - .07, y - .15 * k, 0], [f + .06, y, 0]], [0, 0, 1], '#ffd23f', .05); }
  parts.sort((a, b) => a[0] - b[0]); for (const p of parts) p[1](); c.restore();
}
/** Seperti `shade`, tetapi hasilnya tetap heksadesimal supaya bisa diwarnai lagi. */
function shade2(hex: string, a: number) { const n = parseInt(hex.slice(1), 16), f = (v: number) => Math.round(a < 0 ? v * (1 + a) : v + (255 - v) * a); return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(v => f(v).toString(16).padStart(2, '0')).join(''); }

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
