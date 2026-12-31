// Semua suara disintesis dengan Web Audio, tanpa berkas.
export class Sound {
  private c?: AudioContext; private master!: GainNode; private sfx!: GainNode; private amb!: GainNode; private beam: { g: GainNode; f: BiquadFilterNode; o: OscillatorNode[] }[] = []; private noise!: AudioBuffer; private timer = 0; private lastHit = 0; opt = { sfx: .8, amb: .5, mute: false }; mood = 0;
  /** Dipanggil dari sentuhan pertama: peramban melarang suara sebelum itu. */
  wake() {
    if (this.c) { if (this.c.state !== 'running') this.c.resume().catch(() => { }); return; }
    try { this.c = new AudioContext({ latencyHint: 'interactive' }); } catch { return; }
    const c = this.c, comp = c.createDynamicsCompressor(); this.master = c.createGain(); this.master.connect(comp).connect(c.destination); this.sfx = c.createGain(); this.amb = c.createGain(); this.sfx.connect(this.master); this.amb.connect(this.master);
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Laut: derau tersaring yang naik-turun seperti ombak, dua lapis dengan tempo berbeda
    for (const [f, hz, v] of [[420, .09, .16], [900, .137, .05]]) { const n = c.createBufferSource(), lp = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); n.buffer = this.noise; n.loop = true; lp.type = 'lowpass'; lp.frequency.value = f; g.gain.value = v; l.frequency.value = hz; lg.gain.value = v * .7; l.connect(lg).connect(g.gain); n.connect(lp).connect(g).connect(this.amb); n.start(); l.start(); }
    // Dengung sorotan: ambar hangat, toska tegang
    for (const [f, type] of [[[110, 165.2], 'triangle'], [[155.6, 233.8], 'sawtooth']] as [number[], OscillatorType][]) { const g = c.createGain(), lp = c.createBiquadFilter(); g.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 500; const o = f.map(hz => { const x = c.createOscillator(); x.type = type; x.frequency.value = hz; x.connect(lp); x.start(); return x; }); lp.connect(g).connect(this.sfx); this.beam.push({ g, f: lp, o }); }
    this.apply(); this.pad();
  }
  apply() { if (!this.c) return; const t = this.c.currentTime; this.master.gain.setTargetAtTime(this.opt.mute ? 0 : .9, t, .03); this.sfx.gain.setTargetAtTime(this.opt.sfx, t, .03); this.amb.gain.setTargetAtTime(this.opt.amb, t, .1); }
  hide(h: boolean) { if (!this.c) return; if (h) { this.c.suspend().catch(() => { }); } else this.c.resume().catch(() => { }); }
  private pad() { // akor panjang acak dari tangga nada pentatonik; makin tinggi konvoi, makin terang
    clearTimeout(this.timer); this.timer = window.setTimeout(() => this.pad(), 3800 + Math.random() * 2600); if (!this.c || this.c.state !== 'running') return;
    const s = [98, 116.5, 130.8, 146.8, 174.6, 196, 233.1]; for (let i = 0; i < 2 + (this.mood > 3 ? 1 : 0); i++) { const f = s[Math.random() * s.length | 0] * (i === 2 ? 4 : i + 1); this.tone(f, 5, .05 / (i + 1), 'sine', this.amb, 1.6, i * .35); this.tone(f * 1.004, 5, .035 / (i + 1), 'triangle', this.amb, 1.8, i * .35); }
  }
  private tone(f: number, len: number, v: number, type: OscillatorType = 'sine', out = this.sfx, att = .004, at = 0, to = 0) { const c = this.c; if (!c || c.state !== 'running') return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .05); }
  private hiss(len: number, v: number, f: number, to: number, q = .8) { const c = this.c; if (!c || c.state !== 'running') return; const t = c.currentTime, n = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); n.buffer = this.noise; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); n.connect(b).connect(g).connect(this.sfx); n.start(t, Math.random()); n.stop(t + len); }
  shine(hue: number, spin: number) { if (!this.c) return; const t = this.c.currentTime; this.beam.forEach((b, i) => { b.g.gain.setTargetAtTime(hue === i ? i ? .035 : .07 : 0, t, .04); b.f.frequency.setTargetAtTime(420 + Math.min(1400, spin * 260), t, .06); }); }
  hit(far: boolean) { const n = performance.now(); if (n - this.lastHit < 45) return; this.lastHit = n; this.tone(far ? 880 : 520, .07, .05, 'square'); }
  kill(far: boolean) { this.hiss(.3, .35, 1500, 180); this.tone(far ? 190 : 240, .28, .3, 'sine', this.sfx, .003, 0, 48); if (far) [0, .06, .12].forEach((d, i) => this.tone(587 * Math.pow(1.335, i), .3, .09, 'triangle', this.sfx, .004, d)); }
  dock(combo: number) { const s = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], f = 392 * Math.pow(2, s[Math.min(s.length - 1, Math.max(0, combo - 1))] / 12); this.tone(f, .9, .2, 'sine'); this.tone(f * 2.76, .35, .05, 'sine'); this.tone(f * 1.5, .8, .1, 'sine', this.sfx, .004, .09); }
  wreck() { this.hiss(.7, .6, 900, 90, .5); this.tone(130, .6, .35, 'sawtooth', this.sfx, .004, 0, 40); }
  echo() { this.tone(660, .5, .07, 'sine', this.sfx, .01, 0, 990); }
  dry() { this.hiss(.35, .2, 700, 200); this.tone(180, .25, .12, 'triangle', this.sfx, .004, 0, 90); }
  clear() { [0, 4, 7, 12].forEach((n, i) => this.tone(294 * Math.pow(2, n / 12), .9, .11, 'triangle', this.sfx, .01, i * .09)); }
  over() { [0, -3, -7, -12].forEach((n, i) => this.tone(294 * Math.pow(2, n / 12), 1.3, .14, 'triangle', this.sfx, .02, i * .2)); }
  boss() { this.tone(62, 1.8, .4, 'sawtooth', this.sfx, .3, 0, 46); this.tone(65.5, 1.8, .3, 'sawtooth', this.sfx, .3, 0, 48); }
  tap() { this.tone(620, .06, .08, 'triangle'); }
}
