// Semua suara disintesis dengan Web Audio API, tanpa berkas audio.
export class Sound {
  private ac?: AudioContext; private out!: GainNode; private mus!: GainNode; private noise!: AudioBuffer;
  private next = 0; private step = 0; private last: Record<string, number> = {};
  sfx = .8; music = .5; mute = false; danger = false;

  /** Harus dipanggil dari sentuhan pengguna (syarat iOS dan Chrome). */
  unlock() {
    if (this.ac) { if (this.ac.state !== 'running') this.ac.resume().catch(() => { }); return; }
    const AC = window.AudioContext || (window as any).webkitAudioContext; if (!AC) return;
    try {
      const ac = this.ac = new AC(), comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
      this.out = ac.createGain(); this.out.connect(comp); this.mus = ac.createGain(); this.mus.connect(comp);
      this.noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.apply(); ac.resume().catch(() => { });
    } catch { this.ac = undefined; }
  }
  apply() { if (!this.ac) return; this.out.gain.value = this.mute ? 0 : this.sfx * .7; this.mus.gain.value = this.mute ? 0 : this.music * .5; }
  suspend(on: boolean) { if (this.ac) (on ? this.ac.suspend() : this.ac.resume()).catch(() => { }); }

  private tone(f: number, dur: number, type: OscillatorType = 'sine', vol = .3, to = f, at = 0, bus = this.out) {
    const ac = this.ac!, t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(.01, dur / 3)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + .02);
  }
  private hiss(dur: number, freq: number, vol: number, to = freq * .3, type: BiquadFilterType = 'lowpass') {
    const ac = this.ac!, t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = this.noise; f.type = type; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, to), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f); f.connect(g); g.connect(this.out); s.start(t, Math.random() * .5); s.stop(t + dur);
  }
  play(n: string, p = 0) {
    if (!this.ac || this.mute || this.ac.state !== 'running') return;
    const now = this.ac.currentTime; if (now - (this.last[n] ?? -1) < .035) return; this.last[n] = now;
    const seq = (fs: number[], gap: number, type: OscillatorType = 'triangle', v = .22, d = .22) => fs.forEach((f, i) => this.tone(f, d, type, v, f, i * gap));
    switch (n) {
      case 'coin': { const sc = [0, 2, 4, 7, 9], k = Math.min(p, 19), f = 587 * 2 ** ((sc[k % 5] + 12 * Math.floor(k / 5)) / 12); this.tone(f, .13, 'triangle', .22); this.tone(f * 1.5, .2, 'sine', .13, f * 1.5, .05); break; }
      case 'feed': this.tone(420, .09, 'sine', .22, 240); break;
      case 'eat': this.tone(300, .06, 'square', .06, 520); this.tone(380, .05, 'square', .05, 600, .07); break;
      case 'grow': seq([523, 659, 784, 1047], .06); break;
      case 'buy': seq([660, 880], .07); break;
      case 'no': this.tone(190, .14, 'square', .08, 130); break;
      case 'laser': this.tone(1500, .1, 'sawtooth', .1, 260); break;
      case 'zap': this.tone(2200, .14, 'square', .07, 120); this.hiss(.12, 6000, .16, 1500, 'bandpass'); break;
      case 'rail': this.hiss(.35, 5000, .4); this.tone(900, .35, 'sawtooth', .2, 50); break;
      case 'charge': this.tone(140 + p * 500, .09, 'triangle', .08); break;
      case 'crit': this.tone(1200, .18, 'square', .12, 300); this.hiss(.14, 2500, .35); break;
      case 'clink': this.tone(2400, .16, 'sine', .22, 2100); this.tone(3300, .12, 'sine', .1); break;
      case 'warn': seq([330, 262, 330, 262], .16, 'square', .07, .14); break;
      case 'roar': this.tone(130, .8, 'sawtooth', .22, 42); this.hiss(.7, 700, .4); break;
      case 'bite': this.hiss(.1, 1800, .32); this.tone(180, .1, 'square', .1, 70); break;
      case 'die': this.tone(420, .5, 'triangle', .2, 90); break;
      case 'boom': this.hiss(.6, 1300, .6); this.tone(120, .5, 'sine', .4, 35); break;
      case 'pop': this.tone(500, .07, 'sine', .22, 1300); break;
      case 'pet': seq([784, 988], .07, 'sine', .2); break;
      case 'magnet': this.tone(180, .45, 'sine', .3, 900); break;
      case 'shield': this.tone(620, .4, 'sine', .18, 1240); break;
      case 'ink': this.hiss(.2, 600, .4, 200); break;
      case 'refine': seq([1175, 1568], .05, 'sine', .14); break;
      case 'dash': this.hiss(.25, 900, .22, 3500, 'bandpass'); this.tone(660, .2, 'triangle', .15, 1320); break;
      case 'event': seq([392, 494, 587, 784], .1, 'sine', .18, .4); break;
      case 'win': seq([523, 659, 784, 1047, 1319, 1568], .12, 'triangle', .24, .5); break;
      case 'lose': seq([392, 330, 262, 196], .2, 'triangle', .2, .4); break;
    }
  }
  /** Musik latar generatif: nada pentatonik jarang, bas berdenyut saat bahaya. */
  tick() {
    const ac = this.ac; if (!ac || this.mute || !this.music || ac.state !== 'running') return;
    if (this.next < ac.currentTime - 1) this.next = ac.currentTime;
    while (this.next < ac.currentTime + .15) {
      const at = this.next - ac.currentTime, i = this.step++, roots = this.danger ? [110, 110, 104, 98] : [147, 196, 165, 220], r = roots[(i >> 4) % 4], sc = this.danger ? [0, 1, 5, 7, 8] : [0, 4, 7, 9, 14];
      if (i % 16 === 0) for (const k of [1, 1.5, 2]) this.tone(r * k, 4.6, 'sine', .13, r * k, at, this.mus);
      if (this.danger ? i % 2 === 0 : i % 8 === 0) this.tone(r / 2, .3, 'triangle', this.danger ? .3 : .2, r / 2, at, this.mus);
      if (Math.random() < (this.danger ? .4 : .5)) { const f = r * 2 * 2 ** (sc[Math.random() * 5 | 0] / 12); this.tone(f, .9, 'triangle', .09, f, at, this.mus); this.tone(f, .6, 'triangle', .035, f, at + .3, this.mus); }
      this.next += this.danger ? .2 : .3;
    }
  }
}
