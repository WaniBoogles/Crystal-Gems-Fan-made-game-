/**
 * STEVEN UNIVERSE: CRYSTAL GUARDIANS UNLEASHED
 * Advanced HTML5 Canvas Vector Engine + Web Audio Synthesizer
 * Feature-rich, canon-accurate Steven Universe game.
 * Fully compatible with Linux Mint desktop and Android / Xiaomi mobile devices.
 */

// ============================================================================
// 1. SOUND & MUSIC SYNTHESIZER (WEB AUDIO API - 100% OFFLINE)
// ============================================================================
// Legacy AUTHENTIC_SFX removed — replaced by pre-baked 01a-sfx-foley.js (saves 274 KB)

class GemAudioEngine {
  constructor() {
    this.ctx = null;
    this.sfxGainNode = null;
    this.musicGainNode = null;
    const getVal = (k, def) => (typeof SafeStorage !== 'undefined' && SafeStorage.getItem ? SafeStorage.getItem(k) : null) ?? def;
    this.soundEnabled = getVal('su_soundEnabled', 'true') !== 'false';
    this.musicEnabled = getVal('su_musicEnabled', 'true') !== 'false';
    this.sfxVolume = parseFloat(getVal('su_sfxVol', '0.8'));
    this.musicVolume = parseFloat(getVal('su_musicVol', '0.7'));
    // Always boot into Temple Sunset as the default startup & main menu music
    this.bgmOverrideManual = false;
    this.selectedBgm = 'intro_launch';
    this.musicInterval = null;
    this.musicBeat = 0;
    this.currentTrack = 'intro_launch';
    this.lastStageIndex = 1;
    this.isManuallyPaused = false;
    this.isResuming = false;
    this.hasAwakened = false;
    this._pendingFadeIn = 0;
    this.onRunningHook = null;
    this._noiseBuffer = null;
    this.sfxBuffers = {};
    this._sfxLoaded = false;
    this.foleyBuffers = {};
    this._foleyDecoding = false;
    this._foleyDecoded = false;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = (typeof window !== 'undefined') ? (window.AudioContext || window.webkitAudioContext) : null;
      if (AudioCtx) {
        try {
          this.ctx = new AudioCtx();
          const handleStateChange = () => {
            if (this.ctx && this.ctx.state === 'running') {
              this.onAudioRunning();
            }
          };
          if (typeof this.ctx.addEventListener === 'function') {
            this.ctx.addEventListener('statechange', handleStateChange);
          } else {
            this.ctx.onstatechange = handleStateChange;
          }
          
          // SFX Master Bus: Warm low-pass anti-harshness filter + DynamicsCompressor limiter for punchy fighting-game audio
          this.sfxGainNode = this.ctx.createGain();
          this.sfxGainNode.gain.setValueAtTime(this.soundEnabled ? this.sfxVolume : 0, this.ctx.currentTime);
          let sfxOut = this.ctx.destination;
          try {
            if (typeof this.ctx.createDynamicsCompressor === 'function') {
              this.sfxCompressor = this.ctx.createDynamicsCompressor();
              this.sfxCompressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
              this.sfxCompressor.knee.setValueAtTime(14, this.ctx.currentTime);
              this.sfxCompressor.ratio.setValueAtTime(6, this.ctx.currentTime);
              this.sfxCompressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
              this.sfxCompressor.release.setValueAtTime(0.12, this.ctx.currentTime);
              this.sfxCompressor.connect(this.ctx.destination);
              sfxOut = this.sfxCompressor;
            }
            if (typeof this.ctx.createBiquadFilter === 'function') {
              this.sfxWarmFilter = this.ctx.createBiquadFilter();
              this.sfxWarmFilter.type = 'lowpass';
              this.sfxWarmFilter.frequency.setValueAtTime(3200, this.ctx.currentTime);
              this.sfxWarmFilter.Q.setValueAtTime(0.65, this.ctx.currentTime);
              this.sfxWarmFilter.connect(sfxOut);
              sfxOut = this.sfxWarmFilter;
            }
          } catch (sfe) {}
          this.sfxGainNode.connect(sfxOut);

          // Music Master Gain + Warm Spatial Echo Bus (Aivi & Surasshu lush atmosphere)
          this.musicGainNode = this.ctx.createGain();
          this.musicGainNode.gain.setValueAtTime(this.musicEnabled ? this.musicVolume : 0, this.ctx.currentTime);
          let musicOut = this.ctx.destination;
          try {
            if (typeof this.ctx.createDynamicsCompressor === 'function') {
              this.musicCompressor = this.ctx.createDynamicsCompressor();
              this.musicCompressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
              this.musicCompressor.knee.setValueAtTime(18, this.ctx.currentTime);
              this.musicCompressor.ratio.setValueAtTime(4, this.ctx.currentTime);
              this.musicCompressor.connect(this.ctx.destination);
              musicOut = this.musicCompressor;
            }
          } catch (ce) {}
          this.musicGainNode.connect(musicOut);

          // Gentle warm low-pass echo send for dreamy acoustic / cosmic depth
          try {
            if (typeof this.ctx.createDelay === 'function' && typeof this.ctx.createBiquadFilter === 'function') {
              const delay = this.ctx.createDelay(1.0);
              delay.delayTime.setValueAtTime(0.24, this.ctx.currentTime);
              const dFilter = this.ctx.createBiquadFilter();
              dFilter.type = 'lowpass';
              dFilter.frequency.setValueAtTime(1650, this.ctx.currentTime);
              const fb = this.ctx.createGain();
              fb.gain.setValueAtTime(0.26, this.ctx.currentTime);
              const wet = this.ctx.createGain();
              wet.gain.setValueAtTime(0.22, this.ctx.currentTime);
              this.musicGainNode.connect(delay);
              delay.connect(dFilter);
              dFilter.connect(fb);
              fb.connect(delay);
              dFilter.connect(wet);
              wet.connect(musicOut);
              this._musicEchoNodes = { delay, dFilter, fb, wet };
            }
          } catch (de) {}

          // Pre-build short white-noise buffer once for synth percussion
          try {
            const sampleRate = this.ctx.sampleRate || 44100;
            const len = Math.floor(sampleRate * 0.25);
            const buf = this.ctx.createBuffer(1, len, sampleRate);
            const data = buf.getChannelData(0);
            for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
            this._noiseBuffer = buf;
          } catch (ne) {}
        } catch (e) {
          console.warn("Audio gain init error:", e);
        }
      }
    }

    if (this.ctx && !this._sfxLoaded) {
      this.loadAuthenticSfx();
    }

