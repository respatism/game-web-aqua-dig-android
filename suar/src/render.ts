// Gambar prosedural. Laut dan garis arus disimpan sebagai lapisan jadi; sisanya digambar tiap frame.
import { DOCK, TOWER } from './config';
import { DT, SEG, TAU, type Mob, type Reef, type Ship, type Sim } from './sim';
import { C, type Fx } from './fx';
import type { View } from './layout';
const HORIZON = 1.03, HUE = [C.amber, C.teal, '#ff8a4c'];
export interface Scene { sim: Sim; fx: Fx; alpha: number; time: number; ghost: boolean; aim: boolean; hue: number; coach: boolean }
export class Renderer {
  g: CanvasRenderingContext2D; v!: View; scale = 1; private bg = document.createElement('canvas'); private flow: { a: number; d: number; l: number }[] = [];
  constructor(private cv: HTMLCanvasElement) { this.g = cv.getContext('2d', { alpha: false })!; for (let i = 0; i < 46; i++) this.flow.push({ a: i * 2.4, d: .2 + (i * .618 % 1) * .8, l: .05 + (i * .37 % 1) * .09 }); }
  /** Dipanggil hanya saat ukuran berubah. */
  resize(v: View, s: Sim) {
    this.v = v; s.resize(v.aw / v.ah); this.scale = Math.min(v.aw / 2 / s.a, v.ah / 2 / s.b) * .97;
    const b = this.bg, k = v.dpr; b.width = this.cv.width; b.height = this.cv.height; const g = b.getContext('2d')!; g.setTransform(k, 0, 0, k, 0, 0);
    g.fillStyle = C.bg; g.fillRect(0, 0, v.w, v.h); const R = Math.max(s.a, s.b) * this.scale * 1.25, gr = g.createRadialGradient(v.cx, v.cy, 0, v.cx, v.cy, R); gr.addColorStop(0, '#3b1c49'); gr.addColorStop(.55, C.sea); gr.addColorStop(1, C.bg); g.fillStyle = gr; g.fillRect(0, 0, v.w, v.h);
    // Garis ombak ala cukil kayu mengitari menara
    g.lineCap = 'round'; const far = Math.hypot(v.w, v.h) / this.scale / Math.min(s.a, s.b);
    for (let i = 1, d = .16; d < far; i++, d += .085) { g.strokeStyle = C.line; g.globalAlpha = d > 1.02 ? .16 : .42; g.lineWidth = i % 3 ? 1 : 1.8; g.beginPath(); for (let j = 0; j <= 150; j++) { const a = j / 150 * TAU, q = d + Math.sin(a * 9 + i * 1.7) * .008 + Math.sin(a * 4 - i) * .008, x = v.cx + Math.cos(a) * s.a * q * this.scale, y = v.cy + Math.sin(a) * s.b * q * this.scale; if ((j + i * 11) % 25 < 3) g.moveTo(x, y); else j ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    g.globalAlpha = 1;
  }
  draw(o: Scene) {
    const { sim: s, fx, alpha: al, time } = o, g = this.g, v = this.v, k = v.dpr * this.scale, [sx, sy] = fx.offset(time);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(this.bg, 0, 0);
    g.setTransform(k, 0, 0, k, v.cx * v.dpr + sx * k, v.cy * v.dpr + sy * k); g.lineCap = g.lineJoin = 'round';
    this.current(s, time); g.strokeStyle = C.line; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, s.a * HORIZON, s.b * HORIZON, 0, 0, TAU); g.stroke(); this.light(s, al);
    for (const r of s.reefs) this.reef(r, time);
    for (const b of s.buoys) this.buoy(b.x, b.y, b.cd, time);
    if (o.aim) this.aimLine(s, o);
    if (o.ghost) for (const m of s.mobs) if (!m.under && this.seen(s, m) > .5) this.ghostAt(s, m);
    if (o.coach && s.ships[0]) this.ghostAt(s, s.ships[0], C.amber);
    for (const e of s.ships) this.ship(e, al, time);
    for (const e of s.mobs) this.mob(s, e, al, time);
    this.tower(s, time); if (o.coach) this.coach(s, time); this.effects(fx);
    if (fx.flash > 0) { g.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); g.globalAlpha = fx.flash * .28; g.fillStyle = C.coral; g.fillRect(0, 0, v.w, v.h); g.globalAlpha = 1; }
  }
  private current(s: Sim, time: number) { // guratan yang hanyut searah arus: menunjukkan ke mana kapal akan terbawa
    const g = this.g; g.strokeStyle = C.plum; g.lineWidth = 2; g.globalAlpha = .5; g.beginPath();
    for (const f of this.flow) { const a = f.a + time * s.cur * (1.1 + f.l * 4), q = f.d; for (let i = 0; i <= 4; i++) { const b = a + f.l * i / 4, x = Math.cos(b) * s.a * q, y = Math.sin(b) * s.b * q; i ? g.lineTo(x, y) : g.moveTo(x, y); } } g.stroke(); g.globalAlpha = 1;
  }
  private light(s: Sim, al: number) {
    // Paket yang berurutan disambung jadi pita. Dikelompokkan per warna dan kematangan agar jumlah fill sedikit.
    const g = this.g, back = (1 - al) * DT * s.s.c, B = 4, fills: Path2D[][] = [[], [], []], ridge: Path2D[] = [new Path2D(), new Path2D(), new Path2D()];
    for (const p of s.packets) {
      if (p.dead) continue; const r = Math.max(0, p.r - back), q = p.prev && !p.prev.dead ? p.prev : null, b = Math.min(B - 1, p.age / 2 * B | 0), path = fills[p.c][b] ??= new Path2D(), r2 = q ? q.r - back : r + 3;
      for (let i = 0; i < SEG; i++) {
        if (!(p.m >> i & 1)) continue; const a0 = p.a - p.w + i * 2 * p.w / SEG, a1 = a0 + 2 * p.w / SEG;
        const z = q && !(q.m >> i & 1) ? null : q, w0 = z ? z.a - z.w + i * 2 * z.w / SEG : a0, w1 = z ? w0 + 2 * z.w / SEG : a1, e = z ? r2 : r + 3;
        path.moveTo(p.ox + Math.cos(a0) * r, p.oy + Math.sin(a0) * r); path.lineTo(p.ox + Math.cos(a1) * r, p.oy + Math.sin(a1) * r); path.lineTo(p.ox + Math.cos(w1) * e, p.oy + Math.sin(w1) * e); path.lineTo(p.ox + Math.cos(w0) * e, p.oy + Math.sin(w0) * e); path.closePath();
        if (p.seq % (p.c === 1 ? 4 : 7) === 0 && (p.c !== 1 || i % 2 === 0)) { const R = ridge[p.c]; R.moveTo(p.ox + Math.cos(a0) * r, p.oy + Math.sin(a0) * r); R.lineTo(p.ox + Math.cos(a1) * r, p.oy + Math.sin(a1) * r); }
      }
    }
    g.save(); g.beginPath(); g.ellipse(0, 0, s.a * HORIZON, s.b * HORIZON, 0, 0, TAU); g.clip(); // cahaya berhenti di cakrawala supaya tidak menutupi HUD
    g.globalCompositeOperation = 'lighter'; fills.forEach((l, c) => l.forEach((p, b) => { g.fillStyle = HUE[c]; g.globalAlpha = [.36, .52, .7, .9][b]; g.fill(p); }));
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = .85; ridge.forEach((p, c) => { g.strokeStyle = c === 1 ? '#d8fff5' : '#ffe9b8'; g.lineWidth = c === 1 ? 2.4 : 1.8; g.stroke(p); }); g.restore();
  }
  private reef(r: Reef, time: number) {
    const g = this.g, n = 9, pt = (i: number, q: number) => { const a = i / n * TAU + r.seed, k = r.rad * q * (.86 + .24 * Math.abs(Math.sin(i * 12.9 + r.seed))); return [r.x + Math.cos(a) * k, r.y + Math.sin(a) * k]; };
    const poly = (q: number, dy = 0) => { g.beginPath(); for (let i = 0; i < n; i++) { const [x, y] = pt(i, q); i ? g.lineTo(x, y + dy) : g.moveTo(x, y + dy); } g.closePath(); };
    g.strokeStyle = C.paper; g.lineWidth = 1.6; g.globalAlpha = .4 + .15 * Math.sin(time * 2 + r.seed); g.setLineDash([7, 6]); poly(1.28); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    g.fillStyle = C.ink; poly(1.08); g.fill(); g.fillStyle = '#8a5a78'; poly(.96, -2); g.fill(); g.fillStyle = '#c48a92'; poly(.6, -6); g.fill(); g.fillStyle = '#f3c3ae'; poly(.26, -9); g.fill();
  }
  private buoy(x: number, y: number, cd: number, time: number) {
    const g = this.g, on = cd > .5; y += Math.sin(time * 2 + x) * 1.5; g.strokeStyle = C.paper; g.globalAlpha = .35; g.lineWidth = 1.4; g.beginPath(); g.arc(x, y, 17, 0, TAU); g.stroke(); g.globalAlpha = 1;
    g.fillStyle = C.ink; g.beginPath(); g.arc(x, y, 12, 0, TAU); g.fill(); g.fillStyle = C.paper; g.beginPath(); g.arc(x, y, 9.5, 0, TAU); g.fill(); g.fillStyle = C.coral; g.beginPath(); g.arc(x, y, 9.5, .3, 1.27); g.lineTo(x, y); g.arc(x, y, 9.5, 2.4, 3.36); g.lineTo(x, y); g.arc(x, y, 9.5, 4.5, 5.46); g.lineTo(x, y); g.fill(); g.fillStyle = on ? '#fff' : C.plum; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill();
  }
  private aimLine(s: Sim, o: Scene) {
    const g = this.g, c = Math.cos(s.ang), n = Math.sin(s.ang), R = HORIZON / Math.hypot(c / s.a, n / s.b); g.strokeStyle = HUE[o.hue]; g.globalAlpha = .55; g.lineWidth = 1.6; g.setLineDash([2, 9]); g.beginPath(); g.moveTo(c * 48, n * 48); g.lineTo(c * R, n * R); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
  }
  private ghostAt(s: Sim, e: Ship | Mob, col = C.teal) { // lingkaran tempat target berada saat cahaya tiba
    const [x, y, t] = s.meet(e); if (t < .3) return; const g = this.g, d = Math.atan2(y, x), hot = Math.abs(Math.atan2(Math.sin(d - s.ang), Math.cos(d - s.ang))) < s.s.width + .04;
    g.strokeStyle = col; g.globalAlpha = hot ? 1 : .5; g.lineWidth = hot ? 2.6 : 1.6; g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + .35; g.moveTo(x + Math.cos(a) * (e.rad + 3), y + Math.sin(a) * (e.rad + 3)); g.arc(x, y, e.rad + 3, a, a + .87); } g.stroke();
    g.globalAlpha *= .5; g.setLineDash([2, 6]); g.beginPath(); for (let i = 0; i <= 5; i++) { const q = s.at(e, t * i / 5); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
  }
  private ship(e: Ship, al: number, time: number) {
    const g = this.g, x = e.px + (e.x - e.px) * al, y = e.py + (e.y - e.py) * al, q = e.rad / 13; g.save(); g.translate(x, y); if (e.pull > .05) { g.fillStyle = C.amber; g.globalAlpha = .3 * Math.min(1, e.pull * 2); g.beginPath(); g.arc(0, 0, e.rad * 1.9, 0, TAU); g.fill(); g.globalAlpha = 1; }
    g.rotate(e.h + Math.sin(time * 3 + e.id) * .06); g.scale(q, q); if (e.pull > .05) { g.strokeStyle = C.paper; g.globalAlpha = .5; g.lineWidth = 2; g.beginPath(); g.moveTo(-13, -5); g.lineTo(-25, -10); g.moveTo(-13, 5); g.lineTo(-25, 10); g.stroke(); g.globalAlpha = 1; }
    g.beginPath(); g.moveTo(19, 0); g.quadraticCurveTo(8, -10.5, -12, -8); g.lineTo(-12, 8); g.quadraticCurveTo(8, 10.5, 19, 0); g.fillStyle = C.paper; g.strokeStyle = C.ink; g.lineWidth = 3; g.stroke(); g.fill();
    g.fillStyle = e.k === 1 ? C.amber : e.k === 2 ? C.coral : '#b9557a'; g.beginPath(); g.moveTo(12, 0); g.quadraticCurveTo(4, -6, -9, -5); g.lineTo(-9, 5); g.quadraticCurveTo(4, 6, 12, 0); g.fill();
    g.fillStyle = '#fff'; for (const sx of e.k === 1 ? [-5, 4] : [1]) { g.beginPath(); g.moveTo(sx - 2, -11); g.quadraticCurveTo(sx + 7, 0, sx - 2, 11); g.quadraticCurveTo(sx + 1, 0, sx - 2, -11); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 1; g.stroke(); } g.restore();
  }
  private seen(s: Sim, e: Mob) { return s.set.mods.includes('fog') && e.k !== 'angler' ? Math.min(1, Math.max(e.lit * 1.4, 1 - (Math.hypot(e.x, e.y) - 90) / 60, 0)) : 1; }
  private mob(s: Sim, e: Mob, al: number, time: number) {
    const vis = this.seen(s, e); if (vis <= .02) return; const g = this.g, x = e.px + (e.x - e.px) * al, y = e.py + (e.y - e.py) * al, r = e.rad, q = s.at(e, .1), h = Math.atan2(q[1] - e.y, q[0] - e.x), t = time * 6 + e.id;
    g.save(); g.globalAlpha = vis; const hot = e.lit > .5, body = hot ? '#fff' : C.ink, rim = hot ? C.teal : C.coral;
    if (e.under) { g.strokeStyle = C.coral; g.lineWidth = 2; g.setLineDash([4, 5]); for (const k of [.7, 1.25]) { g.globalAlpha = vis * (1.4 - k) * .9; g.beginPath(); g.arc(x, y, r * k, 0, TAU); g.stroke(); } g.setLineDash([]); g.restore(); return; }
    g.fillStyle = body; g.strokeStyle = rim; g.lineWidth = 2.6; const eye = (ex: number, ey: number, er: number) => { g.fillStyle = C.coral; g.beginPath(); g.arc(ex, ey, er, 0, TAU); g.fill(); g.fillStyle = C.paper; g.beginPath(); g.arc(ex + er * .3, ey, er * .42, 0, TAU); g.fill(); };
    if (e.k === 'eel') { // badan mengikuti jejak orbit yang sudah dilaluinya
      const pts: number[][] = []; for (let i = 0; i < 9; i++) { const p = s.at(e, -i * .16); pts.push([p[0] + (x - e.x) + Math.cos(h + 1.57) * Math.sin(t - i) * i * .5, p[1] + (y - e.y) + Math.sin(h + 1.57) * Math.sin(t - i) * i * .5]); }
      for (const [w, c] of [[r * 1.15 + 5, rim], [r * 1.15, body]] as [number, string][]) { g.strokeStyle = c; for (let i = 8; i > 0; i--) { g.lineWidth = Math.max(3, w * (1 - i * .09)); g.beginPath(); g.moveTo(pts[i][0], pts[i][1]); g.lineTo(pts[i - 1][0], pts[i - 1][1]); g.stroke(); } }
      g.translate(x, y); g.rotate(h); eye(4, -4, 2.8); eye(4, 4, 2.8);
    } else {
      g.translate(x, y); g.rotate(h);
      if (e.k === 'hunter') { g.beginPath(); g.moveTo(r * 1.35, 0); g.lineTo(-r * .3, -r * .75); g.lineTo(-r * 1.2, -r * (.7 + Math.sin(t) * .25)); g.lineTo(-r * .7, 0); g.lineTo(-r * 1.2, r * (.7 - Math.sin(t) * .25)); g.lineTo(-r * .3, r * .75); g.closePath(); g.stroke(); g.fill(); eye(r * .3, -r * .28, 3); eye(r * .3, r * .28, 3); }
      else if (e.k === 'gulper') { // lintah laut: mulut bundar bergigi di depan, perut menyala bila kenyang ambar
        const o = r * (.42 + Math.sin(t * .5) * .08); g.beginPath(); g.ellipse(-r * .25, 0, r * 1.2, r * .95, 0, 0, TAU); g.stroke(); g.fill(); g.strokeStyle = hot ? C.ink : C.plum; g.lineWidth = 2; for (const k of [-.95, -.6, -.25]) { g.beginPath(); g.ellipse(r * k, 0, r * .2, r * .72, 0, 1.7, 4.6); g.stroke(); }
        if (e.hp > e.max * 1.01) { g.fillStyle = C.amber; g.globalAlpha = vis * .75; g.beginPath(); g.ellipse(-r * .6, 0, r * .4, r * .5, 0, 0, TAU); g.fill(); g.globalAlpha = vis; }
        g.fillStyle = C.coral; g.beginPath(); g.arc(r * .45, 0, o + 3, 0, TAU); g.fill(); g.fillStyle = '#5c0f2c'; g.beginPath(); g.arc(r * .45, 0, o, 0, TAU); g.fill(); g.fillStyle = C.paper; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + t * .1; g.beginPath(); g.moveTo(r * .45 + Math.cos(a - .24) * o, Math.sin(a - .24) * o); g.lineTo(r * .45 + Math.cos(a + .24) * o, Math.sin(a + .24) * o); g.lineTo(r * .45 + Math.cos(a) * o * .45, Math.sin(a) * o * .45); g.fill(); }
        eye(-r * .1, -r * .62, 3.2); eye(-r * .1, r * .62, 3.2);
      }
      else if (e.k === 'angler') { const glow = e.t % 3.2 < .6; g.beginPath(); g.moveTo(-r * .9, 0); g.lineTo(-r * 1.7, -r * .6 + Math.sin(t * .6) * 6); g.lineTo(-r * 1.7, r * .6 + Math.sin(t * .6) * 6); g.closePath(); g.stroke(); g.fill(); g.beginPath(); g.ellipse(0, 0, r * 1.15, r * .92, 0, 0, TAU); g.stroke(); g.fill(); g.fillStyle = C.paper; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(r * (1.05 - Math.abs(i) * .04), i * 7 - 3); g.lineTo(r * (1.05 - Math.abs(i) * .04), i * 7 + 3); g.lineTo(r * .7, i * 7); g.fill(); } eye(r * .25, -r * .5, 5); eye(r * .25, r * .5, 5); g.strokeStyle = C.coral; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(r * 1.2, -r * .2, r * 1.75, 0); g.stroke(); g.fillStyle = C.amber; g.globalAlpha = glow ? .5 : .2; g.beginPath(); g.arc(r * 1.75, 0, glow ? 20 : 12, 0, TAU); g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(r * 1.75, 0, 6, 0, TAU); g.fill(); }
      else { g.beginPath(); for (let i = -1; i <= 1; i++) { g.moveTo(-r * .4, i * r * .5); g.quadraticCurveTo(-r * 1.1, i * r * .6 + Math.sin(t + i) * 5, -r * 1.6, i * r * .55 + Math.sin(t + i + 1) * 7); } g.lineWidth = 5; g.stroke(); g.lineWidth = 2.6; g.beginPath(); g.arc(0, 0, r * .92, 0, TAU); g.stroke(); g.fill(); if (e.k === 'diver') { g.strokeStyle = rim; g.beginPath(); g.moveTo(-r * .5, -r * .7); g.lineTo(-r * .1, -r * 1.35); g.lineTo(r * .3, -r * .75); g.stroke(); } eye(r * .3, -r * .33, 3.6); eye(r * .3, r * .33, 3.6); }
    }
    g.restore(); if (e.hp < e.max * .98) { g.globalAlpha = vis; g.strokeStyle = C.ink; g.lineWidth = 6; g.beginPath(); g.arc(x, y, r + 9, -2.4, -.74); g.stroke(); g.strokeStyle = C.teal; g.lineWidth = 3.4; g.beginPath(); g.arc(x, y, r + 9, -2.4, -2.4 + 1.66 * Math.max(0, e.hp / e.max)); g.stroke(); g.globalAlpha = 1; }
  }
  private tower(s: Sim, time: number) {
    const g = this.g, col = s.hue < 0 ? C.paper : HUE[s.hue], poly = (r: number, w: number) => { g.beginPath(); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, q = r + Math.sin(i * 5.3) * w; i ? g.lineTo(Math.cos(a) * q, Math.sin(a) * q) : g.moveTo(q, 0); } g.closePath(); g.fill(); };
    g.strokeStyle = C.paper; g.globalAlpha = .28; g.lineWidth = 1.5; g.setLineDash([5, 6]); g.beginPath(); g.arc(0, 0, DOCK + 6 + Math.sin(time * 1.6) * 1.5, 0, TAU); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    g.fillStyle = C.ink; poly(TOWER + 7, 3); g.fillStyle = '#8a5a78'; poly(TOWER + 4, 3);
    // Cincin minyak di titik yang selalu dilihat pemain
    const f = s.oil / s.s.tank; g.lineWidth = 5; g.strokeStyle = C.ink; g.beginPath(); g.arc(0, 0, TOWER - 1, 0, TAU); g.stroke(); g.strokeStyle = s.dry ? (Math.sin(time * 18) > 0 ? C.coral : C.plum) : f < .25 ? C.coral : C.amber; g.beginPath(); g.arc(0, 0, TOWER - 1, -Math.PI / 2, -Math.PI / 2 + TAU * f); g.stroke();
    g.fillStyle = C.paper; g.beginPath(); g.arc(0, 0, 19, 0, TAU); g.fill(); g.fillStyle = C.coral; for (let i = 0; i < 4; i++) { const a = i * TAU / 4; g.beginPath(); g.arc(0, 0, 19, a, a + TAU / 8); g.lineTo(0, 0); g.fill(); } g.fillStyle = C.ink; g.beginPath(); g.arc(0, 0, 12, 0, TAU); g.fill();
    g.save(); g.rotate(s.ang); for (let i = 0; i <= s.s.fork; i++) { g.fillStyle = col; g.beginPath(); g.moveTo(4, -5); g.lineTo(17, -9); g.lineTo(17, 9); g.lineTo(4, 5); g.fill(); g.rotate(Math.PI); } g.fillStyle = col; g.beginPath(); g.arc(0, 0, 6.5, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 3, 0, TAU); g.fill(); g.restore();
  }
  private coach(s: Sim, time: number) { // tutorial tanpa teks: jari bayangan menekan di titik temu
    const e = s.ships[0] ?? s.mobs[0]; if (!e) return; const [x, y] = s.meet(e), d = Math.hypot(x, y) || 1, q = Math.min(d, 150) / d, g = this.g, p = (time * .9) % 1, col = 'hp' in e ? C.teal : C.amber; g.save(); g.translate(x * q, y * q);
    g.strokeStyle = col; g.lineWidth = 3; g.globalAlpha = 1 - p; g.beginPath(); g.arc(0, 0, 8 + p * 26, 0, TAU); g.stroke(); g.globalAlpha = 1; const k = 1 + .06 * Math.sin(time * 6); g.scale(k, k); g.rotate(-.35); g.beginPath(); g.moveTo(-5, 0); g.arc(0, 0, 5, Math.PI, 0); g.lineTo(5, 14); g.quadraticCurveTo(19, 14, 18, 26); g.lineTo(15, 38); g.lineTo(-7, 38); g.quadraticCurveTo(-17, 24, -12, 21); g.lineTo(-5, 25); g.closePath(); g.fillStyle = C.paper; g.strokeStyle = C.ink; g.lineWidth = 3; g.stroke(); g.fill(); g.restore();
  }
  private effects(fx: Fx) {
    const g = this.g; for (const w of fx.ws) { g.globalAlpha = 1 - w.t / w.life; g.strokeStyle = w.c; g.lineWidth = 5 * (1 - w.t / w.life) + 1; g.beginPath(); g.arc(w.x, w.y, w.r, 0, TAU); g.stroke(); }
    for (const p of fx.ps) { const q = 1 - p.t / p.life; g.globalAlpha = q; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r * q + .4, 0, TAU); g.fill(); }
    g.textAlign = 'center'; const u = Math.max(1, .62 / this.scale); // teks tetap terbaca di layar kecil
    const lx = Math.min(this.v.aw / 2, 9999) / this.scale; for (const t of fx.txt) { const k = t.t < .12 ? .6 + t.t * 4.2 : 1.1 - Math.min(.1, (t.t - .12)); g.globalAlpha = Math.min(1, (1.1 - t.t) * 3); g.font = `400 ${17 * t.big * k * u}px "Dela Gothic One",sans-serif`; const w = g.measureText(t.s).width / 2, x = Math.max(-lx + w + 4, Math.min(lx - w - 4, t.x)); g.lineWidth = 5; g.strokeStyle = C.ink; g.strokeText(t.s, x, t.y); g.fillStyle = t.c; g.fillText(t.s, x, t.y); } g.globalAlpha = 1;
  }
}
