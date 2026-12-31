// Semua suara disintesis langsung dengan Web Audio API, tanpa berkas audio.
export class Sound {
  private ac?: AudioContext;
  private out!: GainNode; private mus!: GainNode;
  private noiseBuf!: AudioBuffer;
  private dOsc?: OscillatorNode; private dGain!: GainNode; private dFil!: BiquadFilterNode; private nGain!: GainNode;
  private nextNote = 0; private step = 0;
  sfx = true; music = true; biome = 0; dark = false;

  /** Harus dipanggil dari sentuhan pengguna. */
  unlock() {
    if (this.ac) { if (this.ac.state !== 'running') this.ac.resume().catch(() => { }); return; }
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return;
    try {
      const ac = this.ac = new AC();
      const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
      this.out = ac.createGain(); this.out.gain.value = .55; this.out.connect(comp);
      this.mus = ac.createGain(); this.fil = ac.createBiquadFilter(); this.fil.type = 'lowpass'; this.fil.Q.value = .4; this.fil.frequency.value = 14000; this.mus.connect(this.fil); this.fil.connect(comp);
      const len = ac.sampleRate * 4; this.noiseBuf = ac.createBuffer(1, len, len);
      const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      // Suara bor yang terus hidup, volumenya diatur tiap frame
      this.dOsc = ac.createOscillator(); this.dOsc.type = 'sawtooth'; this.dFil = ac.createBiquadFilter(); this.dFil.type = 'lowpass';
      this.dGain = ac.createGain(); this.dGain.gain.value = 0; this.nGain = ac.createGain(); this.nGain.gain.value = .5;
      const n = ac.createBufferSource(); n.buffer = this.noiseBuf; n.loop = true; n.connect(this.nGain); this.nGain.connect(this.dFil);
      this.dOsc.connect(this.dFil); this.dFil.connect(this.dGain); this.dGain.connect(this.out); this.dOsc.start(); n.start();
      // Dengung air: makin dalam makin berat
      this.hum = ac.createGain(); this.hum.gain.value = 0; this.humF = ac.createBiquadFilter(); this.humF.type = 'lowpass'; this.humF.frequency.value = 420; n.connect(this.humF); this.humF.connect(this.hum); this.hum.connect(this.out);
      this.deep = -2; this.apply();
    } catch { this.ac = undefined; }
  }
  apply() { if (!this.ac) return; this.out.gain.value = this.sfx ? .55 : 0; this.mus.gain.value = this.music ? .32 : 0; }
  private fil!: BiquadFilterNode; private hum!: GainNode; private humF!: BiquadFilterNode; private deep = -2; private call = 0;
  /** `d`: -1 di atas air, 0 baru menyelam, 1 di dasar palung. Musik teredam dan dengung air menebal. */
  dive(d: number) {
    const ac = this.ac; if (!ac || !this.hum) return; const t = ac.currentTime;
    if (Math.abs(d - this.deep) > .008) {
      this.deep = d; const k = Math.sqrt(Math.max(0, d));
      this.fil.frequency.setTargetAtTime(d < 0 ? 14000 : 3400 - 2500 * k, t, .25); this.hum.gain.setTargetAtTime(d < 0 ? 0 : .1 + k * .2, t, .4); this.humF.frequency.setTargetAtTime(420 - 270 * k, t, .4);
    }
    if (d < .06 || !this.call) this.call = t + 9; else if (t > this.call) { this.call = t + 16 + Math.random() * 18; if (d > .5 && Math.random() < .5) this.tone(70, 1.1, 'sawtooth', .05, 46); else { const f = 230 - d * 90; this.tone(f, 1.5, 'sine', .09, f * .62); this.tone(f * .62, 1.9, 'sine', .07, f * .85, 1.3); } }
  }
  splash() { this.burst(.55, 3200, .4); this.burst(.9, 900, .25, 1, 'bandpass'); }
  suspend(on: boolean) { if (!this.ac) return; (on ? this.ac.suspend() : this.ac.resume()).catch(() => { }); }

