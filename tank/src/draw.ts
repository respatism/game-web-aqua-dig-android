// Sprite prosedural. Semua digambar menghadap kanan di sekitar (0,0).
import { ALIENS, COINS, FOOD, MORPHS, PETS, type Al, type Buff, type PetId, type Sp } from './config';
type C = CanvasRenderingContext2D;
const { sin, cos, PI, min, max, abs } = Math, TAU = PI * 2;

const mixes = new Map<string, string>();
const hex = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
/** Campur dua warna #rrggbb; hasilnya disimpan supaya murah per frame. */
export function mix(a: string, b: string, t: number): string {
  const k = a + b + t; let r = mixes.get(k); if (!r) { const x = hex(a), y = hex(b); r = '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); mixes.set(k, r); } return r;
}
const dot = (c: C, x: number, y: number, r: number, f: string) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const oval = (c: C, x: number, y: number, rx: number, ry: number, f: string, a = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fill(); };
const blob = (c: C, f: string, p: number[], close = true) => { c.fillStyle = f; c.beginPath(); trace(c, p); if (close) c.closePath(); c.fill(); };
/** p = x,y lalu kelompok 6 angka bezier. */
function trace(c: C, p: number[]) { c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 6) c.bezierCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4], p[i + 5]); }
export function star(c: C, x: number, y: number, r: number, f: string, n = 4, inner = .35) { c.fillStyle = f; c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * PI / n - PI / 2, q = i % 2 ? r * inner : r; c.lineTo(x + cos(a) * q, y + sin(a) * q); } c.closePath(); c.fill(); }
export function heart(c: C, x: number, y: number, r: number, f: string) { c.fillStyle = f; c.beginPath(); c.moveTo(x, y + r * .9); c.bezierCurveTo(x - r * 1.5, y - r * .2, x - r * .7, y - r * 1.2, x, y - r * .35); c.bezierCurveTo(x + r * .7, y - r * 1.2, x + r * 1.5, y - r * .2, x, y + r * .9); c.fill(); }

