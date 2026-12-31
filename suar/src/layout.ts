// Layout adaptif: CSS grid menyusun ulang elemen DOM, kanvas mengikuti kotak #arena yang dihasilkan.
import type { Orient } from './save';
export interface View { w: number; h: number; dpr: number; cx: number; cy: number; aw: number; ah: number; portrait: boolean }
export class Layout {
  v: View = { w: 1, h: 1, dpr: 1, cx: 0, cy: 0, aw: 1, ah: 1, portrait: true }; cap = 2;
  constructor(private cv: HTMLCanvasElement, private arena: HTMLElement, private done: (v: View) => void) {
    new ResizeObserver(() => this.fit()).observe(document.body); new ResizeObserver(() => this.fit()).observe(arena);
    addEventListener('orientationchange', () => { this.fit(); setTimeout(() => this.fit(), 250); });
  }
  fit() {
    const w = document.body.clientWidth || 1, h = document.body.clientHeight || 1, portrait = w < h * 1.05; document.body.dataset.layout = portrait ? 'portrait' : 'landscape';
    const r = this.arena.getBoundingClientRect(), dpr = Math.min(this.cap, devicePixelRatio || 1), W = Math.round(w * dpr), H = Math.round(h * dpr);
    const v: View = { w, h, dpr, cx: r.left + r.width / 2, cy: r.top + r.height / 2, aw: Math.max(40, r.width), ah: Math.max(40, r.height), portrait };
    if (this.cv.width === W && this.cv.height === H && v.cx === this.v.cx && v.cy === this.v.cy && v.aw === this.v.aw && v.ah === this.v.ah) return;
    if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; } this.v = v; this.done(v);
  }
}
/** Kunci orientasi hanya diizinkan Chrome Android dalam layar penuh; di tempat lain diam-diam diabaikan. */
export async function lockOrient(o: Orient) {
  const so = screen.orientation as ScreenOrientation & { lock?: (x: string) => Promise<void> };
  try { if (o === 'auto') so.unlock?.(); else { if (!document.fullscreenElement && !matchMedia('(display-mode: fullscreen)').matches) await document.documentElement.requestFullscreen?.(); await so.lock?.(o); } } catch { /* tidak didukung */ }
}
