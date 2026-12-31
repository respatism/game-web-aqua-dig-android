import * as C from './config';
import { Game, met, tracked } from './game';
import { T } from './i18n';
import { hash } from './world';
import * as S from './sprites';

const { W, H, OFF, DOCKX } = C, TAU = Math.PI * 2;
export class Renderer {
  private c: CanvasRenderingContext2D; private dark = document.createElement('canvas'); private dc = this.dark.getContext('2d')!;
  maxDpr = 2; ts = 48; vw = 0; vh = 0; dpr = 1; private camX = DOCKX; private camY = 0; private ang = 0; private yaw = S.YAW; private first = true;
  private ores: HTMLCanvasElement[] = [];
  constructor(private cv: HTMLCanvasElement, private g: Game) { this.c = cv.getContext('2d', { alpha: false })!; }

  private ox = 0; private oy = 0;
  /** Titik layar (px CSS) ke koordinat petak dunia. */
  /** `ago` (ms): baca layar seperti saat pemain membidik, karena kamera sudah bergeser ketika jari akhirnya menyentuh. */
  toWorld(x: number, y: number, ago = 0): [number, number] {
    let ox = this.ox, oy = this.oy; const t = performance.now() - ago, i = ago ? this.views.findIndex(q => q[0] >= t) : -1;
    if (i >= 0) { const b = this.views[i], a = this.views[Math.max(0, i - 1)], k = b[0] > a[0] ? Math.max(0, (t - a[0]) / (b[0] - a[0])) : 1; ox = a[1] + (b[1] - a[1]) * k; oy = a[2] + (b[2] - a[2]) * k; }
    return [(x * this.dpr - ox) / this.ts, (y * this.dpr - oy) / this.ts];
  }
  private views: [number, number, number][] = [];

  resize() {
    const w = innerWidth, h = innerHeight; this.dpr = Math.min(devicePixelRatio || 1, this.maxDpr);
    this.vw = this.cv.width = Math.max(1, Math.round(w * this.dpr)); this.vh = this.cv.height = Math.max(1, Math.round(h * this.dpr));
    this.ts = Math.round(Math.max(34, Math.min(Math.max(72, Math.min(w / W, h / 9.5)), Math.min(w / 8.6, h / 8))) * this.dpr);
    this.dark.width = Math.ceil(this.vw / 8); this.dark.height = Math.ceil(this.vh / 8);
    this.ores = C.ORES.map((_, i) => { const k = document.createElement('canvas'); k.width = k.height = this.ts; const x = k.getContext('2d')!; x.scale(this.ts, this.ts); x.translate(.5, .5); x.scale(.92, .92); S.ore(x, i); return k; });
    this.first = true;
  }

