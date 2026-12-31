import * as C from './config';

export const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const hash = (x: number, y: number, s = 0) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const noise = (x: number, y: number, s: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), f = (v: number) => v * v * (3 - 2 * v);
  const u = f(x - xi), v = f(y - yi);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};

export class World {
  g = new Uint8Array(C.W * C.H);
  nat = new Uint8Array(C.W * C.H);   // rongga alami (untuk hiasan)
  cur = new Int8Array(C.W * C.H);    // arus: -1 kiri, 1 kanan, 0 diam

  constructor(public seed: number, relicsLeft: number[], saved?: string) {
    this.generate(relicsLeft);
    if (saved) this.load(saved);
  }
  get(x: number, y: number) { return x < 0 || x >= C.W || y >= C.H || y < 0 ? C.BEDROCK : this.g[y * C.W + x]; }
  set(x: number, y: number, t: number) { if (x >= 0 && x < C.W && y >= 0 && y < C.H) this.g[y * C.W + x] = t; }
  solid(x: number, y: number) { return C.isSolid(this.get(x, y)); }
  current(x: number, y: number) { return x < 0 || x >= C.W || y < 0 || y >= C.H ? 0 : this.cur[y * C.W + x]; }

  private generate(relicsLeft: number[]) {
    const s = this.seed, r = rng(s), { W, H, OFF, ZONE } = C;
    for (let y = OFF; y < H; y++) for (let x = 0; x < W; x++) {
      const b = C.biomeAt(y), k = (y - OFF - b * ZONE) / ZONE, roll = r(), roll2 = r();
      let t = C.SOFT;
      const n = noise(x / 3.2, y / 3.2, s + 1);
      if (n > .5) t = C.MED;
      if (noise(x / 2.4, y / 2.4, s + 2) > .74) t = C.HARD;
      if (b === 3 && noise(x / 2.6, y / 2.2, s + 4) > .77) t = C.MAGMA;
      const cave = noise(x / 4.5, y / 2.6, s + 3);
      if (y > OFF + 3 && cave > .73) t = roll < .07 ? C.BUBBLE : C.EMPTY;
      else if (roll < .085 + (b > 0 ? .015 : 0)) {
        const zone = b > 0 && roll2 < .18 ? b - 1 : b, q = r();
        const rare = .06 + k * .14;
        t = C.ORE + zone * 3 + (q < rare ? 2 : q < rare + .32 ? 1 : 0);
      } else if (y > OFF + 4 && roll > .965) t = C.BOULDER;
      else if (y > OFF + 6 && roll > .957) t = C.CHEST;
      else if ((b === 1 || b === 4) && roll > .938) t = C.MINE;
      if (y < OFF + 2 && t === C.HARD) t = C.SOFT;
      if (y >= OFF + ZONE * C.ZONES) t = C.BEDROCK;
      this.g[y * W + x] = t;
    }
    // Terowongan berarus
    for (let b = 0; b < C.ZONES; b++) for (let i = 0; i < 3; i++) {
      const len = 9 + Math.floor(r() * 9), x0 = Math.floor(r() * (W - len)), y0 = OFF + b * ZONE + 9 + i * 16 + Math.floor(r() * 9);
      const dir = r() < .5 ? -1 : 1;
      for (let x = x0; x < x0 + len; x++) for (let j = 0; j < 2; j++) {
        const yy = y0 + j + (r() < .12 ? 1 : 0);
        this.g[yy * W + x] = r() < .05 ? C.BUBBLE : C.EMPTY;
        this.cur[yy * W + x] = dir;
      }
    }
    // Geyser di lantai rongga
    for (let y = OFF + 2 * ZONE; y < OFF + 4 * ZONE; y++) for (let x = 0; x < W; x++) {
      const t = this.g[y * W + x];
      if ((t === C.SOFT || t === C.MED) && !this.solid(x, y - 1) && !this.solid(x, y - 2) && r() < .16) this.g[y * W + x] = C.VENT;
    }
    // Relik yang belum dimiliki, makin dalam di tiap bioma
    for (const id of relicsLeft) {
      const b = Math.floor(id / 3), x = 1 + Math.floor(r() * (W - 2)), y = OFF + b * ZONE + 14 + (id % 3) * 15 + Math.floor(r() * 11);
      this.g[y * W + x] = C.RELIC;
    }
    // Stasiun di setiap batas bioma
    for (let b = 1; b < C.ZONES; b++) {
      const y0 = OFF + b * ZONE;
      for (let y = y0 - 1; y <= y0; y++) for (let x = C.DOCKX - 2; x <= C.DOCKX + 2; x++) { this.set(x, y, C.EMPTY); this.cur[y * W + x] = 0; }
      for (let x = C.DOCKX - 2; x <= C.DOCKX + 2; x++) { this.set(x, y0 + 1, C.MED); this.set(x, y0 - 2, C.MED); }
      this.set(C.DOCKX, y0, C.STATION);
    }
    // Ruang Jantung Palung
    const by = OFF + ZONE * C.ZONES - 1;
    for (let y = by - 2; y <= by; y++) for (let x = C.DOCKX - 3; x <= C.DOCKX + 3; x++) this.set(x, y, C.EMPTY);
    this.set(C.DOCKX, by, C.HEART);
    for (let i = 0; i < this.g.length; i++) this.nat[i] = this.g[i] === C.EMPTY || this.g[i] === C.BUBBLE ? 1 : 0;
  }

  dump() { let s = ''; for (const v of this.g) s += String.fromCharCode(v); return btoa(s); }
  private load(b64: string) {
    try {
      const s = atob(b64);
      if (s.length === this.g.length) for (let i = 0; i < s.length; i++) this.g[i] = s.charCodeAt(i);
    } catch { /* simpanan rusak: pakai dunia hasil seed */ }
  }
}