/* ---------- Ikan ---------- */
const PAL: Record<Sp, { b: string; f: string; a: string }> = {
  gupi: { b: '#ff9a3c', f: '#ffd45e', a: '#fff3d6' }, pufo: { b: '#ffd85a', f: '#ff9f6b', a: '#fff8e2' }, fang: { b: '#5a7fb0', f: '#e8564f', a: '#dfeaf5' }, angel: { b: '#f7f1ff', f: '#b58cff', a: '#51338c' }, ray: { b: '#8fe6f0', f: '#c6f7ff', a: '#ff9be0' },
};
const BODY: Record<Sp, number[]> = {
  gupi: [.95, .04, .8, -.68, -.15, -.78, -.72, -.08, -.15, .72, .75, .7, .95, .04],
  pufo: [.92, .02, .85, -.8, -.6, -.95, -.78, .02, -.6, .95, .85, .85, .92, .02],
  fang: [1.02, -.02, .75, -.52, -.1, -.6, -.82, -.06, -.2, .5, .6, .56, 1.02, -.02],
  angel: [.82, .06, .55, -.6, -.2, -.85, -.62, -.04, -.2, .85, .5, .66, .82, .06],
  ray: [.95, 0, .7, -.34, .1, -.42, -.7, 0, .1, .42, .7, .34, .95, 0],
};
export interface Look { hungry?: number; hurt?: boolean; panic?: boolean; happy?: boolean; eat?: boolean; puff?: number; swim?: number }
export function fish(c: C, sp: Sp, m: number, st: number, s: number, t: number, o: Look = {}) {
  const M = MORPHS[m], P = PAL[sp], sick = o.hungry ? o.hungry * .33 : 0, tone = (x: string) => { let q = x; if (sick) q = mix(q, '#8fa070', sick); if (o.hurt) q = mix(q, '#ff3b3b', .5); return q; };
  const b = tone(M.b ?? P.b), f = tone(M.f ?? P.f), a = tone(M.a ?? P.a), dk = mix(b, '#16243f', .38), w = sin(t * (o.swim ?? 7)), puff = o.puff ?? 0;
  c.save(); c.scale(s, s); if (sp === 'pufo' && puff) c.scale(1 + puff * .3, 1 + puff * .42);
  // Sirip belakang
  c.save(); c.translate(-.66, 0); c.scale(1, 1);
  const tail = (l: number, h: number) => { c.save(); c.transform(1, w * .18, 0, 1, 0, 0); const g = c.createLinearGradient(-l, 0, .1, 0); g.addColorStop(0, f); g.addColorStop(1, mix(f, b, .7)); c.fillStyle = g; c.beginPath(); trace(c, [.12, 0, -l * .3, -h * .5, -l * .7, -h * 1.1, -l, -h * .8 + w * .1, -l * .75, -h * .3, -l * .75, h * .3, -l, h * .8 + w * .1, -l * .7, h * 1.1, -l * .3, h * .5, .12, 0]); c.fill(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = .03; for (const q of [-.5, 0, .5]) { c.beginPath(); c.moveTo(-l * .15, q * h * .3); c.lineTo(-l * .75, q * h); c.stroke(); } c.restore(); };
  if (sp === 'gupi') tail(.85 + st * .08, .8); else if (sp === 'pufo') tail(.4, .4); else if (sp === 'fang') tail(.55, .72); else if (sp === 'angel') tail(.6, .6);
  c.restore();
  if (sp === 'gupi') { blob(c, f, [.3, -.5, .1, -1, -.4, -1.05 + w * .05, -.55, -.62, -.4, -.5, -.2, -.45, .3, -.5]); blob(c, f, [.05, .5, -.05, .85, -.35, .9, -.45, .6, -.3, .5, -.1, .45, .05, .5]); }
  if (sp === 'fang') { blob(c, f, [.35, -.38, .1, -.95, -.35, -.98 + w * .04, -.4, -.4, -.2, -.35, .1, -.35, .35, -.38]); blob(c, f, [0, .4, -.1, .75, -.4, .75, -.45, .3, -.3, .3, -.1, .35, 0, .4]); }
  if (sp === 'angel') { blob(c, f, [.35, -.42, .1, -1.1, -.4, -1.55, -.95, -1.6 + w * .1, -.6, -1, -.5, -.5, -.4, -.35, -.1, -.4, .1, -.4, .35, -.42]); blob(c, f, [.35, .42, .1, 1.1, -.4, 1.5, -.95, 1.5 - w * .1, -.6, 1, -.5, .5, -.4, .35, -.1, .4, .1, .4, .35, .42]); c.strokeStyle = f; c.lineWidth = .045; c.beginPath(); c.moveTo(.3, .5); c.quadraticCurveTo(.2, 1.1, -.1 + w * .1, 1.6); c.stroke(); }
  if (sp === 'ray') { // sayap mengepak dan ekor panjang
    c.strokeStyle = f; c.lineWidth = .07; c.lineCap = 'round'; c.beginPath(); c.moveTo(-.6, 0); c.bezierCurveTo(-1, w * .2, -1.3, -w * .25, -1.75, w * .15); c.stroke(); const q = sin(t * 3.4) * .42;
    for (const d of [-1, 1]) { const g = c.createLinearGradient(0, 0, 0, d); g.addColorStop(0, b); g.addColorStop(1, f); c.globalAlpha *= d < 0 ? .82 : 1; c.fillStyle = g; c.beginPath(); trace(c, [.75, 0, .45, d * .35, .15, d * (.9 + q * d), -.25, d * (1.05 + q * d), -.3, d * .6, -.55, d * .25, -.7, 0]); c.fill(); }
  }
  if (sp === 'pufo') { c.strokeStyle = dk; c.lineWidth = .06; c.lineCap = 'round'; const l = .1 + puff * .26; for (let i = 0; i < 14; i++) { const q = i / 14 * TAU, x = cos(q) * .74, y = sin(q) * .68; if (x > .62) continue; c.beginPath(); c.moveTo(x, y); c.lineTo(x + cos(q) * l, y + sin(q) * l); c.stroke(); } }
  // Badan, pola, dan bayangan
  c.save(); c.beginPath(); trace(c, BODY[sp]); c.fillStyle = b; c.fill(); c.clip(); c.fillStyle = a; c.strokeStyle = a;
  if (M.p === 'stripe' || !M.p && sp === 'angel') { for (const x of [.22, -.18, -.52]) { c.beginPath(); c.moveTo(x, -1); c.quadraticCurveTo(x + .22, 0, x, 1); c.lineTo(x - .16, 1); c.quadraticCurveTo(x + .04, 0, x - .16, -1); c.fill(); } }
  else if (M.p === 'spot' || !M.p && sp === 'pufo') for (const [x, y, r] of [[-.1, -.42, .13], [.2, -.5, .1], [-.42, -.2, .11], [-.15, -.08, .1], [-.45, .2, .08], [.1, .22, .07]]) dot(c, x, y, r, M.p ? a : mix(b, '#b8620f', .45));
  else if (M.p === 'koi') { oval(c, .35, -.42, .34, .3, a, .3); oval(c, -.4, .05, .26, .42, a, -.3); }
  else if (M.p === 'scale') { c.lineWidth = .035; for (let y = -3; y < 4; y++) for (let x = -4; x < 2; x++) { c.beginPath(); c.arc(x * .2 + (y & 1) * .1, y * .19, .12, -PI / 2, PI / 2); c.stroke(); } }
  else if (M.p === 'star') { oval(c, -.1, .1, .7, .22, f + '88', -.4); for (let i = 0; i < 9; i++) { const x = sin(i * 7.3) * .6 - .1, y = cos(i * 4.1) * .5; star(c, x, y, .07 + .05 * abs(sin(t * 2 + i)), a); } }
  else if (M.p === 'neon') { c.lineWidth = .1; c.strokeStyle = a; c.beginPath(); c.moveTo(.6, -.15); c.quadraticCurveTo(0, -.35, -.8, 0); c.stroke(); c.strokeStyle = f; c.beginPath(); c.moveTo(.6, .12); c.quadraticCurveTo(0, .28, -.8, .05); c.stroke(); }
  else if (sp === 'gupi') oval(c, .1, .52, .7, .32, a); else if (sp === 'fang') oval(c, .2, .42, .9, .3, a); else if (sp === 'ray') for (const x of [.1, -.15, -.38]) dot(c, x, 0, .07, a);
  const g = c.createLinearGradient(0, -.8, 0, .8); g.addColorStop(0, 'rgba(255,255,255,.42)'); g.addColorStop(.42, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(18,24,70,.32)'); c.fillStyle = g; c.fillRect(-1, -1.2, 2.2, 2.4); c.restore();
  // Sirip dada
  if (sp !== 'ray') { c.save(); c.translate(.02, .2); c.rotate(.5 + w * .35); blob(c, mix(f, '#ffffff', .15), [0, 0, -.1, -.18, -.45, -.2, -.5, .02, -.42, .2, -.12, .16, 0, 0]); c.restore(); }
  // Wajah
  const ex = sp === 'ray' ? .58 : sp === 'angel' ? .42 : .5, ey = sp === 'ray' ? -.12 : -.16, er = (sp === 'ray' ? .12 : sp === 'fang' ? .15 : .2) * (st ? 1 : 1.2);
  const mx = sp === 'fang' ? .72 : sp === 'angel' ? .62 : .72, my = sp === 'ray' ? .12 : .2;
  if (sp === 'fang') { c.fillStyle = '#5a1530'; c.beginPath(); c.moveTo(.98, .02); c.quadraticCurveTo(.6, .12, .42, .1); c.quadraticCurveTo(.6, o.eat || o.panic ? .5 : .3, .92, .22); c.fill(); c.fillStyle = '#fff'; for (const x of [.55, .68, .81]) { c.beginPath(); c.moveTo(x, .08); c.lineTo(x + .09, .05); c.lineTo(x + .05, .2); c.fill(); } }
  else if (o.panic || o.eat) oval(c, mx + .02, my, .09, o.panic ? .13 : .1, '#5a1530'); else { c.strokeStyle = dk; c.lineWidth = .055; c.lineCap = 'round'; c.beginPath(); if (o.hungry) c.arc(mx, my + .13, .12, PI * 1.15, PI * 1.85); else c.arc(mx, my - .05, .13, PI * .1, PI * .85); c.stroke(); if (!o.hungry) dot(c, ex - .12, ey + .34, .08, 'rgba(255,90,110,.35)'); }
  if (o.happy) { c.strokeStyle = '#1c2340'; c.lineWidth = .075; c.lineCap = 'round'; c.beginPath(); c.arc(ex, ey + .06, er * .75, PI * 1.1, PI * 1.9); c.stroke(); }
  else { dot(c, ex, ey, er, '#ffffff'); dot(c, ex + er * .25, ey + (o.hungry ? er * .3 : 0), er * (o.panic ? .32 : .62), '#1c2340'); dot(c, ex + er * .42, ey - er * .3, er * .22, '#ffffff'); if (o.hungry) { c.fillStyle = dk; c.beginPath(); c.arc(ex, ey, er * 1.06, PI, TAU); c.fill(); } }
  if (sp === 'fang' && !o.happy) { c.strokeStyle = dk; c.lineWidth = .07; c.beginPath(); c.moveTo(.36, -.38); c.lineTo(.66, -.24); c.stroke(); }
  if (o.panic) { c.fillStyle = '#b8f0ff'; c.beginPath(); c.arc(.12, -.62, .08, 0, PI); c.lineTo(.12, -.84); c.fill(); }
  if (st === 3) { c.save(); c.translate(.2, sp === 'angel' ? -.68 : sp === 'ray' ? -.36 : -.66); c.rotate(.12); crown(c, .34); c.restore(); }
  c.restore();
}
export function crown(c: C, s: number) { c.fillStyle = '#ffd23f'; c.strokeStyle = '#b3700a'; c.lineWidth = s * .12; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-s, 0); c.lineTo(-s * 1.1, -s * .9); c.lineTo(-s * .5, -s * .45); c.lineTo(0, -s * 1.15); c.lineTo(s * .5, -s * .45); c.lineTo(s * 1.1, -s * .9); c.lineTo(s, 0); c.closePath(); c.stroke(); c.fill(); dot(c, 0, -s * .3, s * .18, '#ff5f7a'); }

/* ---------- Benda ---------- */
export function coin(c: C, k: number, r: number, t: number) {
  const K = COINS[k];
  if (k < 2) { const w = max(.22, abs(cos(t * 2.6))); oval(c, 0, 0, r * w, r, K.d); oval(c, -r * .06, -r * .06, r * w * .84, r * .84, K.c); if (w > .5) { c.save(); c.scale(w, 1); star(c, 0, 0, r * .5, K.d, 5, .5); c.restore(); } oval(c, -r * .3 * w, -r * .4, r * .16 * w, r * .2, 'rgba(255,255,255,.85)'); }
  else if (k === 3) { const g = c.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r); g.addColorStop(0, '#fff'); g.addColorStop(.5, K.c); g.addColorStop(1, K.d); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); }
  else {
    const h = k === 4 ? 1.3 : 1, face = (f: string, ...p: number[]) => { c.fillStyle = f; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i] * r, p[i + 1] * r * h); c.closePath(); c.fill(); }; c.save(); c.rotate(sin(t * 1.8) * .14);
    if (k === 2) { face(K.c, -.65, -.75, .65, -.75, 1.05, -.2, 0, 1, -1.05, -.2); face('#fff', -.65, -.75, 0, -.75, -.35, -.2, -1.05, -.2); face(K.d, .35, -.2, 1.05, -.2, 0, 1); face('#c8f6ff', -.35, -.2, .35, -.2, 0, 1); }
    else { face(K.c, 0, -1.05, .62, -.5, .62, .5, 0, 1.05, -.62, .5, -.62, -.5); face('#f1dcff', 0, -1.05, 0, 1.05, -.62, .5, -.62, -.5); face(K.d, .2, -.45, .62, -.5, .62, .5, .2, .5); face('#fff', 0, -1.05, .2, -.45, -.25, -.4, -.62, -.5); } c.restore();
  }
}
export function pellet(c: C, q: number, r: number, t: number) { const F = FOOD[q].c; if (q > 1) dot(c, 0, 0, r * 1.8, F + '40'); dot(c, 0, 0, r, mix(F, '#4a1d08', .3)); dot(c, -r * .12, -r * .15, r * .8, F); dot(c, -r * .35, -r * .4, r * .25, '#ffffffaa'); if (q === 4) star(c, 0, 0, r * .7 * (1 + .2 * sin(t * 9)), '#ffffff'); }
export function drone(c: C, lvl: number, t: number, ready: boolean) {
  c.save(); c.translate(0, sin(t * 3) * 2.5); c.fillStyle = 'rgba(255,255,255,.45)'; for (const x of [-22, 22]) { c.beginPath(); c.ellipse(x, -20, 15 * abs(cos(t * 31 + x)) + 3, 2.6, 0, 0, TAU); c.fill(); } c.strokeStyle = '#33424f'; c.lineWidth = 3; c.beginPath(); c.moveTo(-22, -19); c.lineTo(-13, -8); c.moveTo(22, -19); c.lineTo(13, -8); c.stroke();
  c.fillStyle = '#e8edf0'; c.beginPath(); c.roundRect(-20, -14, 40, 19, 9); c.fill(); c.fillStyle = ['#ff8f5a', '#ff8f5a', '#4fd6a0', '#c58bff'][lvl]; c.beginPath(); c.roundRect(-20, -4, 40, 9, [0, 0, 9, 9]); c.fill(); c.fillStyle = '#26323d'; c.beginPath(); c.roundRect(-9, -11, 18, 8, 4); c.fill(); dot(c, -3.5, -7, 2, '#7dffd9'); dot(c, 3.5, -7, 2, '#7dffd9'); c.fillStyle = '#33424f'; c.beginPath(); c.moveTo(-7, 5); c.lineTo(7, 5); c.lineTo(4, 11); c.lineTo(-4, 11); c.fill();
  if (ready) { c.strokeStyle = `rgba(255,226,90,${.55 + .4 * sin(t * 6)})`; c.lineWidth = 2.5; c.beginPath(); c.arc(0, -5, 27, 0, TAU); c.stroke(); } c.restore();
}
export function bubble(c: C, r: number, b: Buff | null, t: number) {
  const g = c.createRadialGradient(0, 0, r * .5, 0, 0, r); g.addColorStop(0, 'rgba(255,255,255,.04)'); g.addColorStop(1, 'rgba(210,250,255,.5)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = max(1, r * .06); c.stroke(); oval(c, -r * .38, -r * .45, r * .22, r * .13, 'rgba(255,255,255,.9)', -.7);
  if (b === 'cash') coin(c, 1, r * .42, t); else if (b === 'frenzy') pellet(c, 1, r * .32, t); else if (b === 'over') bolt(c, r * .5, '#ff5f6b'); else if (b === 'shield') shield(c, r * .45, '#4fc4ea');
}
export const bolt = (c: C, s: number, f: string) => { c.fillStyle = f; c.beginPath(); for (const [x, y] of [[.25, -1], [-.6, .15], [-.05, .15], [-.25, 1], [.6, -.2], [.05, -.2]]) c.lineTo(x * s, y * s); c.closePath(); c.fill(); };
export const shield = (c: C, s: number, f: string) => { blob(c, f, [0, -s, s * .4, -s * .75, s * .7, -s * .7, s * .85, -s * .65, s * .9, s * .2, s * .5, s * .8, 0, s, -s * .5, s * .8, -s * .9, s * .2, -s * .85, -s * .65, -s * .7, -s * .7, -s * .4, -s * .75, 0, -s]); };

/* ---------- Alien ---------- */
export interface AlLook { hit?: boolean; state?: string; sucked?: number; blind?: boolean; stun?: boolean }
export function alien(c: C, k: Al, r: number, t: number, o: AlLook = {}) {
  const A = ALIENS[k], b = o.hit ? '#ffffff' : A.c, d = A.d, w = sin(t * 5); c.save(); c.scale(r, r); const eye = (x: number, y: number, s: number) => { if (o.stun) { c.strokeStyle = '#fff'; c.lineWidth = s * .35; for (const q of [-1, 1]) { c.beginPath(); c.moveTo(x - s * .6, y - s * .6 * q); c.lineTo(x + s * .6, y + s * .6 * q); c.stroke(); } return; } dot(c, x, y, s, '#fffbe6'); dot(c, x + s * .3, y + .02, s * .5, '#1a0a1f'); dot(c, x + s * .45, y - s * .2, s * .16, '#fff'); c.fillStyle = d; c.beginPath(); c.moveTo(x - s * 1.1, y - s * 1.2); c.lineTo(x + s * 1.2, y - s * .35); c.lineTo(x + s * 1.1, y - s * 1.3); c.fill(); };
  const vol = () => { const g = c.createRadialGradient(-.1, -.5, .1, 0, 0, 1.2); g.addColorStop(0, 'rgba(255,255,255,.4)'); g.addColorStop(.4, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(10,0,40,.5)'); c.fillStyle = g; c.fillRect(-1.6, -1.4, 3.2, 2.8); };
  if (A.look === 'gulp') {
    for (let i = 0; i < 5; i++) { const x = -.6 + i * .28; c.strokeStyle = i % 2 ? d : mix(A.c, A.d, .4); c.lineWidth = .17; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, .5); c.quadraticCurveTo(x - .12, .85, x - .2 + sin(t * 4 + i) * .14, 1.12); c.stroke(); }
    if (A.boss) for (const [x, q] of [[-.5, -.5], [-.05, -.1], [.38, .3]]) { c.save(); c.translate(x, -.68 + abs(x) * .18); c.rotate(q); c.fillStyle = '#fff1cf'; c.beginPath(); c.moveTo(-.13, .1); c.lineTo(0, -.5); c.lineTo(.13, .1); c.fill(); c.restore(); }
    c.save(); c.beginPath(); trace(c, [1, .02, .95, -.7, .3, -.92, -.2, -.88, -.95, -.8, -1.15, .3, -.75, .62, -.3, .92, .6, .85, .82, .5, .9, .35, 1, .25, 1, .02]); c.fillStyle = b; c.fill(); c.clip(); for (const [x, y, q] of [[-.6, -.1, .14], [-.35, .3, .1], [-.78, .28, .08]]) dot(c, x, y, q, d + '99'); vol(); c.restore();
    const op = o.state === 'charge' || o.state === 'dizzy' ? .5 : .24 + .1 * w; c.fillStyle = '#2a0618'; c.beginPath(); c.ellipse(.42, .24, .5, op, .05, 0, TAU); c.fill(); if (o.state === 'dizzy') oval(c, .35, .32, .28, .2, '#ff6b7a');
    c.fillStyle = '#fff6dd'; for (let i = 0; i < 5; i++) { const x = .08 + i * .17, y = .24 - op * Math.sqrt(max(0, 1 - ((x - .42) / .5) ** 2)); c.beginPath(); c.moveTo(x - .07, y - .02); c.lineTo(x + .07, y - .02); c.lineTo(x, y + .2); c.fill(); }
    eye(.5, -.36, .22); if (A.boss) eye(.08, -.42, .15); if (k === 'void') for (let i = 0; i < 6; i++) star(c, sin(i * 5) * .6 - .3, cos(i * 3) * .5, .06 + .04 * abs(sin(t * 3 + i)), '#c9ceff');
  } else if (A.look === 'pod') {
    for (let i = 0; i < 9; i++) { const q = i / 9 * TAU + t * .4; c.save(); c.rotate(q); c.fillStyle = d; c.beginPath(); c.moveTo(.8, -.14); c.lineTo(1.2 + .06 * w, 0); c.lineTo(.8, .14); c.fill(); c.restore(); } dot(c, 0, 0, .92, b); c.save(); c.beginPath(); c.arc(0, 0, .92, 0, TAU); c.clip(); vol(); c.restore(); dot(c, 0, 0, .66, '#3b0f0a'); for (let i = 0; i < 5; i++) { const q = i * 1.26 - t * .8; dot(c, cos(q) * .36, sin(q) * .36, .17, ALIENS.mini.c); dot(c, cos(q) * .36 + .04, sin(q) * .36, .06, '#2a0618'); }
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = .05; c.beginPath(); c.arc(0, 0, .74, PI * 1.05, PI * 1.5); c.stroke(); if (A.boss) { c.save(); c.translate(0, -.9); crown(c, .34); c.restore(); if (o.state !== 'open') { c.fillStyle = mix(A.c, A.d, .5); for (const q of [-1, 1]) { c.beginPath(); c.arc(0, 0, .7, q < 0 ? PI : 0, q < 0 ? TAU : PI); c.fill(); } c.strokeStyle = d; c.lineWidth = .06; c.beginPath(); c.moveTo(-.7, 0); c.lineTo(.7, 0); c.stroke(); eye(-.24, -.24, .14); eye(.24, -.24, .14); } }
  } else if (A.look === 'mini') { for (const q of [-1, 1]) { c.fillStyle = d; c.beginPath(); c.moveTo(-.3, q * .7); c.lineTo(-1.3 + w * .2, q * .9); c.lineTo(-.8, q * .2); c.fill(); } dot(c, 0, 0, .9, b); eye(.25, -.1, .46); c.fillStyle = '#2a0618'; c.beginPath(); c.arc(.3, .5, .22, 0, PI); c.fill(); }
  else if (A.look === 'leech') {
    const n = 7, fat = min(.5, (o.sucked ?? 0) * .05); for (let i = n - 1; i >= 0; i--) { const x = .72 - i * .28, y = sin(t * 5 - i * .8) * .11 * i * .5, q = i === 0 ? .42 : .5 - abs(i - 3.2) * .06 + (i > 1 && i < 6 ? fat : 0); dot(c, x, y, q + .04, d); dot(c, x, y, q, i % 2 ? mix(b, A.d, .22) : b); oval(c, x - .02, y - q * .5, q * .45, q * .2, 'rgba(255,255,255,.35)'); if (fat && i > 1 && i < 6) star(c, x, y + .1, .14, '#ffe14d', 5, .5); }
    dot(c, .98, .06, .28, d); dot(c, 1, .06, .19, '#2a0618'); c.fillStyle = '#fff6dd'; for (let i = 0; i < 6; i++) { const q = i / 6 * TAU + t; c.beginPath(); c.moveTo(1 + cos(q) * .2, .06 + sin(q) * .2); c.lineTo(1 + cos(q + .3) * .2, .06 + sin(q + .3) * .2); c.lineTo(1 + cos(q + .15) * .07, .06 + sin(q + .15) * .07); c.fill(); } eye(.62, -.24, .15); if (A.boss) { c.save(); c.translate(.5, -.42); crown(c, .3); c.restore(); }
  } else {
    for (let i = 0; i < 4; i++) { c.strokeStyle = d; c.lineWidth = .13; c.lineCap = 'round'; c.beginPath(); c.moveTo(-.4 + i * .25, .55); c.lineTo(-.5 + i * .25 + sin(t * 6 + i) * .1, .98); c.stroke(); } c.save(); c.beginPath(); trace(c, [.5, -.7, 0, -.95, -.8, -.75, -.98, 0, -.9, .7, 0, .9, .5, .7, .7, .3, .7, -.3, .5, -.7]); c.fillStyle = b; c.fill(); c.clip(); vol(); c.restore();
    // Cangkang krom di depan
    const g = c.createLinearGradient(.2, -1, 1, 1); for (const [q, x] of [[0, '#ffffff'], [.25, '#8fb4cc'], [.45, '#f4fbff'], [.6, '#5c7f99'], [.8, '#d8ecf8'], [1, '#7795aa']] as [number, string][]) g.addColorStop(q, x); c.fillStyle = g; c.beginPath(); trace(c, [.15, -1.02, .85, -1, 1.12, -.4, 1.1, 0, 1.12, .4, .85, 1, .15, 1.02, .5, .5, .5, -.5, .15, -1.02]); c.fill(); c.strokeStyle = '#3d5a70'; c.lineWidth = .05; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = .07; c.beginPath(); c.arc(.3, 0, .66, -.9 + w * .2, -.4 + w * .2); c.stroke(); eye(.2, -.3, .17); if (A.boss) { c.save(); c.translate(-.1, -.86); crown(c, .32); c.restore(); }
  }
  if (o.blind) { c.globalAlpha *= .85; oval(c, .5, -.34, .42, .3, '#1c1033', .3); dot(c, .25, -.1, .16, '#1c1033'); dot(c, .8, -.02, .12, '#1c1033'); } if (o.state === 'dizzy' || o.stun) for (let i = 0; i < 3; i++) star(c, cos(t * 4 + i * 2.1) * .6, -1.05 + sin(t * 4 + i * 2.1) * .14, .15, '#ffe14d', 5, .45); c.restore();
}

/* ---------- Pet ---------- */
export interface PetLook { react?: boolean; act?: boolean; moody?: boolean; open?: boolean; ready?: boolean }
export function pet(c: C, k: PetId, r: number, t: number, o: PetLook = {}) {
  const w = sin(t * 5), hop = o.react ? -abs(sin(t * 12)) * .3 : 0; c.save(); c.scale(r, r); c.translate(0, hop); c.lineCap = 'round';
  const eyes = (x: number, y: number, s: number, gap: number) => { for (const q of [0, gap]) { if (o.react) { c.strokeStyle = '#1c2340'; c.lineWidth = s * .42; c.beginPath(); c.arc(x + q, y + s * .3, s * .7, PI * 1.1, PI * 1.9); c.stroke(); } else { dot(c, x + q, y, s, '#fff'); dot(c, x + q + s * .22, y + s * .1, s * .58, '#1c2340'); dot(c, x + q + s * .38, y - s * .22, s * .2, '#fff'); if (o.moody) { c.strokeStyle = '#1c2340'; c.lineWidth = s * .4; c.beginPath(); c.moveTo(x + q - s, y - s * (q ? .5 : 1.2)); c.lineTo(x + q + s, y - s * (q ? 1.2 : .5)); c.stroke(); } } } };
  const smile = (x: number, y: number, s: number) => { c.strokeStyle = '#1c2340'; c.lineWidth = s * .3; c.beginPath(); if (o.moody) c.arc(x, y + s, s, PI * 1.2, PI * 1.8); else c.arc(x, y - s * .4, s, PI * .15, PI * .85); c.stroke(); };
  switch (k) {
    case 'snail': blob(c, '#ffb27a', [1.05, .28, 1, .1, .8, 0, .6, .15, .1, .3, -.7, .3, -1.25 + w * .06, .5, -.9, .58, .8, .6, 1.05, .28]); c.strokeStyle = '#ffb27a'; c.lineWidth = .11; for (const x of [.7, .95]) { c.beginPath(); c.moveTo(x - .05, .2); c.lineTo(x + w * .03, -.32); c.stroke(); } eyes(.7, -.38, .16, .27); smile(.92, .3, .1); dot(c, -.15, -.12, .68, '#7b4bd1'); dot(c, -.1, -.16, .56, '#a77bf0'); c.strokeStyle = '#6a3bbd'; c.lineWidth = .12; c.beginPath(); for (let i = 0; i < 26; i++) { const q = i * .42, z = .5 - i * .019; c.lineTo(-.12 + cos(q) * z, -.14 + sin(q) * z); } c.stroke(); oval(c, -.34, -.48, .16, .09, 'rgba(255,255,255,.7)', -.6); break;
    case 'crab': for (const s of [-1, 1]) { c.strokeStyle = '#d6443b'; c.lineWidth = .12; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(s * .5, .2 + i * .1); c.lineTo(s * (.95 + i * .06), .1 + i * .18 + sin(t * 9 + i * 2) * .05); c.lineTo(s * (1.05 + i * .04), .55); c.stroke(); } c.save(); c.translate(s * .98, -.45 - (o.act ? .35 : 0) + w * .04); c.rotate(s * .35); c.lineWidth = .24; c.strokeStyle = '#ff5a4d'; c.beginPath(); c.arc(0, 0, .3, PI * .86, PI * 2.14); c.stroke(); c.strokeStyle = '#eef4f7'; c.lineWidth = .24; for (const q of [.86, 2.02]) { c.lineCap = 'butt'; c.beginPath(); c.arc(0, 0, .3, PI * q, PI * (q + .13)); c.stroke(); } c.lineCap = 'round'; c.restore(); c.strokeStyle = '#d6443b'; c.lineWidth = .14; c.beginPath(); c.moveTo(s * .6, .05); c.lineTo(s * .94, -.18); c.stroke(); } oval(c, 0, .15, .78, .5, '#d6443b'); oval(c, 0, .1, .74, .44, '#ff6f5c'); oval(c, -.3, -.12, .22, .09, 'rgba(255,255,255,.5)', -.3); eyes(-.2, -.36, .2, .42); smile(0, .22, .15); break;
    case 'jelly': { const g = c.createRadialGradient(0, -.2, .1, 0, -.2, 1.5); g.addColorStop(0, 'rgba(255,240,150,.7)'); g.addColorStop(1, 'rgba(255,220,120,0)'); c.fillStyle = g; c.fillRect(-1.6, -1.8, 3.2, 3.2); for (let i = 0; i < 6; i++) { c.strokeStyle = i % 2 ? '#ffb8e2' : '#fff0b8'; c.lineWidth = .09; c.beginPath(); const x = -.55 + i * .22; c.moveTo(x, .1); c.bezierCurveTo(x + sin(t * 3 + i) * .2, .5, x - sin(t * 3 + i) * .2, .85, x + sin(t * 3 + i + 1) * .15, 1.2); c.stroke(); } const p = 1 + sin(t * 3) * .06; c.scale(p, 2 - p); blob(c, '#ff9bd2', [-.85, .15, -.95, -1.05, .95, -1.05, .85, .15, .6, .32, .5, .05, .28, .2, .1, .32, -.1, .32, -.28, .2, -.5, .05, -.6, .32, -.85, .15]); oval(c, 0, -.36, .4, .3, '#fff3b0'); oval(c, -.42, -.52, .16, .09, 'rgba(255,255,255,.8)', -.7); eyes(-.22, -.18, .15, .44); smile(0, 0, .1); break; }
    case 'octo': for (let i = 0; i < 6; i++) { const x = -.6 + i * .24; c.strokeStyle = i % 2 ? '#3a4fb8' : '#5f78ec'; c.lineWidth = .22; c.beginPath(); c.moveTo(x, .2); c.quadraticCurveTo(x * 1.4, .7, x * 1.6 + sin(t * 4 + i) * .14, .98); c.stroke(); } blob(c, '#5f78ec', [-.72, .3, -1.05, -1.25, 1.05, -1.25, .72, .3, .4, .5, -.4, .5, -.72, .3]); oval(c, -.35, -.62, .2, .11, 'rgba(255,255,255,.6)', -.6); for (const [x, y] of [[.45, -.6], [.6, -.35], [.25, -.75]]) dot(c, x, y, .07, '#93a6ff'); eyes(-.12, -.2, .21, .46); if (o.act) oval(c, .3, .2, .14, .12, '#1c1033'); else smile(.18, .16, .12); break;
    case 'shark': c.save(); c.translate(-.85, 0); c.transform(1, w * .2, 0, 1, 0, 0); blob(c, '#6d8ea6', [.15, 0, -.2, -.3, -.4, -.7, -.6, -.7, -.4, -.2, -.4, .1, -.55, .5, -.3, .4, -.1, .2, .15, 0]); c.restore(); blob(c, '#6d8ea6', [.2, -.4, .05, -.8, -.2, -.95, -.35, -.92, -.25, -.6, -.3, -.4, -.35, -.3, 0, -.3, .1, -.35, .2, -.4]); c.save(); c.beginPath(); trace(c, [1.05, -.05, .8, -.55, -.2, -.62, -.95, -.02, -.3, .5, .7, .56, 1.05, -.05]); c.fillStyle = '#86aac4'; c.fill(); c.clip(); oval(c, .25, .42, 1, .32, '#f2f7fa'); c.restore(); blob(c, '#6d8ea6', [.1, .2, -.05, .6, -.35, .75, -.45, .7, -.35, .45, -.25, .3, -.15, .15, 0, .15, .05, .15, .1, .2]); c.fillStyle = '#5a1530'; c.beginPath(); c.moveTo(.9, .1); c.quadraticCurveTo(.6, .2, .45, .12); c.quadraticCurveTo(.62, o.act ? .55 : .36, .86, .2); c.fill(); c.fillStyle = '#fff'; for (const x of [.54, .66, .78]) { c.beginPath(); c.moveTo(x, .14); c.lineTo(x + .1, .13); c.lineTo(x + .05, .25); c.fill(); } eyes(.42, -.14, .15, .28); if (o.moody) { c.strokeStyle = '#8a96a8'; c.lineWidth = .08; c.beginPath(); for (let i = 0; i < 14; i++) c.lineTo(.1 + cos(i) * (.05 + i * .014), -1 + sin(i) * (.05 + i * .01)); c.stroke(); } break;
    case 'clam': { const op = o.open ? .72 : .1 + .04 * w; for (const s of [1, -1]) { c.save(); c.translate(-.1, .2); c.rotate(s < 0 ? -op * .55 : 0); c.fillStyle = s > 0 ? '#c9729e' : '#ef9cc3'; c.beginPath(); c.moveTo(-.8, 0); for (let i = 0; i <= 6; i++) { const q = PI + (i / 6) * PI; c.quadraticCurveTo(cos(q - .26) * 1.08 + .1, s * -sin(q - .26) * -.82, cos(q) * .95 + .1, s * sin(q) * .7); } c.closePath(); c.fill(); c.strokeStyle = 'rgba(120,40,90,.35)'; c.lineWidth = .05; for (let i = 1; i < 6; i++) { const q = PI + (i / 6) * PI; c.beginPath(); c.moveTo(.05, 0); c.lineTo(cos(q) * .85 + .1, s * sin(q) * .6); c.stroke(); } c.restore(); if (s > 0 && o.open) { c.save(); c.translate(.2, .02); coin(c, 3, .28, t); c.restore(); } } if (!o.open) eyes(-.1, -.02, .13, .34); break; }
    case 'horse': c.strokeStyle = '#f2b632'; c.lineWidth = .34; c.beginPath(); c.moveTo(.05, -.35); c.bezierCurveTo(-.45, .1, .3, .45, -.02, .85); c.stroke(); c.lineWidth = .18; c.beginPath(); c.arc(.12, .95, .17, PI, PI * 2.5); c.stroke(); oval(c, -.06, .1, .32, .42, '#ffcf52'); c.strokeStyle = '#dd9a1c'; c.lineWidth = .05; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-.28, -.1 + i * .15); c.lineTo(.18, -.06 + i * .15); c.stroke(); } c.save(); c.translate(-.32, .05); c.scale(1, 1 + .2 * sin(t * 20)); blob(c, '#ff9b6b', [.05, -.2, -.3, -.35, -.45, -.1, -.4, .1, -.4, .3, -.1, .3, .05, .2]); c.restore(); dot(c, .12, -.62, .33, '#ffcf52'); c.lineWidth = .2; c.strokeStyle = '#ffcf52'; c.beginPath(); c.moveTo(.3, -.55); c.lineTo(.78, -.48); c.stroke(); star(c, 0, -1, .2, '#ff9b6b', 5, .5); eyes(.16, -.68, .14, 0); c.fillStyle = '#fff'; c.beginPath(); c.arc(-.05, .12, .17, 0, TAU); c.fill(); c.fillStyle = '#e8453c'; c.fillRect(-.09, .01, .08, .22); c.fillRect(-.16, .08, .22, .08); break;
    case 'whale': c.save(); c.translate(-.95, -.05); c.transform(1, w * .16, 0, 1, 0, 0); blob(c, '#3f6fb8', [.2, .05, -.1, -.1, -.2, -.5, -.6, -.5, -.6, -.2, -.4, -.05, -.3, .02, -.45, .15, -.55, .3, -.4, .42, -.15, .35, .05, .25, .2, .05]); c.restore(); c.save(); c.beginPath(); trace(c, [1, .02, 1, -.75, -.1, -.9, -.95, -.05, -.5, .55, .9, .75, 1, .02]); c.fillStyle = '#5d92dd'; c.fill(); c.clip(); oval(c, .35, .5, .9, .34, '#e6f0fb'); c.strokeStyle = '#b6cbe4'; c.lineWidth = .04; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-.2 + i * .06, .28 + i * .07); c.lineTo(.95, .24 + i * .08); c.stroke(); } c.restore(); oval(c, -.1, .4, .3, .13, '#3f6fb8', .6 + w * .2); eyes(.55, -.08, .12, .24); smile(.78, .16, .12); c.strokeStyle = '#d6f5ff'; c.lineWidth = .07; for (const q of [-1, 1]) { c.beginPath(); c.moveTo(.1, -.7); c.quadraticCurveTo(.1 + q * .05, -1.05, .1 + q * .28, -1 + w * .04); c.stroke(); } break;
  }
  c.restore(); if (o.ready) { c.fillStyle = '#ffe14d'; c.strokeStyle = '#5b3a00'; c.lineWidth = 1.5; const y = -PETS[k].r - 14 + sin(t * 5) * 2; c.beginPath(); c.arc(0, y, 6, 0, TAU); c.stroke(); c.fill(); c.save(); c.translate(0, y); bolt(c, 4.2, '#5b3a00'); c.restore(); }
}

