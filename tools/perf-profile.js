#!/usr/bin/env node
/**
 * Crystal Gems! — Automated 1600x900 Performance Profiler & Draw-Call Benchmark
 *
 * Zero-dependency Node.js performance profiler & hot-spot benchmark that loads
 * src/sprites-data.js, src/enemy-sprites-data.js, src/stage-art-data.js, and
 * src/game.js into an instrumented 1600x900 Canvas2D/DOM/Audio sandbox and
 * measures 180 frames (3s) of heavy combat on Stage 10 (Homeworld Citadel, HIGH).
 *
 * Usage:
 *   node tools/perf-profile.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { performance: realPerf } = require('perf_hooks');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src');

const TOTAL_FRAMES = 180;
const P95_BUDGET_MS = 12.0;

// ============================================================================
// 1. INSTRUMENTED CANVAS2D PROXY & MOCK BROWSER ENVIRONMENT
// ============================================================================
const CATEGORY_MAP = {
  drawImage: 'drawImage',
  fill: 'fill/stroke/fillRect/strokeRect',
  stroke: 'fill/stroke/fillRect/strokeRect',
  fillRect: 'fill/stroke/fillRect/strokeRect',
  strokeRect: 'fill/stroke/fillRect/strokeRect',
  beginPath: 'beginPath/arc/ellipse',
  arc: 'beginPath/arc/ellipse',
  ellipse: 'beginPath/arc/ellipse',
  save: 'save/restore',
  restore: 'save/restore',
  createLinearGradient: 'createLinearGradient/createRadialGradient',
  createRadialGradient: 'createLinearGradient/createRadialGradient',
  fillText: 'fillText/strokeText',
  strokeText: 'fillText/strokeText',
  translate: 'transforms (translate/rotate/scale/setTransform/clip)',
  rotate: 'transforms (translate/rotate/scale/setTransform/clip)',
  scale: 'transforms (translate/rotate/scale/setTransform/clip)',
  transform: 'transforms (translate/rotate/scale/setTransform/clip)',
  setTransform: 'transforms (translate/rotate/scale/setTransform/clip)',
  resetTransform: 'transforms (translate/rotate/scale/setTransform/clip)',
  clip: 'transforms (translate/rotate/scale/setTransform/clip)',
  moveTo: 'pathOps (moveTo/lineTo/curveTo/closePath/rect)',
  lineTo: 'pathOps (moveTo/lineTo/curveTo/closePath/rect)',
  quadraticCurveTo: 'pathOps (moveTo/lineTo/curveTo/closePath/rect)',
  bezierCurveTo: 'pathOps (moveTo/lineTo/curveTo/closePath/rect)',
  arcTo: 'pathOps (moveTo/lineTo/curveTo/closePath/rect)',
  closePath: 'pathOps (moveTo/lineTo/curveTo/closePath/rect)',
  rect: 'pathOps (moveTo/lineTo/curveTo/closePath/rect)',
  roundRect: 'pathOps (moveTo/lineTo/curveTo/closePath/rect)',
  setLineDash: 'pathOps (moveTo/lineTo/curveTo/closePath/rect)'
};

function createEmptyFrameCounters() {
  return {
    totalCalls: 0,
    shadowBlurCalls: 0,
    shadowBlurNonZeroCalls: 0,
    categories: {
      'drawImage': 0,
      'fill/stroke/fillRect/strokeRect': 0,
      'beginPath/arc/ellipse': 0,
      'save/restore': 0,
      'createLinearGradient/createRadialGradient': 0,
      'fillText/strokeText': 0,
      'transforms (translate/rotate/scale/setTransform/clip)': 0,
      'pathOps (moveTo/lineTo/curveTo/closePath/rect)': 0,
      'other': 0
    },
    methods: Object.create(null)
  };
}

function createInstrumentedEnv() {
  let fakeNowMs = 1000;
  let rafSeq = 0;
  let timerSeq = 0;
  const storageMap = new Map();
  const elCache = new Map();

  let recording = false;
  let activeCounters = createEmptyFrameCounters();

  const noop = () => {};

  function createProxiedCtx(canvasEl) {
    const rawCtx = {
      canvas: canvasEl,
      fillStyle: '#000000',
      strokeStyle: '#000000',
      lineWidth: 1,
      lineCap: 'butt',
      lineJoin: 'miter',
      miterLimit: 10,
      globalAlpha: 1,
      globalCompositeOperation: 'source-over',
      font: '12px sans-serif',
      textAlign: 'left',
      textBaseline: 'alphabetic',
      imageSmoothingEnabled: true,
      imageSmoothingQuality: 'high',
      shadowBlur: 0,
      shadowColor: 'rgba(0,0,0,0)',
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      save: noop,
      restore: noop,
      translate: noop,
      rotate: noop,
      scale: noop,
      transform: noop,
      setTransform: noop,
      resetTransform: noop,
      clearRect: noop,
      fillRect: noop,
      strokeRect: noop,
      beginPath: noop,
      closePath: noop,
      moveTo: noop,
      lineTo: noop,
      quadraticCurveTo: noop,
      bezierCurveTo: noop,
      arcTo: noop,
      arc: noop,
      ellipse: noop,
      rect: noop,
      roundRect: noop,
      fill: noop,
      stroke: noop,
      clip: noop,
      drawImage: noop,
      fillText: noop,
      strokeText: noop,
      setLineDash: noop,
      getLineDash: () => [],
      measureText: (txt) => ({ width: String(txt || '').length * 7 }),
      createLinearGradient: () => ({ addColorStop: noop }),
      createRadialGradient: () => ({ addColorStop: noop }),
      createPattern: () => ({}),
      getImageData: (_x, _y, w, h) => ({
        width: w || 1,
        height: h || 1,
        data: new Uint8ClampedArray(Math.max(4, (w || 1) * (h || 1) * 4))
      }),
      putImageData: noop
    };

    const fnCache = new Map();

    return new Proxy(rawCtx, {
      get(target, prop) {
        const val = target[prop];
        if (typeof val === 'function') {
          let wrapped = fnCache.get(prop);
          if (!wrapped) {
            const propName = String(prop);
            const cat = CATEGORY_MAP[propName] || 'other';
            wrapped = function proxiedCanvasCall(...args) {
              if (recording) {
                activeCounters.totalCalls++;
                activeCounters.categories[cat] = (activeCounters.categories[cat] || 0) + 1;
                activeCounters.methods[propName] = (activeCounters.methods[propName] || 0) + 1;
              }
              return val.apply(target, args);
            };
            fnCache.set(prop, wrapped);
          }
          return wrapped;
        }
        return val;
      },
      set(target, prop, value) {
        if (prop === 'shadowBlur') {
          if (recording) {
            activeCounters.shadowBlurCalls++;
            if (Number(value) > 0) activeCounters.shadowBlurNonZeroCalls++;
          }
        }
        target[prop] = value;
        return true;
      }
    });
  }

  let sharedParentEl = null;
  function makeElement(tag = 'div', id = '', isRootParent = false) {
    const classes = new Set();
    let ctx2d = null;
    const el = {
      tagName: String(tag).toUpperCase(),
      id,
      width: 1280,
      height: 720,
      clientWidth: 1600,
      clientHeight: 900,
      offsetWidth: 1600,
      offsetHeight: 900,
      textContent: '',
      innerHTML: '',
      value: '',
      checked: false,
      disabled: false,
      selectedIndex: 0,
      options: [],
      children: [],
      dataset: {},
      get parentElement() {
        if (isRootParent) return null;
        if (!sharedParentEl) sharedParentEl = makeElement('div', '__mockParent', true);
        return sharedParentEl;
      },
      get parentNode() {
        return this.parentElement;
      },
      style: {
        display: '',
        imageRendering: 'auto',
        setProperty: noop,
        removeProperty: noop
      },
      classList: {
        add: (...a) => a.forEach((c) => classes.add(c)),
        remove: (...a) => a.forEach((c) => classes.delete(c)),
        toggle: (c, force) => {
          if (force === undefined) {
            if (classes.has(c)) classes.delete(c);
            else classes.add(c);
            return classes.has(c);
          }
          if (force) classes.add(c);
          else classes.delete(c);
          return !!force;
        },
        contains: (c) => classes.has(c)
      },
      getContext: (kind) => {
        if (kind && kind !== '2d') return null;
        if (!ctx2d) ctx2d = createProxiedCtx(el);
        return ctx2d;
      },
      addEventListener: noop,
      removeEventListener: noop,
      dispatchEvent: noop,
      appendChild: (c) => { el.children.push(c); return c; },
      removeChild: noop,
      insertBefore: (c) => { el.children.push(c); return c; },
      setAttribute: noop,
      getAttribute: () => null,
      querySelector: () => null,
      querySelectorAll: () => [],
      closest: () => null,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 1600, height: 900, right: 1600, bottom: 900 }),
      focus: noop,
      blur: noop,
      click: noop,
      requestFullscreen: () => Promise.resolve()
    };
    return el;
  }

  const mainCanvas = makeElement('canvas', 'gameCanvas');
  elCache.set('gameCanvas', mainCanvas);

  const mockDocument = {
    readyState: 'complete',
    hidden: false,
    fullscreenElement: null,
    activeElement: null,
    body: makeElement('body'),
    documentElement: makeElement('html'),
    getElementById(id) {
      if (!elCache.has(id)) elCache.set(id, makeElement('div', id));
      return elCache.get(id);
    },
    createElement(tag) {
      return makeElement(tag);
    },
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: noop,
    removeEventListener: noop,
    exitFullscreen: () => Promise.resolve()
  };

  function makeParam(val = 0) {
    return {
      value: val,
      setValueAtTime: noop,
      linearRampToValueAtTime: noop,
      exponentialRampToValueAtTime: noop,
      setTargetAtTime: noop
    };
  }

  class MockAudioContext {
    constructor() {
      this.state = 'running';
      this.sampleRate = 44100;
      this.currentTime = 0;
      this.destination = {};
      this.onstatechange = null;
    }
    resume() { return Promise.resolve(); }
    addEventListener() {}
    createGain() { return { gain: makeParam(1), connect: noop, disconnect: noop }; }
    createOscillator() { return { type: 'sine', frequency: makeParam(440), connect: noop, start: noop, stop: noop, disconnect: noop }; }
    createBiquadFilter() { return { type: 'lowpass', frequency: makeParam(1000), Q: makeParam(1), connect: noop }; }
    createBuffer(ch, len, sr) {
      return { numberOfChannels: ch, length: len, sampleRate: sr, getChannelData: () => new Float32Array(len) };
    }
    createBufferSource() {
      return { buffer: null, loop: false, playbackRate: makeParam(1), connect: noop, start: noop, stop: noop, disconnect: noop };
    }
    createDelay() { return { delayTime: makeParam(0), connect: noop }; }
    createDynamicsCompressor() {
      return { threshold: makeParam(0), knee: makeParam(0), ratio: makeParam(1), attack: makeParam(0), release: makeParam(0), connect: noop };
    }
    decodeAudioData(_buf, ok) {
      const decoded = { duration: 0.2, length: 8820, sampleRate: 44100, numberOfChannels: 1, getChannelData: () => new Float32Array(8820) };
      if (typeof ok === 'function') ok(decoded);
      return Promise.resolve(decoded);
    }
  }

  class MockImage {
    constructor() {
      this._src = '';
      this.complete = true;
      this.naturalWidth = 1536;
      this.naturalHeight = 544;
      this.width = 1536;
      this.height = 544;
    }
    set src(val) { this._src = val; }
    get src() { return this._src; }
  }

  class MockAudio {
    play() { return Promise.resolve(); }
    pause() {}
    cloneNode() { return new MockAudio(); }
  }

  const localStorage = {
    getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
    setItem: (k, v) => { storageMap.set(k, String(v)); },
    removeItem: (k) => { storageMap.delete(k); },
    clear: () => { storageMap.clear(); }
  };

  const sandbox = {
    Math,
    Date,
    Array,
    Object,
    String,
    Number,
    Boolean,
    Set,
    Map,
    WeakMap,
    WeakSet,
    RegExp,
    JSON,
    Promise,
    Error,
    TypeError,
    RangeError,
    Uint8Array,
    Uint8ClampedArray,
    Float32Array,
    ArrayBuffer,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    console,
    performance: { now: () => fakeNowMs },
    requestAnimationFrame: () => ++rafSeq,
    cancelAnimationFrame: noop,
    setTimeout: () => ++timerSeq,
    clearTimeout: noop,
    setInterval: () => ++timerSeq,
    clearInterval: noop,
    localStorage,
    document: mockDocument,
    navigator: { getGamepads: () => [], userAgent: 'node-perf-profile', vibrate: () => false },
    AudioContext: MockAudioContext,
    webkitAudioContext: MockAudioContext,
    Image: MockImage,
    Audio: MockAudio,
    Event: class Event { constructor(t) { this.type = t; } },
    ResizeObserver: class ResizeObserver { observe() {} disconnect() {} },
    atob: (s) => Buffer.from(s, 'base64').toString('binary'),
    btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
    innerWidth: 1600,
    innerHeight: 900,
    addEventListener: noop,
    removeEventListener: noop,
    resizeTo: noop,
    close: noop
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;

  vm.createContext(sandbox);

  return {
    sandbox,
    mainCanvas,
    advanceNow(ms) {
      fakeNowMs += ms;
      return fakeNowMs;
    },
    beginFrameCapture() {
      activeCounters = createEmptyFrameCounters();
      recording = true;
    },
    endFrameCapture() {
      recording = false;
      return activeCounters;
    }
  };
}

// ============================================================================
// 2. LOAD GAME DATA & ENGINE INTO SANDBOX
// ============================================================================
const env = createInstrumentedEnv();
const { sandbox } = env;

const dataFiles = [
  'sprites-data.js',
  'enemy-sprites-data.js',
  'stage-art-data.js',
  'game.js'
];

const tLoadStart = realPerf.now();
for (const df of dataFiles) {
  const fp = path.join(SRC, df);
  vm.runInContext(fs.readFileSync(fp, 'utf8'), sandbox, { filename: fp });
}
const loadMs = realPerf.now() - tLoadStart;

// ============================================================================
// 3. SETUP HEAVY COMBAT STRESS SCENARIO (1600x900, HIGH PRESET, STAGE 10)
// ============================================================================
const exceptions = [];
let game = null;
const triggeredEvents = {
  garnet: { U: false, K: false, L: false, V: false },
  lapis: { U: false, K: false, L: false, V: false }
};

try {
  game = vm.runInContext('new StevenUniverseGame()', sandbox);

  // Configure 1600x900 + HIGH graphics preset
  game.applyGraphicsPreset('high', { persist: false });
  game.applyResolution('1600x900', { persist: false, skipWindowResize: true });

  // Configure Garnet + Lapis Lazuli 1P Tag-Team (both perform K, L, U, V Ultimate)
  game.playerMode = '1p';
  game.selectedCharP1 = 'garnet';
  game.selectedChar = 'garnet';
  game.partnerChar1P = 'lapis';

  // Boot Arcade Mode on Stage 10 (Homeworld Citadel)
  game.startNewGame('arcade', { stage: 10 });

  // Skip 3-2-1-BOOM countdown immediately
  game.countdownActive = false;
  game.countdownTimer = 0;
  game._countdownBoomFlash = 0;
  if (typeof game._countdownOnComplete === 'function') {
    const cb = game._countdownOnComplete;
    game._countdownOnComplete = null;
    cb();
  }

  // Clear random wave queue & populate deterministic 1 Boss + 7 Canon Enemies inside viewport
  game.waveSpawnQueue = [];
  game.enemyManager.enemies = [];

  game.player.x = 640;
  game.player.y = game.groundY;
  game.player.facing = 1;
  game.cameraX = 0;
  game.camFocusX = 640;
  game.camFocusY = game.groundY - 88;

  const enemySpecs = [
    { type: 'boss_white_diamond', x: 980, y: null },
    { type: 'centipeetle', x: 430, y: null },
    { type: 'acid_centipeetle', x: 520, y: null },
    { type: 'snow_monster', x: 760, y: null },
    { type: 'robonoid_scout', x: 840, y: 240 },
    { type: 'destabilizer_soldier', x: 900, y: null },
    { type: 'cluster', x: 1050, y: null },
    { type: 'obsidian', x: 1120, y: null }
  ];

  for (const spec of enemySpecs) {
    const en = game.enemyManager.spawnEnemy(spec.type, spec.x, spec.y);
    if (en) {
      en.spawnAnimTimer = 0;
      en.warpAnimTimer = 0;
      en.hp = Math.max(en.hp || 100, 12000);
      en.maxHp = Math.max(en.maxHp || 100, 12000);
    }
  }

  // Run 1 unmeasured pre-render to populate lazy backdrop/gradient caches (like frame 0 on load)
  game.render();
} catch (err) {
  exceptions.push({ phase: 'setup', frame: -1, error: err });
}

// ============================================================================
// 4. RUN 180 FRAMES (3 SECONDS) OF HEAVY COMBAT & PROFILE PER-FRAME TIMINGS
// ============================================================================
const frameRecords = [];
const aggCategories = Object.create(null);
const aggMethods = Object.create(null);
let totalShadowBlurCalls = 0;
let totalShadowBlurNonZero = 0;
let totalCanvasCalls = 0;
let totalGradientAllocs = 0;
let maxGradientAllocsInFrame = 0;

function triggerHeroAction(action) {
  const p = game.player;
  if (!p) return;
  p.hitstunTimer = 0;
  p.isDodging = false;
  p.isSpinDashing = false;
  p.isShielding = false;
  p.attackPhase = 'idle';
  p.attackTimer = 0;
  p.actionTimer = 0;
  if (action === 'special') {
    p.specialCooldown = 0;
    game.keysP1.special = true;
    p.bufferInput('special', 0.11);
  } else if (action === 'skill') {
    p.skillCooldown = 0;
    game.keysP1.skill = true;
    p.bufferInput('skill', 0.11);
  } else if (action === 'attack') {
    p.attackCooldown = 0;
    game.keysP1.attack = true;
    p.bufferInput('attack', 0.11);
  }
}

function clearPulseInputs() {
  game.keysP1.attack = false;
  game.keysP1.special = false;
  game.keysP1.skill = false;
}

function spawnHeavyCombatVfx(frameIdx) {
  if (!game.particles) return;
  const px = game.player ? game.player.x : 640;
  const py = game.player ? game.player.y - 44 : 556;
  const charId = game.player ? game.player.activeChar : 'garnet';
  const col = charId === 'lapis' ? '#38bdf8' : '#ef4444';

  game.particles.addHitSpark(px + 90 + (frameIdx % 4) * 35, py - 10, col, 24, 0.25, charId);
  game.particles.addSparkle(px + 70, py - 24, '#ffffff', 12, 6.5);
  if (frameIdx % 30 === 0) {
    game.particles.addShockwaveRing(px + 120, py, 140, col, 3.6, charId);
    game.particles.addExplosion(px + 180, py - 10, col, 14);
  }
  if (game.projectiles.length < 6) {
    game.projectiles.push({
      x: px + 40,
      y: py,
      vx: 620,
      vy: 0,
      radius: 26,
      damage: 18,
      type: charId === 'lapis' ? 'hydroLance' : 'rocketGauntlet',
      color: col,
      ownerPlayerId: 'p1',
      life: 0.9
    });
  }
}

if (exceptions.length === 0) {
  for (let f = 0; f < TOTAL_FRAMES; f++) {
    clearPulseInputs();

    // Keep all 8 enemies active & alive throughout the 180-frame stress test
    for (const en of game.enemyManager.enemies) {
      if (en.isPoofed) en.isPoofed = false;
      if (en.hp < 4000) en.hp = 12000;
      if (en.x < 180 || en.x > 1220) en.x = 760;
    }

    // Keep hero near center of combat so all 8 enemies stay engaged inside viewport
    if (game.player) {
      if (game.player.x < 350 || game.player.x > 950) {
        game.player.x = 640;
      }
      game.player.facing = 1;
    }

    // Phase 1 (Frames 0..89): Garnet K, L, U, V Ultimate
    if (f === 0) {
      game.starPowerMeter = 100;
      game.fusionEnergy = 100;
      game.activatePinkOverdrive('p1');
      triggeredEvents.garnet.U = !!game.isOverdriveActive;
    } else if (f === 2) {
      triggerHeroAction('special'); // K
      triggeredEvents.garnet.K = true;
    } else if (f === 22) {
      triggerHeroAction('skill'); // L
      triggeredEvents.garnet.L = true;
    } else if (f === 45) {
      game.fusionEnergy = 100;
      game.triggerFusion(); // V Ultimate (Garnet)
      triggeredEvents.garnet.V = game.projectiles.some((pr) => pr.type === 'ultGarnetRocket');
    }

    // Phase 2 (Frames 90..179): Tag-swap to Lapis Lazuli & trigger K, L, U, V Ultimate
    if (f === 90) {
      game.tagSwapCooldown = 0;
      game.reserveHeartHp1P = Math.max(100, game.reserveHeartHp1P || 100);
      game.swapTagPartner();
      game.isOverdriveActive = false;
      game.overdriveTimer = 0;
      game.starPowerMeter = 100;
      game.fusionEnergy = 100;
      game.activatePinkOverdrive('p1'); // U (Lapis Surge)
      triggeredEvents.lapis.U = (game.player.activeChar === 'lapis' && !!game.isOverdriveActive);
    } else if (f === 92) {
      triggerHeroAction('special'); // K
      triggeredEvents.lapis.K = true;
    } else if (f === 112) {
      triggerHeroAction('skill'); // L
      triggeredEvents.lapis.L = true;
    } else if (f === 135) {
      game.fusionEnergy = 100;
      game.triggerFusion(); // V Ultimate (Lapis Lazuli)
      triggeredEvents.lapis.V = game.projectiles.some((pr) => pr.type === 'ultLapisTsunami');
    } else if (f % 15 === 6) {
      triggerHeroAction('attack'); // J basic attacks
    }

    if (f % 10 === 0) {
      spawnHeavyCombatVfx(f);
    }

    // Advance deterministic simulation clock (16.6667 ms) & capture Canvas2D calls
    env.advanceNow(1000 / 60);
    env.beginFrameCapture();

    let updateMs = 0;
    let renderMs = 0;
    try {
      const t0 = realPerf.now();
      game.update(1 / 60);
      const t1 = realPerf.now();
      game.render();
      const t2 = realPerf.now();
      updateMs = t1 - t0;
      renderMs = t2 - t1;
    } catch (err) {
      exceptions.push({ phase: 'frame', frame: f, error: err });
    }

    const cap = env.endFrameCapture();
    const totalMs = updateMs + renderMs;

    totalCanvasCalls += cap.totalCalls;
    totalShadowBlurCalls += cap.shadowBlurCalls;
    totalShadowBlurNonZero += cap.shadowBlurNonZeroCalls;
    const frameGrads = cap.categories['createLinearGradient/createRadialGradient'] || 0;
    totalGradientAllocs += frameGrads;
    if (frameGrads > maxGradientAllocsInFrame) maxGradientAllocsInFrame = frameGrads;

    for (const [cat, cnt] of Object.entries(cap.categories)) {
      aggCategories[cat] = (aggCategories[cat] || 0) + cnt;
    }
    for (const [meth, cnt] of Object.entries(cap.methods)) {
      aggMethods[meth] = (aggMethods[meth] || 0) + cnt;
    }

    frameRecords.push({
      frame: f,
      updateMs,
      renderMs,
      totalMs,
      calls: cap.totalCalls,
      gradients: frameGrads,
      shadowBlur: cap.shadowBlurCalls
    });
  }
}

// ============================================================================
// 5. COMPUTE STATISTICS & PRINT REPORT
// ============================================================================
function summarize(values) {
  if (!values.length) return { avg: 0, p95: 0, max: 0 };
  const sum = values.reduce((a, b) => a + b, 0);
  const sorted = [...values].sort((a, b) => a - b);
  const p95Idx = Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1);
  return {
    avg: sum / values.length,
    p95: sorted[p95Idx],
    max: sorted[sorted.length - 1]
  };
}

const updateStats = summarize(frameRecords.map((r) => r.updateMs));
const renderStats = summarize(frameRecords.map((r) => r.renderMs));
const totalStats = summarize(frameRecords.map((r) => r.totalMs));

const avgGradsPerFrame = frameRecords.length ? totalGradientAllocs / frameRecords.length : 0;
const avgCallsPerFrame = frameRecords.length ? totalCanvasCalls / frameRecords.length : 0;

const sortedCategories = Object.entries(aggCategories)
  .map(([name, total]) => ({ name, total, avg: frameRecords.length ? total / frameRecords.length : 0 }))
  .sort((a, b) => b.total - a.total);

const sortedMethods = Object.entries(aggMethods)
  .map(([name, total]) => ({ name, total, avg: frameRecords.length ? total / frameRecords.length : 0 }))
  .sort((a, b) => b.total - a.total);

const slowestFrames = [...frameRecords].sort((a, b) => b.totalMs - a.totalMs).slice(0, 5);

const padR = (s, n) => String(s).padEnd(n);
const padL = (s, n) => String(s).padStart(n);

console.log('========================================================================');
console.log('  CRYSTAL GEMS! — 1600x900 HEAVY-COMBAT PERFORMANCE PROFILER');
console.log('========================================================================');
console.log(`  Sandbox Boot / Load : ${loadMs.toFixed(1)} ms`);
console.log(`  Resolution / Preset : ${game ? `${game.canvas.width}x${game.canvas.height}` : 'N/A'} (scale=${game ? game.renderScale : 'N/A'}), quality=${game ? String(game.graphicsQuality).toUpperCase() : 'N/A'}`);
console.log(`  Scenario            : Arcade Stage ${game ? game.stageIndex : '?'} | ${game && game.enemyManager ? game.enemyManager.enemies.length : 0} active enemies (boss_white_diamond + 7 canon)`);
console.log(`  Hero Triggers       : Garnet [U:${triggeredEvents.garnet.U} K:${triggeredEvents.garnet.K} L:${triggeredEvents.garnet.L} V:${triggeredEvents.garnet.V}] | Lapis [U:${triggeredEvents.lapis.U} K:${triggeredEvents.lapis.K} L:${triggeredEvents.lapis.L} V:${triggeredEvents.lapis.V}]`);
console.log(`  Frames Profiled     : ${frameRecords.length} frames (3.0s @ 60Hz)`);
console.log('');

console.log('  [1] CPU FRAME TIMING (ms)');
console.log('  +-----------------+-----------+-----------+-----------+');
console.log('  | Phase           |    Avg ms |    p95 ms |    Max ms |');
console.log('  +-----------------+-----------+-----------+-----------+');
console.log(`  | update()        | ${padL(updateStats.avg.toFixed(3), 9)} | ${padL(updateStats.p95.toFixed(3), 9)} | ${padL(updateStats.max.toFixed(3), 9)} |`);
console.log(`  | render()        | ${padL(renderStats.avg.toFixed(3), 9)} | ${padL(renderStats.p95.toFixed(3), 9)} | ${padL(renderStats.max.toFixed(3), 9)} |`);
console.log(`  | TOTAL FRAME     | ${padL(totalStats.avg.toFixed(3), 9)} | ${padL(totalStats.p95.toFixed(3), 9)} | ${padL(totalStats.max.toFixed(3), 9)} |`);
console.log('  +-----------------+-----------+-----------+-----------+');
console.log('');

console.log(`  [2] CANVAS2D CALL CATEGORIES (avg ${avgCallsPerFrame.toFixed(1)} calls/frame, ${totalCanvasCalls} total)`);
console.log('  +-------------------------------------------------------+-------------+-------------+');
console.log('  | Category                                              |   Avg/Frame |   180F Total|');
console.log('  +-------------------------------------------------------+-------------+-------------+');
for (const c of sortedCategories) {
  console.log(`  | ${padR(c.name, 53)} | ${padL(c.avg.toFixed(1), 11)} | ${padL(c.total, 11)} |`);
}
console.log('  +-------------------------------------------------------+-------------+-------------+');
console.log('');

console.log('  [3] TOP 10 INDIVIDUAL CANVAS2D CALLS (Hot Spots)');
console.log('  +--------------------------------+-------------+-------------+');
console.log('  | Method                         |   Avg/Frame |   180F Total|');
console.log('  +--------------------------------+-------------+-------------+');
for (const m of sortedMethods.slice(0, 10)) {
  console.log(`  | ${padR(m.name, 30)} | ${padL(m.avg.toFixed(1), 11)} | ${padL(m.total, 11)} |`);
}
console.log('  +--------------------------------+-------------+-------------+');
console.log('');

console.log('  [4] BUDGET & INVARIANT CHECKS');
console.log(`  - Gradient Allocations / Frame : ${avgGradsPerFrame.toFixed(2)} avg (max ${maxGradientAllocsInFrame}/frame, ${totalGradientAllocs} total)`);
console.log(`  - Total shadowBlur Writes      : ${totalShadowBlurCalls} (non-zero: ${totalShadowBlurNonZero}) [MUST BE 0]`);
console.log(`  - Runtime Exceptions           : ${exceptions.length} [MUST BE 0]`);
console.log(`  - p95 Total CPU Frame Time     : ${totalStats.p95.toFixed(3)} ms [BUDGET < ${P95_BUDGET_MS.toFixed(1)} ms]`);

const passBudget = totalStats.p95 < P95_BUDGET_MS;
const passShadow = totalShadowBlurCalls === 0;
const passExceptions = exceptions.length === 0;
const allPassed = passBudget && passShadow && passExceptions;

console.log('');
if (allPassed) {
  console.log(`  RESULT: PASS (p95 ${totalStats.p95.toFixed(3)} ms < ${P95_BUDGET_MS.toFixed(1)} ms, shadowBlur=0, exceptions=0)`);
  console.log('========================================================================');
  process.exit(0);
} else {
  console.log('  RESULT: FAIL — Hot-spot diagnostics:');
  if (!passBudget) {
    console.log(`    * CPU budget exceeded: p95=${totalStats.p95.toFixed(3)} ms >= ${P95_BUDGET_MS.toFixed(1)} ms (avg update=${updateStats.avg.toFixed(3)} ms, avg render=${renderStats.avg.toFixed(3)} ms)`);
  }
  if (!passShadow) {
    console.log(`    * shadowBlur calls detected: ${totalShadowBlurCalls} total (${totalShadowBlurNonZero} non-zero)`);
  }
  if (!passExceptions) {
    console.log(`    * Exceptions thrown (${exceptions.length}):`);
    for (const ex of exceptions.slice(0, 5)) {
      console.log(`      - [${ex.phase} frame=${ex.frame}] ${ex.error && ex.error.stack ? ex.error.stack : ex.error}`);
    }
  }
  console.log('    * Top 3 Canvas2D categories:');
  for (const c of sortedCategories.slice(0, 3)) {
    console.log(`      - ${c.name}: ${c.avg.toFixed(1)}/frame (${c.total} total)`);
  }
  console.log('    * Slowest 5 frames:');
  for (const sf of slowestFrames) {
    console.log(`      - frame ${sf.frame}: total=${sf.totalMs.toFixed(3)} ms (update=${sf.updateMs.toFixed(3)} ms, render=${sf.renderMs.toFixed(3)} ms, calls=${sf.calls}, grads=${sf.gradients})`);
  }
  console.log('========================================================================');
  process.exit(1);
}
