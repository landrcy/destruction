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
    this.lastClack = 0;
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
      this.master.gain.value = 0.56;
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
      this.master.gain.value = m ? 0 : 0.56;
    }
    if (m) {
      this.stopLaser();
      this.stopRewind();
    }
  }

  playExplosion(scale = 1.0) {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const dur = Math.min(2.6, 0.55 + scale * 0.7);

    // 1. Deep tactile sub-bass punch
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(Math.max(46, 132 - scale * 20), now);
    osc.frequency.exponentialRampToValueAtTime(22, now + dur * 0.72);
    oscGain.gain.setValueAtTime(Math.min(0.92, 0.44 * scale), now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.78);
    osc.connect(oscGain);
    oscGain.connect(this.master);
    osc.start(now);
    osc.stop(now + dur * 0.82);

    // 2. Crisp initial concrete crack / blast snap
    const snap = this.ctx.createBufferSource();
    snap.buffer = this.noiseBuffer;
    const snapF = this.ctx.createBiquadFilter();
    snapF.type = 'bandpass';
    snapF.frequency.setValueAtTime(1750, now);
    snapF.Q.value = 0.8;
    const snapG = this.ctx.createGain();
    snapG.gain.setValueAtTime(Math.min(0.5, 0.24 * scale), now);
    snapG.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    snap.connect(snapF);
    snapF.connect(snapG);
    snapG.connect(this.master);
    snap.start(now);
    snap.stop(now + 0.075);

    // 3. Rolling blast tail
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(2400, 1050 + scale * 480), now);
    filter.frequency.exponentialRampToValueAtTime(95, now + dur);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(Math.min(0.78, 0.36 * scale), now);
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
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1550, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.25);
    g.gain.setValueAtTime(0.45, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.29);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.setValueAtTime(900, now);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.36, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    src.connect(f);
    f.connect(ng);
    ng.connect(this.master);
    src.start(now);
    src.stop(now + 0.21);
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
    if (now - this.lastGlass < 0.05) return;
    this.lastGlass = now;

    // Crisp dual-harmonic glass shimmer!
    const base = 2100 + Math.random() * 2200;
    for (let i = 0; i < 2; i++) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      const t0 = now + i * 0.018;
      const freq = i === 0 ? base : base * 1.42;
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.62, t0 + 0.085);
      g.gain.setValueAtTime(i === 0 ? 0.075 : 0.048, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.09);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + 0.095);
    }
  }

  // Tactile dry concrete/masonry clack when tumbling debris blocks collide or bounce!
  playClack(strength = 0.5) {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    if (now - this.lastClack < 0.042) return;
    this.lastClack = now;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(620 + Math.random() * 680, now);
    filter.Q.value = 3.2;

    const g = this.ctx.createGain();
    const vol = Math.min(0.16, 0.055 + strength * 0.09);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.048);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(now);
    src.stop(now + 0.055);
  }

  playCollapse(intensity = 0.8) {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    if (now - this.lastCollapse < 0.12) return;
    this.lastCollapse = now;

    // Heavy low-end tonnage thud
    const thud = this.ctx.createOscillator();
    const thudG = this.ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(76 + Math.random() * 14, now);
    thud.frequency.exponentialRampToValueAtTime(24, now + 0.34);
    thudG.gain.setValueAtTime(Math.min(0.46, 0.22 * intensity), now);
    thudG.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    thud.connect(thudG);
    thudG.connect(this.master);
    thud.start(now);
    thud.stop(now + 0.4);

    // Crunchy cascading rubble rumble
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(220 + intensity * 120, now);
    filter.frequency.exponentialRampToValueAtTime(110, now + 0.65);
    filter.Q.value = 1.05;

    const g = this.ctx.createGain();
    const dur = 0.5 + intensity * 0.6;
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(Math.min(0.46, 0.25 * intensity), now + 0.05);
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
    if (now - this.lastCreak < 0.22) return;
    this.lastCreak = now;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(128, now);
    osc.frequency.exponentialRampToValueAtTime(64, now + 0.28);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(340, now);
    f.Q.value = 3.5;
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(f);
    f.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.32);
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

  playTether(snap = false, power = 1.0) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const p = Math.min(3.8, Math.max(0.8, power));
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    if (snap) {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(860 + p * 220, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.18 + p * 0.03);
      g.gain.setValueAtTime(Math.min(0.45, 0.26 + p * 0.06), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22 + p * 0.03);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.26 + p * 0.03);
    } else {
      const dur = 0.48 + Math.min(0.42, (p - 1) * 0.14);
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(125, now);
      osc.frequency.exponentialRampToValueAtTime(340 + p * 140, now + dur);
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(480 + p * 110, now);
      f.Q.value = 4.2;
      g.gain.setValueAtTime(0.02, now);
      g.gain.linearRampToValueAtTime(Math.min(0.26, 0.15 + p * 0.035), now + dur * 0.82);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.06);
      osc.connect(f);
      f.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + dur + 0.08);
    }
  }

  playCryo(shatter = false) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (!shatter) {
      // Crystalline flash-freeze chime + icy hiss
      const freqs = [1320, 1980, 2640];
      for (let i = 0; i < freqs.length; i++) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freqs[i], now + i * 0.025);
        osc.frequency.exponentialRampToValueAtTime(freqs[i] * 1.18, now + 0.45 + i * 0.03);
        g.gain.setValueAtTime(0.001, now + i * 0.025);
        g.gain.linearRampToValueAtTime(0.09, now + i * 0.025 + 0.04);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
        osc.connect(g);
        g.connect(this.master);
        osc.start(now + i * 0.025);
        osc.stop(now + 0.68);
      }
      if (this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(3400, now);
        const ng = this.ctx.createGain();
        ng.gain.setValueAtTime(0.18, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
        src.connect(hp);
        hp.connect(ng);
        ng.connect(this.master);
        src.start(now);
        src.stop(now + 0.58);
      }
    } else {
      // Crisp brittle thermal-shock crystal shatter!
      if (this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2800, now);
        bp.Q.value = 1.6;
        const ng = this.ctx.createGain();
        ng.gain.setValueAtTime(0.32, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
        src.connect(bp);
        bp.connect(ng);
        ng.connect(this.master);
        src.start(now);
        src.stop(now + 0.36);
      }
      for (let i = 0; i < 4; i++) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        const f0 = 1800 + i * 480 + Math.random() * 240;
        osc.frequency.setValueAtTime(f0, now + i * 0.02);
        osc.frequency.exponentialRampToValueAtTime(f0 * 0.45, now + 0.16 + i * 0.02);
        g.gain.setValueAtTime(0.08, now + i * 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.18 + i * 0.02);
        osc.connect(g);
        g.connect(this.master);
        osc.start(now + i * 0.02);
        osc.stop(now + 0.2 + i * 0.02);
      }
    }
  }

  playGravityBomb(phase = 'lift') {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    if (phase === 'lift') {
      // Deep anti-gravity rising harmonic hum
      osc.type = 'sine';
      osc.frequency.setValueAtTime(62, now);
      osc.frequency.exponentialRampToValueAtTime(260, now + 1.45);
      g.gain.setValueAtTime(0.01, now);
      g.gain.linearRampToValueAtTime(0.24, now + 0.25);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.55);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 1.6);
    } else if (phase === 'slam') {
      // Massive inverted-G bass drop slam!
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(28, now + 0.42);
      g.gain.setValueAtTime(0.46, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.5);
    }
  }

  playLightning() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    // Sharp electric crackle + rolling thunder snap!
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2600, now);
      bp.frequency.exponentialRampToValueAtTime(160, now + 0.55);
      bp.Q.value = 1.2;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.42, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(this.master);
      src.start(now);
      src.stop(now + 0.62);
    }
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.24);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  playTornado() {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(220, now);
    bp.frequency.linearRampToValueAtTime(520, now + 0.9);
    bp.frequency.linearRampToValueAtTime(280, now + 2.2);
    bp.Q.value = 2.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.26, now + 0.35);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2.3);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.master);
    src.start(now);
    src.stop(now + 2.35);
  }

  playImplosion(burst = false) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    if (!burst) {
      // Vacuum inward suck drop
      osc.type = 'sine';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 1.05);
      g.gain.setValueAtTime(0.02, now);
      g.gain.linearRampToValueAtTime(0.32, now + 0.95);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.12);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 1.15);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(24, now + 0.45);
      g.gain.setValueAtTime(0.48, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.52);
    }
  }

  playBoulder() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.55);
    g.gain.setValueAtTime(0.36, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.62);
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
