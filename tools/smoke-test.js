#!/usr/bin/env node
/**
 * Crystal Gems! — Automated Headless Gameplay & Asset Smoke Suite
 *
 * Fast (< 3s), zero-dependency Node.js QA harness that verifies:
 *  1. Zero ctx.shadowBlur calls across all src/modules/*.js (excluding comments)
 *  2. Asset integrity (57 hero sheets, 29 6-frame enemy sheets, 8 stage paintings)
 *  3. Foley audio integrity (FOLEY_SFX_B64 >= 14 samples, < 260 KB)
 *  4. Engine boot & 30-frame simulation in Practice, Story, Arcade, and 1v1 Versus
 *  5. 3-2-1-BOOM countdown contract across all 4 modes
 *  6. Hitstop decay, non-boss attack-token cap (<= 2), and enemy separation
 *  7. Pause / Resume preservation of displayMode === 'fullscreen'
 *
 *   node tools/smoke-test.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const MODULES_DIR = path.join(SRC, 'modules');

const tStart = Date.now();
let passed = 0;
let failed = 0;

function check(label, cond, detail = '') {
  if (cond) {
    passed++;
    console.log(`  PASS  ${label}${detail ? ` (${detail})` : ''}`);
  } else {
    failed++;
    console.error(`  FAIL  ${label}${detail ? ` — ${detail}` : ''}`);
  }
}

function stripJsComments(source) {
  let out = '';
  let i = 0;
  const n = source.length;
  let state = 'code'; // 'code' | 'sq' | 'dq' | 'tpl' | 'lc' | 'bc'
  while (i < n) {
    const ch = source[i];
    const next = i + 1 < n ? source[i + 1] : '';
    if (state === 'code') {
      if (ch === '/' && next === '/') {
        state = 'lc';
        i += 2;
        continue;
      }
      if (ch === '/' && next === '*') {
        state = 'bc';
        i += 2;
        continue;
      }
      if (ch === "'") state = 'sq';
      else if (ch === '"') state = 'dq';
      else if (ch === '`') state = 'tpl';
      out += ch;
      i++;
    } else if (state === 'lc') {
      if (ch === '\n') {
        out += '\n';
        state = 'code';
      }
      i++;
    } else if (state === 'bc') {
      if (ch === '*' && next === '/') {
        state = 'code';
        i += 2;
      } else {
        if (ch === '\n') out += '\n';
        i++;
      }
    } else {
      out += ch;
      if (ch === '\\') {
        if (i + 1 < n) {
          out += source[i + 1];
          i += 2;
          continue;
        }
      } else if (
        (state === 'sq' && ch === "'") ||
        (state === 'dq' && ch === '"') ||
        (state === 'tpl' && ch === '`')
      ) {
        state = 'code';
      }
      i++;
    }
  }
  return out;
}

function createMockBrowserEnv() {
  let fakeNowMs = 1000;
  let rafSeq = 0;
  let timerSeq = 0;
  const storageMap = new Map();
  const elCache = new Map();

  const noop = () => {};
  const mockCanvasCtx = {
    canvas: null,
    fillStyle: '#000000',
    strokeStyle: '#000000',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    font: '12px sans-serif',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    imageSmoothingEnabled: true,
    imageSmoothingQuality: 'high',
    save: noop,
    restore: noop,
    translate: noop,
    rotate: noop,
    scale: noop,
    transform: noop,
    setTransform: noop,
    clearRect: noop,
    fillRect: noop,
    strokeRect: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    quadraticCurveTo: noop,
    bezierCurveTo: noop,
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
    measureText: (txt) => ({ width: String(txt || '').length * 7 }),
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop })
  };

  let sharedParentEl = null;
  function makeElement(tag = 'div', id = '', isRootParent = false) {
    const classes = new Set();
    const el = {
      tagName: String(tag).toUpperCase(),
      id,
      width: 1280,
      height: 720,
      clientWidth: 1280,
      clientHeight: 720,
      offsetWidth: 1280,
      offsetHeight: 720,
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
      getContext: () => mockCanvasCtx,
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
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720, right: 1280, bottom: 720 }),
      focus: noop,
      blur: noop,
      click: noop,
      requestFullscreen: () => Promise.resolve()
    };
    return el;
  }

  const mainCanvas = makeElement('canvas', 'gameCanvas');
  mockCanvasCtx.canvas = mainCanvas;
  elCache.set('gameCanvas', mainCanvas);

  const mockDocument = {
    readyState: 'loading',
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
    navigator: { getGamepads: () => [], userAgent: 'node-smoke-test', vibrate: () => false },
    AudioContext: MockAudioContext,
    webkitAudioContext: MockAudioContext,
    Image: MockImage,
    Audio: MockAudio,
    Event: class Event { constructor(t) { this.type = t; } },
    ResizeObserver: class ResizeObserver { observe() {} disconnect() {} },
    atob: (s) => Buffer.from(s, 'base64').toString('binary'),
    btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
    innerWidth: 1280,
    innerHeight: 720,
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
    advanceNow(ms) {
      fakeNowMs += ms;
      return fakeNowMs;
    },
    getNow() {
      return fakeNowMs;
    }
  };
}

// ============================================================================
// 1. ZERO ctx.shadowBlur SCAN ACROSS src/modules/*.js
// ============================================================================
console.log('\n[1/7] Zero ctx.shadowBlur Scan');
const modFiles = fs.readdirSync(MODULES_DIR).filter((f) => f.endsWith('.js')).sort();
const shadowHits = [];
for (const file of modFiles) {
  const raw = fs.readFileSync(path.join(MODULES_DIR, file), 'utf8');
  const codeOnly = stripJsComments(raw);
  const lines = codeOnly.split('\n');
  for (let idx = 0; idx < lines.length; idx++) {
    if (/\bshadowBlur\b/.test(lines[idx])) {
      shadowHits.push(`${file}:${idx + 1}`);
    }
  }
}
check('Zero shadowBlur outside comments in src/modules/*.js', shadowHits.length === 0, shadowHits.join(', '));

// ============================================================================
// LOAD DATA & COMPILED GAME INTO SANDBOX
// ============================================================================
const env = createMockBrowserEnv();
const { sandbox } = env;

const dataFiles = [
  'sprites-data.js',
  'enemy-sprites-data.js',
  'stage-art-data.js',
  'game.js'
];
for (const df of dataFiles) {
  const fp = path.join(SRC, df);
  vm.runInContext(fs.readFileSync(fp, 'utf8'), sandbox, { filename: fp });
}

// ============================================================================
// 2. ASSET INTEGRITY
// ============================================================================
console.log('\n[2/7] Asset Integrity');
const heroBase = sandbox.HERO_SPRITES || sandbox.SPRITE_SHEETS || {};
const heroRun = sandbox.HERO_RUN_SHEETS || sandbox.SPRITE_RUN_SHEETS || {};
const heroSkills = sandbox.HERO_SKILLS_SHEETS || sandbox.SPRITE_SKILLS_SHEETS || {};
const countNonEmpty = (obj) => Object.values(obj || {}).filter((v) => typeof v === 'string' && v.length > 0).length;
const heroSheetCount = countNonEmpty(heroBase) + countNonEmpty(heroRun) + countNonEmpty(heroSkills);
check('57 hero sprite sheets present & non-empty', heroSheetCount === 57, `${heroSheetCount}/57`);

const enemyMeta = sandbox.ENEMY_SPRITE_META || {};
const enemySheets = sandbox.ENEMY_SPRITES || {};
const enemySheetCount = countNonEmpty(enemySheets);
check('29 enemy sprite sheets present & non-empty', enemySheetCount === 29, `${enemySheetCount}/29`);
check('ENEMY_SPRITE_META.cols === 6', enemyMeta.cols === 6, `cols=${enemyMeta.cols}`);

const stageArt = sandbox.STAGE_BACKDROP_ART || {};
const stageArtCount = countNonEmpty(stageArt);
check('8 stage backdrop paintings present & non-empty', stageArtCount === 8, `${stageArtCount}/8`);

// ============================================================================
// 3. FOLEY AUDIO INTEGRITY
// ============================================================================
console.log('\n[3/7] Foley Audio Integrity');
const foleyMap = vm.runInContext(
  '(typeof FOLEY_SFX_B64 !== "undefined" ? FOLEY_SFX_B64 : (window.FOLEY_SFX_B64 || null))',
  sandbox
);
const foleyKeys = foleyMap && typeof foleyMap === 'object' ? Object.keys(foleyMap) : [];
const foleyNonEmpty = foleyKeys.every((k) => typeof foleyMap[k] === 'string' && foleyMap[k].length > 0);
const foleyBytes = foleyKeys.reduce((sum, k) => sum + String(foleyMap[k] || '').length, 0);
check('FOLEY_SFX_B64 exists with >= 14 non-empty samples', !!foleyMap && foleyKeys.length >= 14 && foleyNonEmpty, `samples=${foleyKeys.length}`);
check('FOLEY_SFX_B64 total size < 260 KB', !!foleyMap && foleyBytes < 260 * 1024, `${(foleyBytes / 1024).toFixed(1)} KB`);

// ============================================================================
// 4. ENGINE BOOT & ALL 4 GAME MODES (30 FRAMES EACH)
// ============================================================================
console.log('\n[4/7] Engine Boot & 4 Game Modes');
let game = null;
let bootErr = null;
try {
  game = vm.runInContext('new StevenUniverseGame()', sandbox);
} catch (err) {
  bootErr = err;
}
check('StevenUniverseGame instantiates cleanly', !!game && !bootErr, bootErr ? bootErr.message : 'ok');

const modes = [
  { name: 'Practice', fn: () => game.startNewGame('practice') },
  { name: 'Story', fn: () => game.startNewGame('story', { skipIntroFlow: true }) },
  { name: 'Arcade', fn: () => game.startNewGame('arcade') },
  { name: '1v1 Versus', fn: () => game.startNewGame('versus') }
];

for (const m of modes) {
  let modeErr = null;
  try {
    m.fn();
    for (let f = 0; f < 30; f++) {
      env.advanceNow(16.67);
      game.update(1 / 60);
      game.render();
    }
  } catch (err) {
    modeErr = err;
  }
  check(`${m.name} boots & ticks 30 frames without exception`, !modeErr, modeErr ? modeErr.message : '30 frames OK');
}

// ============================================================================
// 5. 3-2-1-BOOM COUNTDOWN CONTRACT
// ============================================================================
console.log('\n[5/7] 3-2-1-BOOM Countdown Contract');
game.startNewGame('practice');
check('Practice starts with countdownActive === false', game.countdownActive === false, `countdownActive=${game.countdownActive}`);

game.startNewGame('story', { skipIntroFlow: true });
check('Story starts with countdownActive === false', game.countdownActive === false, `countdownActive=${game.countdownActive}`);

for (const cdMode of [
  { label: 'Arcade Wave 1', start: () => game.startNewGame('arcade') },
  { label: '1v1 Versus', start: () => game.startNewGame('versus') }
]) {
  cdMode.start();
  const startedActive = game.countdownActive === true;
  game.player.bufferInput('attack');
  game.update(1 / 60);
  const frozeBuffer = game.player.inputBuffer === null;
  for (let f = 0; f < 190; f++) {
    env.advanceNow(16.67);
    game.update(1 / 60);
  }
  const releasedAfter3s = game.countdownActive === false;
  check(`${cdMode.label} countdown starts active, freezes inputBuffer, releases after 3.1s`, startedActive && frozeBuffer && releasedAfter3s, `start=${startedActive}, froze=${frozeBuffer}, released=${releasedAfter3s}`);
}

// ============================================================================
// 6. HITSTOP & ENEMY SPACING / ATTACK TOKENS
// ============================================================================
console.log('\n[6/7] Hitstop, Attack Tokens & Enemy Spacing');
game.startNewGame('story', { skipIntroFlow: true });
game.triggerHitstop(0.05);
const hitstopArmed = game.hitstopTimer > 0;
game.lastTime = env.getNow();
for (let f = 0; f < 10; f++) {
  const now = env.advanceNow(16.67);
  game.gameLoop(now);
}
check('triggerHitstop(0.05) arms & decays cleanly back to <= 0', hitstopArmed && game.hitstopTimer <= 0, `armed=${hitstopArmed}, final=${game.hitstopTimer.toFixed(4)}`);

const em = vm.runInContext('new EnemyManager(600, 2600)', sandbox);
const fakeDiff = vm.runInContext('DIFFICULTY_CONFIG.medium', sandbox);
em.reset(1, fakeDiff, []);
const tokenProp = typeof em.maxAttackTokens === 'number' ? em.maxAttackTokens : em.maxAttackers;
for (let i = 0; i < 4; i++) {
  const en = em.spawnEnemy('centipeetle', 650 + i * 70, 600);
  en.spawnAnimTimer = 0;
  en.warpAnimTimer = 0;
  en.attackTimer = 99;
  en.hurtTimer = 0;
}
const mockPlayer = vm.runInContext('new PlayerHero(600, "p1", 2600)', sandbox);
mockPlayer.x = 600;
mockPlayer.y = 600;
em.update(0.016, mockPlayer, game.audio, game.particles, [], null, []);
const committedNonBoss = em.enemies.filter((e) => !e.isBoss && e.windup > 0).length;
check('EnemyManager enforces non-boss attack tokens <= 2', tokenProp <= 2 && committedNonBoss >= 1 && committedNonBoss <= 2, `cap=${tokenProp}, committed=${committedNonBoss}`);

// Verify attack tokens release cleanly after shocked interrupt AND other waiting enemies can acquire them (zero starvation)
const shockedSet = new Set();
for (const en of em.enemies) {
  if (en.windup > 0) {
    shockedSet.add(en);
    em.applyTypeStatus(en, 'electr', game.particles, 'shocked');
  }
}
const releasedImmediately = em.activeAttackTokens === 0 && [...shockedSet].every((e) => !e.hasAttackToken && e.aiState !== 'windup');
for (const en of em.enemies) {
  if (!shockedSet.has(en)) { en.x = 655; en.attackTimer = 99; }
}
em.update(0.016, mockPlayer, game.audio, game.particles, [], null, []);
const waitingTookOver = em.enemies.some((e) => !shockedSet.has(e) && e.windup > 0);
check('Shocked interrupt releases attack tokens cleanly (no starvation)', releasedImmediately && waitingTookOver, `released=${releasedImmediately}, takeover=${waitingTookOver}`);

// Verify foley decode & playback runs cleanly without exceptions
let foleyPlayOk = true;
try {
  game.audio.init();
  game.audio.decodeFoleyBuffers();
  game.audio.playSfx('hit');
  game.audio.playSfx('countdownBoom');
} catch (err) {
  foleyPlayOk = false;
}
check('Foley audio decode & playback runs cleanly', foleyPlayOk, 'init/decode/playSfx OK');

em.reset(1, fakeDiff, []);
const eA = em.spawnEnemy('blade_quartz', 800, 600);
const eB = em.spawnEnemy('blade_quartz', 802, 600);
eA.spawnAnimTimer = 0;
eB.spawnAnimTimer = 0;
eA.warpAnimTimer = 0;
eB.warpAnimTimer = 0;
const initialGap = Math.abs(eA.x - eB.x);
for (let f = 0; f < 20; f++) {
  em.update(1 / 60, mockPlayer, game.audio, game.particles, [], null, []);
}
const finalGap = Math.abs(eA.x - eB.x);
check('2 overlapping enemies separate apart when updated', finalGap > initialGap + 6, `gap ${initialGap.toFixed(1)} -> ${finalGap.toFixed(1)}`);

// ============================================================================
// 7. PAUSE / RESUME & FULLSCREEN STATE
// ============================================================================
console.log('\n[7/7] Pause / Resume & Fullscreen State');
game.applyDisplayMode('fullscreen', { persist: false, skipFullscreenRequest: true, skipWindowResize: true });
game.startNewGame('story', { skipIntroFlow: true });
game.pauseGame();
const pausedMode = game.displayMode;
const pausedState = game.state;
game.resumeGame();
const resumedMode = game.displayMode;
const resumedState = game.state;
check(
  'pauseGame() / resumeGame() preserves displayMode === fullscreen',
  pausedState === 'paused' && resumedState === 'playing' && pausedMode === 'fullscreen' && resumedMode === 'fullscreen',
  `paused=${pausedState}/${pausedMode}, resumed=${resumedState}/${resumedMode}`
);

const elapsedMs = Date.now() - tStart;
console.log(`\nSummary: ${passed} passed, ${failed} failed (${elapsedMs}ms)\n`);
process.exit(failed > 0 ? 1 : 0);