    if (this.ctx) {
      if (this.ctx.state === 'running') {
        this.onAudioRunning();
      } else if (this.ctx.state === 'suspended') {
        if (!this.isResuming) {
          this.isResuming = true;
          this.ctx.resume().then(() => {
            if (this.ctx && this.ctx.state === 'running') {
              this.onAudioRunning();
            }
          }).catch(() => {}).finally(() => {
            this.isResuming = false;
          });
        }
      }
    }
  }

  unlockFromGesture() {
    this.init();
    if (!this.ctx) return false;
    try {
      // Prime 1 silent sample synchronously inside user gesture for Chromium / Safari autoplay compliance
      if (this.ctx.state === 'suspended' && typeof this.ctx.createBuffer === 'function') {
        const silent = this.ctx.createBuffer(1, 1, 22050);
        const src = this.ctx.createBufferSource();
        src.buffer = silent;
        src.connect(this.ctx.destination);
        src.start(0);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().then(() => {
          if (this.ctx && this.ctx.state === 'running') {
            this.onAudioRunning();
          }
        }).catch(() => {});
      } else if (this.ctx.state === 'running') {
        this.onAudioRunning();
      }
    } catch (e) {}
    return this.ctx.state === 'running';
  }

  loadAuthenticSfx() {
    // Synth fallback is always ready; pre-baked studio foley buffers decode lazily on onAudioRunning().
    this._sfxLoaded = true;
  }

  decodeFoleyBuffers() {
    if (!this.ctx || this._foleyDecoding || this._foleyDecoded) return;
    if (typeof this.ctx.decodeAudioData !== 'function' || typeof atob !== 'function') return;
    const bank = (typeof FOLEY_SFX_B64 !== 'undefined' && FOLEY_SFX_B64)
      || (typeof window !== 'undefined' && window.FOLEY_SFX_B64)
      || null;
    if (!bank) return;

    this._foleyDecoding = true;
    const entries = Object.entries(bank);
    const tasks = entries.map(([key, b64]) => {
      try {
        const bin = atob(b64);
        const len = bin.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
        const ab = bytes.buffer;
        return new Promise((resolve) => {
          try {
            const ret = this.ctx.decodeAudioData(
              ab,
              (decoded) => {
                if (decoded) this.foleyBuffers[key] = decoded;
                resolve();
              },
              () => resolve()
            );
            if (ret && typeof ret.then === 'function') {
              ret.then((decoded) => {
                if (decoded) this.foleyBuffers[key] = decoded;
                resolve();
              }).catch(() => resolve());
            }
          } catch (de) {
            resolve();
          }
        });
      } catch (e) {
        return Promise.resolve();
      }
    });

    Promise.all(tasks).finally(() => {
      this._foleyDecoding = false;
      this._foleyDecoded = Object.keys(this.foleyBuffers).length > 0;
    });
  }

  _playFoley(key, opts = {}) {
    if (!this.ctx || !this.foleyBuffers) return false;
    const buf = this.foleyBuffers[key];
    if (!buf || typeof this.ctx.createBufferSource !== 'function') return false;
    try {
      const t = (opts.t !== undefined ? opts.t : this.ctx.currentTime) + (opts.delay || 0);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const baseRate = opts.rate || 1.0;
      const jitter = opts.pitchJitter !== undefined ? opts.pitchJitter : 0.08;
      const rate = Math.max(0.5, baseRate * (1 + (Math.random() - 0.5) * jitter));
      src.playbackRate.setValueAtTime(rate, t);

      const gain = this.ctx.createGain();
      const vol = opts.vol !== undefined ? opts.vol : 0.72;
      gain.gain.setValueAtTime(vol, t);

      // Route through sfxGainNode -> sfxWarmFilter -> sfxCompressor -> destination
      const dest = this.getSfxDestination();
      src.connect(gain);
      gain.connect(dest);
      src.start(t);
      return true;
    } catch (e) {
      return false;
    }
  }

  onAudioRunning() {
    const firstTime = !this.hasAwakened;
    this.hasAwakened = true;
    if (!this._sfxLoaded) {
      this.loadAuthenticSfx();
    }
    if (!this._foleyDecoded && !this._foleyDecoding) {
      this.decodeFoleyBuffers();
    }

    if (this.sfxGainNode && this.ctx) {
      try {
        this.sfxGainNode.gain.setValueAtTime(this.soundEnabled ? this.sfxVolume : 0, this.ctx.currentTime);
      } catch (e) {}
    }
    if (this.ctx && this.musicGainNode && this.musicEnabled && !this.isManuallyPaused) {
      if (this._pendingFadeIn > 0) {
        const dur = this._pendingFadeIn;
        this._pendingFadeIn = 0;
        this.fadeInMusic(dur);
      } else if (firstTime && this.musicInterval) {
        this.fadeInMusic(0.85);
      } else if (this.musicGainNode.gain.value < this.musicVolume * 0.95) {
        try {
          const t = this.ctx.currentTime;
          this.musicGainNode.gain.cancelScheduledValues(t);
          this.musicGainNode.gain.setValueAtTime(this.musicVolume, t);
        } catch (e) {}
      }
    }
    if (typeof this.onRunningHook === 'function') {
      try { this.onRunningHook(); } catch (e) {}
    }
  }

  fadeInMusic(duration = 1.0) {
    if (!this.ctx || !this.musicGainNode || !this.musicEnabled) return;
    if (this.ctx.state !== 'running') {
      this._pendingFadeIn = duration;
      try {
        const t = this.ctx.currentTime;
        this.musicGainNode.gain.cancelScheduledValues(t);
        this.musicGainNode.gain.setValueAtTime(this.musicVolume, t);
      } catch (e) {}
      return;
    }
    this._pendingFadeIn = 0;
    try {
      const t = this.ctx.currentTime;
      const targetVol = this.musicVolume;
      this.musicGainNode.gain.cancelScheduledValues(t);
      if (duration > 0.05) {
        this.musicGainNode.gain.setValueAtTime(0.001, t);
        this.musicGainNode.gain.linearRampToValueAtTime(targetVol, t + duration);
      } else {
        this.musicGainNode.gain.setValueAtTime(targetVol, t);
      }
    } catch (e) {
      if (this.musicGainNode && this.musicGainNode.gain) {
        try {
          this.musicGainNode.gain.value = this.musicEnabled ? this.musicVolume : 0;
        } catch (err) {}
      }
    }
  }

  getSfxDestination() {
    return this.sfxGainNode || this.ctx?.destination;
  }

  getMusicDestination() {
    return this.musicGainNode || this.ctx?.destination;
  }

  setSfxVolume(vol) {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    if (typeof SafeStorage !== 'undefined' && SafeStorage.setItem) {
      SafeStorage.setItem('su_sfxVol', this.sfxVolume.toString());
    }
    if (this.ctx && this.sfxGainNode) {
      this.sfxGainNode.gain.setValueAtTime(this.soundEnabled ? this.sfxVolume : 0, this.ctx.currentTime);
    }
  }

  setMusicVolume(vol) {
    this.musicVolume = Math.max(0, Math.min(1, vol));
    if (typeof SafeStorage !== 'undefined' && SafeStorage.setItem) {
      SafeStorage.setItem('su_musicVol', this.musicVolume.toString());
    }
    if (this.ctx && this.musicGainNode) {
      this.musicGainNode.gain.setValueAtTime(this.musicEnabled ? this.musicVolume : 0, this.ctx.currentTime);
    }
  }

  setBgmOverride(trackId) {
    const nextTrack = trackId || 'auto';
    this.selectedBgm = nextTrack;
    this.bgmOverrideManual = nextTrack !== 'auto';
    if (typeof SafeStorage !== 'undefined' && SafeStorage.setItem) {
      SafeStorage.setItem('su_bgmManual', this.bgmOverrideManual ? 'true' : 'false');
      SafeStorage.setItem('su_selectedBgm', this.selectedBgm);
    }
    this.isManuallyPaused = false;
    if (!this.musicEnabled) return;
    this.init();
    const g = (typeof window !== 'undefined') ? window.game : null;
    const isBoss = typeof this.currentTrack === 'string' && this.currentTrack.startsWith('boss_');
    if (this.selectedBgm === 'auto') {
      if (g && g.state === 'practice') {
        this.playTrackById('distant_shore', false);
      } else if (!g || g.state === 'title' || this.currentTrack === 'menu' || this.currentTrack === 'intro_launch' || !this.currentTrack) {
        this.playTrackById('intro_launch', false);
      } else {
        this.playStageMusic(this.lastStageIndex || 1, isBoss);
      }
    } else {
      this.playTrackById(this.selectedBgm, isBoss);
    }
  }

  toggleSound() {
    this.soundEnabled = !this.soundEnabled;
    if (typeof SafeStorage !== 'undefined' && SafeStorage.setItem) {
      SafeStorage.setItem('su_soundEnabled', this.soundEnabled ? 'true' : 'false');
    }
    if (this.ctx && this.sfxGainNode) {
      this.sfxGainNode.gain.setValueAtTime(this.soundEnabled ? this.sfxVolume : 0, this.ctx.currentTime);
    }
    return this.soundEnabled;
  }

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    if (typeof SafeStorage !== 'undefined' && SafeStorage.setItem) {
      SafeStorage.setItem('su_musicEnabled', this.musicEnabled ? 'true' : 'false');
    }
    if (this.ctx && this.musicGainNode) {
      this.musicGainNode.gain.setValueAtTime(this.musicEnabled ? this.musicVolume : 0, this.ctx.currentTime);
    }
    if (!this.musicEnabled) {
      this.stopMusic();
    } else {
      this.init();
      if (this.currentTrack.startsWith('stage_') || this.currentTrack.startsWith('boss_')) {
        this.playStageMusic(this.lastStageIndex || 1, this.currentTrack.startsWith('boss_'));
      } else {
        this.playMusic(this.currentTrack);
      }
    }
    return this.musicEnabled;
  }

  duckMusic(factor = 0.75, duration = 1.0) {
    if (!this.musicGainNode || !this.ctx || !this.musicEnabled) return;
    try {
      const t = this.ctx.currentTime;
      const cur = this.musicVolume;
      this.musicGainNode.gain.cancelScheduledValues(t);
      this.musicGainNode.gain.setValueAtTime(cur, t);
      this.musicGainNode.gain.linearRampToValueAtTime(cur * factor, t + 0.08);
      this.musicGainNode.gain.linearRampToValueAtTime(cur, t + duration);
    } catch (e) {}
  }

  _getNoiseBuffer() {
    if (this._noiseBuf || !this.ctx || typeof this.ctx.createBuffer !== 'function') return this._noiseBuf;
    const len = Math.floor((this.ctx.sampleRate || 44100) * 0.25);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate || 44100);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    this._noiseBuf = buf;
    return buf;
  }

  _createWarmFilter(cutoff = 2800, q = 0.65, dest = null) {
    const out = dest || this.getSfxDestination();
    if (!this.ctx || typeof this.ctx.createBiquadFilter !== 'function') return out;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(Math.max(1800, Math.min(3400, cutoff)), this.ctx.currentTime);
    flt.Q.setValueAtTime(q, this.ctx.currentTime);
    flt.connect(out);
    return flt;
  }

  _playWarmTone({
    t,
    type = 'sine',
    f0 = 440,
    f1 = null,
    fMid = null,
    midTime = 0.06,
    duration = 0.16,
    attack = 0.008,
    vol = 0.14,
    cutoff = 2800,
    q = 0.6,
    delay = 0
  }) {
    if (!this.ctx || typeof this.ctx.createOscillator !== 'function') return;
    try {
      const start = t + delay;
      const atk = Math.max(0.006, Math.min(attack, duration * 0.45));
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(24, f0), start);
      if (fMid !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(24, fMid), start + midTime);
      }
      if (f1 !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(24, f1), start + duration);
      }
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(vol, start + atk);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      const dest = this._createWarmFilter(cutoff, q);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(start);
      osc.stop(start + duration + 0.015);
    } catch (e) {}
  }

  _playWarmChord(t, freqs, {
    type = 'sine',
    altType = null,
    step = 0.05,
    duration = 0.28,
    attack = 0.008,
    vol = 0.12,
    volDecay = 0,
    cutoff = 2800,
    pitchMult = 1
  } = {}) {
    freqs.forEach((freq, idx) => {
      const oscType = (altType && idx % 2 === 1) ? altType : type;
      const noteVol = volDecay > 0 ? vol / (1 + idx * volDecay) : vol;
      this._playWarmTone({
        t,
        delay: idx * step,
        type: oscType,
        f0: freq,
        f1: pitchMult !== 1 ? freq * pitchMult : null,
        duration,
        attack,
        vol: noteVol,
        cutoff
      });
    });
  }

  _playNoiseBurst(t, duration = 0.08, freq = 850, q = 0.9, vol = 0.12, filterType = 'lowpass') {
    if (!this.ctx || typeof this.ctx.createBufferSource !== 'function' || typeof this.ctx.createBiquadFilter !== 'function') return;
    const buf = this._getNoiseBuffer();
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(Math.min(2600, freq), t);
    flt.Q.setValueAtTime(q, t);
    const ng = this.ctx.createGain();
    const atk = Math.max(0.006, Math.min(0.01, duration * 0.25));
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.linearRampToValueAtTime(vol, t + atk);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    const warmOut = this._createWarmFilter(Math.min(3200, Math.max(1800, freq)), 0.55);
    src.connect(flt);
    flt.connect(ng);
    ng.connect(warmOut);
    src.start(t);
    src.stop(t + duration + 0.01);
  }

  // Warm sub-bass body punch drop (visceral impact weight with click-free attack)
  _playSubDrop(t, f0 = 140, f1 = 52, duration = 0.15, vol = 0.28, wave = 'sine') {
    if (!this.ctx) return;
    this._playWarmTone({
      t,
      type: wave,
      f0,
      f1,
      duration,
      attack: 0.006,
      vol,
      cutoff: 950,
      q: 0.5
    });
  }

  playSfx(type) {
    if (!this.soundEnabled) return;
    this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    // Gentle pitch variation (+/- 4%) for organic acoustic feel
    const pitchVar = 0.96 + Math.random() * 0.08;

    const sfxAliases = {
      sword: 'sword',
      slash: 'sword',
      swing: 'swing',
      heavySwing: 'heavySwing',
      dash: 'whoosh',
      whoosh: 'whoosh',
      dodge: 'whoosh',
      explosion: 'explosion',
      boom: 'explosion',
      jump: 'jump',
      land: 'land',
      hurt: 'hurt',
      takingdamage: 'hurt',
      coin: 'coin',
      gem: 'coin',
      pickup: 'coin',
      hitfeedback: 'hit',
      heavyHit: 'hitHeavy',
      crit: 'hitCrit',
      enemyDefeat: 'poof',
      warp: 'warpPad',
      select: 'select',
      levelUp: 'victory',
      victory: 'victory'
    };

    const targetKey = sfxAliases[type] || type;
    // Prevent audio stacking / ear fatigue during rapid or continuous multi-target hits
    const sfxCooldownMs = {
      hit: 90,
      hitLight: 85,
      hitHeavy: 95,
      hitCrit: 100,
      punch: 80,
      swing: 75,
      heavySwing: 100,
      sword: 80,
      spear: 85,
      whip: 95,
      hammer: 105,
      metal: 110,
      laser: 120,
      explosion: 140,
      lightning: 150,
      water: 120,
      bubble: 140,
      bubblePop: 140,
      parry: 130,
      guardBlock: 100,
      sparkle: 140,
      poof: 115,
      coin: 70,
      cookie: 90,
      shield: 150,
      shieldRetract: 150,
      windup: 180,
      hurt: 120,
      menuTap: 35,
      menuBloop: 40,
      select: 40,
      skill: 120,
      special: 160,
      ultimate: 240,
      countdownTick: 200,
      countdownBoom: 250
    };
    const minGap = sfxCooldownMs[targetKey] || 45;
    const nowMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    if (!this._lastSfxTime) this._lastSfxTime = {};
    if (nowMs - (this._lastSfxTime[targetKey] || 0) < minGap) {
      return;
    }
    this._lastSfxTime[targetKey] = nowMs;

    try {
      if (typeof this.ctx.createOscillator !== 'function') return;
      const t = this.ctx.currentTime;

      switch (targetKey) {
        case 'menuBloop': {
          if (this._playFoley('menuBloop', { vol: 0.42, rate: 1.0, pitchJitter: 0.03 })) break;
          this._playWarmTone({
            t,
            type: 'sine',
            f0: 290,
            f1: 360,
            duration: 0.065,
            attack: 0.006,
            vol: 0.065,
            cutoff: 800
          });
          break;
        }

        case 'menuTap':
        case 'select': {
          if (this._playFoley('menuTap', { vol: targetKey === 'select' ? 0.52 : 0.44, rate: targetKey === 'select' ? 1.03 : 0.98, pitchJitter: 0.03 })) break;
          // Soft woody/marimba UI tap (320-480 Hz triangle, 45ms decay, zero digital chirp)
          const fStart = targetKey === 'select' ? 360 : 320;
          const fEnd = targetKey === 'select' ? 480 : 420;
          this._playWarmTone({
            t,
            type: 'triangle',
            f0: fStart,
            f1: fEnd,
            duration: 0.052,
            attack: 0.007,
            vol: 0.075,
            cutoff: 950
          });
          break;
        }

        case 'land':
          if (this._playFoley('landThud', { vol: 0.68, pitchJitter: 0.10 })) break;
          // Deep, grounded bass impact thud
          this._playSubDrop(t, 125, 42, 0.14, 0.28, 'sine');
          this._playWarmTone({ t, type: 'triangle', f0: 150, f1: 52, duration: 0.10, attack: 0.006, vol: 0.12, cutoff: 900 });
          break;

        case 'shield':
          if (this._playFoley('shieldClang', { vol: 0.74, pitchJitter: 0.06 })) break;
          // Iconic Rose Shield resonant bell chime (warm sine + gentle fifth at 440 Hz & 659 Hz)
          this._playWarmTone({ t, type: 'sine', f0: 440.00, duration: 0.34, attack: 0.010, vol: 0.14, cutoff: 1350 });
          this._playWarmTone({ t, type: 'sine', f0: 659.25, duration: 0.38, attack: 0.014, vol: 0.085, cutoff: 1350 });
          this._playNoiseBurst(t, 0.06, 900, 1.4, 0.04, 'lowpass');
          break;

        case 'guardBlock':
          if (this._playFoley('shieldClang', { vol: 0.62, rate: 0.92, pitchJitter: 0.08 })) break;
          // Mellow Rose Shield barrier deflection chime + warm sub thud
          this._playSubDrop(t, 155, 62, 0.09, 0.18, 'sine');
          this._playWarmTone({ t, type: 'sine', f0: 440.00, duration: 0.20, attack: 0.008, vol: 0.12, cutoff: 1250 });
          this._playWarmTone({ t, type: 'sine', f0: 659.25, duration: 0.22, attack: 0.010, vol: 0.07, cutoff: 1250 });
          break;

        case 'parry':
          if (this._playFoley('parryRing', { vol: 0.84, pitchJitter: 0.05 })) break;
          // Resonant Rose Shield perfect-parry bell chime (440 Hz & 659 Hz + warm 880 Hz bloom)
          this._playSubDrop(t, 140, 52, 0.14, 0.24, 'sine');
          this._playWarmTone({ t, type: 'sine', f0: 440.00, duration: 0.40, attack: 0.009, vol: 0.15, cutoff: 1400 });
          this._playWarmTone({ t, type: 'sine', f0: 659.25, duration: 0.44, attack: 0.012, vol: 0.10, cutoff: 1400 });
          this._playWarmTone({ t, type: 'triangle', f0: 880.00, duration: 0.36, attack: 0.016, vol: 0.055, cutoff: 1350 });
          break;

        case 'shieldRetract':
          // Soft descending Rose bell hum
          this._playWarmTone({ t, type: 'sine', f0: 493.88, f1: 329.63, duration: 0.17, attack: 0.008, vol: 0.085, cutoff: 1100 });
          break;

        case 'shieldBreak':
          // Warm low-end guard shatter + soft filtered crystal scatter
          this._playSubDrop(t, 138, 40, 0.24, 0.34, 'sine');
          this._playNoiseBurst(t, 0.14, 980, 1.0, 0.16, 'lowpass');
          this._playWarmChord(t, [783.99, 659.25, 523.25], {
            type: 'triangle',
            step: 0.032,
            duration: 0.20,
            attack: 0.008,
            vol: 0.10,
            cutoff: 1200,
            pitchMult: 0.82
          });
          break;

        case 'armorClang':
          // Damped warm bronze-crystal thud (zero harsh square buzz)
          this._playSubDrop(t, 150, 56, 0.13, 0.26, 'sine');
          this._playWarmChord(t, [349.23, 523.25], {
            type: 'triangle',
            step: 0,
            duration: 0.14,
            attack: 0.007,
            vol: 0.095,
            volDecay: 0.45,
            cutoff: 950
          });
          break;

        case 'windup':
          // Soft warm low-mid cue
          this._playWarmTone({ t, type: 'sine', f0: 380, f1: 540, duration: 0.10, attack: 0.010, vol: 0.08, cutoff: 1000 });
          break;

        case 'subBass':
          this._playSubDrop(t, 72, 30, 0.32, 0.38, 'sine');
          break;

        case 'bounce':
          // Warm buoyant warp-spring launch
          this._playWarmTone({ t, type: 'sine', f0: 210, f1: 640, duration: 0.18, attack: 0.008, vol: 0.18, cutoff: 1050 });
          break;

        case 'jump':
          if (this._playFoley('jumpSoft', { vol: 0.64, pitchJitter: 0.09 })) break;
          // Smooth warm upward pitch glide under 1100 Hz
          this._playWarmTone({ t, type: 'sine', f0: 220 * pitchVar, f1: 540 * pitchVar, duration: 0.14, attack: 0.008, vol: 0.16, cutoff: 1050 });
          this._playWarmTone({ t, type: 'triangle', f0: 330 * pitchVar, f1: 660 * pitchVar, duration: 0.11, attack: 0.010, vol: 0.05, cutoff: 1000 });
          break;

        case 'coin':
          // Warm crystal marimba triad (A4 -> C#5 -> E5)
          this._playWarmChord(t, [440.00, 554.37, 659.25], {
            type: 'triangle',
            altType: 'sine',
            step: 0.045,
            duration: 0.22,
            attack: 0.008,
            vol: 0.11,
            volDecay: 0.15,
            cutoff: 1250
          });
          break;

        case 'punch':
          if (this._playFoley('hitLight', { vol: 0.78, rate: 0.90, pitchJitter: 0.10 })) break;
          // Weighty gauntlet thump + soft filtered mid-punch
          this._playSubDrop(t, 145 * pitchVar, 50, 0.15, 0.30, 'sine');
          this._playWarmTone({ t, type: 'triangle', f0: 380 * pitchVar, f1: 145, duration: 0.10, attack: 0.006, vol: 0.14, cutoff: 980 });
          this._playNoiseBurst(t, 0.07, 520, 0.85, 0.11, 'lowpass');
          break;

        case 'hit':
        case 'hitLight':
          if (this._playFoley('hitLight', { vol: 0.72, pitchJitter: 0.10 })) break;
          // Warm sub-bass thump (140 -> 52 Hz) + soft filtered mid-punch (380 Hz)
          this._playSubDrop(t, 140 * pitchVar, 52, 0.12, 0.26, 'sine');
          this._playWarmTone({ t, type: 'triangle', f0: 380 * pitchVar, f1: 150, duration: 0.085, attack: 0.006, vol: 0.13, cutoff: 1000 });
          this._playNoiseBurst(t, 0.05, 680, 0.9, 0.09, 'lowpass');
          break;

        case 'hitHeavy':
          if (this._playFoley('hitHeavy', { vol: 0.84, pitchJitter: 0.08 })) break;
          // Deep weighty finisher impact: sub-bass thump + warm mid-punch + muffled air
          this._playSubDrop(t, 138 * pitchVar, 44, 0.20, 0.36, 'sine');
          this._playWarmTone({ t, type: 'triangle', f0: 380 * pitchVar, f1: 115, duration: 0.13, attack: 0.007, vol: 0.18, cutoff: 1050 });
          this._playNoiseBurst(t, 0.09, 760, 0.95, 0.15, 'lowpass');
          break;

        case 'hitCrit':
          if (this._playFoley('hitFinisher', { vol: 0.90, pitchJitter: 0.06 })) break;
          // Heavy sub-bass thump + mid-punch + warm Rhodes/celesta critical bloom (no shrill beep)
          this._playSubDrop(t, 140 * pitchVar, 46, 0.22, 0.38, 'sine');
          this._playWarmTone({ t, type: 'triangle', f0: 380 * pitchVar, f1: 130, duration: 0.12, attack: 0.006, vol: 0.17, cutoff: 1100 });
          this._playNoiseBurst(t, 0.085, 820, 1.0, 0.14, 'lowpass');
          this._playWarmChord(t, [523.25, 783.99], {
            type: 'sine',
            step: 0.022,
            duration: 0.24,
            attack: 0.008,
            vol: 0.11,
            volDecay: 0.35,
            cutoff: 1350
          });
          break;

        case 'hurt':
          // Warm muffled body impact (empathetic, never piercing)
          this._playSubDrop(t, 155, 56, 0.16, 0.26, 'sine');
          this._playWarmTone({ t, type: 'triangle', f0: 300, f1: 135, duration: 0.13, attack: 0.007, vol: 0.12, cutoff: 900 });
          break;

        case 'swing':
          if (this._playFoley('whooshLight', { vol: 0.64, pitchJitter: 0.10 })) break;
          this._playWarmTone({ t, type: 'sine', f0: 460 * pitchVar, f1: 170, duration: 0.12, attack: 0.008, vol: 0.13, cutoff: 1000 });
          this._playNoiseBurst(t, 0.09, 860, 0.95, 0.10, 'lowpass');
          break;

        case 'heavySwing':
          if (this._playFoley('whooshHeavy', { vol: 0.76, pitchJitter: 0.08 })) break;
          this._playWarmTone({ t, type: 'triangle', f0: 340 * pitchVar, f1: 110, duration: 0.17, attack: 0.010, vol: 0.16, cutoff: 950 });
          this._playNoiseBurst(t, 0.14, 680, 0.9, 0.13, 'lowpass');
          break;

        case 'spear':
          if (this._playFoley('whooshLight', { vol: 0.66, rate: 1.12, pitchJitter: 0.10 })) break;
          // Graceful Pearl spear sweep under 1100 Hz
          this._playWarmTone({ t, type: 'sine', f0: 740 * pitchVar, f1: 290, duration: 0.12, attack: 0.007, vol: 0.14, cutoff: 1050 });
          this._playNoiseBurst(t, 0.085, 920, 1.1, 0.09, 'lowpass');
          break;

        case 'sword':
          if (this._playFoley('whooshLight', { vol: 0.68, rate: 1.0, pitchJitter: 0.10 })) break;
          // Smooth filtered steel breeze sweep under 1100 Hz
          this._playWarmTone({ t, type: 'triangle', f0: 620 * pitchVar, f1: 210, duration: 0.11, attack: 0.007, vol: 0.13, cutoff: 1050 });
          this._playNoiseBurst(t, 0.095, 980, 1.0, 0.12, 'lowpass');
          break;

        case 'whip':
          if (this._playFoley('whooshLight', { vol: 0.70, rate: 1.22, pitchJitter: 0.09 })) break;
          // Amethyst whip snap with warm mid body under 1100 Hz
          this._playWarmTone({ t, type: 'triangle', f0: 480 * pitchVar, f1: 135, duration: 0.12, attack: 0.007, vol: 0.14, cutoff: 1000 });
          this._playNoiseBurst(t, 0.075, 880, 1.1, 0.11, 'lowpass');
          break;

        case 'laser':
          // Warm Crystal Gem beam pulse under 1100 Hz
          this._playWarmTone({ t, type: 'triangle', f0: 620 * pitchVar, f1: 185, duration: 0.16, attack: 0.008, vol: 0.12, cutoff: 1050 });
          this._playWarmTone({ t, type: 'sine', f0: 310 * pitchVar, f1: 120, duration: 0.15, attack: 0.008, vol: 0.10, cutoff: 950 });
          break;

        case 'pop':
          this._playWarmTone({ t, type: 'triangle', f0: 420, f1: 120, duration: 0.085, attack: 0.007, vol: 0.15, cutoff: 950 });
          break;

        case 'rocket':
          this._playWarmTone({ t, type: 'triangle', f0: 120, f1: 310, duration: 0.28, attack: 0.015, vol: 0.18, cutoff: 950 });
          this._playNoiseBurst(t, 0.22, 580, 0.8, 0.10, 'lowpass');
          break;

        case 'spindash':
          // Smooth Amethyst turbine whoosh under 1100 Hz
          this._playWarmTone({ t, type: 'triangle', f0: 180, f1: 480, duration: 0.22, attack: 0.010, vol: 0.15, cutoff: 1050 });
          this._playNoiseBurst(t, 0.20, 860, 1.1, 0.12, 'lowpass');
          break;

        case 'lightning':
          // Garnet electric bass-snap + warm filtered crackle (zero high-frequency squeal)
          this._playSubDrop(t, 155, 46, 0.20, 0.26, 'sine');
          this._playNoiseBurst(t, 0.12, 1050, 1.2, 0.15, 'lowpass');
          this._playNoiseBurst(t + 0.04, 0.10, 780, 1.3, 0.11, 'lowpass');
          break;

        case 'explosion':
          // Deep warm gem detonation boom
          this._playSubDrop(t, 118, 34, 0.30, 0.38, 'sine');
          this._playWarmTone({ t, type: 'triangle', f0: 210, f1: 58, duration: 0.22, attack: 0.008, vol: 0.18, cutoff: 900 });
          this._playNoiseBurst(t, 0.20, 620, 0.8, 0.18, 'lowpass');
          break;

        case 'hammer':
          if (this._playFoley('hitHeavy', { vol: 0.86, rate: 0.82, pitchJitter: 0.06 })) break;
          // Bismuth/Sardonyx heavy forge impact
          this._playSubDrop(t, 130, 38, 0.22, 0.34, 'sine');
          this._playWarmTone({ t, type: 'triangle', f0: 260, f1: 92, duration: 0.14, attack: 0.007, vol: 0.15, cutoff: 950 });
          this._playNoiseBurst(t, 0.10, 640, 1.0, 0.15, 'lowpass');
          break;

        case 'water':
          this._playWarmTone({ t, type: 'sine', f0: 340, f1: 120, duration: 0.20, attack: 0.010, vol: 0.16, cutoff: 950 });
          this._playNoiseBurst(t, 0.18, 760, 1.1, 0.12, 'lowpass');
          break;

        case 'metal':
          this._playWarmTone({ t, type: 'triangle', f0: 540, f1: 220, duration: 0.15, attack: 0.007, vol: 0.12, cutoff: 1050 });
          break;

        case 'overdrive':
          // Lush Pink Diamond Power-Up Surge (warm harmonic shimmer + deep bass swell)
          this._playSubDrop(t, 98, 40, 0.42, 0.34, 'sine');
          this._playNoiseBurst(t, 0.24, 960, 1.0, 0.10, 'lowpass');
          this._playWarmChord(t, [261.63, 329.63, 392.00, 523.25, 659.25, 783.99], {
            type: 'triangle',
            altType: 'sine',
            step: 0.045,
            duration: 0.44,
            attack: 0.012,
            vol: 0.10,
            cutoff: 1400,
            pitchMult: 1.2
          });
          break;

        case 'stageClear':
        case 'victory':
          // Warm Steven Universe celesta/Rhodes victory fanfare
          this._playSubDrop(t + 0.22, 130.81, 110.00, 0.45, 0.18, 'sine');
          this._playWarmChord(t, [440.00, 554.37, 659.25, 880.00], {
            type: 'triangle',
            altType: 'sine',
            step: 0.085,
            duration: 0.38,
            attack: 0.012,
            vol: 0.14,
            cutoff: 1400
          });
          break;

        case 'waveWarning':
          // Warm dramatic horn swell
          this._playSubDrop(t, 110, 62, 0.50, 0.26, 'sine');
          this._playWarmChord(t, [130.81, 164.81, 196.00], {
            type: 'triangle',
            step: 0.11,
            duration: 0.55,
            attack: 0.015,
            vol: 0.14,
            cutoff: 1050,
            pitchMult: 0.90
          });
          break;

        case 'bossIntro':
          // Deep Corrupted Gem Boss Fanfare
          this._playSubDrop(t, 98, 36, 0.55, 0.32, 'sine');
          this._playWarmChord(t, [196.00, 246.94, 293.66, 392.00], {
            type: 'triangle',
            step: 0.13,
            duration: 0.52,
            attack: 0.015,
            vol: 0.14,
            cutoff: 1150
          });
          break;

        case 'whoosh':
          if (this._playFoley('whooshLight', { vol: 0.64, pitchJitter: 0.10 })) break;
          // Smooth filtered breeze sweep
          this._playWarmTone({ t, type: 'sine', f0: 420 * pitchVar, f1: 140, duration: 0.16, attack: 0.010, vol: 0.15, cutoff: 980 });
          this._playNoiseBurst(t, 0.13, 820, 0.9, 0.09, 'lowpass');
          break;

        case 'poof':
          if (this._playFoley('gemPoof', { vol: 0.74, pitchJitter: 0.08 })) break;
          // Iconic Gem Poof: soft airy puff (low-pass 800 Hz) + gentle descending crystal triad
          this._playSubDrop(t, 135, 48, 0.16, 0.22, 'sine');
          this._playNoiseBurst(t, 0.20, 800, 0.75, 0.16, 'lowpass');
          this._playWarmChord(t, [783.99, 659.25, 523.25], {
            type: 'triangle',
            altType: 'sine',
            step: 0.048,
            duration: 0.24,
            attack: 0.009,
            vol: 0.10,
            cutoff: 1200
          });
          break;

        case 'powerup':
        case 'boonPick':
          // Warm uplifting gem blessing Rhodes chord
          this._playWarmChord(t, [392.00, 493.88, 587.33, 783.99], {
            type: 'sine',
            altType: 'triangle',
            step: 0.055,
            duration: 0.28,
            attack: 0.010,
            vol: 0.12,
            cutoff: 1350
          });
          break;

        case 'bubble':
          if (this._playFoley('bubblePop', { vol: 0.62, rate: 0.88, pitchJitter: 0.06 })) {
            this._playWarmTone({ t, type: 'sine', f0: 260, f1: 440, duration: 0.16, attack: 0.010, vol: 0.08, cutoff: 1150 });
            break;
          }
          // Warm pink bubble formation hum
          this._playSubDrop(t, 135, 56, 0.14, 0.20, 'sine');
          this._playWarmTone({ t, type: 'sine', f0: 260, f1: 440, duration: 0.18, attack: 0.010, vol: 0.12, cutoff: 1150 });
          this._playWarmTone({ t, type: 'sine', f0: 659.25, duration: 0.22, attack: 0.014, vol: 0.06, cutoff: 1200 });
          break;

        case 'bubblePop':
          if (this._playFoley('bubblePop', { vol: 0.68, pitchJitter: 0.10 })) break;
          // Soft gentle bubble pop
          this._playWarmTone({ t, type: 'sine', f0: 270, fMid: 500, midTime: 0.04, f1: 320, duration: 0.10, attack: 0.008, vol: 0.095, cutoff: 1050 });
          break;

        case 'fusion':
          // Lush Crystal Gem Fusion harmonic swell
          this._playSubDrop(t, 130.81, 65.41, 0.55, 0.22, 'sine');
          this._playWarmChord(t, [392.00, 493.88, 587.33, 783.99], {
            type: 'triangle',
            altType: 'sine',
            step: 0.065,
            duration: 0.95,
            attack: 0.016,
            vol: 0.13,
            cutoff: 1350
          });
          break;

        case 'heart':
        case 'cookie':
          // Cookie Cat / Bubble Capture heal: soft airy puff (800 Hz) + gentle crystal triad (523 -> 659 -> 784 Hz)
          this._playNoiseBurst(t, 0.11, 800, 0.8, 0.055, 'lowpass');
          this._playWarmChord(t, [523.25, 659.25, 783.99], {
            type: 'triangle',
            altType: 'sine',
            step: 0.065,
            duration: 0.28,
            attack: 0.010,
            vol: 0.12,
            cutoff: 1250
          });
          break;

        case 'switch':
        case 'tagSwap':
          // Warm gem-swap harmonic interval
          this._playWarmChord(t, [440.00, 659.25, 880.00], {
            type: 'sine',
            altType: 'triangle',
            step: 0.042,
            duration: 0.18,
            attack: 0.008,
            vol: 0.11,
            cutoff: 1250
          });
          break;

        case 'warpPad':
          if (this._playFoley('warpChime', { vol: 0.72, pitchJitter: 0.03 })) break;
          // Iconic Crystal Gems Warp Pad Shimmer (warm ascending crystalline sequence <= 1175 Hz)
          this._playWarmChord(t, [392.00, 493.88, 587.33, 783.99, 987.77, 1174.66], {
            type: 'sine',
            step: 0.048,
            duration: 0.36,
            attack: 0.014,
            vol: 0.042,
            cutoff: 1400
          });
          break;

        case 'sparkle':
          if (this._playFoley('crystalSpark', { vol: 0.56, pitchJitter: 0.06 })) break;
          // Gentle celesta shimmer
          this._playWarmChord(t, [523.25, 659.25, 783.99, 1046.50], {
            type: 'sine',
            step: 0.040,
            duration: 0.22,
            attack: 0.010,
            vol: 0.045,
            cutoff: 1350
          });
          break;

        case 'weaponSummon':
        case 'gemWeaponSummon':
          if (this._playFoley('crystalSpark', { vol: 0.68, pitchJitter: 0.06 })) break;
          // Warm Gem Weapon Summon bell chime
          this._playWarmTone({ t, type: 'sine', f0: 440.00, fMid: 659.25, midTime: 0.09, f1: 587.33, duration: 0.25, attack: 0.010, vol: 0.12, cutoff: 1300 });
          this._playWarmTone({ t, type: 'triangle', f0: 880.00, duration: 0.22, attack: 0.014, vol: 0.045, cutoff: 1300, delay: 0.03 });
          break;

        case 'skill': {
          const playedFoley = this._playFoley('whooshHeavy', { vol: 0.62, rate: 1.08, pitchJitter: 0.06 });
          this._playFoley('crystalSpark', { vol: 0.54, pitchJitter: 0.06 });
          if (playedFoley) break;
          this._playWarmTone({ t, type: 'triangle', f0: 360 * pitchVar, f1: 580, duration: 0.15, attack: 0.008, vol: 0.13, cutoff: 1200 });
          this._playNoiseBurst(t, 0.11, 900, 1.0, 0.10, 'lowpass');
          break;
        }

        case 'special': {
          // Foley sparkle + heavy sweep layered with warm crystal harmonic bloom
          this._playFoley('crystalSpark', { vol: 0.68, pitchJitter: 0.05 });
          this._playFoley('whooshHeavy', { vol: 0.62, rate: 0.96, pitchJitter: 0.05 });
          this._playWarmChord(t, [440.00, 659.25, 880.00], {
            type: 'sine',
            altType: 'triangle',
            step: 0.030,
            duration: 0.26,
            attack: 0.010,
            vol: 0.085,
            cutoff: 1400
          });
          break;
        }

        case 'ultimate': {
          // Cinematic sub-boom + warp harmonic wash layered with lush Crystal Gem surge
          this._playFoley('countdownBoom', { vol: 0.78, rate: 1.04, pitchJitter: 0.02 });
          this._playFoley('warpChime', { vol: 0.68, rate: 1.06, pitchJitter: 0.02, delay: 0.03 });
          this._playWarmChord(t, [261.63, 392.00, 523.25, 659.25, 783.99], {
            type: 'triangle',
            altType: 'sine',
            step: 0.042,
            duration: 0.42,
            attack: 0.012,
            vol: 0.08,
            cutoff: 1450
          });
          break;
        }

        case 'techRoll':
          // Agile warm recovery breeze + soft chime
          this._playNoiseBurst(t, 0.08, 920, 1.0, 0.10, 'lowpass');
          this._playWarmTone({ t, type: 'sine', f0: 380, f1: 560, duration: 0.09, attack: 0.007, vol: 0.10, cutoff: 1100 });
          break;

        case 'countdownTick':
          if (this._playFoley('countdownTick', { vol: 0.80, pitchJitter: 0.02 })) break;
          // Crisp, resonant warm Steven Universe crystal-drum pulse (440 -> 330 Hz triangle + 110 Hz body thump)
          this._playSubDrop(t, 110, 55, 0.14, 0.20, 'sine');
          this._playWarmTone({ t, type: 'triangle', f0: 440, f1: 330, duration: 0.14, attack: 0.006, vol: 0.22, cutoff: 2800, q: 0.7 });
          break;

        case 'countdownBoom':
          if (this._playFoley('countdownBoom', { vol: 0.92, pitchJitter: 0.01 })) break;
          // Deep cinematic sub-bass BOOM + punchy kick + crystal-chime tail for FIGHT! / WAVE 1!
          this._playSubDrop(t, 110, 34, 0.55, 0.42, 'sine');
          this._playWarmTone({ t, type: 'triangle', f0: 180, f1: 60, duration: 0.24, attack: 0.006, vol: 0.26, cutoff: 2400, q: 0.65 });
          this._playNoiseBurst(t, 0.14, 950, 0.85, 0.12, 'lowpass');
          this._playWarmChord(t + 0.04, [523.25, 659.25, 783.99], {
            type: 'sine',
            altType: 'triangle',
            step: 0.035,
            duration: 0.34,
            attack: 0.008,
            vol: 0.095,
            cutoff: 2800
          });
          break;

        default:
          // Gentle muted fallback tap for any unmapped SFX type
          this._playWarmTone({ t, type: 'triangle', f0: 340, f1: 420, duration: 0.055, attack: 0.007, vol: 0.07, cutoff: 950 });
          break;
      }
    } catch (e) {
      console.warn("Audio effect error:", e);
    }
  }

  getTrackProfile(trackId) {
    const profiles = {
      // 0. "Temple Sunset" - DEFAULT RELAXING LAUNCH INTRO THEME
      // Warm, soothing Beach City dusk ballad: soft bell-chime ukulele plucks, lush Cmaj9 -> Fmaj7 -> G6 chords,
      // gentle rests for breathing space, and delicate brushed wood-shaker pulse.
      'intro_launch': {
        name: 'Temple Sunset',
        tempo: 82,
        leadType: 'sine',
        bassType: 'sine',
        harmType: 'triangle',
        filterFreq: 1950,
        leadDetune: 4,
        leadVol: 0.125,
        bassVol: 0.165,
        harmVol: 0.075,
        drumVol: 0.045,
        noteAttack: 0.028,
        noteDecay: 0.56,
        bassDecay: 0.72,
        harmDecay: 0.65,
        harmStep: 4,
        bassStep: 4,
        drumPattern: ['chime_perc', null, 'shaker', null, null, null, 'shaker', null],
        melody: [
          392.0, 493.88, 523.25, 0,     587.33, 523.25, 493.88, 392.0,
          329.63, 392.0, 440.0, 0,      392.0, 329.63, 293.66, 0,
          349.23, 440.0, 523.25, 659.25, 587.33, 523.25, 440.0, 0,
          392.0, 493.88, 587.33, 523.25, 493.88, 440.0, 392.0, 0,
          261.63, 329.63, 392.0, 523.25, 493.88, 440.0, 392.0, 0,
          293.66, 349.23, 440.0, 523.25, 493.88, 392.0, 329.63, 293.66
        ],
        bass: [130.81, 130.81, 164.81, 164.81, 174.61, 174.61, 196.0, 196.0, 110.0, 110.0, 146.83, 196.0],
        harmonics: [523.25, 659.25, 698.46, 783.99, 659.25, 698.46]
      },

      // 1. "That Distant Shore" (Lapis' Peaceful Solo Song)
      // Gentle, tender 3/4 crystal waltz
      'distant_shore': {
        name: 'That Distant Shore (Lapis Peace Theme)',
        tempo: 88,
        leadType: 'sine',
        bassType: 'sine',
        harmType: 'triangle',
        filterFreq: 2100,
        leadVol: 0.130,
        bassVol: 0.170,
        harmVol: 0.075,
        drumVol: 0.04,
        noteAttack: 0.022,
        noteDecay: 0.46,
        bassDecay: 0.58,
        harmDecay: 0.52,
        harmStep: 3,
        bassStep: 3,
        drumPattern: ['chime_perc', null, null, 'shaker', null, null],
        melody: [
          261.63, 329.63, 392.0, 440.0, 0, 329.63, 293.66, 261.63,
          220.0, 261.63, 329.63, 392.0, 349.23, 329.63, 293.66, 0,
          293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 329.63, 293.66,
          261.63, 329.63, 392.0, 523.25, 440.0, 392.0, 349.23, 0
        ],
        bass: [130.81, 164.81, 174.61, 130.81, 146.83, 164.81, 130.81, 164.81],
        harmonics: [523.25, 659.25, 698.46, 783.99]
      },

      // Episode 1: Beach City & Ocean Skirmish ("Defenders of the Deep")
      // Bright heroic boardwalk synth-pop action in F Minor/Dorian with punchy 4-on-floor kick & backbeat snare
      'defenders_deep': {
        name: 'Defenders of the Deep (Beach City Action)',
        tempo: 132,
        leadType: 'sawtooth',
        bassType: 'triangle',
        harmType: 'sine',
        filterFreq: 2800,
        leadDetune: 5,
        leadVol: 0.115,
        bassVol: 0.175,
        harmVol: 0.075,
        drumVol: 0.11,
        noteAttack: 0.01,
        noteDecay: 0.24,
        bassDecay: 0.28,
        harmDecay: 0.26,
        harmStep: 4,
        bassStep: 2,
        drumPattern: ['kick', 'hihat', 'snare', 'hihat', 'kick', 'hihat', 'snare', 'hihat'],
        melody: [
          349.23, 0, 523.25, 622.25, 698.46, 0, 622.25, 523.25,
          466.16, 523.25, 466.16, 415.3, 392.0, 0, 415.3, 466.16,
          523.25, 622.25, 698.46, 783.99, 830.61, 783.99, 698.46, 0,
          622.25, 523.25, 466.16, 415.3, 392.0, 466.16, 523.25, 0
        ],
        bass: [87.31, 174.61, 87.31, 130.81, 77.78, 155.56, 65.41, 130.81, 87.31, 174.61, 103.83, 207.65, 98.0, 196.0, 87.31, 130.81],
        harmonics: [523.25, 698.46, 830.61, 1046.5]
      },

      // Fusion / Amethyst's Drum / Opal's Theme
      // Syncopated funk breakbeat with sliding square bass and crystal bow riffs
      'opal_theme': {
        name: "Amethyst's Drum / Opal's Theme",
        tempo: 142,
        leadType: 'triangle',
        bassType: 'square',
        harmType: 'sine',
        filterFreq: 2400,
        leadVol: 0.135,
        bassVol: 0.145,
        harmVol: 0.075,
        drumVol: 0.115,
        noteAttack: 0.012,
        noteDecay: 0.24,
        bassDecay: 0.22,
        harmDecay: 0.28,
        harmStep: 4,
        bassStep: 2,
        drumPattern: ['kick', null, 'hihat', 'kick', 'snare', 'hihat', null, 'snare'],
        melody: [
          293.66, 0, 440.0, 392.0, 523.25, 587.33, 0, 523.25,
          440.0, 392.0, 349.23, 0, 440.0, 392.0, 349.23, 293.66,
          261.63, 293.66, 349.23, 440.0, 523.25, 0, 659.25, 587.33,
          523.25, 440.0, 392.0, 349.23, 293.66, 349.23, 440.0, 0
        ],
        bass: [73.42, 146.83, 87.31, 98.0, 110.0, 73.42, 65.41, 87.31],
        harmonics: [440.0, 587.33, 698.46, 880.0, 1046.5]
      },

      // Mirror Gem Suite
      'mirror_gem': {
        name: 'I Am Lapis Lazuli (The Mirror Gem Suite)',
        tempo: 146,
        leadType: 'triangle',
        bassType: 'sawtooth',
        harmType: 'sine',
        filterFreq: 2600,
        leadVol: 0.132,
        bassVol: 0.140,
        harmVol: 0.075,
        drumVol: 0.09,
        noteAttack: 0.01,
        noteDecay: 0.26,
        bassDecay: 0.34,
        harmDecay: 0.35,
        harmStep: 4,
        bassStep: 4,
        drumPattern: ['kick', 'hihat', 'snare', 'hihat'],
        melody: [
          277.18, 329.63, 415.3, 554.37, 622.25, 554.37, 415.3, 0,
          261.63, 329.63, 392.0, 523.25, 587.33, 523.25, 392.0, 0,
          246.94, 311.13, 369.99, 493.88, 554.37, 493.88, 369.99, 311.13,
          277.18, 415.3, 554.37, 830.61, 932.33, 830.61, 554.37, 0
        ],
        bass: [69.3, 65.41, 61.74, 69.3, 73.42, 69.3, 65.41, 69.3],
        harmonics: [415.3, 554.37, 659.25, 830.61, 932.33]
      },

      // Episode 2: Galaxy Warp & Ancient Spire ("Lapis' Flight / Tower of Water")
      // Cosmic D-Lydian shimmering float with wide airy space, harp shimmer & drifting warp pulse
      'lapis_tower': {
        name: "Galaxy Warp / Tower of Water (Episode 2)",
        tempo: 108,
        leadType: 'sine',
        bassType: 'triangle',
        harmType: 'sine',
        filterFreq: 3100,
        leadDetune: 7,
        leadVol: 0.132,
        bassVol: 0.160,
        harmVol: 0.082,
        drumVol: 0.075,
        noteAttack: 0.025,
        noteDecay: 0.44,
        bassDecay: 0.50,
        harmDecay: 0.48,
        harmStep: 2,
        bassStep: 4,
        drumPattern: ['kick', null, 'shaker', null, 'chime_perc', null, 'shaker', 'hihat'],
        melody: [
          293.66, 0, 440.0, 554.37, 659.25, 0, 587.33, 440.0,
          392.0, 440.0, 587.33, 739.99, 659.25, 587.33, 440.0, 0,
          369.99, 440.0, 587.33, 880.0, 0, 739.99, 659.25, 587.33,
          554.37, 0, 440.0, 392.0, 329.63, 293.66, 0, 440.0
        ],
        bass: [73.42, 110.0, 98.0, 146.83, 92.5, 110.0, 82.41, 73.42],
        harmonics: [587.33, 739.99, 880.0, 1174.66]
      },

      // Menu alias maps to soothing Launch Intro
      'menu': {
        name: 'Temple Sunset',
        tempo: 82,
        leadType: 'sine',
        bassType: 'sine',
        harmType: 'triangle',
        filterFreq: 1950,
        leadDetune: 4,
        leadVol: 0.125,
        bassVol: 0.165,
        harmVol: 0.075,
        drumVol: 0.045,
        noteAttack: 0.028,
        noteDecay: 0.56,
        bassDecay: 0.72,
        harmDecay: 0.65,
        harmStep: 4,
        bassStep: 4,
        drumPattern: ['chime_perc', null, 'shaker', null, null, null, 'shaker', null],
        melody: [
          392.0, 493.88, 523.25, 0, 587.33, 523.25, 493.88, 392.0,
          329.63, 392.0, 440.0, 0, 392.0, 329.63, 293.66, 0,
          349.23, 440.0, 523.25, 659.25, 587.33, 523.25, 440.0, 0,
          392.0, 493.88, 587.33, 523.25, 493.88, 440.0, 392.0, 0
        ],
        bass: [130.81, 164.81, 174.61, 196.0, 110.0, 146.83, 196.0, 130.81],
        harmonics: [523.25, 659.25, 698.46, 783.99]
      },

      // Episode 3: Prime Kindergarten ("Hollow Canyons")
      // Eerie Phrygian Dominant wooden marimba plucks, sparse hollow canyon silences & creeping sub tension
      'stage_3': {
        name: 'Hollow Canyons (Prime Kindergarten)',
        tempo: 94,
        leadType: 'triangle',
        bassType: 'sine',
        harmType: 'sine',
        filterFreq: 1450,
        leadVol: 0.130,
        bassVol: 0.165,
        harmVol: 0.068,
        drumVol: 0.085,
        noteAttack: 0.008,
        noteDecay: 0.22,
        bassDecay: 0.62,
        harmDecay: 0.45,
        harmStep: 6,
        bassStep: 4,
        drumPattern: ['chime_perc', null, null, 'shaker', null, 'chime_perc', null, 'hihat'],
        melody: [
          261.63, 0, 277.18, 329.63, 0, 392.0, 349.23, 0,
          277.18, 261.63, 0, 207.65, 220.0, 0, 0, 0,
          392.0, 415.3, 392.0, 329.63, 277.18, 0, 349.23, 329.63,
          277.18, 261.63, 246.94, 0, 261.63, 0, 329.63, 0
        ],
        bass: [65.41, 69.3, 65.41, 51.91, 65.41, 77.78, 69.3, 65.41],
        harmonics: [329.63, 415.3, 523.25, 554.37]
      },

      // Episode 4: Subterranean Mantle Drill — The Cluster
      // Slow crushing geothermal rumble: deep Locrian tritone dread, heavy sub-boom heartbeats & dark filtered saw
      'stage_4': {
        name: 'Mantle Pressure (The Cluster)',
        tempo: 78,
        leadType: 'sawtooth',
        bassType: 'sine',
        harmType: 'triangle',
        filterFreq: 880,
        leadDetune: 9,
        leadVol: 0.105,
        bassVol: 0.210,
        harmVol: 0.065,
        drumVol: 0.13,
        noteAttack: 0.045,
        noteDecay: 0.48,
        bassDecay: 0.68,
        harmDecay: 0.55,
        harmStep: 4,
        bassStep: 2,
        drumPattern: ['sub_boom', null, null, 'sub_boom', null, null, 'kick', 'shaker'],
        melody: [
          185.0, 0, 0, 196.0, 261.63, 0, 246.94, 0,
          185.0, 0, 220.0, 196.0, 185.0, 0, 0, 0,
          277.18, 261.63, 0, 220.0, 246.94, 196.0, 185.0, 0,
          146.83, 0, 185.0, 196.0, 185.0, 0, 0, 0
        ],
        bass: [46.25, 46.25, 65.41, 49.0, 46.25, 46.25, 55.0, 46.25],
        harmonics: [261.63, 369.99, 293.66, 392.0]
      },

      // Episode 5: Bismuth's Burning Forge
      // Heavy industrial anvil groove: metallic FM anvil clangs, crunchy E-minor pentatonic riffs & relentless drive
      'stage_5': {
        name: "Bismuth's Anvil Forge (Episode 5)",
        tempo: 130,
        leadType: 'square',
        bassType: 'sawtooth',
        harmType: 'triangle',
        filterFreq: 1850,
        leadVol: 0.105,
        bassVol: 0.155,
        harmVol: 0.072,
        drumVol: 0.125,
        noteAttack: 0.008,
        noteDecay: 0.20,
        bassDecay: 0.24,
        harmDecay: 0.25,
        harmStep: 4,
        bassStep: 2,
        drumPattern: ['kick', 'hihat', 'anvil', 'hihat', 'kick', 'snare', 'anvil', 'kick'],
        melody: [
          329.63, 329.63, 0, 392.0, 440.0, 392.0, 329.63, 0,
          293.66, 329.63, 392.0, 493.88, 0, 440.0, 392.0, 329.63,
          659.25, 0, 587.33, 493.88, 440.0, 493.88, 392.0, 0,
          329.63, 392.0, 440.0, 493.88, 587.33, 659.25, 493.88, 0
        ],
        bass: [82.41, 82.41, 98.0, 110.0, 82.41, 73.42, 98.0, 123.47],
        harmonics: [493.88, 659.25, 783.99, 987.77]
      },

      // Episode 6: The Frozen North & Corrupted Jasper
      // Crystalline frozen celesta chimes over taut cold bass & crisp icy snaps
      'stage_6': {
        name: 'Shattered Frost (Frozen North)',
        tempo: 92,
        leadType: 'sine',
        bassType: 'triangle',
        harmType: 'sine',
        filterFreq: 3600,
        leadDetune: 3,
        leadVol: 0.135,
        bassVol: 0.150,
        harmVol: 0.080,
        drumVol: 0.075,
        noteAttack: 0.006,
        noteDecay: 0.42,
        bassDecay: 0.40,
        harmDecay: 0.52,
        harmStep: 4,
        bassStep: 4,
        drumPattern: ['chime_perc', null, 'hihat', null, 'kick', null, 'hihat', 'chime_perc'],
        melody: [
          493.88, 0, 739.99, 0, 587.33, 659.25, 0, 587.33,
          440.0, 0, 659.25, 493.88, 369.99, 0, 0, 0,
          783.99, 739.99, 659.25, 0, 587.33, 554.37, 493.88, 0,
          369.99, 440.0, 493.88, 0, 739.99, 987.77, 0, 0
        ],
        bass: [123.47, 98.0, 110.0, 92.5, 123.47, 130.81, 110.0, 123.47],
        harmonics: [739.99, 987.77, 1174.66, 880.0]
      },

      // Episode 7: Pink Diamond's Space Zoo
      // Deceptively serene 3/4 floating starlight waltz (24-step cycle) with glossy chime bells & light brushed pulse
      'stage_7': {
        name: 'Starlight Sanctuary (Space Zoo)',
        tempo: 114,
        leadType: 'sine',
        bassType: 'sine',
        harmType: 'triangle',
        filterFreq: 2500,
        leadVol: 0.130,
        bassVol: 0.155,
        harmVol: 0.078,
        drumVol: 0.06,
        noteAttack: 0.025,
        noteDecay: 0.42,
        bassDecay: 0.50,
        harmDecay: 0.46,
        harmStep: 3,
        bassStep: 3,
        drumPattern: ['kick', null, 'shaker', 'chime_perc', null, 'shaker'],
        melody: [
          392.0, 493.88, 587.33, 659.25, 587.33, 493.88,
          440.0, 523.25, 659.25, 783.99, 659.25, 523.25,
          369.99, 440.0, 587.33, 739.99, 587.33, 0,
          392.0, 493.88, 659.25, 783.99, 659.25, 0
        ],
        bass: [98.0, 123.47, 110.0, 130.81, 92.5, 110.0, 98.0, 146.83],
        harmonics: [587.33, 783.99, 880.0, 987.77]
      },

      // Episode 8: Homeworld Abduction Shore
      // Cold imperial harmonic-minor brass march with disciplined military snare cadence
      'stage_8': {
        name: 'Aquamarine Imperial March (Episode 8)',
        tempo: 116,
        leadType: 'sawtooth',
        bassType: 'square',
        harmType: 'triangle',
        filterFreq: 1650,
        leadVol: 0.108,
        bassVol: 0.145,
        harmVol: 0.070,
        drumVol: 0.12,
        noteAttack: 0.015,
        noteDecay: 0.25,
        bassDecay: 0.28,
        harmDecay: 0.30,
        harmStep: 4,
        bassStep: 2,
        drumPattern: ['kick', 'snare', 'snare', 'hihat', 'kick', null, 'snare', 'snare'],
        melody: [
          261.63, 0, 261.63, 311.13, 392.0, 0, 311.13, 246.94,
          261.63, 311.13, 392.0, 415.3, 392.0, 0, 349.23, 311.13,
          207.65, 246.94, 261.63, 311.13, 392.0, 415.3, 493.88, 0,
          523.25, 493.88, 415.3, 392.0, 311.13, 246.94, 261.63, 0
        ],
        bass: [65.41, 65.41, 77.78, 61.74, 65.41, 98.0, 103.83, 61.74],
        harmonics: [392.0, 523.25, 622.25, 783.99]
      },

      // Episode 9: The Homeworld Trial & Off-Colors
      // Frantic chromatic chase tension: nervous staccato synth, hurried syncopated breakbeat & dissonant alarm stabs
      'stage_9': {
        name: 'Off-Color Pursuit (The Trial)',
        tempo: 138,
        leadType: 'sawtooth',
        bassType: 'square',
        harmType: 'sawtooth',
        filterFreq: 2150,
        leadDetune: 6,
        leadVol: 0.105,
        bassVol: 0.135,
        harmVol: 0.058,
        drumVol: 0.12,
        noteAttack: 0.006,
        noteDecay: 0.18,
        bassDecay: 0.18,
        harmDecay: 0.20,
        harmStep: 4,
        bassStep: 1,
        drumPattern: ['kick', 'hihat', 'snare', 'kick', 'hihat', 'snare', 'kick', 'hihat'],
        melody: [
          466.16, 493.88, 466.16, 440.0, 466.16, 0, 554.37, 0,
          466.16, 493.88, 554.37, 622.25, 554.37, 466.16, 415.3, 0,
          349.23, 369.99, 415.3, 466.16, 554.37, 622.25, 698.46, 0,
          830.61, 783.99, 698.46, 622.25, 554.37, 493.88, 466.16, 0
        ],
        bass: [116.54, 116.54, 123.47, 116.54, 103.83, 103.83, 110.0, 116.54],
        harmonics: [466.16, 554.37, 698.46, 739.99]
      },

      // Episode 10: Change Your Mind — White Diamond Mecha
      // Epic multi-octave climax in D Minor -> Heroic Major lift, intense cinematic drums & triumphant peak
      'stage_10': {
        name: 'Change Your Mind (Diamond Finale)',
        tempo: 150,
        leadType: 'sawtooth',
        bassType: 'sawtooth',
        harmType: 'triangle',
        filterFreq: 3200,
        leadDetune: 8,
        leadVol: 0.122,
        bassVol: 0.155,
        harmVol: 0.085,
        drumVol: 0.135,
        noteAttack: 0.008,
        noteDecay: 0.24,
        bassDecay: 0.26,
        harmDecay: 0.34,
        harmStep: 2,
        bassStep: 2,
        drumPattern: ['kick', 'hihat', 'snare', 'kick', 'sub_boom', 'hihat', 'snare', 'anvil'],
        melody: [
          293.66, 0, 440.0, 523.25, 587.33, 659.25, 698.46, 0,
          587.33, 698.46, 880.0, 0, 783.99, 698.46, 659.25, 587.33,
          523.25, 587.33, 659.25, 783.99, 880.0, 987.77, 1046.5, 0,
          1174.66, 0, 1046.5, 932.33, 880.0, 739.99, 880.0, 1174.66
        ],
        bass: [73.42, 73.42, 87.31, 98.0, 65.41, 65.41, 98.0, 110.0, 73.42, 92.5, 110.0, 146.83],
        harmonics: [587.33, 698.46, 880.0, 1046.5, 1174.66, 880.0]
      }
    };

    if (profiles[trackId]) return profiles[trackId];
    if (trackId === 'practice') return profiles['distant_shore'];
    if (trackId === 'menu' || trackId === 'auto') return profiles['intro_launch'];
    if (trackId === 'fusion') return profiles['opal_theme'];
    if (trackId === 'stage_1') return profiles['defenders_deep'];
    if (trackId === 'stage_2') return profiles['lapis_tower'];
    return profiles['intro_launch'];
  }

  triggerDrum(type, t, vol = 0.1) {
    if (!this.ctx || !type || vol <= 0) return;
    try {
      const dest = this.getMusicDestination();
      const hasOsc = typeof this.ctx.createOscillator === 'function';
      const hasFilter = typeof this.ctx.createBiquadFilter === 'function';
      const hasBufSrc = typeof this.ctx.createBufferSource === 'function';

      if (type === 'kick' || type === 'sub_boom') {
        if (!hasOsc) return;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const isSub = type === 'sub_boom';
        const dur = isSub ? 0.28 : 0.12;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(isSub ? 88 : 138, t);
        osc.frequency.exponentialRampToValueAtTime(isSub ? 30 : 42, t + dur);
        g.gain.setValueAtTime(vol * (isSub ? 1.35 : 1.15), t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(g);
        g.connect(dest);
        osc.start(t);
        osc.stop(t + dur + 0.02);
      } else if (type === 'snare' || type === 'hihat' || type === 'shaker') {
        if (this._noiseBuffer && hasBufSrc && hasFilter) {
          const src = this.ctx.createBufferSource();
          src.buffer = this._noiseBuffer;
          const bpFilter = this.ctx.createBiquadFilter();
          const g = this.ctx.createGain();
          if (type === 'snare') {
            bpFilter.type = 'bandpass';
            bpFilter.frequency.setValueAtTime(1500, t);
            bpFilter.Q.setValueAtTime(1.1, t);
            g.gain.setValueAtTime(0.0001, t);
            g.gain.linearRampToValueAtTime(vol * 0.72, t + 0.003);
            g.gain.exponentialRampToValueAtTime(0.0001, t + 0.095);
            src.connect(bpFilter);
            bpFilter.connect(g);
            g.connect(dest);
            src.start(t);
            src.stop(t + 0.11);
          } else {
            // Soft musical hihat / shaker: bandpass 4200 Hz capped with lowpass 5500 Hz at low tasteful gain
            bpFilter.type = 'bandpass';
            bpFilter.frequency.setValueAtTime(4200, t);
            bpFilter.Q.setValueAtTime(type === 'hihat' ? 1.25 : 0.9, t);
            const lpCap = this.ctx.createBiquadFilter();
            lpCap.type = 'lowpass';
            lpCap.frequency.setValueAtTime(5500, t);
            lpCap.Q.setValueAtTime(0.7, t);
            const dur = type === 'hihat' ? 0.042 : 0.070;
            g.gain.setValueAtTime(0.0001, t);
            g.gain.linearRampToValueAtTime(vol * (type === 'hihat' ? 0.28 : 0.22), t + 0.003);
            g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            src.connect(bpFilter);
            bpFilter.connect(lpCap);
            lpCap.connect(g);
            g.connect(dest);
            src.start(t);
            src.stop(t + dur + 0.015);
          }
        }
        if (type === 'snare' && hasOsc) {
          // Warm 210 Hz snare body snap
          const body = this.ctx.createOscillator();
          const bg = this.ctx.createGain();
          body.type = 'triangle';
          body.frequency.setValueAtTime(210, t);
          body.frequency.exponentialRampToValueAtTime(105, t + 0.065);
          bg.gain.setValueAtTime(0.0001, t);
          bg.gain.linearRampToValueAtTime(vol * 0.58, t + 0.003);
          bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
          body.connect(bg);
          bg.connect(dest);
          body.start(t);
          body.stop(t + 0.09);
        }
      } else if (type === 'anvil' || type === 'chime_perc') {
        if (!hasOsc) return;
        const isAnvil = type === 'anvil';
        const f1 = isAnvil ? 512 : 760;
        const f2 = isAnvil ? 741 : 1140;
        const dur = isAnvil ? 0.18 : 0.09;
        [f1, f2].forEach((freq, idx) => {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = isAnvil ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(freq, t);
          if (!isAnvil) osc.frequency.exponentialRampToValueAtTime(freq * 0.88, t + dur);
          g.gain.setValueAtTime(vol * (isAnvil ? (idx === 0 ? 0.65 : 0.42) : (idx === 0 ? 0.45 : 0.2)), t);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          osc.connect(g);
          g.connect(dest);
          osc.start(t);
          osc.stop(t + dur + 0.02);
        });
      }
    } catch (e) {}
  }

  playTrackById(trackId, isBoss = false, isWaveAlert = false) {
    if (!this.musicEnabled) return;
    this.init();
    this.stopMusic(true);
    this.currentTrack = trackId;

    const theme = this.getTrackProfile(trackId);
    const effectiveTempo = isBoss ? Math.round(theme.tempo * 1.12) : (isWaveAlert ? Math.round(theme.tempo * 1.06) : theme.tempo);
    const intervalMs = (60 / effectiveTempo) * 250;

    this.musicBeat = 0;
    this.fadeInMusic(0.75);
    if (typeof window !== 'undefined' && window.game && typeof window.game.syncBgmUI === 'function') {
      try { window.game.syncBgmUI(); } catch (e) {}
    }

    const tid = String(trackId || 'intro_launch');
    const isBossTrack = isBoss || tid.startsWith('boss_');
    const isLushAcoustic = (tid === 'intro_launch' || tid === 'menu' || tid === 'title' || tid === 'distant_shore' || tid === 'practice' || tid === 'lapis_tower' || tid === 'stage_2' || tid === 'stage_6' || tid === 'stage_7' || tid === 'victory');
    const isEpicChoral = (tid === 'stage_10' || isBossTrack);

    // Select warm Steven Universe chiptune-meets-acoustic lead voicing by track mood
    const ukuleleTracks = new Set([
      'title', 'intro_launch', 'menu', 'auto',
      'practice', 'distant_shore',
      'stage_1', 'defenders_deep',
      'stage_2', 'lapis_tower',
      'stage_7', 'victory'
    ]);
    const epianoTracks = new Set([
      'stage_3', 'stage_5', 'stage_6', 'stage_8',
      'credits', 'mirror_gem'
    ]);
    let leadVoice = 'heroic';
    if (!isBossTrack) {
      if (ukuleleTracks.has(tid)) {
        leadVoice = 'ukulele';
      } else if (epianoTracks.has(tid)) {
        leadVoice = 'epiano';
      }
    }

    this.musicInterval = setInterval(() => {
      if (!this.ctx || !this.musicEnabled) return;

      // Active auto-resume check: wake up context seamlessly without waiting for button clicks
      if (this.ctx.state !== 'running') {
        if (!this.isResuming) {
          this.isResuming = true;
          this.ctx.resume().then(() => {
            if (this.ctx && this.ctx.state === 'running') {
              this.onAudioRunning();
            }
          }).catch(() => {}).finally(() => {
            this.isResuming = false;
          });
        }
        return; // Never schedule oscillators while suspended to guarantee 0 jumpscare
      }

      if (!this.hasAwakened || this._pendingFadeIn > 0) {
        this.onAudioRunning();
      } else if (this.musicBeat >= 3 && !this.isManuallyPaused && this.musicGainNode && this.musicGainNode.gain.value < this.musicVolume * 0.9) {
        try {
          const gt = this.ctx.currentTime;
          this.musicGainNode.gain.cancelScheduledValues(gt);
          this.musicGainNode.gain.setValueAtTime(this.musicVolume, gt);
        } catch (e) {}
      }

      try {
        const t = this.ctx.currentTime;
        const melody = theme.melody;
        const bass = theme.bass;
        const harmonics = theme.harmonics;
        const dest = this.getMusicDestination();
        const hasOsc = typeof this.ctx.createOscillator === 'function';
        const hasFilter = typeof this.ctx.createBiquadFilter === 'function';

        const noteIdx = this.musicBeat % melody.length;
        const freq = melody[noteIdx];

        // 1. Warm Musical Lead Voice (supports musical rests when freq <= 0)
        if (freq && freq > 0 && hasOsc) {
          const leadVol = (isBossTrack ? 1.16 : 1.0) * (theme.leadVol || 0.11);
          const leadDecay = Math.max(0.14, theme.noteDecay || 0.28);

          if (leadVoice === 'ukulele') {
            // Plucked Ukulele / Acoustic Harp: fast warm 4ms pluck transient (triangle + 2x gentle harmonic sine decaying in 0.11s)
            // through a warm 2200 Hz lowpass filter with natural acoustic pluck envelope
            const ukeFilter = hasFilter ? this.ctx.createBiquadFilter() : null;
            if (ukeFilter) {
              ukeFilter.type = 'lowpass';
              ukeFilter.frequency.setValueAtTime(2200, t);
              ukeFilter.Q.setValueAtTime(0.7, t);
              ukeFilter.connect(dest);
            }
            const ukeOut = ukeFilter || dest;
            const pluckDecay = Math.max(0.20, leadDecay);

            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, t);
            gain.gain.setValueAtTime(0.0001, t);
            gain.gain.linearRampToValueAtTime(leadVol * 1.05, t + 0.004);
            gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, leadVol * 0.36), t + Math.min(0.09, pluckDecay * 0.35));
            gain.gain.exponentialRampToValueAtTime(0.0001, t + pluckDecay);
            osc.connect(gain);
            gain.connect(ukeOut);
            osc.start(t);
            osc.stop(t + pluckDecay + 0.02);

            // 2x gentle harmonic sine decaying in 0.11s
            const hOsc = this.ctx.createOscillator();
            const hGain = this.ctx.createGain();
            hOsc.type = 'sine';
            hOsc.frequency.setValueAtTime(freq * 2, t);
            hGain.gain.setValueAtTime(0.0001, t);
            hGain.gain.linearRampToValueAtTime(leadVol * 0.34, t + 0.004);
            hGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
            hOsc.connect(hGain);
            hGain.connect(ukeOut);
            hOsc.start(t);
            hOsc.stop(t + 0.13);

            // Subtle warm acoustic chorus shimmer if track defines detune
            if (theme.leadDetune) {
              const osc2 = this.ctx.createOscillator();
              const g2 = this.ctx.createGain();
              osc2.type = 'triangle';
              osc2.frequency.setValueAtTime(freq, t);
              osc2.detune.setValueAtTime(theme.leadDetune, t);
              g2.gain.setValueAtTime(0.0001, t);
              g2.gain.linearRampToValueAtTime(leadVol * 0.32, t + 0.004);
              g2.gain.exponentialRampToValueAtTime(0.0001, t + pluckDecay);
              osc2.connect(g2);
              g2.connect(ukeOut);
              osc2.start(t);
              osc2.stop(t + pluckDecay + 0.02);
            }
          } else if (leadVoice === 'epiano') {
            // Warm Electric Piano / Crystal Marimba:
            // Soft 6ms bell-marimba overtone ping (freq * 3 at low 0.08 gain decaying in 0.06s)
            // over lush gently-detuned sine + triangle Rhodes sustain through a 2400 Hz lowpass filter
            const epFilter = hasFilter ? this.ctx.createBiquadFilter() : null;
            if (epFilter) {
              epFilter.type = 'lowpass';
              epFilter.frequency.setValueAtTime(2400, t);
              epFilter.Q.setValueAtTime(0.65, t);
              epFilter.connect(dest);
            }
            const epOut = epFilter || dest;
            const epDecay = Math.max(0.30, leadDecay * 1.15);
            const epAtk = Math.max(0.008, Math.min(0.024, theme.noteAttack || 0.012));

            const oscSine = this.ctx.createOscillator();
            const gSine = this.ctx.createGain();
            oscSine.type = 'sine';
            oscSine.frequency.setValueAtTime(freq, t);
            oscSine.detune.setValueAtTime(-3, t);
            gSine.gain.setValueAtTime(0.0001, t);
            gSine.gain.linearRampToValueAtTime(leadVol * 0.82, t + epAtk);
            gSine.gain.exponentialRampToValueAtTime(0.0001, t + epDecay);
            oscSine.connect(gSine);
            gSine.connect(epOut);
            oscSine.start(t);
            oscSine.stop(t + epDecay + 0.02);

            const oscTri = this.ctx.createOscillator();
            const gTri = this.ctx.createGain();
            oscTri.type = 'triangle';
            oscTri.frequency.setValueAtTime(freq, t);
            oscTri.detune.setValueAtTime(theme.leadDetune || 5, t);
            gTri.gain.setValueAtTime(0.0001, t);
            gTri.gain.linearRampToValueAtTime(leadVol * 0.48, t + epAtk);
            gTri.gain.exponentialRampToValueAtTime(0.0001, t + epDecay * 0.92);
            oscTri.connect(gTri);
            gTri.connect(epOut);
            oscTri.start(t);
            oscTri.stop(t + epDecay + 0.02);

            const bellOsc = this.ctx.createOscillator();
            const bellGain = this.ctx.createGain();
            bellOsc.type = 'sine';
            bellOsc.frequency.setValueAtTime(freq * 3, t);
            bellGain.gain.setValueAtTime(0.0001, t);
            bellGain.gain.linearRampToValueAtTime(Math.min(0.08, leadVol * 0.65), t + 0.006);
            bellGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.066);
            bellOsc.connect(bellGain);
            bellGain.connect(epOut);
            bellOsc.start(t);
            bellOsc.stop(t + 0.08);
          } else {
            // Chiptune-Orchestral Heroic Lead:
            // Warm triangle + filtered pulse/sawtooth blended smoothly through a 2100 Hz resonant lowpass filter (Q = 1.2)
            // with expressive vibrato/chorus — punchy & dramatic with zero harsh raw sawtooth buzz
            const heroFilter = hasFilter ? this.ctx.createBiquadFilter() : null;
            if (heroFilter) {
              heroFilter.type = 'lowpass';
              heroFilter.frequency.setValueAtTime(2100, t);
              heroFilter.Q.setValueAtTime(1.2, t);
              heroFilter.connect(dest);
            }
            const heroOut = heroFilter || dest;
            const heroAtk = Math.max(0.008, Math.min(0.028, theme.noteAttack || 0.012));

            const triOsc = this.ctx.createOscillator();
            const triGain = this.ctx.createGain();
            triOsc.type = 'triangle';
            triOsc.frequency.setValueAtTime(freq, t);
            triOsc.detune.setValueAtTime(-4, t);
            triGain.gain.setValueAtTime(0.0001, t);
            triGain.gain.linearRampToValueAtTime(leadVol * 0.78, t + heroAtk);
            triGain.gain.exponentialRampToValueAtTime(0.0001, t + leadDecay);
            triOsc.connect(triGain);
            triGain.connect(heroOut);

            const edgeOsc = this.ctx.createOscillator();
            const edgeGain = this.ctx.createGain();
            edgeOsc.type = (theme.leadType === 'square') ? 'square' : 'sawtooth';
            edgeOsc.frequency.setValueAtTime(freq, t);
            edgeOsc.detune.setValueAtTime(theme.leadDetune || 6, t);
            edgeGain.gain.setValueAtTime(0.0001, t);
            edgeGain.gain.linearRampToValueAtTime(leadVol * 0.36, t + heroAtk);
            edgeGain.gain.exponentialRampToValueAtTime(0.0001, t + leadDecay);
            edgeOsc.connect(edgeGain);
            edgeGain.connect(heroOut);

            // Expressive vibrato LFO
            const vibOsc = this.ctx.createOscillator();
            const vibDepth = this.ctx.createGain();
            vibOsc.type = 'sine';
            vibOsc.frequency.setValueAtTime(5.6, t);
            vibDepth.gain.setValueAtTime(7.5, t);
            vibOsc.connect(vibDepth);
            vibDepth.connect(triOsc.detune);
            vibDepth.connect(edgeOsc.detune);

            triOsc.start(t);
            edgeOsc.start(t);
            vibOsc.start(t);
            triOsc.stop(t + leadDecay + 0.02);
            edgeOsc.stop(t + leadDecay + 0.02);
            vibOsc.stop(t + leadDecay + 0.02);
          }
        }

        // 2. Warm Multi-Voice Chord Pad & Shimmer Harmonics (soft 0.035s attack, 1600 Hz lowpass)
        const harmStep = theme.harmStep || (isBossTrack ? 2 : 4);
        if (this.musicBeat % harmStep === 0 && harmonics && harmonics.length > 0 && hasOsc) {
          const hIdx = Math.floor((this.musicBeat / harmStep) % harmonics.length);
          const rootF = harmonics[hIdx];
          const hVol = theme.harmVol || (isBossTrack ? 0.045 : 0.036);
          const hDecay = (theme.harmDecay || (harmStep * 0.16)) * (isLushAcoustic ? 1.35 : 1.15);
          const padAttack = Math.max(0.035, isLushAcoustic ? 0.05 : 0.035);
          const padDur = Math.max(padAttack + 0.08, hDecay);
          const ratios = isLushAcoustic ? [0.5, 1.0, 1.25] : (isEpicChoral ? [0.5, 1.0, 1.498] : [1.0, 1.498]);
          const padFilter = hasFilter ? this.ctx.createBiquadFilter() : null;
          if (padFilter) {
            padFilter.type = 'lowpass';
            padFilter.frequency.setValueAtTime(1600, t);
            padFilter.Q.setValueAtTime(0.6, t);
            padFilter.connect(dest);
          }
          const padOut = padFilter || dest;
          for (let vi = 0; vi < ratios.length; vi++) {
            const hOsc = this.ctx.createOscillator();
            const hGain = this.ctx.createGain();
            hOsc.type = (vi === 0) ? 'sine' : 'triangle';
            hOsc.frequency.setValueAtTime(rootF * ratios[vi], t);
            if (vi === 2) hOsc.detune.setValueAtTime(isLushAcoustic ? 5 : -6, t);
            const vScale = vi === 1 ? 0.62 : 0.40;
            hGain.gain.setValueAtTime(0.0001, t);
            hGain.gain.linearRampToValueAtTime(hVol * vScale, t + padAttack);
            hGain.gain.exponentialRampToValueAtTime(0.0001, t + padDur);
            hOsc.connect(hGain);
            hGain.connect(padOut);
            hOsc.start(t);
            hOsc.stop(t + padDur + 0.03);
          }
        }

        // 3. Warm Acoustic/Sub Bassline (sine fundamental + subtle triangle 2nd harmonic through 520 Hz lowpass)
        const bassStep = theme.bassStep || (isBossTrack ? 2 : 4);
        if (this.musicBeat % bassStep === 0 && bass && bass.length > 0 && hasOsc) {
          const bIdx = Math.floor((this.musicBeat / bassStep) % bass.length);
          const bFreq = bass[bIdx];

          if (bFreq && bFreq > 0) {
            const bassFilter = hasFilter ? this.ctx.createBiquadFilter() : null;
            if (bassFilter) {
              bassFilter.type = 'lowpass';
              bassFilter.frequency.setValueAtTime(520, t);
              bassFilter.Q.setValueAtTime(0.7, t);
              bassFilter.connect(dest);
            }
            const bassOut = bassFilter || dest;

            const bassVol = (isBossTrack ? 1.14 : 1.0) * (theme.bassVol || 0.14);
            const bDecay = Math.max(0.16, theme.bassDecay || 0.35);

            // Round sine fundamental
            const bassOsc = this.ctx.createOscillator();
            const bassGain = this.ctx.createGain();
            bassOsc.type = 'sine';
            bassOsc.frequency.setValueAtTime(bFreq, t);
            bassGain.gain.setValueAtTime(0.0001, t);
            bassGain.gain.linearRampToValueAtTime(bassVol, t + 0.016);
            bassGain.gain.exponentialRampToValueAtTime(0.0001, t + bDecay);
            bassOsc.connect(bassGain);
            bassGain.connect(bassOut);
            bassOsc.start(t);
            bassOsc.stop(t + bDecay + 0.02);

            // Subtle triangle 2nd harmonic for warm acoustic definition
            const bassHarm = this.ctx.createOscillator();
            const bassHarmGain = this.ctx.createGain();
            const harmDecay = Math.max(0.10, bDecay * 0.72);
            bassHarm.type = 'triangle';
            bassHarm.frequency.setValueAtTime(bFreq * 2, t);
            bassHarmGain.gain.setValueAtTime(0.0001, t);
            bassHarmGain.gain.linearRampToValueAtTime(bassVol * 0.24, t + 0.014);
            bassHarmGain.gain.exponentialRampToValueAtTime(0.0001, t + harmDecay);
            bassHarm.connect(bassHarmGain);
            bassHarmGain.connect(bassOut);
            bassHarm.start(t);
            bassHarm.stop(t + harmDecay + 0.02);
          }
        }

        // 4. Per-stage Percussion Groove (kick / snare / hihat / anvil / sub_boom / shaker)
        const pattern = theme.drumPattern;
        if (pattern && pattern.length > 0) {
          const dHit = pattern[this.musicBeat % pattern.length];
          if (dHit) {
            this.triggerDrum(dHit, t, (isBossTrack ? 1.2 : 1.0) * (theme.drumVol || 0.08));
          } else if (isBossTrack && this.musicBeat % 4 === 2) {
            this.triggerDrum('hihat', t, 0.06);
          }
        }

        this.musicBeat++;
      } catch (err) {}
    }, intervalMs);
  }

  playStageMusic(stageIndex = 1, isBoss = false) {
    if (!this.musicEnabled) return;
    this.init();
    this.stopMusic();

    const stageNum = Math.max(1, Math.min(10, parseInt(stageIndex, 10) || 1));
    this.lastStageIndex = stageNum;

    const STAGE_TRACKS = {
      1: 'defenders_deep',   // Beach City — bright, heroic boardwalk skirmish
      2: 'lapis_tower',      // Galaxy Warp — vast, drifting, cosmic Lydian
      3: 'stage_3',          // Kindergarten — hollow Phrygian marimba & eerie pauses
      4: 'stage_4',          // The Cluster — deep mantle sub-boom & Locrian pressure
      5: 'stage_5',          // Forge — industrial metallic anvil percussion & grit
      6: 'stage_6',          // Frozen North — sparse icy celesta & crisp frost
      7: 'stage_7',          // Space Zoo — floaty 3/4 serene starlight waltz
      8: 'stage_8',          // Homeworld shore — cold imperial military march
      9: 'stage_9',          // Trial / Off-Colors — frantic chromatic pursuit
      10: 'stage_10'         // Change Your Mind — epic multi-octave finale
    };
    const trackId = STAGE_TRACKS[stageNum] || 'defenders_deep';
    this.currentTrack = trackId;

    // Never allow the Main Menu launch intro track to override in-game per-episode music
    if (this.bgmOverrideManual && this.selectedBgm && this.selectedBgm !== 'auto' && this.selectedBgm !== 'intro_launch') {
      return this.playTrackById(this.selectedBgm, isBoss);
    }
    return this.playTrackById(trackId, isBoss);
  }

  playMusic(trackName) {
    if (typeof trackName === 'number') {
      return this.playStageMusic(trackName, false);
    }
    if (trackName === 'boss') {
      return this.playStageMusic(this.lastStageIndex || 1, true);
    }
    if (trackName === 'battle') {
      return this.playStageMusic(this.lastStageIndex || 1, false);
    }

    if (!this.musicEnabled) return;
    this.init();
    this.stopMusic();

    let targetTrack = (this.bgmOverrideManual && this.selectedBgm && this.selectedBgm !== 'auto') ? this.selectedBgm : null;
    if (!targetTrack) {
      if (trackName === 'menu' || trackName === 'intro_launch') {
        targetTrack = 'intro_launch';
      } else if (trackName === 'practice') {
        targetTrack = 'distant_shore';
      } else if (trackName === 'fusion') {
        targetTrack = 'opal_theme';
      } else {
        targetTrack = trackName || 'intro_launch';
      }
    }
    return this.playTrackById(targetTrack, false);
  }

  stopMusic(immediate = false) {
    const wasPlaying = !!this.musicInterval;
    if (this.musicInterval) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
    this._pendingFadeIn = 0;
    if (this.musicGainNode && this.ctx) {
      try {
        const t = this.ctx.currentTime;
        this.musicGainNode.gain.cancelScheduledValues(t);
        if (!immediate && wasPlaying) {
          this.musicGainNode.gain.setValueAtTime(this.musicGainNode.gain.value, t);
          this.musicGainNode.gain.linearRampToValueAtTime(0, t + 0.08);
        }
      } catch (e) {}
    }
  }

  isActivelyPlaying() {
    return !!(this.musicInterval && !this.isManuallyPaused && this.musicEnabled && this.ctx && this.ctx.state === 'running');
  }

  pauseMusic() {
    this.isManuallyPaused = true;
    this.stopMusic(false);
  }

  resumeMusic(trackId = null) {
    this.isManuallyPaused = false;
    if (!this.musicEnabled) {
      this.musicEnabled = true;
      SafeStorage.setItem('su_musicEnabled', 'true');
    }
    this.unlockFromGesture();
    const target = trackId || this.currentTrack || 'intro_launch';
    this.playTrackById(target, false);
  }
}

// ============================================================================
// 2. PARTICLE & HIT FX SYSTEM
// ============================================================================