  draw(dt: number) {
    const { g, c, ts, vw, vh } = this, p = g.p, t = g.t, w = g.w, portrait = vh > vw;
    // Kamera
    const up = g.mode === 'title' ? 1 : Math.max(0, 1 - p.y / 10), low = portrait ? (vh / this.dpr < 700 ? .46 : .4) : .54, ax = .5, ay = low + ((portrait ? .5 : .56) - low) * up; // permukaan masuk layar perlahan
    const look = g.mode === 'play' && !g.input.aiming ? .8 : 0, tx = p.x + .5 + C.DX[p.dir] * look, ty = p.y + .5 + C.DY[p.dir] * look, k = this.first ? 1 : 1 - Math.exp(-dt * (g.mode === 'rise' ? 30 : 7)); this.first = false;
    this.camX += (tx - this.camX) * k; this.camY += (ty - ay * vh / ts - this.camY) * k;
    const half = vw / ts / 2; let cx = W <= half * 2 ? W / 2 : Math.max(half - .5, Math.min(W - half + .5, this.camX)); this.camX = W <= half * 2 ? this.camX : cx;
    const sh = g.shake * ts * .22, ox = Math.round(ax * vw - cx * ts + (Math.random() - .5) * sh), oy = Math.round(-this.camY * ts + (Math.random() - .5) * sh);
    const X = (x: number) => ox + x * ts, Y = (y: number) => oy + y * ts;
    this.ox = ox; this.oy = oy; this.views.push([performance.now(), ox, oy]); while (this.views.length > 40 || this.views[0][0] < performance.now() - 400) this.views.shift();
    const y0 = Math.floor(-oy / ts), y1 = Math.ceil((vh - oy) / ts), x0 = Math.floor(-ox / ts), x1 = Math.ceil((vw - ox) / ts);
    c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true;

    this.backdrop(X, Y, y0, y1); if (p.y < OFF + 4) this.shadow(X, Y);
    // Ubin
    const at = (x: number, y: number) => x < 0 || x >= W ? (y >= OFF - 1 ? C.BEDROCK : C.EMPTY) : y >= H ? C.BEDROCK : w.get(x, y);
    const op = (x: number, y: number) => !C.isSolid(at(x, y));
    const lights: number[] = []; // x, y, r, kekuatan
    const night = C.nightness(g.s.clock), lamp = g.st.light * (g.feverT > 0 ? 1.25 : 1) * (1 - night * .15) * (g.ink > 0 ? .5 : 1);
    for (let y = Math.max(y0, 2); y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const v = at(x, y); if (y < 0) continue;
      const b = v === C.HARD || v === C.BEDROCK ? C.biomeAt(y) : C.biomeAt(Math.max(OFF, Math.min(H - 1, y + Math.round((hash(x, y, 77) - .5) * 9)))), px = X(x), py = Y(y); // batas area berbaur
      if (v === C.EMPTY || v === C.BUBBLE || v === C.STATION) { if (y >= OFF) this.decor(x, y, b, px, py); if (v === C.BUBBLE) { c.save(); c.translate(px + ts * .5 + Math.sin(t * 2 + x) * ts * .05, py + ts * (.5 + Math.sin(t * 1.7 + y) * .06)); S.bubble(c, ts * .3); c.restore(); lights.push(x + .5, y + .5, 1.1, .5); } if (v === C.STATION) lights.push(x + .5, y + .3, 3.4, 1); continue; }
      const m = (op(x, y - 1) ? 1 : 0) | (op(x + 1, y) ? 2 : 0) | (op(x, y + 1) ? 4 : 0) | (op(x - 1, y) ? 8 : 0), vr = (hash(x, y) * 7) | 0;
      if (v === C.BEDROCK) { c.drawImage(S.tile(ts, b, C.HARD, vr, m), px, py); c.fillStyle = 'rgba(0,8,14,.55)'; c.fillRect(px, py, ts, ts); continue; }
      if (v === C.BOULDER || v === C.MINE || v === C.HEART || v === C.VENT || v === C.CHEST) {
        if (v !== C.VENT && v !== C.HEART && m !== 15) { c.globalAlpha = .55; c.drawImage(S.tile(ts, b, C.SOFT, vr, m), px, py); c.globalAlpha = 1; }
        const f = v === C.BOULDER ? g.falls.find(f => f.x === x && f.y === y && f.wait > 0) : undefined;
        c.save(); c.translate(px + (f ? Math.sin(t * 60) * ts * .05 : 0), py); c.scale(ts, ts); S.special(c, v, b, t, x, y); c.restore();
        if (v === C.HEART) lights.push(x + .5, y + .5, 4.5 + Math.sin(t * 4) * .3, 1);
        if (v === C.VENT) this.vent(x, y, X, Y, lights);
      } else if (v === C.MAGMA || v === C.RELIC || v === C.KELP || v === C.ICE) {
        c.save(); c.beginPath(); const R = ts * .3; c.roundRect(px, py, ts, ts, [m & 1 && m & 8 ? R : 0, m & 1 && m & 2 ? R : 0, m & 4 && m & 2 ? R : 0, m & 4 && m & 8 ? R : 0]); c.clip(); c.translate(px, py); c.scale(ts, ts); S.special(c, v, b, t, x, y); c.restore();
        if (v === C.MAGMA || v === C.RELIC) lights.push(x + .5, y + .5, v === C.MAGMA ? 1.5 : 1.2, v === C.MAGMA ? .8 : .45);
      } else {
        c.drawImage(S.tile(ts, b, v >= C.ORE ? C.MED : v, vr, m), px, py);
        if (v === C.ORE + C.TIDE) lights.push(x + .5, y + .5, 1.2, .6);
        if (v >= C.ORE) { c.drawImage(this.ores[v - C.ORE], px, py); const tw = Math.sin(t * 2.4 + hash(x, y) * 40); if (tw > .9) this.spark(px + ts * (.3 + hash(x, y, 3) * .4), py + ts * .3, ts * .22 * (tw - .9) * 10); }
      }
      if (g.dig0.x === x && g.dig0.y === y && g.dig0.k > 0) this.cracks(px, py, g.dig0.k, x + y);
    }
    // Stasiun
    for (let b = 1; b < C.ZONES; b++) { const y = OFF + b * C.ZONE; if (y < y0 - 2 || y > y1 + 2) continue; c.save(); c.translate(X(DOCKX + .5), Y(y + .5)); c.scale(ts, ts); S.station(c, g.s.stations.includes(b), t); c.restore(); }
    this.currents(X, Y, x0, x1, y0, y1);
    if (g.ev) { // acara
      const e = g.ev, k = e.d.id;
      if (k === 'whale') for (const [dx, dy, z] of [[-2.2, -.7, 1.6], [-1.5, .75, 1.3], [0, 0, 3.4]]) { c.save(); c.translate(X(e.x + .5 + dx * e.dir), Y(e.y + .5 + dy + Math.sin(t * .9 + dx) * .15)); c.scale(ts * z * e.dir, ts * z); S.whale(c, t + dx); c.restore(); }
      if (k === 'wreck') { c.save(); c.globalAlpha = Math.min(1, e.t / 6); c.translate(X(e.x + .5), Y(e.y + .5 + Math.sin(t * .7) * .08)); c.scale(ts, ts); S.wreck(c, t, e.n); c.restore(); lights.push(e.x + .5, e.y + .5, 3, .8); }
    }
    // Barang melayang, batu jatuh, bom
    for (const i of g.items) if (i.y > y0 - 1 && i.y < y1 + 1) { c.drawImage(this.ores[i.t], X(i.x) + ts * .12, Y(i.y) + ts * (.12 + Math.sin(t * 3 + i.x) * .05), ts * .76, ts * .76); lights.push(i.x + .5, i.y + .5, i.t >= C.MOON ? 1.7 : .7, i.t === C.MOON ? .9 : .4); }
    for (const f of g.falls) if (f.wait <= 0) { c.save(); c.translate(X(f.x), Y(f.y)); c.scale(ts, ts); S.special(c, C.BOULDER, C.biomeAt(Math.floor(f.y)), t, 0, 0); c.restore(); }
    for (const b of g.bombs) {
      const q = 1 - b.t / b.max, r = .3 + Math.sin(t * (12 + q * 30)) * .04; c.fillStyle = `rgba(255,70,50,${.12 + .1 * Math.sin(t * 25)})`; c.beginPath(); c.arc(X(b.x + .5), Y(b.y + .5), b.r * ts, 0, TAU); c.fill();
      c.save(); c.translate(X(b.x + .5), Y(b.y + .5)); c.scale(ts, ts); if (b.mine) { c.translate(-.5, -.5); S.special(c, C.MINE, 1, t * 4, 0, 0); } else { c.fillStyle = '#1b2a33'; c.beginPath(); c.arc(0, .05, r, 0, TAU); c.fill(); c.fillStyle = '#e4563f'; c.fillRect(-r, 0, r * 2, .1); c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(0, -.28, .08, 0, TAU); c.fill(); } c.restore(); lights.push(b.x + .5, b.y + .5, 1.5, .8);
    }
    for (const q of g.creatures) {
      c.save(); c.translate(X(q.x + .5), Y(q.y + .5)); c.scale(ts, ts); if (q.d.beh !== 'drift') { if (q.dir === 3) c.scale(-1, 1); else if (q.d.key === 'eel' || q.d.key === 'worm') { if (q.dir === 0) c.rotate(-Math.PI / 2); if (q.dir === 2) c.rotate(Math.PI / 2); } }
      if (q.hit > 0) c.translate((Math.random() - .5) * .1, 0); { const z = q.d === C.BOSS ? 1.55 : q.alpha ? 1.25 : 1.08; c.scale(z, z); } if (q.alpha || q.d === C.BOSS) { const a = c.createRadialGradient(0, 0, .1, 0, 0, .62); a.addColorStop(0, 'rgba(255,50,60,.75)'); a.addColorStop(1, 'rgba(255,50,60,0)'); c.fillStyle = a; c.fillRect(-.62, -.62, 1.24, 1.24); } S.creature(c, q.d.key, q.t, q.mad, '#8dffd2'); c.restore();
      if (q.hp < q.max) { c.fillStyle = 'rgba(0,20,28,.7)'; c.fillRect(X(q.x + .2), Y(q.y) - ts * .04, ts * .6, ts * .1); c.fillStyle = '#ff6a5c'; c.fillRect(X(q.x + .22), Y(q.y) - ts * .02, ts * .56 * Math.max(0, q.hp / q.max), ts * .06); }
      if (q.alpha || q.d === C.BOSS) lights.push(q.x + .5, q.y + .5, 1.6, .85); else if (q.d.key === 'squid') lights.push(q.x + .5, q.y + .5, 1, .5);
      if (q.d.key === 'angler') lights.push(q.x + .5 + (q.dir === 3 ? -.5 : .5), q.y + .15, 1.7, .9); else if (q.d.key === 'worm') lights.push(q.x + .5, q.y + .5, 1.3, .7); else if (q.d.key === 'jelly' || (q.d.key === 'eel' && q.mad)) lights.push(q.x + .5, q.y + .5, 1.1, .5);
    }
    if (g.mode !== 'dead') this.player(X, Y, dt);
    this.parts(X, Y);
    this.motes(X, Y);
    this.darkness(X, Y, lights, lamp, night);
    this.sunbeams(X, Y, night);
    this.overlay(X, Y, x0, x1, y0, y1, lamp);
  }

