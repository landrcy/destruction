// Procedural Web Audio Synthesizer — tactile minimalist destruction foley (zero audio files)

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
    this.muted = false;
    this.lastCreak = 0;
    this.lastGlass = 0;
    this.lastCollapse = 0;
    this.laserGain = null;
    this.laserOsc = null;
    this.rewindGain = null;
    this.rewindOsc = null;
  }

  unlock() {
    if (this.muted) return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.knee.value = 18;
      comp.ratio.value = 8;
      comp.attack.value = 0.003;
      comp.release.value = 0.16;

      this.master = this.ctx.createGain();
      this.master.gain.value = 0.52;
      this.master.connect(comp);
      comp.connect(this.ctx.destination);

      const sr = this.ctx.sampleRate;
      this.noiseBuffer = this.ctx.createBuffer(1, sr * 2, sr);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) {
      this.master.gain.value = m ? 0 : 0.52;
    }
    if (m) {
      this.stopLaser();
      this.stopRewind();
    }
  }

  playExplosion(scale = 1.0) {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const dur = Math.min(2.4, 0.55 + scale * 0.65);

    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(Math.max(42, 125 - scale * 22), now);
    osc.frequency.exponentialRampToValueAtTime(24, now + dur * 0.7);
    oscGain.gain.setValueAtTime(Math.min(0.85, 0.38 * scale), now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.75);
    osc.connect(oscGain);
    oscGain.connect(this.master);
    osc.start(now);
    osc.stop(now + dur * 0.8);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(2200, 950 + scale * 450), now);
    filter.frequency.exponentialRampToValueAtTime(110, now + dur);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(Math.min(0.75, 0.34 * scale), now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.master);
    src.start(now);
    src.stop(now + dur);
  }

  playRailgun() {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    // Supersonic electromagnetic crack
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.24);
    g.gain.setValueAtTime(0.42, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.28);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.setValueAtTime(850, now);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.32, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    src.connect(f);
    f.connect(ng);
    ng.connect(this.master);
    src.start(now);
    src.stop(now + 0.2);
  }

  playCannon() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220 + Math.random() * 45, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.085);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playRocket() {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(1100, now);
    f.frequency.exponentialRampToValueAtTime(380, now + 0.26);
    f.Q.value = 1.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(now);
    src.stop(now + 0.3);
  }

  playSonic() {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.52);
    g.gain.setValueAtTime(0.5, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.6);
  }

  playDrill() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.linearRampToValueAtTime(145, now + 0.22);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 420;
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(f);
    f.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  playGlass() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastGlass < 0.06) return;
    this.lastGlass = now;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    const base = 1800 + Math.random() * 2400;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.55, now + 0.09);
    g.gain.setValueAtTime(0.07, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playCollapse(intensity = 0.8) {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    if (now - this.lastCollapse < 0.14) return;
    this.lastCollapse = now;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(160, now);
    filter.Q.value = 1.2;

    const g = this.ctx.createGain();
    const dur = 0.45 + intensity * 0.55;
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(Math.min(0.42, 0.22 * intensity), now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(now);
    src.stop(now + dur);
  }

  playCreak() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastCreak < 0.25) return;
    this.lastCreak = now;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.linearRampToValueAtTime(72, now + 0.22);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 320;
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(f);
    f.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  playBeep(pitch = 920) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, now);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  playImpact(strength = 1) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.16);
    g.gain.setValueAtTime(Math.min(0.4, 0.2 * strength), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  playQuake() {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(95, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.55, now + 0.25);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.85);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(now);
    src.stop(now + 1.9);
  }

  playVortex() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(55, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 2.4);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(220, now);
    f.frequency.exponentialRampToValueAtTime(1100, now + 2.4);
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.4);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2.5);
    osc.connect(f);
    f.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 2.6);
  }

  startLaser() {
    if (this.muted || !this.ctx || this.laserOsc) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const f = this.ctx.createBiquadFilter();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    f.type = 'bandpass';
    f.frequency.setValueAtTime(620, now);
    f.Q.value = 3;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.16, now + 0.08);
    osc.connect(f);
    f.connect(g);
    g.connect(this.master);
    osc.start(now);
    this.laserOsc = osc;
    this.laserGain = g;
  }

  stopLaser() {
    if (!this.laserOsc || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      this.laserGain.gain.cancelScheduledValues(now);
      this.laserGain.gain.linearRampToValueAtTime(0.0001, now + 0.06);
      this.laserOsc.stop(now + 0.08);
    } catch (_) {}
    this.laserOsc = null;
    this.laserGain = null;
  }

  startRewind() {
    if (this.muted || !this.ctx || this.rewindOsc) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const f = this.ctx.createBiquadFilter();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.linearRampToValueAtTime(340, now + 1.5);
    f.type = 'lowpass';
    f.frequency.value = 600;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.12);
    osc.connect(f);
    f.connect(g);
    g.connect(this.master);
    osc.start(now);
    this.rewindOsc = osc;
    this.rewindGain = g;
  }

  stopRewind() {
    if (!this.rewindOsc || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      this.rewindGain.gain.cancelScheduledValues(now);
      this.rewindGain.gain.linearRampToValueAtTime(0.0001, now + 0.08);
      this.rewindOsc.stop(now + 0.1);
    } catch (_) {}
    this.rewindOsc = null;
    this.rewindGain = null;
  }
}
