// Menggambar tangki: latar, cahaya, penghuni, efek. Hanya membaca keadaan Game.
import { ALIENS, COINS, FORMS, GLASS, LEVELS, PETS, SPECIES, type Theme } from './config';
import * as D from './draw';
import type { Game } from './game';
type C = CanvasRenderingContext2D;
const { sin, cos, PI, max, min, abs } = Math, TAU = PI * 2;
interface Skin { sky: string; top: string; mid: string; low: string; far: string; near: string; sand: string; sand2: string; ray: string; plants: string[] }
const SKINS: Record<Theme, Skin> = {
  lagoon: { sky: '#ffe9c4', top: '#4fd8d2', mid: '#1c9fb8', low: '#0f6a95', far: '#1787a6', near: '#0e5f86', sand: '#f4d79a', sand2: '#cf9d60', ray: '255,250,210', plants: ['#2fb67a', '#ff7f6b', '#1f9c8c', '#ffb35c'] },
  kelp: { sky: '#f4f0b8', top: '#a5d867', mid: '#3f9f6c', low: '#1b6257', far: '#2f8560', near: '#174f49', sand: '#d9c27c', sand2: '#94783f', ray: '250,255,190', plants: ['#6fae2f', '#3f8f3c', '#a8c23c', '#e08a3c'] },
  dusk: { sky: '#ffd0a0', top: '#ff9d86', mid: '#a8538f', low: '#4d2f74', far: '#83437f', near: '#3b2460', sand: '#e0a98f', sand2: '#8f5a6b', ray: '255,215,180', plants: ['#e0557f', '#7a4fc0', '#ff9b6b', '#4b3fa0'] },
  abyss: { sky: '#7c8fd0', top: '#2c4f9c', mid: '#182b66', low: '#0c1338', far: '#1a2f6b', near: '#0a1030', sand: '#4a5590', sand2: '#232a58', ray: '150,190,255', plants: ['#25d6b8', '#7a5cf0', '#ff5fb0', '#2f8fe0'] },
};
export class Render {
  c: C; private bg = document.createElement('canvas'); private caus = document.createElement('canvas'); private key = ''; private t = 0; dpr = 1; lite = false; calm = false;
  private motes = Array.from({ length: 34 }, (_, i) => ({ x: (i * .618) % 1, y: (i * .377) % 1, r: 1 + (i % 4) * .7, s: .012 + (i % 5) * .005 }));
  constructor(public cv: HTMLCanvasElement, private g: Game) {
    this.c = cv.getContext('2d', { alpha: false })!;
    // Pola caustics: jaring cahaya lembut yang bisa diulang
    const n = 256, x = this.caus.getContext('2d')!; this.caus.width = this.caus.height = n; const im = x.createImageData(n, n), q = TAU / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = i * q, v = j * q, a = sin(u * 2 + sin(v * 3) * 1.3) + sin(v * 2 + sin(u * 2 + 1) * 1.5), b = sin((u + v) * 2 + sin(u * 3 - v) * 1.1), l = max(0, 1 - abs(a * .6 + b * .5) * 1.5) ** 2.4, p = (j * n + i) * 4; im.data[p] = im.data[p + 1] = im.data[p + 2] = 255; im.data[p + 3] = l * 255; } x.putImageData(im, 0, 0);
  }
  resize(w: number, h: number) { this.dpr = min(this.lite ? 1.25 : 2, devicePixelRatio || 1); this.cv.width = Math.round(w * this.dpr); this.cv.height = Math.round(h * this.dpr); this.key = ''; }
  private get skin() { return SKINS[this.g.mode === 'demo' ? 'lagoon' : this.g.mode === 'zen' ? 'kelp' : LEVELS[this.g.lvl - 1].theme]; }

  private paint() {
    const g = this.g, S = this.skin, W = g.W, H = g.H, F = g.floor; this.bg.width = this.cv.width; this.bg.height = this.cv.height; const c = this.bg.getContext('2d')!, k = this.cv.width / W; c.setTransform(k, 0, 0, k, 0, 0);
    let q = c.createLinearGradient(0, 0, 0, g.surf); q.addColorStop(0, S.sky); q.addColorStop(1, D.mix(S.sky, S.top, .45)); c.fillStyle = q; c.fillRect(0, 0, W, g.surf + 4);
    q = c.createLinearGradient(0, g.surf, 0, H); q.addColorStop(0, S.top); q.addColorStop(.42, S.mid); q.addColorStop(1, S.low); c.fillStyle = q; c.fillRect(0, g.surf, W, H);
    // Batu karang jauh: lengkung dan pilar
    const rock = (col: string, base: number, amp: number, step: number, seed: number) => { c.fillStyle = col; c.beginPath(); c.moveTo(-20, H); c.lineTo(-20, base); for (let x = -20, i = 0; x < W + step; x += step, i++) { const h = base - (sin(i * 2.4 + seed) * .5 + .5) * amp * (.5 + .5 * abs(sin(i * 1.3 + seed * 2))); c.bezierCurveTo(x + step * .25, h - amp * .12, x + step * .7, h - amp * .1, x + step, base - (sin((i + 1) * 2.4 + seed) * .5 + .5) * amp * .4); } c.lineTo(W + 20, H); c.fill(); };
    c.globalAlpha = .55; rock(S.far, F - 50, (F - g.surf) * .55, 120, 1); c.globalAlpha = .8; rock(D.mix(S.far, S.near, .5), F - 20, (F - g.surf) * .36, 92, 4); c.globalAlpha = 1; rock(S.near, F + 6, (F - g.surf) * .17, 74, 7);
    // Pasir
    q = c.createLinearGradient(0, F - 20, 0, H); q.addColorStop(0, S.sand); q.addColorStop(1, S.sand2); c.fillStyle = q; c.beginPath(); c.moveTo(0, H); c.lineTo(0, F - 6); for (let x = 0; x <= W + 60; x += 60) c.quadraticCurveTo(x + 30, F - 6 + sin(x * .031) * 9 - 5, x + 60, F - 4 + sin((x + 60) * .02) * 5); c.lineTo(W, H); c.fill();
    c.fillStyle = S.sand2; for (let i = 0; i < 46; i++) { c.globalAlpha = .3 + (i % 3) * .15; c.beginPath(); c.ellipse((i * 97.3) % W, F + 8 + (i * 13.7) % 30, 2 + i % 4, 1.4, 0, 0, TAU); c.fill(); } c.globalAlpha = 1;
    for (const [u, r, s] of [[.12, 26, 1], [.17, 15, 2], [.63, 20, 3], [.9, 32, 4], [.84, 16, 5]]) { const x = u * W; c.fillStyle = D.mix(S.near, '#ffffff', .12); c.beginPath(); c.ellipse(x, F + 4, r * 1.25, r * .8, 0, PI, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.13)'; c.beginPath(); c.ellipse(x - r * .3, F - r * .3, r * .5, r * .22, -.4 + s * .05, 0, TAU); c.fill(); }
  }
  private plants(c: C) {
    const g = this.g, S = this.skin, n = Math.round(g.W / 58), cur = g.ev?.k === 'current' ? g.ev.dir * 26 : 0, glow = g.ev?.k === 'surge' || S === SKINS.abyss;
    for (let i = 0; i < n; i++) { const x = ((i * .381966 + .06) % 1) * g.W, h = (46 + (i * 37) % 70) * (S === SKINS.kelp ? 1.7 : 1), col = S.plants[i % 4], sw = sin(this.t * 1.1 + i) * 9 + cur, y = g.floor + 6 + i % 3 * 5; c.lineCap = 'round';
      if (i % 3 === 2) { c.strokeStyle = col; for (const [a, l] of [[-.5, .5], [0, .75], [.45, .55]]) { c.lineWidth = 9; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + a * 18, y - h * l * .5, x + a * 48 + sw * .25, y - h * l * .8); c.stroke(); c.fillStyle = D.mix(col, '#ffffff', .4); c.beginPath(); c.arc(x + a * 48 + sw * .25, y - h * l * .8, 5.5, 0, TAU); c.fill(); } }
      else for (let j = 0; j < 3; j++) { const X = x + (j - 1) * 11, k = h * (1 - abs(j - 1) * .3); c.strokeStyle = j === 1 ? col : D.mix(col, '#0a2238', .25); c.lineWidth = 7; c.beginPath(); c.moveTo(X, y); c.bezierCurveTo(X - sw * .3, y - k * .35, X + sw, y - k * .65, X + sw * .9, y - k); c.stroke(); }
      if (glow) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = .3 + .2 * sin(this.t * 2 + i); const q = c.createRadialGradient(x + sw * .6, y - h * .7, 0, x + sw * .6, y - h * .7, 34); q.addColorStop(0, col); q.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = q; c.fillRect(x - 50, y - h * .7 - 40, 110, 80); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; } }
  }
  draw(dt: number) {
    const g = this.g, c = this.c, S = this.skin, W = g.W, H = g.H, k = this.cv.width / W, key = `${this.cv.width}x${this.cv.height}|${g.mode}|${g.lvl}|${g.surf | 0}`; this.t += dt; const t = this.t;
    if (key !== this.key) { this.paint(); this.key = key; } c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.drawImage(this.bg, 0, 0); const sh = this.calm ? 0 : g.shake; c.setTransform(k, 0, 0, k, sin(t * 71) * sh * k, cos(t * 83) * sh * k * .6);
    // Berkas cahaya
    c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const x = W * (.08 + i * .22) + sin(t * .22 + i * 2) * 26, w = 34 + i % 3 * 22, q = c.createLinearGradient(0, g.surf, 0, g.floor); q.addColorStop(0, `rgba(${S.ray},${.12 + .05 * sin(t * .6 + i)})`); q.addColorStop(1, `rgba(${S.ray},0)`); c.fillStyle = q; c.beginPath(); c.moveTo(x, g.surf); c.lineTo(x + w, g.surf); c.lineTo(x + w + 130, g.floor); c.lineTo(x + 50, g.floor); c.fill(); }
    c.globalCompositeOperation = 'source-over'; this.plants(c);
    if (!this.lite) { c.globalCompositeOperation = 'lighter'; for (const [a, sc, dx, dy] of [[.1, 1.5, 9, 4], [.07, 2.1, -7, 5]]) { c.save(); c.beginPath(); c.rect(0, g.surf, W, H); c.clip(); c.globalAlpha = a; const p = 256 * sc, ox = ((t * dx) % p + p) % p, oy = ((t * dy) % p + p) % p; for (let y = g.surf - p + oy; y < H; y += p) for (let x = -p + ox; x < W; x += p) c.drawImage(this.caus, x, y, p, p); c.restore(); } }
    c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(255,255,255,.3)'; for (const m of this.motes) { m.y -= m.s * dt; if (m.y < 0) m.y = 1; const y = g.surf + m.y * (g.floor - g.surf); c.beginPath(); c.arc(((m.x + sin(t * .3 + m.y * 9) * .01 + (g.ev?.k === 'current' ? t * g.ev.dir * .16 : 0)) % 1 + 1) % 1 * W, y, m.r, 0, TAU); c.fill(); }
    if (g.ev?.k === 'surge') { c.fillStyle = `rgba(4,14,52,${.42 * min(1, g.ev.t, 16 - g.ev.t)})`; c.fillRect(0, g.surf, W, H); }
    if (g.ev?.k === 'current') { c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 2; for (let i = 0; i < 12; i++) { const L = W + 200, x = (((i * 173 + t * 330 * g.ev.dir) % L) + L) % L - 100, y = g.surf + 30 + (i * 67) % max(60, g.floor - g.surf - 60); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 30, y - 7, x + 62, y); c.stroke(); } }

    for (const p of g.pets) if (p.k === 'jelly') { const q = c.createRadialGradient(p.x, p.y, 30, p.x, p.y, 165); q.addColorStop(0, 'rgba(255,240,150,.2)'); q.addColorStop(1, 'rgba(255,240,150,0)'); c.fillStyle = q; c.beginPath(); c.arc(p.x, p.y, 165, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,240,170,.22)'; c.lineWidth = 1.5; c.setLineDash([5, 9]); c.stroke(); c.setLineDash([]); }
    for (const p of g.pellets) { c.save(); c.translate(p.x, p.y); D.pellet(c, p.q, 6, t); c.restore(); }
    for (const f of g.fish) this.fish(c, f, t);
    for (const p of g.pets) { c.save(); c.translate(p.x, p.y); if (p.k !== 'jelly' && p.k !== 'clam') c.scale(p.dir, 1); const need = p.k === 'octo' || p.k === 'shark' || p.k === 'whale' ? g.aliens.length > 0 : p.k === 'crab' ? g.coins.length > 2 : p.k !== 'clam'; D.pet(c, p.k, PETS[p.k].r, p.ph, { react: p.react > 0, act: p.act > 0, moody: p.k === 'shark' && p.mood < 60, open: p.open, ready: p.cd <= 0 && need }); c.restore(); }
    for (const o of g.coins) { if (o.rest > 6 && sin(o.rest * 14) > .35) continue; const r = 10 + o.k * 1.1, dark = g.ev?.k === 'surge'; c.save(); c.translate(o.x, o.y); if (dark || o.mult > 1.1 || o.k > 2) { c.globalCompositeOperation = 'lighter'; const q = c.createRadialGradient(0, 0, 2, 0, 0, r * 2.3); q.addColorStop(0, COINS[o.k].c + (dark ? 'aa' : '55')); q.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = q; c.fillRect(-r * 2.4, -r * 2.4, r * 4.8, r * 4.8); c.globalCompositeOperation = 'source-over'; } const z = 1 + o.up * .6; c.scale(z, z); D.coin(c, o.k, r, o.ph); c.restore(); }
    if (g.warn) { const w = g.warn, z = 1 - w.t / 4, r = 36 + z * 46; c.save(); c.translate(w.x, w.y); for (let i = 0; i < 4; i++) { c.rotate(t * (1.2 + i * .3)); c.strokeStyle = ['#ff5f7a', '#a04bff', '#ff9b5c', '#4a1f8a'][i]; c.lineWidth = 7 - i; c.beginPath(); c.arc(0, 0, r - i * 11, 0, PI * 1.45); c.stroke(); } c.restore(); }
    for (const a of g.aliens) this.alien(c, a);
    for (const b of g.bubbles) { c.save(); c.translate(b.x, b.y); D.bubble(c, b.r, b.buff, t); c.restore(); }
    this.effects(c, t); this.surface(c, t); this.overlay(c, t);
  }
  private fish(c: C, f: Game['fish'][number], t: number) {
    const g = this.g, s = SPECIES[f.sp].size[f.st], h = g.mode === 'demo' ? 0 : g.hungry(f), face = abs(f.face) < .16 ? .16 : f.face, combo = f.combo >= 3 && !h; c.save(); c.translate(f.x + (h === 2 ? sin(t * 30) * 1.2 : 0), f.y);
    if (f.st === 3 || combo) { c.globalCompositeOperation = 'lighter'; const q = c.createRadialGradient(0, 0, s * .4, 0, 0, s * 1.7); q.addColorStop(0, f.st === 3 ? 'rgba(255,205,70,.36)' : 'rgba(255,240,170,.24)'); q.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = q; c.fillRect(-s * 1.8, -s * 1.8, s * 3.6, s * 3.6); c.globalCompositeOperation = 'source-over'; }
    c.save(); c.scale(face, 1); c.rotate(max(-.35, min(.35, f.vy * .005))); const z = 1 + sin(min(1, f.grow) * PI) * .35; c.scale(z, z); D.fish(c, f.sp, f.m, f.st, s, f.ph, { hungry: h, hurt: f.hurt > 0, panic: f.panic > 0, happy: f.heart > 0 || f.dash > 0, eat: f.eat > 0, puff: f.puff, swim: f.dash > 0 || f.panic > 0 ? 18 : h === 2 ? 3.5 : 8 }); c.restore();
    if (combo) for (let i = 0; i < 3; i++) { const a = t * 1.6 + i * 2.1; D.star(c, cos(a) * s * 1.15, sin(a * 1.3) * s * .8, 3 + 2.5 * abs(sin(t * 4 + i)), '#fff3a8'); }
    if (f.shield > 0) { c.globalAlpha = min(1, f.shield) * .8; D.bubble(c, s * 1.25, null, t); c.globalAlpha = 1; }
    const mx = SPECIES[f.sp].hp[f.st]; if (f.hp < mx - 1 && g.mode !== 'demo') { c.fillStyle = 'rgba(12,20,40,.6)'; c.fillRect(-s * .7, s + 5, s * 1.4, 5); c.fillStyle = f.hp < mx * .4 ? '#ff5f5f' : '#7dea7a'; c.fillRect(-s * .7 + 1, s + 6, (s * 1.4 - 2) * max(0, f.hp / mx), 3); }
    if (h && f.sp && f.panic <= 0) { const y = -s - 15 + sin(t * 5) * 2; c.fillStyle = h === 2 ? '#ff5f5f' : '#fff6e2'; c.beginPath(); c.roundRect(-13, y - 10, 26, 19, 8); c.fill(); c.beginPath(); c.moveTo(-4, y + 8); c.lineTo(0, y + 14); c.lineTo(4, y + 8); c.fill(); c.save(); c.translate(0, y); if (SPECIES[f.sp].meat) { c.scale(.95, .95); D.fish(c, 'gupi', 0, 0, 7, 0); } else D.pellet(c, 0, 4.5, 0); c.restore(); }
    if (g.breedOn) { const ok = f.st > 0 && f.breedCd <= 0 && (!g.pick || g.pick.sp === f.sp); c.strokeStyle = g.pick === f ? '#ff7d9b' : ok ? '#ffffff' : 'rgba(255,255,255,.16)'; c.lineWidth = g.pick === f ? 4 : 2; c.setLineDash([7, 6]); c.lineDashOffset = -t * 18; c.beginPath(); c.arc(0, 0, s * 1.35, 0, TAU); c.stroke(); c.setLineDash([]); }
    c.restore();
  }
  private alien(c: C, a: Game['aliens'][number]) {
    const g = this.g, D0 = ALIENS[a.k], t = a.t, z = 1 - a.spawn / .6; c.save(); c.translate(a.x + (a.state === 'aim' ? sin(t * 60) * 4 : 0), a.y);
    if (a.state === 'aim') { c.strokeStyle = 'rgba(255,70,70,.55)'; c.lineWidth = a.r * 1.1; c.lineCap = 'round'; c.globalAlpha = .28 + .16 * sin(t * 22); c.beginPath(); c.moveTo(0, 0); c.lineTo(a.cx * 440, a.cy * 440); c.stroke(); c.globalAlpha = 1; }
    c.save(); const f = abs(a.face) < .2 ? .2 : a.face; c.scale(f * z, z); D.alien(c, a.k, a.r, t, { hit: a.hit > .06, state: a.state, sucked: a.sucked, blind: a.slow > 0, stun: a.stun > 0 }); c.restore(); c.restore();
    const w = a.spawn > 0 ? null : g.weak(a); if (w) { const p = 1 + .16 * sin(t * 9), q = c.createRadialGradient(w.x, w.y, 0, w.x, w.y, w.r); q.addColorStop(0, '#ffffff'); q.addColorStop(.35, '#ffe95c'); q.addColorStop(1, 'rgba(255,120,30,.15)'); c.fillStyle = q; c.beginPath(); c.arc(w.x, w.y, w.r * .8 * p, 0, TAU); c.fill(); c.strokeStyle = '#fff3a0'; c.lineWidth = 2; c.beginPath(); c.arc(w.x, w.y, w.r * p, 0, TAU); c.stroke(); }
    if (!D0.boss && a.k !== 'mini') { c.fillStyle = 'rgba(12,8,30,.65)'; c.fillRect(a.x - 30, a.y - a.r - 17, 60, 7); c.fillStyle = '#ff5f7a'; c.fillRect(a.x - 29, a.y - a.r - 16, 58 * max(0, a.hp / a.max), 5); }
  }
  private effects(c: C, t: number) {
    const g = this.g; c.lineCap = 'round';
    for (const p of g.parts) { const a = p.t / p.max; c.globalAlpha = a; if (p.k === 'ring') { c.strokeStyle = p.c; c.lineWidth = 2 + a * 4; c.beginPath(); c.arc(p.x, p.y, p.r * (1 - a * a * .85), 0, TAU); c.stroke(); } else if (p.k === 'heart') D.heart(c, p.x, p.y, p.r, p.c); else if (p.k === 'star') D.star(c, p.x, p.y, p.r * 1.7, p.c); else if (p.k === 'bub') { c.strokeStyle = p.c; c.lineWidth = 1.5; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.stroke(); } else if (p.k === 'skull') { const s = p.r; c.save(); c.translate(p.x, p.y); c.scale(1, -1); c.strokeStyle = '#fff'; c.lineWidth = s * .13; c.beginPath(); c.moveTo(-s, 0); c.lineTo(s * .4, 0); for (const x of [-.6, -.3, 0]) { c.moveTo(x * s, -s * .35); c.lineTo(x * s, s * .35); } c.moveTo(-s, 0); c.lineTo(-s * 1.3, -s * .35); c.moveTo(-s, 0); c.lineTo(-s * 1.3, s * .35); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(s * .65, 0, s * .36, 0, TAU); c.fill(); c.fillStyle = '#26324a'; c.beginPath(); c.arc(s * .75, 0, s * .1, 0, TAU); c.fill(); c.restore(); } else { c.globalAlpha = p.k === 'ink' ? a * .75 : a; c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.k === 'ink' ? p.r * (1.6 - a * .6) : p.r * a, 0, TAU); c.fill(); } }
    c.globalAlpha = 1; for (const b of g.beams) { const a = b.t / b.max, [x0, y0, x1, y1] = b.pts, line = () => { c.beginPath(); c.moveTo(x0, y0); if (b.zig) for (let i = 1; i < 8; i++) { const q = i / 8, o = sin(i * 12.9 + t * 90) * 11; c.lineTo(x0 + (x1 - x0) * q + o, y0 + (y1 - y0) * q - o); } c.lineTo(x1, y1); c.stroke(); }; c.globalAlpha = a * .45; c.strokeStyle = b.c; c.lineWidth = b.w * 2.4; line(); c.globalAlpha = a; c.lineWidth = b.w; line(); if (b.c !== '#2c1a4d') { c.strokeStyle = '#fff'; c.lineWidth = b.w * .35; line(); } } c.globalAlpha = 1;
    if (g.charge) { const q = g.charge, ox = g.turret(q.x), oy = g.surf - 6, d = Math.hypot(q.x - ox, q.y - oy) || 1; c.strokeStyle = `rgba(255,225,77,${.25 + q.t * .5})`; c.lineWidth = 1.5 + q.t * 3; c.setLineDash([10, 8]); c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + (q.x - ox) / d * 1600, oy + (q.y - oy) / d * 1600); c.stroke(); c.setLineDash([]); c.lineWidth = 6; c.strokeStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.arc(q.x, q.y, 42, 0, TAU); c.stroke(); c.strokeStyle = q.t >= 1 ? '#ffffff' : FORMS.rail.c; c.beginPath(); c.arc(q.x, q.y, 42, -PI / 2, -PI / 2 + q.t * TAU); c.stroke(); }
    c.textAlign = 'center'; c.lineJoin = 'round'; for (const f of g.floats) { c.globalAlpha = min(1, f.t * 2); c.font = `${f.z}px "Lilita One", sans-serif`; c.lineWidth = 4; c.strokeStyle = 'rgba(14,26,48,.75)'; c.strokeText(f.s, f.x, f.y); c.fillStyle = f.c; c.fillText(f.s, f.x, f.y); } c.globalAlpha = 1;
  }
  private surface(c: C, t: number) {
    const g = this.g, W = g.W, y = g.surf; c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.moveTo(0, y + 9); for (let x = 0; x <= W + 20; x += 20) c.lineTo(x, y + sin(x * .03 + t * 2) * 3 + sin(x * .011 - t * 1.3) * 3); c.lineTo(W + 20, y + 9); for (let x = W + 20; x >= 0; x -= 20) c.lineTo(x, y + 8 + sin(x * .026 + t * 1.6) * 3); c.fill(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2.5; c.beginPath(); for (let x = 0; x <= W + 20; x += 20) c.lineTo(x, y + sin(x * .03 + t * 2) * 3 + sin(x * .011 - t * 1.3) * 3); c.stroke();
    if (g.mode === 'demo') return; if (g.up.drone) { c.save(); c.translate(g.drone.x, y - 14); c.rotate(g.drone.vx * .0012); D.drone(c, g.up.drone, t, g.drone.cd <= 0); if (g.drone.cd > 0) { c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; c.beginPath(); c.arc(0, -5, 26, -PI / 2, -PI / 2 + (1 - g.drone.cd / 26) * TAU); c.stroke(); } c.restore(); }
    // Menara laser di kedua bibir tangki, bentuknya mengikuti senjata
    if (g.mode === 'adv') { const col = g.form ? FORMS[g.form].c : '#ff5f7a', hot = g.aliens.length > 0; for (const s of [0, 1]) { const x = s ? W - 26 : 26, tgt = g.charge ?? g.aliens[0]; c.save(); c.translate(x, y - 6); c.scale(1.45, 1.45); c.fillStyle = '#33424f'; c.beginPath(); c.arc(0, 0, 13, PI, TAU); c.fill(); c.rotate(tgt ? Math.atan2(tgt.y - y, tgt.x - x) : s ? 2.4 : .75); c.fillStyle = '#dce6eb'; const l = 14 + g.up.laser * 2; if (g.form === 'twin') { c.fillRect(0, -7, l, 5); c.fillRect(0, 2, l, 5); } else c.fillRect(0, -4, g.form === 'rail' ? l + 8 : l, 8); c.fillStyle = col; c.beginPath(); c.arc(0, 0, 7, 0, TAU); c.fill(); if (hot || g.boost > 0) { c.globalAlpha = .4 + .3 * sin(t * 9); c.beginPath(); c.arc(l, 0, 7, 0, TAU); c.fill(); } c.restore(); } }
  }
  private overlay(c: C, t: number) {
    const g = this.g, W = g.W, H = g.H;
    if (g.glass) { c.save(); c.globalCompositeOperation = g.glass === 'aegis' ? 'source-over' : 'lighter';
      if (g.glass === 'prism') { const q = c.createLinearGradient(0, g.surf, W, H), o = (t * .04) % .3; ['#ff5f7a', '#ffd23f', '#5fffa0', '#5fc8ff', '#c58bff'].forEach((x, i) => { q.addColorStop(min(1, .1 + i * .06 + o), x + '22'); q.addColorStop(min(1, .55 + i * .05 + o * .4), x + '26'); }); c.fillStyle = q; c.fillRect(0, g.surf, W, H); }
      else if (g.glass === 'thermal') { const q = c.createLinearGradient(0, H, 0, g.surf); q.addColorStop(0, `rgba(255,120,30,${.24 + .05 * sin(t * 1.5)})`); q.addColorStop(1, 'rgba(255,170,60,.03)'); c.fillStyle = q; c.fillRect(0, g.surf, W, H); }
      else { c.strokeStyle = GLASS.aegis.c; c.lineWidth = 1.4; const s = 34; for (let y = g.surf, j = 0; y < H + s; y += s * .87, j++) for (let x = (j & 1) * s * .75; x < W + s; x += s * 1.5) { const e = min(x, W - x, H - y) / 90; if (e > 1) continue; c.globalAlpha = (1 - max(0, e)) * (.4 + .2 * sin(t * 2 + x * .02 + j)); c.beginPath(); for (let i = 0; i < 7; i++) c.lineTo(x + cos(i * PI / 3) * s * .5, y + sin(i * PI / 3) * s * .5); c.stroke(); } } c.restore(); }
    if (g.syn > 0) { c.strokeStyle = `hsla(${t * 160 % 360},95%,75%,.8)`; c.lineWidth = 9; c.strokeRect(0, 0, W, H); }
    if (g.aliens.length || g.warn) { const p = .3 + .12 * sin(t * 5), q = c.createRadialGradient(W / 2, H / 2, min(W, H) * .38, W / 2, H / 2, max(W, H) * .68); q.addColorStop(0, 'rgba(200,20,50,0)'); q.addColorStop(1, `rgba(190,10,50,${p})`); c.fillStyle = q; c.fillRect(0, 0, W, H); }
  }
}