  drill(on: boolean, tier: number, load: number) {
    if (!this.ac || !this.dOsc) return;
    const t = this.ac.currentTime;
    this.dGain.gain.setTargetAtTime(on ? .13 : 0, t, .03);
    if (on) {
      this.dOsc.frequency.setTargetAtTime(62 + tier * 17 + load * 40 + Math.random() * 8, t, .03);
      this.dFil.frequency.setTargetAtTime(600 + tier * 280 + load * 700, t, .05);
    }
  }
  private tone(f: number, dur: number, type: OscillatorType = 'sine', vol = .3, to = f, at = 0) {
    if (!this.ac || !this.sfx) return;
    const t = this.ac.currentTime + at, o = this.ac.createOscillator(), g = this.ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(this.out); o.start(t); o.stop(t + dur + .02);
  }
  private burst(dur: number, freq: number, vol: number, q = 1, type: BiquadFilterType = 'lowpass') {
    if (!this.ac || !this.sfx) return;
    const t = this.ac.currentTime, s = this.ac.createBufferSource(), f = this.ac.createBiquadFilter(), g = this.ac.createGain();
    s.buffer = this.noiseBuf; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * .3), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.out); s.start(t, Math.random() * .5); s.stop(t + dur);
  }
  crack(hard: boolean) { this.burst(hard ? .2 : .13, hard ? 1500 : 900, .5); this.tone(hard ? 150 : 110, .1, 'triangle', .25, 50); }
  clank() { this.tone(900, .09, 'square', .1, 500); this.burst(.06, 4000, .2, 3, 'bandpass'); }
  gem(combo: number) {
    const sc = [0, 2, 4, 7, 9], n = Math.min(combo, 14), f = 523 * 2 ** ((sc[n % 5] + 12 * Math.floor(n / 5)) / 12);
    this.tone(f, .16, 'triangle', .28); this.tone(f * 1.5, .28, 'sine', .2, f * 1.5, .06);
  }
  coin() { this.tone(1318, .08, 'square', .09); this.tone(1760, .25, 'square', .09, 1760, .07); }
  chest() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, .22, 'triangle', .28, f, i * .07)); }
  relic() { [392, 494, 587, 784, 988, 1175].forEach((f, i) => this.tone(f, .6, 'sine', .22, f, i * .11)); }
  bubble() { for (let i = 0; i < 4; i++) this.tone(420 + i * 140, .09, 'sine', .22, 900 + i * 200, i * .05); }
  hurt() { this.tone(220, .25, 'sawtooth', .28, 60); this.burst(.16, 700, .4); }
  boom() { this.burst(.8, 900, 1); this.tone(110, .6, 'sine', .7, 28); }
  low() { this.tone(880, .1, 'square', .1); this.tone(880, .1, 'square', .1, 880, .16); }
  upgrade() { [330, 440, 554, 659, 880].forEach((f, i) => this.tone(f, .3, i % 2 ? 'square' : 'triangle', .15, f * 1.01, i * .08)); this.burst(.35, 5000, .12, 2, 'highpass'); }
  fever() { for (let i = 0; i < 9; i++) this.tone(440 * 2 ** (i / 6), .13, 'sawtooth', .1, 440 * 2 ** ((i + 2) / 6), i * .045); }
  sonar() { this.tone(1400, 1.1, 'sine', .3, 1250); this.tone(1400, .9, 'sine', .1, 1250, .35); }
  shield() { this.tone(280, .5, 'sine', .3, 900); }
  rise(len = 1.3) { this.burst(len, 2400, .4, 1, 'bandpass'); this.tone(180, len, 'sine', .3, 900); }
  click() { this.tone(620, .05, 'triangle', .15, 480); }
  deny() { this.tone(200, .14, 'square', .1, 150); }
  night() { [196, 185, 147, 98].forEach((f, i) => this.tone(f, .9, 'sine', .3, f * .97, i * .22)); }
  rumble() { this.burst(.4, 260, .4); }

  /** Musik latar generatif: berubah nada dasar di tiap bioma. */
  tick() {
    const ac = this.ac; if (!ac || !this.music || ac.state !== 'running') return;
    if (this.nextNote < ac.currentTime) this.nextNote = ac.currentTime + .05;
    while (this.nextNote < ac.currentTime + .3) {
      const root = [261.6, 220, 246.9, 174.6, 196][this.biome], minor = this.biome > 0 || this.dark;
      const sc = minor ? [0, 3, 5, 7, 10, 12, 15] : [0, 2, 4, 7, 9, 12, 14], i = this.step++;
      const play = (f: number, d: number, v: number, type: OscillatorType) => {
        const o = ac.createOscillator(), g = ac.createGain(), t = this.nextNote;
        o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.6, d * .25)); g.gain.exponentialRampToValueAtTime(.0001, t + d);
        o.connect(g); g.connect(this.mus); o.start(t); o.stop(t + d + .05);
      };
      if (i % 16 === 0) { const r = root / 2 * 2 ** ([0, -4, -5, -2][(i / 16) % 4] / 12); play(r / 2, 6.5, .3, 'sine'); play(r * 1.5, 6.5, .1, 'triangle'); play(r * (minor ? 2 ** (3 / 12) : 1.26), 6.5, .08, 'triangle'); }
      if ([0, 3, 6, 10, 12].includes(i % 16) && Math.random() < .75) play(root * 2 ** (sc[(Math.random() * sc.length) | 0] / 12), .9, .13, 'triangle');
      this.nextNote += .38;
    }
  }
}