  private spark(x: number, y: number, r: number) { const c = this.c; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill(); }
  private cracks(px: number, py: number, k: number, s: number) {
    const { c, ts } = this; c.strokeStyle = 'rgba(10,15,20,.65)'; c.lineWidth = ts * .05; c.lineCap = 'round'; c.beginPath();
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + s, r = ts * .48 * k * (.7 + hash(i, s) * .4), mx = px + ts / 2 + Math.cos(a + .35) * r * .5, my = py + ts / 2 + Math.sin(a + .35) * r * .5; c.moveTo(px + ts / 2, py + ts / 2); c.lineTo(mx, my); c.lineTo(px + ts / 2 + Math.cos(a) * r, py + ts / 2 + Math.sin(a) * r); } c.stroke();
  }
  private decor(x: number, y: number, b: number, px: number, py: number) {
    const w = this.g.w; if (!w.nat[y * W + x] || !w.solid(x, y + 1) || w.get(x, y + 1) === C.VENT) return;
    const h = hash(x, y, 9), { c, ts } = this, t = this.g.t, bx = px + ts * .5, by = py + ts * 1.04;
    if (h > .8) { c.fillStyle = 'rgba(225,250,255,.4)'; for (let i = 0; i < 4; i++) { const q = (t * .3 + i / 4 + h * 9) % 1; c.beginPath(); c.arc(bx + Math.sin(q * 9 + x) * ts * .1, by - q * ts * 1.7, ts * .045 * (1 - q * .5), 0, TAU); c.fill(); } } // gelembung kecil dari dasar
    if (h > .5) return; c.lineCap = 'round';
    if (b === 0 || b === 4) this.weed(bx, by, ts * (.5 + h), b === 0 ? ['#2fa86a', '#e0547e'][h > .25 ? 1 : 0] : '#55d6a8', x);
    else if (b === 2) { for (let i = 0; i < 3; i++) { const q = (i - 1) * ts * .2; c.fillStyle = i === 1 ? '#8ff4ff' : '#c98bff'; c.beginPath(); c.moveTo(bx + q - ts * .09, by); c.lineTo(bx + q * 1.5, by - ts * (.35 + h * .6 - Math.abs(i - 1) * .15)); c.lineTo(bx + q + ts * .09, by); c.fill(); } }
    else if (b === 1) { c.strokeStyle = '#3e2a1a'; c.lineWidth = ts * .1; c.beginPath(); c.arc(bx, by, ts * (.3 + h * .3), Math.PI, Math.PI * 1.55); c.stroke(); }
    else { c.fillStyle = `rgba(255,130,50,${.4 + .3 * Math.sin(t * 3 + x)})`; for (let i = 0; i < 3; i++) { const q = (t * .25 + i / 3 + h) % 1; c.beginPath(); c.arc(bx + Math.sin(q * 6 + i) * ts * .2, by - q * ts, ts * .05 * (1 - q), 0, TAU); c.fill(); } }
  }
  private weed(x: number, y: number, len: number, col: string, s: number) { const { c, ts } = this, t = this.g.t; c.strokeStyle = col; for (let i = -1; i <= 1; i++) { const l = len * (1 - Math.abs(i) * .3), sw = Math.sin(t * 1.4 + s + i) * ts * .13; c.lineWidth = ts * (.1 - Math.abs(i) * .02); c.beginPath(); c.moveTo(x + i * ts * .13, y); c.bezierCurveTo(x + i * ts * .2 - sw, y - l * .4, x + i * ts * .22 + sw, y - l * .7, x + i * ts * .26 + sw * 1.5, y - l); c.stroke(); } }
  private vent(x: number, y: number, X: (n: number) => number, Y: (n: number) => number, lights: number[]) {
    const g = this.g, { c, ts } = this, ph = g.ventPhase(x, y), n = g.ventReach(x, y); if (!ph || !n) return;
    if (ph === 1) { for (let i = 0; i < 4; i++) { const q = (g.t * 2 + i / 4) % 1; c.save(); c.translate(X(x + .35 + hash(i, x) * .3), Y(y - q * .9)); S.bubble(c, ts * .07 * (1.2 - q)); c.restore(); } return; }
    for (let i = 0; i < 3; i++) { c.fillStyle = ['rgba(255,140,60,.4)', 'rgba(255,205,120,.55)', 'rgba(255,255,235,.8)'][i]; const wd = ts * (.42 - i * .13); c.beginPath(); c.moveTo(X(x + .5) - wd * .5, Y(y + .1)); for (let j = 0; j <= 6; j++) c.lineTo(X(x + .5) - wd * (.6 + j * .08) + Math.sin(g.t * 22 + j * 2 + i) * ts * .05, Y(y - n * j / 6)); for (let j = 6; j >= 0; j--) c.lineTo(X(x + .5) + wd * (.6 + j * .08) + Math.sin(g.t * 24 + j * 2 + i) * ts * .05, Y(y - n * j / 6)); c.fill(); }
    lights.push(x + .5, y - n / 2, n * .8 + .6, .8);
  }

  /** Warna air pada kedalaman `d` petak, berbaur mulus dari pantai sampai dasar palung. */
  private hue(d: number, k: 'back' | 'dark', night = 0) {
    const st: [number, string][] = [[-6, k === 'back' ? '#4fd3d6' : '#2cbccb'], [0, k === 'back' ? '#2aa3b4' : '#14a0b4'], ...C.BIOMES.map((b, i) => [i * C.ZONE + C.ZONE / 2, k === 'dark' && !i ? '#0a6a80' : b[k]] as [number, string])];
    const i = Math.max(1, st.findIndex(q => q[0] > d)), hi = d >= st[st.length - 1][0] ? st.length - 1 : i, [a, u] = st[hi - 1], [b, v] = st[hi], q = Math.max(0, Math.min(1, (d - a) / (b - a)));
    return [1, 3, 5].map(j => { const m = parseInt(u.slice(j, j + 2), 16), n = parseInt(v.slice(j, j + 2), 16); const h = m + (n - m) * q; return Math.round(h + ([5, 16, 48][(j - 1) / 2] - h) * night * .8 * Math.max(0, 1 - d / 150)); }).join();
  }
  private beam = document.createElement('canvas'); private bc = this.beam.getContext('2d')!; // berkas lembut cukup digambar 1/8 ukuran
  /** Berkas matahari (bulan di malam hari) menembus air: makin dekat permukaan makin kuat, jadi arah naik selalu terasa. */
  private sunbeams(X: (n: number) => number, Y: (n: number) => number, night: number) {
    const { c, ts, vw, vh, g } = this, t = g.t, s = (sy: number) => Math.max(0, 1 - Math.max(0, (sy - Y(OFF)) / ts) / 62), y0 = Math.max(0, Y(OFF - 1)), top = s(y0); if (top <= 0 || y0 >= vh) return;
    const mid = (vh / 2 - Y(0)) * .3, P = vw + ts * 9, col = night > .5 ? '170,200,255' : '215,255,240', f = 1 - night * .55, k = 1 / 8, l = this.beam, x2 = this.bc;
    if (l.width !== Math.ceil(vw * k) || l.height !== Math.ceil(vh * k)) { l.width = Math.ceil(vw * k); l.height = Math.ceil(vh * k); }
    x2.setTransform(1, 0, 0, 1, 0, 0); x2.clearRect(0, 0, l.width, l.height); x2.setTransform(k, 0, 0, k, 0, 0); const gr = x2.createLinearGradient(0, y0, 0, vh); for (let i = 0; i <= 3; i++) { const v = s(y0 + (vh - y0) * i / 3); gr.addColorStop(i / 3, `rgba(${col},${.21 * f * v * v})`); }
    x2.fillStyle = gr;
    for (let i = 0; i < 6; i++) { const x = ((((i + hash(i, 6) * .7) * P / 6 + X(0) + mid + Math.sin(t * .22 + i * 2) * ts) % P) + P) % P - ts * 4.5, w = ts * (.7 + hash(i, 7) * 1.5), q = vh / 2; x2.globalAlpha = .55 + .45 * Math.sin(t * .6 + i * 1.9); x2.beginPath(); x2.moveTo(x - (q - y0) * .3 - w * .4, y0); x2.lineTo(x - (q - y0) * .3 + w * .4, y0); x2.lineTo(x + q * .3 + w, vh); x2.lineTo(x + q * .3 - w, vh); x2.fill(); }
    x2.globalAlpha = 1; const sy = Math.floor(y0 * k); if (l.height <= sy) return; c.globalCompositeOperation = 'lighter'; c.drawImage(l, 0, sy, l.width, l.height - sy, 0, sy / k, l.width / k, (l.height - sy) / k); c.globalCompositeOperation = 'source-over';
  }
  private amberT = -9; private amberN = 0;
  /** Sisa ambar, dihitung ulang sekali sedetik saja. */
  private amber() { if (Math.abs(this.g.t - this.amberT) > 1) { this.amberT = this.g.t; this.amberN = this.g.tideLeft; } return this.amberN; }
  private step = -1; private pulse = 0;
  /** Garis tiap 50 m dan pengukur tipis di tepi kanan: posisi kapal antara permukaan dan dasar palung. */
  private gauge(Y: (n: number) => number) {
    const { c, vw, vh, dpr, ts, g } = this, p = g.p, port = vh > vw; if (g.mode !== 'play' && g.mode !== 'rise') return;
    const lab = (s: string, x: number, y: number, al: CanvasTextAlign) => { c.font = `800 ${12 * dpr}px "Nunito Variable", sans-serif`; c.textAlign = al; c.lineJoin = 'round'; c.lineWidth = 3 * dpr; c.strokeStyle = 'rgba(6,34,43,.8)'; c.fillStyle = '#dff6f2'; c.strokeText(s, x, y); c.fillText(s, x, y); };
    const min = (port ? 225 : 150) * dpr, y1 = vh * (port ? (g.input.mode === 'dpad' ? .6 : .8) : .92), y0 = port ? Math.max(vh * .36, 268 * dpr) : vh * .46, big = vw / dpr > 1000 ? 1.35 : 1, x = vw - 11 * dpr, at = (d: number) => y0 + (y1 - y0) * Math.max(0, Math.min(1, d / (C.ZONES * C.ZONE)));
    for (let d = 0; d < C.ZONES * C.ZONE; d += 25) { const sy = Y(OFF + d); if (sy < min || sy > vh) continue; c.globalAlpha = .75; c.strokeStyle = 'rgba(223,246,242,.4)'; c.lineWidth = 1.5 * dpr; c.setLineDash([ts * .22, ts * .3]); c.beginPath(); c.moveTo(52 * dpr, sy); c.lineTo(vw - 26 * dpr, sy); c.stroke(); c.setLineDash([]); lab(`${d * C.M} m`, 8 * dpr, sy + 4 * dpr, 'left'); }
    c.globalAlpha = .85; c.lineCap = 'round'; c.strokeStyle = 'rgba(6,34,43,.8)'; c.lineWidth = 14 * dpr; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke(); c.lineCap = 'butt'; c.lineWidth = 9 * dpr;
    for (let b = 0; b < C.ZONES; b++) { c.strokeStyle = C.BIOMES[b].accent; c.globalAlpha = p.y >= OFF + b * C.ZONE - 6 && p.y < OFF + (b + 1) * C.ZONE ? 1 : .5; c.beginPath(); c.moveTo(x, at(b * C.ZONE) + dpr); c.lineTo(x, at((b + 1) * C.ZONE) - dpr); c.stroke(); }
    c.globalAlpha = 1; c.fillStyle = '#ffd23f'; if (g.s.best > 0) c.fillRect(x - 7 * dpr, at(g.s.best / C.M) - 1.5 * dpr, 14 * dpr, 3 * dpr); // rekor terdalam
    for (const b of g.s.stations) { c.fillStyle = '#06222b'; c.beginPath(); c.arc(x, at(b * C.ZONE), 5 * dpr, 0, TAU); c.fill(); c.fillStyle = '#5cffc4'; c.beginPath(); c.arc(x, at(b * C.ZONE), 3 * dpr, 0, TAU); c.fill(); }
    // Pasang Emas menyala di zonanya, acara berdenyut di kedalamannya
    if (g.s.tide.zone >= 0 && this.amber()) { const a = at(g.s.tide.zone * C.ZONE), b = at((g.s.tide.zone + 1) * C.ZONE); c.globalAlpha = .65 + .35 * Math.sin(g.t * 3); c.strokeStyle = '#ffc24d'; c.lineWidth = 2.5 * dpr; c.beginPath(); c.roundRect(x - 7 * dpr, a, 14 * dpr, b - a, 4 * dpr); c.stroke(); c.globalAlpha = 1; c.save(); c.translate(x - 15 * dpr, (a + b) / 2); c.scale(19 * dpr, 19 * dpr); S.ore(c, C.TIDE); c.restore(); }
    if (g.ev) { const ey = at(g.ev.y - OFF), r = (6 + 2 * Math.sin(g.t * 6)) * dpr; c.fillStyle = '#06222b'; c.beginPath(); c.arc(x, ey, r + 2.5 * dpr, 0, TAU); c.fill(); c.fillStyle = g.ev.d.col; c.beginPath(); c.arc(x, ey, r, 0, TAU); c.fill(); }
    const tq = tracked(g.s)?.g, td = tq?.k === 'depth' ? tq.n / C.M : tq?.k === 'station' ? tq.n * C.ZONE : tq?.k === 'heart' ? C.ZONES * C.ZONE : 0;
    if (td && !met(g.s, tq)) { const fy = at(td); c.strokeStyle = '#fff'; c.lineWidth = 2 * dpr; c.beginPath(); c.moveTo(x, fy); c.lineTo(x - 17 * dpr, fy); c.lineTo(x - 17 * dpr, fy - 13 * dpr); c.stroke(); c.fillStyle = '#ff5a4e'; c.beginPath(); c.moveTo(x - 17 * dpr, fy - 14 * dpr); c.lineTo(x - 28 * dpr, fy - 10 * dpr); c.lineTo(x - 17 * dpr, fy - 6 * dpr); c.fill(); }
    // Label kedalaman menempel di pengukur: membesar tiap 50 m, emas saat memecahkan rekor
    const m = p.y < OFF - .5 ? 0 : C.depthM(Math.round(p.y)), step = Math.floor(m / 50); if (step !== this.step) { if (this.step >= 0) this.pulse = 1; this.step = step; } this.pulse = Math.max(0, this.pulse - .022);
    const py = at(p.y - OFF), rec = m > 20 && m >= g.s.best, z = 1 + Math.sin(Math.min(1, this.pulse) * Math.PI) * .45, txt = `${m} m`; c.save(); c.translate(x - 9 * dpr, py); c.scale(z * dpr * big, z * dpr * big); c.font = '900 16px "Nunito Variable", sans-serif'; const wd = c.measureText(txt).width + 16;
    c.fillStyle = rec || this.pulse > 0 ? '#ffd23f' : '#fff'; c.strokeStyle = '#06222b'; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-8, -7); c.lineTo(-8, -13); c.lineTo(-8 - wd, -13); c.lineTo(-8 - wd, 13); c.lineTo(-8, 13); c.lineTo(-8, 7); c.closePath(); c.stroke(); c.fill(); c.fillStyle = '#06303b'; c.textAlign = 'center'; c.fillText(txt, -8 - wd / 2, 5.5); c.restore();
  }
  private backdrop(X: (n: number) => number, Y: (n: number) => number, y0: number, y1: number) {
    const { c, vw, vh, ts } = this, t = this.g.t;
    // Dinding belakang bergradasi antar bioma
    const gr = c.createLinearGradient(0, 0, 0, vh), depth = (sy: number) => (sy - Y(0)) / ts;
    for (let i = 0; i <= 4; i++) { const d = depth(vh * i / 4); gr.addColorStop(i / 4, `rgb(${this.hue(d - OFF, 'back')})`); }
    c.fillStyle = gr; c.fillRect(0, 0, vw, vh);
    for (let y = Math.max(OFF, y0); y <= y1; y++) for (let x = -1; x < W + 1; x += 2) { const h = hash(x, y, 21); if (h > .55) continue; c.fillStyle = h > .27 ? 'rgba(0,0,0,.13)' : 'rgba(255,255,255,.045)'; c.beginPath(); c.ellipse(X(x + h * 3), Y(y + .5), ts * (.4 + h), ts * (.2 + h * .4), 0, 0, TAU); c.fill(); }
    if (y0 > OFF + 2) return;
    // Air dangkal: berkas cahaya dan siluet
    c.save(); c.beginPath(); c.rect(0, Y(0), vw, Y(OFF) - Y(0)); c.clip();
    c.fillStyle = 'rgba(12,110,130,.45)'; c.beginPath(); c.moveTo(0, Y(OFF)); for (let i = 0; i <= 12; i++) c.lineTo(vw * i / 12, Y(OFF - 1.2 - 1.4 * Math.abs(Math.sin(i * 1.7 + 1)))); c.lineTo(vw, Y(OFF)); c.fill();
    for (let i = 0; i < 6; i++) { const x = X(i * 4 + Math.sin(t * .3 + i) * .6); c.fillStyle = `rgba(230,255,240,${.09 + .04 * Math.sin(t + i * 2)})`; c.beginPath(); c.moveTo(x, Y(0)); c.lineTo(x + ts * 1.3, Y(0)); c.lineTo(x + ts * 3.4, Y(OFF)); c.lineTo(x + ts * .8, Y(OFF)); c.fill(); }
    for (let i = 0; i < 7; i++) { const s = hash(i, 3), x = ((t * (.4 + s * .5) + i * 5) % (W + 6)) - 3, y = 1.8 + s * 2.8 + Math.sin(t + i) * .15; c.fillStyle = ['#ff8a5c', '#ffd23f', '#f7f3e6'][i % 3]; c.beginPath(); c.ellipse(X(x), Y(y), ts * .16, ts * .09, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(X(x) - ts * .13, Y(y)); c.lineTo(X(x) - ts * .26, Y(y) - ts * .08); c.lineTo(X(x) - ts * .26, Y(y) + ts * .08); c.fill(); }
    c.restore();
    for (let x = 0; x < W; x++) if (this.g.w.solid(x, OFF) && hash(x, 1, 4) > .45) this.weed(X(x + .5), Y(OFF) + 2, ts * (.5 + hash(x, 2, 4) * 1.1), ['#2fa86a', '#e0547e', '#f08a3c'][(hash(x, 3, 4) * 3) | 0], x);
    if (Y(0) < 0) return;
    // Langit: siang ke malam, warna bukit mengikuti musim
    const ni = C.nightness(this.g.s.clock), se = this.g.season, day = this.g.s.clock % C.DAY / C.DAY;
    const sky = c.createLinearGradient(0, Y(-11), 0, Y(0)); sky.addColorStop(0, '#2a86b8'); sky.addColorStop(.55, '#8fd6d8'); sky.addColorStop(1, '#ffe2a6'); c.fillStyle = sky; c.fillRect(0, 0, vw, Y(0)); if (ni > 0) { const nk = c.createLinearGradient(0, Y(-11), 0, Y(0)); nk.addColorStop(0, `rgba(7,14,44,${ni * .97})`); nk.addColorStop(1, `rgba(38,52,110,${ni * .93})`); c.fillStyle = nk; c.fillRect(0, 0, vw, Y(0)); for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(255,255,255,${ni * (.4 + .5 * Math.sin(t * 2 + i))})`; const r = ts * (.02 + hash(i, 5) * .025); c.fillRect(X(hash(i, 1) * 30 - 4), Y(-1.5 - hash(i, 2) * 9), r * 2, r * 2); } }
    c.save(); c.beginPath(); c.rect(0, 0, vw, Y(0)); c.clip();
    { const sy = Math.max(-1.4, ni * 2.6 - 1.4 - Math.sin(Math.min(1, day / C.NIGHT0) * Math.PI) * 1.4 * (1 - ni)), sunY = ni > 0 ? sy : -1.4 - Math.sin(Math.min(1, day / C.NIGHT0) * Math.PI) * 1.4; if (ni < 1) { c.fillStyle = 'rgba(255,250,215,.35)'; c.beginPath(); c.arc(X(DOCKX - 3), Y(sunY), ts * 1.9, 0, TAU); c.fill(); c.fillStyle = se === 1 ? '#ffe27a' : '#fff4c2'; c.beginPath(); c.arc(X(DOCKX - 3), Y(sunY), ts * (se === 1 ? 1.5 : 1.25), 0, TAU); c.fill(); } if (ni > 0) { const my = Y(1.2 - ni * 5); c.fillStyle = `rgba(200,220,255,${ni * .18})`; c.beginPath(); c.arc(X(DOCKX + 3), my, ts * 1.5, 0, TAU); c.fill(); c.fillStyle = '#eef4ff'; c.beginPath(); c.arc(X(DOCKX + 3), my, ts * .85, 0, TAU); c.fill(); c.fillStyle = '#c5d3ee'; for (const [a, b, r] of [[-.25, -.2, .18], [.3, .1, .13], [-.1, .35, .1]]) { c.beginPath(); c.arc(X(DOCKX + 3 + a), my + b * ts, ts * r, 0, TAU); c.fill(); } } }
    c.restore();
    c.fillStyle = se === 2 ? 'rgba(120,130,150,.85)' : `rgba(255,255,255,${.85 - ni * .65})`; for (let i = 0; i < 5; i++) { const x = ((i * 6.3 + t * .12) % (W + 8)) - 4, y = -4.2 - hash(i, 8) * 4; for (const [a, b, r] of [[0, 0, .55], [.6, .12, .42], [-.6, .14, .4], [.1, .2, .5]]) { c.beginPath(); c.ellipse(X(x + a), Y(y + b), ts * r * 1.2, ts * r * .7, 0, 0, TAU); c.fill(); } }
    const hill = ([['#7cc48a', '#4fa873'], ['#5fb0a8', '#3f9690'], ['#d99a5c', '#b8703f'], ['#e4f2f7', '#bfdbe6']] as const)[se]; c.fillStyle = hill[0]; c.beginPath(); c.moveTo(X(-3), Y(0)); c.quadraticCurveTo(X(2), Y(-2.6), X(6.5), Y(0)); c.fill(); c.fillStyle = hill[1]; c.beginPath(); c.moveTo(X(14), Y(0)); c.quadraticCurveTo(X(19), Y(-3.4), X(25), Y(0)); c.fill();
    this.weather(X, Y);
    this.ship(X, Y);
    for (let k = 0; k < 2; k++) { c.fillStyle = k ? 'rgba(79,211,214,.95)' : 'rgba(235,255,250,.9)'; c.beginPath(); c.moveTo(0, Y(.4)); for (let i = 0; i <= 40; i++) c.lineTo(vw * i / 40, Y(-.04 + k * .1) + Math.sin(i * .9 + t * 1.8 + k) * ts * .06); c.lineTo(vw, Y(.4)); c.fill(); }
  }
  /** Cuaca musiman di atas laut. */
  private weather(X: (n: number) => number, Y: (n: number) => number) {
    const { c, ts, g } = this, t = g.t, se = g.season, ni = C.nightness(g.s.clock); if (ni > 0) { c.fillStyle = `rgba(10,18,50,${ni * .32})`; c.fillRect(0, 0, this.vw, Y(0)); }
    if (se === 1) return;
    for (let i = 0; i < (se === 2 ? 46 : 30); i++) {
      const sp = se === 2 ? 1.5 : .1 + hash(i, 7) * .08, q = (t * sp + hash(i, 3)) % 1, x = (hash(i, 9) * (W + 8) - 4 + (se === 2 ? -q * 2 : Math.sin(t + i) * .5 + q * 2)), px = X(x), py = Y(-10 + q * 10);
      if (se === 2) { c.strokeStyle = 'rgba(200,225,240,.45)'; c.lineWidth = ts * .025; c.beginPath(); c.moveTo(px, py); c.lineTo(px - ts * .09, py + ts * .42); c.stroke(); }
      else { c.fillStyle = se === 0 ? '#ffb7d2' : '#fff'; c.save(); c.translate(px, py); c.rotate(t + i); c.beginPath(); c.ellipse(0, 0, ts * .075, ts * (se === 0 ? .04 : .075), 0, 0, TAU); c.fill(); c.restore(); }
    }
  }
  /** Butiran di dalam air, tanda musim yang tetap terlihat di kedalaman. */
  private motes(X: (n: number) => number, Y: (n: number) => number) {
    const { c, ts, vw, vh, g } = this, t = g.t, se = g.season, top = Math.max(0, Y(.3)), px = 14 * ts, py = 18 * ts, ox = X(0), oy = Y(0);
    for (let i = 0; i < 26; i++) {
      const v = (se === 3 ? .5 : se === 2 ? .35 : -.25) * (.6 + hash(i, 2)), x = (((hash(i, 11) * px + ox * .8 + Math.sin(t * .7 + i) * ts * .5) % px) + px) % px, y = (((hash(i, 12) * py + oy * .8 + t * v * ts) % py) + py) % py; if (x > vw || y > vh || y < top) continue;
      c.fillStyle = ['rgba(150,240,140,.55)', 'rgba(255,205,110,.5)', 'rgba(255,150,70,.6)', 'rgba(235,250,255,.75)'][se]; c.save(); c.translate(x, y); c.rotate(t * .6 + i); c.beginPath(); c.ellipse(0, 0, ts * (.03 + hash(i, 4) * .035), ts * (se === 2 ? .02 : .03 + hash(i, 4) * .035), 0, 0, TAU); c.fill(); c.restore();
    }
  }
  private ship(X: (n: number) => number, Y: (n: number) => number) {
    const { c, ts } = this, t = this.g.t; c.save(); c.translate(X(DOCKX + .5), Y(-.02) + Math.sin(t * 1.3) * ts * .05); c.rotate(Math.sin(t * .9) * .012); c.scale(ts, ts); c.lineCap = 'round';
    const f = (k: string, ...p: number[]) => { c.fillStyle = k; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.fill(); };
    f('#0e3a47', -2.7, -.62, 2.9, -.62, 2.25, .3, -2.2, .3); f('#e4563f', -2.58, -.5, 2.72, -.5, 2.5, -.18, -2.42, -.18); f('#fff3dc', -2.42, -.18, 2.5, -.18, 2.42, -.06, -2.37, -.06);
    f('#fff3dc', -2, -.62, -1.9, -1.5, -.2, -1.5, -.1, -.62); f('#d9c9a8', -.55, -.62, -.6, -1.5, -.2, -1.5, -.1, -.62); f('#0e3a47', -2.1, -1.5, -2.02, -1.68, -.05, -1.68, 0, -1.5);
    for (const x of [-1.62, -1.05]) { c.fillStyle = '#0e3a47'; c.beginPath(); c.arc(x, -1.08, .2, 0, TAU); c.fill(); c.fillStyle = '#ffd97a'; c.beginPath(); c.arc(x, -1.08, .14, 0, TAU); c.fill(); }
    f('#ffc933', -1.4, -1.68, -1.35, -2.25, -.95, -2.25, -.9, -1.68); f('#0e3a47', -1.36, -2.12, -1.35, -2.25, -.95, -2.25, -.94, -2.12);
    for (let i = 0; i < 3; i++) { const q = (t * .3 + i / 3) % 1; c.fillStyle = `rgba(255,255,255,${.55 * (1 - q)})`; c.beginPath(); c.arc(-1.15 + q * .8, -2.4 - q * 1.1, .12 + q * .25, 0, TAU); c.fill(); }
    // Derek
    c.strokeStyle = '#0e3a47'; c.lineWidth = .17; c.beginPath(); c.moveTo(1.7, -.62); c.lineTo(1.7, -2.1); c.lineTo(.3, -2.45); c.stroke(); c.strokeStyle = '#ffc933'; c.lineWidth = .1; c.beginPath(); c.moveTo(1.7, -.66); c.lineTo(1.7, -2.1); c.lineTo(.3, -2.45); c.stroke(); c.lineWidth = .06; c.beginPath(); c.moveTo(1.7, -1.4); c.lineTo(1.05, -2.26); c.stroke(); c.strokeStyle = '#0e3a47'; c.lineWidth = .035; c.beginPath(); c.moveTo(.32, -2.42); c.lineTo(.32, -.95); c.stroke(); c.beginPath(); c.arc(.32, -.86, .09, -1.2, 2.4); c.stroke();
    const fl = Math.sin(t * 5) * .06; f('#0e3a47', 2.42, -.62, 2.42, -1.75, 2.48, -1.75, 2.48, -.62); f('#e4563f', 2.48, -1.75, 3.1, -1.62 + fl, 2.48, -1.35);
    f('#b5763c', .75, -.62, .75, -1.05, 1.35, -1.05, 1.35, -.62); f('#8a5426', .75, -.86, .75, -.92, 1.35, -.92, 1.35, -.86); c.restore();
  }

  private currents(X: (n: number) => number, Y: (n: number) => number, x0: number, x1: number, y0: number, y1: number) {
    const { c, ts, g } = this; c.strokeStyle = 'rgba(200,250,255,.5)'; c.lineWidth = ts * .045; c.lineCap = 'round'; c.beginPath();
    for (let y = Math.max(OFF, y0); y <= y1; y++) for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) { const d = g.w.current(x, y); if (!d || g.w.solid(x, y)) continue; for (let i = 0; i < 2; i++) { const q = (g.t * 1.6 + hash(x, y, i)) % 1, px = X(x + (d > 0 ? q : 1 - q)), py = Y(y + .25 + i * .45 + hash(y, x, i) * .15); c.moveTo(px, py); c.lineTo(px - d * ts * .28 * Math.sin(q * Math.PI), py); } } c.stroke();
  }
  /** Bayangan kapal yang belum dimiliki sesekali melintas di kejauhan. */
  private ghosts = new Map<string, HTMLCanvasElement>();
  private shadow(X: (n: number) => number, Y: (n: number) => number) {
    const { c, ts, g } = this, left = C.SHIPS.filter(q => !g.s.ships[q.id]), n = Math.floor(g.t / 15), q = (g.t % 15) / 8; if (!left.length || q > 1) return;
    const id = left[n % left.length].id; let k = this.ghosts.get(id);
    if (!k) { k = document.createElement('canvas'); k.width = k.height = 300; const x = k.getContext('2d')!; x.translate(150, 150); x.scale(165, 165); S.sub(x, { drill: 0, oxy: 0, hull: 0, cargo: 0, engine: 0, lamp: 0 }, 1, 0, false, S.YAW, 0, id); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#0a4a5c'; x.fillRect(0, 0, 300, 300); this.ghosts.set(id, k); }
    const f = n % 2 ? -1 : 1, x = W / 2 + f * (q - .5) * (W + 8), z = ts * 2.1; c.save(); c.globalAlpha = .5 * Math.min(1, Math.sin(q * Math.PI) * 3); c.translate(X(x), Y(3.7 + Math.sin(g.t * .9) * .15)); c.scale(f, 1); c.drawImage(k, -z / 2, -z / 2, z, z); c.restore();
  }
  private player(X: (n: number) => number, Y: (n: number) => number, dt: number) {
    const { c, ts, g } = this, p = g.p, look = S.lookOf(g.s.lv, g.s.on.map(id => ({ col: C.modOf(id).col, r: g.s.mods[id] ?? 1 })));
    // Belok 3D: hidung kapal berayun lewat depan layar saat berbalik kiri/kanan, menukik saat naik/turun
    const want = p.dir === 0 ? -Math.PI / 2 : p.dir === 2 ? Math.PI / 2 : 0, yw = p.flip > 0 ? S.YAW : Math.PI - S.YAW; this.ang += (want - this.ang) * (1 - Math.exp(-dt * 14)); this.yaw += (yw - this.yaw) * (1 - Math.exp(-dt * 10));
    const bob = p.push ? 0 : Math.sin(g.t * 2.6) * .035; c.save(); c.translate(X(p.x + .5), Y(p.y + .5 + bob)); c.scale(ts, ts);
    if (g.feverT > 0) { const a = g.t * 3; for (let i = 0; i < 8; i++) { c.fillStyle = 'rgba(255,225,90,.28)'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, .95 + .1 * Math.sin(g.t * 9 + i), a + i * TAU / 8, a + i * TAU / 8 + .32); c.fill(); } }
    const fast = p.dash > 0 ? 1 : p.slip > 0 ? .6 : 0; if (fast) { const dx = -C.DX[p.dir], dy = -C.DY[p.dir], L = p.dash > 0 ? 3.4 : 1.5, gr = c.createLinearGradient(0, 0, dx * L, dy * L); gr.addColorStop(0, `rgba(200,248,255,${.8 * fast})`); gr.addColorStop(1, 'rgba(200,248,255,0)'); c.fillStyle = gr; c.beginPath(); c.moveTo(dy * .42, dx * .42); c.lineTo(dx * L, dy * L); c.lineTo(-dy * .42, -dx * .42); c.fill(); }
    c.save(); if (!(p.inv > 0 && p.hp > 0 && Math.floor(g.t * 14) % 2)) { c.scale(.94, .94); S.sub(c, look, g.t, p.drilling, g.feverT > 0, this.yaw + (p.push ? 0 : Math.sin(g.t * 1.3) * .07), this.ang, g.s.ship, g.markNow, g.s.ship === 'hermit' ? Math.min(1, p.shell * 4) : Math.min(1, p.flare)); } c.restore();
    if (p.shield > 0) { c.globalAlpha = p.shield < 2 ? .5 + .5 * Math.sin(g.t * 14) : 1; S.bubble(c, .66); c.globalAlpha = 1; }
    if (p.shell > 0) { c.globalAlpha = p.shell < 1.2 ? .5 + .5 * Math.sin(g.t * 16) : 1; c.fillStyle = 'rgba(255,217,166,.25)'; c.strokeStyle = '#fff0cf'; c.lineWidth = .05; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + g.t * .7; c.lineTo(Math.cos(a) * .7, Math.sin(a) * .7); } c.closePath(); c.fill(); c.stroke(); c.globalAlpha = 1; }
    if (p.cd > 0 && g.mode === 'play') { const k = 1 - p.cd / p.cdMax; c.lineCap = 'round'; for (const [lw, col, a, b] of [[.13, '#06222b', -.3, .3], [.07, '#ffe45c', -.3, -.3 + .6 * k]] as [number, string, number, number][]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(a, .66); c.lineTo(b, .66); c.stroke(); } } // isi ulang skill
    c.restore();
    for (const a of g.arms) { const k = a.t / .5, q = Math.sin(k * Math.PI * .5), ex = p.x + (a.x - p.x) * q, ey = p.y + (a.y - p.y) * q; for (const [lw, col] of [[.17, '#5a1230'], [.1, '#ef5a86']] as [number, string][]) { c.strokeStyle = col; c.lineWidth = ts * lw; c.lineCap = 'round'; c.beginPath(); c.moveTo(X(p.x + .5), Y(p.y + .5)); c.quadraticCurveTo(X((p.x + ex) / 2 + .5 + (ey - p.y) * .25), Y((p.y + ey) / 2 + .5 - (ex - p.x) * .25), X(ex + .5), Y(ey + .5)); c.stroke(); } }
    for (const b of g.bolts) { c.globalAlpha = b.t / .28; for (const [lw, col] of [[.16, '#9d7bff'], [.06, '#fff']] as [number, string][]) { c.strokeStyle = col; c.lineWidth = ts * lw; c.lineJoin = 'round'; c.beginPath(); c.moveTo(X(b.x + .5), Y(b.y + .5)); for (let i = 1; i < 6; i++) { const k = i / 6; c.lineTo(X(b.x + (b.tx - b.x) * k + .5 + Math.sin(i * 47 + b.tx) * .2), Y(b.y + (b.ty - b.y) * k + .5 + Math.cos(i * 31 + b.ty) * .2)); } c.lineTo(X(b.tx + .5), Y(b.ty + .5)); c.stroke(); } c.globalAlpha = 1; }
    if (g.mode === 'play' && Math.random() < dt * (p.moving ? 9 : 2) && p.y > .5) g.part({ x: p.x - C.DX[p.dir] * .5, y: p.y - C.DY[p.dir] * .5, vy: -.6, kind: 'bub', s: .04 + Math.random() * .07, life: 1 });
  }
  private parts(X: (n: number) => number, Y: (n: number) => number) {
    const { c, ts } = this;
    for (const q of this.g.parts) {
      const k = q.life / q.max, x = X(q.x + .5), y = Y(q.y + .5), s = q.s * ts;
      if (q.kind === 'chip') { c.fillStyle = q.col; c.globalAlpha = Math.min(1, k * 2); c.save(); c.translate(x, y); c.rotate(q.life * 9); c.fillRect(-s / 2, -s / 2, s, s); c.restore(); }
      else if (q.kind === 'bub') { c.globalAlpha = Math.min(1, k * 2); c.strokeStyle = 'rgba(225,252,255,.85)'; c.lineWidth = Math.max(1, s * .22); c.beginPath(); c.arc(x, y, s, 0, TAU); c.stroke(); }
      else if (q.kind === 'spark') { c.strokeStyle = q.col; c.globalAlpha = k; c.lineWidth = s; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x - q.vx * ts * .045, y - q.vy * ts * .045); c.stroke(); }
      else if (q.kind === 'fire') { c.fillStyle = q.col; c.globalAlpha = k; c.beginPath(); c.arc(x, y, s * (1.3 - k * .5), 0, TAU); c.fill(); }
      else if (q.kind === 'ring') { c.strokeStyle = q.col; c.globalAlpha = k; c.lineWidth = ts * .12 * k; c.beginPath(); c.arc(x, y, s * (1 - k * k), 0, TAU); c.stroke(); }
      else { const r = ts * (.4 + k * .6); c.drawImage(this.ores[q.o!], x - r / 2, y - r / 2, r, r); }
      c.globalAlpha = 1;
    }
  }
  private darkness(X: (n: number) => number, Y: (n: number) => number, lights: number[], lamp: number, night: number) {
    const { c, dc, ts, vw, vh, g } = this, p = g.p, w = this.dark.width, h = this.dark.height, k = w / vw;
    const a = (sy: number) => { const d = (sy - Y(OFF)) / ts; return 1 - (1 - C.gloom(d)) * (1 - night * .7 * Math.max(0, Math.min(1, (d + 6) / 4))); };
    if (a(vh) <= 0) return;
    dc.globalCompositeOperation = 'source-over'; dc.clearRect(0, 0, w, h);
    const gr = dc.createLinearGradient(0, 0, 0, h); for (let i = 0; i <= 4; i++) { const sy = vh * i / 4; gr.addColorStop(i / 4, `rgba(${this.hue((sy - Y(OFF)) / ts, 'dark', night)},${a(sy)})`); }
    dc.fillStyle = gr; dc.fillRect(0, 0, w, h); dc.globalCompositeOperation = 'destination-out';
    const lit = (x: number, y: number, r: number, s: number) => { const px = X(x) * k, py = Y(y) * k, R = r * ts * k; if (px < -R || py < -R || px > w + R || py > h + R) return; const q = dc.createRadialGradient(px, py, 0, px, py, R); q.addColorStop(0, `rgba(0,0,0,${s})`); q.addColorStop(.55, `rgba(0,0,0,${s * .8})`); q.addColorStop(1, 'rgba(0,0,0,0)'); dc.fillStyle = q; dc.fillRect(px - R, py - R, R * 2, R * 2); };
    const fl = 1 + Math.sin(g.t * 11) * .012; lit(p.x + .5, p.y + .5, lamp * 1.25 * fl, 1); lit(p.x + .5 + C.DX[p.dir] * lamp * .8, p.y + .5 + C.DY[p.dir] * lamp * .8, lamp * fl, .9);
    for (let i = 0; i < lights.length; i += 4) lit(lights[i], lights[i + 1], lights[i + 2], lights[i + 3]);
    c.globalAlpha = 1 - .9 * Math.min(1, p.flare); c.drawImage(this.dark, 0, 0, vw, vh); c.globalAlpha = 1;
  }
  private overlay(X: (n: number) => number, Y: (n: number) => number, x0: number, x1: number, y0: number, y1: number, lamp: number) {
    this.gauge(Y);
    const { c, ts, g, vw, vh } = this, p = g.p, w = g.w, lv = g.s.lv.lamp, sonar = p.sonar > 0;
    if (g.mode === 'play' && (lv >= 2 || sonar)) for (let y = Math.max(OFF, y0); y <= y1; y++) for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) {
      const v = w.get(x, y); if (v < C.MINE || v === C.VENT || v === C.BEDROCK || v === C.STATION || v === C.BUBBLE || v === C.KELP || v === C.ICE) continue;
      const d = Math.hypot(x - p.x, y - p.y), treasure = v >= C.ORE || v === C.CHEST, see = sonar ? d < 10 : treasure ? d < lamp * 1.9 : lv >= 4 && d < lamp * 1.9;
      if (!see || d < lamp * .9) continue; c.globalAlpha = sonar ? .9 : .55 + .3 * Math.sin(g.t * 3 + x + y);
      if (v >= C.ORE) c.drawImage(this.ores[v - C.ORE], X(x) + ts * .18, Y(y) + ts * .18, ts * .64, ts * .64); else { c.save(); c.translate(X(x) + ts * .15, Y(y) + ts * .15); c.scale(ts * .7, ts * .7); S.special(c, v, C.biomeAt(y), g.t, x, y); c.restore(); } c.globalAlpha = 1;
    }
    for (const q of g.texts) { c.globalAlpha = Math.min(1, q.t * 2); c.font = `${Math.round(ts * (q.big ? .42 : .3))}px "Lilita One", sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = ts * .09; c.strokeStyle = '#06222b'; c.fillStyle = q.col; const x = Math.max(ts, Math.min(vw - ts, X(q.x + .5))), y = Y(q.y + .5); c.strokeText(q.s, x, y); c.fillText(q.s, x, y); c.globalAlpha = 1; }
    for (const q of g.creatures) if (q.stun > 0) for (let i = 0; i < 3; i++) { const a = g.t * 5 + i * TAU / 3; c.fillStyle = '#ffe45c'; c.beginPath(); c.arc(X(q.x + .5 + Math.cos(a) * .4), Y(q.y + .02 + Math.sin(a) * .12), ts * .07, 0, TAU); c.fill(); }
    if (g.mode === 'play' && g.goal) { // jalur titik-titik dan penanda tujuan mode tap
      const o = g.goal, col = o.c ? '#ff7d7d' : g.waiting ? '#ffb35c' : '#ffe45c', q = 1 + Math.sin(g.t * 6) * .08; c.fillStyle = col;
      for (let i = 0; i < g.path.length - 1; i++) { const k = g.path[i], f = (g.t * 3 - i * .5) % 1; c.globalAlpha = .45 + .4 * (f < 0 ? f + 1 : f); c.beginPath(); c.arc(X(k % W + .5), Y(((k / W) | 0) + .5), ts * .075, 0, TAU); c.fill(); } c.globalAlpha = 1;
      const gx = X((o.c ? o.c.x : o.x) + .5), gy = Y((o.c ? o.c.y : o.y) + .5), r = ts * .46 * q; c.lineCap = 'round';
      for (const [lw, k] of [[.17, '#06222b'], [.085, col]] as [number, string][]) { c.lineWidth = ts * lw; c.strokeStyle = k; for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + g.t * .8; c.beginPath(); c.arc(gx, gy, r, a, a + .95); c.stroke(); } }
    }
    if (g.mode === 'play' && p.cy > OFF) {
      // Penunjuk arah: stasiun berikutnya, relik terdekat (sonar), jantung palung
      const ptr = (x: number, y: number, col: string, label: string) => {
        const sx = X(x + .5), sy = Y(y + .5), m = ts * .8, top = (vh > vw ? 205 : 125) * this.dpr, bot = vh - (vh > vw && g.input.mode === 'dpad' ? 235 : 40) * this.dpr; if (sx > m && sx < vw - m && sy > top && sy < bot) return;
        const cx = Math.max(m, Math.min(vw - m, sx)), cy = Math.max(top, Math.min(bot, sy)), a = Math.atan2(sy - cy, sx - cx); c.save(); c.translate(cx, cy); c.fillStyle = 'rgba(6,34,43,.8)'; c.beginPath(); c.arc(0, 0, ts * .36, 0, TAU); c.fill(); c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(ts * .27, 0); c.lineTo(-ts * .12, -ts * .19); c.lineTo(-ts * .12, ts * .19); c.fill(); c.rotate(-a);
        c.font = `800 ${12 * this.dpr}px "Nunito Variable", sans-serif`; c.textAlign = 'center'; c.lineWidth = 3 * this.dpr; c.strokeStyle = '#06222b'; c.fillStyle = '#fff'; const s = `${label} ${Math.round(Math.hypot(x - p.x, y - p.y) * C.M)} m`, tx = Math.max(48 * this.dpr, Math.min(vw - 48 * this.dpr, cx)) - cx; c.strokeText(s, tx, -ts * .46); c.fillText(s, tx, -ts * .46); c.restore();
      };
      for (let b = 1; b < C.ZONES; b++) { const y = OFF + b * C.ZONE; if (!g.s.stations.includes(b) && Math.abs(y - p.cy) < 26) { ptr(DOCKX, y, '#ffd23f', T('Station')); break; } }
      if (g.ev && Math.abs(g.ev.y - p.cy) < 70) ptr(g.ev.x, g.ev.y, g.ev.d.col, T(g.ev.d.name));
      if (H - p.cy < 40 && !g.s.won) ptr(DOCKX, OFF + C.ZONE * C.ZONES - 1, '#5cffc4', T('Heart'));
      if (sonar) { let best = 1e9, bx = 0, by = 0; for (let i = OFF * W; i < w.g.length; i++) if (w.g[i] === C.RELIC) { const x = i % W, y = (i / W) | 0, d = Math.hypot(x - p.cx, y - p.cy); if (d < best) { best = d; bx = x; by = y; } } if (best < 70) ptr(bx, by, '#fff1a8', T('Relic')); }
    }
    // Vignette saat terluka atau oksigen kritis
    const low = g.mode === 'play' && p.o2 < g.st.o2 * .25 ? .28 + .2 * Math.sin(g.t * 6) : 0, a = Math.max(low, g.hurtFlash * .5, g.mode === 'play' && g.crushed ? .4 : 0);
    if (a > .01) { const q = c.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * .35, vw / 2, vh / 2, Math.max(vw, vh) * .62); q.addColorStop(0, 'rgba(228,40,30,0)'); q.addColorStop(1, `rgba(228,40,30,${a})`); c.fillStyle = q; c.fillRect(0, 0, vw, vh); }
    if (g.feverT > 0 && g.mode === 'play') { c.strokeStyle = `hsla(${45 + Math.sin(g.t * 8) * 10},100%,62%,.9)`; c.lineWidth = 7 * this.dpr; c.strokeRect(0, 0, vw, vh); }
  }
}