/* ---------- Ikon toko ---------- */
export function gearIcon(c: C, id: string, lv: number, t = .6) { // kotak -20..20
  switch (id) {
    case 'foodQ': pellet(c, min(4, lv), 13, t); break;
    case 'foodN': for (const [x, y] of [[-8, 7], [8, 7], [0, -7]]) { c.save(); c.translate(x, y); pellet(c, 0, 7.5, t); c.restore(); } break;
    case 'drone': c.save(); c.translate(0, 6); c.scale(.82, .82); drone(c, max(1, lv), t, false); c.restore(); break;
    case 'laser': c.strokeStyle = '#ff5f7a'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-1, -1); c.lineTo(15, -15); c.stroke(); c.strokeStyle = '#ffe3e8'; c.lineWidth = 1.8; c.stroke(); c.save(); c.translate(-6, 6); c.rotate(-PI / 4); c.fillStyle = '#3f5260'; c.beginPath(); c.roundRect(-11, -7, 19, 14, 4); c.fill(); c.fillStyle = '#dce6eb'; c.beginPath(); c.roundRect(4, -4.5, 8, 9, 2); c.fill(); c.restore(); break;
    case 'magnet': c.save(); c.translate(0, 2); c.lineWidth = 9; c.strokeStyle = '#ff5a4d'; c.beginPath(); c.arc(0, 2, 10, PI, TAU, true); c.stroke(); c.fillStyle = '#ff5a4d'; c.fillRect(-14.5, -8, 9, 11); c.fillRect(5.5, -8, 9, 11); c.fillStyle = '#eef4f7'; c.fillRect(-14.5, -14, 9, 7); c.fillRect(5.5, -14, 9, 7); c.restore(); break;
    case 'refiner': c.save(); c.translate(-8, 7); coin(c, 0, 8, 0); c.restore(); c.save(); c.translate(7, -5); coin(c, 1, 11, 0); c.restore(); break;
    case 'glass': c.save(); c.rotate(PI / 4); c.fillStyle = '#a9ecff'; c.fillRect(-11, -11, 22, 22); c.fillStyle = '#ffb3dc'; c.fillRect(-11, 0, 22, 4); c.fillStyle = '#fff0a0'; c.fillRect(-11, 4, 22, 4); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.strokeRect(-11, -11, 22, 22); c.restore(); break;
    case 'breed': heart(c, -5, 3, 11, '#ff7d9b'); heart(c, 8, -5, 8, '#ffb3c6'); break;
    case 'egg': egg(c, 16, lv, t); break;
  }
}
/** Telur dengan n pecahan yang sudah terpasang (0..3). */
export function egg(c: C, r: number, n: number, t: number) {
  const path = () => { c.beginPath(); trace(c, [0, -r * 1.15, r * .6, -r * 1.1, r * .92, -r * .1, r * .9, r * .3, r * .85, r * 1.05, -r * .85, r * 1.05, -r * .9, r * .3, -r * .92, -r * .1, -r * .6, -r * 1.1, 0, -r * 1.15]); }; path(); c.fillStyle = 'rgba(255,255,255,.2)'; c.fill(); c.save(); path(); c.clip();
  for (let i = 0; i < n; i++) { c.fillStyle = ['#ffb35c', '#ffc978', '#ffdf9c'][i]; c.beginPath(); const y = r * (1 - i * .72); c.moveTo(-r, y + r * .1); for (let j = 0; j <= 6; j++) c.lineTo(-r + j * r / 3, y - r * (i === 2 ? 1 : .72) + (j & 1 ? r * .16 : 0)); c.lineTo(r, y + r * .1); for (let j = 6; j >= 0; j--) c.lineTo(-r + j * r / 3, y + (j & 1 ? r * .16 : 0)); c.fill(); } if (n) { dot(c, -r * .3, r * .45, r * .16, '#e8713f'); if (n > 1) dot(c, r * .35, -r * .05, r * .14, '#e8713f'); oval(c, -r * .35, -r * .35, r * .14, r * .25, 'rgba(255,255,255,.5)', .5 + sin(t) * 0); } c.restore(); path(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = r * .1; c.stroke();
}
