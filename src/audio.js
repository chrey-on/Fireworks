/**
 * Procedural Web Audio synthesizer for KALYE 2027.
 * Zero external audio assets — all fireworks, fuse sizzle, yero reverb,
 * torotot horns, and distant dog barks are generated cleanly in-browser.
 */

export class PaputokAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.dryGain = null;
    this.wetGain = null;
    this.reverb = null;
    this.whiteBuffer = null;
    this.pinkBuffer = null;
    this.muted = false;
    this.ambienceActive = false;
    this.ambienceTimer = null;
    this.activeFuse = null;
    this.unlocked = false;
    this._activeVoices = 0;
    this._maxVoices = 44;
  }

  ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      this.ctx = new AudioCtx();

      // Master safety compressor so overlapping salvo bursts never clip speakers.
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -12;
      comp.knee.value = 18;
      comp.ratio.value = 6;
      comp.attack.value = 0.004;
      comp.release.value = 0.18;

      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.78;

      this.dryGain = this.ctx.createGain();
      this.dryGain.gain.value = 0.86;

      this.wetGain = this.ctx.createGain();
      this.wetGain.gain.value = 0.38;

      this.reverb = this.ctx.createConvolver();
      this.reverb.buffer = this._createStreetReverbBuffer(1.75, 2.8);

      this.dryGain.connect(comp);
      this.wetGain.connect(this.reverb);
      this.reverb.connect(comp);
      comp.connect(this.master);
      this.master.connect(this.ctx.destination);

      this.whiteBuffer = this._createWhiteNoiseBuffer(3.2);
      this.pinkBuffer = this._createPinkNoiseBuffer(3.2);
      this.unlocked = true;
      return true;
    } catch {
      return false;
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.78, this.ctx.currentTime, 0.02);
    }
    if (this.muted) {
      this.stopFuse();
    }
  }

  toggleAmbience(enable) {
    this.ambienceActive = Boolean(enable);
    if (this.ambienceTimer) {
      window.clearTimeout(this.ambienceTimer);
      this.ambienceTimer = null;
    }
    if (!this.ambienceActive) return;

    this.ensureContext();
    this._scheduleNextAmbientEvent(true);
  }

  _scheduleNextAmbientEvent(immediate = false) {
    if (!this.ambienceActive) return;
    const delayMs = immediate ? 350 : 1800 + Math.random() * 2900;
    this.ambienceTimer = window.setTimeout(() => {
      if (!this.ambienceActive) return;
      if (!this.muted && this.ctx && this.ctx.state === 'running') {
        const roll = Math.random();
        if (roll < 0.38) {
          this.playTorotot(0.14 + Math.random() * 0.08);
        } else if (roll < 0.68) {
          this.playDistantBoom();
        } else {
          this.playDistantDogBark();
        }
      }
      this._scheduleNextAmbientEvent(false);
    }, delayMs);
  }

  _createWhiteNoiseBuffer(seconds) {
    const length = Math.floor(this.ctx.sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  _createPinkNoiseBuffer(seconds) {
    const length = Math.floor(this.ctx.sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029049;
      b1 = 0.985 * b1 + white * 0.032539;
      b2 = 0.95 * b2 + white * 0.048056;
      data[i] = (b0 + b1 + b2 + white * 0.18) * 1.4;
    }
    return buffer;
  }

  /**
   * Simulates sound slapping between corrugated yero walls and concrete alleys.
   */
  _createStreetReverbBuffer(duration, decay) {
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * duration);
    const impulse = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const out = impulse.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        let sample = (Math.random() * 2 - 1) * Math.pow(1 - t, decay);
        // Subtle discrete alley slapback echoes at 90ms and 220ms
        const echo1 = Math.floor(rate * (ch === 0 ? 0.092 : 0.108));
        const echo2 = Math.floor(rate * (ch === 0 ? 0.215 : 0.242));
        if (Math.abs(i - echo1) < rate * 0.012) sample *= 1.9;
        if (Math.abs(i - echo2) < rate * 0.018) sample *= 1.5;
        out[i] = sample;
      }
    }
    return impulse;
  }

  _canSpawnVoice() {
    if (this.muted || !this.unlocked || !this.ctx || this.ctx.state !== 'running') return false;
    return this._activeVoices < this._maxVoices;
  }

  _trackVoice(durationSec) {
    this._activeVoices++;
    window.setTimeout(() => {
      this._activeVoices = Math.max(0, this._activeVoices - 1);
    }, Math.ceil(durationSec * 1000) + 60);
  }

  _routeNode(node, wetAmount = 0.45, panValue = 0) {
    let source = node;
    if (panValue !== 0 && typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.max(-0.9, Math.min(0.9, panValue));
      node.connect(panner);
      source = panner;
    }
    source.connect(this.dryGain);
    if (wetAmount > 0) {
      const send = this.ctx.createGain();
      send.gain.value = wetAmount;
      source.connect(send);
      send.connect(this.wetGain);
    }
  }

  /* ----------------------------------------------------------------------
     Tactile Ignition & Ambient Sounds
     ---------------------------------------------------------------------- */
  startFuse(durationMs = 700) {
    if (this.muted || !this.ensureContext()) return;
    this.stopFuse();

    const now = this.ctx.currentTime;
    const dur = Math.max(0.25, durationMs / 1000);

    const src = this.ctx.createBufferSource();
    src.buffer = this.whiteBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3400, now);
    filter.frequency.exponentialRampToValueAtTime(5200, now + dur);
    filter.Q.value = 1.8;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.05);

    src.connect(filter);
    filter.connect(gain);
    this._routeNode(gain, 0.12);

    src.start(now);
    src.stop(now + dur + 0.08);
    this.activeFuse = { src, gain };
  }

  stopFuse() {
    if (!this.activeFuse) return;
    try {
      const { src, gain } = this.activeFuse;
      if (this.ctx) {
        gain.gain.cancelScheduledValues(this.ctx.currentTime);
        gain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.02);
        src.stop(this.ctx.currentTime + 0.06);
      }
    } catch {
      // Ignore already stopped source
    }
    this.activeFuse = null;
  }

  playSparkTick() {
    if (!this._canSpawnVoice()) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.whiteBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 4200 + Math.random() * 2400;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.dryGain);

    src.start(now, Math.random() * 1.5, 0.05);
    this._trackVoice(0.06);
  }

  playLusisCrackle() {
    if (!this._canSpawnVoice()) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.whiteBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 5000 + Math.random() * 3200;
    bp.Q.value = 2.0;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.055, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    src.connect(bp);
    bp.connect(g);
    this._routeNode(g, 0.14, (Math.random() - 0.5) * 0.5);
    src.start(now, Math.random() * 1.6, 0.06);
    this._trackVoice(0.07);
  }

  playParolChime() {
    if (!this._canSpawnVoice()) return;
    const now = this.ctx.currentTime;
    const notes = [880, 1174.66, 1396.91, 1760];
    notes.forEach((freq, i) => {
      const t = now + i * 0.055;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.05, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
      osc.connect(g);
      this._routeNode(g, 0.65, -0.2 + i * 0.15);
      osc.start(t);
      osc.stop(t + 0.7);
      this._trackVoice(0.72);
    });
  }

  playLampBuzz() {
    if (!this._canSpawnVoice()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, now);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 340;
    bp.Q.value = 3.2;
    g.gain.setValueAtTime(0.065, now);
    g.gain.setValueAtTime(0.015, now + 0.08);
    g.gain.setValueAtTime(0.075, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    osc.connect(bp);
    bp.connect(g);
    this._routeNode(g, 0.25, 0.45);
    osc.start(now);
    osc.stop(now + 0.36);
    this._trackVoice(0.38);
  }

  playLaundryFlump() {
    if (!this._canSpawnVoice()) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(700, now);
    lp.frequency.exponentialRampToValueAtTime(160, now + 0.22);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    src.connect(lp);
    lp.connect(g);
    this._routeNode(g, 0.3, -0.35);
    src.start(now, Math.random() * 1.2, 0.26);
    this._trackVoice(0.28);
  }

  playCarAlarm() {
    if (!this._canSpawnVoice()) return;
    const now = this.ctx.currentTime;
    // Muffled distant "weep-weep-weep-woop" neighborhood car alarm gag
    for (let i = 0; i < 4; i++) {
      const t = now + i * 0.28;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const bp = this.ctx.createBiquadFilter();
      osc.type = 'square';
      osc.frequency.setValueAtTime(i % 2 === 0 ? 740 : 960, t);
      osc.frequency.linearRampToValueAtTime(i % 2 === 0 ? 1120 : 620, t + 0.2);
      bp.type = 'bandpass';
      bp.frequency.value = 1150;
      bp.Q.value = 2.4;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.042, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.23);
      osc.connect(bp);
      bp.connect(g);
      this._routeNode(g, 0.78, 0.6);
      osc.start(t);
      osc.stop(t + 0.25);
      this._trackVoice(0.26);
    }
  }

  playJeepneyHorn() {
    if (!this._canSpawnVoice()) return;
    const now = this.ctx.currentTime;
    // Iconic Philippine jeepney "pot-pot-POOOOT!" dual-tone airhorn
    const hits = [
      { t: 0, dur: 0.11 },
      { t: 0.16, dur: 0.11 },
      { t: 0.34, dur: 0.36 },
    ];
    for (const h of hits) {
      const st = now + h.t;
      for (const f of [329.63, 415.3]) {
        const osc = this.ctx.createOscillator();
        const lp = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, st);
        lp.type = 'lowpass';
        lp.frequency.value = 1850;
        g.gain.setValueAtTime(0.0001, st);
        g.gain.linearRampToValueAtTime(0.055, st + 0.015);
        g.gain.setValueAtTime(0.05, st + h.dur - 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, st + h.dur);
        osc.connect(lp);
        lp.connect(g);
        this._routeNode(g, 0.62, 0);
        osc.start(st);
        osc.stop(st + h.dur + 0.03);
        this._trackVoice(h.dur + 0.05);
      }
    }
  }

  playTanodWhistle() {
    if (!this._canSpawnVoice()) return;
    const now = this.ctx.currentTime;
    // Pea-whistle trill + second sharp blow from Barangay Tanod!
    const blows = [
      { t: 0, dur: 0.24 },
      { t: 0.32, dur: 0.38 },
    ];
    for (const b of blows) {
      const st = now + b.t;
      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoG = this.ctx.createGain();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2480, st);
      lfo.frequency.value = 34;
      lfoG.gain.value = 120;
      lfo.connect(lfoG);
      lfoG.connect(osc.frequency);
      g.gain.setValueAtTime(0.0001, st);
      g.gain.linearRampToValueAtTime(0.068, st + 0.02);
      g.gain.setValueAtTime(0.06, st + b.dur - 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, st + b.dur);
      osc.connect(g);
      this._routeNode(g, 0.72, -0.55);
      osc.start(st);
      lfo.start(st);
      osc.stop(st + b.dur + 0.03);
      lfo.stop(st + b.dur + 0.03);
      this._trackVoice(b.dur + 0.05);
    }
  }

  playCountdownTick(isFinal = false) {
    if (!this._canSpawnVoice()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = isFinal ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(isFinal ? 880 : 520, now);
    osc.frequency.exponentialRampToValueAtTime(isFinal ? 440 : 280, now + (isFinal ? 0.45 : 0.12));

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = isFinal ? 2400 : 1200;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(isFinal ? 0.24 : 0.14, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (isFinal ? 0.55 : 0.16));

    osc.connect(filter);
    filter.connect(gain);
    this._routeNode(gain, 0.45);
    osc.start(now);
    osc.stop(now + (isFinal ? 0.6 : 0.18));
    this._trackVoice(isFinal ? 0.6 : 0.2);
  }

  playTorotot(volume = 0.22) {
    if (!this._canSpawnVoice()) return;
    const now = this.ctx.currentTime;
    const dur = 0.34 + Math.random() * 0.28;
    const baseFreq = 390 + Math.random() * 210;

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(baseFreq * 0.92, now);
    osc.frequency.linearRampToValueAtTime(baseFreq * 1.12, now + 0.05);
    osc.frequency.linearRampToValueAtTime(baseFreq * 0.98, now + dur);

    // Paper reed rasp vibrato
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 26 + Math.random() * 14;
    lfoGain.gain.value = 18;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = baseFreq * 2.2;
    bp.Q.value = 2.6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.03);
    gain.gain.setValueAtTime(volume * 0.9, now + dur - 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(bp);
    bp.connect(gain);
    this._routeNode(gain, 0.52);

    osc.start(now);
    lfo.start(now);
    osc.stop(now + dur + 0.04);
    lfo.stop(now + dur + 0.04);
    this._trackVoice(dur + 0.06);
  }

  playDistantBoom() {
    if (!this._canSpawnVoice()) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkBuffer;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(280 + Math.random() * 140, now);
    lp.frequency.exponentialRampToValueAtTime(65, now + 0.85);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.18 + Math.random() * 0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);

    src.connect(lp);
    lp.connect(gain);
    this._routeNode(gain, 0.9);
    src.start(now, Math.random() * 1.2, 1.0);
    this._trackVoice(1.0);
  }

  playDistantDogBark() {
    if (!this._canSpawnVoice()) return;
    const now = this.ctx.currentTime;
    const barks = Math.random() < 0.5 ? 2 : 1;
    for (let i = 0; i < barks; i++) {
      const t = now + i * 0.24;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(340 + Math.random() * 60, t);
      osc.frequency.exponentialRampToValueAtTime(165, t + 0.11);

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 620;
      bp.Q.value = 2.4;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.075, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.125);

      osc.connect(bp);
      bp.connect(gain);
      this._routeNode(gain, 0.85);
      osc.start(t);
      osc.stop(t + 0.14);
      this._trackVoice(0.16);
    }
  }

  /* ----------------------------------------------------------------------
     Signature Firework SFX (Launch + Burst + After-Effects)
     ---------------------------------------------------------------------- */
  playLaunch(fireworkId, durationSec = 0.8) {
    if (!this._canSpawnVoice()) return;
    const now = this.ctx.currentTime;

    if (fireworkId === 'miss-ko-na-sya') {
      // Soft wistful ascending sigh whistle
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(380, now);
      osc.frequency.exponentialRampToValueAtTime(1180, now + durationSec * 0.65);
      osc.frequency.exponentialRampToValueAtTime(660, now + durationSec);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.1, now + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      osc.connect(gain);
      this._routeNode(gain, 0.65);
      osc.start(now);
      osc.stop(now + durationSec + 0.05);
      this._trackVoice(durationSec + 0.05);
      return;
    }

    if (fireworkId === 'swarm-it') {
      // Buzzing agitated rapid rocket whistle
      const osc = this.ctx.createOscillator();
      const mod = this.ctx.createOscillator();
      const modGain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(1400, now + durationSec);

      mod.frequency.value = 54;
      modGain.gain.value = 90;
      mod.connect(modGain);
      modGain.connect(osc.frequency);

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1400;
      bp.Q.value = 1.6;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      osc.connect(bp);
      bp.connect(gain);
      this._routeNode(gain, 0.35);
      osc.start(now);
      mod.start(now);
      osc.stop(now + durationSec + 0.04);
      mod.stop(now + durationSec + 0.04);
      this._trackVoice(durationSec + 0.05);
      return;
    }

    // Classic heavy roaring mortar whoosh (Goodbye Baltazar / Goodbye Etivac)
    const src = this.ctx.createBufferSource();
    src.buffer = this.whiteBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(fireworkId === 'goodbye-baltazar' ? 420 : 620, now);
    bp.frequency.exponentialRampToValueAtTime(fireworkId === 'goodbye-baltazar' ? 1400 : 2500, now + durationSec);
    bp.Q.value = 1.9;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(fireworkId === 'goodbye-baltazar' ? 0.25 : 0.2, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    src.connect(bp);
    bp.connect(gain);
    this._routeNode(gain, 0.45);
    src.start(now, Math.random() * 1.1, durationSec + 0.05);
    this._trackVoice(durationSec + 0.05);
  }

  playBurst(fireworkId, scale = 1) {
    if (!this._canSpawnVoice()) return;
    const now = this.ctx.currentTime;

    if (fireworkId === 'miss-ko-na-sya') {
      this._playNoiseBoom(now, 0.5 * scale, 920, 95, 1.35);
      this._playSubDrop(now, 105, 42, 0.32 * scale, 0.42);
      // Bittersweet music-box minor-9th arpeggio ("hugot bloom")
      const arp = [293.66, 349.23, 440, 523.25, 659.25, 523.25];
      arp.forEach((freq, i) => {
        const st = now + 0.05 + i * 0.11;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = i === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, st);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.99, st + 1.55);
        g.gain.setValueAtTime(0.0001, st);
        g.gain.linearRampToValueAtTime(0.052 * scale, st + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0001, st + 1.65);
        osc.connect(g);
        this._routeNode(g, 0.88, -0.25 + i * 0.1);
        osc.start(st);
        osc.stop(st + 1.7);
        this._trackVoice(1.75);
      });
      this._playCrackles(now + 0.28, 1.45, 14, 0.06, 3600, 6200);
      return;
    }

    if (fireworkId === 'goodbye-baltazar') {
      // Double-thump chest-shaking trianggulo detonation + rolling Sinturon belt
      this._playNoiseBoom(now, 1.0 * scale, 1180, 52, 2.4);
      this._playSubDrop(now, 142, 24, 0.94 * scale, 0.62);
      this._playSubDrop(now + 0.12, 92, 28, 0.56 * scale, 0.55);
      // Sharp transient snap
      this._playNoiseBoom(now, 0.72 * scale, 4800, 600, 0.18);
      // Delayed rolling Sinturon ni Hudas echo across the street
      this._playCrackles(now + 0.28, 1.55, 26, 0.17, 1600, 4200);
      return;
    }

    if (fireworkId === 'swarm-it') {
      // Hive pop opening burst
      this._playNoiseBoom(now, 0.58 * scale, 1800, 220, 0.75);
      this._playSubDrop(now, 160, 55, 0.4 * scale, 0.25);
      // Stereo-panned angry hornet swarm buzz chorus darting left & right!
      for (let i = 0; i < 4; i++) {
        const t = now + 0.08 + i * 0.09;
        const osc = this.ctx.createOscillator();
        const lfo = this.ctx.createOscillator();
        const lfoG = this.ctx.createGain();
        const bp = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();

        osc.type = 'sawtooth';
        const f0 = 210 + Math.random() * 140;
        osc.frequency.setValueAtTime(f0, t);
        osc.frequency.linearRampToValueAtTime(f0 * (0.7 + Math.random() * 0.9), t + 0.95);

        lfo.frequency.value = 32 + Math.random() * 34;
        lfoG.gain.value = 45;
        lfo.connect(lfoG);
        lfoG.connect(osc.frequency);

        bp.type = 'bandpass';
        bp.frequency.value = 1100 + i * 320;
        bp.Q.value = 2.4;

        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.075, t + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.0);

        const pan = -0.75 + (i / 3) * 1.5;
        osc.connect(bp);
        bp.connect(g);
        this._routeNode(g, 0.45, pan);
        osc.start(t);
        lfo.start(t);
        osc.stop(t + 1.05);
        lfo.stop(t + 1.05);
        this._trackVoice(1.05);
      }
      this._playCrackles(now + 0.14, 1.3, 24, 0.11, 2800, 6600);
      return;
    }

    // Goodbye Etivac — heavy plasma crossette / artillery salvo blast
    this._playNoiseBoom(now, 0.95 * scale, 1600, 75, 1.9);
    this._playSubDrop(now, 165, 28, 0.82 * scale, 0.52);
    this._playCrackles(now + 0.15, 1.25, 20, 0.14, 2400, 5800);
  }

  playEtivacSiren() {
    if (!this._canSpawnVoice()) return;
    const now = this.ctx.currentTime;
    // Playful exaggerated airhorn/siren two-tone meme sweep
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const bp = this.ctx.createBiquadFilter();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.linearRampToValueAtTime(980, now + 0.24);
    osc.frequency.linearRampToValueAtTime(540, now + 0.48);
    osc.frequency.linearRampToValueAtTime(1040, now + 0.72);

    bp.type = 'bandpass';
    bp.frequency.value = 1050;
    bp.Q.value = 1.4;

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.04);
    g.gain.setValueAtTime(0.095, now + 0.62);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.78);

    osc.connect(bp);
    bp.connect(g);
    this._routeNode(g, 0.62);
    osc.start(now);
    osc.stop(now + 0.82);
    this._trackVoice(0.84);
  }

  playMicroPop(volume = 0.09, freq = 3400) {
    if (!this._canSpawnVoice()) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.whiteBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = freq + Math.random() * 1800;
    bp.Q.value = 2.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(volume, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    src.connect(bp);
    bp.connect(g);
    this._routeNode(g, 0.28);
    src.start(now, Math.random() * 2.0, 0.06);
    this._trackVoice(0.065);
  }

  _playNoiseBoom(startTime, volume, fStart, fEnd, duration) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.whiteBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(fStart, startTime);
    lp.frequency.exponentialRampToValueAtTime(Math.max(40, fEnd), startTime + duration * 0.85);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(Math.max(0.001, volume), startTime);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(lp);
    lp.connect(g);
    this._routeNode(g, 0.65);
    src.start(startTime, Math.random() * 0.5, duration + 0.05);
    this._trackVoice(duration + 0.06);
  }

  _playSubDrop(startTime, fStart, fEnd, volume, duration) {
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(fStart, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd), startTime + duration);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(Math.max(0.001, volume), startTime);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(g);
    g.connect(this.dryGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.03);
    this._trackVoice(duration + 0.04);
  }

  _playCrackles(startTime, spanSec, count, maxVol, fMin, fMax) {
    for (let i = 0; i < count; i++) {
      if (this._activeVoices >= this._maxVoices) break;
      const t = startTime + Math.random() * spanSec;
      const src = this.ctx.createBufferSource();
      src.buffer = this.whiteBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = fMin + Math.random() * (fMax - fMin);
      bp.Q.value = 3.0;
      const g = this.ctx.createGain();
      const vol = maxVol * (0.4 + Math.random() * 0.6);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.setValueAtTime(vol, t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);

      src.connect(bp);
      bp.connect(g);
      this._routeNode(g, 0.35);
      src.start(t, Math.random() * 2.2, 0.05);
      this._trackVoice(spanSec + 0.1);
    }
  }

  destroy() {
    this.stopFuse();
    this.ambienceActive = false;
    if (this.ambienceTimer) {
      window.clearTimeout(this.ambienceTimer);
      this.ambienceTimer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
