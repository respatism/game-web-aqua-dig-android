// Semua input bermuara ke satu Ctl. Multi-sentuh: roda bidik + tombol warna, atau cukup satu jari di arena.
import type { Ctl } from './sim';
import type { View } from './layout';
const TAP = .14; // ketukan sesingkat apa pun tetap memancarkan cahaya, juga bila terjadi saat hit-stop
export class Input {
  hue: 0 | 1 = 0; enabled = false; aim: number | null = null; dial = -1; onKey: (k: string) => boolean = () => false; onHue = () => { };
  private pads: (0 | 1)[] = []; private arena = -1; private keys = new Set<string>(); private buf = 0; private ptr = new Map<number, string>();
  constructor(private view: () => View, private el: { arena: HTMLElement; dial: HTMLElement; pads: HTMLElement[] }) {
    const down = (e: PointerEvent, id: string) => { e.preventDefault(); if (!this.enabled) return; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* penunjuk sudah lepas */ } this.ptr.set(e.pointerId, id); };
    const { arena, dial, pads } = el;
    arena.addEventListener('pointerdown', e => { down(e, 'arena'); if (!this.enabled) return; this.aimArena(e); if (e.pointerType === 'mouse') { this.press(e.button === 2 ? 1 : 0); } else { this.arena = this.hue; this.buf = TAP; } });
    arena.addEventListener('pointermove', e => { if (this.enabled && (e.pointerType === 'mouse' || this.ptr.get(e.pointerId) === 'arena')) this.aimArena(e); });
    // Tetikus: tombol kedua saat tombol pertama ditahan datang sebagai pointermove, jadi baca e.buttons
    const mouse = (e: PointerEvent) => { if (e.pointerType !== 'mouse' || !this.enabled) return; this.arena = e.buttons & 2 ? 1 : e.buttons & 1 && this.ptr.get(e.pointerId) === 'arena' ? 0 : -1; }; arena.addEventListener('pointermove', mouse); arena.addEventListener('pointerdown', mouse);
    dial.addEventListener('pointerdown', e => { down(e, 'dial'); this.aimDial(e); }); dial.addEventListener('pointermove', e => { if (this.ptr.get(e.pointerId) === 'dial') this.aimDial(e); });
    pads.forEach((p, i) => p.addEventListener('pointerdown', e => { down(e, 'pad' + i); if (this.enabled) { this.press(i as 0 | 1); this.pads = this.pads.filter(x => x !== i); this.pads.push(i as 0 | 1); p.classList.add('on'); } }));
    const up = (e: PointerEvent) => { const id = this.ptr.get(e.pointerId); if (!id) return; this.ptr.delete(e.pointerId); if (id === 'arena') this.arena = -1; else if (id.startsWith('pad')) { const i = +id[3]; this.pads = this.pads.filter(x => x !== i); pads[i].classList.remove('on'); } };
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) addEventListener(t, up as EventListener, true);
    addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(); if (!e.repeat && this.onKey(k)) { e.preventDefault(); return; } if (!this.enabled) return; if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(k)) e.preventDefault(); if (e.repeat) return; this.keys.add(k); if (AMB.includes(k)) this.press(0); if (TEAL.includes(k)) this.press(1); });
    addEventListener('keyup', e => this.keys.delete(e.key.toLowerCase())); addEventListener('blur', () => this.reset());
    // Cegah gulir, cubit-zoom, ketuk-ganda, dan menu tekan-lama
    for (const t of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu', 'selectstart', 'dragstart']) document.addEventListener(t, e => e.preventDefault(), { passive: false });
    document.addEventListener('touchmove', e => { if (e.touches.length > 1 || !(e.target as HTMLElement).closest?.('.scroll')) e.preventDefault(); }, { passive: false });
  }
  private press(h: 0 | 1) { this.hue = h; this.buf = TAP; this.onHue(); }
  private aimArena(e: PointerEvent) { const v = this.view(), x = e.clientX - v.cx, y = e.clientY - v.cy; if (Math.hypot(x, y) > 12) this.aim = Math.atan2(y, x); }
  private aimDial(e: PointerEvent) { if (!this.enabled) return; const r = this.el.dial.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; if (Math.hypot(x, y) > 10) this.aim = Math.atan2(y, x); }
  reset() { this.pads = []; this.arena = -1; this.keys.clear(); this.buf = 0; this.ptr.clear(); this.aim = null; for (const p of this.el.pads) p.classList.remove('on'); }
  read(dt: number): Ctl {
    const has = (l: string[]) => l.some(k => this.keys.has(k)), turn = (has(['d', 'arrowright']) ? 1 : 0) - (has(['a', 'arrowleft']) ? 1 : 0); if (turn) this.aim = null;
    let hue: -1 | 0 | 1 = this.pads.length ? this.pads[this.pads.length - 1] : has(TEAL) ? 1 : has(AMB) ? 0 : this.arena >= 0 ? (this.arena as 0 | 1) : -1;
    if (hue < 0 && this.buf > 0) hue = this.hue; this.buf -= dt;
    return { aim: this.aim, turn, hue };
  }
}
const AMB = ['j', 'z', ' ', 'arrowup'], TEAL = ['k', 'x', 'arrowdown'];
