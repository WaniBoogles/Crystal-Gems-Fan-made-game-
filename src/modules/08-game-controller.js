class StevenUniverseGame {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas ? this.canvas.getContext('2d', { alpha: false }) : null;
    if (this.ctx) {
      this.ctx.imageSmoothingEnabled = true;
      this.ctx.imageSmoothingQuality = 'high';
    }
    this.audio = new GemAudioEngine();
    this.particles = new ParticleSystem();
    const cw = (this.canvas && typeof this.canvas.width === 'number' && !isNaN(this.canvas.width) && this.canvas.width > 0) ? this.canvas.width : 1280;
    const ch = (this.canvas && typeof this.canvas.height === 'number' && !isNaN(this.canvas.height) && this.canvas.height > 0) ? this.canvas.height : 720;
    this.groundY = ch - 120;
    this.stageWidth = 2600; // Wide stage arena!
    this.cameraX = 0;
    this.cameraZoom = 1.0;
    this.zoomImpulse = 0;
    this.zoomImpulseTimer = 0;
    this.camFocusX = cw / 2;
    this.camFocusY = this.groundY - 70;
    this.zoomFocusX = null;
    this.zoomFocusY = null;
    this.shakeDirX = 0;
    this.shakeDirY = 0;
    this.combatBadgeText = '';
    this.combatBadgeColor = '#fde047';
    this.combatBadgeTimer = 0;
    this.ultCutin = null;
    this.surgeCutin = null;
    this.practiceTrials = null;
    this._ultCutinPortraitCache = {};
    this.environment = new EnvironmentRenderer(cw, ch, this.stageWidth);

    this.playerMode = SafeStorage.getItem('su_playerMode') || '1p';
    this.selectedCharP1 = SafeStorage.getItem('su_selectedChar') || 'steven';
    this.selectedCharP2 = SafeStorage.getItem('su_selectedCharP2') || 'garnet';
    this.selectedChar = this.selectedCharP1;
    this.tempSelectedChar = this.selectedChar;
    this.charSelectActiveTab = 'p1';

    this.player = new PlayerHero(this.groundY, 'p1', this.stageWidth);
    this.player.gameRef = this;
    this.player2 = null;
    this.enemyManager = new EnemyManager(this.groundY, this.stageWidth);
    this.enemyManager.diffMult = 1.0;
    this.enemyManager.onComboHit = (dmg) => this.registerComboHit(dmg);
    this.enemyManager.gameRef = this;
    this.hitstopTimer = 0;
    this.hitShake = 0;
    this.player2AttackCooldown = 0;
    this.player2SpecialCooldown = 0;
    this.player2SkillCooldown = 0;

    this.projectiles = [];
    this.pickups = [];

    this.state = 'title';
    this.gameMode = 'story';
    this.stageIndex = 1;
    this.maxStages = 10;
    this.isTransitioning = false;

    this.difficulty = SafeStorage.getItem('su_difficulty') || 'medium';
    // Story cutscenes (dialogue between waves). OFF = pure arcade run.
    this.storyMode = (SafeStorage.getItem('su_storyMode') || 'true') !== 'false';
    this.tempDifficulty = this.difficulty;

    const diffCfg = DIFFICULTY_CONFIG[this.difficulty] || DIFFICULTY_CONFIG.medium;
    this.enemyManager.diffMult = diffCfg.enemyHpMultiplier || 1.0;
    this.maxHearts = diffCfg.hearts;
    this.initPlayerHeartPools();
    this.score = 0;
    this.bubbledGemsCount = 0;

    // Pause/Hitstop-Safe Scheduled Events, Gamepad Edge Tracking, 1P Tag-Team, Arcade Boons & 1v1 Versus
    this.scheduledEvents = [];
    this._gpPrev = { p1: {}, p2: {}, hadPads: false };
    const savedPartner1P = SafeStorage.getItem('su_partnerChar1P');
    if (savedPartner1P === 'none') {
      this.partnerChar1P = null;
    } else if (savedPartner1P && typeof GUARDIAN_DATA !== 'undefined' && GUARDIAN_DATA[savedPartner1P] && savedPartner1P !== this.selectedCharP1) {
      this.partnerChar1P = savedPartner1P;
    } else {
      this.partnerChar1P = null; // Default to clean 1P Solo (players can opt into Tag Partner in Character Select)
    }
    this.tagSwapCooldown = 0;
    this.reserveHeartHp1P = 0;
    this.reserveMaxHeartHp1P = 0;
    this.reserveHearts1P = 0;
    this.reserveOverdrive1P = 0;
    this.emergencyTagUsed = false;
    this.arcadeBoons = {};
    this.selectedArcadeBoonId = null;
    this.versusRoundsP1 = 0;
    this.versusRoundsP2 = 0;
    this.versusRoundNum = 1;
    this.versusTimer = 99;
    this.versusRoundOver = false;
    this.countdownActive = false;
    this.countdownTimer = 0;
    this._countdownLastInt = 0;
    this._countdownOnComplete = null;
    this._countdownBoomFlash = 0;

    this.starPowerMeter = 0;
    this.isOverdriveActive = false;
    this.overdriveTimer = 0;

    this.starPowerMeterP2 = 0;
    this.isOverdriveActiveP2 = false;
    this.overdriveTimerP2 = 0;

    this.overdriveDuration = 12.0;

    // Kinetic Combo Tracker
    this.comboHits = 0;
    this.comboDamage = 0;
    this.comboTimer = 0;

    this.highScore = parseInt(SafeStorage.getItem('su_highScore') || '0', 10) || 0;
    this.savedBubbles = safeJsonParse(SafeStorage.getItem('su_bubbledGems'), []);

    // Canonical Gem Fusion Attributes (Tag-Team Hyper Attack)
    this.fusionEnergy = 0;
    this.isFused = false;
    this.fusionTimer = 0;
    this.fusionMaxDuration = 12.0;
    this.isHyperAttack = false;
    this.hyperAttackTimer = 0;
    this.hyperAttackFired = false;
    // Freebuff fusion tuning: overcharge, pair power and variable duration (matched with 12s Overdrive)
    this.hyperAttackDuration = 12.0;
    this.activeFusionNukeMult = 1.0;
    this.activeFusionHeal = 1;
    this.synergyBuffTimer = 0;

    // 2-Player Co-Op Fusion Synergy Attributes
    this.lastAttackTimeP1 = 0;
    this.lastAttackTimeP2 = 0;
    this.lastDualStrikeTime = 0;
    this.p1HarmonyReadyTime = 0;
    this.p2HarmonyReadyTime = 0;

    // Robust Delta-Time Wave Controller Attributes (Immune to Pause & Idling)
    this.waveIndex = 0;
    this.waveSpawnQueue = [];
    this.waveClearTimer = 0;
    this.isWaitingForWaveClear = false;
    this.isBossSpawning = false;
    this.bossSpawnTimer = 0;
    this.gameOverTimerActive = false;

    // Concept UI, Arcade Endless Rush, Story Cutscenes, Lore Puzzles & Resolution
    this.selectedEntryMode = 'story';
    this.arcadeMapStage = parseInt(SafeStorage.getItem('su_arcadeMapStage'), 10) || 1;
    this.arcadeWave = 1;
    this.arcadeWavePending = false;
    this.arcadeBossEvery = 3;
    this.cutsceneActive = false;
    this.cutsceneData = null;
    this.cutsceneIndex = 0;
    this.cutsceneOnDone = null;
    this.puzzleActive = false;
    this.puzzleState = null;
    this.creditsActive = false;
    this.creditsSpeed = 1;
    this.resolutionPreset = SafeStorage.getItem('su_resolutionPreset') || 'auto';
    const savedDMode = SafeStorage.getItem('su_displayMode');
    this.displayMode = ['windowed', 'borderless', 'fullscreen'].includes(savedDMode) ? savedDMode : 'fullscreen';
    this._pendingFullscreenRestore = false;
    this.logicalWidth = 1280;
    this.logicalHeight = 720;
    this.renderScale = 1.0;
    this.currentFps = 60;
    this.showPerfHud = false;
    this._perfUpdateMs = 0;
    this._perfRenderMs = 0;
    this._perfFps = 60;
    this._perfParticleCount = 0;
    this._perfEnemyCount = 0;
    const savedGfx = SafeStorage.getItem('su_graphicsQuality');
    this.graphicsQuality = ['low', 'medium', 'high'].includes(savedGfx) ? savedGfx : 'high';
    const savedFps = parseInt(SafeStorage.getItem('su_targetFps') || '0', 10);
    this.targetFps = [0, 30, 60, 120].includes(savedFps) ? savedFps : 0;
    this.fastPerfMode = this.graphicsQuality === 'low';
    this.gfxShadowMult = this.graphicsQuality === 'low' ? 0 : (this.graphicsQuality === 'medium' ? 0.5 : 1.0);
    this._lastRenderedFrameTime = 0;
    this.showDamageNumbers = SafeStorage.getItem('su_showDamageNumbers') !== '0';
    this.isWaitingForStageExit = false;
    this.stageExitTimer = 0;
    this.stageExitPulse = 0;

    if (this.particles && typeof this.particles.addDamageText === 'function' && !this.particles._suDmgWrapped) {
      const origAddDamageText = this.particles.addDamageText.bind(this.particles);
      this.particles._suDmgWrapped = true;
      this.particles.addDamageText = (x, y, text, isCrit = false, color = '#ffffff') => {
        const str = String(text ?? '').trim();
        const isNum = /^[-+]?\d+[!]?(\s*(HP|DMG|HEARTS?))?$/i.test(str);
        if (isNum && this.showDamageNumbers === false) return;
        return origAddDamageText(x, y, text, isCrit, color);
      };
    }

    this.keysP1 = {
      left: false, right: false, up: false, jump: false,
      down: false, shield: false,
      attack: false, special: false, skill: false, dodge: false, bubble: false
    };
    this.keysP2 = {
      left: false, right: false, up: false, jump: false,
      down: false, shield: false,
      attack: false, special: false, skill: false, dodge: false, bubble: false
    };
    this.keys = this.keysP1;

    this.lastTime = performance.now();
    this.initEventListeners();
    this.initInteractiveHoverPhysics();
    this.applyGraphicsPreset(this.graphicsQuality, { persist: false });
    this.setTargetFps(this.targetFps, { persist: false });
    this.applyDisplayMode(this.displayMode, { persist: false, skipFullscreenRequest: true, skipWindowResize: true });
    this.applyResolution(this.resolutionPreset, { persist: false, skipWindowResize: true });
    this.updateLobbyGuardian();
    this.updateLobbyDifficulty();
    this.updateHUD();
    this.updateActionBar();
    this.updateFusionHUD();
    this.initLobbySlideshow();
    this.syncCharGridIcons();

    // Automatic Main Menu Music Autoplay & Front-Page Jukebox
    const updateLobbyMusicButton = (isPlaying) => {
      const btn = document.getElementById('btnLobbyPlayMusic');
      const icon = document.getElementById('lobbyMusicPlayIcon');
      const txt = document.getElementById('lobbyMusicPlayText');
      if (btn) {
        if (isPlaying) {
          btn.classList.add('playing');
          if (icon) icon.textContent = '⏸';
          if (txt) txt.textContent = 'PAUSE';
        } else {
          btn.classList.remove('playing');
          if (icon) icon.textContent = '▶';
          if (txt) txt.textContent = 'PLAY';
        }
      }
    };
    this.updateLobbyMusicButton = updateLobbyMusicButton;

    const getLobbyTrack = () => (
      this.audio.bgmOverrideManual && this.audio.selectedBgm && this.audio.selectedBgm !== 'auto'
        ? this.audio.selectedBgm
        : 'intro_launch'
    );

    // Arm the intro launch theme right away (even while suspended, scheduler awaits 'running')
    this.audio.playMusic('menu');

    let hasAudioUnlocked = false;
    const unlockEvents = ['pointerdown', 'mousedown', 'touchstart', 'keydown', 'click'];
    let lastHoverResumeMs = 0;
    this._lobbyPlayDownArmed = null;

    const cleanupUnlockListeners = () => {
      if (!hasAudioUnlocked) {
        hasAudioUnlocked = true;
        unlockEvents.forEach(evt => {
          window.removeEventListener(evt, unlockMenuAudio, true);
          if (typeof document !== 'undefined') document.removeEventListener(evt, unlockMenuAudio, true);
        });
        window.removeEventListener('mousemove', onHoverResume, true);
        window.removeEventListener('wheel', unlockMenuAudio, true);
      }
      const promptEl = document.getElementById('audioUnlockPrompt');
      if (promptEl) promptEl.style.display = 'none';
    };

    const syncRunningLobbyAudio = () => {
      if (!this.audio.isManuallyPaused) {
        if (this.state === 'title' && !this.audio.musicInterval) {
          this.audio.playTrackById(getLobbyTrack(), false);
        }
        updateLobbyMusicButton(true);
      }
      cleanupUnlockListeners();
    };
    this.audio.onRunningHook = syncRunningLobbyAudio;

    const onContextUnlocked = () => {
      this.audio.onAudioRunning();
      syncRunningLobbyAudio();
    };

    // Snapshot intent before capture-phase unlock wakes up AudioContext on Play/Pause clicks
    const armPlayButtonIntent = (evt) => {
      const tgt = evt && evt.target;
      const playBtn = tgt && (tgt.id === 'btnLobbyPlayMusic' ? tgt : (typeof tgt.closest === 'function' ? tgt.closest('#btnLobbyPlayMusic') : null));
      if (playBtn) {
        this._lobbyPlayDownArmed = this.audio.isActivelyPlaying() ? 'pause' : 'play';
      }
    };
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('pointerdown', armPlayButtonIntent, { capture: true, passive: true });
      window.addEventListener('mousedown', armPlayButtonIntent, { capture: true, passive: true });
      window.addEventListener('touchstart', armPlayButtonIntent, { capture: true, passive: true });
    }

    const unlockMenuAudio = (evt) => {
      armPlayButtonIntent(evt);
      // Must unlock & trigger silent buffer synchronously inside user-gesture stack
      const runningNow = this.audio.unlockFromGesture();
      if (runningNow) {
        onContextUnlocked();
      } else if (this.audio.ctx && this.audio.ctx.state === 'suspended') {
        this.audio.ctx.resume().then(() => {
          if (this.audio.ctx && this.audio.ctx.state === 'running') onContextUnlocked();
        }).catch(() => {});
      }
    };

    const onHoverResume = () => {
      if (!this.audio.ctx || this.audio.ctx.state === 'running' || this.audio.isManuallyPaused) return;
      const now = Date.now();
      if (now - lastHoverResumeMs < 250) return;
      lastHoverResumeMs = now;
      this.audio.ctx.resume().then(() => {
        if (this.audio.ctx && this.audio.ctx.state === 'running') onContextUnlocked();
      }).catch(() => {});
    };

    const tryAutoPlay = () => {
      this.audio.init();
      const promptEl = document.getElementById('audioUnlockPrompt');
      if (promptEl) promptEl.style.display = 'none';
      if (this.audio.ctx && this.audio.ctx.state === 'running') {
        onContextUnlocked();
      } else if (this.audio.ctx && this.audio.ctx.state === 'suspended') {
        updateLobbyMusicButton(false);
        this.audio.ctx.resume().then(() => {
          if (this.audio.ctx && this.audio.ctx.state === 'running') onContextUnlocked();
        }).catch(() => {});
      }
    };

    // Immediate boot attempt + capture-phase first-gesture unlock across the whole page
    tryAutoPlay();
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('DOMContentLoaded', tryAutoPlay, { once: true });
      window.addEventListener('load', tryAutoPlay, { once: true });
      window.addEventListener('pageshow', tryAutoPlay);
      unlockEvents.forEach(evt => {
        window.addEventListener(evt, unlockMenuAudio, { capture: true, passive: true });
        if (typeof document !== 'undefined') {
          document.addEventListener(evt, unlockMenuAudio, { capture: true, passive: true });
        }
      });
      window.addEventListener('mousemove', onHoverResume, { capture: true, passive: true });
      window.addEventListener('wheel', unlockMenuAudio, { capture: true, passive: true });
    }

    const ensureLobbyMusic = () => {
      if (this.state !== 'title' || this.audio.isManuallyPaused) return;
      if (!this.audio.ctx || this.audio.ctx.state !== 'running') return;
      if (!this.audio.musicInterval) {
        this.audio.playTrackById(getLobbyTrack(), false);
      }
      updateLobbyMusicButton(true);
    };
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('focus', tryAutoPlay, { passive: true });
    }
    setTimeout(tryAutoPlay, 50);
    setTimeout(tryAutoPlay, 300);
    setTimeout(ensureLobbyMusic, 800);
    setTimeout(ensureLobbyMusic, 2400);

    // Polling auto-resume interval during first 10 seconds of boot
    let autoAttempts = 0;
    const autoResumeTimer = setInterval(() => {
      autoAttempts++;
      if (this.audio.ctx && this.audio.ctx.state === 'running') {
        onContextUnlocked();
        clearInterval(autoResumeTimer);
      } else {
        tryAutoPlay();
      }
      if (autoAttempts > 40) clearInterval(autoResumeTimer);
    }, 250);

    // Strict mobile detection: Only enable touch controls on actual phones/tablets (Android / Xiaomi / iOS)
    this.isRealMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (window.innerWidth <= 950 && 'ontouchstart' in window);
    const touchBox = document.getElementById('touchControls');
    if (touchBox) {
      touchBox.style.display = 'none'; // Keep hidden on title screen until game starts
      if (this.isRealMobile) {
        document.body.classList.add('mobile-device');
        const mobileFooter = document.querySelector('.title-footer-mobile');
        const pcFooter = document.querySelector('.title-footer-pc');
        if (mobileFooter) mobileFooter.style.display = 'block';
        if (pcFooter) pcFooter.style.display = 'none';
        const pcBar = document.getElementById('actionBarsContainer') || document.getElementById('actionBar');
        if (pcBar) pcBar.style.display = 'none';
      } else {
        document.body.classList.remove('mobile-device');
      }
    }

    this.initStartupSplash();
  }

  initStartupSplash() {
    const splash = document.getElementById('startupSplash');
    const titleScreen = document.getElementById('titleScreen');
    if (!splash) {
      this.splashActive = false;
      this._splashGuardUntil = 0;
      return;
    }

    this.splashActive = true;
    this._splashFadingOut = false;
    this._splashTimers = [];
    this._splashGuardUntil = 0;
    if (titleScreen) {
      titleScreen.classList.remove('splash-reveal');
      titleScreen.classList.add('splash-pending');
    }

    const cleanupSkipListeners = () => {
      if (this._onSplashSkipKey && typeof window !== 'undefined') {
        window.removeEventListener('keydown', this._onSplashSkipKey, true);
      }
      if (this._onSplashSkipPointer && typeof window !== 'undefined') {
        window.removeEventListener('pointerdown', this._onSplashSkipPointer, true);
      }
      if (this._onSplashSwallowClick && typeof window !== 'undefined') {
        window.removeEventListener('click', this._onSplashSwallowClick, true);
        window.removeEventListener('mousedown', this._onSplashSwallowClick, true);
      }
      this._onSplashSkipKey = null;
      this._onSplashSkipPointer = null;
      this._onSplashSwallowClick = null;
    };

    const finishSplash = () => {
      this.splashActive = false;
      cleanupSkipListeners();
      splash.classList.add('splash-done');
      splash.style.display = 'none';
      if (titleScreen) {
        titleScreen.classList.remove('splash-pending');
      }
      if (typeof fitGameToViewport === 'function') fitGameToViewport();
    };

    const beginFadeOut = () => {
      if (this._splashFadingOut) return;
      this._splashFadingOut = true;
      this._splashGuardUntil = Date.now() + 180;
      this._splashTimers.forEach(t => clearTimeout(t));
      this._splashTimers = [];

      splash.classList.remove('phase-in');
      splash.classList.add('phase-text-out');
      splash.classList.add('phase-fade-out');
      if (titleScreen) {
        titleScreen.classList.remove('splash-pending');
      }
      if (typeof fitGameToViewport === 'function') fitGameToViewport();

      const tDone = setTimeout(() => {
        finishSplash();
      }, 520);
      this._splashTimers.push(tDone);
    };

    this.skipStartupSplash = () => {
      if (!this.splashActive) return;
      beginFadeOut();
    };
    this.finishStartupSplashImmediate = () => {
      this._splashFadingOut = true;
      this._splashGuardUntil = 0;
      this._splashTimers.forEach(t => clearTimeout(t));
      this._splashTimers = [];
      finishSplash();
      if (titleScreen) titleScreen.classList.remove('splash-reveal');
    };

    this._onSplashSkipKey = (e) => {
      if (!this.splashActive) return;
      try { this.audio.unlockFromGesture(); } catch (err) {}
      if (e && e.preventDefault) e.preventDefault();
      if (e && e.stopPropagation) e.stopPropagation();
      if (e && e.stopImmediatePropagation) e.stopImmediatePropagation();
      beginFadeOut();
    };
    this._onSplashSkipPointer = (e) => {
      if (!this.splashActive) return;
      try { this.audio.unlockFromGesture(); } catch (err) {}
      if (e && e.preventDefault) e.preventDefault();
      if (e && e.stopPropagation) e.stopPropagation();
      if (e && e.stopImmediatePropagation) e.stopImmediatePropagation();
      beginFadeOut();
    };
    this._onSplashSwallowClick = (e) => {
      if (this.splashActive || Date.now() < (this._splashGuardUntil || 0)) {
        if (e && e.preventDefault) e.preventDefault();
        if (e && e.stopPropagation) e.stopPropagation();
        if (e && e.stopImmediatePropagation) e.stopImmediatePropagation();
      }
    };

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('keydown', this._onSplashSkipKey, true);
      window.addEventListener('pointerdown', this._onSplashSkipPointer, true);
      window.addEventListener('click', this._onSplashSwallowClick, true);
      window.addEventListener('mousedown', this._onSplashSwallowClick, true);
    }

    // Pre-fit viewport before fade so Main Menu never resizes/jumps during startup
    if (typeof fitGameToViewport === 'function') fitGameToViewport();
    // Smooth startup splash: fades in immediately -> holds 1.7s -> fades seamlessly into ready Main Menu
    splash.classList.add('phase-in');
    const tHold = setTimeout(() => {
      beginFadeOut();
    }, 1700);
    this._splashTimers.push(tHold);
  }

  getHeartPoolSpec(hero) {
    const stats = (hero && typeof hero.getCombatStats === 'function')
      ? hero.getCombatStats()
      : getHeroCombatStats('steven');
    // Combine lore HP & Defense so tankier gems (e.g. Peridot, Bismuth, Rose, Jasper, Fusions)
    // hold substantially more life per Spinel Heart and drain slowly before blacking out.
    const perHeartHp = Math.max(100, Math.round((stats.hp || 130) * (1 + (stats.defense || 30) / 90)));
    return {
      perHeartHp,
      maxHp: Math.max(1, (this.maxHearts || 5) * perHeartHp),
      defense: stats.defense || 30
    };
  }

  initPlayerHeartPools() {
    const p1Spec = this.getHeartPoolSpec(this.player);
    this.perHeartHpP1 = p1Spec.perHeartHp;
    this.maxHeartHpP1 = p1Spec.maxHp;
    this.heartHpP1 = p1Spec.maxHp;
    this.currentHearts = this.maxHearts;

    const p2Spec = this.getHeartPoolSpec(this.player2 || this.player);
    this.perHeartHpP2 = p2Spec.perHeartHp;
    this.maxHeartHpP2 = p2Spec.maxHp;
    this.heartHpP2 = p2Spec.maxHp;
    this.currentHeartsP2 = this.maxHearts;
  }

  syncHeartPoolCounts() {
    const p1Spec = this.getHeartPoolSpec(this.player);
    this.perHeartHpP1 = p1Spec.perHeartHp;
    this.maxHeartHpP1 = p1Spec.maxHp;
    if (typeof this.heartHpP1 !== 'number' || Number.isNaN(this.heartHpP1)) {
      this.heartHpP1 = (this.currentHearts ?? this.maxHearts) * p1Spec.perHeartHp;
    }
    this.heartHpP1 = Math.max(0, Math.min(this.maxHeartHpP1, this.heartHpP1));
    this.currentHearts = this.heartHpP1 <= 0 ? 0 : Math.min(this.maxHearts, Math.ceil(this.heartHpP1 / p1Spec.perHeartHp));

    if (this.player2) {
      const p2Spec = this.getHeartPoolSpec(this.player2);
      this.perHeartHpP2 = p2Spec.perHeartHp;
      this.maxHeartHpP2 = p2Spec.maxHp;
      if (typeof this.heartHpP2 !== 'number' || Number.isNaN(this.heartHpP2)) {
        this.heartHpP2 = (this.currentHeartsP2 ?? this.maxHearts) * p2Spec.perHeartHp;
      }
      this.heartHpP2 = Math.max(0, Math.min(this.maxHeartHpP2, this.heartHpP2));
      this.currentHeartsP2 = this.heartHpP2 <= 0 ? 0 : Math.min(this.maxHearts, Math.ceil(this.heartHpP2 / p2Spec.perHeartHp));
    }
  }

  healPlayerHearts(isP2, heartAmount = 1) {
    const hero = isP2 ? this.player2 : this.player;
    const spec = this.getHeartPoolSpec(hero);
    if (isP2) {
      this.perHeartHpP2 = spec.perHeartHp;
      this.maxHeartHpP2 = spec.maxHp;
      let cur = (typeof this.heartHpP2 === 'number') ? this.heartHpP2 : (this.currentHeartsP2 * spec.perHeartHp);
      const extCount = this.currentHeartsP2 ?? this.maxHearts;
      if (Math.ceil(cur / spec.perHeartHp) !== extCount) cur = extCount * spec.perHeartHp;
      this.heartHpP2 = Math.min(spec.maxHp, cur + Math.round(heartAmount * spec.perHeartHp));
      this.currentHeartsP2 = this.heartHpP2 <= 0 ? 0 : Math.min(this.maxHearts, Math.ceil(this.heartHpP2 / spec.perHeartHp));
    } else {
      this.perHeartHpP1 = spec.perHeartHp;
      this.maxHeartHpP1 = spec.maxHp;
      let cur = (typeof this.heartHpP1 === 'number') ? this.heartHpP1 : (this.currentHearts * spec.perHeartHp);
      const extCount = this.currentHearts ?? this.maxHearts;
      if (Math.ceil(cur / spec.perHeartHp) !== extCount) cur = extCount * spec.perHeartHp;
      this.heartHpP1 = Math.min(spec.maxHp, cur + Math.round(heartAmount * spec.perHeartHp));
      this.currentHearts = this.heartHpP1 <= 0 ? 0 : Math.min(this.maxHearts, Math.ceil(this.heartHpP1 / spec.perHeartHp));
    }
  }

  damagePlayerHearts(hero, rawHeartUnits = 1, explicitHpLoss = null) {
    const isP2 = !!(hero && hero.playerId === 'p2');
    const spec = this.getHeartPoolSpec(hero);
    const hpLoss = (typeof explicitHpLoss === 'number' && explicitHpLoss > 0)
      ? explicitHpLoss
      : Math.max(14, Math.round((rawHeartUnits * 95) * (100 / (100 + spec.defense))));
    if (isP2) {
      this.perHeartHpP2 = spec.perHeartHp;
      this.maxHeartHpP2 = spec.maxHp;
      let cur = (typeof this.heartHpP2 === 'number') ? this.heartHpP2 : (this.currentHeartsP2 * spec.perHeartHp);
      const extCount = this.currentHeartsP2 ?? this.maxHearts;
      if (Math.ceil(cur / spec.perHeartHp) !== extCount) cur = extCount * spec.perHeartHp;
      this.heartHpP2 = Math.max(0, cur - hpLoss);
      this.currentHeartsP2 = this.heartHpP2 <= 0 ? 0 : Math.min(this.maxHearts, Math.ceil(this.heartHpP2 / spec.perHeartHp));
      return this.currentHeartsP2;
    } else {
      this.perHeartHpP1 = spec.perHeartHp;
      this.maxHeartHpP1 = spec.maxHp;
      let cur = (typeof this.heartHpP1 === 'number') ? this.heartHpP1 : (this.currentHearts * spec.perHeartHp);
      const extCount = this.currentHearts ?? this.maxHearts;
      if (Math.ceil(cur / spec.perHeartHp) !== extCount) cur = extCount * spec.perHeartHp;
      this.heartHpP1 = Math.max(0, cur - hpLoss);
      this.currentHearts = this.heartHpP1 <= 0 ? 0 : Math.min(this.maxHearts, Math.ceil(this.heartHpP1 / spec.perHeartHp));
      return this.currentHearts;
    }
  }

  renderSpinelHearts(container, isP2) {
    if (!container) return;
    const count = isP2 ? this.currentHeartsP2 : this.currentHearts;
    const hpPool = isP2 ? this.heartHpP2 : this.heartHpP1;
    const perHeart = (isP2 ? this.perHeartHpP2 : this.perHeartHpP1) || 150;
    const activeIdx = count - 1;
    const partialLife = (count > 0 && typeof hpPool === 'number')
      ? Math.max(0.08, Math.min(1, (hpPool - activeIdx * perHeart) / perHeart))
      : 1;

    if (container.children.length !== this.maxHearts) {
      container.innerHTML = '';
      for (let i = 0; i < this.maxHearts; i++) {
        const heart = document.createElement('span');
        heart.className = 'hud-heart empty';
        container.appendChild(heart);
      }
    }

    for (let i = 0; i < this.maxHearts; i++) {
      const child = container.children[i];
      let targetClass = 'hud-heart empty';
      let lifeVar = '';
      if (i < count) {
        if (i === activeIdx && partialLife < 0.96) {
          targetClass = 'hud-heart filled draining';
          lifeVar = partialLife.toFixed(2);
        } else {
          targetClass = 'hud-heart filled';
        }
      }
      if (child.className !== targetClass) {
        child.className = targetClass;
      }
      if (child._heartLife !== lifeVar) {
        child._heartLife = lifeVar;
        if (child.style) {
          if (typeof child.style.setProperty === 'function') {
            if (lifeVar) child.style.setProperty('--heart-life', lifeVar);
            else if (typeof child.style.removeProperty === 'function') child.style.removeProperty('--heart-life');
          } else {
            child.style['--heart-life'] = lifeVar;
          }
        }
      }
      if (child.textContent !== '') child.textContent = '';
    }
  }

  updateLobbyGuardian() {
    const dataP1 = GUARDIAN_DATA[this.selectedCharP1] || GUARDIAN_DATA.steven;
    const avatarEl = document.getElementById('lobbyGuardianAvatar');
    const nameEl = document.getElementById('lobbyGuardianName');
    const descEl = document.getElementById('lobbyGuardianDesc');
    const badgeEl = document.querySelector('.lobby-guardian-badge');
    const modeBtnText = document.getElementById('btnPlayerModeText');
    const typesContainer = document.getElementById('lobbyGuardianTypes');

    if (modeBtnText) {
      modeBtnText.textContent = this.playerMode === '2p' ? 'Mode: Co-Op (2P)' : 'Mode: Solo (1P)';
    }

    if (this.playerMode === '2p') {
      const dataP2 = GUARDIAN_DATA[this.selectedCharP2] || GUARDIAN_DATA.garnet;
      if (avatarEl) avatarEl.innerHTML = `${getGuardianSvg(this.selectedCharP1, 32)}${getGuardianSvg(this.selectedCharP2, 32)}`;
      if (nameEl) nameEl.textContent = `P1: ${dataP1.name} • P2: ${dataP2.name}`;
      if (descEl) descEl.textContent = `P1 (${dataP1.name}): WASD + F/G/H/R • P2 (${dataP2.name}): Arrows + J/K/L/O`;
      if (badgeEl) badgeEl.textContent = 'ACTIVE GUARDIANS (P1 & P2) · CLICK TO SWITCH';

      if (typesContainer) {
        const p1Badges = (dataP1.types || []).map(t => `<span class="gem-type-badge type-${t.toLowerCase()}">${t}</span>`).join('');
        const p2Badges = (dataP2.types || []).map(t => `<span class="gem-type-badge type-${t.toLowerCase()}">${t}</span>`).join('');
        typesContainer.innerHTML = `<span style="font-size: 10px; color: #94a3b8; font-weight: 700; margin-right: 4px;">P1:</span>${p1Badges}<span style="font-size: 10px; color: #94a3b8; font-weight: 700; margin-left: 8px; margin-right: 4px;">P2:</span>${p2Badges}`;
      }
    } else {
      if (avatarEl) avatarEl.innerHTML = getGuardianSvg(this.selectedCharP1, 46);
      if (nameEl) nameEl.textContent = dataP1.name;
      if (descEl) descEl.textContent = dataP1.desc;
      if (badgeEl) badgeEl.textContent = 'ACTIVE GUARDIAN · CLICK TO SWITCH';

      if (typesContainer) {
        typesContainer.innerHTML = (dataP1.types || []).map(t => `<span class="gem-type-badge type-${t.toLowerCase()}">${t}</span>`).join('');
      }
    }

    const fusionEl = document.getElementById('lobbyGuardianFusion');
    const fusionText = document.getElementById('lobbyGuardianFusionText');
    if (fusionEl && fusionText) {
      if (this.playerMode === '2p') {
        fusionEl.style.display = 'flex';
        const f = getCanonFusion(this.selectedCharP1, this.selectedCharP2);
        if (f) {
          fusionEl.className = 'lobby-guardian-fusion compatible';
          fusionText.innerHTML = `<b>Fusion:</b> ${f.name} (Ready in battle)`;
        } else {
          fusionEl.className = 'lobby-guardian-fusion incompatible';
          fusionText.innerHTML = `<b>Independent Duo</b> (No canon fusion)`;
        }
      } else {
        fusionEl.style.display = 'none';
      }
    }
  }

  updateLobbyDifficulty() {
    const diff = DIFFICULTY_CONFIG[this.difficulty] || DIFFICULTY_CONFIG.medium;
    const cleanDiffName = (diff.name || 'Medium').replace(/^[^\w\s]+\s*/, '');
    const pill = document.getElementById('lobbyDifficultyPill');
    if (pill) {
      pill.textContent = cleanDiffName;
      pill.style.background = diff.pillColor;
    }
    const btnText = document.getElementById('btnDiffLevelText');
    if (btnText) {
      btnText.textContent = `Difficulty: ${cleanDiffName}`;
    }
  }

  openDifficultyScreen() {
    const screen = document.getElementById('difficultyScreen');
    if (!screen) return;
    this.syncDifficultyPanel();
    screen.style.display = 'flex';
    this.audio.playSfx('menuTap');
  }

  closeDifficultyScreen() {
    const screen = document.getElementById('difficultyScreen');
    if (screen) screen.style.display = 'none';
  }

  setDifficulty(key) {
    if (!DIFFICULTY_CONFIG[key]) return;
    this.difficulty = key;
    SafeStorage.setItem('su_difficulty', key);
    const cfg = DIFFICULTY_CONFIG[key];
    this.enemyManager.diffMult = cfg.enemyHpMultiplier || 1.0;
    this.updateLobbyDifficulty();
    this.syncDifficultyPanel();
    this.audio.playSfx('menuTap');
  }

  syncDifficultyPanel() {
    document.querySelectorAll('.diff-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.diff === this.difficulty);
    });
  }

  cycleDifficulty() {
    const diffs = DIFFICULTY_ORDER;
    const idx = diffs.indexOf(this.difficulty);
    this.difficulty = diffs[(idx + 1) % diffs.length];
    SafeStorage.setItem('su_difficulty', this.difficulty);
    const diffCfg = DIFFICULTY_CONFIG[this.difficulty] || DIFFICULTY_CONFIG.medium;
    this.enemyManager.diffMult = diffCfg.enemyHpMult || 1.0;
    this.maxHearts = diffCfg.hearts;
    this.initPlayerHeartPools();
    this.updateLobbyDifficulty();
    this.audio.playSfx('cookie');
  }

  togglePlayerMode() {
    this.playerMode = this.playerMode === '1p' ? '2p' : '1p';
    SafeStorage.setItem('su_playerMode', this.playerMode);

    // Strict 1-Player Fusion Reset: If toggled to 1P, immediately defuse and revert player hero!
    if (this.playerMode === '1p') {
      this.isFused = false;
      this.isHyperAttack = false;
      this.hyperAttackTimer = 0;
      this.hyperAttackFired = false;
      this.fusionTimer = 0;
      this.fusionEnergy = 0;
      if (this.player) {
        this.player.isFusion = false;
        this.player.fusionKey = null;
        this.player.fusionData = null;
        this.player.isMergedInFusion = false;
        this.player.hasSynergyBuff = false;
        this.player.switchCharacter(this.selectedCharP1);
      }
      this.player2 = null;
      this.updateFusionHUD();
    }

    this.updateLobbyGuardian();
    this.audio.playSfx('switch');
  }

  updateCharPreview(charId) {
    const data = GUARDIAN_DATA[charId] || GUARDIAN_DATA.steven;
    const iconEl = document.getElementById('paneIcon');
    const nameEl = document.getElementById('paneName');
    const titleEl = document.getElementById('paneTitle');
    const loreEl = document.getElementById('paneLore');
    const jEl = document.getElementById('paneJ');
    const kEl = document.getElementById('paneK');
    const lEl = document.getElementById('paneL');
    const paneTypes = document.getElementById('paneTypes');

    if (iconEl) iconEl.innerHTML = getGuardianSvg(charId, 72);
    if (nameEl) nameEl.textContent = data.name;
    if (titleEl) titleEl.textContent = data.title;
    if (loreEl) loreEl.textContent = data.lore;
    if (jEl) jEl.textContent = data.j.desc;
    if (kEl) kEl.textContent = data.k.desc;
    if (lEl) lEl.textContent = data.l.desc;

    const passive = (typeof HERO_PASSIVES !== 'undefined' && HERO_PASSIVES[charId]) || null;
    const comboProf = (typeof HERO_COMBO_PROFILES !== 'undefined' && HERO_COMBO_PROFILES[charId]) || null;
    const roleEl = document.getElementById('paneRoleBadge');
    const healEl = document.getElementById('paneHealBadge');
    const pTitle = document.getElementById('panePassiveTitle');
    const pStyle = document.getElementById('paneStylePill');
    const pDesc = document.getElementById('panePassiveDesc');
    const pTip = document.getElementById('panePassiveTip');
    const kLbl = document.getElementById('paneKLabel');
    const jLbl = document.getElementById('paneJLabel');
    const lLbl = document.getElementById('paneLLabel');

    if (jLbl) jLbl.textContent = `[J] ${data.j.name}:`;
    if (kLbl) kLbl.textContent = `[K] ${data.k.name}${passive && passive.kTag ? ` (${passive.kTag})` : ''}:`;
    if (lLbl) lLbl.textContent = `[L] ${data.l.name}:`;

    // Populate [U] Surge / Overdrive & Solo-Only [V] Ultimate rows inside .char-pane-powers
    const powersBox = document.querySelector('#charPreviewPane .char-pane-powers');
    if (powersBox) {
      let surgeRow = document.getElementById('previewSurgeRow');
      if (!surgeRow) {
        surgeRow = document.createElement('div');
        surgeRow.id = 'previewSurgeRow';
        surgeRow.className = 'power-tag';
        surgeRow.innerHTML = `<b id="paneULabel" style="color:#fde047;">[U] Surge:</b> <span id="paneU"></span>`;
        powersBox.appendChild(surgeRow);
      }
      let ultRow = document.getElementById('previewUltRow');
      if (!ultRow) {
        ultRow = document.createElement('div');
        ultRow.id = 'previewUltRow';
        ultRow.className = 'power-tag';
        ultRow.innerHTML = `<b id="paneVLabel" style="color:#f472b6;">[V] Solo Ultimate:</b> <span id="paneV"></span>`;
        powersBox.appendChild(ultRow);
      }

      const surgeMap = {
        steven:   '+85% Speed, 2× Attack Power, 3× Faster Cooldowns & Pink Diamond Aura',
        garnet:   '+85% Speed, 2× Gauntlet Impact, 3× Faster Cooldowns & Electric Future Vision',
        amethyst: '+85% Speed, 2× Whip/Spin Power, 3× Faster Cooldowns & Quartz Overdrive',
        pearl:    '+85% Speed, 2× Precision Crit Power, 3× Faster Cooldowns & Prism Surge',
        bismuth:  '+85% Speed, 2× Molten Forge Power, 3× Faster Cooldowns & Superheated Armor',
        peridot:  '+85% Speed, 2× Ferrokinesis Power, 3× Faster Cooldowns & Orbital Lock-On',
        lapis:    '+85% Speed, 2× Hydro-Beam Power, 3× Faster Cooldowns & Tidal Surge',
        rose:     '+85% Speed, 2× Sword & Petal Power, 3× Faster Cooldowns & Radiant Aura',
        connie:   '+85% Speed, 2× Blade Combo Power, 3× Faster Cooldowns & Fencer Flow',
        jasper:   '+85% Speed, 2× Comet Charge Power, 3× Faster Cooldowns & Unstoppable Quartz'
      };
      const uLbl = document.getElementById('paneULabel');
      const uSpan = document.getElementById('paneU');
      if (uLbl) uLbl.textContent = '[U] Gem Surge:';
      if (uSpan) uSpan.textContent = surgeMap[charId] || '+85% Speed, 2× Attack Power, 3× Faster Cooldowns & Gem Aura';

      const is2PCoop = (this.playerMode === '2p' && this.selectedEntryMode !== 'versus');
      const hasPartner = !is2PCoop && this.selectedEntryMode !== 'versus' && !!(this.partnerChar1P && this.partnerChar1P !== this.selectedCharP1);
      const isSolo = !hasPartner && !is2PCoop;

      if (isSolo) {
        const ult = (typeof SOLO_ULTIMATES !== 'undefined' && SOLO_ULTIMATES[charId]) ? SOLO_ULTIMATES[charId] : null;
        const ultStyleDesc = {
          dome:    'Pink Diamond dome shockwave & ally heal',
          rockets: 'Twin Rocket Gauntlet meteor barrage',
          cyclone: 'High-speed Quartz spin-dash tornado',
          spears:  'Multi-lane holographic Prism Spear volley',
          forge:   'Seismic molten anvil shockwave slam',
          metal:   'Magnetic storm of flying metal shards',
          tsunami: 'Massive ocean wave sweep across the arena',
          petals:  'Sanctuary rose-petal burst & major heal',
          slashes: 'Rapid crescent sword-beam tempest',
          comet:   'Full-stage armored Quartz comet crash'
        };
        const vLbl = document.getElementById('paneVLabel');
        const vSpan = document.getElementById('paneV');
        if (ult) {
          const healBit = ult.heal > 0 ? ` · +${ult.heal} Heart Heal` : '';
          if (vLbl) {
            vLbl.textContent = `[V] ${ult.name} (Solo):`;
            vLbl.style.color = ult.color || '#f472b6';
          }
          if (vSpan) {
            vSpan.textContent = `${ult.dmg} DMG — ${ultStyleDesc[ult.style] || 'Ultimate Gem Burst'}${healBit}`;
          }
        } else {
          if (vLbl) vLbl.textContent = '[V] Solo Ultimate:';
          if (vSpan) vSpan.textContent = 'Unleash a devastating solo Gem Ultimate when Sync hits 100%';
        }
        ultRow.style.display = '';
      } else {
        // Tag Partner or 2P Co-Op active: [V] triggers Tag Fusion / Sync instead of Solo Ultimate
        ultRow.style.display = 'none';
      }
    }

    if (passive) {
      if (roleEl) roleEl.textContent = passive.role || 'Guardian';
      if (healEl) healEl.style.display = 'none';
      if (pTitle) pTitle.textContent = `PASSIVE — ${passive.name}`;
      if (pStyle) pStyle.textContent = comboProf ? comboProf.label : 'Combo Chain';
      if (pDesc) pDesc.textContent = passive.desc;
      if (pTip) pTip.textContent = `How to use: ${passive.howToUse || passive.desc}`;
    }

    if (paneTypes) {
      paneTypes.innerHTML = (data.types || []).map(t => `<span class="gem-type-badge type-${t.toLowerCase()}">${t}</span>`).join('');
    }

    // Single unified stat readout (clean bar + exact value, zero duplicate stat rows!)
    const statsEl = document.getElementById('paneStats');
    if (statsEl && typeof getHeroCombatStats === 'function') {
      const s = getHeroCombatStats(charId, null, false);
      const statCell = (lbl, val, max, col) => {
        const pct = Math.max(10, Math.min(100, Math.round((val / max) * 100)));
        return `<div class="clean-stat"><div class="clean-stat-head"><span>${lbl}</span><strong>${val}</strong></div>` +
          `<div class="clean-stat-track"><div class="clean-stat-fill" style="width:${pct}%;background:${col};"></div></div></div>`;
      };
      statsEl.innerHTML =
        statCell('HP', s.hp, 185, '#4ade80') +
        statCell('ATK', s.attack, 60, '#fb7185') +
        statCell('DEF', s.defense, 60, '#38bdf8') +
        statCell('MAG', s.magic, 62, '#c084fc');
    }

    const fList = document.getElementById('fusionPreviewList');
    const fBadge = document.querySelector('#charFusionPreview .fusion-preview-badge');
    if (fList) {
      fList.innerHTML = '';
      const is2PCoop = (this.playerMode === '2p' && this.selectedEntryMode !== 'versus');
      const hasPartner = !is2PCoop && this.selectedEntryMode !== 'versus' && !!(this.partnerChar1P && this.partnerChar1P !== this.selectedCharP1);
      const activePairPartner = is2PCoop
        ? (charId === this.selectedCharP1 ? this.selectedCharP2 : this.selectedCharP1)
        : (hasPartner ? (charId === this.selectedCharP1 ? this.partnerChar1P : this.selectedCharP1) : null);

      if (fBadge) {
        fBadge.textContent = (hasPartner || is2PCoop) ? 'TAG SYNC [V]' : 'FUSIONS';
      }
      if (hasPartner || is2PCoop) {
        const pairFusion = (typeof getFusionForPair === 'function' && activePairPartner)
          ? getFusionForPair(charId, activePairPartner)
          : null;
        const pName = GUARDIAN_DATA[activePairPartner]?.name || activePairPartner || 'Partner';
        const tagChip = document.createElement('span');
        tagChip.className = 'fusion-chip';
        tagChip.style.borderColor = '#f472b6';
        tagChip.style.background = 'rgba(244, 114, 182, 0.18)';
        if (pairFusion) {
          tagChip.innerHTML = `<b>[V] ${pairFusion.name}</b> (+${pName}) · ${pairFusion.weapon}`;
        } else {
          tagChip.innerHTML = `<b>[V] Gem Harmony Tag Sync</b> (+${pName}) · +25% Speed &amp; Attack`;
        }
        fList.appendChild(tagChip);
      }

      const partners = getCompatibleFusionPartners(charId);
      if (partners.length > 0) {
        for (const p of partners) {
          if ((hasPartner || is2PCoop) && p.partnerId === activePairPartner) continue;
          const chip = document.createElement('span');
          chip.className = 'fusion-chip';
          const partnerName = GUARDIAN_DATA[p.partnerId]?.name || p.partnerId;
          chip.innerHTML = `<b>${p.fusion.name}</b> (+${partnerName}) • ${p.fusion.weapon}`;
          fList.appendChild(chip);
        }
      } else if (!hasPartner && !is2PCoop) {
        const chip = document.createElement('span');
        chip.className = 'fusion-chip none';
        chip.textContent = 'Independent Gem — No canon show fusion';
        fList.appendChild(chip);
      }
    }
  }

  // ==========================================================
  // CINEMATIC LIVING LOBBY SLIDESHOW
  // ==========================================================
  initLobbySlideshow() {
    this.lobbySlideIndex = 0;
    this.lobbySlideshowTimer = null;
    this.initLobbyMotes();
    this.startLobbySlideshow();
  }

  initLobbyMotes() {
    try {
      const container = document.getElementById('lobbyAmbientMotes');
      if (!container || (container.children && container.children.length > 0)) return;
      const colors = ['#ffd700', '#ff6097', '#38bdf8', '#c084fc', '#fef08a', '#a7f3d0'];
      for (let i = 0; i < 22; i++) {
        const mote = document.createElement('div');
        mote.className = 'lobby-mote';
        const size = Math.floor(3 + Math.random() * 4);
        mote.style.width = `${size}px`;
        mote.style.height = `${size}px`;
        mote.style.left = `${Math.random() * 100}%`;
        const dur = (7 + Math.random() * 8).toFixed(1);
        const delay = (Math.random() * 7).toFixed(1);
        mote.style.animationDuration = `${dur}s`;
        mote.style.animationDelay = `${delay}s`;
        const col = colors[i % colors.length];
        mote.style.background = col;
        mote.style.boxShadow = `0 0 10px ${col}, 0 0 18px ${col}`;
        mote.style.opacity = (0.4 + Math.random() * 0.4).toFixed(2);
        container.appendChild(mote);
      }
    } catch (e) {}
  }

  startLobbySlideshow() {
    this.stopLobbySlideshow();
    try {
      const slides = document.querySelectorAll('.lobby-slide');
      if (!slides || slides.length === 0) return;

      slides.forEach((s, idx) => {
        if (idx === this.lobbySlideIndex) {
          s.classList.add('active');
        } else {
          s.classList.remove('active');
        }
      });

      this.lobbySlideshowTimer = setInterval(() => {
        const allSlides = document.querySelectorAll('.lobby-slide');
        if (!allSlides || allSlides.length === 0) return;
        this.lobbySlideIndex = (this.lobbySlideIndex + 1) % allSlides.length;

        allSlides.forEach((slide, idx) => {
          if (idx === this.lobbySlideIndex) {
            slide.classList.add('active');
          } else {
            slide.classList.remove('active');
          }
        });
      }, 7500);
    } catch (e) {}
  }

  stopLobbySlideshow() {
    if (this.lobbySlideshowTimer) {
      clearInterval(this.lobbySlideshowTimer);
      this.lobbySlideshowTimer = null;
    }
  }

  start() {
    requestAnimationFrame((t) => this.gameLoop(t));
  }

  // Stamp every freshly-spawned player projectile with the element of the move that
  // fired it, plus that move's same-type attack bonus. Runs the frame the shot appears.
  tagPlayerProjectiles(owner) {
    if (!owner || !owner.getMoveType) return;
    const slotElement = owner.getMoveType(owner.attackType);
    for (const p of this.projectiles) {
      if (!p) continue;
      if (typeof p.type === 'string' && p.type.startsWith('enemy')) continue;
      if (!p.ownerPlayerId) p.ownerPlayerId = owner.playerId || 'p1';
      if (p.elementType) continue;
      const el = p.moveType || PROJECTILE_TYPE_ELEMENTS[p.type] || slotElement;
      p.elementType = el;
      p.stabMult = (el === 'break' || el === 'pierce') ? 1.1 : 1.0;
    }
  }

  scheduleGameEvent(delaySec, fn) {
    if (typeof fn !== 'function') return;
    if (!this.scheduledEvents) this.scheduledEvents = [];
    this.scheduledEvents.push({ delay: Math.max(0, delaySec || 0), fn });
  }

  registerComboHit(dmg) {
    this.comboHits++;
    this.comboDamage += dmg;
    this.comboTimer = 1.8;
    this.addFusionSync(2 + Math.min(8, this.comboHits * 0.5));

    const cDisp = document.getElementById('comboDisplay');
    const cHits = document.getElementById('comboHits');
    const cDmg = document.getElementById('comboDmg');
    if (cDisp && cHits && cDmg) {
      cHits.textContent = `${this.comboHits} HIT${this.comboHits > 1 ? 'S' : ''}!`;
      cDmg.textContent = `${this.comboDamage} DAMAGE`;
      cDisp.style.display = 'flex';
      cDisp.classList.remove('active');
      void cDisp.offsetWidth;
      cDisp.classList.add('active');
    }
  }

  triggerHitstop(durationSec = 0.04, shake = 3.5, dirX = 0, dirY = 0) {
    // Allow heavier finishers/crits to override light hits without accumulating infinitely (clamped 0..0.09s)
    const clampedDur = Math.max(0, Math.min(0.09, Number(durationSec) || 0));
    this.hitstopTimer = Math.max(this.hitstopTimer || 0, clampedDur);
    if (shake > 0) {
      this.hitShake = Math.max(this.hitShake || 0, Math.min(5.0, shake));
    }
    if (dirX || dirY) {
      this.shakeDirX = Math.max(-8, Math.min(8, (this.shakeDirX || 0) * 0.35 + dirX * 0.72));
      this.shakeDirY = Math.max(-5, Math.min(5, (this.shakeDirY || 0) * 0.35 + dirY * 0.72));
    }
  }

  triggerCameraZoom(delta = 0.06, duration = 0.26, focusX = null, focusY = null) {
    const clamped = Math.max(-0.08, Math.min(0.25, delta));
    if (Math.abs(clamped) >= Math.abs(this.zoomImpulse || 0) || (this.zoomImpulseTimer || 0) <= 0.05) {
      this.zoomImpulse = clamped;
      this.zoomImpulseTimer = Math.max(this.zoomImpulseTimer || 0, Math.min(0.85, duration));
      if (typeof focusX === 'number' && !isNaN(focusX)) this.zoomFocusX = focusX;
      if (typeof focusY === 'number' && !isNaN(focusY)) this.zoomFocusY = focusY;
    }
  }

  triggerUltimateCutin(hero, title, primaryColor, accentColor) {
    if (!hero) return;
    this.surgeCutin = null;
    const charId = hero.isFusion
      ? (hero.fusionType || hero.fusionKey || (hero.fusionData && hero.fusionData.id) || hero.activeChar || 'steven')
      : (hero.activeChar || 'steven');
    this.triggerCameraZoom(0.22, 0.44, hero.x, hero.y - 50);
    this.ultCutin = {
      timer: 0.42,
      duration: 0.42,
      charId,
      title: String(title || 'CRYSTAL ULTIMATE!').toUpperCase(),
      primaryColor: primaryColor || '#f472b6',
      accentColor: accentColor || '#fde047',
      heroX: hero.x,
      heroY: hero.y
    };
    this.triggerHitstop(0.065);
  }

  triggerSurgeCutin(hero, primaryColor, accentColor) {
    if (!hero) return;
    this.ultCutin = null;
    const charId = hero.isFusion
      ? (hero.fusionKey || hero.fusionType || (hero.fusionData && hero.fusionData.id) || hero.activeChar || 'steven')
      : (hero.activeChar || 'steven');
    const heroName = (hero.isFusion && hero.fusionData && hero.fusionData.name)
      ? String(hero.fusionData.name).toUpperCase()
      : ((typeof GUARDIAN_DATA !== 'undefined' && GUARDIAN_DATA[charId] && GUARDIAN_DATA[charId].name)
        ? String(GUARDIAN_DATA[charId].name).toUpperCase()
        : String(charId).toUpperCase());
    const surgeTitle = `DIAMOND SURGE AWAKENED! · ${heroName}`;

    this.triggerCameraZoom(0.16, 0.36, hero.x, hero.y - 52);
    this.triggerHitstop(0.055, 5.0, 0, -2);
    if (this.audio && typeof this.audio.playSfx === 'function') {
      this.audio.playSfx('crystalSpark');
    }
    this.surgeCutin = {
      timer: 0.44,
      duration: 0.44,
      charId,
      heroName,
      surgeTitle,
      primaryColor: primaryColor || '#f472b6',
      accentColor: accentColor || '#fde047'
    };
  }

  resetPracticeTrials() {
    this.practiceTrials = {
      cancel: { done: false, flash: 0, label: 'Land J → K / L Cancel' },
      parry: { done: false, flash: 0, label: 'Guard / Parry an Attack' },
      wallBounce: { done: false, flash: 0, label: 'Launch Holo-Jasper' },
      surgeUlt: { done: false, flash: 0, label: 'Trigger [U] Surge → [V] Ult' },
      _jHitWindow: 0,
      _guardHoldTimer: 0,
      allCompleteFlash: 0
    };
  }

  completePracticeTrial(key) {
    if (this.gameMode !== 'practice' || !this.practiceTrials) return;
    const item = this.practiceTrials[key];
    if (!item || item.done) return;
    item.done = true;
    item.flash = 2.0;
    if (this.audio && typeof this.audio.playSfx === 'function') {
      this.audio.playSfx('crystalSpark');
    }
    const tr = this.practiceTrials;
    if (tr.cancel.done && tr.parry.done && tr.wallBounce.done && tr.surgeUlt.done) {
      tr.allCompleteFlash = 3.0;
    }
  }

  updatePracticeTrials(dt) {
    if (this.gameMode !== 'practice' || !this.practiceTrials || !this.player) return;
    const tr = this.practiceTrials;
    const p = this.player;

    // Tick golden completion flashes
    if (tr.cancel.flash > 0) tr.cancel.flash = Math.max(0, tr.cancel.flash - dt);
    if (tr.parry.flash > 0) tr.parry.flash = Math.max(0, tr.parry.flash - dt);
    if (tr.wallBounce.flash > 0) tr.wallBounce.flash = Math.max(0, tr.wallBounce.flash - dt);
    if (tr.surgeUlt.flash > 0) tr.surgeUlt.flash = Math.max(0, tr.surgeUlt.flash - dt);
    if (tr.allCompleteFlash > 0) tr.allCompleteFlash = Math.max(0, tr.allCompleteFlash - dt);

    // 1. Land J -> K / L Cancel
    if (!tr.cancel.done) {
      if ((p.hitConfirmTimer || 0) > 0 && p.attackType === 'J') {
        tr._jHitWindow = 0.65;
      } else if (tr._jHitWindow > 0) {
        tr._jHitWindow = Math.max(0, tr._jHitWindow - dt);
      }
      if (tr._jHitWindow > 0 && p.isAttacking && (p.attackType === 'K' || p.attackType === 'L')) {
        this.completePracticeTrial('cancel');
      } else if ((p.lastCancelTimer || 0) > 0 && p.isAttacking && (p.attackType === 'K' || p.attackType === 'L')) {
        this.completePracticeTrial('cancel');
      }
    }

    // 2. Guard / Parry an Attack (or hold Guard [Shift/C] for 0.25s when dummy is passive)
    if (!tr.parry.done) {
      if ((p.parryCounterTimer || 0) > 0 || (p.isShielding && (p.guardMeter ?? 100) < 99.5)) {
        this.completePracticeTrial('parry');
      } else if (p.isShielding) {
        tr._guardHoldTimer = (tr._guardHoldTimer || 0) + dt;
        if (tr._guardHoldTimer >= 0.25) {
          this.completePracticeTrial('parry');
        }
      } else {
        tr._guardHoldTimer = 0;
      }
    }

    // 3. Launch Holo-Jasper (high knockback |vx| > 240 or vy < -240 or wall impact)
    if (!tr.wallBounce.done && this.enemyManager && Array.isArray(this.enemyManager.enemies)) {
      const enemies = this.enemyManager.enemies;
      const maxX = (this.stageWidth || 2600) - 55;
      for (let i = 0; i < enemies.length; i++) {
        const en = enemies[i];
        if (!en || en.isPoofed) continue;
        if (Math.abs(en.vx || 0) > 240 || (en.vy || 0) < -240 || en.x <= 55 || en.x >= maxX) {
          this.completePracticeTrial('wallBounce');
          break;
        }
      }
    }

    // 4. Trigger [U] Surge -> [V] Ult (backup check alongside 08c-fusion-ultimates.js hook)
    if (!tr.surgeUlt.done && this.ultCutin && this.isOverdriveActive) {
      this.completePracticeTrial('surgeUlt');
    }
  }

  showCombatBadge(text, color = '#fde047', duration = 1.05) {
    if (!text) return;
    this.combatBadgeText = String(text);
    this.combatBadgeColor = color || '#fde047';
    this.combatBadgeTimer = duration;
  }

  // Freebuff: finishing a 3-hit chain feeds the fusion meter — teamwork pays off
  registerComboFinisher(charId, perfect, source) {
    const bonus = perfect ? 16 : 10;
    this.addFusionSync(bonus);
    this.score += perfect ? 120 : 80;
    if (perfect && source) {
      this.particles.addDamageText(source.x, source.y - 108, '⭐ PERFECT FINISHER — SYNC CHARGED!', false, '#fde047');
    }
    this.updateHUD();
  }

  startNewGame(mode = 'story', opts = {}) {
    this.stopLobbySlideshow();
    this.hitstopTimer = 0;
    this.hitShake = 0;
    this.ultCutin = null;
    this.surgeCutin = null;
    this.practiceTrials = null;
    this.gameMode = mode;
    this.score = 0;
    this.bubbledGemsCount = 0;
    this.starPowerMeter = 0;
    this.isOverdriveActive = false;
    this.overdriveTimer = 0;
    this.player.deactivatePinkOverdrive();

    this.starPowerMeterP2 = 0;
    this.isOverdriveActiveP2 = false;
    this.overdriveTimerP2 = 0;

    this.comboHits = 0;
    this.comboDamage = 0;
    this.comboTimer = 0;
    const comboEl = document.getElementById('comboDisplay');
    if (comboEl) comboEl.style.display = 'none';

    // Completely reset Fusion state on every game start / restart
    this.isFused = false;
    this.isHyperAttack = false;
    this.hyperAttackTimer = 0;
    this.hyperAttackFired = false;
    this.synergyBuffTimer = 0;
    this.fusionEnergy = (mode === 'practice') ? 100 : 0;
    this.fusionTimer = 0;
    this.p1HarmonyReadyTime = 0;
    this.p2HarmonyReadyTime = 0;
    this.player2AttackCooldown = 0;
    this.player2SpecialCooldown = 0;
    this.player2SkillCooldown = 0;

    this.player.isFusion = false;
    this.player.fusionKey = null;
    this.player.fusionData = null;
    this.player.isMergedInFusion = false;
    this.player.hasSynergyBuff = false;
    if (this.player2) {
      this.player2.hasSynergyBuff = false;
    }

    this.isTransitioning = false;
    this.transitionTimer = 0;
    this.isWaitingForStageExit = false;
    this.stageExitTimer = 0;
    this.stageExitPulse = 0;
    const clearBannerNew = document.getElementById('stageClearBanner');
    if (clearBannerNew) clearBannerNew.style.display = 'none';
    this.lastStoryBeat = null;
    this.arcadeWave = 1;
    this.arcadeWavePending = false;
    this.arcadeBoons = {};
    this.selectedArcadeBoonId = null;
    this.scheduledEvents = [];
    this.gameOverTimerActive = false;
    this.tagSwapCooldown = 0;
    this.emergencyTagUsed = false;
    this.versusRoundsP1 = 0;
    this.versusRoundsP2 = 0;
    this.versusRoundNum = 1;
    this.versusTimer = 99;
    this.versusRoundOver = false;
    this.countdownActive = false;
    this.countdownTimer = 0;
    this._countdownLastInt = 0;
    this._countdownOnComplete = null;
    this._countdownBoomFlash = 0;
    if (mode === 'versus') {
      if (!this._preVersusPlayerMode) this._preVersusPlayerMode = this.playerMode;
      this.playerMode = '2p';
      this.stageWidth = 1280;
      this.player.stageWidth = 1280;
    } else {
      if (this._preVersusPlayerMode) {
        this.playerMode = this._preVersusPlayerMode;
        this._preVersusPlayerMode = null;
      }
      if (mode !== 'practice') {
        this.stageWidth = 2600;
        this.player.stageWidth = 2600;
      }
    }
    this.cutsceneActive = false;
    this.cutsceneData = null;
    this.cutsceneOnDone = null;
    this.puzzleActive = false;
    this.puzzleState = null;
    this.creditsActive = false;
    this.releaseAllInputs();
    this.dialogueActive = false;
    this.dialogueOnDone = null;
    this.screenTransition = null;
    this.cutinActive = false;
    this.cutinFreeze = 0;
    this._lastWaveStage = null;
    if (document.getElementById('dialogueBox')) document.getElementById('dialogueBox').style.display = 'none';
    if (document.getElementById('portraitCutin')) document.getElementById('portraitCutin').style.display = 'none';
    this.setVeil(false);

    const diff = DIFFICULTY_CONFIG[this.difficulty] || DIFFICULTY_CONFIG.medium;
    this.maxHearts = diff.hearts;
    this.initPlayerHeartPools();

    this.player.x = 220;
    this.player.y = this.groundY;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.isGrounded = true;
    this.player.switchCharacter(this.selectedCharP1, this.audio, this.particles);
    this.player.invulnerableTimer = 0;
    this.player.isShielding = false;
    this.player.isSpinDashing = false;
    this.player.onTeamHeal = (src, amt) => this.handleTeamHealing(src, amt);
    this.player.onComboFinisher = (charId, perfect, source) => this.registerComboFinisher(charId, perfect, source);

    const hudP2 = document.getElementById('hudP2Panel');
    if (this.playerMode === '2p') {
      const hudEl = document.getElementById('hud');
      if (hudEl) hudEl.classList.add('two-player');
      this.player2 = new PlayerHero(this.groundY, 'p2', this.stageWidth);
      this.player2.gameRef = this;
      this.player2.x = 340;
      this.player2.y = this.groundY;
      this.player2.switchCharacter(this.selectedCharP2, this.audio, this.particles);
      this.player2.isPinkRevived = false;
      this.player2.onTeamHeal = (src, amt) => this.handleTeamHealing(src, amt);
      this.player2.onComboFinisher = (charId, perfect, source) => this.registerComboFinisher(charId, perfect, source);
      if (hudP2) hudP2.style.display = 'flex';
    } else {
      this.player2 = null;
      if (hudP2) hudP2.style.display = 'none';
      const hudEl = document.getElementById('hud');
      if (hudEl) hudEl.classList.remove('two-player');
    }
    this.player.isPinkRevived = false;
    this.initPlayerHeartPools();
    // Initialize 1P Tag-Team Reserve Partner pool
    if (this.hasValidTagPartner()) {
      const dummyPartner = { activeChar: this.partnerChar1P, isFusion: false, isPinkRevived: false };
      const pSpec = this.getHeartPoolSpec(dummyPartner);
      this.reserveMaxHeartHp1P = pSpec.maxHp;
      this.reserveHeartHp1P = pSpec.maxHp;
      this.reserveHearts1P = this.maxHearts;
      this.reserveOverdrive1P = 0;
    } else {
      this.reserveMaxHeartHp1P = 0;
      this.reserveHeartHp1P = 0;
      this.reserveHearts1P = 0;
      this.reserveOverdrive1P = 0;
    }
    this.updateFusionHUD();

    this.projectiles = [];
    this.pickups = [];

    const bossHud = document.getElementById('bossHud');
    if (bossHud) bossHud.style.display = 'none';

    this.hideAllScreens();
    document.getElementById('hud').style.display = 'grid';
    const actionBars = document.getElementById('actionBarsContainer') || document.getElementById('actionBar');
    if (actionBars) actionBars.style.display = this.isRealMobile ? 'none' : 'flex';

    if (document.body) document.body.classList.add('in-game');
    const touchBox = document.getElementById('touchControls');
    if (touchBox && this.isRealMobile) {
      touchBox.classList.add('active');
      touchBox.style.display = 'flex';
    }

    this.state = 'playing';
    this.updateHUD();
    this.updateActionBar();
    this.updateFusionHUD();

    if (mode === 'practice') {
      this.stageIndex = 0;
      this.audio.lastStageIndex = 0;
      this.audio.playMusic('practice');
      this.startPracticeDojo();
    } else if (mode === 'versus') {
      this.stageIndex = Math.max(1, Math.min(10, parseInt(opts.stage || this.arcadeMapStage || 1, 10) || 1));
      this.arcadeMapStage = this.stageIndex;
      this.audio.lastStageIndex = this.stageIndex;
      this.startVersusRound(1);
    } else if (mode === 'arcade') {
      this.stageIndex = Math.max(1, Math.min(10, parseInt(opts.stage || this.arcadeMapStage || 1, 10) || 1));
      this.arcadeMapStage = this.stageIndex;
      this.audio.lastStageIndex = this.stageIndex;
      this.startArcadeWave(1);
    } else {
      this.stageIndex = Math.max(1, Math.min(10, parseInt(opts.stage || 1, 10) || 1));
      this.audio.lastStageIndex = this.stageIndex;
      this.audio.playStageMusic(this.stageIndex, false);
      if (opts.skipIntroFlow) {
        this.startStageWave();
      } else {
        this.startStoryEpisodeFlow(this.stageIndex);
      }
    }
  }

  startPracticeDojo() {
    this.audio.playMusic('practice');
    this.player.revive(this.audio, this.particles);
    if (this.player2) this.player2.revive(this.audio, this.particles);

    // Remove "Practice" on top so health bar of enemy is clean and unobstructed
    const badge = document.getElementById('hudStageBadge');
    if (badge) badge.style.display = 'none';
    const epSep = document.getElementById('hudEpSep');
    if (epSep) epSep.style.display = 'none';
    const objText = document.getElementById('hudObjectiveText');
    if (objText) objText.style.display = 'none';
    const centerPanel = document.getElementById('hudCenterPanel');
    if (centerPanel) centerPanel.classList.add('has-boss');

    const bossHud = document.getElementById('bossHud');
    if (bossHud) {
      bossHud.classList.remove('story-mode-boss');
      bossHud.style.display = 'flex';
      const bName = document.getElementById('bossName');
      if (bName) bName.textContent = 'HOLO-JASPER (TRAINING DUMMY)';
      const bDigits = document.getElementById('bossHpDigits');
      if (bDigits) bDigits.textContent = 'INFINITE / INFINITE';
      const bFill = document.getElementById('bossHpFill');
      if (bFill) bFill.style.width = '100%';
    }

    this.enemyManager.reset(0, DIFFICULTY_CONFIG[this.difficulty], this.pickups);
    this.enemyManager.spawnDummy(760);
    this.resetPracticeTrials();
  }

  // --- CLEAN FLAT-GEM WAVE PROGRESSION ---
  buildRandomWaveGemSVG(variantIdx = -1, isBoss = false) {
    // Simple flat geometric gems with zero lighting/glow facets for a clean HUD
    const cuts = [
      (c1) => `<svg viewBox="0 0 24 24"><polygon points="12,3 21,20 3,20" fill="${c1}" stroke="#0f172a" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
      (c1) => `<svg viewBox="0 0 24 24"><polygon points="12,2 21,9 18,21 6,21 3,9" fill="${c1}" stroke="#0f172a" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
      (c1) => `<svg viewBox="0 0 24 24"><polygon points="12,2 21,7 21,17 12,22 3,17 3,7" fill="${c1}" stroke="#0f172a" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
      (c1) => `<svg viewBox="0 0 24 24"><polygon points="12,2 21,12 12,22 3,12" fill="${c1}" stroke="#0f172a" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
      (c1) => `<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3" fill="${c1}" stroke="#0f172a" stroke-width="1.8"/></svg>`,
      (c1) => `<svg viewBox="0 0 24 24"><path d="M12,2 C17,9 20,13 20,16.5 A8,8 0 0,1 4,16.5 C4,13 7,9 12,2 Z" fill="${c1}" stroke="#0f172a" stroke-width="1.8" stroke-linejoin="round"/></svg>`
    ];
    const palettes = isBoss
      ? ['#f43f5e', '#e11d48', '#f59e0b', '#38bdf8']
      : ['#22c55e', '#a855f7', '#f472b6', '#38bdf8', '#f97316', '#facc15'];
    const ci = variantIdx >= 0 ? (variantIdx % cuts.length) : Math.floor(Math.random() * cuts.length);
    const col = palettes[Math.floor(Math.random() * palettes.length)];
    return cuts[ci](col);
  }

  updateWaveLine() {
    if (!this._waveDom && typeof document !== 'undefined') {
      this._waveDom = {
        container: document.getElementById('pvzWaveContainer'),
        trackEl: document.getElementById('pvzWaveTrack'),
        fillEl: document.getElementById('pvzWaveFill'),
        markerEl: document.getElementById('pvzWaveMarker'),
        labelEl: document.getElementById('pvzWaveLabel'),
        statusEl: document.getElementById('pvzWaveStatus'),
        flags: [
          { el: document.getElementById('waveFlag1'), threshold: 25, isBoss: false },
          { el: document.getElementById('waveFlag2'), threshold: 50, isBoss: false },
          { el: document.getElementById('waveFlag3'), threshold: 75, isBoss: false },
          { el: document.getElementById('waveFlagBoss'), threshold: 96, isBoss: true }
        ]
      };
    }
    const d = this._waveDom;
    if (!d || !d.container) return;

    if (this.gameMode === 'practice' || this.stageIndex === 0) {
      if (d.container.style.display !== 'none') d.container.style.display = 'none';
      if (d.labelEl && d.labelEl.textContent !== 'PRACTICE') d.labelEl.textContent = 'PRACTICE';
      return;
    }
    if (d.container.style.display !== 'flex') d.container.style.display = 'flex';

    // Sync wave track color hint to stage platform & populate simple unlit gems
    const stIdx = this.stageIndex || 1;
    const platTheme = (stIdx === 1) ? 'wood'
                    : (stIdx === 3 || stIdx === 5 || stIdx === 8 || stIdx === 9) ? 'metal'
                    : (stIdx === 4) ? 'obsidian' : 'stone';
    if (d.trackEl && d.trackEl.dataset && d.trackEl.dataset.platform !== platTheme) {
      d.trackEl.dataset.platform = platTheme;
    }
    if (this._lastWaveStage !== stIdx) {
      this._lastWaveStage = stIdx;
      if (d.flags) {
        const order = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - 0.5);
        d.flags.forEach((f, idx) => {
          if (f.el) f.el.innerHTML = this.buildRandomWaveGemSVG(f.isBoss ? 3 : order[idx], f.isBoss);
        });
      }
      if (d.markerEl) {
        d.markerEl.innerHTML = this.buildRandomWaveGemSVG(Math.floor(Math.random() * 6), false);
      }
    }

    const pct = this.enemyManager.getProgressPercent();
    if (this._lastWavePct !== pct) {
      this._lastWavePct = pct;
      if (d.fillEl) d.fillEl.style.width = `${pct}%`;
      if (d.markerEl) d.markerEl.style.left = `${pct}%`;
      if (d.flags) {
        d.flags.forEach(f => {
          if (f.el && f.el.classList) f.el.classList.toggle('passed', pct >= f.threshold);
        });
      }
    }

    const curWave = this.enemyManager.wave || 1;
    const maxW = this.enemyManager.maxWaves || 4;
    const isBoss = this.enemyManager.isBossAlive;
    const waveKey = `${this.gameMode}_${curWave}_${maxW}_${isBoss}`;

    if (this._lastWaveKey !== waveKey) {
      this._lastWaveKey = waveKey;
      if (d.labelEl) {
        if (this.gameMode === 'arcade') {
          d.labelEl.textContent = isBoss ? `WAVE ${this.arcadeWave} · BOSS` : `WAVE ${this.arcadeWave}`;
        } else {
          d.labelEl.textContent = isBoss ? 'BOSS' : `WAVE ${curWave}/${maxW}`;
        }
        d.labelEl.style.color = isBoss ? '#fda4af' : '#e2e8f0';
      }
    }
    const centerPanel = document.getElementById('hudCenterPanel');
    const bossHud = document.getElementById('bossHud');
    if (centerPanel && bossHud) {
      centerPanel.classList.toggle('has-boss', bossHud.style.display !== 'none');
    }
  }

  triggerWaveWarning(text, isBoss = false) {
    if (this.audio) {
      this.audio.playSfx(isBoss ? 'bossIntro' : 'waveWarning');
    }

    const banner = document.getElementById('waveWarningBanner');
    const textEl = document.getElementById('waveWarningText');
    if (banner && textEl) {
      textEl.textContent = text;
      if (isBoss) {
        banner.classList.add('boss-wave');
      } else {
        banner.classList.remove('boss-wave');
      }
      banner.style.display = 'flex';

      setTimeout(() => {
        if (banner) banner.style.display = 'none';
      }, 2600);
    }
  }

  // ======================================================================
  // STORY DIALOGUE (Stardew-style box with a portrait)
  // ======================================================================
  resolveStorySpeaker(line) {
    let who = line.w;
    // Story dialogue is always spoken by the canonical character for that scene —
    // whoever the player picked is irrelevant (the box must never put Steven's line
    // in, say, Lapis' mouth).
    if (who === 'party') who = 'steven';
    if (who === 'partner') who = (this.player2 && this.player2.activeChar) ? this.player2.activeChar : 'garnet';
    if (who === 'villain') {
      const nUpper = String(line.n || '').toUpperCase();
      const stageBossIds = {
        1: 'boss_centipeetle',
        2: 'boss_giant_bird',
        3: 'boss_cluster_titan',
        4: 'boss_cluster_core',
        5: 'boss_forge_guardian',
        6: 'boss_jasper',
        7: 'boss_agate_warden',
        8: 'boss_topaz_fusion',
        9: 'boss_robonoid_titan',
        10: 'boss_white_diamond'
      };
      let vId = line.vId || '';
      if (!vId) {
        if (nUpper.includes('CENTIPEETLE')) vId = 'boss_centipeetle';
        else if (nUpper.includes('BIRD') || nUpper.includes('SPIRE')) vId = 'boss_giant_bird';
        else if (nUpper.includes('AMALGAM') || nUpper.includes('KINDERGARTEN')) vId = 'boss_cluster_titan';
        else if (nUpper.includes('CLUSTER') || nUpper.includes('GEO-WEAPON')) vId = 'boss_cluster_core';
        else if (nUpper.includes('FORGE') || nUpper.includes('SENTINEL')) vId = 'boss_forge_guardian';
        else if (nUpper.includes('JASPER')) vId = 'boss_jasper';
        else if (nUpper.includes('AGATE')) vId = 'boss_agate_warden';
        else if (nUpper.includes('TOPAZ')) vId = 'boss_topaz_fusion';
        else if (nUpper.includes('ROBONOID')) vId = 'boss_robonoid_titan';
        else if (nUpper.includes('WHITE DIAMOND')) vId = 'boss_white_diamond';
        else vId = stageBossIds[this.stageIndex] || 'corrupted_gem';
      }
      return {
        id: vId,
        villain: true,
        name: line.n || 'CORRUPTED GEM',
        icon: line.i || '💎',
        color: STORY_VILLAIN_COLORS[this.stageIndex] || '#ef4444'
      };
    }
    const data = GUARDIAN_DATA[who] || GUARDIAN_DATA.steven;
    return {
      id: who,
      name: data.name,
      color: (OVERDRIVE_THEMES[who] || OVERDRIVE_THEMES.steven).color
    };
  }

  // Dialogue and cut-in are in-game overlays only: they vanish while the pause
  // menu, title screen or any modal is up, and come back on resume.
  setOverlaysVisible(visible) {
    if (!visible) {
      const gate = document.getElementById('bossGateHint');
      if (gate) gate.style.display = 'none';
    } else if (this.isWaitingForBoss) {
      const gate = document.getElementById('bossGateHint');
      if (gate) gate.style.display = 'flex';
    }
    const box = document.getElementById('dialogueBox');
    if (box) {
      if (!visible) {
        box.style.display = 'none';
      } else if (this.dialogueActive) {
        box.style.display = 'flex';
        box.classList.add('dialogue-in');
      }
    }
    if (!visible) {
      const cutin = document.getElementById('portraitCutin');
      if (cutin) cutin.style.display = 'none';
    } else if (this.cutinActive) {
      const cutin = document.getElementById('portraitCutin');
      if (cutin) cutin.style.display = 'flex';
    }
  }

  // Zero every held input. Called on blur, tab hide, pause and menu changes so a
  // missed keyup can never leave the hero sliding on their own.
  releaseAllInputs() {
    const blank = { left: false, right: false, up: false, jump: false, down: false, shield: false, dodge: false, attack: false, special: false, skill: false, overdrive: false, sprint: false };
    this.keysP1 = Object.assign(this.keysP1 || {}, blank);
    this.keysP2 = Object.assign(this.keysP2 || {}, blank);
    for (const hero of [this.player, this.player2]) {
      if (!hero) continue;
      hero.vx = 0;
      hero.isShielding = false;
      hero.isDodging = false;
      hero.isSprinting = false;
    }
    // Release any on-screen touch buttons stuck in the pressed state
    document.querySelectorAll('.touch-btn.pressed, .touch-btn.active').forEach(el => el.classList.remove('pressed', 'active'));
  }

  releaseStuckTouchKeys() {
    // Only clears when no pointer is still down (multi-touch friendly)
    for (const hero of [this.player, this.player2]) {
      if (hero && hero.isDodging) hero.isDodging = false;
    }
  }

  releaseKeysOnModifierChange(e) {
    // Alt-Tab / Cmd-Tab / focus switches can swallow the keyup for a held key.
    if (e.key === 'Alt' || e.key === 'Meta' || e.key === 'OS') this.releaseAllInputs();
  }

  bindDialogueInput() {
    if (this._dialogueBound) return;
    this._dialogueBound = true;
    document.addEventListener('keydown', (e) => {
      if (!this.dialogueActive) return;
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'KeyE') {
        e.preventDefault();
        e.stopPropagation(); // keep the game's own key handling out of it
        if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
        this.advanceDialogue();
      }
    }, true);
    const box = document.getElementById('dialogueBox');
    if (box) box.addEventListener('click', () => this.advanceDialogue());
  }

  showDialogue(lines, onDone) {
    if (!lines || !lines.length) { if (onDone) onDone(); return; }
    this.bindDialogueInput();
    this.dialogueLines = lines.slice();
    this.dialogueIndex = 0;
    this.dialogueOnDone = onDone || null;
    this.dialogueActive = true;
    this.dialogueTimer = 0;
    this.dialogueAutoTimer = 0;
    const box = document.getElementById('dialogueBox');
    if (box) {
      box.style.display = 'flex';
      box.classList.remove('dialogue-in');
      void box.offsetWidth;
      box.classList.add('dialogue-in');
    }
    this.renderDialogueLine();
    this.audio.playSfx('menuTap');
  }

  renderDialogueLine() {
    const line = this.dialogueLines[this.dialogueIndex];
    if (!line) { this.closeDialogue(); return; }
    const speaker = this.resolveStorySpeaker(line);
    const nameEl = document.getElementById('dialogueName');
    const textEl = document.getElementById('dialogueText');
    const portraitEl = document.getElementById('dialoguePortrait');
    if (nameEl) {
      nameEl.textContent = speaker.name;
      nameEl.parentElement.style.background = `linear-gradient(135deg, ${speaker.color}, #7c1533)`;
    }
    if (textEl) textEl.textContent = line.t;
    const hintEl = document.getElementById('dialogueHint');
    if (hintEl) {
      hintEl.textContent = 'CLICK or SPACE ▶';
      // Inline style so no cascade quirk can ever hide the "how to continue" hint.
      hintEl.style.display = 'block';
      hintEl.style.visibility = 'visible';
      hintEl.style.opacity = '0.9';
      hintEl.style.color = '#ffd700';
      hintEl.style.fontSize = '10px';
      hintEl.style.fontWeight = '900';
      hintEl.style.letterSpacing = '1.2px';
      hintEl.style.textAlign = 'right';
    }
    if (portraitEl) {
      portraitEl.innerHTML = (typeof getGuardianAvatarHtml === 'function')
        ? getGuardianAvatarHtml(speaker.id, 88)
        : '';
    }
  }

  advanceDialogue() {
    if (!this.dialogueActive) return;
    this.dialogueIndex++;
    this.dialogueAutoTimer = 0;
    if (this.dialogueIndex >= this.dialogueLines.length) {
      this.closeDialogue();
    } else {
      this.renderDialogueLine();
      this.audio.playSfx('menuTap');
    }
  }

  closeDialogue() {
    this.dialogueActive = false;
    const box = document.getElementById('dialogueBox');
    if (box) {
      box.classList.remove('dialogue-in');
      setTimeout(() => { if (!this.dialogueActive) box.style.display = 'none'; }, 200);
    }
    const cb = this.dialogueOnDone;
    this.dialogueOnDone = null;
    if (cb) cb();
  }

  // ======================================================================
  // PORTRAIT CUT-IN (hitstop super-move intro)
  // ======================================================================
  startCutin(opts) {
    if (this.cutinActive) return;
    const o = opts || {};
    this.cutinActive = true;
    this.cutinTimer = o.duration || 1.9;
    this.cutinFreeze = o.freeze != null ? o.freeze : this.cutinTimer;
    this.cutinOnDone = o.onDone || null;

    const root = document.getElementById('portraitCutin');
    const kicker = document.getElementById('cutinKicker');
    const nameEl = document.getElementById('cutinName');
    const quoteEl = document.getElementById('cutinQuote');
    const flash = document.getElementById('cutinFlash');
    const leftWrap = document.getElementById('cutinLeftWrap');
    const rightWrap = document.getElementById('cutinRightWrap');
    const leftPortrait = document.getElementById('cutinPortraitLeft');
    const rightPortrait = document.getElementById('cutinPortraitRight');

    // Overdrive: one portrait on that player's side.
    // Fusion: the fused gem takes the centre, both partners flank it as medallions.
    const primaryId = o.portraitId || o.charId;
    const partnerId = o.secondPortraitId || null;
    const centerId = o.centerPortraitId || null;
    const isFusionCard = !!centerId;
    const showCenter = isFusionCard;
    const showLeft = isFusionCard ? true : (o.side !== 'right');
    const showRight = isFusionCard ? true : (o.side === 'right');

    // Painted straight into a <canvas>: a data-URL <img> can paint a frame late (and
    // showed up blank), while canvas output is synchronous.
    const portraitMarkup = (id) => id
      ? `<canvas class="cutin-portrait-canvas" data-portrait="${id}" width="512" height="512"></canvas>`
      : `<div style="font-size:170px;line-height:1">${o.icon || '💎'}</div>`;

    const centerWrap = document.getElementById('cutinCenterWrap');
    const centerPortrait = document.getElementById('cutinPortraitCenter');

    if (centerWrap) centerWrap.classList.toggle('hidden', !showCenter);
    if (leftWrap) {
      leftWrap.classList.toggle('hidden', !showLeft);
      leftWrap.classList.toggle('is-partner', isFusionCard);
    }
    if (rightWrap) {
      rightWrap.classList.toggle('hidden', !showRight);
      rightWrap.classList.toggle('is-partner', isFusionCard);
    }
    if (centerPortrait) centerPortrait.innerHTML = showCenter ? portraitMarkup(centerId) : '';
    if (leftPortrait) leftPortrait.innerHTML = showLeft ? portraitMarkup(primaryId) : '';
    if (rightPortrait) rightPortrait.innerHTML = showRight ? portraitMarkup(partnerId || primaryId) : '';

    [centerPortrait, leftPortrait, rightPortrait].forEach(el => {
      if (!el) return;
      const cv = el.querySelector('canvas[data-portrait]');
      if (!cv) return;
      try { drawPortraitCard(cv.getContext('2d'), cv.dataset.portrait, cv.width, !!o.useOverdriveArt); } catch (e) {}
    });

    // Restart the entrance animation on every activation
    [centerWrap, leftWrap, rightWrap].forEach(w => {
      if (!w) return;
      w.style.animation = 'none';
      void w.offsetWidth;
      w.style.animation = '';
    });
    if (kicker) { kicker.textContent = o.kicker || 'PINK OVERDRIVE'; kicker.style.color = o.kickerColor || '#ffd700'; }
    if (nameEl) nameEl.textContent = o.name || '';
    if (quoteEl) quoteEl.textContent = o.quote || '';
    if (flash) { flash.classList.remove('flash'); void flash.offsetWidth; }
    if (root) root.style.display = 'flex';

    setTimeout(() => { if (flash) flash.classList.add('flash'); }, 260);
  }

  endCutin() {
    this.cutinActive = false;
    this.cutinFreeze = 0;
    this._lastWaveStage = null;
    const root = document.getElementById('portraitCutin');
    if (root) root.style.display = 'none';
    const cb = this.cutinOnDone;
    this.cutinOnDone = null;
    if (cb) cb();
    if (this._pendingOverdrive && !this.cutinActive && this.state === 'playing') {
      const nextOd = this._pendingOverdrive;
      this._pendingOverdrive = null;
      this.activatePinkOverdrive(nextOd);
    }
  }

  // ======================================================================
  // SCREEN TRANSITIONS (walk out right -> black veil -> next wave/level)
  // ======================================================================
  setVeil(on) {
    const veil = document.getElementById('stageVeil');
    if (!veil) return;
    if (this._veilHideTimer) { clearTimeout(this._veilHideTimer); this._veilHideTimer = null; }
    if (this._veilFailSafeTimer) { clearTimeout(this._veilFailSafeTimer); this._veilFailSafeTimer = null; }
    if (on) {
      veil.style.display = 'block';
      void veil.offsetWidth;
      veil.classList.add('veil-in');
      // Failsafe: never allow the transition veil to remain opaque over the game or menus
      this._veilFailSafeTimer = setTimeout(() => {
        this._veilFailSafeTimer = null;
        if (this.state !== 'playing' || !this.screenTransition || this.screenTransition.phase !== 'veil') {
          this.setVeil(false);
        }
      }, 1200);
    } else {
      veil.classList.remove('veil-in');
      this._veilHideTimer = setTimeout(() => {
        this._veilHideTimer = null;
        if (!veil.classList.contains('veil-in')) veil.style.display = 'none';
      }, 300);
    }
  }

  // The last wave is cleared: the boss waits at the right edge. The player walks
  // there themselves so they can farm bubbles/pickups for Overdrive first.
  updateStoryModeUI() {
    const btn = document.getElementById('btnStoryMode');
    const label = document.getElementById('btnStoryModeText');
    if (btn) btn.classList.toggle('off', this.storyMode === false);
    if (label) label.textContent = this.storyMode === false ? 'Story: Off' : 'Story: On';
  }

  toggleStoryMode() {
    this.storyMode = !this.storyMode;
    SafeStorage.setItem('su_storyMode', this.storyMode ? 'true' : 'false');
    this.updateStoryModeUI();
    this.audio.playSfx('menuTap');
  }

  // Jump straight into any episode from the menu (no restarting from episode 1).
  startEpisode(stageNumber, opts = {}) {
    const n = Math.max(1, Math.min(10, parseInt(stageNumber, 10) || 1));
    if (this.dialogueActive) {
      this.dialogueActive = false;
      this.dialogueOnDone = null;
      const box = document.getElementById('dialogueBox');
      if (box) box.style.display = 'none';
    }
    this.startNewGame('story', { stage: n, skipIntroFlow: !!opts.skipIntroFlow });
  }

  openEpisodeScreen() {
    const screen = document.getElementById('episodeSelectScreen');
    if (screen) screen.style.display = 'flex';
    this.audio.playSfx('menuTap');
  }

  closeEpisodeScreen() {
    const screen = document.getElementById('episodeSelectScreen');
    if (screen) screen.style.display = 'none';
  }

  openBossGate() {
    if (this.isWaitingForBoss) return;
    this.isWaitingForBoss = true;
    this.bossGatePulse = 0;
    this.bossGateAutoTimer = (this.storyMode === false) ? 2.4 : 0;
    this.audio.playSfx('waveWarning');
    this.triggerWaveWarning('BOSS ENCOUNTER AHEAD', true);
    const hint = document.getElementById('bossGateHint');
    if (hint) hint.style.display = 'flex';
  }

  enterBossArena() {
    if (!this.isWaitingForBoss) return;
    this.isWaitingForBoss = false;
    const hint = document.getElementById('bossGateHint');
    if (hint) hint.style.display = 'none';
    this.audio.playSfx('warpPad');
    this.setVeil(true);
    this.screenTransition = { kind: 'boss', phase: 'veil', timer: 0.34 };
  }

  drawBossGateArrow(ctx) {
    const x = this.stageWidth - 78;
    const y = this.groundY - 96;
    const pulse = 0.5 + 0.5 * Math.sin(Date.now() / 220);
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.45 * pulse;

    const glow = ctx.createRadialGradient(x, y, 6, x, y, 82);
    glow.addColorStop(0, 'rgba(255, 207, 51, 0.55)');
    glow.addColorStop(1, 'rgba(255, 207, 51, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 82, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffcf33';
    ctx.strokeStyle = '#7c1533';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const off = ((Date.now() / 300 + i * 0.5) % 1.5) * 16;
      ctx.beginPath();
      ctx.moveTo(x - 30 + off, y - 17);
      ctx.lineTo(x + 2 + off, y);
      ctx.lineTo(x - 30 + off, y + 17);
      ctx.lineTo(x - 17 + off, y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.font = "900 13px 'Fredoka One', 'Nunito', sans-serif";
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.strokeText('BOSS AHEAD', x - 8, y - 36);
    ctx.fillStyle = '#fff7ed';
    ctx.fillText('BOSS AHEAD', x - 8, y - 36);
    ctx.restore();
  }

  beginWaveExit(nextWaveIdx) {
    if (this.screenTransition) return;
    this.isWaitingForWaveClear = false;
    this.screenTransition = { kind: 'wave', phase: 'walk', timer: 0, nextWaveIdx };
  }

  beginStageExit() {
    if (this.screenTransition || this.isWaitingForStageExit) return;
    this.isTransitioning = false;
    this.isWaitingForStageExit = true;
    this.stageExitTimer = 0;
    this.stageExitPulse = 0;
  }

  enterNextStageWarp() {
    if (!this.isWaitingForStageExit || this.screenTransition) return;
    this.isWaitingForStageExit = false;
    this.stageExitTimer = 0;
    const banner = document.getElementById('stageClearBanner');
    if (banner) banner.style.display = 'none';
    this.audio.playSfx('warpPad');
    this.setVeil(true);
    this.screenTransition = { kind: 'stage', phase: 'veil', timer: 0.34 };
  }

  drawStageWarpPad(ctx) {
    const wx = this.stageWidth - 150;
    const wy = this.groundY;
    const now = Date.now();
    const t = now * 0.001;
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.4);
    const canKeySkip = (this.stageExitTimer || 0) >= 1.2;

    ctx.save();

    // 1. Three gentle rising translucent cyan-white Crystal Warp-Stream ribbons (zero clunky neon rectangle!)
    for (let r = -1; r <= 1; r++) {
      const baseOff = r * 20;
      const sway = Math.sin(t * 2.1 + r * 1.9) * 9;
      const topH = 195 + (r === 0 ? 30 : 0) + Math.sin(t * 1.7 + r) * 10;
      const wHalf = r === 0 ? 13 : 8;
      ctx.save();
      ctx.globalAlpha = r === 0 ? (0.24 + 0.08 * pulse) : (0.16 + 0.06 * pulse);
      ctx.fillStyle = r === 0 ? '#e0f2fe' : '#7dd3fc';
      ctx.beginPath();
      ctx.moveTo(wx + baseOff - wHalf, wy - 4);
      ctx.quadraticCurveTo(wx + baseOff + sway - wHalf * 0.65, wy - topH * 0.52, wx + baseOff * 0.55 - sway * 0.5, wy - topH);
      ctx.quadraticCurveTo(wx + baseOff + sway + wHalf * 0.65, wy - topH * 0.52, wx + baseOff + wHalf, wy - 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 2. Floating diamond crystal motes drifting upward
    for (let i = 0; i < 7; i++) {
      const prog = ((t * 0.68 + i * 0.143) % 1);
      const mx = wx + Math.sin(i * 2.2 + t * 1.8) * 34;
      const my = wy - 14 - prog * 210;
      const sz = (1 - prog * 0.45) * (i % 2 === 0 ? 4.8 : 3.4);
      ctx.globalAlpha = Math.sin(prog * Math.PI) * 0.88;
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#bae6fd';
      ctx.beginPath();
      ctx.moveTo(mx, my - sz * 1.35);
      ctx.lineTo(mx + sz, my);
      ctx.lineTo(mx, my + sz * 1.35);
      ctx.lineTo(mx - sz, my);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 3. Authentic Steven Universe Crystal Warp Pad Dais (faceted cyan-teal & white octagon/oval)
    // Soft ground cast shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
    ctx.beginPath();
    ctx.ellipse(wx, wy + 7, 74, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Helper for flattened perspective crystal octagon path
    const traceOctagon = (cx, cy, rx, ry) => {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4 + Math.PI / 8;
        const px = cx + Math.cos(ang) * rx;
        const py = cy + Math.sin(ang) * ry;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };

    // Lower beveled stone-teal dais base with crisp #0f172a ink outline
    ctx.fillStyle = '#0e7490';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.6;
    traceOctagon(wx, wy + 3, 68, 16);
    ctx.fill();
    ctx.stroke();

    // Upper stepped crystalline cyan tier
    ctx.fillStyle = '#22d3ee';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    traceOctagon(wx, wy - 2, 60, 13.5);
    ctx.fill();
    ctx.stroke();

    // Subtle facet ridge lines connecting outer rim to top tier
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4 + Math.PI / 8;
      ctx.beginPath();
      ctx.moveTo(wx + Math.cos(ang) * 60, wy - 2 + Math.sin(ang) * 13.5);
      ctx.lineTo(wx + Math.cos(ang) * 68, wy + 3 + Math.sin(ang) * 16);
      ctx.stroke();
    }

    // Luminous ice-white crystal pad top surface
    ctx.fillStyle = '#e0f2fe';
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 1.6;
    traceOctagon(wx, wy - 3, 46, 10);
    ctx.fill();
    ctx.stroke();

    // Pulsing inner crystal core sheen
    ctx.fillStyle = `rgba(255, 255, 255, ${(0.55 + 0.35 * pulse).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(wx, wy - 3.5, 28 + 4 * pulse, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Engraved 5-point Crystal Gem Star emblem on pad surface (perspective-flattened)
    ctx.save();
    ctx.translate(wx, wy - 3);
    ctx.scale(1, 0.27);
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#0369a1';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = (i % 2 === 0) ? 24 : 10;
      const sx = Math.cos(ang) * rad;
      const sy = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 4. Sleek, compact floating matte dark-slate pill with cyan accent
    const label = canKeySkip ? 'WARP TO NEXT EPISODE → [ENTER]' : 'WARP TO NEXT EPISODE →';
    ctx.font = "800 12px 'Fredoka One', 'Nunito', sans-serif";
    const textW = ctx.measureText(label).width;
    const pillW = Math.round(textW + 34);
    const pillH = 26;
    const floatY = Math.sin(t * 2.8) * 3;
    const bx = Math.round(wx - pillW / 2);
    const by = Math.round(wy - 110 + floatY);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx, by, pillW, pillH, 13);
    else ctx.rect(bx, by, pillW, pillH);
    ctx.fill();
    ctx.stroke();

    // Small cyan diamond accent dot on left of pill
    ctx.fillStyle = '#38bdf8';
    const dotX = bx + 13;
    const dotY = by + pillH / 2;
    ctx.beginPath();
    ctx.moveTo(dotX, dotY - 4);
    ctx.lineTo(dotX + 3.5, dotY);
    ctx.lineTo(dotX, dotY + 4);
    ctx.lineTo(dotX - 3.5, dotY);
    ctx.closePath();
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f0f9ff';
    ctx.fillText(label, bx + pillW / 2 + 5, by + 17.5);
    ctx.restore();
  }

  performStageAdvance() {
    this.isWaitingForStageExit = false;
    this.stageExitTimer = 0;
    const banner = document.getElementById('stageClearBanner');
    if (banner) banner.style.display = 'none';
    this.stageIndex++;
    const stageHeal = (this.enemyManager.stageHeal ?? -1);
    if (stageHeal < 0) {
      this.initPlayerHeartPools();
    } else {
      this.healPlayerHearts(false, stageHeal);
      if (this.player2) this.healPlayerHearts(true, stageHeal);
    }
    this.player.revive(this.audio, this.particles);
    if (this.player2) this.player2.revive(this.audio, this.particles);
    this.isTransitioning = false;
    this.updateHUD();
    if (this.gameMode === 'story') {
      this.startStoryEpisodeFlow(this.stageIndex);
    } else {
      this.startStageWave();
    }
  }

  updateScreenTransition(dt) {
    const t = this.screenTransition;
    if (!t) return;
    const players = [this.player];
    if (this.playerMode === '2p' && this.player2) players.push(this.player2);

    if (t.phase === 'walk') {
      t.timer = (t.timer || 0) + dt;
      let allGone = true;
      for (const p of players) {
        p.facing = 1;
        p.vx = 460;
        p.vy = 0;
        p.y = this.groundY;
        p.x += 460 * dt;
        p.walkAnim = (p.walkAnim || 0) + dt * 15;
        p.isAttacking = false;
        p.isShielding = false;
        p.actionTimer = 0;
        if (p.x < this.stageWidth + 40) allGone = false;
      }
      if (allGone || t.timer >= 1.6) {
        this.setVeil(true);
        t.phase = 'veil';
        t.timer = 0.34;
      }
    } else if (t.phase === 'veil') {
      t.timer -= dt;
      if (t.timer <= 0) {
        for (const p of players) { p.x = -40; p.y = this.groundY; p.vx = 0; p.vy = 0; p.walkAnim = 0; }
        this.cameraX = 0;
        this.setVeil(false);
        t.phase = 'enter';
      }
    } else if (t.phase === 'enter') {
      let settled = true;
      for (const p of players) {
        p.y = this.groundY;
        p.vy = 0;
        if (p.x < 220) {
          p.x += 360 * dt;
          p.walkAnim += dt * 13;
          p.facing = 1;
          settled = false;
        } else {
          p.vx = 0;
        }
      }
      if (settled) {
        this.setVeil(false);
        this.screenTransition = null;
        if (t.kind === 'wave') {
          this.prepareWave(t.nextWaveIdx);
        } else if (t.kind === 'boss') {
          this.prepareBossWave();
        } else {
          this.performStageAdvance();
        }
      }
    }
  }

  startStageWave() {
    this.isWaitingForBoss = false;
    this.isWaitingForStageExit = false;
    this.stageExitTimer = 0;
    const gateHint = document.getElementById('bossGateHint');
    if (gateHint) gateHint.style.display = 'none';
    const titles = [
      'EPISODE 1: BEACH CITY BOARDWALK',
      'EPISODE 2: GALAXY WARP & SPIRE',
      'EPISODE 3: THE PRIME KINDERGARTEN',
      'EPISODE 4: SUBTERRANEAN MANTLE DRILL',
      "EPISODE 5: BISMUTH'S BURNING FORGE",
      'EPISODE 6: THE FROZEN NORTH & JASPER',
      "EPISODE 7: PINK DIAMOND'S SPACE ZOO",
      'EPISODE 8: HOMEWORLD ABDUCTION SHORE',
      'EPISODE 9: HOMEWORLD TRIAL & OFF-COLORS',
      'EPISODE 10: CHANGE YOUR MIND - ERA 3'
    ];
    const objectives = [
      'Defend Beach City from Centipeetle Hatchlings & Alpha Mother!',
      'Battle Corrupted Blade Quartzes and repel ancient Spire Colossus!',
      'Neutralize artificial fusion mutants and Kindergarten Amalgam Titan!',
      "Drill into Earth's core and bubble the planetary Geo-Weapon Cluster!",
      'Enter the molten forge and defeat the Ancient Forge Sentinel!',
      'Subdue snow corruptions and conquer the corrupted warrior Jasper!',
      'Infiltrate deep space zoo and defeat Holy Blue Agate Warden!',
      'Withstand crushing Topaz fusions and protect Beach City!',
      'Escape Homeworld courtroom and defeat the Robonoid Hunter Titan!',
      "Confront White Diamond's Supreme Mecha and heal all gems!"
    ];

    const stageTitle = titles[this.stageIndex - 1] || `EPISODE ${this.stageIndex}`;
    const stageObj = objectives[this.stageIndex - 1] || 'Defeat all corrupted gem monsters!';

    const badge = document.getElementById('hudStageBadge');
    if (badge) {
      badge.textContent = `EP ${this.stageIndex}`;
      badge.style.display = 'block';
    }
    const epSep = document.getElementById('hudEpSep');
    if (epSep) epSep.style.display = 'inline';
    const objText = document.getElementById('hudObjectiveText');
    if (objText) {
      objText.textContent = '';
      objText.style.display = 'none';
    }

    const bossHud = document.getElementById('bossHud');
    if (bossHud) {
      bossHud.classList.add('story-mode-boss');
    }

    const diff = DIFFICULTY_CONFIG[this.difficulty] || DIFFICULTY_CONFIG.medium;
    this.enemyManager.reset(this.stageIndex, diff, this.pickups);

    // Multi-Wave Progression State Reset
    this.waveIndex = 0;
    this.isBossSpawning = false;
    this.bossSpawnTimer = 0;
    this.waveSpawnQueue = [];
    this.isWaitingForWaveClear = false;
    this.waveClearTimer = 0;

    // Start Multi-Wave Progression (4 Waves + Final Boss Wave)
    this.audio.lastStageIndex = this.stageIndex;
    this.audio.playStageMusic(this.stageIndex, false);
    this.startEpisodeWaveSequence();
  }

  startEpisodeWaveSequence() {
    const epData = EPISODE_WAVES[this.stageIndex];
    if (!epData) return;

    this.enemyManager.wave = 1;
    this.enemyManager.maxWaves = epData.waves.length;
    this.prepareWave(0);
  }

  prepareWave(waveIdx) {
    const epData = EPISODE_WAVES[this.stageIndex];
    if (!epData || waveIdx >= epData.waves.length) {
      // All preliminary waves cleared: Summon Final Boss!
      this.prepareBossWave();
      return;
    }

    // Story beat for this wave (plays once, before the enemies arrive)
    const story = (this.storyMode !== false) ? STORY_SCRIPT[this.stageIndex] : null;
    const beatKey = `${this.stageIndex}:w${waveIdx}`;
    if (story && story.waves && story.waves[waveIdx] && this.lastStoryBeat !== beatKey) {
      this.lastStoryBeat = beatKey;
      this.waveIndex = waveIdx;
      this.showDialogue(story.waves[waveIdx], () => this.prepareWave(waveIdx));
      return;
    }

    this.waveIndex = waveIdx;
    const currentWaveData = epData.waves[waveIdx];
    this.enemyManager.wave = waveIdx + 1;
    this.updateWaveLine();

    // Trigger PvZ-Style "Huge Wave is Approaching" on huge waves!
    if (currentWaveData.isHugeWave) {
      this.triggerWaveWarning("HUGE WAVE OF CORRUPTIONS INCOMING", false);
    }

    // Build spawn queue driven by dt inside update()
    this.waveSpawnQueue = [];
    const enemies = currentWaveData.enemies;
    enemies.forEach((enemyType, idx) => {
      const spawnX = (idx % 2 === 0)
        ? 320 + Math.random() * 500
        : 1800 + Math.random() * 550;
      this.waveSpawnQueue.push({
        type: enemyType,
        timer: idx * 0.65,
        spawnX: spawnX
      });
    });

    // Harder tiers flood the arena with reinforcements from the far edge
    const bonus = this.enemyManager.waveBonus || 0;
    for (let b = 0; b < bonus; b++) {
      const pool = enemies && enemies.length ? enemies : ['centipeetle'];
      const extraType = pool[Math.floor(Math.random() * pool.length)];
      this.waveSpawnQueue.push({
        type: extraType,
        timer: enemies.length * 0.65 + b * 0.9,
        spawnX: 2200 + Math.random() * 320
      });
    }

    this.isWaitingForWaveClear = false;
    this.waveClearTimer = 0;
  }

  prepareBossWave() {
    const epData = EPISODE_WAVES[this.stageIndex];
    if (!epData) return;

    const story = (this.storyMode !== false) ? STORY_SCRIPT[this.stageIndex] : null;
    const beatKey = `${this.stageIndex}:boss`;
    if (story && story.boss && this.lastStoryBeat !== beatKey) {
      this.lastStoryBeat = beatKey;
      this.showDialogue(story.boss, () => this.prepareBossWave());
      return;
    }

    this.waveIndex = epData.waves.length;
    this.waveSpawnQueue = [];
    this.enemyManager.wave = epData.waves.length + 1;
    this.updateWaveLine();

    // Dramatic Boss Intro Warning Banner & Intense Boss Track
    this.triggerWaveWarning(`FINAL BOSS: ${epData.bossName}`, true);
    this.audio.playStageMusic(this.stageIndex, true);
    this.isBossSpawning = true;
    this.bossSpawnTimer = 1.2;
  }

  handleTeamHealing(sourceHero, amount = 1) {
    // Also restore fractional Spinel Heart life for Steven/Rose themselves!
    if (sourceHero && !sourceHero.isFallen) {
      const isSelfP2 = (sourceHero.playerId === 'p2');
      this.healPlayerHearts(isSelfP2, amount * 0.65);
    }
    if (this.playerMode !== '2p' || !this.player2) {
      this.updateHUD();
      return;
    }
    const targetHero = (sourceHero === this.player) ? this.player2 : this.player;
    if (!targetHero || targetHero.isFallen) {
      this.updateHUD();
      return;
    }

    const isTargetP2 = (targetHero === this.player2);
    const spec = this.getHeartPoolSpec(targetHero);
    const curHp = isTargetP2 ? (this.heartHpP2 ?? 0) : (this.heartHpP1 ?? 0);

    if (curHp < spec.maxHp) {
      this.healPlayerHearts(isTargetP2, amount);
      this.audio.playSfx('cookie');
      this.particles.addSparkle(targetHero.x, targetHero.y - 35, '#ff4d79', 18, 6);
      this.particles.addSparkle(targetHero.x, targetHero.y - 35, '#ffffff', 12, 4);
      this.particles.addRosePetals(targetHero.x, targetHero.y - 35, 12);
      this.updateHUD();
    } else {
      this.particles.addSparkle(targetHero.x, targetHero.y - 35, '#ffd700', 12, 4);
      this.updateHUD();
    }
  }

  knockoutOrPoofPlayer(hero) {
    if (!hero || hero.isFallen) return;

    // Cleanly defuse if merged in fusion
    if (this.isFused) {
      this.finishTagTeamHyperAttack();
    }

    hero.isFallen = true;
    hero.fallenTimer = 0;
    hero.isReforming = false;
    hero.reformProgress = 0;
    hero.vx = 0;
    hero.isAttacking = false;
    hero.isShielding = false;
    hero.isSpinDashing = false;
    hero.isDodging = false;
    hero.invulnerableTimer = 999;

    // 2-Player Arcade Mode: start an 18-second gem float + 3s reformation countdown
    if (this.gameMode === 'arcade' && this.playerMode === '2p' && this.player2) {
      hero.reviveTotal = 18.0;
      hero.reviveTimer = 18.0;
      hero.reformDuration = 3.0;
    } else {
      hero.reviveTotal = 0;
      hero.reviveTimer = 0;
      hero.reformDuration = 0;
    }

    const isHumanoid = (hero.activeChar === 'steven' || hero.activeChar === 'connie');
    hero.fallenType = isHumanoid ? 'lie_down' : 'poofed';

    if (isHumanoid) {
      this.audio.playSfx('hit');
      this.particles.addSparkle(hero.x, hero.y - 25, '#fbbf24', 14, 4);
    } else {
      this.audio.playSfx('poof');
      const gemColors = {
        garnet: '#ef4444',
        amethyst: '#a855f7',
        pearl: '#38bdf8',
        bismuth: '#f97316',
        peridot: '#22c55e',
        lapis: '#0ea5e9',
        rose: '#f43f5e',
        jasper: '#ea580c'
      };
      const col = gemColors[hero.activeChar] || '#c084fc';
      this.particles.addPoof(hero.x, hero.y - 30, '#ffffff');
      this.particles.addPoof(hero.x, hero.y - 30, col);
      this.particles.addSparkle(hero.x, hero.y - 25, col, 20, 6);
    }

    this.checkTeamWipe();
  }

  updateArcadeCoopRevival(dt) {
    if (this.gameMode !== 'arcade' || this.playerMode !== '2p' || !this.player2) return;
    if (this.player.isFallen && this.player2.isFallen) return;

    const pair = [this.player, this.player2];
    for (const hero of pair) {
      if (!hero || !hero.isFallen || !(hero.reviveTimer > 0)) continue;
      hero.reviveTimer = Math.max(0, hero.reviveTimer - dt);
      const reformWin = hero.reformDuration || 3.0;
      if (hero.reviveTimer > 0 && hero.reviveTimer <= reformWin) {
        if (!hero.isReforming) {
          hero.isReforming = true;
          if (this.audio) this.audio.playSfx('weaponSummon');
        }
        hero.reformProgress = Math.max(0, Math.min(1, (reformWin - hero.reviveTimer) / reformWin));
        if (this.particles && Math.random() < 0.35) {
          const glowCol = (hero.activeChar === 'connie') ? '#f472b6' : '#ffffff';
          this.particles.addSparkle(hero.x + (Math.random() - 0.5) * 34, hero.y - 22 - Math.random() * 44, glowCol, 2, 2.2);
        }
      } else if (hero.reviveTimer <= 0) {
        this.completeArcadeCoopRevival(hero);
      }
    }
  }

  completeArcadeCoopRevival(hero) {
    if (!hero || !hero.isFallen) return;
    const isP2 = (hero.playerId === 'p2');
    const wasConnie = (hero.activeChar === 'connie');
    hero.revive(this.audio, this.particles);
    if (wasConnie) {
      // Steven Lion/Lars lore: reviving human Connie infuses her with cotton-candy pink energy!
      hero.isPinkRevived = true;
      if (this.particles) {
        this.particles.addHolyHeal(hero.x, hero.y, '#f472b6');
        this.particles.addSparkle(hero.x, hero.y - 35, '#fbcfe8', 28, 7);
        this.particles.addRosePetals(hero.x, hero.y - 30, 18);
      }
    }
    this.healPlayerHearts(isP2, this.maxHearts);
    this.updateHUD();
  }

  checkTeamWipe() {
    // 1v1 Local Versus Mode: single knockout ends the round (Best of 3)
    if (this.gameMode === 'versus' && this.player2) {
      if (this.versusRoundOver) return;
      if (this.currentHearts <= 0 || this.currentHeartsP2 <= 0) {
        this.versusRoundOver = true;
        const winner = (this.currentHeartsP2 <= 0 && this.currentHearts > 0) ? 'p1'
          : (this.currentHearts <= 0 && this.currentHeartsP2 > 0) ? 'p2'
            : ((this.heartHpP1 || 0) >= (this.heartHpP2 || 0) ? 'p1' : 'p2');
        this.finishVersusRound(winner);
      }
      return;
    }

    if (this.playerMode === '2p' && this.player2) {
      if (this.currentHearts <= 0 && this.currentHeartsP2 <= 0) {
        if (!this.gameOverTimerActive) {
          this.gameOverTimerActive = true;
          this.scheduleGameEvent(1.8, () => {
            if (this.state === 'playing') {
              this.gameOverTimerActive = false;
              this.handleGameOver();
            }
          });
        }
      }
    } else {
      if (this.currentHearts <= 0) {
        // 1P Tag-Team Emergency Tag-In: if partner still has HP, auto-swap them in once per run!
        if (this.partnerChar1P && (this.reserveHeartHp1P || 0) > 0 && !this.emergencyTagUsed) {
          this.emergencyTagUsed = true;
          this.player.isFallen = false;
          this.player.fallenType = null;
          this.swapTagPartner(true);
          this.showCombatBadge('★ EMERGENCY TAG-IN!', '#fde047', 1.6);
          return;
        }
        if (!this.gameOverTimerActive) {
          this.gameOverTimerActive = true;
          this.scheduleGameEvent(1.8, () => {
            if (this.state === 'playing') {
              this.gameOverTimerActive = false;
              this.handleGameOver();
            }
          });
        }
      }
    }
  }

  gameLoop(currentTime) {
    try {
      // Frame Rate Limit enforcement (30 / 60 / 120 FPS, or 0 = UNLIMITED) across all active views
      if (this.targetFps > 0) {
        const minFrameMs = 1000 / this.targetFps;
        if (!this._lastRenderedFrameTime) this._lastRenderedFrameTime = currentTime;
        const elapsedMs = currentTime - this._lastRenderedFrameTime;
        if (elapsedMs < minFrameMs * 0.94) {
          requestAnimationFrame((t) => this.gameLoop(t));
          return;
        }
        // Advance cleanly without 1-2-1-2 phase drift
        this._lastRenderedFrameTime = (elapsedMs > minFrameMs * 2) ? currentTime : (this._lastRenderedFrameTime + minFrameMs);
      } else {
        this._lastRenderedFrameTime = currentTime;
      }

      if (!this.lastTime) this.lastTime = currentTime;
      const rawDt = (currentTime - this.lastTime) / 1000;
      this.lastTime = currentTime;
      if (rawDt > 0.001 && rawDt < 0.5) {
        const instFps = 1 / rawDt;
        this.currentFps = Math.round((this.currentFps || 60) * 0.88 + instFps * 0.12);
        this._perfFps = (this._perfFps || 60) * 0.85 + instFps * 0.15;
      }
      const dt = Math.min(Math.max(rawDt, 0.001), 0.04);

      // Coordinate and Camera Sanity Guards (Prevent NaN physics explosion)
      if (isNaN(this.cameraX)) this.cameraX = 0;
      if (this.player) {
        if (isNaN(this.player.x)) this.player.x = 220;
        if (isNaN(this.player.y)) this.player.y = this.groundY;
        if (isNaN(this.player.vx)) this.player.vx = 0;
        if (isNaN(this.player.vy)) this.player.vy = 0;
      }
      if (this.player2) {
        if (isNaN(this.player2.x)) this.player2.x = 340;
        if (isNaN(this.player2.y)) this.player2.y = this.groundY;
        if (isNaN(this.player2.vx)) this.player2.vx = 0;
        if (isNaN(this.player2.vy)) this.player2.vy = 0;
      }

      if (this.hitShake > 0) {
        this.hitShake = Math.max(0, this.hitShake - dt * 26);
      }
      if (Math.abs(this.shakeDirX) > 0.1 || Math.abs(this.shakeDirY) > 0.1) {
        this.shakeDirX *= Math.pow(0.0008, dt);
        this.shakeDirY *= Math.pow(0.0008, dt);
      } else {
        this.shakeDirX = 0;
        this.shakeDirY = 0;
      }
      if (this.combatBadgeTimer > 0) {
        this.combatBadgeTimer = Math.max(0, this.combatBadgeTimer - dt);
      }

      if (this.state === 'playing') {
        const tUpd = performance.now();
        this.update(dt);
        const updMs = performance.now() - tUpd;
        this._perfUpdateMs = (this._perfUpdateMs || 0) * 0.85 + updMs * 0.15;
      }

      this._perfParticleCount = (this.particles && this.particles.particles) ? this.particles.particles.length : 0;
      this._perfEnemyCount = (this.enemyManager && this.enemyManager.enemies) ? this.enemyManager.enemies.length : 0;

      if (this.state !== 'title' && this.state !== 'credits') {
        const tRen = performance.now();
        this.render();
        const renMs = performance.now() - tRen;
        this._perfRenderMs = (this._perfRenderMs || 0) * 0.85 + renMs * 0.15;
      }
    } catch (err) {
      console.error("Game loop error caught:", err);
      this.screenTransition = null;
      this.setVeil(false);
    }
    requestAnimationFrame((t) => this.gameLoop(t));
  }

  update(dt) {
    // Ultimate & Surge Cut-Ins tick even during hitstop freeze-frames for crisp animation
    if (this.ultCutin) {
      this.ultCutin.timer -= dt;
      if (this.ultCutin.timer <= 0) {
        this.ultCutin = null;
      }
    }
    if (this.surgeCutin) {
      this.surgeCutin.timer -= dt;
      if (this.surgeCutin.timer <= 0) {
        this.surgeCutin = null;
      }
    }

    // Crisp Hitstop Freeze-Frame: freeze hero/enemy/projectile motion while keeping sparks & micro-shake alive
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      if (this.screenShakeTimer > 0) this.screenShakeTimer = Math.max(0, this.screenShakeTimer - dt);
      if (this.particles && typeof this.particles.update === 'function') {
        this.particles.update(dt * 0.25);
      }
      return;
    }

    // Portrait cut-in: the world keeps flowing, just in slow motion, so the run
    // never stalls. The timer itself runs on real time.
    if (this.cutinActive) {
      this.cutinTimer -= dt;
      if (this.cutinTimer <= 0) {
        this.endCutin();
      } else {
        dt *= (this.cutinSlowFactor || 0.22);
      }
    }

    this.environment.update(dt);
    this.particles.update(dt);

    if (this._countdownBoomFlash > 0) {
      this._countdownBoomFlash = Math.max(0, this._countdownBoomFlash - dt);
    }

    if (this.countdownActive) {
      this.countdownTimer = Math.max(0, (this.countdownTimer || 0) - dt);
      const curInt = Math.ceil(this.countdownTimer);
      if (curInt >= 1 && curInt <= 3 && curInt < (this._countdownLastInt || 4)) {
        this._countdownLastInt = curInt;
        if (this.audio) this.audio.playSfx('countdownTick');
      }
      if (this.countdownTimer <= 0) {
        this.countdownActive = false;
        this._countdownBoomFlash = 0.75;
        if (this.audio) this.audio.playSfx('countdownBoom');
        const cb = this._countdownOnComplete;
        this._countdownOnComplete = null;
        if (typeof cb === 'function') cb();
      } else {
        this._updateCamera(dt);
        const idleKeys = {
          left: false, right: false, up: false, jump: false,
          down: false, shield: false,
          attack: false, special: false, skill: false, dodge: false, bubble: false
        };
        const cdPlatforms = this.environment.getPlatformsForStage(this.stageIndex, this.gameMode === 'practice');
        if (this.player) {
          this.player.inputBuffer = null;
          this.player.update(dt, idleKeys, this.audio, this.particles, this.projectiles, this.pickups, cdPlatforms);
        }
        if (this.playerMode === '2p' && this.player2) {
          this.player2.inputBuffer = null;
          this.player2.update(dt, idleKeys, this.audio, this.particles, this.projectiles, this.pickups, cdPlatforms);
        }
        return;
      }
    }

    this.pollGamepads();
    this.updateHazards(dt);

    // Pause-safe Delta-Time Scheduled Events (replaces gameplay setTimeouts)
    if (this.scheduledEvents && this.scheduledEvents.length > 0) {
      for (let si = this.scheduledEvents.length - 1; si >= 0; si--) {
        const ev = this.scheduledEvents[si];
        ev.delay -= dt;
        if (ev.delay <= 0) {
          this.scheduledEvents.splice(si, 1);
          try { ev.fn(); } catch (e) { console.error('Scheduled event error:', e); }
        }
      }
    }

    // 1P Tag-Team swap cooldown & reserve partner gentle HP recovery (3%/s up to 55%)
    if (this.tagSwapCooldown > 0) {
      this.tagSwapCooldown = Math.max(0, this.tagSwapCooldown - dt);
    }
    if (this.playerMode !== '2p' && this.partnerChar1P && (this.reserveMaxHeartHp1P || 0) > 0 && (this.reserveHeartHp1P || 0) > 0) {
      const cap = this.reserveMaxHeartHp1P * 0.55;
      if (this.reserveHeartHp1P < cap) {
        this.reserveHeartHp1P = Math.min(cap, this.reserveHeartHp1P + this.reserveMaxHeartHp1P * 0.03 * dt);
      }
    }

    // 1v1 Local Versus Mode round timer
    if (this.gameMode === 'versus' && !this.versusRoundOver && !this.dialogueActive) {
      this.versusTimer = Math.max(0, (this.versusTimer || 0) - dt);
      if (this.versusTimer <= 0) {
        this.versusRoundOver = true;
        const p1Ratio = (this.heartHpP1 || 0) / Math.max(1, this.maxHeartHpP1 || 1);
        const p2Ratio = (this.heartHpP2 || 0) / Math.max(1, this.maxHeartHpP2 || 1);
        this.finishVersusRound(p1Ratio >= p2Ratio ? 'p1' : 'p2');
      }
    }

    if (this.dialogueActive) {
      this.dialogueAutoTimer = (this.dialogueAutoTimer || 0) + dt;
      if (this.dialogueAutoTimer > 7) this.advanceDialogue();
      return;
    }
    if (this.screenTransition) {
      this.updateScreenTransition(dt);
      return;
    }

    // Boss gate: walk to the right edge when you are ready (or auto in arcade mode).
    if (this.isWaitingForBoss) {
      this.bossGatePulse = (this.bossGatePulse || 0) + dt;
      if (this.bossGateAutoTimer > 0) {
        this.bossGateAutoTimer -= dt;
        if (this.bossGateAutoTimer <= 0) this.enterBossArena();
      } else if (this.player && this.player.x > this.stageWidth - 140) {
        this.enterBossArena();
      }
    }

    // Episode Clear Warp Pad: player keeps full manual control; walk right to Warp Pad or press Enter/Space after 1.2s
    if (this.isWaitingForStageExit) {
      this.stageExitTimer = (this.stageExitTimer || 0) + dt;
      this.stageExitPulse = (this.stageExitPulse || 0) + dt;
      const p1AtWarp = !!(this.player && this.player.x >= this.stageWidth - 220);
      const p2AtWarp = !!(this.playerMode === '2p' && this.player2 && this.player2.x >= this.stageWidth - 220);
      if (p1AtWarp || p2AtWarp) {
        this.enterNextStageWarp();
      }
    }

    if (this.isTransitioning) {
      // Delta-time driven stage transition: Immune to browser background throttling & inactivity!
      if (this.transitionTimer > 0) {
        this.transitionTimer -= dt;
        if (this.transitionTimer <= 0) {
          const banner = document.getElementById('stageClearBanner');
          if (banner) banner.style.display = 'none';
          this.stageIndex++;
          const stageHeal = (this.enemyManager.stageHeal ?? -1);
          if (stageHeal < 0) {
            this.initPlayerHeartPools();
          } else {
            this.healPlayerHearts(false, stageHeal);
            if (this.player2) this.healPlayerHearts(true, stageHeal);
          }
          this.player.revive(this.audio, this.particles);
          if (this.player2) this.player2.revive(this.audio, this.particles);
          this.isTransitioning = false;
          this.updateHUD();
          if (this.gameMode === 'story') {
            this.startStoryEpisodeFlow(this.stageIndex);
          } else {
            this.startStageWave();
          }
        }
      }
      return;
    }

    const platforms = this.environment.getPlatformsForStage(this.stageIndex, this.gameMode === 'practice');

    // Combo Timer Decay
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.comboTimer = 0;
        this.comboHits = 0;
        this.comboDamage = 0;
        const cDisp = document.getElementById('comboDisplay');
        if (cDisp) cDisp.style.display = 'none';
      }
    }

    // In Practice Mode: Rapid Overdrive charging so moves can be tested continuously
    if (this.gameMode === 'practice') {
      if (!this.isOverdriveActive) {
        this.starPowerMeter = Math.min(100, this.starPowerMeter + dt * 45);
      }
      if (this.playerMode === '2p' && !this.isOverdriveActiveP2) {
        this.starPowerMeterP2 = Math.min(100, (this.starPowerMeterP2 || 0) + dt * 45);
      }
      if (!this.isFused && !this.isHyperAttack) {
        this.fusionEnergy = Math.min(100, (this.fusionEnergy || 0) + dt * 50);
      }
      this.updatePracticeTrials(dt);
    }

    this._updateCamera(dt);

    // Update Plants vs Zombies style wave progression bar
    this.updateWaveLine();

    // Update Canonical Gem Fusion Timer
    if (this.isFused) {
      this.fusionTimer = Math.max(0, this.fusionTimer - dt);
      this.hyperAttackTimer = this.isHyperAttack ? Math.max(0, this.hyperAttackTimer) : 0;
      this.updateFusionHUD();
      if (this.fusionTimer <= 0) {
        this.unfuseGems();
      }
    }

    // 0. Update Overdrive States
    if (this.isOverdriveActive) {
      this.overdriveTimer -= dt;
      if (this.overdriveTimer <= 0) {
        this.isOverdriveActive = false;
        this.overdriveTimer = 0;
        if (!this.isFused || !this.isOverdriveActiveP2) {
          this.player.deactivatePinkOverdrive();
        }
      }
    }

    if (this.isOverdriveActiveP2 && this.player2) {
      this.overdriveTimerP2 -= dt;
      if (this.overdriveTimerP2 <= 0) {
        this.isOverdriveActiveP2 = false;
        this.overdriveTimerP2 = 0;
        this.player2.deactivatePinkOverdrive();
        if (this.isFused && !this.isOverdriveActive) {
          this.player.deactivatePinkOverdrive();
        }
      }
    }

    if (this.isFused && this.player) {
      const fusedOdMax = Math.max(
        this.isOverdriveActive ? (this.overdriveTimer || 0) : 0,
        this.isOverdriveActiveP2 ? (this.overdriveTimerP2 || 0) : 0
      );
      if (fusedOdMax > 0) {
        this.player.isPinkOverdrive = true;
        this.player.pinkOverdriveTimer = Math.max(this.player.pinkOverdriveTimer || 0, fusedOdMax);
        this.player.dualOverdrive = !!(this.isOverdriveActive && this.isOverdriveActiveP2);
      } else {
        this.player.dualOverdrive = false;
      }
    }
    this.updateHUD();

    // Synergy Buff Timer (Post-Fusion Tag Team Power Surge)
    if (this.synergyBuffTimer > 0) {
      this.synergyBuffTimer -= dt;
      this.player.hasSynergyBuff = true;
      if (this.player2) this.player2.hasSynergyBuff = true;
      if (Math.random() < 0.3) {
        this.particles.addSparkle(this.player.x, this.player.y - 30, '#ffd700', 4, 2);
        if (this.player2) this.particles.addSparkle(this.player2.x, this.player2.y - 30, '#38bdf8', 4, 2);
      }
    } else {
      this.player.hasSynergyBuff = false;
      if (this.player2) this.player2.hasSynergyBuff = false;
    }

    // --- WAVE CONTROLLER (Delta-Time Driven, Immune to Pauses & Idling) ---
    if (!this.isTransitioning && this.gameMode === 'arcade' && this.stageIndex > 0) {
      if (this.waveSpawnQueue && this.waveSpawnQueue.length > 0) {
        for (let q = this.waveSpawnQueue.length - 1; q >= 0; q--) {
          const item = this.waveSpawnQueue[q];
          item.timer -= dt;
          if (item.timer <= 0) {
            this.enemyManager.spawnEnemy(item.type, item.spawnX);
            this.waveSpawnQueue.splice(q, 1);
          }
        }
      }
      if ((!this.waveSpawnQueue || this.waveSpawnQueue.length === 0) && this.enemyManager.enemies.length === 0 && !this.arcadeWavePending) {
        if (!this.isWaitingForWaveClear) {
          this.isWaitingForWaveClear = true;
          this.waveClearTimer = 0.65;
        } else {
          this.waveClearTimer -= dt;
          if (this.waveClearTimer <= 0) {
            this.isWaitingForWaveClear = false;
            this.onArcadeWaveCleared();
          }
        }
      } else {
        this.isWaitingForWaveClear = false;
      }
    } else if (!this.isTransitioning && this.gameMode === 'story' && this.stageIndex > 0) {
      // 1. Process wave spawn queue
      if (this.waveSpawnQueue && this.waveSpawnQueue.length > 0) {
        for (let q = this.waveSpawnQueue.length - 1; q >= 0; q--) {
          const item = this.waveSpawnQueue[q];
          item.timer -= dt;
          if (item.timer <= 0) {
            this.enemyManager.spawnEnemy(item.type, item.spawnX);
            this.waveSpawnQueue.splice(q, 1);
          }
        }
      }

      // 2. Boss spawning timer
      if (this.isBossSpawning) {
        this.bossSpawnTimer -= dt;
        if (this.bossSpawnTimer <= 0) {
          this.isBossSpawning = false;
          const epData = EPISODE_WAVES[this.stageIndex];
          if (epData) {
            this.enemyManager.spawnEnemy(epData.boss, 1350);
            const bossHud = document.getElementById('bossHud');
            if (bossHud) {
              bossHud.style.display = 'flex';
              bossHud.classList.add('story-mode-boss');
              const nameEl = document.getElementById('bossName');
              if (nameEl) nameEl.textContent = epData.bossName;
            }
          }
        }
      }

      // 3. Wave clearance check & progression
      const epData = EPISODE_WAVES[this.stageIndex];
      if (epData && !this.isBossSpawning && (!this.waveSpawnQueue || this.waveSpawnQueue.length === 0)) {
        if (this.waveIndex < epData.waves.length) {
          if (this.enemyManager.enemies.length === 0) {
            if (!this.isWaitingForWaveClear) {
              this.isWaitingForWaveClear = true;
              this.waveClearTimer = 1.2;
            } else {
              this.waveClearTimer -= dt;
              if (this.waveClearTimer <= 0) {
                this.isWaitingForWaveClear = false;
                // Waves flow straight into each other — no walking off screen.
                // Only the run up to a boss asks the player to walk right, manually.
                if (this.waveIndex >= epData.waves.length - 1) {
                  this.openBossGate();
                } else {
                  this.prepareWave(this.waveIndex + 1);
                }
              }
            }
          } else {
            this.isWaitingForWaveClear = false;
          }
        }
      }
    }

    // 1. Update Players (or Tag-Team Hyper Fusion Attack)
    if (this.isHyperAttack) {
      this.updateHyperAttack(dt, platforms);
    } else if (this.isFused && this.playerMode === '2p' && this.player2) {
      // 2-Player Co-Op Fusion: Shared movement and divided skills!
      const sharedKeys = {
        left: this.keysP1.left || this.keysP2.left,
        right: this.keysP1.right || this.keysP2.right,
        sprint: this.keysP1.sprint || this.keysP2.sprint,
        jump: this.keysP1.jump || this.keysP2.jump,
        down: this.keysP1.down || this.keysP2.down,
        shield: this.keysP1.shield || this.keysP2.shield,
        dodge: this.keysP1.dodge || this.keysP2.dodge,
        attack: this.keysP1.attack,
        special: this.keysP1.special,
        skill: this.keysP1.skill,
        overdrive: this.keysP1.overdrive
      };

      this.player.update(dt, sharedKeys, this.audio, this.particles, this.projectiles, this.pickups, platforms);
      this.tagPlayerProjectiles(this.player);

      // Keep Player 2 synced with Fusion
      this.player2.x = this.player.x;
      this.player2.y = this.player.y;
      this.player2.vx = this.player.vx;
      this.player2.vy = this.player.vy;
      this.player2.facing = this.player.facing;
      this.player2.isMergedInFusion = true;

      // Tick P2 Fusion Cooldowns
      if (this.player2AttackCooldown > 0) this.player2AttackCooldown -= dt;
      if (this.player2SpecialCooldown > 0) this.player2SpecialCooldown -= dt;
      if (this.player2SkillCooldown > 0) this.player2SkillCooldown -= dt;

      // Process Player 2 Fusion Actions
      if (this.keysP2.attack && (this.player2AttackCooldown || 0) <= 0) {
        this.executePlayer2FusionAction('j');
      }
      if (this.keysP2.special && (this.player2SpecialCooldown || 0) <= 0) {
        this.executePlayer2FusionAction('k');
      }
      if (this.keysP2.skill && (this.player2SkillCooldown || 0) <= 0) {
        this.executePlayer2FusionAction('l');
      }
    } else {
      this.player.update(dt, this.keysP1, this.audio, this.particles, this.projectiles, this.pickups, platforms);
      this.tagPlayerProjectiles(this.player);

      if (this.playerMode === '2p' && this.player2) {
        this.player2.update(dt, this.keysP2, this.audio, this.particles, this.projectiles, this.pickups, platforms);
        this.tagPlayerProjectiles(this.player2);
      }
    }

    // 1b. 2P Arcade Co-Op Automatic 18s Revival + 3s Reformation
    this.updateArcadeCoopRevival(dt);

    // 2. Update Pickups
    const players = [this.player];
    if (this.playerMode === '2p' && this.player2) players.push(this.player2);

    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.life -= dt;

      // Magnetic Suction toward nearest player (Reference: coinpickup.mp4)
      let closestPl = null;
      let closestDist = 220;
      for (const pl of players) {
        const d = Math.hypot(p.x - pl.x, (p.y - 12) - (pl.y - 30));
        if (d < closestDist) {
          closestDist = d;
          closestPl = pl;
        }
      }

      if (closestPl) {
        p.isMagnetized = true;
        const dx = closestPl.x - p.x;
        const dy = (closestPl.y - 25) - p.y;
        const dist = Math.hypot(dx, dy) || 1;
        const pullSpeed = Math.min(850, 320 + (220 - dist) * 3.5);
        p.vx = (p.vx || 0) * 0.88 + (dx / dist) * pullSpeed * dt * 4;
        p.vy = (p.vy || 0) * 0.88 + (dy / dist) * pullSpeed * dt * 4;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (Math.random() < 0.35) {
          this.particles.addSparkle(p.x, p.y, '#ffd700', 1, 0.4);
        }
      }

      let nearPlayer = null;
      for (const pl of players) {
        if (Math.hypot(p.x - pl.x, p.y - pl.y) < 38) {
          nearPlayer = pl;
          break;
        }
      }

      if (nearPlayer) {
        if (p.type === 'cookie' || p.type === 'heart') {
          if (!nearPlayer.isFallen) {
            this.healPlayerHearts(nearPlayer.playerId === 'p2', 1);
            this.particles.addCollectBurst(nearPlayer.x, nearPlayer.y - 26, '#ff86e6');
            this.particles.addDamageText(nearPlayer.x, nearPlayer.y - 50, '+1 HEART', false, '#ff2a6d');
            this.audio.playSfx('cookie');
            this.score += 150;
            this.addFusionSync(15);
            this.pickups.splice(i, 1);
            this.updateHUD();
          }
        } else {
          this.audio.playSfx('coin');
          this.score += 150;
          this.addFusionSync(15);
          this.pickups.splice(i, 1);
          this.updateHUD();
        }
      } else if (p.life <= 0) {
        this.pickups.splice(i, 1);
      }
    }

    // 3. Update Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (p.homing && p.type.startsWith('enemy')) {
        // Steer toward the nearest living player (fair in 2P Co-Op)
        let livingTarget = null;
        let bestDist = Infinity;
        for (const pl of players) {
          if (pl.isFallen) continue;
          const d = Math.hypot(pl.x - p.x, (pl.y - 36) - p.y);
          if (d < bestDist) {
            bestDist = d;
            livingTarget = pl;
          }
        }
        if (livingTarget) {
          const tx = livingTarget.x - p.x;
          const ty = (livingTarget.y - 36) - p.y;
          const d = Math.hypot(tx, ty) || 1;
          const spd = Math.hypot(p.vx || 0, p.vy || 0) || 280;
          const steer = Math.min(1, dt * (p.homing / 110));
          p.vx = (p.vx || 0) + ((tx / d) * spd - (p.vx || 0)) * steer;
          p.vy = (p.vy || 0) + ((ty / d) * spd - (p.vy || 0)) * steer;
        }
      }
      if (p.homing && this.enemyManager && this.enemyManager.enemies && this.enemyManager.enemies.length > 0 && !p.type.startsWith('enemy')) {
        let bestE = null;
        let bestDist = 860;
        for (const e of this.enemyManager.enemies) {
          if (e.isPoofed) continue;
          const ey = e.y - (e.height || 50) * 0.5;
          const dist = Math.hypot(e.x - p.x, ey - p.y);
          if (dist < bestDist) {
            bestDist = dist;
            bestE = e;
          }
        }
        if (bestE) {
          const tx = bestE.x - p.x;
          const ty = (bestE.y - (bestE.height || 50) * 0.5) - p.y;
          const d = Math.hypot(tx, ty) || 1;
          const spd = Math.hypot(p.vx || 0, p.vy || 0) || 880;
          const steer = Math.min(1, dt * (p.homing / 110));
          p.vx = (p.vx || 0) + ((tx / d) * spd - (p.vx || 0)) * steer;
          p.vy = (p.vy || 0) + ((ty / d) * spd - (p.vy || 0)) * steer;
        }
      }
      if (p.followEnemy) {
        const fe = p.followEnemy;
        if (!fe || fe.isPoofed || fe.isPoofing || (fe.hurtTimer || 0) > 0) {
          p.life = 0;
        } else {
          p.x = fe.x + (fe.facing || 1) * (p.offsetX || 36);
          p.y = fe.y + (p.offsetY || -36);
        }
      } else if (p.followOwner) {
        if (p.followOwner.isFallen) {
          p.life = 0;
        } else {
          p.x = p.followOwner.x + (p.followOwner.facing || 1) * (p.offsetX || 32);
          p.y = p.followOwner.y + (p.offsetY || -36);
          if (p.deflectEnemyShots) {
            for (const ep of this.projectiles) {
              if (ep !== p && ep.type && ep.type.startsWith('enemy') && Math.hypot(ep.x - p.x, ep.y - p.y) < 86) {
                ep.life = 0;
                if (this.particles) {
                  this.particles.addHitSpark(ep.x, ep.y, '#f472b6', 18, 0);
                  this.particles.addDamageText(ep.x, ep.y - 24, '⚔️ DEFLECT!', false, '#fbcfe8');
                }
              }
            }
          }
        }
      } else {
        if (p.gravity) {
          p.vy = (p.vy || 0) + p.gravity * dt;
        }
        p.x += (p.vx || 0) * dt;
        p.y += (p.vy || 0) * dt;
      }
      // Arcing Molten Hammer ground slam shockwave (Bismuth [K])
      if (p.gravity && p.y >= this.groundY - 12 && p.type === 'bismuthAnvil') {
        p.y = this.groundY - 12;
        p.life = 0;
        if (this.particles) {
          this.particles.addHammerQuake(p.x, this.groundY, '#f97316');
          this.particles.addExplosion(p.x, this.groundY - 10, '#fbbf24', 18);
        }
        if (this.enemyManager && this.enemyManager.enemies) {
          for (const e of this.enemyManager.enemies) {
            if (!e.isPoofed && Math.abs(e.x - p.x) < 125 && Math.abs(e.y - this.groundY) < 95) {
              e.hp = Math.max(0, e.hp - Math.round((p.damage || 45) * 0.75));
              e.hurtTimer = 0.45;
              e.vy = -190;
              if (this.particles) this.particles.addDamageText(e.x, e.y - 52, '🔥 LAVA QUAKE!', true, '#fb923c');
            }
          }
        }
      }
      p.life -= dt;
      if (p._vfxTickCooldown > 0) p._vfxTickCooldown = Math.max(0, p._vfxTickCooldown - dt);

      if (p.type === 'holoPearl') {
        p.sparkleTimer = (p.sparkleTimer || 0) + dt;
        if (p.sparkleTimer >= 0.08) {
          p.sparkleTimer = 0;
          this.particles.addSparkle(p.x - (p.facing || 1) * 18, p.y + 12, p.isOverdrive ? '#f472b6' : '#67e8f9', 4, 3);
        }
      }

      if (p.type.startsWith('enemy')) {
        for (const pl of players) {
          if (pl.isFallen) continue;
          if (p._hitSet && p._hitSet.has(pl)) continue;
          let hit = false;
          if (p.width && p.height) {
            // Rectangular AABB hit check against player hurtbox (makes ground waves jumpable & high beams duckable!)
            const hb = typeof pl.getHurtbox === 'function'
              ? pl.getHurtbox()
              : { x: pl.x - 18, y: pl.y - 64, w: 36, h: 64 };
            const px1 = p.x - p.width * 0.5;
            const py1 = p.y - p.height * 0.5;
            hit = (px1 < hb.x + hb.w && px1 + p.width > hb.x && py1 < hb.y + hb.h && py1 + p.height > hb.y);
          } else {
            const hitRad = p.radius || 15;
            const dist = Math.hypot(p.x - pl.x, p.y - (pl.y - 35));
            hit = (dist < hitRad + 18);
          }
          if (hit) {
            const hitOpts = {
              unblockable: !!p.unblockable,
              heavy: !!p.heavy,
              guardBreak: !!p.guardBreak,
              attackerX: p.followEnemy ? p.followEnemy.x : p.x
            };
            const damaged = pl.takeDamage(p.damage || 1, this.particles, this.audio, hitOpts);
            if (damaged) {
              if (hitOpts.guardBreak) {
                this.triggerHitstop(0.075, 4.8);
              } else if (hitOpts.heavy) {
                this.triggerHitstop(0.052, 3.2);
              }
              const heartsLeft = this.damagePlayerHearts(pl, p.damage || 1, pl._lastMitigatedHpLoss);
              if (heartsLeft <= 0) {
                this.knockoutOrPoofPlayer(pl);
              }
              this.updateHUD();
              this.checkTeamWipe();
            }
            if (p.type === 'enemyMeleeHit' || p.pierce) {
              if (!p._hitSet) p._hitSet = new Set();
              p._hitSet.add(pl);
            } else {
              this.projectiles.splice(i, 1);
              break;
            }
          }
        }
      }

      if (p.life <= 0 && this.projectiles[i] === p) {
        this.projectiles.splice(i, 1);
      }
    }

    // 4. Update Enemies (or 1v1 Local Versus PvP Combat Solver)
    if (this.gameMode === 'versus') {
      if (!this.versusRoundOver) {
        this.checkPvPHitCollisions(dt);
      }
    } else {
      this.enemyManager.update(dt, this.player, this.audio, this.particles, this.projectiles, (poofedEnemy) => {
        this.score += poofedEnemy.isBoss ? 1500 : 300;
        this.addFusionSync(poofedEnemy.isBoss ? 25 : 15);
        this.updateHUD();
      }, platforms, this.player2);
    }

    // Player Defeat Verification (Steven/Connie Down, Gems Poofed)
    if (this.currentHearts <= 0 && !this.player.isFallen) {
      this.knockoutOrPoofPlayer(this.player);
    }
    if (this.player2 && this.currentHeartsP2 <= 0 && !this.player2.isFallen) {
      this.knockoutOrPoofPlayer(this.player2);
    }

    // 5. Gem Bubbling: Auto-collect poofed gems on proximity / touch
    this.autoCollectBubbledGems(dt);

    // 6. Action Bar Cooldown Sweeps
    this.updateCooldowns();

    // 7. Victory Check (Story mode only)
    const epData = EPISODE_WAVES[this.stageIndex];
    const wavesFinished = epData ? (this.waveIndex >= epData.waves.length) : true;
    const queueEmpty = !this.waveSpawnQueue || this.waveSpawnQueue.length === 0;

    if (
      !this.isTransitioning &&
      this.gameMode === 'story' &&
      wavesFinished &&
      !this.isBossSpawning &&
      queueEmpty &&
      this.enemyManager.bossDefeated &&
      this.enemyManager.enemies.length === 0
    ) {
      if (this.stageIndex < this.maxStages) {
        this.advanceToNextStage();
      } else {
        this.handleFinalVictory();
      }
    }
  }

  startMatchCountdown(onComplete) {
    this.countdownActive = true;
    this.countdownTimer = 3.0;
    this._countdownLastInt = 4;
    this._countdownOnComplete = typeof onComplete === 'function' ? onComplete : null;
    this._countdownBoomFlash = 0;
    if (this.audio) {
      this.audio.stopMusic();
    }
  }

  _updateCamera(dt) {
    const viewW = this.logicalWidth || 1280;
    const targetCamX = (this.playerMode === '2p' && this.player2)
      ? ((this.player.x + this.player2.x) / 2) - (viewW / 2)
      : this.player.x - (viewW / 2);

    this.cameraX += (targetCamX - this.cameraX) * Math.min(1, dt * 6.5);
    this.cameraX = Math.max(0, Math.min(this.stageWidth - viewW, this.cameraX));

    if (this.zoomImpulseTimer > 0) {
      this.zoomImpulseTimer = Math.max(0, this.zoomImpulseTimer - dt);
      if (this.zoomImpulseTimer <= 0) {
        this.zoomImpulse = 0;
        this.zoomFocusX = null;
        this.zoomFocusY = null;
      }
    }

    let targetZoom = 1.0;
    const anyOverdrive = !!(this.isOverdriveActive || this.isOverdriveActiveP2 || (this.player && this.player.isPinkOverdrive));
    if (this.playerMode === '2p' && this.player2) {
      const pDist = Math.abs(this.player.x - this.player2.x);
      if (pDist > 450) {
        targetZoom = Math.max(0.85, 1.0 - (pDist - 450) * 0.00035);
      } else if (anyOverdrive || this.isFused) {
        targetZoom = 1.07;
      }
    } else {
      if (!this.player.isGrounded && this.player.y < 340) {
        targetZoom = 0.93;
      } else if (anyOverdrive || this.isFused || (this.player.isAttacking && this.player.actionType === 'skill')) {
        targetZoom = 1.11;
      } else {
        const boss = this.enemyManager.enemies.find(e => e.isBoss && !e.isPoofed && !e.isImmortalDummy);
        if (boss && Math.hypot(boss.x - this.player.x, boss.y - this.player.y) < 250) {
          targetZoom = 1.07;
        } else if ((this.comboHits || 0) >= 6) {
          targetZoom = 1.04;
        }
      }
    }
    const desiredZoom = targetZoom + (this.zoomImpulseTimer > 0 ? (this.zoomImpulse || 0) : 0);
    const minZoom = (this.playerMode === '2p' && this.player2) ? 0.85 : 0.92;
    const zoomRate = desiredZoom > (this.cameraZoom || 1.0) ? ((this.ultCutin || this.surgeCutin) ? 13.5 : 7.8) : 4.6;
    this.cameraZoom = (this.cameraZoom || 1.0) + (desiredZoom - (this.cameraZoom || 1.0)) * Math.min(1, dt * zoomRate);
    this.cameraZoom = Math.max(minZoom, Math.min(1.25, this.cameraZoom));

    const defaultFocusX = (this.playerMode === '2p' && this.player2)
      ? ((this.player.x + this.player2.x) / 2)
      : this.player.x;
    const defaultFocusY = (this.playerMode === '2p' && this.player2)
      ? ((this.player.y + this.player2.y) / 2) - 65
      : this.player.y - 88;
    const targetFocusX = (this.zoomImpulseTimer > 0 && typeof this.zoomFocusX === 'number')
      ? (defaultFocusX * 0.45 + this.zoomFocusX * 0.55)
      : defaultFocusX;
    const targetFocusY = (this.zoomImpulseTimer > 0 && typeof this.zoomFocusY === 'number')
      ? (defaultFocusY * 0.45 + this.zoomFocusY * 0.55)
      : defaultFocusY;
    this.camFocusX += (targetFocusX - this.camFocusX) * Math.min(1, dt * 7.5);
    this.camFocusY += (targetFocusY - this.camFocusY) * Math.min(1, dt * 6.5);
  }

  // Native HTML5 Gamepad API Support (Edge-Tracked 1P & 2P Controller Navigation — Zero Stuck Inputs!)
  pollGamepads() {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
    const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
    if (!gamepads) return;
    if (!this._gpPrev) this._gpPrev = { p1: {}, p2: {} };

    const pads = [];
    for (let i = 0; i < gamepads.length; i++) {
      if (gamepads[i] && gamepads[i].connected) pads.push(gamepads[i]);
    }

    const releasePadState = (keys, playerId) => {
      const prev = this._gpPrev[playerId];
      if (!prev || !keys) return;
      for (const k of Object.keys(prev)) {
        if (prev[k] && k in keys) keys[k] = false;
        prev[k] = false;
      }
    };

    if (pads.length === 0) {
      releasePadState(this.keysP1, 'p1');
      releasePadState(this.keysP2, 'p2');
      return;
    }

    const applyPadToKeys = (pad, keys, playerId) => {
      if (!pad || !keys) return;
      const prev = this._gpPrev[playerId] || (this._gpPrev[playerId] = {});
      const stickX = pad.axes[0] || 0;
      const stickY = pad.axes[1] || 0;
      const dpadLeft = !!pad.buttons[14]?.pressed;
      const dpadRight = !!pad.buttons[15]?.pressed;
      const dpadUp = !!pad.buttons[12]?.pressed;
      const dpadDown = !!pad.buttons[13]?.pressed;

      const cur = {
        left: (stickX < -0.3 || dpadLeft),
        right: (stickX > 0.3 || dpadRight),
        up: (stickY < -0.45 || dpadUp),
        jump: !!(pad.buttons[0]?.pressed || stickY < -0.55 || dpadUp),
        down: (stickY > 0.45 || dpadDown),
        attack: !!pad.buttons[2]?.pressed,
        special: !!pad.buttons[1]?.pressed,
        skill: !!pad.buttons[3]?.pressed,
        shield: !!(pad.buttons[4]?.pressed || pad.buttons[6]?.pressed),
        dodge: !!(pad.buttons[5]?.pressed || pad.buttons[7]?.pressed)
      };

      for (const k of Object.keys(cur)) {
        if (cur[k]) {
          keys[k] = true;
          if (!prev[k]) {
            if (k === 'attack') this.triggerSlotAnimation(playerId === 'p2' ? 'slotP2_J' : 'slotJ');
            if (k === 'special') this.triggerSlotAnimation(playerId === 'p2' ? 'slotP2_K' : 'slotK');
            if (k === 'skill') this.triggerSlotAnimation(playerId === 'p2' ? 'slotP2_L' : 'slotL');
            if (k === 'dodge') this.triggerSlotAnimation(playerId === 'p2' ? 'slotP2_I' : 'slotI');
          }
        } else if (prev[k]) {
          // Only release if gamepad was holding this key (preserves simultaneous keyboard holds)
          keys[k] = false;
        }
        prev[k] = cur[k];
      }

      // Edge-triggered Select (Overdrive / Tag Swap) & Start (Fusion / Assist)
      const btnSelect = !!pad.buttons[8]?.pressed;
      const btnStart = !!pad.buttons[9]?.pressed;
      if (btnSelect && !prev._select) {
        this.activatePinkOverdrive(playerId);
      }
      if (btnStart && !prev._start) {
        if (this.playerMode === '2p' || this.partnerChar1P) {
          this.triggerFusion();
        } else {
          this.activatePinkOverdrive(playerId);
        }
      }
      prev._select = btnSelect;
      prev._start = btnStart;
    };

    if (this.playerMode === '2p' && pads.length >= 2) {
      applyPadToKeys(pads[0], this.keysP1, 'p1');
      applyPadToKeys(pads[1], this.keysP2, 'p2');
    } else if (this.playerMode === '2p' && pads.length === 1) {
      releasePadState(this.keysP1, 'p1');
      applyPadToKeys(pads[0], this.keysP2, 'p2');
    } else {
      applyPadToKeys(pads[0], this.keysP1, 'p1');
      releasePadState(this.keysP2, 'p2');
    }
  }

  // Interactive Stage Hazards & Level Gimmicks Update
  updateHazards(dt) {
    const hazards = this.environment.getHazardsForStage(this.stageIndex, this.gameMode === 'practice');
    if (!hazards || hazards.length === 0) return;

    const players = [this.player];
    if (this.playerMode === '2p' && this.player2) players.push(this.player2);

    for (const h of hazards) {
      if (h.type === 'bounce_pad') {
        for (const pl of players) {
          if (pl.isFallen) continue;
          if (pl.x >= h.x - 10 && pl.x <= h.x + h.width + 10 && Math.abs(pl.y - h.y) < 22 && pl.vy >= 0) {
            pl.vy = -1050;
            pl.isGrounded = false;
            pl.canDoubleJump = true;
            if (this.audio) this.audio.playSfx('bounce');
            if (this.particles) {
              this.particles.addSparkle(pl.x, pl.y, h.color || '#f472b6', 16, 5);
              this.particles.addDamageText(pl.x, pl.y - 45, '★ SUPER BOUNCE!', true, '#f472b6');
            }
          }
        }
      } else if (h.type === 'pillar' && h.hp > 0) {
        if (h._hitCooldown > 0) h._hitCooldown -= dt;
        if ((h._hitCooldown || 0) <= 0) {
          for (const pl of players) {
            if (pl.isAttacking && Math.abs(pl.x - (h.x + h.width / 2)) < 65 && Math.abs(pl.y - (h.y + h.height / 2)) < 75) {
              h.hp -= 20;
              h._hitCooldown = 0.28;
              if (this.particles) this.particles.addDebris(h.x + h.width / 2, h.y + 35, '#94a3b8', 5);
              if (h.hp <= 0 && !h.crumbled) {
                h.crumbled = true;
                if (this.audio) {
                  this.audio.playSfx('explosion');
                  this.audio.playSfx('subBass');
                }
                if (this.particles) {
                  this.particles.addExplosion(h.x + h.width / 2, h.y + h.height / 2, '#cbd5e1', 22);
                  this.particles.addShockwaveRing(h.x + h.width / 2, this.groundY, 160, '#cbd5e1', 4.0);
                }
                if (this.enemyManager && this.enemyManager.enemies) {
                  for (let ei = 0; ei < this.enemyManager.enemies.length; ei++) {
                    const e = this.enemyManager.enemies[ei];
                    if (Math.hypot(e.x - (h.x + h.width / 2), e.y - this.groundY) < 180) {
                      e.stunTimer = 1.0;
                      this.enemyManager.damageEnemy(e, 45, this.particles, this.audio, null, ei, 'break', 1, { allowCrit: false });
                    }
                  }
                }
              }
              break;
            }
          }
        }
      } else if (h.type === 'low_gravity') {
        for (const pl of players) {
          if (pl.isFallen) continue;
          if (pl.x >= h.x && pl.x <= h.x + h.width && pl.y >= h.y && pl.y <= h.y + h.height) {
            if (pl.vy > 0) pl.vy *= 0.94;
            if (Math.random() < 0.16 && this.particles) {
              this.particles.addSparkle(pl.x, pl.y - 20, '#38bdf8', 2, 1);
            }
          }
        }
      } else if (h.type === 'destabilizer') {
        // Delta-time driven cycle (4.5s total: active 0..2.3s, safe 2.3..3.85s, warning 3.85..4.5s)
        h.cycleTimer = ((h.cycleTimer || 0) + dt) % 4.5;
        h.active = h.cycleTimer < 2.3;
        h.warning = !h.active && h.cycleTimer >= 3.85;
        if (h.active) {
          const nowHaz = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
          h._enemyCooldowns = h._enemyCooldowns || new WeakMap();
          if (this.enemyManager && this.enemyManager.enemies) {
            for (let ei = 0; ei < this.enemyManager.enemies.length; ei++) {
              const e = this.enemyManager.enemies[ei];
              if (e.isPoofed || e.isPoofing) continue;
              if (e.x >= h.x - 15 && e.x <= h.x + h.width + 15 && e.y >= h.y && e.y <= h.y + h.height) {
                const lastHit = h._enemyCooldowns.get(e) || 0;
                if (nowHaz - lastHit < 450) continue;
                h._enemyCooldowns.set(e, nowHaz);
                e.stunTimer = 0.85;
                e.vx = e.facing * -280;
                this.enemyManager.damageEnemy(e, 20, this.particles, this.audio, null, ei, 'shock', 1, { allowCrit: false });
                if (this.audio) this.audio.playSfx('lightning');
              }
            }
          }
          // Bidirectional Hazard: affects players too (lore-accurate: human Connie is immune, half-gem Steven resists!)
          for (const pl of players) {
            if (pl.isFallen || (pl.invulnerableTimer || 0) > 0 || (pl.dodgeTimer || 0) > 0) continue;
            if (pl.x >= h.x - 8 && pl.x <= h.x + h.width + 8 && pl.y >= h.y && pl.y <= h.y + h.height) {
              const lastHit = h._enemyCooldowns.get(pl) || 0;
              if (nowHaz - lastHit < 900) continue;
              h._enemyCooldowns.set(pl, nowHaz);
              if (pl.activeChar === 'connie' && !pl.isFusion) {
                if (this.particles) this.particles.addCalloutText(pl.x, pl.y - 68, 'IMMUNE (HUMAN)!', '#f472b6', 2);
                continue;
              }
              const dmg = (pl.activeChar === 'steven' && !pl.isFusion) ? 0.5 : 1;
              const damaged = pl.takeDamage(dmg, this.particles, this.audio, { heavy: true, attackerX: h.x + h.width / 2 });
              if (damaged) {
                const heartsLeft = this.damagePlayerHearts(pl, dmg, pl._lastMitigatedHpLoss);
                if (heartsLeft <= 0) this.knockoutOrPoofPlayer(pl);
                this.updateHUD();
                this.checkTeamWipe();
              }
            }
          }
        }
      } else if (h.type === 'geyser') {
        // Delta-time driven cycle (4.0s total: calm 0..2.1s, warning 2.1..2.75s, active 2.75..4.0s)
        h.cycleTimer = ((h.cycleTimer || 0) + dt) % 4.0;
        h.warning = (h.cycleTimer >= 2.1 && h.cycleTimer < 2.75);
        h.active = (h.cycleTimer >= 2.75);
        if (h.active) {
          const nowHaz = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
          h._enemyCooldowns = h._enemyCooldowns || new WeakMap();
          if (this.enemyManager && this.enemyManager.enemies) {
            for (let ei = 0; ei < this.enemyManager.enemies.length; ei++) {
              const e = this.enemyManager.enemies[ei];
              if (e.isPoofed || e.isPoofing) continue;
              if (Math.abs(e.x - (h.x + h.width / 2)) < h.width / 2 + 10 && e.y >= h.y - h.height && e.y <= h.y + 20) {
                const lastHit = h._enemyCooldowns.get(e) || 0;
                if (nowHaz - lastHit < 450) continue;
                h._enemyCooldowns.set(e, nowHaz);
                e.vy = -580;
                this.enemyManager.damageEnemy(e, 15, this.particles, this.audio, null, ei, 'burn', 1, { allowCrit: false });
                if (this.audio) this.audio.playSfx('explosion');
              }
            }
          }
          // Bidirectional Geyser eruption launches & damages players if not dodging
          for (const pl of players) {
            if (pl.isFallen || (pl.invulnerableTimer || 0) > 0 || (pl.dodgeTimer || 0) > 0) continue;
            if (Math.abs(pl.x - (h.x + h.width / 2)) < h.width / 2 + 6 && pl.y >= h.y - h.height && pl.y <= h.y + 18) {
              const lastHit = h._enemyCooldowns.get(pl) || 0;
              if (nowHaz - lastHit < 850) continue;
              h._enemyCooldowns.set(pl, nowHaz);
              pl.vy = -640;
              pl.isGrounded = false;
              const damaged = pl.takeDamage(1, this.particles, this.audio, { attackerX: h.x + h.width / 2 });
              if (damaged) {
                const heartsLeft = this.damagePlayerHearts(pl, 1, pl._lastMitigatedHpLoss);
                if (heartsLeft <= 0) this.knockoutOrPoofPlayer(pl);
                this.updateHUD();
                this.checkTeamWipe();
              }
            }
          }
        }
      }
    }
  }

  // Cinematic Boss Defeat Finisher
  triggerBossCinematicFinisher(boss) {
    if (this.cinematicFinisherActive) return;
    this.cinematicFinisherActive = true;
    this.triggerHitstop(0.075, 4.5);
    if (this.audio) {
      this.audio.playSfx('subBass');
      this.audio.playSfx('victory');
      this.audio.duckMusic(0.65, 2.5);
    }
    if (this.particles) {
      const bc = boss.gemColor || '#ffd700';
      this.particles.addImpactFrame(boss.x, boss.y - boss.height / 2, bc, 210);
      this.particles.addCollectBurst(boss.x, boss.y - boss.height / 2, '#fde047');
      this.particles.addVictoryLightRays(boss.x, boss.y - boss.height / 2, bc, 16);
    }
    this.scheduleGameEvent(2.5, () => { this.cinematicFinisherActive = false; });
  }

  activatePinkOverdrive(playerId = 'p1') {
    if (this.state !== 'playing') return;
    const hero = playerId === 'p2' ? this.player2 : this.player;
    if (!hero) return;

    const alreadyActive = playerId === 'p2' ? this.isOverdriveActiveP2 : this.isOverdriveActive;
    const meter = playerId === 'p2' ? (this.starPowerMeterP2 || 0) : this.starPowerMeter;
    if (alreadyActive) return;
    if (this.gameMode !== 'practice' && meter < 100) return;
    if (this.dialogueActive || this.screenTransition) return;
    if (this.cutinActive) {
      // Queue overdrive so pressing [R]/[O] during the fusion entrance cutin doesn't drop the input
      this._pendingOverdrive = playerId;
      return;
    }

    // Zero-lag optimization: apply Gem Surge stat buff + crisp 60 FPS canvas Awakening Cut-In immediately
    // (skip sluggish HTML startCutin overlay on Overdrive to avoid double-dim / DOM lag)
    this.applyOverdrive(playerId);
  }

  // Apply the Gem Surge power-up immediately upon activation.
  applyOverdrive(playerId = 'p1') {
    if (this.state !== 'playing') return;
    if (this.audio) this.audio.duckMusic(0.75, 1.2);
    const isFusedBody = !!(this.isFused && this.player && this.player.isFusion);
    if (playerId === 'p1') {
      if (this.isOverdriveActive) return;
      if (this.gameMode !== 'practice' && this.starPowerMeter < 100) return;

      this.starPowerMeter = 0;
      this.isOverdriveActive = true;
      this.overdriveTimer = this.overdriveDuration;
      this.player.activatePinkOverdrive(this.overdriveDuration);

      this.audio.playSfx('overdrive');
      const theme = OVERDRIVE_THEMES[this.player.activeChar] || OVERDRIVE_THEMES.steven;
      const dualNow = isFusedBody && this.isOverdriveActiveP2;
      if (isFusedBody) {
        this.player.dualOverdrive = dualNow;
        this.fusionTimer = Math.min(20, (this.fusionTimer || this.hyperAttackTimer || 8) + 1.5);
        if (this.isHyperAttack) this.hyperAttackTimer = this.fusionTimer;
        if (dualNow) {
          this.healPlayerHearts(false, 1);
          if (this.player2) this.healPlayerHearts(true, 1);
        }
      }
      const fCol = (isFusedBody && this.player.fusionData?.color) || theme.color;
      this.triggerSurgeCutin(this.player, fCol, '#fde047');
      const surgeCharId = (isFusedBody && (this.player.fusionKey || this.player.fusionData?.id)) || this.player.activeChar || 'steven';
      if (this.particles && this.particles.addSurgeTransformation) {
        this.particles.addSurgeTransformation(this.player.x, this.player.y, surgeCharId);
      }
      this.particles.addPoof(this.player.x, this.player.y - 30, fCol);
      this.particles.addSparkle(this.player.x, this.player.y - 30, '#ffffff', isFusedBody ? 36 : 26, 8);
      const label = dualNow
        ? '🌟 DUAL FUSION GEM SURGE! (2.5X POWER) 🌟'
        : (isFusedBody ? `💎 ${(this.player.fusionData?.name || 'FUSION').toUpperCase()} GEM SURGE! (2X POWER)` : `${theme.msg} (2X POWER)`);
      this.particles.addDamageText(this.player.x, this.player.y - (isFusedBody ? 95 : 65), label, true, fCol);
    } else if (playerId === 'p2' && this.player2) {
      if (this.isOverdriveActiveP2) return;
      if (this.gameMode !== 'practice' && (this.starPowerMeterP2 || 0) < 100) return;

      this.starPowerMeterP2 = 0;
      this.isOverdriveActiveP2 = true;
      this.overdriveTimerP2 = this.overdriveDuration;
      this.player2.activatePinkOverdrive(this.overdriveDuration);

      this.audio.playSfx('overdrive');
      const theme = OVERDRIVE_THEMES[this.player2.activeChar] || OVERDRIVE_THEMES.garnet;
      const dualNow = isFusedBody && this.isOverdriveActive;
      if (isFusedBody && this.player) {
        // Apply Gem Surge directly onto the fused hero body controlled by both players
        this.player.activatePinkOverdrive(this.overdriveDuration);
        this.player.dualOverdrive = dualNow;
        this.fusionTimer = Math.min(20, (this.fusionTimer || this.hyperAttackTimer || 8) + 1.5);
        if (this.isHyperAttack) this.hyperAttackTimer = this.fusionTimer;
        if (dualNow) {
          this.healPlayerHearts(false, 1);
          this.healPlayerHearts(true, 1);
        }
      }
      const targetPl = isFusedBody ? this.player : this.player2;
      const fCol = (isFusedBody && this.player.fusionData?.color) || theme.color;
      if (targetPl) this.triggerSurgeCutin(targetPl, fCol, '#fde047');
      const surgeCharIdP2 = (isFusedBody && (this.player.fusionKey || this.player.fusionData?.id)) || targetPl.activeChar || 'garnet';
      if (this.particles && this.particles.addSurgeTransformation) {
        this.particles.addSurgeTransformation(targetPl.x, targetPl.y, surgeCharIdP2);
      }
      this.particles.addPoof(targetPl.x, targetPl.y - 30, fCol);
      this.particles.addSparkle(targetPl.x, targetPl.y - 30, '#ffffff', isFusedBody ? 36 : 26, 8);
      const label = dualNow
        ? '🌟 DUAL FUSION GEM SURGE! (2.5X POWER) 🌟'
        : (isFusedBody ? `💎 ${(this.player.fusionData?.name || 'FUSION').toUpperCase()} GEM SURGE! (2X POWER)` : `${theme.msg} (2X POWER)`);
      this.particles.addDamageText(targetPl.x, targetPl.y - (isFusedBody ? 95 : 65), label, true, fCol);
    }

    this.updateHUD();
  }

  autoCollectBubbledGems(dt = 0.016) {
    const gems = this.enemyManager.droppedGems;
    const players = [this.player];
    if (this.playerMode === '2p' && this.player2) players.push(this.player2);

    for (let i = gems.length - 1; i >= 0; i--) {
      const g = gems[i];

      // Magnetic Attraction Animation (Reference: coinpickup.mp4)
      let closestPl = null;
      let closestDist = 240;
      for (const pl of players) {
        const d = Math.hypot(g.x - pl.x, (g.y - 12) - (pl.y - 30));
        if (d < closestDist) {
          closestDist = d;
          closestPl = pl;
        }
      }

      if (closestPl) {
        g.isMagnetized = true;
        const dx = closestPl.x - g.x;
        const dy = (closestPl.y - 25) - g.y;
        const dist = Math.hypot(dx, dy) || 1;
        const pullSpeed = Math.min(850, 320 + (240 - dist) * 3.5);
        g.vx = (g.vx || 0) * 0.88 + (dx / dist) * pullSpeed * dt * 4;
        g.vy = (g.vy || 0) * 0.88 + (dy / dist) * pullSpeed * dt * 4;
        g.x += g.vx * dt;
        g.y += g.vy * dt;
        if (Math.random() < 0.35) {
          this.particles.addSparkle(g.x, g.y, g.color || '#38bdf8', 1, 0.4);
        }
      }

      let collector = null;
      for (const pl of players) {
        if (Math.hypot(g.x - pl.x, g.y - pl.y) < 38) {
          collector = pl;
          break;
        }
      }

      if (collector) {
        this.audio.playSfx('coin');
        this.particles.addCollectBurst(g.x, g.y - 12, g.color || '#ff86e6');
        const meterMult = (this.arcadeBoons && this.arcadeBoons.meterMult) || 1;
        const awardPct = Math.round((g.bubblePercent || 20) * meterMult);

        this.bubbledGemsCount++;
        this.score += 500;

        // Overdrive meter continues charging even while fused
        if (collector.playerId === 'p2') {
          if (!this.isOverdriveActiveP2) {
            this.starPowerMeterP2 = Math.min(100, (this.starPowerMeterP2 || 0) + awardPct);
          }
        } else {
          if (!this.isOverdriveActive) {
            this.starPowerMeter = Math.min(100, this.starPowerMeter + awardPct);
          }
        }

        this.savedBubbles.push({
          color: g.color,
          shape: g.shape,
          type: g.type,
          timestamp: Date.now()
        });
        SafeStorage.setItem('su_bubbledGems', JSON.stringify(this.savedBubbles));

        gems.splice(i, 1);
        this.updateHUD();
      }
    }
  }

  advanceToNextStage() {
    if (this.isTransitioning || this.screenTransition || this.isWaitingForStageExit) return;
    this.isTransitioning = false;
    this.isWaitingForStageExit = true;
    this.stageExitTimer = 0;
    this.stageExitPulse = 0;
    this.isBossSpawning = false;
    this.bossSpawnTimer = 0;
    this.waveSpawnQueue = [];
    this.isWaitingForWaveClear = false;
    this.waveClearTimer = 0;
    this.enemyManager.bossDefeated = false;
    this.enemyManager.isBossAlive = false;
    this.enemyManager.enemies = [];
    this.audio.playSfx('stageClear');

    // Cleanly defuse if fused upon finishing a stage so fusion doesn't glitch across stages
    if (this.isFused) {
      this.finishTagTeamHyperAttack();
    }

    const nextNames = [
      'Episode 2: Galaxy Warp & Ancient Spire',
      'Episode 3: The Prime Kindergarten',
      'Episode 4: Subterranean Mantle Drill - The Cluster',
      'Episode 5: Bismuth\'s Burning Forge',
      'Episode 6: The Frozen North & Jasper',
      'Episode 7: Pink Diamond\'s Space Zoo',
      'Episode 8: Homeworld Abduction Shore',
      'Episode 9: The Homeworld Trial & Off-Colors',
      'Episode 10: Change Your Mind - White Diamond Mecha'
    ];

    const banner = document.getElementById('stageClearBanner');
    const titleEl = document.getElementById('stageClearTitle');
    const descEl = document.getElementById('stageClearDesc');

    this.audio.playSfx('victory');
    if (this.particles && this.player) {
      this.particles.addCollectBurst(this.player.x, this.player.y - 45, '#fde047');
    }
    if (banner && titleEl && descEl) {
      titleEl.textContent = `EPISODE ${this.stageIndex} CLEAR`;
      descEl.textContent = `NEXT: ${nextNames[this.stageIndex - 1] || 'Next Stage'} · Walk right to Warp Pad or press [ENTER]`;
      banner.style.display = 'block';
    }
  }

  handleFinalVictory() {
    this.isWaitingForStageExit = false;
    this.stageExitTimer = 0;
    this.screenTransition = null;
    this.hitstopTimer = 0;
    this.hitShake = 0;
    this.ultCutin = null;
    this.surgeCutin = null;
    this.isWaitingForStageExit = false;
    this.stageExitTimer = 0;
    this.stageExitPulse = 0;
    const clearBannerTitle = document.getElementById('stageClearBanner');
    if (clearBannerTitle) clearBannerTitle.style.display = 'none';
    this.setVeil(false);
    this.state = 'victory';
    this.audio.playSfx('victory');
    if (this.particles && this.player) {
      this.particles.addCollectBurst(this.player.x, this.player.y - 45, '#fde047');
    }
    this.audio.stopMusic();

    if (document.body) document.body.classList.remove('in-game');
    const touchBox = document.getElementById('touchControls');
    if (touchBox) {
      touchBox.classList.remove('active');
      touchBox.style.display = 'none';
    }

    const bossHud = document.getElementById('bossHud');
    if (bossHud) bossHud.style.display = 'none';

    if (this.score > this.highScore) {
      this.highScore = this.score;
      SafeStorage.setItem('su_highScore', this.highScore.toString());
    }

    const title = document.getElementById('victoryTitle');
    if (title) title.textContent = 'GRAND VICTORY! EARTH IS SAVED!';
    const subtitle = document.getElementById('victorySubtitle');
    if (subtitle) subtitle.textContent = 'All 10 Campaign Episodes conquered! The Great Diamond Authority is reconciled, corruption is healed, and Era 3 galactic peace is achieved!';

    document.getElementById('vStatPoofed').textContent = 'ALL CLEARED';
    document.getElementById('vStatBubbled').textContent = `${this.bubbledGemsCount}`;
    document.getElementById('vStatScore').textContent = `${this.score}`;
    document.getElementById('vStatRank').textContent = this.currentHearts >= 4 ? 'STAR ⭐ (S+)' : 'GEM 💎 (A)';

    if (this.gameMode === 'story' && typeof STORY_FINALE_CUTSCENE !== 'undefined') {
      this.audio.playTrackById('distant_shore', false);
      this.playStoryCutscene(STORY_FINALE_CUTSCENE, () => this.openCreditsScreen());
      return;
    }

    document.getElementById('victoryScreen').style.display = 'flex';
  }

  handleGameOver() {
    this.isWaitingForStageExit = false;
    this.stageExitTimer = 0;
    this.screenTransition = null;
    this.hitstopTimer = 0;
    this.hitShake = 0;
    this.ultCutin = null;
    this.surgeCutin = null;
    this.isWaitingForStageExit = false;
    this.stageExitTimer = 0;
    this.stageExitPulse = 0;
    const clearBannerTitle = document.getElementById('stageClearBanner');
    if (clearBannerTitle) clearBannerTitle.style.display = 'none';
    this.setVeil(false);
    this.state = 'gameover';
    this.audio.stopMusic();
    this.audio.playSfx('hit');

    if (document.body) document.body.classList.remove('in-game');
    const touchBox = document.getElementById('touchControls');
    if (touchBox) {
      touchBox.classList.remove('active');
      touchBox.style.display = 'none';
    }

    const bossHud = document.getElementById('bossHud');
    if (bossHud) bossHud.style.display = 'none';

    if (this.score > this.highScore) {
      this.highScore = this.score;
      SafeStorage.setItem('su_highScore', this.highScore.toString());
    }

    if (this.gameMode === 'arcade') {
      this.showArcadeResultScreen('DEFEATED IN THE ARENA');
      return;
    }

    const retryBtn = document.getElementById('btnRetry');
    if (retryBtn) {
      if (this.gameMode === 'story') {
        retryBtn.textContent = `RETRY EPISODE ${this.stageIndex || 1}`;
      } else if (this.gameMode === 'versus') {
        retryBtn.textContent = 'REMATCH';
      } else {
        retryBtn.textContent = 'TRY AGAIN';
      }
    }
    const restartEp1Btn = document.getElementById('btnRestartStory1');
    if (restartEp1Btn) {
      restartEp1Btn.style.display = (this.gameMode === 'story' && (this.stageIndex || 1) > 1) ? 'inline-flex' : 'none';
    }

    document.getElementById('goFinalScore').textContent = `${this.score}`;
    document.getElementById('goBubbled').textContent = `${this.bubbledGemsCount}`;
    document.getElementById('gameOverScreen').style.display = 'flex';
  }

  nextStage() {
    this.stageIndex++;
    if (this.stageIndex > this.maxStages) {
      this.showTitleScreen();
    } else {
      this.hideAllScreens();
      this.state = 'playing';
      this.initPlayerHeartPools();
      const diff = DIFFICULTY_CONFIG[this.difficulty] || DIFFICULTY_CONFIG.medium;
      this.enemyManager.reset(this.stageIndex, diff, this.pickups);
      this.audio.playStageMusic(this.stageIndex, false);
      this.updateHUD();
      this.updateActionBar();
      this.startStageWave();
    }
  }

  render() {
    const rs = this.renderScale || 1;
    const cw = this.logicalWidth || 1280;
    const ch = this.logicalHeight || 720;
    if (this.ctx && typeof this.ctx.setTransform === 'function') {
      this.ctx.setTransform(rs, 0, 0, rs, 0, 0);
    }

    // Low-health boss: subtle arena rumble while it is about to break.
    const boss = this.enemyManager.enemies.find(en => en.isBoss && !en.isPoofed && !en.isImmortalDummy);
    let shakeX = 0;
    let shakeY = 0;
    const shakeAllowed = (this.screenShakeEnabled !== false);
    if (shakeAllowed) {
      if (this.hitShake && this.hitShake > 0) {
        shakeX += (Math.random() - 0.5) * this.hitShake * 1.65;
        shakeY += (Math.random() - 0.5) * this.hitShake * 1.65;
      }
      if (this.shakeDirX || this.shakeDirY) {
        shakeX += (this.shakeDirX || 0);
        shakeY += (this.shakeDirY || 0);
      }
      if (boss && boss.maxHp > 0 && boss.hp / boss.maxHp < 0.3) {
        const frac = Math.min(1, (1 - (boss.hp / boss.maxHp) / 0.3));
        const amp = 0.8 + 2.4 * frac;
        const t = Date.now() / 46;
        shakeX += Math.sin(t) * amp;
        shakeY += Math.cos(t * 1.7) * amp * 0.65;
      }
    }
    this.ctx.save();
    this.ctx.translate(shakeX, shakeY);

    // 1. Far Parallax Background (Screen Space)
    this.environment.drawBackground(this.ctx, this.stageIndex, this.cameraX, this.gameMode === 'practice');

    // 2. World Space Elements (Safe Clamped Zoom-In / Zoom-Out without edge bleed or ground drift)
    this.ctx.save();
    const z = Math.max(0.84, Math.min(1.25, this.cameraZoom || 1.0));
    const visW = cw / z;
    const visH = ch / z;
    const focusX = (typeof this.camFocusX === 'number' && !isNaN(this.camFocusX)) ? this.camFocusX : (this.cameraX + cw / 2);
    const focusY = (typeof this.camFocusY === 'number' && !isNaN(this.camFocusY)) ? this.camFocusY : (this.groundY - 88);
    const camLeft = Math.max(0, Math.min(Math.max(0, this.stageWidth - visW), focusX - visW / 2));
    const camTop = z < 1 ? (ch - visH) : Math.max(0, Math.min(ch - visH, focusY - visH * 0.58));
    this.ctx.scale(z, z);
    // Sub-pixel camera translation eliminates 1px panning/zooming judder
    this.ctx.translate(-camLeft, -camTop);

    // Foreground Terrain & Platforms across full 2600px
    this.environment.drawForeground(this.ctx, this.stageIndex, this.gameMode === 'practice');

    // Boss gate arrow: tells the player where to walk, and never moves them there.
    if (this.isWaitingForBoss) this.drawBossGateArrow(this.ctx);
    // Episode clear Warp Pad: manual exit on the right edge (zero auto-fly hijacking!)
    if (this.isWaitingForStageExit) this.drawStageWarpPad(this.ctx);

    // Pickups (Cookie Cats, Hearts)
    for (const p of this.pickups) {
      this.drawPickup(p);
    }

    // Enemies (Walkers, Jumpers, Flyers) & Bosses (viewport culled for smooth FPS)
    this.enemyManager.draw(this.ctx, camLeft - 220, camLeft + visW + 220);

    // Projectiles
    for (const p of this.projectiles) {
      this.drawProjectile(p);
    }

    // Players
    this.player.draw(this.ctx);
    if (this.playerMode === '2p' && this.player2) {
      this.player2.draw(this.ctx);
    }

    // Particle System & Hit Numbers (culled to zoomed camera viewport for smooth FPS)
    this.particles.draw(this.ctx, camLeft - 240, camLeft + visW + 240);

    this.ctx.restore();
    this.ctx.restore(); // screen-shake transform

    // 2.5. Ultimate & Surge Awakening Cut-Ins (Screen Space, zero shadowBlur)
    if (this.surgeCutin) {
      this.drawSurgeCutinOverlay(cw, ch);
    }
    if (this.ultCutin) {
      this.drawUltimateCutinOverlay(cw, ch);
    }

    // 3. Screen-Space Combat Clarity HUD (Boss Breakout Meter, Combat Badges, Practice Dojo Guide)
    if (this.state === 'playing') {
      this.drawCombatClarityOverlay(boss);
      if (this.gameMode === 'practice' && this.practiceTrials) {
        this.drawPracticeTrialHud(cw, ch);
      }
      if (this.countdownActive || (this._countdownBoomFlash || 0) > 0) {
        this.drawMatchCountdownOverlay();
      }
    }

    // 4. Toggleable F3 Live Performance Telemetry Pill (zero shadowBlur)
    if (this.showPerfHud) {
      this.drawPerfHud();
    }
  }

  _getUltCutinPortrait(charId) {
    if (!charId) return null;
    if (!this._ultCutinPortraitCache) this._ultCutinPortraitCache = {};
    const cached = this._ultCutinPortraitCache[charId];
    if (cached !== undefined) return cached;

    // 1. Prefer already-preloaded, successfully decoded Image objects from roster module for instant 0-frame rendering
    const isReadyImg = (im) => !!(im && im.complete && im.naturalWidth > 0);
    if (typeof _overdrivePortraitImages !== 'undefined' && isReadyImg(_overdrivePortraitImages[charId])) {
      const entry = { img: _overdrivePortraitImages[charId], isSheet: false };
      this._ultCutinPortraitCache[charId] = entry;
      return entry;
    }
    if (typeof _portraitImages !== 'undefined' && isReadyImg(_portraitImages[charId])) {
      const entry = { img: _portraitImages[charId], isSheet: false };
      this._ultCutinPortraitCache[charId] = entry;
      return entry;
    }
    if (typeof _fusionSprites !== 'undefined' && isReadyImg(_fusionSprites[charId])) {
      const entry = { img: _fusionSprites[charId], isSheet: false };
      this._ultCutinPortraitCache[charId] = entry;
      return entry;
    }

    // 2. Fall back to window portrait / sprite sheet maps (lazy cached)
    let src = null;
    let isSheet = false;
    if (typeof window !== 'undefined') {
      if (window.CHAR_PORTRAITS && window.CHAR_PORTRAITS[charId]) {
        src = window.CHAR_PORTRAITS[charId];
      } else if (window.HERO_PORTRAITS && window.HERO_PORTRAITS[charId]) {
        src = window.HERO_PORTRAITS[charId];
      } else if (window.SPRITE_SHEETS && window.SPRITE_SHEETS[charId]) {
        src = window.SPRITE_SHEETS[charId];
        isSheet = true;
      }
    }
    if (!src || typeof Image === 'undefined') {
      this._ultCutinPortraitCache[charId] = null;
      return null;
    }
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    const entry = { img, isSheet };
    this._ultCutinPortraitCache[charId] = entry;
    return entry;
  }

  drawUltimateCutinOverlay(cw, ch) {
    const ctx = this.ctx;
    const cut = this.ultCutin;
    if (!ctx || !cut) return;

    const dur = Math.max(0.01, cut.duration || 0.42);
    const progress = Math.max(0, Math.min(1, 1 - (cut.timer / dur)));

    // Slide-in fast (0..0.18), hold crisp (0.18..0.75), snap-exit (0.75..1.0)
    let slideOffsetX = 0;
    let easeAlpha = 1;
    if (progress < 0.18) {
      const t = progress / 0.18;
      const easeOut = 1 - Math.pow(1 - t, 3);
      slideOffsetX = -(1 - easeOut) * (cw * 0.46);
      easeAlpha = easeOut;
    } else if (progress > 0.75) {
      const t = (progress - 0.75) / 0.25;
      const easeIn = t * t * t;
      slideOffsetX = easeIn * (cw * 0.54);
      easeAlpha = Math.max(0, 1 - easeIn);
    } else {
      slideOffsetX = ((progress - 0.18) / 0.57) * 16;
      easeAlpha = 1;
    }

    const primaryColor = cut.primaryColor || '#f472b6';
    const accentColor = cut.accentColor || '#fde047';

    // 1. Arena Spotlight Dim (smooth dark cinematic dim so hero & cut-in pop)
    ctx.save();
    ctx.fillStyle = `rgba(8, 12, 28, ${(0.46 * easeAlpha).toFixed(3)})`;
    ctx.fillRect(0, 0, cw, ch);
    ctx.restore();

    // 2. Diagonal Comic-Book Character Portrait Cut-In Strip (y ~ 150..255, slanted 6 deg)
    const stripCenterY = 202;
    const stripH = 104;
    const stripHalfH = stripH * 0.5;
    const stripW = cw * 1.35;
    const stripHalfW = stripW * 0.5;
    const slantRad = -6 * (Math.PI / 180);

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, easeAlpha));
    ctx.translate(cw * 0.5 + slideOffsetX, stripCenterY);
    ctx.rotate(slantRad);

    // Outer cel ink drop-band for comic depth (zero shadowBlur)
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-stripHalfW, -stripHalfH + 6, stripW, stripH + 2);

    // Main vibrant hero banner fill
    ctx.fillStyle = primaryColor;
    ctx.fillRect(-stripHalfW, -stripHalfH, stripW, stripH);

    // Clip interior for speed-lines, cel bands, portrait, and typography
    ctx.save();
    ctx.beginPath();
    ctx.rect(-stripHalfW, -stripHalfH, stripW, stripH);
    ctx.clip();

    // Two-tone cel shading upper highlight & lower depth band
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fillRect(-stripHalfW, -stripHalfH, stripW, stripH * 0.34);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.fillRect(-stripHalfW, stripHalfH - stripH * 0.26, stripW, stripH * 0.26);

    // Animated diagonal cel speed-lines streaming across the strip
    const speedShift = progress * 860;
    for (let i = 0; i < 16; i++) {
      const laneY = -stripHalfH + 6 + ((i * 19) % (stripH - 12));
      const lineLen = 90 + (i % 4) * 58;
      const lineH = (i % 3 === 0) ? 5 : 2.5;
      const span = stripW + 240;
      const rawX = ((i * 173 + speedShift * (1 + (i % 3) * 0.32)) % span) - stripHalfW - 120;
      ctx.fillStyle = (i % 2 === 0) ? 'rgba(255, 255, 255, 0.55)' : accentColor;
      ctx.globalAlpha = Math.max(0, Math.min(1, easeAlpha * (i % 2 === 0 ? 0.6 : 0.42)));
      ctx.beginPath();
      ctx.moveTo(rawX, laneY);
      ctx.lineTo(rawX + lineLen, laneY);
      ctx.lineTo(rawX + lineLen - 16, laneY + lineH);
      ctx.lineTo(rawX - 16, laneY + lineH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = Math.max(0, Math.min(1, easeAlpha));

    // Angled comic portrait diamond/parallelogram backdrop on left-center
    const portCenterX = -cw * 0.24;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(portCenterX - 78, -stripHalfH - 4);
    ctx.lineTo(portCenterX + 86, -stripHalfH - 4);
    ctx.lineTo(portCenterX + 64, stripHalfH + 4);
    ctx.lineTo(portCenterX - 100, stripHalfH + 4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.moveTo(portCenterX - 72, -stripHalfH - 4);
    ctx.lineTo(portCenterX + 80, -stripHalfH - 4);
    ctx.lineTo(portCenterX + 58, stripHalfH + 4);
    ctx.lineTo(portCenterX - 94, stripHalfH + 4);
    ctx.closePath();
    ctx.fill();

    // Hero portrait image (safely cached with graceful crystal-emblem fallback)
    const portraitEntry = this._getUltCutinPortrait(cut.charId);
    const pImg = portraitEntry && portraitEntry.img;
    if (pImg && pImg.complete && pImg.naturalWidth > 0 && pImg.naturalHeight > 0) {
      if (portraitEntry.isSheet) {
        const fw = pImg.naturalWidth / 4;
        const fh = pImg.naturalHeight / 2;
        const drawH = stripH * 1.12;
        const drawW = drawH * (fw / Math.max(1, fh));
        ctx.drawImage(pImg, 0, 0, fw, fh, portCenterX - drawW * 0.5, -drawH * 0.48, drawW, drawH);
      } else {
        const aspect = pImg.naturalWidth / Math.max(1, pImg.naturalHeight);
        const drawH = stripH * 1.24;
        const drawW = drawH * aspect;
        ctx.drawImage(pImg, portCenterX - drawW * 0.5, -drawH * 0.46, drawW, drawH);
      }
    } else {
      // Graceful faceted gem emblem fallback if portrait image is missing or loading
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(portCenterX, -34);
      ctx.lineTo(portCenterX + 30, 0);
      ctx.lineTo(portCenterX, 34);
      ctx.lineTo(portCenterX - 30, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Bold #0f172a-outlined white uppercase Ultimate title text
    const textX = portCenterX + 108;
    const maxTextW = cw * 0.56;
    const titleStr = cut.title || 'CRYSTAL ULTIMATE!';

    // Uppercase kicker pill label
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.font = "900 italic 13px 'Fredoka', 'Outfit', system-ui, sans-serif";
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#0f172a';
    ctx.strokeText('CRYSTAL ULTIMATE BURST', textX, -27);
    ctx.fillStyle = accentColor;
    ctx.fillText('CRYSTAL ULTIMATE BURST', textX, -27);

    // Main Ultimate title (auto-scaled to fit cleanly)
    let fontSize = 42;
    ctx.font = `900 italic ${fontSize}px 'Fredoka', 'Outfit', system-ui, sans-serif`;
    const measured = ctx.measureText(titleStr).width;
    if (measured > maxTextW && measured > 0) {
      fontSize = Math.max(24, Math.floor(fontSize * (maxTextW / measured)));
      ctx.font = `900 italic ${fontSize}px 'Fredoka', 'Outfit', system-ui, sans-serif`;
    }
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#0f172a';
    ctx.strokeText(titleStr, textX, 11);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(titleStr, textX, 11);

    ctx.restore(); // end interior clip

    // Crisp 3px #0f172a ink borders + inner white comic trim along top & bottom edges
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-stripHalfW, -stripHalfH + 3.5);
    ctx.lineTo(stripHalfW, -stripHalfH + 3.5);
    ctx.moveTo(-stripHalfW, stripHalfH - 3.5);
    ctx.lineTo(stripHalfW, stripHalfH - 3.5);
    ctx.stroke();

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-stripHalfW, -stripHalfH);
    ctx.lineTo(stripHalfW, -stripHalfH);
    ctx.moveTo(-stripHalfW, stripHalfH);
    ctx.lineTo(stripHalfW, stripHalfH);
    ctx.stroke();

    ctx.restore();
  }

  drawSurgeCutinOverlay(cw, ch) {
    const ctx = this.ctx;
    const cut = this.surgeCutin;
    if (!ctx || !cut) return;

    const dur = Math.max(0.01, cut.duration || 0.44);
    const p = Math.max(0, Math.min(1, 1 - (cut.timer / dur)));

    // Snappy pop-in (0..0.16), energized hold (0.16..0.76), explosive crystal-split exit (0.76..1.0)
    let scaleY = 1;
    let alpha = 1;
    let splitY = 0;
    let burstScale = 1;
    if (p < 0.16) {
      const t = p / 0.16;
      const easeOut = 1 - Math.pow(1 - t, 3);
      scaleY = 0.14 + 0.86 * easeOut;
      alpha = easeOut;
      burstScale = 0.45 + 0.72 * easeOut;
    } else if (p > 0.76) {
      const t = (p - 0.76) / 0.24;
      const easeIn = t * t;
      scaleY = Math.max(0.05, 1 - easeIn * 0.35);
      splitY = easeIn * 34;
      alpha = Math.max(0, 1 - easeIn);
      burstScale = 1.08 + easeIn * 0.65;
    } else {
      const holdT = (p - 0.16) / 0.60;
      scaleY = 1 + Math.sin(holdT * Math.PI * 3) * 0.018;
      alpha = 1;
      burstScale = 1.0 + holdT * 0.08;
    }

    const primaryColor = cut.primaryColor || '#f472b6';
    const accentColor = cut.accentColor || '#fde047';
    const stripTop = 270;
    const stripH = 78;
    const stripMidY = stripTop + stripH * 0.5;
    const stripHalfH = stripH * 0.5;

    // 1. Subtle rosy-pink / hero-tinted radial arena flash & dark contrast dim + screen-edge speed-lines
    ctx.save();
    ctx.fillStyle = `rgba(10, 14, 30, ${(0.38 * alpha).toFixed(3)})`;
    ctx.fillRect(0, 0, cw, ch);

    const flashGrad = ctx.createRadialGradient(cw * 0.5, stripMidY, 40, cw * 0.5, stripMidY, cw * 0.65);
    flashGrad.addColorStop(0, `rgba(244, 114, 182, ${(0.24 * alpha).toFixed(3)})`);
    flashGrad.addColorStop(0.55, `rgba(244, 114, 182, ${(0.08 * alpha).toFixed(3)})`);
    flashGrad.addColorStop(1, 'rgba(244, 114, 182, 0)');
    ctx.fillStyle = flashGrad;
    ctx.fillRect(0, 0, cw, ch);

    // Radiant screen-edge speed-lines streaming inward from left & right borders
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha * 0.52));
    for (let i = 0; i < 12; i++) {
      const side = (i % 2 === 0) ? 0 : 1;
      const ly = 56 + ((i * 59) % (ch - 112));
      const len = 72 + ((i * 37) % 110) + p * 65;
      const thick = (i % 3 === 0) ? 4 : 2;
      ctx.fillStyle = (i % 3 === 0) ? '#fbcfe8' : ((i % 2 === 0) ? primaryColor : accentColor);
      ctx.beginPath();
      if (side === 0) {
        ctx.moveTo(0, ly - thick);
        ctx.lineTo(len, ly);
        ctx.lineTo(0, ly + thick);
      } else {
        ctx.moveTo(cw, ly - thick);
        ctx.lineTo(cw - len, ly);
        ctx.lineTo(cw, ly + thick);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 2. Sleek Horizontal Energy-Split Awakening Strip (y ~ 270..348)
    const drawHalfStrip = (isTop) => {
      const yOffset = isTop ? -splitY : splitY;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.translate(0, stripMidY + yOffset);
      ctx.scale(1, scaleY);

      // Clip to top half or bottom half during crystal-split exit (full strip otherwise)
      ctx.beginPath();
      if (splitY > 0.5) {
        if (isTop) ctx.rect(0, -stripHalfH - 6, cw, stripHalfH + 6);
        else ctx.rect(0, 0, cw, stripHalfH + 6);
      } else {
        ctx.rect(0, -stripHalfH - 6, cw, stripH + 12);
      }
      ctx.clip();

      // Drop ink shadow band (zero shadowBlur)
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, -stripHalfH + 4, cw, stripH);

      // Energy-Split Panels: vibrant pink-diamond left panel + hero primaryColor right panel
      const splitX = cw * 0.34;
      ctx.fillStyle = '#ec4899';
      ctx.beginPath();
      ctx.moveTo(0, -stripHalfH);
      ctx.lineTo(splitX + 26, -stripHalfH);
      ctx.lineTo(splitX - 18, stripHalfH);
      ctx.lineTo(0, stripHalfH);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = primaryColor;
      ctx.beginPath();
      ctx.moveTo(splitX + 26, -stripHalfH);
      ctx.lineTo(cw, -stripHalfH);
      ctx.lineTo(cw, stripHalfH);
      ctx.lineTo(splitX - 18, stripHalfH);
      ctx.closePath();
      ctx.fill();

      // Interior clip for cel sheen, energy-split seam, and speed streaks
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, -stripHalfH, cw, stripH);
      ctx.clip();

      // Upper glossy cel highlight & lower depth shade
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.fillRect(0, -stripHalfH, cw, stripH * 0.32);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
      ctx.fillRect(0, stripHalfH - stripH * 0.24, cw, stripH * 0.24);

      // Crisp bright lightning/crystal seam at energy split
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(splitX + 22, -stripHalfH);
      ctx.lineTo(splitX + 31, -stripHalfH);
      ctx.lineTo(splitX - 13, stripHalfH);
      ctx.lineTo(splitX - 22, stripHalfH);
      ctx.closePath();
      ctx.fill();

      // Horizontal crystalline speed streaks
      const streakShift = p * 740;
      for (let i = 0; i < 10; i++) {
        const sy = -stripHalfH + 7 + ((i * 15) % (stripH - 14));
        const slen = 65 + (i % 4) * 48;
        const sx = ((i * 191 + streakShift * (1 + (i % 3) * 0.25)) % (cw + 200)) - 100;
        ctx.fillStyle = (i % 2 === 0) ? 'rgba(255, 255, 255, 0.45)' : accentColor;
        ctx.fillRect(sx, sy, slen, (i % 3 === 0) ? 3.5 : 2);
      }

      // Bold #0f172a-outlined uppercase title: "DIAMOND SURGE AWAKENED! · [HERO NAME]"
      const textX = cw * 0.375;
      const maxTextW = cw * 0.59;
      const titleStr = cut.surgeTitle || `DIAMOND SURGE AWAKENED! · ${cut.heroName || 'GEM'}`;

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.font = "900 italic 11.5px 'Fredoka', 'Outfit', system-ui, sans-serif";
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#0f172a';
      ctx.strokeText('OVERDRIVE · 2× POWER · +85% SPEED', textX, -21);
      ctx.fillStyle = accentColor;
      ctx.fillText('OVERDRIVE · 2× POWER · +85% SPEED', textX, -21);

      let fontSize = 32;
      ctx.font = `900 italic ${fontSize}px 'Fredoka', 'Outfit', system-ui, sans-serif`;
      const measured = ctx.measureText(titleStr).width;
      if (measured > maxTextW && measured > 0) {
        fontSize = Math.max(19, Math.floor(fontSize * (maxTextW / measured)));
        ctx.font = `900 italic ${fontSize}px 'Fredoka', 'Outfit', system-ui, sans-serif`;
      }
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#0f172a';
      ctx.strokeText(titleStr, textX, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(titleStr, textX, 10);

      ctx.restore(); // end interior clip

      // Crisp 3px #0f172a ink borders + inner white trim
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -stripHalfH + 3);
      ctx.lineTo(cw, -stripHalfH + 3);
      ctx.moveTo(0, stripHalfH - 3);
      ctx.lineTo(cw, stripHalfH - 3);
      ctx.stroke();

      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -stripHalfH);
      ctx.lineTo(cw, -stripHalfH);
      ctx.moveTo(0, stripHalfH);
      ctx.lineTo(cw, stripHalfH);
      ctx.stroke();

      ctx.restore();
    };

    if (splitY > 0.5) {
      drawHalfStrip(true);
      drawHalfStrip(false);
    } else {
      drawHalfStrip(true);
    }

    // 3. Expanding 4-Point Faceted Diamond Crest Shatter Burst + Hero Portrait (left-center focal)
    const crestX = cw * 0.22;
    const crestY = stripMidY;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.translate(crestX, crestY);

    // Radiating shattered diamond shards around crest
    const shardDist = 54 + p * 68;
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + p * 0.35;
      const sx = Math.cos(ang) * shardDist * burstScale;
      const sy = Math.sin(ang) * (shardDist * 0.72) * burstScale;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(ang);
      ctx.fillStyle = (i % 2 === 0) ? '#fbcfe8' : accentColor;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(0, 5);
      ctx.lineTo(-10, 0);
      ctx.lineTo(0, -5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 4-Point Faceted Diamond Crest behind portrait
    ctx.save();
    ctx.scale(burstScale, burstScale);
    const outerR = 68;
    const innerR = 24;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = (i % 2 === 0) ? (outerR + 4) : (innerR + 3);
      const a = (i * Math.PI) / 4 - Math.PI / 2;
      const vx = Math.cos(a) * r;
      const vy = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fill();

    // Faceted fill: bright pink-diamond + inner white-gold diamond
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = (i % 2 === 0) ? outerR : innerR;
      const a = (i * Math.PI) / 4 - Math.PI / 2;
      const vx = Math.cos(a) * r;
      const vy = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fdf2f8';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -44);
    ctx.lineTo(44, 0);
    ctx.lineTo(0, 44);
    ctx.lineTo(-44, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Hero portrait clipped neatly inside central diamond medallion
    ctx.save();
    ctx.scale(Math.min(1.12, burstScale), Math.min(1.12, burstScale));
    ctx.beginPath();
    ctx.moveTo(0, -42);
    ctx.lineTo(42, 0);
    ctx.lineTo(0, 42);
    ctx.lineTo(-42, 0);
    ctx.closePath();
    ctx.clip();

    const portraitEntry = this._getUltCutinPortrait(cut.charId);
    const pImg = portraitEntry && portraitEntry.img;
    if (pImg && pImg.complete && pImg.naturalWidth > 0 && pImg.naturalHeight > 0) {
      if (portraitEntry.isSheet) {
        const fw = pImg.naturalWidth / 4;
        const fh = pImg.naturalHeight / 2;
        const drawH = 88;
        const drawW = drawH * (fw / Math.max(1, fh));
        ctx.drawImage(pImg, 0, 0, fw, fh, -drawW * 0.5, -drawH * 0.48, drawW, drawH);
      } else {
        const aspect = pImg.naturalWidth / Math.max(1, pImg.naturalHeight);
        const drawH = 90;
        const drawW = drawH * aspect;
        ctx.drawImage(pImg, -drawW * 0.5, -drawH * 0.48, drawW, drawH);
      }
    } else {
      ctx.fillStyle = primaryColor;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(22, 0);
      ctx.lineTo(0, 24);
      ctx.lineTo(-22, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Diamond crest foreground ink rim
    ctx.save();
    ctx.scale(Math.min(1.12, burstScale), Math.min(1.12, burstScale));
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -42);
    ctx.lineTo(42, 0);
    ctx.lineTo(0, 42);
    ctx.lineTo(-42, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  drawPracticeTrialHud(cw, ch) {
    const ctx = this.ctx;
    const tr = this.practiceTrials;
    if (!ctx || !tr || this.gameMode !== 'practice') return;

    const items = [tr.cancel, tr.parry, tr.wallBounce, tr.surgeUlt];
    const doneCount = items.reduce((acc, it) => acc + (it && it.done ? 1 : 0), 0);
    const allDone = doneCount === 4;

    const cardW = 234;
    const cardH = allDone ? 140 : 118;
    const cardX = cw - cardW - 12;
    const cardY = 82;

    ctx.save();

    // Matte dark glass card docked neatly top-right below FPS pill (zero shadowBlur)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    ctx.strokeStyle = allDone ? '#fde047' : 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = allDone ? 2 : 1.4;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') ctx.roundRect(cardX, cardY, cardW, cardH, 10);
    else ctx.rect(cardX, cardY, cardW, cardH);
    ctx.fill();
    ctx.stroke();

    // Header row
    ctx.font = "900 10.5px 'Nunito', system-ui, sans-serif";
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = allDone ? '#fde047' : '#38bdf8';
    ctx.fillText('DOJO COMBO TRIALS', cardX + 11, cardY + 14);

    // Compact progress badge (e.g. 2/4)
    const progText = `${doneCount}/4`;
    ctx.font = "900 10px 'Nunito', system-ui, sans-serif";
    ctx.textAlign = 'right';
    ctx.fillStyle = allDone ? '#4ade80' : '#cbd5e1';
    ctx.fillText(progText, cardX + cardW - 11, cardY + 14);

    // Subtle divider line
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cardX + 10, cardY + 24);
    ctx.lineTo(cardX + cardW - 10, cardY + 24);
    ctx.stroke();

    // 4 milestone rows
    const rowStartY = cardY + 36;
    const rowStep = 21;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const ry = rowStartY + i * rowStep;
      const isFlashing = (it.flash || 0) > 0;

      if (isFlashing) {
        const flashAlpha = Math.min(1, it.flash / 0.5) * 0.30;
        ctx.fillStyle = `rgba(253, 224, 71, ${flashAlpha.toFixed(3)})`;
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') ctx.roundRect(cardX + 7, ry - 9, cardW - 14, 18, 5);
        else ctx.rect(cardX + 7, ry - 9, cardW - 14, 18);
        ctx.fill();
      }

      // Status diamond indicator
      ctx.font = "900 11px 'Nunito', system-ui, sans-serif";
      ctx.textAlign = 'left';
      ctx.fillStyle = isFlashing ? '#fde047' : (it.done ? '#4ade80' : '#64748b');
      ctx.fillText(it.done ? '✦' : '◇', cardX + 11, ry + 0.5);

      // Milestone label
      ctx.font = it.done
        ? "800 11px 'Nunito', system-ui, sans-serif"
        : "700 11px 'Nunito', system-ui, sans-serif";
      ctx.fillStyle = isFlashing ? '#fef08a' : (it.done ? '#86efac' : '#e2e8f0');
      ctx.fillText(it.label, cardX + 26, ry + 0.5);
    }

    // Compact celebration badge when all 4 trials complete
    if (allDone) {
      const badgeY = cardY + 116;
      ctx.fillStyle = 'rgba(253, 224, 71, 0.16)';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') ctx.roundRect(cardX + 8, badgeY, cardW - 16, 17, 6);
      else ctx.rect(cardX + 8, badgeY, cardW - 16, 17);
      ctx.fill();
      ctx.stroke();

      ctx.font = "900 9px 'Nunito', system-ui, sans-serif";
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047';
      ctx.fillText('★ CRYSTAL MASTER! ALL 4 TRIALS COMPLETE', cardX + cardW * 0.5, badgeY + 9);
    }

    ctx.restore();
  }

  drawPerfHud() {
    const ctx = this.ctx;
    if (!ctx) return;
    const fps = Math.round(this._perfFps || this.currentFps || 60);
    const upd = (this._perfUpdateMs || 0).toFixed(2);
    const ren = (this._perfRenderMs || 0).toFixed(2);
    const enemies = (this.enemyManager && this.enemyManager.enemies) ? this.enemyManager.enemies.length : (this._perfEnemyCount || 0);
    const particles = (this.particles && this.particles.particles) ? this.particles.particles.length : (this._perfParticleCount || 0);
    const proj = this.projectiles ? this.projectiles.length : 0;

    const label = `${fps} FPS  |  upd ${upd}ms  |  ren ${ren}ms  |  en ${enemies}  |  pt ${particles}  |  prj ${proj}`;
    const x = 16;
    const y = 114;
    const h = 24;

    ctx.save();
    ctx.font = "700 11.5px ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace";
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const textW = ctx.measureText(label).width;
    const w = Math.ceil(textW) + 26;

    // Matte dark telemetry pill
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, 8);
    else ctx.rect(x, y, w, h);
    ctx.fill();
    ctx.stroke();

    // Live FPS status dot
    ctx.fillStyle = fps >= 55 ? '#4ade80' : (fps >= 40 ? '#facc15' : '#f87171');
    ctx.beginPath();
    ctx.arc(x + 10, y + h * 0.5, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Telemetry readout
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(label, x + 19, y + h * 0.5 + 0.5);
    ctx.restore();
  }

  drawMatchCountdownOverlay() {
    const ctx = this.ctx;
    if (!ctx) return;
    const cw = this.logicalWidth || 1280;
    const ch = this.logicalHeight || 720;
    const cx = cw / 2;
    const cy = ch * 0.43;

    ctx.save();
    if (this.countdownActive) {
      const rem = Math.max(0, this.countdownTimer || 0);
      const num = Math.max(1, Math.min(3, Math.ceil(rem)));
      const frac = Math.max(0, Math.min(1, 1 - (rem - (num - 1))));
      const pop = frac < 0.25 ? 1.0 + 0.55 * Math.pow(1 - frac / 0.25, 2) : 1.0;
      const alpha = frac > 0.85 ? Math.max(0.35, 1 - (frac - 0.85) / 0.15 * 0.65) : 1.0;

      const colors = { 3: '#38bdf8', 2: '#f472b6', 1: '#fde047' };
      const fillCol = colors[num] || '#fde047';

      ctx.globalAlpha = alpha;
      ctx.translate(cx, cy);
      ctx.scale(pop, pop);

      // Steven Universe crystal diamond emblem behind countdown numeral
      ctx.save();
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.strokeStyle = fillCol;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.rect(-56, -56, 112, 112);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.font = "900 112px 'Fredoka One', 'Nunito', sans-serif";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 14;
      ctx.strokeStyle = '#0f172a';
      ctx.strokeText(String(num), 0, 4);
      ctx.fillStyle = fillCol;
      ctx.fillText(String(num), 0, 4);
    } else if ((this._countdownBoomFlash || 0) > 0) {
      const tNorm = 1 - Math.max(0, Math.min(1, (this._countdownBoomFlash || 0) / 0.75));
      const alpha = tNorm > 0.62 ? Math.max(0, (1 - tNorm) / 0.38) : 1.0;
      const pop = tNorm < 0.18
        ? (0.65 + 0.58 * (tNorm / 0.18))
        : (1.23 - 0.15 * Math.min(1, (tNorm - 0.18) / 0.28));
      const label = this.gameMode === 'versus' ? 'FIGHT!' : 'WAVE 1!';

      ctx.globalAlpha = alpha;
      ctx.translate(cx, cy);

      // Expanding crystal ring + gem shard burst on BOOM
      const ringR = 54 + tNorm * 240;
      ctx.save();
      ctx.globalAlpha = alpha * Math.max(0, 1 - tNorm * 0.92);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 10 * (1 - tNorm * 0.6);
      ctx.beginPath();
      ctx.arc(0, 0, ringR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 5 * (1 - tNorm * 0.5);
      ctx.beginPath();
      ctx.arc(0, 0, ringR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3 * (1 - tNorm * 0.5);
      ctx.beginPath();
      ctx.arc(0, 0, ringR * 0.74, 0, Math.PI * 2);
      ctx.stroke();

      const shardR = 66 + tNorm * 215;
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const sx = Math.cos(ang) * shardR;
        const sy = Math.sin(ang) * shardR;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(ang + Math.PI / 4);
        ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#38bdf8';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.rect(-7, -7, 14, 14);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      ctx.scale(pop, pop);
      ctx.font = "900 92px 'Fredoka One', 'Nunito', sans-serif";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 14;
      ctx.strokeStyle = '#0f172a';
      ctx.strokeText(label, 0, 2);
      ctx.fillStyle = '#fde047';
      ctx.fillText(label, 0, 2);
    }
    ctx.restore();
  }

  drawCombatClarityOverlay(boss) {
    const ctx = this.ctx;
    const cw = this.logicalWidth || 1280;
    const ch = this.logicalHeight || 720;
    ctx.save();

    // A. Boss 20% Combo-Breakout Gauge (rendered cleanly inside #bossHud DOM — zero canvas z-collision!)
    const brRow = document.getElementById('bossBreakoutRow');
    const brFill = document.getElementById('bossBreakoutFill');
    const brText = document.getElementById('bossBreakoutText');
    if (brRow && brFill && brText) {
      if (boss && boss.maxHp > 0 && (boss.comboDamageTaken || 0) > 0) {
        const pct = Math.min(1, (boss.comboDamageTaken || 0) / (boss.maxHp * 0.20));
        brRow.style.display = 'flex';
        brFill.style.width = `${Math.round(pct * 100)}%`;
        brFill.style.background = pct >= 0.75 ? '#ef4444' : (pct >= 0.45 ? '#f59e0b' : '#38bdf8');
        brText.textContent = pct >= 0.75 ? 'BREAKOUT IMMINENT!' : 'BREAKOUT GAUGE';
      } else {
        brRow.style.display = 'none';
      }
    }

    // A2. 1v1 Local Versus Round Scoreboard & Timer Strip (top center)
    if (this.gameMode === 'versus') {
      const p1Pips = '●'.repeat(this.versusRoundsP1 || 0) + '○'.repeat(Math.max(0, 2 - (this.versusRoundsP1 || 0)));
      const p2Pips = '●'.repeat(this.versusRoundsP2 || 0) + '○'.repeat(Math.max(0, 2 - (this.versusRoundsP2 || 0)));
      const tSec = Math.ceil(this.versusTimer || 0);
      const label = `P1 ${p1Pips}   ·   R${this.versusRoundNum || 1}   ${tSec}s   ·   ${p2Pips} P2`;
      ctx.font = "900 14px 'Fredoka One', 'Nunito', sans-serif";
      const tw = ctx.measureText(label).width + 34;
      const bx = Math.round((cw - tw) / 2);
      const by = 68;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, by, tw, 28, 14);
      else ctx.rect(bx, by, tw, 28);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047';
      ctx.fillText(label, cw / 2, by + 19);
    }

    // B. Crisp Tactical Combat Badge (GUARD SHATTER, ARMOR BREAK, DASH CANCEL, JUMP CANCEL)
    const activeBadge = (this.combatBadgeTimer > 0 && this.combatBadgeText)
      ? { text: this.combatBadgeText, color: this.combatBadgeColor, alpha: Math.min(1, this.combatBadgeTimer * 2.5) }
      : (this.player && this.player.lastCancelTimer > 0 && this.player.lastCancelTag)
        ? { text: this.player.lastCancelTag, color: '#38bdf8', alpha: Math.min(1, this.player.lastCancelTimer * 2.5) }
        : null;
    if (activeBadge) {
      ctx.globalAlpha = activeBadge.alpha;
      ctx.font = "900 13px 'Fredoka One', 'Nunito', sans-serif";
      const tw = ctx.measureText(activeBadge.text).width + 26;
      const bx = Math.round((cw - tw) / 2);
      const by = boss ? 164 : 124;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
      ctx.strokeStyle = activeBadge.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, by, tw, 24, 12);
      else ctx.rect(bx, by, tw, 24);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = activeBadge.color;
      ctx.fillText(activeBadge.text, cw / 2, by + 16);
      ctx.globalAlpha = 1;
    }

    // C. Practice Dojo Hidden-Mechanics Clarity Strip (live indicators below boss HUD — zero overlap!)
    if (this.gameMode === 'practice' && this.player) {
      const p = this.player;
      const pills = [
        { label: 'PERFECT LINK +12%', active: !!p.lastPerfectLink && p.comboStepTimer > 0, color: '#fde047' },
        { label: 'CANCEL WINDOW', active: (p.hitConfirmTimer || 0) > 0, color: '#38bdf8' },
        { label: 'PARRY 140ms [I]', active: (p.parryWindow || 0) > 0, color: '#4ade80' },
        { label: 'GUARD [SHIFT/C] · LAUNCH [W+J]', active: !!p.isShielding || p.attackVariant === 'up', color: '#f472b6' }
      ];
      ctx.font = "800 11px 'Nunito', sans-serif";
      let totalW = 0;
      const widths = pills.map(pl => {
        const w = ctx.measureText(pl.label).width + 18;
        totalW += w + 8;
        return w;
      });
      let px = Math.round((cw - totalW) / 2);
      const py = 194;
      pills.forEach((pl, idx) => {
        const w = widths[idx];
        ctx.fillStyle = pl.active ? 'rgba(15, 23, 42, 0.92)' : 'rgba(15, 23, 42, 0.58)';
        ctx.strokeStyle = pl.active ? pl.color : 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = pl.active ? 2 : 1;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(px, py, w, 22, 11);
        else ctx.rect(px, py, w, 22);
        ctx.fill();
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillStyle = pl.active ? pl.color : '#cbd5e1';
        ctx.fillText(pl.label, px + w / 2, py + 15);
        px += w + 8;
      });
    }

    // D. Subtle live performance/display telemetry pill (positioned clear of #actionBarP2 & #bossHud)
    if (this.targetFps > 0 || this.graphicsQuality !== 'high' || this.resolutionPreset !== 'auto' || this.displayMode === 'windowed') {
      const fpsNow = Math.max(1, Math.round(this.currentFps || 60));
      const fpsText = this.targetFps > 0 ? `${fpsNow}/${this.targetFps} FPS` : `${fpsNow} FPS`;
      const qText = (this.graphicsQuality || 'high').toUpperCase();
      const bufText = this.canvas ? `${this.canvas.width}×${this.canvas.height}` : '1280×720';
      const pillText = `${fpsText}  ·  ${qText}  ·  ${bufText}`;
      ctx.font = "800 11px 'Nunito', sans-serif";
      const tw = ctx.measureText(pillText).width + 20;
      const px = cw - tw - 12;
      const py = (this.playerMode === '2p') ? (ch - 98) : 54;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(px, py, tw, 22, 11);
      else ctx.rect(px, py, tw, 22);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(pillText, px + tw / 2, py + 15);
    }

    ctx.restore();
  }

  drawPickup(p) {
    const ctx = this.ctx;
    this.ctx.save();
    try {
      const bob = Math.sin(Date.now() / 150) * 4;
    if (p.type === 'cookie') {
      // Cookie Cat
      this.ctx.fillStyle = '#451a03';
      this.ctx.beginPath();
      this.ctx.arc(p.x - 4, p.y + bob, 12, Math.PI * 0.5, Math.PI * 1.5);
      this.ctx.fill();

      this.ctx.fillStyle = '#fed7aa';
      this.ctx.beginPath();
      this.ctx.arc(p.x + 4, p.y + bob, 12, -Math.PI * 0.5, Math.PI * 0.5);
      this.ctx.fill();

      this.ctx.fillStyle = '#451a03';
      this.ctx.beginPath();
      this.ctx.moveTo(p.x - 12, p.y - 6 + bob);
      this.ctx.lineTo(p.x - 6, p.y - 18 + bob);
      this.ctx.lineTo(p.x, p.y - 8 + bob);
      this.ctx.fill();

      this.ctx.fillStyle = '#fed7aa';
      this.ctx.beginPath();
      this.ctx.moveTo(p.x, p.y - 8 + bob);
      this.ctx.lineTo(p.x + 6, p.y - 18 + bob);
      this.ctx.lineTo(p.x + 12, p.y - 6 + bob);
      this.ctx.fill();
    } else if (p.type === 'heart') {
      // Spinel's Exact Heart Gemstone (Reference: Fighting Style/9c44aca4132b44c3a53f44b2fe6d15a9.jpeg)
      const hx = p.x, hy = p.y + bob;
      const s = 1.05;

      this.ctx.save();
      this.ctx.translate(hx, hy);
      this.ctx.scale(s, s);

      // 1. Dark Magenta Outer Bezel
      this.ctx.fillStyle = '#7a1340';
      this.ctx.beginPath();
      this.ctx.moveTo(0, 5);
      this.ctx.bezierCurveTo(-16, -10, -20, 8, 0, 22);
      this.ctx.bezierCurveTo(20, 8, 16, -10, 0, 5);
      this.ctx.fill();

      // 2. Individual Gemstone Facets Matching Canon Geometry
      // Center Triangular Shield Facet (#ff6eb6)
      this.ctx.fillStyle = '#ff6eb6';
      this.ctx.beginPath();
      this.ctx.moveTo(0, 5);
      this.ctx.lineTo(9, 7);
      this.ctx.lineTo(0, 19);
      this.ctx.lineTo(-9, 7);
      this.ctx.closePath();
      this.ctx.fill();

      // Upper Left Bright Specular Highlight Facet (#ffffff)
      this.ctx.fillStyle = '#ffffff';
      this.ctx.beginPath();
      this.ctx.moveTo(0, 5);
      this.ctx.lineTo(-9, 7);
      this.ctx.lineTo(-14, 0);
      this.ctx.lineTo(-6, -4);
      this.ctx.closePath();
      this.ctx.fill();

      // Upper Right Rose Facet (#ff52aa)
      this.ctx.fillStyle = '#ff52aa';
      this.ctx.beginPath();
      this.ctx.moveTo(0, 5);
      this.ctx.lineTo(6, -4);
      this.ctx.lineTo(14, 0);
      this.ctx.lineTo(9, 7);
      this.ctx.closePath();
      this.ctx.fill();

      // Top Left Cleft Facet (#ff80bf)
      this.ctx.fillStyle = '#ff80bf';
      this.ctx.beginPath();
      this.ctx.moveTo(0, 5);
      this.ctx.lineTo(-6, -4);
      this.ctx.lineTo(-1, -7);
      this.ctx.closePath();
      this.ctx.fill();

      // Top Right Cleft Facet (#e62b87)
      this.ctx.fillStyle = '#e62b87';
      this.ctx.beginPath();
      this.ctx.moveTo(0, 5);
      this.ctx.lineTo(1, -7);
      this.ctx.lineTo(6, -4);
      this.ctx.closePath();
      this.ctx.fill();

      // Lower Left Darker Facet (#d81e77)
      this.ctx.fillStyle = '#d81e77';
      this.ctx.beginPath();
      this.ctx.moveTo(-9, 7);
      this.ctx.lineTo(0, 19);
      this.ctx.lineTo(-11, 14);
      this.ctx.closePath();
      this.ctx.fill();

      // Lower Right Darker Facet (#b3135c)
      this.ctx.fillStyle = '#b3135c';
      this.ctx.beginPath();
      this.ctx.moveTo(9, 7);
      this.ctx.lineTo(11, 14);
      this.ctx.lineTo(0, 19);
      this.ctx.closePath();
      this.ctx.fill();

      // Crisp Facet Contour Stroke
      this.ctx.strokeStyle = '#7a1340';
      this.ctx.lineWidth = 1.2;
      this.ctx.beginPath();
      this.ctx.moveTo(0, 5); this.ctx.lineTo(9, 7); this.ctx.lineTo(0, 19); this.ctx.lineTo(-9, 7); this.ctx.closePath();
      this.ctx.stroke();

      // Ambient Shimmer Stars
      const sparkleRot = Date.now() / 300;
      this.ctx.fillStyle = '#ffffff';
      for (let sp = 0; sp < 3; sp++) {
        const sa = sparkleRot + sp * (Math.PI * 2 / 3);
        const sx = Math.cos(sa) * 18;
        const sy = 6 + Math.sin(sa) * 14;
        this.ctx.beginPath();
        this.ctx.arc(sx, sy, 1.8, 0, Math.PI * 2);
        this.ctx.fill();
      }
      this.ctx.restore();
    }
    } finally {
      this.ctx.restore();
    }
  }


  updateHUD() {
    if (!this._domHud && typeof document !== 'undefined') {
      this._domHud = {
        heartsContainer: document.getElementById('hudHearts'),
        nameEl: document.getElementById('hudCharacterName'),
        avatarEl: document.getElementById('hudAvatarIcon'),
        odLabel: document.getElementById('overdriveLabel'),
        fill: document.getElementById('harmonyBarFill'),
        pct: document.getElementById('harmonyPercent'),
        btnOverdrive: document.getElementById('btnOverdrive'),
        btnText: document.getElementById('btnOverdriveText'),
        touchOd: document.getElementById('touchOverdrive'),
        nameP2: document.getElementById('hudCharacterNameP2'),
        avatarP2: document.getElementById('hudAvatarIconP2'),
        heartsContainerP2: document.getElementById('hudHeartsP2'),
        odLabelP2: document.getElementById('overdriveLabelP2'),
        fillP2: document.getElementById('harmonyBarFillP2'),
        pctP2: document.getElementById('harmonyPercentP2'),
        btnOverdriveP2: document.getElementById('btnOverdriveP2'),
        btnTextP2: document.getElementById('btnOverdriveTextP2'),
        p2Panel: document.getElementById('hudP2Panel'),
        guardFillP1: document.getElementById('guardBarFillP1'),
        guardFillP2: document.getElementById('guardBarFillP2'),
        btnTagHud: document.getElementById('btnTagHud'),
        btnTagText: document.getElementById('btnTagText'),
        slotQ: document.getElementById('slotQ'),
        scoreEl: document.getElementById('hudScore'),
        bubbledEl: document.getElementById('hudBubbledGems')
      };
    }
    const d = this._domHud || {};

    // 1. Player 1 Hearts (HP & Defense scaled Spinel Gems)
    this.renderSpinelHearts(d.heartsContainer, false);

    // Player 1 Character Info & Character-Specific Overdrive
    const charData = GUARDIAN_DATA[this.player.activeChar] || GUARDIAN_DATA.steven;
    const nameEl = d.nameEl;
    if (nameEl && nameEl.textContent !== charData.name) nameEl.textContent = charData.name;
    const avatarEl = d.avatarEl;
    if (avatarEl && avatarEl.dataset.char !== this.player.activeChar) {
      avatarEl.dataset.char = this.player.activeChar;
      avatarEl.innerHTML = (typeof getGuardianSvg === 'function')
        ? getGuardianSvg(this.player.activeChar, 44)
        : charData.icon;
    }

    const baseOdTheme = OVERDRIVE_THEMES[this.player.activeChar] || OVERDRIVE_THEMES.steven;
    const isFusedHud = !!(this.isFused && this.player.isFusion && this.player.fusionData);
    const odTheme = isFusedHud
      ? {
          name: `${(this.player.fusionData.name || 'FUSION').toUpperCase()} SURGE`,
          short: 'FUSION SURGE',
          color: this.player.fusionData.color || baseOdTheme.color
        }
      : baseOdTheme;
    const odLabel = d.odLabel;
    if (odLabel && odLabel.textContent !== odTheme.name) odLabel.textContent = odTheme.name;

    const fill = d.fill;
    const pct = d.pct;
    const btnOverdrive = d.btnOverdrive;
    const btnText = d.btnText;
    const touchOd = d.touchOd;

    const hc = this._hudCache || (this._hudCache = {});

    if (this.isOverdriveActive) {
      const remainingPct = Math.max(0, (this.overdriveTimer / this.overdriveDuration) * 100);
      const fillW = `${remainingPct.toFixed(1)}%`;
      const secLeft = Math.ceil(this.overdriveTimer);
      const pctTxt = `${secLeft}s ACTIVE!`;
      const btnCls = 'btn-overdrive-hud active';
      const btnTxt = `SURGE ${secLeft}s`;
      if (fill && hc.p1W !== fillW) { fill.style.width = fillW; hc.p1W = fillW; }
      if (pct && hc.p1Pct !== pctTxt) { pct.textContent = pctTxt; hc.p1Pct = pctTxt; }
      if (btnOverdrive) {
        if (hc.p1Cls !== btnCls) { btnOverdrive.className = btnCls; hc.p1Cls = btnCls; }
        if (btnText && hc.p1Txt !== btnTxt) { btnText.textContent = btnTxt; hc.p1Txt = btnTxt; }
      }
      if (touchOd && hc.p1Touch !== true) { touchOd.classList.add('ready'); hc.p1Touch = true; }
    } else {
      const fillW = `${this.starPowerMeter.toFixed(1)}%`;
      const pctTxt = `${Math.floor(this.starPowerMeter)}%`;
      const isReady = this.starPowerMeter >= 100 || this.gameMode === 'practice';
      const surgeKey = this.playerMode === '2p' ? 'R' : 'U';
      const btnCls = `btn-overdrive-hud ${isReady ? 'ready' : 'disabled'}`;
      const btnTxt = isReady ? `SURGE! [${surgeKey}]` : `SURGE [${surgeKey}]`;
      if (fill && hc.p1W !== fillW) { fill.style.width = fillW; hc.p1W = fillW; }
      if (pct && hc.p1Pct !== pctTxt) { pct.textContent = pctTxt; hc.p1Pct = pctTxt; }
      if (btnOverdrive) {
        if (hc.p1Cls !== btnCls) { btnOverdrive.className = btnCls; hc.p1Cls = btnCls; }
        if (btnText && hc.p1Txt !== btnTxt) { btnText.textContent = btnTxt; hc.p1Txt = btnTxt; }
      }
      if (touchOd && hc.p1Touch !== isReady) {
        if (isReady) touchOd.classList.add('ready');
        else touchOd.classList.remove('ready');
        hc.p1Touch = isReady;
      }
    }

    // 2. Player 2 HUD Panel (Active in 2P Co-Op Mode)
    if (this.playerMode === '2p' && this.player2) {
      const charDataP2 = GUARDIAN_DATA[this.player2.activeChar] || GUARDIAN_DATA.garnet;
      const nameP2 = d.nameP2;
      if (nameP2 && nameP2.textContent !== `${charDataP2.name} (P2)`) nameP2.textContent = `${charDataP2.name} (P2)`;
      const avatarP2 = d.avatarP2;
      if (avatarP2 && avatarP2.dataset.char !== this.player2.activeChar) {
        avatarP2.dataset.char = this.player2.activeChar;
        avatarP2.innerHTML = (typeof getGuardianSvg === 'function')
          ? getGuardianSvg(this.player2.activeChar, 44)
          : charDataP2.icon;
      }

      this.renderSpinelHearts(d.heartsContainerP2, true);

      const odThemeP2 = OVERDRIVE_THEMES[this.player2.activeChar] || OVERDRIVE_THEMES.garnet;
      const odLabelP2 = d.odLabelP2;
      if (odLabelP2 && odLabelP2.textContent !== odThemeP2.name) odLabelP2.textContent = odThemeP2.name;

      const fillP2 = d.fillP2;
      const pctP2 = d.pctP2;
      const btnOverdriveP2 = d.btnOverdriveP2;
      const btnTextP2 = d.btnTextP2;

      if (this.isOverdriveActiveP2) {
        const remainingPct = Math.max(0, (this.overdriveTimerP2 / this.overdriveDuration) * 100);
        const fillW = `${remainingPct.toFixed(1)}%`;
        const secLeft = Math.ceil(this.overdriveTimerP2);
        const pctTxt = `${secLeft}s ACTIVE!`;
        const btnCls = 'btn-overdrive-hud active';
        const btnTxt = `SURGE ${secLeft}s`;
        if (fillP2 && hc.p2W !== fillW) { fillP2.style.width = fillW; hc.p2W = fillW; }
        if (pctP2 && hc.p2Pct !== pctTxt) { pctP2.textContent = pctTxt; hc.p2Pct = pctTxt; }
        if (btnOverdriveP2) {
          if (hc.p2Cls !== btnCls) { btnOverdriveP2.className = btnCls; hc.p2Cls = btnCls; }
          if (btnTextP2 && hc.p2Txt !== btnTxt) { btnTextP2.textContent = btnTxt; hc.p2Txt = btnTxt; }
        }
      } else {
        const curP2 = this.starPowerMeterP2 || 0;
        const fillW = `${curP2.toFixed(1)}%`;
        const pctTxt = `${Math.floor(curP2)}%`;
        const isReadyP2 = curP2 >= 100 || this.gameMode === 'practice';
        const btnCls = `btn-overdrive-hud ${isReadyP2 ? 'ready' : 'disabled'}`;
        const btnTxt = isReadyP2 ? 'SURGE! [O]' : 'SURGE [O]';
        if (fillP2 && hc.p2W !== fillW) { fillP2.style.width = fillW; hc.p2W = fillW; }
        if (pctP2 && hc.p2Pct !== pctTxt) { pctP2.textContent = pctTxt; hc.p2Pct = pctTxt; }
        if (btnOverdriveP2) {
          if (hc.p2Cls !== btnCls) { btnOverdriveP2.className = btnCls; hc.p2Cls = btnCls; }
          if (btnTextP2 && hc.p2Txt !== btnTxt) { btnTextP2.textContent = btnTxt; hc.p2Txt = btnTxt; }
        }
      }
    }

    // 2b. Universal Guard Gauge Bars (P1 & P2) + 1P Tag-Team Swap Button
    if (d.guardFillP1 && this.player) {
      const gMax = Math.max(1, this.player.guardMax || 100);
      const gPct = Math.max(0, Math.min(100, ((this.player.guardMeter ?? gMax) / gMax) * 100));
      const gW = `${gPct.toFixed(0)}%`;
      if (hc.g1W !== gW) { d.guardFillP1.style.width = gW; hc.g1W = gW; }
      const gState = (this.player.guardBrokenTimer > 0) ? 'broken' : (gPct < 30 ? 'low' : 'ok');
      if (hc.g1S !== gState) {
        d.guardFillP1.classList.toggle('broken', gState === 'broken');
        d.guardFillP1.classList.toggle('low', gState === 'low');
        hc.g1S = gState;
      }
    }
    if (d.guardFillP2 && this.player2) {
      const gMax2 = Math.max(1, this.player2.guardMax || 100);
      const gPct2 = Math.max(0, Math.min(100, ((this.player2.guardMeter ?? gMax2) / gMax2) * 100));
      const gW2 = `${gPct2.toFixed(0)}%`;
      if (hc.g2W !== gW2) { d.guardFillP2.style.width = gW2; hc.g2W = gW2; }
      const gState2 = (this.player2.guardBrokenTimer > 0) ? 'broken' : (gPct2 < 30 ? 'low' : 'ok');
      if (hc.g2S !== gState2) {
        d.guardFillP2.classList.toggle('broken', gState2 === 'broken');
        d.guardFillP2.classList.toggle('low', gState2 === 'low');
        hc.g2S = gState2;
      }
    }
    const hasTagPartner = this.isTagSwapActive();
    if (d.btnTagHud) {
      d.btnTagHud.style.display = hasTagPartner ? 'inline-flex' : 'none';
      if (hasTagPartner && d.btnTagText) {
        const partnerMeta = GUARDIAN_DATA[this.partnerChar1P];
        const pName = partnerMeta ? partnerMeta.name.split(' ')[0].toUpperCase() : 'PARTNER';
        const cd = this.tagSwapCooldown || 0;
        const tTxt = cd > 0 ? `TAG ${cd.toFixed(1)}s` : `TAG ${pName} [Q]`;
        if (hc.tagTxt !== tTxt) { d.btnTagText.textContent = tTxt; hc.tagTxt = tTxt; }
        d.btnTagHud.classList.toggle('cooldown', cd > 0 || (this.reserveHeartHp1P || 0) <= 0);
      }
    }
    if (d.slotQ) {
      d.slotQ.style.display = hasTagPartner ? 'flex' : 'none';
    }

    const p2Panel = d.p2Panel;
    if (p2Panel) {
      p2Panel.style.display = (this.playerMode === '2p' && this.player2) ? 'flex' : 'none';
    }

    const scoreEl = d.scoreEl;
    const curScore = `${this.score}`;
    if (scoreEl && scoreEl.textContent !== curScore) scoreEl.textContent = curScore;
    const bubbledEl = d.bubbledEl;
    const curBubbled = `${this.bubbledGemsCount}`;
    if (bubbledEl && bubbledEl.textContent !== curBubbled) bubbledEl.textContent = curBubbled;

    this.updateFusionHUD();
  }


  // ==========================================================
  // 1v1 LOCAL VERSUS MODE (Best of 3 Rounds on Any Bespoke Arena)
  // ==========================================================
  startVersusRound(roundNum = 1) {
    this.versusRoundNum = roundNum;
    this.versusTimer = 99;
    this.versusRoundOver = false;
    this.projectiles = [];
    this.pickups = [];
    this.enemyManager.reset(this.stageIndex, DIFFICULTY_CONFIG.medium, this.pickups);

    const badge = document.getElementById('hudStageBadge');
    const epSep = document.getElementById('hudEpSep');
    const waveLbl = document.getElementById('pvzWaveLabel');
    const objText = document.getElementById('hudObjectiveText');
    if (badge) { badge.style.display = 'inline-flex'; badge.textContent = 'VERSUS 1v1'; }
    if (epSep) epSep.style.display = 'inline';
    if (waveLbl) waveLbl.textContent = `R${roundNum}`;
    if (objText) { objText.style.display = 'none'; objText.textContent = ''; }

    this.initPlayerHeartPools();
    this.player.revive(null, null);
    this.player.x = 300;
    this.player.y = this.groundY;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.facing = 1;
    this.player.guardMeter = this.player.guardMax;
    this.player.guardBrokenTimer = 0;
    this.player.hitstunTimer = 0;

    if (this.player2) {
      this.player2.revive(null, null);
      this.player2.x = 980;
      this.player2.y = this.groundY;
      this.player2.vx = 0;
      this.player2.vy = 0;
      this.player2.facing = -1;
      this.player2.guardMeter = this.player2.guardMax;
      this.player2.guardBrokenTimer = 0;
      this.player2.hitstunTimer = 0;
    }

    this.updateHUD();
    this.updateActionBar();
    this.startMatchCountdown(() => {
      if (this.state !== 'playing' || this.gameMode !== 'versus') return;
      if (this.audio) {
        this.audio.playStageMusic(this.stageIndex, true);
      }
      this.showCombatBadge(`ROUND ${roundNum} — FIGHT!`, '#fde047', 1.5);
    });
  }

  checkPvPHitCollisions(dt = 0.016) {
    if (!this.player || !this.player2 || this.player.isFallen || this.player2.isFallen) return;

    const applyDuelHit = (attacker, defender, rawDamage, hitOpts = {}) => {
      if (defender.isFallen) return false;
      const duelHearts = Math.max(0.45, Math.min(2.2, (rawDamage || 18) * 0.028));
      const damaged = defender.takeDamage(duelHearts, this.particles, this.audio, Object.assign({ attackerX: attacker.x }, hitOpts));
      if (damaged) {
        if (!hitOpts.suppressVfx) {
          const hsDur = (hitOpts.guardBreak || hitOpts.ultimate) ? 0.075 : (hitOpts.heavy ? 0.052 : 0.028);
          const hsShake = (hitOpts.guardBreak || hitOpts.ultimate) ? 4.8 : (hitOpts.heavy ? 3.2 : 1.6);
          const hitDir = (defender.x >= attacker.x) ? 1 : -1;
          this.triggerHitstop(hsDur, hsShake, hitDir * (hitOpts.heavy ? 5.0 : 2.5), hitOpts.heavy ? -1.4 : -0.5);
        }
        const heartsLeft = this.damagePlayerHearts(defender, duelHearts, defender._lastMitigatedHpLoss);
        if (attacker.playerId === 'p2') {
          this.starPowerMeterP2 = Math.min(100, (this.starPowerMeterP2 || 0) + 9);
        } else {
          this.starPowerMeter = Math.min(100, (this.starPowerMeter || 0) + 9);
        }
        attacker.hitConfirmTimer = 0.24;
        if (this.particles) {
          this.particles.addHitSpark(defender.x, defender.y - 40, '#fde047', 12, 0);
        }
        if (heartsLeft <= 0) {
          this.knockoutOrPoofPlayer(defender);
        }
        this.updateHUD();
        this.checkTeamWipe();
      }
      return true;
    };

    const pairs = [
      [this.player, this.player2],
      [this.player2, this.player]
    ];

    // 1. Melee & Spin-Dash Hits
    for (const [atk, def] of pairs) {
      if (atk.isFallen || def.isFallen) continue;
      if (typeof atk.isMeleeActive === 'function' && atk.isMeleeActive()) {
        const swingId = atk._swingId || 0;
        if (swingId > 0 && atk._pvpHitStamp !== swingId) {
          const reach = (typeof atk.getMeleeReach === 'function' ? atk.getMeleeReach() : 78) + 22;
          const dx = def.x - atk.x;
          const dy = Math.abs((def.y - 36) - (atk.y - 36));
          const facingOk = (dx * (atk.facing || 1) >= -24);
          if (facingOk && Math.abs(dx) <= reach && dy <= 76) {
            atk._pvpHitStamp = swingId;
            const cStats = typeof atk.getCombatStats === 'function' ? atk.getCombatStats() : { attack: 22 };
            const dmg = Math.round((cStats.attack || 22) * (atk.attackDamageMult || 1));
            const heavy = !!(atk.isFinisherSwing || atk.attackVariant === 'up' || atk.attackVariant === 'down');
            applyDuelHit(atk, def, dmg, { heavy, guardBreak: !!atk.isFinisherSwing });
          }
        }
      } else if (atk.isSpinDashing && Math.abs(def.x - atk.x) < 58 && Math.abs(def.y - atk.y) < 58) {
        if ((atk._pvpSpinCd || 0) <= 0) {
          atk._pvpSpinCd = 0.28;
          applyDuelHit(atk, def, 24, { heavy: true });
        }
      }
      if (atk._pvpSpinCd > 0) atk._pvpSpinCd = Math.max(0, atk._pvpSpinCd - dt);
    }

    // 2. Player Projectiles vs Opposing Player
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (!p || !p.ownerPlayerId || (p.type && p.type.startsWith('enemy'))) continue;
      const attacker = (p.ownerPlayerId === 'p2') ? this.player2 : this.player;
      const defender = (p.ownerPlayerId === 'p2') ? this.player : this.player2;
      if (!defender || defender.isFallen) continue;
      if (p._pvpHit) continue;
      const hb = typeof defender.getHurtbox === 'function'
        ? defender.getHurtbox()
        : { x: defender.x - 18, y: defender.y - 64, w: 36, h: 64 };
      let hit = false;
      if (p.width && p.height) {
        const px1 = p.x - p.width * 0.5;
        const py1 = p.y - p.height * 0.5;
        hit = (px1 < hb.x + hb.w && px1 + p.width > hb.x && py1 < hb.y + hb.h && py1 + p.height > hb.y);
      } else {
        const r = p.radius || 16;
        hit = Math.hypot(p.x - defender.x, p.y - (defender.y - 36)) < (r + 22);
      }
      if (hit) {
        p._pvpHit = true;
        applyDuelHit(attacker, defender, p.damage || 28, { heavy: (p.damage || 0) >= 40, guardBreak: !!p.guardBreak });
        if (!p.pierce && !p.followOwner) {
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  finishVersusRound(winner) {
    if (winner === 'p1') this.versusRoundsP1 = (this.versusRoundsP1 || 0) + 1;
    else this.versusRoundsP2 = (this.versusRoundsP2 || 0) + 1;

    const winHero = winner === 'p1' ? this.player : this.player2;
    const winMeta = GUARDIAN_DATA[winHero?.activeChar] || { name: winner.toUpperCase() };
    this.triggerHitstop(0.10, 6);
    if (this.audio) this.audio.playSfx('victory');

    if (this.versusRoundsP1 >= 2 || this.versusRoundsP2 >= 2) {
      this.showCombatBadge(`${winner.toUpperCase()} (${winMeta.name.toUpperCase()}) WINS THE MATCH!`, '#fde047', 2.4);
      this.scheduleGameEvent(2.0, () => {
        if (this.state !== 'playing') return;
        this.state = 'victory';
        this.ultCutin = null;
        this.surgeCutin = null;
        this.releaseAllInputs();
        if (document.body) document.body.classList.remove('in-game');
        const hudEl = document.getElementById('hud');
        if (hudEl) hudEl.style.display = 'none';
        const abEl = document.getElementById('actionBarsContainer') || document.getElementById('actionBar');
        if (abEl) abEl.style.display = 'none';
        const touchBox = document.getElementById('touchControls');
        if (touchBox) { touchBox.classList.remove('active'); touchBox.style.display = 'none'; }
        const nextBtn = document.getElementById('btnNextStage');
        if (nextBtn) nextBtn.textContent = 'REMATCH ➔';
        const title = document.getElementById('victoryTitle');
        const subtitle = document.getElementById('victorySubtitle');
        if (title) title.textContent = `${winner.toUpperCase()} VICTORY — ${winMeta.name.toUpperCase()}!`;
        if (subtitle) subtitle.textContent = `1v1 Local Versus Match Complete (${this.versusRoundsP1} – ${this.versusRoundsP2})`;
        const sp = document.getElementById('vStatPoofed');
        const sb = document.getElementById('vStatBubbled');
        const ss = document.getElementById('vStatScore');
        const sr = document.getElementById('vStatRank');
        if (sp) sp.textContent = `${this.versusRoundsP1} – ${this.versusRoundsP2}`;
        if (sb) sb.textContent = `R${this.versusRoundNum}`;
        if (ss) ss.textContent = winMeta.name.toUpperCase();
        if (sr) sr.textContent = 'CHAMPION';
        const vScreen = document.getElementById('victoryScreen');
        if (vScreen) vScreen.style.display = 'flex';
      });
    } else {
      this.showCombatBadge(`${winner.toUpperCase()} TAKES ROUND ${this.versusRoundNum}!`, '#38bdf8', 1.8);
      this.scheduleGameEvent(1.8, () => {
        if (this.state === 'playing' && this.gameMode === 'versus') {
          this.startVersusRound((this.versusRoundNum || 1) + 1);
        }
      });
    }
  }


  quitGame() {
    const modal = document.getElementById('quitConfirmModal');
    if (modal) {
      modal.style.display = 'flex';
      if (this.audio) this.audio.playSfx('menuTap');
      return;
    }
    this.confirmQuitGame();
  }

  closeQuitConfirm() {
    const modal = document.getElementById('quitConfirmModal');
    if (modal) modal.style.display = 'none';
    if (this.audio) this.audio.playSfx('menuTap');
  }

  confirmQuitGame() {
    const modal = document.getElementById('quitConfirmModal');
    if (modal) modal.style.display = 'none';
    try {
      if (typeof fetch === 'function' && location.protocol && location.protocol.startsWith('http')) {
        fetch('/quit', { method: 'GET' }).catch(() => {});
      }
    } catch (e) {}
    try {
      window.close();
    } catch (e) {}
    const qs = document.getElementById('quitScreen');
    if (qs) qs.style.display = 'flex';
  }

    takeScreenshot() {
    try {
      const canvas = document.getElementById('gameCanvas');
      if (!canvas) return;
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      const now = new Date();
      const timeStr = `${now.getFullYear()}${(now.getMonth()+1).toString().padStart(2,'0')}${now.getDate().toString().padStart(2,'0')}-${now.getHours().toString().padStart(2,'0')}${now.getMinutes().toString().padStart(2,'0')}${now.getSeconds().toString().padStart(2,'0')}`;
      link.download = `Crystal-Gems-${timeStr}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Play camera shutter sound
      if (this.audio) this.audio.playSfx('cookie');

      // Visual flash indicator
      const flash = document.createElement('div');
      flash.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;background:rgba(255,255,255,0.65);pointer-events:none;z-index:99999;transition:opacity 0.35s ease-out;';
      document.body.appendChild(flash);
      requestAnimationFrame(() => {
        flash.style.opacity = '0';
        setTimeout(() => { if (flash.parentNode) flash.parentNode.removeChild(flash); }, 380);
      });

      console.log('📸 Clean screenshot captured and saved as:', link.download);
    } catch (err) {
      console.warn('Screenshot capture error:', err);
    }
  }

  syncCharGridIcons() {
    document.querySelectorAll('.char-grid-item[data-char]').forEach(item => {
      const cId = item.dataset.char;
      const b = item.querySelector('.char-item-bubble');
      if (b && typeof getGuardianSvg === 'function') {
        b.innerHTML = getGuardianSvg(cId, 52);
      }
    });
  }

  showTitleScreen() {
    if (typeof this.finishStartupSplashImmediate === 'function' && this.splashActive) {
      this.finishStartupSplashImmediate();
    } else {
      const ts = document.getElementById('titleScreen');
      if (ts) ts.classList.remove('splash-pending');
    }
    this.screenTransition = null;
    this.hitstopTimer = 0;
    this.hitShake = 0;
    this.ultCutin = null;
    this.surgeCutin = null;
    this.practiceTrials = null;
    this.isWaitingForStageExit = false;
    this.stageExitTimer = 0;
    this.stageExitPulse = 0;
    const clearBannerTitle = document.getElementById('stageClearBanner');
    if (clearBannerTitle) clearBannerTitle.style.display = 'none';
    this.setVeil(false);
    this.countdownActive = false;
    this.countdownTimer = 0;
    this._countdownLastInt = 0;
    this._countdownOnComplete = null;
    this._countdownBoomFlash = 0;
    this.arcadeWavePending = false;
    this.cutsceneActive = false;
    this.puzzleActive = false;
    this.creditsActive = false;
    this.hideAllScreens();
    this.state = 'title';
    this.releaseAllInputs();
    this.audio.isManuallyPaused = false;
    this.audio.init();
    if (this.audio.ctx && this.audio.ctx.state === 'suspended') {
      this.audio.ctx.resume().catch(() => {});
    }
    const lobbyTrack = (this.audio.bgmOverrideManual && this.audio.selectedBgm && this.audio.selectedBgm !== 'auto') ? this.audio.selectedBgm : 'intro_launch';
    this.audio.playTrackById(lobbyTrack, false);
    const ctxRunning = !!(this.audio.ctx && this.audio.ctx.state === 'running');
    if (this.updateLobbyMusicButton) this.updateLobbyMusicButton(ctxRunning && !this.audio.isManuallyPaused);

    // Reset Fusion state cleanly without spawning in-game unfuse poofs/particles
    this.isFused = false;
    this.isHyperAttack = false;
    this.hyperAttackTimer = 0;
    this.hyperAttackFired = false;
    this.synergyBuffTimer = 0;
    this.fusionEnergy = 0;
    this.fusionTimer = 0;
    this.p1HarmonyReadyTime = 0;
    this.p2HarmonyReadyTime = 0;
    this.player2AttackCooldown = 0;
    this.player2SpecialCooldown = 0;
    this.player2SkillCooldown = 0;

    if (this._preVersusPlayerMode) {
      this.playerMode = this._preVersusPlayerMode;
      this._preVersusPlayerMode = null;
    }
    const nextBtnReset = document.getElementById('btnNextStage');
    if (nextBtnReset) nextBtnReset.textContent = 'NEXT STAGE ➔';

    if (this.player) {
      this.player.isFusion = false;
      this.player.fusionKey = null;
      this.player.fusionData = null;
      this.player.isMergedInFusion = false;
      this.player.hasSynergyBuff = false;
      this.player.switchCharacter(this.selectedCharP1);
    }
    if (this.playerMode !== '2p') {
      this.player2 = null;
    } else if (this.player2) {
      this.player2.isFusion = false;
      this.player2.fusionKey = null;
      this.player2.fusionData = null;
      this.player2.isMergedInFusion = false;
      this.player2.hasSynergyBuff = false;
      this.player2.switchCharacter(this.selectedCharP2);
    }

    if (document.body) document.body.classList.remove('in-game');
    document.getElementById('hud').style.display = 'none';
    const actionBars = document.getElementById('actionBarsContainer') || document.getElementById('actionBar');
    if (actionBars) actionBars.style.display = 'none';
    const bossHud = document.getElementById('bossHud');
    if (bossHud) bossHud.style.display = 'none';
    const touchBox = document.getElementById('touchControls');
    if (touchBox) {
      touchBox.classList.remove('active');
      touchBox.style.display = 'none';
    }
    const comboEl = document.getElementById('comboDisplay');
    if (comboEl) comboEl.style.display = 'none';

    this.updateLobbyGuardian();
    this.updateLobbyDifficulty();
    document.getElementById('titleScreen').style.display = 'flex';
    this.startLobbySlideshow();
  }

  hideAllScreens() {
    document.querySelectorAll('.overlay-screen').forEach(el => el.style.display = 'none');
  }

  initEventListeners() {
    const resetAllKeys = () => {
      this.keysP1.left = false;
      this.keysP1.right = false;
      this.keysP1.up = false;
      this.keysP1.jump = false;
      this.keysP1.down = false;
      this.keysP1.shield = false;
      this.keysP1.dodge = false;
      this.keysP1.attack = false;
      this.keysP1.special = false;
      this.keysP1.skill = false;
      this.keysP1.overdrive = false;
      this.keysP1.sprint = false;

      this.keysP2.left = false;
      this.keysP2.right = false;
      this.keysP2.up = false;
      this.keysP2.jump = false;
      this.keysP2.down = false;
      this.keysP2.shield = false;
      this.keysP2.dodge = false;
      this.keysP2.attack = false;
      this.keysP2.special = false;
      this.keysP2.skill = false;
      this.keysP2.overdrive = false;
      this.keysP2.sprint = false;

      if (this.player) {
        this.player.vx = 0;
        this.player.isGuarding = false;
        this.player.isShielding = false;
        this.player.isSpinDashing = false;
        this.player.isSprinting = false;
        if (this.player.state === 'running' || this.player.state === 'walk') this.player.state = 'idle';
      }
      if (this.player2) {
        this.player2.vx = 0;
        this.player2.isGuarding = false;
        this.player2.isShielding = false;
        this.player2.isSpinDashing = false;
        this.player2.isSprinting = false;
        if (this.player2.state === 'running' || this.player2.state === 'walk') this.player2.state = 'idle';
      }

      document.querySelectorAll('.touch-btn').forEach(btn => btn.classList.remove('active-touch'));
    };

    // Screenshot & OS Focus Fix: Do NOT auto-pause on window blur!
    // Pressing PrintScreen, Windows Snipping Tool, or OS screenshot shortcut blurs window;
    // resetting keys prevents stuck controls without popping up the pause menu.
    window.addEventListener('blur', () => {
      resetAllKeys();
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        resetAllKeys();
        if (this.state === 'playing') {
          this.state = 'paused';
          if (this.syncVolumeUI) this.syncVolumeUI();
          if (syncBgmUI) syncBgmUI();
          const ps = document.getElementById('pauseScreen');
          if (ps) ps.style.display = 'flex';
          const touchBox = document.getElementById('touchControls');
          if (touchBox) touchBox.style.display = 'none';
        }
      } else {
        this.lastTime = performance.now();
      }
    });

    // Auto-lock landscape on mobile
    const lockLandscape = () => {
      try {
        if (this.isRealMobile) {
          if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(() => {});
          }
          if (screen.orientation && screen.orientation.lock) {
            screen.orientation.lock('landscape').catch(() => {});
          }
        }
      } catch (err) {}
    };
    window.addEventListener('touchstart', lockLandscape, { passive: true });
    window.addEventListener('pointerdown', lockLandscape, { passive: true });

    // Keyboard Handling for 1P and 2P modes (Strict Separation of Controls!)
    window.addEventListener('keydown', (e) => {
      // Only touch the audio graph when it actually needs unlocking.
      if (!this.audio.ctx || this.audio.ctx.state !== 'running') this.audio.init();
      this.releaseKeysOnModifierChange(e);

      // F3: Toggle Live In-Game Performance Profiler HUD
      if (e.code === 'F3') {
        e.preventDefault();
        this.showPerfHud = !this.showPerfHud;
        return;
      }

      // Modal Navigation Hotkeys (Arcade Intermission, Story Cutscene, Story Puzzle, Credits)
      if (this.arcadeWavePending || this.state === 'arcade_wait') {
        const nav = this.arcadeModalFocus || (this.arcadeModalFocus = { row: 'boon', boonIdx: 0, btnIdx: 0, boons: [] });
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
          e.preventDefault();
          if (nav.row === 'boon' && nav.boons && nav.boons.length > 0) {
            nav.boonIdx = (nav.boonIdx - 1 + nav.boons.length) % nav.boons.length;
            this.selectedArcadeBoonId = nav.boons[nav.boonIdx].id;
          } else {
            nav.btnIdx = nav.btnIdx === 0 ? 1 : 0;
          }
          if (this.audio) this.audio.playSfx('menuTap');
          this.syncArcadeModalFocus();
          return;
        }
        if (e.code === 'ArrowRight' || e.code === 'KeyD') {
          e.preventDefault();
          if (nav.row === 'boon' && nav.boons && nav.boons.length > 0) {
            nav.boonIdx = (nav.boonIdx + 1) % nav.boons.length;
            this.selectedArcadeBoonId = nav.boons[nav.boonIdx].id;
          } else {
            nav.btnIdx = nav.btnIdx === 0 ? 1 : 0;
          }
          if (this.audio) this.audio.playSfx('menuTap');
          this.syncArcadeModalFocus();
          return;
        }
        if (e.code === 'ArrowDown' || e.code === 'KeyS') {
          e.preventDefault();
          nav.row = 'action';
          if (this.audio) this.audio.playSfx('menuTap');
          this.syncArcadeModalFocus();
          return;
        }
        if (e.code === 'ArrowUp' || e.code === 'KeyW') {
          e.preventDefault();
          if (nav.boons && nav.boons.length > 0) nav.row = 'boon';
          if (this.audio) this.audio.playSfx('menuTap');
          this.syncArcadeModalFocus();
          return;
        }
        if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') {
          e.preventDefault();
          if (nav.row === 'action' && nav.btnIdx === 1) {
            this.gemOutArcade();
          } else {
            this.continueArcadeWave();
          }
          return;
        }
        if (e.code === 'Escape' || e.code === 'Backspace') {
          e.preventDefault();
          this.gemOutArcade();
          return;
        }
        return;
      }
      if (this.cutsceneActive || this.state === 'cutscene') {
        if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'ArrowRight') {
          e.preventDefault();
          this.advanceCutscene();
          return;
        }
        if (e.code === 'Escape' && !e.repeat) {
          e.preventDefault();
          this.finishCutscene();
          return;
        }
        return;
      }
      if (this.puzzleActive || this.state === 'puzzle') {
        if (e.code === 'Escape' && !e.repeat) {
          e.preventDefault();
          if (typeof this.skipCurrentPuzzle === 'function') {
            this.skipCurrentPuzzle();
          } else {
            this.puzzleActive = false;
            this.puzzleState = null;
            const ps = document.getElementById('storyPuzzleScreen');
            if (ps) ps.style.display = 'none';
            this.state = 'playing';
          }
          return;
        }
        return;
      }
      if (this.creditsActive || this.state === 'credits') {
        if (e.code === 'Escape' || e.code === 'Backspace' || e.code === 'Enter') {
          e.preventDefault();
          this.closeCreditsScreen();
          return;
        }
        return;
      }

      // Episode Clear Manual Warp Advance: press Enter or Space after 1.2s to advance immediately
      if (this.state === 'playing' && this.isWaitingForStageExit && (this.stageExitTimer || 0) >= 1.2) {
        if ((e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') && !e.repeat) {
          e.preventDefault();
          this.enterNextStageWarp();
          return;
        }
      }

      // Pause-Only Restart Shortcut [R] (Strictly disabled during active gameplay!)
      if (e.code === 'KeyR' && this.state === 'paused') {
        e.preventDefault();
        this.audio.playSfx('warpPad');
        if (this.gameMode === 'arcade') {
          this.startArcadeRun(this.arcadeMapStage || 1);
        } else if (this.gameMode === 'versus') {
          this.startNewGame('versus', { stage: this.arcadeMapStage || 1 });
        } else if (this.gameMode === 'practice') {
          this.startNewGame('practice');
        } else {
          this.startNewGame('story', { stage: this.stageIndex || 1, skipIntroFlow: true });
        }
        return;
      }

      const isTypingTarget = (() => {
        const el = e.target || (typeof document !== 'undefined' ? document.activeElement : null);
        return !!(el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable));
      })();
      const isShown = (id) => {
        const el = document.getElementById(id);
        return !!(el && el.style && el.style.display && el.style.display !== 'none');
      };
      const closeableModals = ['quitConfirmModal', 'howToPlayScreen', 'controlsScreen', 'fusionGuideScreen', 'episodeSelectScreen', 'mapSelectScreen', 'difficultyScreen', 'creditsScreen'];

      // In-game Pause / Resume Shortcut [Pause / F9] (zero-fullscreen-interference alongside Escape; keeps [P] free for 2P Overdrive & Screenshot)
      if ((e.code === 'Pause' || e.code === 'F9') && !e.ctrlKey && !e.metaKey && !e.altKey && !isTypingTarget && (this.state === 'playing' || this.state === 'paused')) {
        if (!closeableModals.some(isShown) && !isShown('settingsScreen') && !isShown('characterSelectScreen')) {
          e.preventDefault();
          if (!e.repeat) {
            if (this.state === 'playing') {
              this.pauseGame();
            } else {
              this.resumeGame();
            }
          }
          return;
        }
      }

      // Main Menu Shortcut [Esc / Return (Backspace)] for End Screens & Non-Pause Overlays
      if (e.code === 'Escape' || e.code === 'Backspace') {
        const blurActive = () => {
          try { if (typeof document !== 'undefined' && document.activeElement && typeof document.activeElement.blur === 'function') document.activeElement.blur(); } catch (err) {}
        };
        // Close top-most modal first (so Esc inside Combat Guide or Quit Confirm closes it instead of unpausing/quitting!)
        for (const modalId of closeableModals) {
          if (isShown(modalId)) {
            if (e.repeat) return;
            e.preventDefault();
            document.getElementById(modalId).style.display = 'none';
            blurActive();
            this.audio.playSfx('menuTap');
            return;
          }
        }

        // In-game: Escape toggles Pause <-> Playing ONLY (never quits to Main Menu from Pause; Backspace ignored)
        if (this.state === 'playing' || this.state === 'paused') {
          if (e.code === 'Escape' && !e.repeat) {
            e.preventDefault();
            if (this.state === 'playing') {
              this.pauseGame();
            } else if ((performance.now() - (this._fsExitPauseAt || 0)) >= 280) {
              this.resumeGame();
            }
          }
          return;
        }

        if (this.state === 'gameover' || this.state === 'victory' || isShown('gameOverScreen') || isShown('victoryScreen') || isShown('arcadeResultScreen')) {
          e.preventDefault();
          this.audio.playSfx('menuTap');
          this.showTitleScreen();
          return;
        }
        if (isShown('characterSelectScreen')) {
          e.preventDefault();
          if (this.charSelectActiveTab === 'p2') {
            if (this.playerMode === '2p' || this.selectedEntryMode === 'versus') {
              this.selectedCharP2 = this.tempSelectedChar || this.selectedCharP2;
              SafeStorage.setItem('su_selectedCharP2', this.selectedCharP2);
            } else {
              this.partnerChar1P = this.tempSelectedChar || this.partnerChar1P;
              SafeStorage.setItem('su_partnerChar1P', this.partnerChar1P);
            }
          } else {
            this.selectedCharP1 = this.tempSelectedChar || this.selectedCharP1;
            this.selectedChar = this.selectedCharP1;
            SafeStorage.setItem('su_selectedChar', this.selectedCharP1);
          }
          this.updateLobbyGuardian();
          document.getElementById('characterSelectScreen').style.display = 'none';
          blurActive();
          this.audio.playSfx('cookie');
          return;
        }
        if (isShown('settingsScreen')) {
          e.preventDefault();
          SafeStorage.setItem('su_graphicsQuality', this.graphicsQuality || 'high');
          SafeStorage.setItem('su_targetFps', String(this.targetFps || 0));
          SafeStorage.setItem('su_fastPerf', this.fastPerfMode ? '1' : '0');
          SafeStorage.setItem('su_screenShake', this.screenShakeEnabled ? '1' : '0');
          SafeStorage.setItem('su_showDamageNumbers', this.showDamageNumbers ? '1' : '0');
          SafeStorage.setItem('su_mobileTouch', this.isRealMobile ? '1' : '0');
          document.getElementById('settingsScreen').style.display = 'none';
          blurActive();
          this.audio.playSfx('cookie');
          return;
        }
        // Main Menu / Title Screen: pressing Escape opens Quit Confirmation Modal!
        if (e.code === 'Escape' && !e.repeat && isShown('titleScreen')) {
          e.preventDefault();
          this.quitGame();
          return;
        }
        return;
      }

      // Screenshot hotkey: PrintScreen (or [P] in Solo Mode)
      if (e.code === 'PrintScreen' || (e.code === 'KeyP' && this.playerMode !== '2p')) {
        e.preventDefault();
        this.takeScreenshot();
        return;
      }

      if (['KeyA', 'ArrowLeft', 'KeyD', 'ArrowRight', 'KeyW', 'ArrowUp', 'Space', 'KeyJ', 'KeyK', 'KeyL', 'KeyI', 'KeyU', 'KeyO', 'KeyS', 'ArrowDown', 'KeyE', 'KeyF', 'KeyG', 'KeyH', 'KeyR', 'KeyV', 'KeyB', 'KeyQ', 'KeyC', 'Slash'].includes(e.code)) {
        e.preventDefault();
      }

      // Fusion / Quick Assist Trigger: [V] or [B] (1P Tag-Team & 2P Co-Op), plus [Enter] in 2P
      if (this.state === 'playing' && !this.countdownActive && !e.repeat) {
        if ((this.playerMode === '2p' && ['KeyV', 'KeyB', 'Enter'].includes(e.code)) ||
            (this.playerMode !== '2p' && ['KeyV', 'KeyB'].includes(e.code))) {
          this.triggerFusion();
        }
        // 1P Tag-Team Swap: [Q] (clean no-op when playing Solo, 2P, Versus, or Fused)
        if (e.code === 'KeyQ' && this.isTagSwapActive()) {
          this.swapTagPartner();
        }
      }

      // Double-tap A / D (and ArrowLeft / ArrowRight for 2P) Sprint / Speed-Run detection!
      const nowTap = performance.now();
      const handleSprintTap = (keysObj, dirKey, codeStr) => {
        if (e.repeat) return;
        const oppKey = dirKey === 'left' ? 'right' : 'left';
        const alreadyHeld = !!keysObj[dirKey];
        if (!alreadyHeld) {
          const oppHeld = !!keysObj[oppKey];
          const oppPending = !!keysObj._lastTapCode && keysObj._lastTapCode !== codeStr && (nowTap - (keysObj._lastTapTime || 0)) < 260;
          if (oppHeld || oppPending) {
            keysObj.sprint = false;
            keysObj._lastTapCode = null;
            keysObj._lastTapTime = 0;
            return;
          }
          if (keysObj._lastTapCode === codeStr && (nowTap - (keysObj._lastTapTime || 0)) < 260) {
            keysObj.sprint = true;
          } else {
            keysObj.sprint = false;
          }
          keysObj._lastTapCode = codeStr;
          keysObj._lastTapTime = nowTap;
        }
      };

      // Freeze all gameplay combat/movement inputs during the silent 3-2-1-BOOM match countdown
      if (this.countdownActive) return;

      const bufP1 = (act) => { if (!e.repeat && this.player && typeof this.player.bufferInput === 'function') this.player.bufferInput(act, 0.11); };
      const bufP2 = (act) => { if (!e.repeat && this.player2 && typeof this.player2.bufferInput === 'function') this.player2.bufferInput(act, 0.11); };

      if (this.playerMode === '2p') {
        // Player 1 Controls (Left Hand side of keyboard — Guard decoupled from Down!)
        if (e.code === 'KeyA') { handleSprintTap(this.keysP1, 'left', 'KeyA'); this.keysP1.left = true; }
        if (e.code === 'KeyD') { handleSprintTap(this.keysP1, 'right', 'KeyD'); this.keysP1.right = true; }
        if (e.code === 'KeyW') { this.keysP1.up = true; this.keysP1.jump = true; bufP1('jump'); }
        if (e.code === 'KeyS') { this.keysP1.down = true; }
        if (e.code === 'ShiftLeft' || e.code === 'KeyC') { this.keysP1.shield = true; }
        if (e.code === 'KeyE') { this.keysP1.dodge = true; bufP1('dodge'); this.triggerSlotAnimation('slotI'); }
        if (e.code === 'KeyF') { this.keysP1.attack = true; bufP1('attack'); this.triggerSlotAnimation('slotJ'); }
        if (e.code === 'KeyG') { this.keysP1.special = true; bufP1('special'); this.triggerSlotAnimation('slotK'); }
        if (e.code === 'KeyH') { this.keysP1.skill = true; bufP1('skill'); this.triggerSlotAnimation('slotL'); }
        if (e.code === 'KeyR' && !this.countdownActive) { this.activatePinkOverdrive('p1'); }

        // Player 2 Controls (Right Hand side / Arrow keys — Guard decoupled from Down!)
        if (e.code === 'ArrowLeft') { handleSprintTap(this.keysP2, 'left', 'ArrowLeft'); this.keysP2.left = true; }
        if (e.code === 'ArrowRight') { handleSprintTap(this.keysP2, 'right', 'ArrowRight'); this.keysP2.right = true; }
        if (e.code === 'ArrowUp') { this.keysP2.up = true; this.keysP2.jump = true; bufP2('jump'); }
        if (e.code === 'ArrowDown') { this.keysP2.down = true; }
        if (e.code === 'ShiftRight' || e.code === 'Slash') { this.keysP2.shield = true; }
        if (e.code === 'KeyI') { this.keysP2.dodge = true; bufP2('dodge'); this.triggerSlotAnimation('slotP2_I'); }
        if (e.code === 'KeyJ') { this.keysP2.attack = true; bufP2('attack'); this.triggerSlotAnimation('slotP2_J'); }
        if (e.code === 'KeyK') { this.keysP2.special = true; bufP2('special'); this.triggerSlotAnimation('slotP2_K'); }
        if (e.code === 'KeyL') { this.keysP2.skill = true; bufP2('skill'); this.triggerSlotAnimation('slotP2_L'); }
        if ((e.code === 'KeyO' || e.code === 'KeyP') && !this.countdownActive) { this.activatePinkOverdrive('p2'); }
      } else {
        // Solo 1-Player Mode: A/D Move, W/Space Jump (+W Launcher), S Crouch/Drop, Shift/C Guard, J/K/L Attacks, I Dodge/Parry, Q Tag, V Assist/Fuse, U/O Surge
        if (e.code === 'KeyA') { handleSprintTap(this.keysP1, 'left', 'KeyA'); this.keysP1.left = true; }
        if (e.code === 'KeyD') { handleSprintTap(this.keysP1, 'right', 'KeyD'); this.keysP1.right = true; }
        if (e.code === 'KeyW') { this.keysP1.up = true; this.keysP1.jump = true; bufP1('jump'); }
        if (e.code === 'Space') { this.keysP1.jump = true; bufP1('jump'); }
        if (e.code === 'KeyS') { this.keysP1.down = true; }
        if (e.code === 'ShiftLeft' || e.code === 'KeyC') { this.keysP1.shield = true; }

        if (e.code === 'KeyJ') {
          this.keysP1.attack = true;
          bufP1('attack');
          this.triggerSlotAnimation('slotJ');
        }
        if (e.code === 'KeyK') {
          this.keysP1.special = true;
          bufP1('special');
          this.triggerSlotAnimation('slotK');
        }
        if (e.code === 'KeyL') {
          this.keysP1.skill = true;
          bufP1('skill');
          this.triggerSlotAnimation('slotL');
        }
        if (e.code === 'KeyI') {
          this.keysP1.dodge = true;
          bufP1('dodge');
          this.triggerSlotAnimation('slotI');
        }
        if ((e.code === 'KeyU' || e.code === 'KeyO') && !this.countdownActive) {
          this.activatePinkOverdrive('p1');
        }
      }

      // Combat key handling (Escape / Backspace / Pause-R already handled above)
    });

    // If the window loses focus, the keyup never arrives and the hero would keep
    // walking forever ("it moves by itself"). Release everything on blur/hide.
    window.addEventListener('blur', () => this.releaseAllInputs());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.releaseAllInputs();
    });
    window.addEventListener('pointerup', () => this.releaseStuckTouchKeys());
    window.addEventListener('pointercancel', () => this.releaseAllInputs());

    window.addEventListener('keyup', (e) => {
      if (this.playerMode === '2p') {
        if (e.code === 'KeyA') { this.keysP1.left = false; if (!this.keysP1.right) this.keysP1.sprint = false; }
        if (e.code === 'KeyD') { this.keysP1.right = false; if (!this.keysP1.left) this.keysP1.sprint = false; }
        if (e.code === 'KeyW') { this.keysP1.up = false; this.keysP1.jump = false; }
        if (e.code === 'KeyS') { this.keysP1.down = false; }
        if (e.code === 'ShiftLeft' || e.code === 'KeyC') { this.keysP1.shield = false; }
        if (e.code === 'KeyE') this.keysP1.dodge = false;
        if (e.code === 'KeyF') this.keysP1.attack = false;
        if (e.code === 'KeyG') this.keysP1.special = false;
        if (e.code === 'KeyH') this.keysP1.skill = false;

        if (e.code === 'ArrowLeft') { this.keysP2.left = false; if (!this.keysP2.right) this.keysP2.sprint = false; }
        if (e.code === 'ArrowRight') { this.keysP2.right = false; if (!this.keysP2.left) this.keysP2.sprint = false; }
        if (e.code === 'ArrowUp') { this.keysP2.up = false; this.keysP2.jump = false; }
        if (e.code === 'ArrowDown') { this.keysP2.down = false; }
        if (e.code === 'ShiftRight' || e.code === 'Slash') { this.keysP2.shield = false; }
        if (e.code === 'KeyI') this.keysP2.dodge = false;
        if (e.code === 'KeyJ') this.keysP2.attack = false;
        if (e.code === 'KeyK') this.keysP2.special = false;
        if (e.code === 'KeyL') this.keysP2.skill = false;
      } else {
        if (e.code === 'KeyA') { this.keysP1.left = false; if (!this.keysP1.right) this.keysP1.sprint = false; }
        if (e.code === 'KeyD') { this.keysP1.right = false; if (!this.keysP1.left) this.keysP1.sprint = false; }
        if (e.code === 'KeyW') { this.keysP1.up = false; this.keysP1.jump = false; }
        if (e.code === 'Space') { this.keysP1.jump = false; }
        if (e.code === 'KeyS') { this.keysP1.down = false; }
        if (e.code === 'ShiftLeft' || e.code === 'KeyC') { this.keysP1.shield = false; }
        if (e.code === 'KeyJ') this.keysP1.attack = false;
        if (e.code === 'KeyK') this.keysP1.special = false;
        if (e.code === 'KeyL') this.keysP1.skill = false;
        if (e.code === 'KeyI') this.keysP1.dodge = false;
      }
    });

    // Helper for safe click bindings
    const clearMenuButtonFocus = (el) => {
      try {
        if (el && typeof el.blur === 'function') el.blur();
        if (typeof document !== 'undefined' && document.activeElement && typeof document.activeElement.blur === 'function') {
          document.activeElement.blur();
        }
      } catch (e) {}
    };

    const menuNavIds = new Set(['btnArcadeMode', 'btnStoryModeEntry', 'btnVersusModeEntry', 'btnPracticeModeEntry', 'btnOpenGuide', 'btnOpenSettings', 'btnOpenCredits']);
    const safeClick = (id, fn) => {
      const el = document.getElementById(id);
      if (el) {
        let lastTime = 0;
        const trigger = (e) => {
          if (menuNavIds.has(id) && (this.splashActive || Date.now() < (this._splashGuardUntil || 0))) {
            return;
          }
          const now = Date.now();
          if (now - lastTime < 250) return;
          lastTime = now;
          clearMenuButtonFocus(el);
          try {
            this.audio.init();
            if (this.audio.ctx && this.audio.ctx.state === 'suspended') {
              this.audio.ctx.resume().catch(() => {});
            }
            fn(e);
          } catch (err) {
            console.error(`Click handler error on #${id}:`, err);
          }
        };
        el.addEventListener('click', trigger);
        el.addEventListener('touchend', (e) => {
          if (!e.defaultPrevented) trigger(e);
        }, { passive: true });
      }
    };

    // Main Menu Buttons (Frameless Concept UI Entry Points)
    safeClick('btnArcadeMode', () => {
      this.audio.playSfx('menuBloop');
      this.openCharacterSelect('arcade');
    });
    safeClick('btnStoryModeEntry', () => {
      this.audio.playSfx('menuBloop');
      this.openCharacterSelect('story');
    });
    safeClick('btnVersusModeEntry', () => {
      this.audio.playSfx('menuBloop');
      this.openCharacterSelect('versus');
    });
    safeClick('btnPracticeModeEntry', () => {
      this.audio.playSfx('menuBloop');
      this.openCharacterSelect('practice');
    });
    const openCombatGuide = () => {
      this.audio.playSfx('menuTap');
      const m = document.getElementById('howToPlayScreen');
      if (m) m.style.display = 'flex';
    };
    const closeCombatGuide = () => {
      this.audio.playSfx('menuTap');
      const m = document.getElementById('howToPlayScreen');
      if (m) m.style.display = 'none';
    };
    safeClick('btnOpenGuide', openCombatGuide);
    safeClick('btnPauseGuide', openCombatGuide);
    safeClick('btnCloseHowToPlay', closeCombatGuide);
    safeClick('btnHowToPlayGotIt', closeCombatGuide);
    safeClick('btnTagHud', () => this.swapTagPartner());
    safeClick('btnOpenCredits', () => {
      this.audio.playSfx('menuBloop');
      this.openCreditsScreen();
    });
    safeClick('btnPlayStory', () => {
      this.audio.playSfx('menuBloop');
      this.openCharacterSelect('story');
    });
    safeClick('btnPractice', () => {
      this.audio.playSfx('menuBloop');
      this.startNewGame('practice');
    });
    safeClick('btnPlayerMode', () => {
      this.audio.playSfx('menuTap');
      this.togglePlayerMode();
    });
    safeClick('btnCharDiff', () => {
      this.audio.playSfx('menuTap');
      this.cycleDifficulty();
      this.syncCharModalMeta();
    });
    safeClick('btnCharPlayerMode', () => {
      if (this.selectedEntryMode === 'versus') return;
      this.audio.playSfx('menuTap');
      this.togglePlayerMode();
      this.syncCharModalMeta();
      if (this._syncCharSelectTabs) this._syncCharSelectTabs();
      this.updateCharPreview(this.tempSelectedChar || this.selectedCharP1 || 'steven');
    });
    safeClick('btnCharEpisodes', () => {
      this.audio.playSfx('menuTap');
      if (charModal) charModal.style.display = 'none';
      this.openEpisodeScreen();
    });
    safeClick('btnCharBackMenu', () => {
      this.audio.playSfx('menuTap');
      if (charModal) charModal.style.display = 'none';
    });
    // Map Selection Buttons
    safeClick('btnCloseMapSelect', () => {
      this.audio.playSfx('menuTap');
      const mScreen = document.getElementById('mapSelectScreen');
      if (mScreen) mScreen.style.display = 'none';
    });
    safeClick('btnMapBack', () => {
      this.audio.playSfx('menuTap');
      const mScreen = document.getElementById('mapSelectScreen');
      if (mScreen) mScreen.style.display = 'none';
      this.openCharacterSelect(this.selectedEntryMode === 'versus' ? 'versus' : 'arcade');
    });
    safeClick('btnMapMainMenu', () => {
      this.audio.playSfx('menuTap');
      const mScreen = document.getElementById('mapSelectScreen');
      if (mScreen) mScreen.style.display = 'none';
      this.showTitleScreen();
    });
    safeClick('btnPlayArcadeMap', () => {
      this.audio.playSfx('menuBloop');
      const mScreen = document.getElementById('mapSelectScreen');
      if (mScreen) mScreen.style.display = 'none';
      if (this.selectedEntryMode === 'versus') {
        this.startNewGame('versus', { stage: this.arcadeMapStage || 1 });
      } else {
        this.startArcadeRun(this.arcadeMapStage || 1);
      }
    });
    // Arcade Wave Intermission & Result Buttons
    safeClick('btnArcadeContinue', () => this.continueArcadeWave());
    safeClick('btnArcadeGemOut', () => this.gemOutArcade());
    safeClick('btnArcadeMainMenu', () => {
      this.audio.playSfx('menuTap');
      this.showTitleScreen();
    });
    safeClick('btnArcadeRetry', () => {
      this.audio.playSfx('menuBloop');
      this.startArcadeRun(this.arcadeMapStage || 1);
    });
    // Story Cutscene & Puzzle Buttons
    safeClick('btnCutsceneNext', () => this.advanceCutscene());
    safeClick('btnCutsceneSkip', () => this.finishCutscene());
    safeClick('btnPuzzleHint', () => this.showPuzzleHint());
    safeClick('btnPuzzleReset', () => this.resetCurrentPuzzle());
    safeClick('btnPuzzleSkip', () => this.skipCurrentPuzzle());
    safeClick('btnPuzzleSkipFooter', () => this.skipCurrentPuzzle());
    // Credits Buttons (Hold-to-Speedup + Main Menu)
    this.bindCreditsHoldControls();
    safeClick('btnCreditsMenu', () => {
      this.audio.playSfx('menuTap');
      this.closeCreditsScreen();
    });
    safeClick('btnOpenDifficulty', () => this.openDifficultyScreen());
    safeClick('btnCloseDifficulty', () => this.closeDifficultyScreen());
    safeClick('btnConfirmDifficulty', () => {
      this.audio.playSfx('menuBloop');
      this.closeDifficultyScreen();
      this.updateLobbyDifficulty();
    });
    // Quick-cycle from the difficulty pill in the lobby
    safeClick('lobbyDifficultyPill', () => this.cycleDifficulty());
    // The five tier cards
    document.querySelectorAll('.diff-btn').forEach(btn => {
      btn.addEventListener('click', () => this.setDifficulty(btn.dataset.diff));
    });
    safeClick('btnQuitGame', () => this.quitGame());
    safeClick('btnCloseQuitConfirm', () => this.closeQuitConfirm());
    safeClick('btnQuitStay', () => this.closeQuitConfirm());
    safeClick('btnQuitConfirm', () => this.confirmQuitGame());
    safeClick('btnQuitReturn', () => {
      const qs = document.getElementById('quitScreen');
      if (qs) qs.style.display = 'none';
      this.showTitleScreen();
    });
    safeClick('btnStoryMode', () => this.toggleStoryMode());
    safeClick('btnEpisodes', () => this.openEpisodeScreen());
    safeClick('btnCloseEpisodes', () => this.closeEpisodeScreen());
    safeClick('btnCloseEpisodesBtn', () => this.closeEpisodeScreen());
    document.querySelectorAll('.episode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const ep = parseInt(btn.dataset.episode, 10);
        this.closeEpisodeScreen();
        this.startEpisode(ep);
      });
    });
    this.updateStoryModeUI();
    safeClick('btnCancelQuit', () => {
      this.audio.playSfx('menuTap');
      this.showTitleScreen();
    });

    safeClick('btnNextStage', () => {
      this.audio.playSfx('menuBloop');
      if (this.gameMode === 'versus') {
        this.startNewGame('versus', { stage: this.arcadeMapStage || 1 });
      } else {
        this.nextStage();
      }
    });
    safeClick('btnVictoryCredits', () => {
      this.audio.playSfx('menuBloop');
      this.openCreditsScreen();
    });
    safeClick('btnVictoryMenu', () => {
      this.audio.playSfx('menuTap');
      this.showTitleScreen();
    });
    safeClick('btnRetry', () => {
      this.audio.playSfx('menuBloop');
      if (this.gameMode === 'story') {
        // Retry the exact Episode where the player fell (never kick back to Episode 1!)
        this.startNewGame('story', { stage: this.stageIndex || 1, skipIntroFlow: true });
      } else if (this.gameMode === 'versus') {
        this.startNewGame('versus', { stage: this.arcadeMapStage || 1 });
      } else if (this.gameMode === 'arcade') {
        this.startArcadeRun(this.arcadeMapStage || 1);
      } else {
        this.startNewGame(this.gameMode);
      }
    });
    safeClick('btnRestartStory1', () => {
      this.audio.playSfx('menuBloop');
      this.startNewGame('story', { stage: 1 });
    });
    safeClick('btnGameOverMenu', () => {
      this.audio.playSfx('menuTap');
      this.showTitleScreen();
    });

    safeClick('btnResume', () => {
      this.audio.playSfx('menuTap');
      this.resumeGame();
    });
    safeClick('btnRestartStage', () => {
      this.audio.playSfx('menuBloop');
      if (this.gameMode === 'arcade') {
        this.startArcadeRun(this.arcadeMapStage || 1);
      } else if (this.gameMode === 'versus') {
        this.startNewGame('versus', { stage: this.arcadeMapStage || 1 });
      } else if (this.gameMode === 'practice') {
        this.startNewGame('practice');
      } else {
        this.startNewGame('story', { stage: this.stageIndex || 1, skipIntroFlow: true });
      }
    });
    safeClick('btnQuitToMenu', () => {
      this.audio.playSfx('menuTap');
      this.showTitleScreen();
    });

    // Chosen Guardian Card Button -> Opens Character Select Modal!
    const charModal = document.getElementById('characterSelectScreen');
    const syncCharGridIcons = () => {
      document.querySelectorAll('.char-grid-item[data-char]').forEach(item => {
        const cId = item.dataset.char;
        const b = item.querySelector('.char-item-bubble');
        if (b) {
          b.innerHTML = getGuardianAvatarHtml(cId, 52);
        }
      });
    };
    syncCharGridIcons();
    this.updateCharPreview(this.selectedCharP1 || 'steven');

    const syncCharSelectTabs = () => {
      const pTabs = document.getElementById('charPlayerTabs');
      const t1 = document.getElementById('tabSelectP1');
      const t2 = document.getElementById('tabSelectP2');
      const soloBar = document.getElementById('soloPartnerBar');
      const soloBtn = document.getElementById('btnSoloNoPartner');
      const is2PFlow = (this.playerMode === '2p' || this.selectedEntryMode === 'versus');
      const isPartnerTab = !is2PFlow && this.charSelectActiveTab === 'p2';
      if (pTabs) pTabs.style.display = 'flex';
      if (t1) t1.textContent = is2PFlow ? 'PLAYER 1' : 'MAIN GEM';
      if (t2) {
        if (is2PFlow) {
          t2.textContent = 'PLAYER 2';
        } else if (this.partnerChar1P && this.partnerChar1P !== this.selectedCharP1) {
          const pName = (GUARDIAN_DATA[this.partnerChar1P]?.name || this.partnerChar1P).split(' ')[0].toUpperCase();
          t2.textContent = `TAG: ${pName} [Q]`;
        } else {
          t2.textContent = 'PARTNER: SOLO';
        }
      }
      if (t1) t1.classList.toggle('active', this.charSelectActiveTab !== 'p2');
      if (t2) t2.classList.toggle('active', this.charSelectActiveTab === 'p2');
      if (soloBar) soloBar.style.display = isPartnerTab ? 'flex' : 'none';
      if (soloBtn) {
        const isSolo = !this.partnerChar1P || this.partnerChar1P === this.selectedCharP1;
        soloBtn.classList.toggle('active', isSolo);
        soloBtn.textContent = isSolo
          ? '✓ SOLO MODE ACTIVE — INDIVIDUAL [V] ULTIMATE (PICK A GEM BELOW TO ADD TAG PARTNER)'
          : 'SWITCH TO SOLO (NO TAG PARTNER) — UNLOCKS INDIVIDUAL [V] ULTIMATE';
      }
      // Lock P1's own Gem on the 1P Tag Partner tab so duplicate same-Gem tagging is impossible
      document.querySelectorAll('.char-grid-item[data-char]').forEach(item => {
        const lockSame = isPartnerTab && item.dataset.char === this.selectedCharP1;
        item.classList.toggle('partner-locked', lockSame);
      });
    };
    this._syncCharSelectTabs = syncCharSelectTabs;

    safeClick('btnSoloNoPartner', () => {
      this.audio.playSfx('menuTap');
      this.partnerChar1P = null;
      this.tempSelectedChar = null;
      SafeStorage.setItem('su_partnerChar1P', 'none');
      document.querySelectorAll('.char-grid-item[data-char]').forEach(c => c.classList.remove('active'));
      syncCharSelectTabs();
      this.updateCharPreview(this.selectedCharP1 || 'steven');
      this.updateLobbyGuardian();
    });

    const openCharModal = () => {
      this.charSelectActiveTab = 'p1';
      this.tempSelectedChar = this.selectedCharP1;
      syncCharSelectTabs();

      syncCharGridIcons();
      this.updateCharPreview(this.selectedCharP1 || 'steven');

      document.querySelectorAll('.char-grid-item[data-char]').forEach(item => {
        if (item.dataset.char === this.tempSelectedChar) item.classList.add('active');
        else item.classList.remove('active');
      });
      this.updateCharPreview(this.tempSelectedChar);
      if (charModal) charModal.style.display = 'flex';
    };
    this._openCharModalInternal = openCharModal;

    safeClick('lobbyGuardianCard', () => {
      this.audio.playSfx('weaponSummon');
      this.openCharacterSelect(this.selectedEntryMode || 'story');
    });
    safeClick('btnCloseCharSelect', () => {
      this.audio.playSfx('menuTap');
      if (this.charSelectActiveTab === 'p2') {
        if (this.playerMode === '2p' || this.selectedEntryMode === 'versus') {
          this.selectedCharP2 = this.tempSelectedChar || this.selectedCharP2;
          SafeStorage.setItem('su_selectedCharP2', this.selectedCharP2);
        } else {
          this.partnerChar1P = (this.tempSelectedChar && this.tempSelectedChar !== this.selectedCharP1) ? this.tempSelectedChar : null;
          SafeStorage.setItem('su_partnerChar1P', this.partnerChar1P || 'none');
        }
      } else {
        this.selectedCharP1 = this.tempSelectedChar || this.selectedCharP1;
        this.selectedChar = this.selectedCharP1;
        SafeStorage.setItem('su_selectedChar', this.selectedCharP1);
      }
      this.updateLobbyGuardian();
      if (charModal) charModal.style.display = 'none';
    });

    // 1P Tag Partner & 2P/Versus Guardian Tabs inside selection modal
    safeClick('tabSelectP1', () => {
      this.audio.playSfx('menuTap');
      this.charSelectActiveTab = 'p1';
      syncCharSelectTabs();
      this.tempSelectedChar = this.selectedCharP1;
      document.querySelectorAll('.char-grid-item[data-char]').forEach(item => {
        if (item.dataset.char === this.tempSelectedChar) item.classList.add('active');
        else item.classList.remove('active');
      });
      this.updateCharPreview(this.tempSelectedChar);
    });

    safeClick('tabSelectP2', () => {
      this.audio.playSfx('menuTap');
      this.charSelectActiveTab = 'p2';
      syncCharSelectTabs();
      const is2PFlow = (this.playerMode === '2p' || this.selectedEntryMode === 'versus');
      this.tempSelectedChar = is2PFlow ? this.selectedCharP2 : (this.partnerChar1P || null);
      document.querySelectorAll('.char-grid-item[data-char]').forEach(item => {
        if (this.tempSelectedChar && item.dataset.char === this.tempSelectedChar) item.classList.add('active');
        else item.classList.remove('active');
      });
      this.updateCharPreview(this.tempSelectedChar || this.selectedCharP1);
    });

    document.querySelectorAll('.char-grid-item[data-char]').forEach(item => {
      item.addEventListener('click', () => {
        this.audio.init();
        const is2PFlow = (this.playerMode === '2p' || this.selectedEntryMode === 'versus');
        if (this.charSelectActiveTab === 'p2' && !is2PFlow && item.dataset.char === this.selectedCharP1) {
          // Cannot tag with the exact same Gem as P1!
          this.audio.playSfx('hit');
          return;
        }
        document.querySelectorAll('.char-grid-item[data-char]').forEach(c => c.classList.remove('active'));
        item.classList.add('active');
        this.tempSelectedChar = item.dataset.char;

        // Auto-save and lock in guardian immediately upon click!
        if (this.charSelectActiveTab === 'p2') {
          if (is2PFlow) {
            this.selectedCharP2 = this.tempSelectedChar;
            SafeStorage.setItem('su_selectedCharP2', this.selectedCharP2);
          } else {
            this.partnerChar1P = this.tempSelectedChar;
            SafeStorage.setItem('su_partnerChar1P', this.partnerChar1P);
          }
        } else {
          this.selectedCharP1 = this.tempSelectedChar;
          this.selectedChar = this.selectedCharP1;
          SafeStorage.setItem('su_selectedChar', this.selectedCharP1);
          if (this.partnerChar1P === this.selectedCharP1) {
            this.partnerChar1P = null;
            SafeStorage.setItem('su_partnerChar1P', 'none');
          }
        }
        syncCharSelectTabs();
        this.updateCharPreview(this.tempSelectedChar);
        this.updateLobbyGuardian();

        // Shimmering weapon summon audio feedback!
        this.audio.playSfx('weaponSummon');
      });
    });

    safeClick('btnFuseHud', () => this.triggerFusion());
    safeClick('btnFuseHudP2', () => this.triggerFusion());
    safeClick('touchFuse', () => this.triggerFusion());

    safeClick('btnConfirmChar', () => {
      if (this.charSelectActiveTab === 'p2') {
        if (this.playerMode === '2p' || this.selectedEntryMode === 'versus') {
          this.selectedCharP2 = this.tempSelectedChar;
          SafeStorage.setItem('su_selectedCharP2', this.selectedCharP2);
        } else {
          this.partnerChar1P = (this.tempSelectedChar && this.tempSelectedChar !== this.selectedCharP1) ? this.tempSelectedChar : null;
          SafeStorage.setItem('su_partnerChar1P', this.partnerChar1P || 'none');
        }
      } else {
        this.selectedCharP1 = this.tempSelectedChar;
        this.selectedChar = this.selectedCharP1;
        SafeStorage.setItem('su_selectedChar', this.selectedCharP1);
      }
      this.updateLobbyGuardian();
      if (charModal) charModal.style.display = 'none';
      this.audio.playSfx('menuBloop');
      if (this.selectedEntryMode === 'arcade' || this.selectedEntryMode === 'versus') {
        this.openMapSelectScreen();
      } else if (this.selectedEntryMode === 'practice') {
        this.startNewGame('practice');
      } else {
        this.startNewGame('story', { stage: 1 });
      }
    });

    // Settings & Audio Controls
    const settingsModal = document.getElementById('settingsScreen');
    const btnSettingSound = document.getElementById('btnSettingSound');
    const btnSettingMusic = document.getElementById('btnSettingMusic');
    const btnSettingShake = document.getElementById('btnSettingShake');
    const btnSettingTouch = document.getElementById('btnSettingTouch');

    const sliderSfx = document.getElementById('sliderSfxVol');
    const sliderMusic = document.getElementById('sliderMusicVol');
    const labelSfx = document.getElementById('sliderSfxVal');
    const labelMusic = document.getElementById('sliderMusicVal');

    const pauseSliderSfx = document.getElementById('pauseSliderSfxVol');
    const pauseSliderMusic = document.getElementById('pauseSliderMusicVol');
    const pauseLabelSfx = document.getElementById('pauseSliderSfxVal');
    const pauseLabelMusic = document.getElementById('pauseSliderMusicVal');

    const syncVolumeUI = () => {
      const sfxPct = Math.round(this.audio.sfxVolume * 100);
      const musicPct = Math.round(this.audio.musicVolume * 100);

      if (sliderSfx) sliderSfx.value = sfxPct;
      if (pauseSliderSfx) pauseSliderSfx.value = sfxPct;
      if (labelSfx) labelSfx.textContent = `${sfxPct}%`;
      if (pauseLabelSfx) pauseLabelSfx.textContent = `${sfxPct}%`;

      if (sliderMusic) sliderMusic.value = musicPct;
      if (pauseSliderMusic) pauseSliderMusic.value = musicPct;
      if (labelMusic) labelMusic.textContent = `${musicPct}%`;
      if (pauseLabelMusic) pauseLabelMusic.textContent = `${musicPct}%`;
    };

    this.syncVolumeUI = syncVolumeUI;
    syncVolumeUI();

    const onSfxInput = (val) => {
      const pct = Math.max(0, Math.min(100, parseInt(val, 10) || 0));
      this.audio.setSfxVolume(pct / 100);
      syncVolumeUI();
    };

    const onMusicInput = (val) => {
      const pct = Math.max(0, Math.min(100, parseInt(val, 10) || 0));
      this.audio.setMusicVolume(pct / 100);
      syncVolumeUI();
    };

    if (sliderSfx) {
      sliderSfx.addEventListener('input', (e) => onSfxInput(e.target.value));
      sliderSfx.addEventListener('change', () => this.audio.playSfx('menuTap'));
    }
    if (pauseSliderSfx) {
      pauseSliderSfx.addEventListener('input', (e) => onSfxInput(e.target.value));
      pauseSliderSfx.addEventListener('change', () => this.audio.playSfx('menuTap'));
    }

    if (sliderMusic) {
      sliderMusic.addEventListener('input', (e) => onMusicInput(e.target.value));
    }
    if (pauseSliderMusic) {
      pauseSliderMusic.addEventListener('input', (e) => onMusicInput(e.target.value));
    }

    this.screenShakeEnabled = SafeStorage.getItem('su_screenShake') !== '0';
    this.showDamageNumbers = SafeStorage.getItem('su_showDamageNumbers') !== '0';

    // Dynamically ensure Damage Numbers toggle button exists in Graphics panel alongside Screen Shake
    let btnSettingDmgNumbers = document.getElementById('btnSettingDmgNumbers');
    if (!btnSettingDmgNumbers && btnSettingShake && btnSettingShake.parentElement) {
      btnSettingShake.parentElement.style.gridTemplateColumns = '1fr 1fr';
      btnSettingDmgNumbers = document.createElement('button');
      btnSettingDmgNumbers.type = 'button';
      btnSettingDmgNumbers.className = 'toggle-btn';
      btnSettingDmgNumbers.id = 'btnSettingDmgNumbers';
      btnSettingDmgNumbers.textContent = this.showDamageNumbers ? 'Damage Numbers: ON' : 'Damage Numbers: OFF';
      btnSettingShake.parentElement.appendChild(btnSettingDmgNumbers);
    }

    // Jukebox Background Music (BGM) Track Selector Listeners (Lobby, Settings & Pause)
    const selectBgm = document.getElementById('selectBgmTrack');
    const pauseSelectBgm = document.getElementById('pauseSelectBgmTrack');
    const lobbySelectBgm = document.getElementById('lobbySelectBgm');

    const syncBgmUI = () => {
      let cur = this.audio.bgmOverrideManual ? (this.audio.selectedBgm || 'intro_launch') : (this.audio.currentTrack || 'intro_launch');
      if (cur === 'auto' || cur === 'menu') cur = 'intro_launch';
      if (selectBgm) selectBgm.value = cur;
      if (pauseSelectBgm) pauseSelectBgm.value = cur;
      if (lobbySelectBgm) lobbySelectBgm.value = cur;
      [selectBgm, pauseSelectBgm, lobbySelectBgm].forEach(el => {
        if (el && typeof el.syncDropdownLabel === 'function') el.syncDropdownLabel();
      });
      if (this.updateLobbyMusicButton) {
        const ctxRunning = !!(this.audio.ctx && this.audio.ctx.state === 'running');
        this.updateLobbyMusicButton(ctxRunning && !!this.audio.musicInterval && !this.audio.isManuallyPaused);
      }
    };
    syncBgmUI();

    const onBgmChange = (val) => {
      this.audio.init();
      this.audio.musicEnabled = true;
      this.audio.isManuallyPaused = false;
      SafeStorage.setItem('su_musicEnabled', 'true');
      this.audio.setBgmOverride(val);
      if (typeof this.audio.playTrackById === 'function') {
        this.audio.playTrackById(val, false);
      }
      if (btnSettingMusic) btnSettingMusic.textContent = 'Synth Music (BGM): ON';
      syncBgmUI();
      if (this.updateLobbyMusicButton) this.updateLobbyMusicButton(true);
      this.audio.playSfx('menuTap');
    };

    if (lobbySelectBgm) {
      lobbySelectBgm.addEventListener('change', (e) => onBgmChange(e.target.value));
    }
    if (selectBgm) {
      selectBgm.addEventListener('change', (e) => onBgmChange(e.target.value));
    }
    if (pauseSelectBgm) {
      pauseSelectBgm.addEventListener('change', (e) => onBgmChange(e.target.value));
    }

    safeClick('btnLobbyPlayMusic', (e) => {
      if (e) {
        if (e.stopPropagation) e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      }
      const armed = this._lobbyPlayDownArmed;
      this._lobbyPlayDownArmed = null;
      const shouldPause = armed ? (armed === 'pause') : this.audio.isActivelyPlaying();
      if (shouldPause) {
        this.audio.pauseMusic();
        if (this.updateLobbyMusicButton) this.updateLobbyMusicButton(false);
      } else {
        const cur = (this.audio.bgmOverrideManual && this.audio.selectedBgm && this.audio.selectedBgm !== 'auto') ? this.audio.selectedBgm : 'intro_launch';
        this.audio.resumeMusic(cur);
        const btnSettingMusic = document.getElementById('btnSettingMusic');
        if (btnSettingMusic) btnSettingMusic.textContent = 'Synth Music (BGM): ON';
        if (this.updateLobbyMusicButton) this.updateLobbyMusicButton(true);
      }
    });

    safeClick('btnOpenSettings', () => {
      this.audio.playSfx('menuTap');
      syncVolumeUI();
      syncBgmUI();
      if (btnSettingSound) btnSettingSound.textContent = this.audio.soundEnabled ? 'Sound Effects: ON' : 'Sound Effects: OFF';
      if (btnSettingMusic) btnSettingMusic.textContent = this.audio.musicEnabled ? 'Synth Music (BGM): ON' : 'Synth Music (BGM): OFF';
      if (btnSettingShake) btnSettingShake.textContent = this.screenShakeEnabled ? 'Screen Shake: ON' : 'Screen Shake: OFF';
      if (btnSettingDmgNumbers) btnSettingDmgNumbers.textContent = this.showDamageNumbers ? 'Damage Numbers: ON' : 'Damage Numbers: OFF';
      if (btnSettingTouch) btnSettingTouch.textContent = this.isRealMobile ? 'Mobile Controls: FORCED ON' : 'Mobile Controls: AUTO';
      this.switchSettingsTab('audio');
      this.syncGraphicsUI();
      this.syncResolutionUI();
      if (settingsModal) settingsModal.style.display = 'flex';
    });

    document.querySelectorAll('.settings-tab-btn[data-stab]').forEach(tabBtn => {
      tabBtn.addEventListener('click', () => {
        this.audio.playSfx('menuTap');
        this.switchSettingsTab(tabBtn.dataset.stab || 'audio');
      });
    });

    document.querySelectorAll('.gfx-btn[data-gfx]').forEach(gfxBtn => {
      gfxBtn.addEventListener('click', () => {
        this.audio.playSfx('menuTap');
        this.applyGraphicsPreset(gfxBtn.dataset.gfx || 'high');
      });
    });

    document.querySelectorAll('.fps-btn[data-fps]').forEach(fpsBtn => {
      fpsBtn.addEventListener('click', () => {
        this.audio.playSfx('menuTap');
        this.setTargetFps(parseInt(fpsBtn.dataset.fps || '0', 10));
      });
    });

    document.querySelectorAll('.display-mode-btn[data-dmode]').forEach(modeBtn => {
      modeBtn.addEventListener('click', () => {
        this.audio.playSfx('menuTap');
        this.applyDisplayMode(modeBtn.dataset.dmode || 'borderless');
      });
    });

    document.querySelectorAll('.res-btn[data-res]').forEach(resBtn => {
      resBtn.addEventListener('click', () => {
        this.audio.playSfx('menuTap');
        this.applyResolution(resBtn.dataset.res || 'auto');
      });
    });

    safeClick('btnSettingFullscreen', () => {
      this.audio.playSfx('menuTap');
      const nextMode = document.fullscreenElement ? 'borderless' : 'fullscreen';
      this.applyDisplayMode(nextMode);
    });

    safeClick('btnCloseSettings', () => {
      this.audio.playSfx('menuTap');
      if (settingsModal) settingsModal.style.display = 'none';
    });

    safeClick('btnSettingSound', () => {
      this.audio.playSfx('menuTap');
      const enabled = this.audio.toggleSound();
      if (btnSettingSound) btnSettingSound.textContent = enabled ? 'Sound Effects: ON' : 'Sound Effects: OFF';
      const soundBtn = document.getElementById('btnSoundToggle');
      if (soundBtn) soundBtn.textContent = enabled ? 'Sound: ON' : 'Sound: OFF';
    });

    safeClick('btnSettingMusic', () => {
      this.audio.playSfx('menuTap');
      const enabled = this.audio.toggleMusic();
      if (btnSettingMusic) btnSettingMusic.textContent = enabled ? 'Synth Music (BGM): ON' : 'Synth Music (BGM): OFF';
      if (this.updateLobbyMusicButton) this.updateLobbyMusicButton(enabled);
    });

    safeClick('btnSettingShake', () => {
      this.audio.playSfx('menuTap');
      this.screenShakeEnabled = !this.screenShakeEnabled;
      SafeStorage.setItem('su_screenShake', this.screenShakeEnabled ? '1' : '0');
      if (btnSettingShake) btnSettingShake.textContent = this.screenShakeEnabled ? 'Screen Shake: ON' : 'Screen Shake: OFF';
    });

    safeClick('btnSettingDmgNumbers', () => {
      this.audio.playSfx('menuTap');
      this.showDamageNumbers = !this.showDamageNumbers;
      SafeStorage.setItem('su_showDamageNumbers', this.showDamageNumbers ? '1' : '0');
      if (btnSettingDmgNumbers) btnSettingDmgNumbers.textContent = this.showDamageNumbers ? 'Damage Numbers: ON' : 'Damage Numbers: OFF';
    });

    document.addEventListener('fullscreenchange', () => {
      const isFs = !!document.fullscreenElement;
      if (isFs) {
        this._pendingFullscreenRestore = false;
        if (this.displayMode !== 'fullscreen') {
          this.applyDisplayMode('fullscreen', { persist: true, skipFullscreenRequest: true });
        } else {
          this._lockEscapeKey();
          this.syncResolutionUI();
        }
      } else if (this.displayMode === 'fullscreen') {
        // Preserve displayMode = 'fullscreen' when the browser/webview forces fullscreen exit
        // (e.g. Escape when Keyboard Lock is unsupported), and auto-pause active gameplay.
        this._pendingFullscreenRestore = true;
        this._unlockEscapeKey();
        if (this.state === 'playing') {
          this._fsExitPauseAt = performance.now();
          this.pauseGame();
        }
        if (typeof fitGameToViewport === 'function') fitGameToViewport();
        this.syncResolutionUI();
      } else {
        this.syncResolutionUI();
      }
    });

    safeClick('btnSettingTouch', () => {
      this.audio.playSfx('menuTap');
      this.isRealMobile = !this.isRealMobile;
      if (btnSettingTouch) btnSettingTouch.textContent = this.isRealMobile ? 'Mobile Controls: FORCED ON' : 'Mobile Controls: FORCED OFF';
      const touchBox = document.getElementById('touchControls');
      if (touchBox && this.state === 'playing') {
        touchBox.style.display = this.isRealMobile ? 'flex' : 'none';
      }
    });

    safeClick('btnSaveSettings', () => {
      this.audio.playSfx('menuTap');
      SafeStorage.setItem('su_graphicsQuality', this.graphicsQuality || 'high');
      SafeStorage.setItem('su_targetFps', String(this.targetFps || 0));
      SafeStorage.setItem('su_screenShake', this.screenShakeEnabled ? '1' : '0');
      SafeStorage.setItem('su_showDamageNumbers', this.showDamageNumbers ? '1' : '0');
      SafeStorage.setItem('su_resolutionPreset', this.resolutionPreset || 'auto');
      SafeStorage.setItem('su_displayMode', this.displayMode || 'fullscreen');
      if (settingsModal) settingsModal.style.display = 'none';
    });

    // Sound toggle
    safeClick('btnSoundToggle', () => {
      this.audio.playSfx('menuTap');
      const enabled = this.audio.toggleSound();
      const soundBtn = document.getElementById('btnSoundToggle');
      if (soundBtn) soundBtn.textContent = enabled ? '🔊' : '🔇';
    });

    // Mobile UI Toggle
    safeClick('btnMobileToggle', () => {
      const touchBox = document.getElementById('touchControls');
      if (touchBox) {
        const isShown = touchBox.style.display === 'flex';
        touchBox.style.display = isShown ? 'none' : 'flex';
      }
    });

    safeClick('btnScreenshot', () => this.takeScreenshot());

    safeClick('btnPause', () => {
      this.pauseGame();
    });

    // Touch controls binding
    const bindTouch = (id, keyName) => {
      const el = document.getElementById(id);
      if (!el) return;
      let activeTouchId = null;

      const press = (e) => {
        if (e.cancelable) e.preventDefault();
        this.audio.init();
        this.keysP1[keyName] = true;
        el.classList.add('active-touch');
        if (navigator.vibrate) {
          try { navigator.vibrate(12); } catch (vErr) {}
        }
        if (keyName === 'attack') this.triggerSlotAnimation('slotJ');
        if (keyName === 'special') this.triggerSlotAnimation('slotK');
        if (keyName === 'skill') this.triggerSlotAnimation('slotL');
      };

      const release = (e) => {
        if (e && e.cancelable) e.preventDefault();
        this.keysP1[keyName] = false;
        el.classList.remove('active-touch');
        activeTouchId = null;
      };

      el.addEventListener('touchstart', (e) => {
        if (activeTouchId === null && e.changedTouches.length > 0) {
          activeTouchId = e.changedTouches[0].identifier;
          press(e);
        }
      }, { passive: false });

      el.addEventListener('touchend', (e) => {
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === activeTouchId) {
            release(e);
            break;
          }
        }
      }, { passive: false });

      el.addEventListener('touchcancel', (e) => {
        release(e);
      }, { passive: false });

      el.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' || activeTouchId === null) {
          press(e);
          try { el.setPointerCapture(e.pointerId); } catch (err) {}
        }
      });

      el.addEventListener('pointerup', (e) => {
        release(e);
        try { el.releasePointerCapture(e.pointerId); } catch (err) {}
      });

      el.addEventListener('pointercancel', (e) => {
        release(e);
        try { el.releasePointerCapture(e.pointerId); } catch (err) {}
      });
    };

    bindTouch('touchLeft', 'left');
    bindTouch('touchRight', 'right');
    bindTouch('touchJump', 'jump');
    bindTouch('touchAttack', 'attack');
    bindTouch('touchSpecial', 'special');
    bindTouch('touchSkill', 'skill');
    bindTouch('touchDodge', 'dodge');

    // Clickable Action Bar Slots for Desktop
    safeClick('slotJ', () => {
      this.keysP1.attack = true;
      this.triggerSlotAnimation('slotJ');
      setTimeout(() => { this.keysP1.attack = false; }, 80);
    });
    safeClick('slotK', () => {
      this.keysP1.special = true;
      this.triggerSlotAnimation('slotK');
      setTimeout(() => { this.keysP1.special = false; }, 80);
    });
    safeClick('slotL', () => {
      this.keysP1.skill = true;
      this.triggerSlotAnimation('slotL');
      setTimeout(() => { this.keysP1.skill = false; }, 80);
    });
    safeClick('slotI', () => {
      this.keysP1.dodge = true;
      this.triggerSlotAnimation('slotI');
      setTimeout(() => { this.keysP1.dodge = false; }, 80);
    });
    safeClick('slotQ', () => {
      if (!this.isTagSwapActive()) return;
      this.triggerSlotAnimation('slotQ');
      this.swapTagPartner();
    });
    safeClick('slotV', () => {
      this.triggerSlotAnimation('slotV');
      this.triggerFusion();
    });

    // P2 Clickable Action Bar Slots (Desktop)
    safeClick('slotP2_J', () => {
      this.keysP2.attack = true;
      this.triggerSlotAnimation('slotP2_J');
      setTimeout(() => { this.keysP2.attack = false; }, 80);
    });
    safeClick('slotP2_K', () => {
      this.keysP2.special = true;
      this.triggerSlotAnimation('slotP2_K');
      setTimeout(() => { this.keysP2.special = false; }, 80);
    });
    safeClick('slotP2_L', () => {
      this.keysP2.skill = true;
      this.triggerSlotAnimation('slotP2_L');
      setTimeout(() => { this.keysP2.skill = false; }, 80);
    });
    safeClick('slotP2_I', () => {
      this.keysP2.dodge = true;
      this.triggerSlotAnimation('slotP2_I');
      setTimeout(() => { this.keysP2.dodge = false; }, 80);
    });
    safeClick('slotP2_V', () => {
      this.triggerSlotAnimation('slotP2_V');
      this.triggerFusion();
    });

    // Overdrive Button Listeners
    safeClick('btnOverdrive', () => this.activatePinkOverdrive('p1'));
    safeClick('btnOverdriveP2', () => this.activatePinkOverdrive('p2'));

    const touchOverdrive = document.getElementById('touchOverdrive');
    if (touchOverdrive) {
      touchOverdrive.addEventListener('touchstart', (e) => {
        if (e.cancelable) e.preventDefault();
        this.audio.init();
        this.activatePinkOverdrive('p1');
        touchOverdrive.classList.add('active-touch');
      }, { passive: false });

      touchOverdrive.addEventListener('touchend', (e) => {
        if (e && e.cancelable) e.preventDefault();
        touchOverdrive.classList.remove('active-touch');
      }, { passive: false });
    }
  }

  triggerSlotAnimation(slotId) {
    const slot = document.getElementById(slotId);
    if (!slot) return;
    slot.classList.remove('active-trigger');
    void slot.offsetWidth;
    slot.classList.add('active-trigger');
  }

  updateCooldowns() {
    if (!this._cdDom && typeof document !== 'undefined') {
      this._cdDom = {
        slotJ: document.getElementById('slotJ'), cdJ: document.getElementById('cdJ'), cdTimerJ: document.getElementById('cdTimerJ'),
        slotK: document.getElementById('slotK'), cdK: document.getElementById('cdK'), cdTimerK: document.getElementById('cdTimerK'),
        slotL: document.getElementById('slotL'), cdL: document.getElementById('cdL'), cdTimerL: document.getElementById('cdTimerL'),
        slotI: document.getElementById('slotI'), cdI: document.getElementById('cdI'), cdTimerI: document.getElementById('cdTimerI'),
        slotQ: document.getElementById('slotQ'), cdQ: document.getElementById('cdQ'), cdTimerQ: document.getElementById('cdTimerQ'),
        slotP2_J: document.getElementById('slotP2_J'), cdP2_J: document.getElementById('cdP2_J'), cdTimerP2_J: document.getElementById('cdTimerP2_J'),
        slotP2_K: document.getElementById('slotP2_K'), cdP2_K: document.getElementById('cdP2_K'), cdTimerP2_K: document.getElementById('cdTimerP2_K'),
        slotP2_L: document.getElementById('slotP2_L'), cdP2_L: document.getElementById('cdP2_L'), cdTimerP2_L: document.getElementById('cdTimerP2_L'),
        slotP2_I: document.getElementById('slotP2_I'), cdP2_I: document.getElementById('cdP2_I'), cdTimerP2_I: document.getElementById('cdTimerP2_I'),
        touchCdDodge: document.getElementById('touchCdDodge'),
        cache: {}
      };
    }
    const cd = this._cdDom;
    if (!cd) return;

    const setRadial = (key, slotEl, overlayEl, timerEl, val, max) => {
      if (!overlayEl) return;
      const clamped = Math.max(0, val || 0);
      const ratio = max > 0 ? Math.min(1, clamped / max) : 0;
      const deg = clamped <= 0.02 ? '0deg' : `${(ratio * 360).toFixed(1)}deg`;
      const txt = clamped <= 0.08 ? '' : (clamped >= 1 ? `${Math.ceil(clamped)}` : `${clamped.toFixed(1)}`);
      const onCd = clamped > 0.04;
      const cacheVal = `${deg}|${txt}|${onCd ? 1 : 0}`;
      if (cd.cache[key] !== cacheVal) {
        cd.cache[key] = cacheVal;
        overlayEl.style.setProperty('--cd-deg', deg);
        if (timerEl) timerEl.textContent = txt;
        if (slotEl) slotEl.classList.toggle('on-cooldown', onCd);
      }
    };

    setRadial('j', cd.slotJ, cd.cdJ, cd.cdTimerJ, this.player.attackCooldown, this.player.maxAttackCd || 0.28);
    setRadial('k', cd.slotK, cd.cdK, cd.cdTimerK, this.player.specialCooldown, this.player.maxSpecialCd || 0.95);
    setRadial('l', cd.slotL, cd.cdL, cd.cdTimerL, this.player.skillCooldown, this.player.maxSkillCd || 3.4);
    setRadial('i', cd.slotI, cd.cdI, cd.cdTimerI, this.player.dodgeCooldown, 0.55);
    const hasTagPartner = this.isTagSwapActive();
    if (cd.slotQ) {
      if (!hasTagPartner) {
        cd.slotQ.style.display = 'none';
      } else {
        setRadial('q', cd.slotQ, cd.cdQ, cd.cdTimerQ, this.tagSwapCooldown || 0, 4.5);
      }
    }

    if (this.playerMode === '2p' && this.player2) {
      const merged = !!(this.isFused && this.player2.isMergedInFusion);
      setRadial('p2j', cd.slotP2_J, cd.cdP2_J, cd.cdTimerP2_J, merged ? (this.player2AttackCooldown || 0) : this.player2.attackCooldown, this.player2.maxAttackCd || 0.28);
      setRadial('p2k', cd.slotP2_K, cd.cdP2_K, cd.cdTimerP2_K, merged ? (this.player2SpecialCooldown || 0) : this.player2.specialCooldown, this.player2.maxSpecialCd || 1.05);
      setRadial('p2l', cd.slotP2_L, cd.cdP2_L, cd.cdTimerP2_L, merged ? (this.player2SkillCooldown || 0) : this.player2.skillCooldown, this.player2.maxSkillCd || 3.6);
      setRadial('p2i', cd.slotP2_I, cd.cdP2_I, cd.cdTimerP2_I, merged ? this.player.dodgeCooldown : this.player2.dodgeCooldown, 0.55);
    }

    if (cd.touchCdDodge) {
      const pct = this.player.dodgeCooldown <= 0 ? '0%' : `${Math.min(100, Math.max(0, (this.player.dodgeCooldown / 0.55) * 100)).toFixed(1)}%`;
      if (cd.cache.td !== pct) {
        cd.cache.td = pct;
        cd.touchCdDodge.style.height = pct;
      }
    }
  }

  // ============================================================================
  // CONCEPT UI: HOVER PHYSICS, RESOLUTION, ARCADE MODE, CUTSCENES, PUZZLES, CREDITS
  // ============================================================================
  initInteractiveHoverPhysics() {
    if (this._hoverPhysicsBound || typeof document === 'undefined') return;
    this._hoverPhysicsBound = true;
    const selector = '.menu-link-btn, .hover-float, .modal-card, .map-card-item, .char-grid-item, .diff-btn, .episode-btn, .puzzle-tile';
    document.addEventListener('pointermove', (e) => {
      const target = e.target && e.target.closest ? e.target.closest(selector) : null;
      if (this._activeHoverEl && this._activeHoverEl !== target) {
        this._activeHoverEl.style.setProperty('--mx', '0px');
        this._activeHoverEl.style.setProperty('--my', '0px');
      }
      // Clear lingering focus from clicked main menu buttons when navigating by mouse
      if (target && target.classList && target.classList.contains('menu-link-btn') &&
          document.activeElement && document.activeElement !== target &&
          document.activeElement.classList && document.activeElement.classList.contains('menu-link-btn')) {
        try { document.activeElement.blur(); } catch (err) {}
      }
      this._activeHoverEl = target;
      if (!target) return;
      const rect = target.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2));
      const ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2));
      target.style.setProperty('--mx', `${(nx * 6).toFixed(2)}px`);
      target.style.setProperty('--my', `${(ny * 4).toFixed(2)}px`);
    }, { passive: true });
    document.addEventListener('pointerleave', () => {
      if (this._activeHoverEl) {
        this._activeHoverEl.style.setProperty('--mx', '0px');
        this._activeHoverEl.style.setProperty('--my', '0px');
        this._activeHoverEl = null;
      }
    }, true);
  }

  switchSettingsTab(tab = 'audio') {
    const panels = {
      audio: document.getElementById('settingsPanelAudio'),
      graphics: document.getElementById('settingsPanelGraphics'),
      resolution: document.getElementById('settingsPanelResolution')
    };
    Object.entries(panels).forEach(([k, el]) => {
      if (el) el.style.display = (k === tab) ? 'block' : 'none';
    });
    document.querySelectorAll('.settings-tab-btn[data-stab]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.stab === tab);
    });
  }

  syncGraphicsUI() {
    document.querySelectorAll('.gfx-btn[data-gfx]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.gfx === (this.graphicsQuality || 'high'));
    });
    document.querySelectorAll('.fps-btn[data-fps]').forEach(btn => {
      btn.classList.toggle('active', parseInt(btn.dataset.fps || '0', 10) === (this.targetFps || 0));
    });
    const btnDmg = document.getElementById('btnSettingDmgNumbers');
    if (btnDmg) btnDmg.textContent = this.showDamageNumbers ? 'Damage Numbers: ON' : 'Damage Numbers: OFF';
    const btnShk = document.getElementById('btnSettingShake');
    if (btnShk) btnShk.textContent = this.screenShakeEnabled ? 'Screen Shake: ON' : 'Screen Shake: OFF';
    const statusEl = document.getElementById('gfxPresetStatus');
    if (statusEl) {
      const qLabel = (this.graphicsQuality || 'high').toUpperCase();
      const fpsLabel = this.targetFps > 0 ? `${this.targetFps} FPS cap` : 'uncapped frame rate';
      const detailDesc = this.graphicsQuality === 'low'
        ? 'lightweight particles, reduced stars/clouds, no shadow glow'
        : this.graphicsQuality === 'medium'
          ? 'balanced particle density and moderate glow effects'
          : 'full particle density and gem glow effects';
      statusEl.textContent = `${qLabel} graphics (${detailDesc}) · ${fpsLabel}.`;
    }
  }

  applyGraphicsPreset(tier = 'high', opts = {}) {
    const valid = ['low', 'medium', 'high'].includes(tier) ? tier : 'high';
    this.graphicsQuality = valid;
    this.fastPerfMode = valid === 'low';
    this.gfxShadowMult = valid === 'low' ? 0 : (valid === 'medium' ? 0.5 : 1.0);
    if (this.particles) {
      if (typeof this.particles.setQuality === 'function') this.particles.setQuality(valid);
      if (typeof this.particles.setQualityPreset === 'function') this.particles.setQualityPreset(valid);
    }
    if (this.environment) {
      this.environment.quality = valid;
    }
    if (opts.persist !== false) {
      SafeStorage.setItem('su_graphicsQuality', valid);
      SafeStorage.setItem('su_fastPerf', this.fastPerfMode ? '1' : '0');
    }
    this.updateCanvasResolution();
    this.syncGraphicsUI();
  }

  setTargetFps(fps = 0, opts = {}) {
    const parsed = parseInt(fps, 10);
    const valid = [0, 30, 60, 120].includes(parsed) ? parsed : 0;
    this.targetFps = valid;
    this._lastRenderedFrameTime = 0;
    if (opts.persist !== false) {
      SafeStorage.setItem('su_targetFps', String(valid));
    }
    this.syncGraphicsUI();
  }

  updateCanvasResolution() {
    if (!this.canvas) return;
    const preset = this.resolutionPreset || 'auto';
    // Explicit resolution presets set exact backing buffer (720p / 900p / 1080p);
    // Auto Fit caps cleanly at 1280x720 (1.0x logical resolution) on HIGH so 1080p displays lock 60 FPS.
    let resScale = this.graphicsQuality === 'low'
      ? 0.65
      : (this.graphicsQuality === 'medium' ? 0.85 : 1.0);
    if (preset === '1280x720') resScale = 1.0;
    else if (preset === '1600x900') resScale = 1.25;
    else if (preset === '1920x1080') resScale = 1.5;

    this.renderScale = resScale;
    const targetW = Math.round(1280 * resScale);
    const targetH = Math.round(720 * resScale);
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
    this.canvas.style.imageRendering = (this.graphicsQuality === 'low') ? 'pixelated' : 'auto';
    if (this.ctx) {
      this.ctx.imageSmoothingEnabled = (this.graphicsQuality !== 'low');
    }
    this.syncResolutionUI();
  }

  syncResolutionUI() {
    document.querySelectorAll('.res-btn[data-res]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.res === (this.resolutionPreset || 'auto'));
    });
    document.querySelectorAll('.display-mode-btn[data-dmode]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.dmode === (this.displayMode || 'fullscreen'));
    });
    const statusEl = document.getElementById('resModeStatus');
    if (statusEl) {
      const mLabel = (this.displayMode || 'fullscreen').toUpperCase();
      const rLabel = (this.resolutionPreset === 'auto') ? 'AUTO FIT' : this.resolutionPreset;
      const bufW = this.canvas ? this.canvas.width : 1280;
      const bufH = this.canvas ? this.canvas.height : 720;
      statusEl.textContent = `${mLabel} mode · ${rLabel} (Render buffer: ${bufW}×${bufH})`;
    }
  }

  _lockEscapeKey() {
    try {
      navigator.keyboard?.lock?.(['Escape']).catch(() => {});
    } catch (e) {}
  }

  _unlockEscapeKey() {
    try {
      navigator.keyboard?.unlock?.();
    } catch (e) {}
  }

  _requestFullscreenWithEscapeLock() {
    this._pendingFullscreenRestore = false;
    if (typeof document === 'undefined' || !document.documentElement?.requestFullscreen) return;
    if (document.fullscreenElement) {
      this._lockEscapeKey();
      return;
    }
    try {
      document.documentElement.requestFullscreen()
        .then(() => this._lockEscapeKey())
        .catch(() => {});
    } catch (e) {}
  }

  pauseGame() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.releaseAllInputs();
    this.setOverlaysVisible(false);
    if (this.syncVolumeUI) this.syncVolumeUI();
    const ps = document.getElementById('pauseScreen');
    if (ps) ps.style.display = 'flex';
    const touchBox = document.getElementById('touchControls');
    if (touchBox) touchBox.style.display = 'none';
  }

  resumeGame() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.releaseAllInputs();
    this.setOverlaysVisible(true);
    this.lastTime = performance.now();
    const ps = document.getElementById('pauseScreen');
    if (ps) ps.style.display = 'none';
    const touchBox = document.getElementById('touchControls');
    if (touchBox && this.isRealMobile) {
      touchBox.classList.add('active');
      touchBox.style.display = 'flex';
    }
    if (this.displayMode === 'fullscreen' && !document.fullscreenElement) {
      this._requestFullscreenWithEscapeLock();
    } else if (this.displayMode === 'fullscreen' && document.fullscreenElement) {
      this._pendingFullscreenRestore = false;
      this._lockEscapeKey();
    }
  }

  applyDisplayMode(mode = 'fullscreen', opts = {}) {
    const valid = ['windowed', 'borderless', 'fullscreen'].includes(mode) ? mode : 'fullscreen';
    this.displayMode = valid;
    if (opts.persist !== false) {
      SafeStorage.setItem('su_displayMode', valid);
    }
    if (typeof window !== 'undefined') window.__suDisplayMode = valid;
    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.remove('display-mode-windowed', 'display-mode-borderless', 'display-mode-fullscreen');
      document.body.classList.add(`display-mode-${valid}`);
      // Ensure the OS window itself is the clean frame (no fake inner rounded box or margin)
      const stage = document.getElementById('game-container');
      if (stage) {
        stage.style.borderRadius = '0';
        stage.style.border = 'none';
        stage.style.boxShadow = 'none';
        stage.style.margin = '0';
      }
    }
    try {
      if (valid === 'fullscreen') {
        if (!opts.skipFullscreenRequest) {
          this._requestFullscreenWithEscapeLock();
        } else if (document.fullscreenElement) {
          this._pendingFullscreenRestore = false;
          this._lockEscapeKey();
        }
      } else {
        this._pendingFullscreenRestore = false;
        this._unlockEscapeKey();
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
      }
      if (valid === 'windowed' && !opts.skipWindowResize && typeof window !== 'undefined' && typeof window.resizeTo === 'function') {
        const preset = this.resolutionPreset || 'auto';
        const [targetW, targetH] = preset === '1920x1080' ? [1920, 1080]
          : preset === '1600x900' ? [1600, 900]
            : [1280, 720];
        window.resizeTo(targetW, targetH);
      }
    } catch (e) {}
    if (typeof fitGameToViewport === 'function') fitGameToViewport();
    this.syncResolutionUI();
  }

  applyResolution(preset = 'auto', opts = {}) {
    const valid = ['auto', '1280x720', '1600x900', '1920x1080'].includes(preset) ? preset : 'auto';
    this.resolutionPreset = valid;
    if (opts.persist !== false) {
      SafeStorage.setItem('su_resolutionPreset', valid);
    }
    if (typeof window !== 'undefined') window.__suResolutionPreset = valid;
    this.updateCanvasResolution();
    if (this.displayMode === 'windowed' && !opts.skipWindowResize && valid !== 'auto' && typeof window !== 'undefined' && typeof window.resizeTo === 'function') {
      try {
        const [targetW, targetH] = valid === '1920x1080' ? [1920, 1080]
          : valid === '1600x900' ? [1600, 900]
            : [1280, 720];
        window.resizeTo(targetW, targetH);
      } catch (e) {}
    }
    if (typeof fitGameToViewport === 'function') fitGameToViewport();
    this.syncResolutionUI();
  }

  syncCharModalMeta() {
    const mode = this.selectedEntryMode || 'story';
    const badge = document.getElementById('modeDiffBadge');
    const popup = document.getElementById('modeDiffPopup');
    const epBtn = document.getElementById('btnCharEpisodes');
    const playBtn = document.getElementById('btnConfirmChar');
    const diffLabel = document.getElementById('charDiffLabel');
    const pModeLabel = document.getElementById('charPlayerModeLabel');
    const dCfg = DIFFICULTY_CONFIG[this.difficulty] || DIFFICULTY_CONFIG.medium;
    if (diffLabel) diffLabel.textContent = (dCfg.label || this.difficulty || 'medium').toUpperCase();
    if (pModeLabel) pModeLabel.textContent = this.playerMode === '2p' ? '2P CO-OP' : '1P SOLO';

    if (mode === 'arcade') {
      if (popup) popup.classList.add('arcade-mode');
      if (badge) badge.textContent = 'ARCADE MODE';
      if (epBtn) epBtn.style.display = 'none';
      if (playBtn) playBtn.textContent = 'NEXT: MAP SELECTION ➔';
    } else if (mode === 'versus') {
      if (popup) popup.classList.add('arcade-mode');
      if (badge) badge.textContent = 'VERSUS 1v1';
      if (pModeLabel) pModeLabel.textContent = '1v1 DUEL';
      if (epBtn) epBtn.style.display = 'none';
      if (playBtn) playBtn.textContent = 'NEXT: ARENA SELECTION ➔';
    } else if (mode === 'practice') {
      if (popup) popup.classList.remove('arcade-mode');
      if (badge) badge.textContent = 'PRACTICE MODE';
      if (epBtn) epBtn.style.display = 'none';
      if (playBtn) playBtn.textContent = 'ENTER PRACTICE DOJO ➔';
    } else {
      if (popup) popup.classList.remove('arcade-mode');
      if (badge) badge.textContent = 'STORY MODE';
      if (epBtn) epBtn.style.display = 'inline-flex';
      if (playBtn) playBtn.textContent = 'PLAY STORY (EP 1–10) ➔';
    }
  }

  openCharacterSelect(flowMode = 'story') {
    this.selectedEntryMode = (flowMode === 'arcade' || flowMode === 'practice' || flowMode === 'versus') ? flowMode : 'story';
    this.syncCharModalMeta();
    if (this._openCharModalInternal) {
      this._openCharModalInternal();
    } else {
      const m = document.getElementById('characterSelectScreen');
      if (m) m.style.display = 'flex';
    }
  }

  openMapSelectScreen() {
    this.renderMapSelectCards();
    const screen = document.getElementById('mapSelectScreen');
    if (screen) screen.style.display = 'flex';
  }


  applyArcadeBoon(boonId) {
    if (!boonId || typeof ARCADE_BOONS === 'undefined') return;
    const boon = ARCADE_BOONS.find(b => b.id === boonId);
    if (!boon) return;
    const b = this.arcadeBoons = this.arcadeBoons || {};
    b[boon.id] = (b[boon.id] || 0) + 1;

    // Recompute derived aggregate modifiers read by PlayerHero & combat systems
    b.atkMult = Math.pow(1.18, b.forge_temper || 0);
    b.meterMult = Math.pow(1.35, b.starlight_dynamo || 0);
    b.critChanceAdd = (b.fencer_focus || 0) * 0.10;
    b.critDmgAdd = (b.fencer_focus || 0) * 0.25;
    b.cdMult = Math.max(0.45, Math.pow(0.82, b.rapid_resonance || 0));
    b.extraAirJump = b.sky_acrobat || 0;
    b.parryShockwave = (b.parry_nova || 0) > 0;
    b.guardMult = Math.pow(1.35, b.aegis_wall || 0);

    if (boon.id === 'rose_blessing') {
      this.maxHearts = Math.min(10, (this.maxHearts || 5) + 1);
      this.syncHeartPoolCounts();
      this.healPlayerHearts(false, 2);
      if (this.player2) this.healPlayerHearts(true, 2);
      if (typeof this.reserveMaxHeartHp1P === 'number' && this.reserveMaxHeartHp1P > 0) {
        const extraReserveHp = this.perHeartHpP1 || 100;
        this.reserveMaxHeartHp1P += extraReserveHp;
        this.reserveHeartHp1P = Math.min(this.reserveMaxHeartHp1P, (this.reserveHeartHp1P || 0) + extraReserveHp * 2);
      }
      this.updateHUD();
    } else if (boon.id === 'aegis_wall') {
      if (this.player) {
        this.player.guardMax = this.player.getGuardMax();
        this.player.guardMeter = this.player.guardMax;
      }
      if (this.player2) {
        this.player2.guardMax = this.player2.getGuardMax();
        this.player2.guardMeter = this.player2.guardMax;
      }
    }
    if (this.audio) this.audio.playSfx('boonPick');
    this.showCombatBadge(`BOON: ${(boon.name || boon.title || boon.id).toUpperCase()}!`, boon.color || '#fde047', 1.7);
  }

  getBoonEmblemSvg(boonId) {
    const svgs = {
      rose_blessing: `<svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true">
        <polygon points="24,5 40,17 34,40 14,40 8,17" fill="#fb7185" stroke="#1e1b4b" stroke-width="2.6" stroke-linejoin="round"/>
        <polygon points="24,11 33,19 29,34 19,34 15,19" fill="#fda4af" stroke="#881337" stroke-width="1.8" stroke-linejoin="round"/>
        <polygon points="24,16 28,23 24,30 20,23" fill="#fff1f2"/>
        <line x1="24" y1="5" x2="24" y2="11" stroke="#881337" stroke-width="1.6"/>
        <line x1="8" y1="17" x2="15" y2="19" stroke="#881337" stroke-width="1.6"/>
        <line x1="40" y1="17" x2="33" y2="19" stroke="#881337" stroke-width="1.6"/>
      </svg>`,
      forge_temper: `<svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true">
        <rect x="20" y="21" width="8" height="22" rx="2.5" fill="#94a3b8" stroke="#1e1b4b" stroke-width="2.6"/>
        <polygon points="8,10 40,10 35,23 13,23" fill="#f97316" stroke="#1e1b4b" stroke-width="2.6" stroke-linejoin="round"/>
        <polygon points="12,13 36,13 33,18 15,18" fill="#fde047"/>
        <rect x="17" y="38" width="14" height="5" rx="2" fill="#475569" stroke="#1e1b4b" stroke-width="2"/>
      </svg>`,
      starlight_dynamo: `<svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true">
        <polygon points="24,4 29,18 44,19 32,28 36,43 24,34 12,43 16,28 4,19 19,18" fill="#facc15" stroke="#1e1b4b" stroke-width="2.6" stroke-linejoin="round"/>
        <polygon points="24,12 27,20 35,21 29,26 31,34 24,29 17,34 19,26 13,21 21,20" fill="#fef9c3"/>
      </svg>`,
      fencer_focus: `<svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true">
        <polygon points="39,9 26,28 20,22" fill="#38bdf8" stroke="#1e1b4b" stroke-width="2.6" stroke-linejoin="round"/>
        <polygon points="36,12 25,25 22,22" fill="#e0f2fe"/>
        <line x1="15" y1="21" x2="27" y2="33" stroke="#facc15" stroke-width="4" stroke-linecap="round"/>
        <line x1="15" y1="21" x2="27" y2="33" stroke="#1e1b4b" stroke-width="1.6" stroke-linecap="round"/>
        <line x1="21" y1="27" x2="11" y2="37" stroke="#f472b6" stroke-width="5" stroke-linecap="round"/>
        <circle cx="10" cy="38" r="3.5" fill="#fde047" stroke="#1e1b4b" stroke-width="2"/>
      </svg>`,
      rapid_resonance: `<svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true">
        <polygon points="11,7 37,7 27,24 37,41 11,41 21,24" fill="#c084fc" stroke="#1e1b4b" stroke-width="2.6" stroke-linejoin="round"/>
        <polygon points="17,11 31,11 24,21" fill="#f3e8ff"/>
        <polygon points="17,37 31,37 24,27" fill="#e9d5ff"/>
        <rect x="9" y="5" width="30" height="4" rx="2" fill="#a855f7" stroke="#1e1b4b" stroke-width="2"/>
        <rect x="9" y="39" width="30" height="4" rx="2" fill="#a855f7" stroke="#1e1b4b" stroke-width="2"/>
      </svg>`,
      sky_acrobat: `<svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true">
        <polygon points="7,31 19,11 41,11 32,22 39,24 27,31 33,35 16,37" fill="#38bdf8" stroke="#1e1b4b" stroke-width="2.6" stroke-linejoin="round"/>
        <polygon points="13,28 21,15 35,15 26,24" fill="#bae6fd"/>
        <polygon points="17,33 27,27 32,33" fill="#e0f2fe"/>
      </svg>`,
      parry_nova: `<svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true">
        <polygon points="24,5 30,17 43,14 34,24 43,34 30,31 24,43 18,31 5,34 14,24 5,14 18,17" fill="#4ade80" stroke="#1e1b4b" stroke-width="2.5" stroke-linejoin="round"/>
        <circle cx="24" cy="24" r="8" fill="#bbf7d0" stroke="#14532d" stroke-width="2.2"/>
        <polygon points="24,18 28,24 24,30 20,24" fill="#ffffff"/>
      </svg>`,
      aegis_wall: `<svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true">
        <path d="M24,5 L40,12 L37,29 Q33,38 24,43 Q15,38 11,29 L8,12 Z" fill="#60a5fa" stroke="#1e1b4b" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M24,11 L34,16 L32,27 Q29,34 24,37 Q19,34 16,27 L14,16 Z" fill="#dbeafe" stroke="#1e3a8a" stroke-width="1.8"/>
        <polygon points="24,16 29,24 24,32 19,24" fill="#38bdf8"/>
      </svg>`
    };
    return svgs[boonId] || svgs.starlight_dynamo;
  }

  onArcadeWaveCleared() {
    if (this.gameMode !== 'arcade' || this.arcadeWavePending) return;
    const bossEvery = this.arcadeBossEvery || 3;
    const isCheckpointWave = (this.arcadeWave % bossEvery === 0) || !!this.arcadeDefeatedBossThisWave;
    this.arcadeDefeatedBossThisWave = false;

    if (!isCheckpointWave) {
      this.score += 150;
      if (this.audio) this.audio.playSfx('cookie');
      this.updateHUD();
      this.startArcadeWave(this.arcadeWave + 1);
      return;
    }

    this.arcadeWavePending = true;
    this.state = 'arcade_wait';
    this.releaseAllInputs();
    if (this.audio) this.audio.playSfx('stageClear');

    const modal = document.getElementById('arcadeWaveModal');
    const title = document.getElementById('arcadeWaveTitle');
    const sub = document.getElementById('arcadeWaveSubtitle');
    const sc = document.getElementById('arcadeWaveScore');
    const bub = document.getElementById('arcadeWaveBubbled');
    if (title) title.textContent = `WAVE ${this.arcadeWave} CLEARED`;
    if (sub) sub.textContent = `Boss checkpoint cleared! Choose 1 Gem Boon below, then Continue (+1 Heart) or Gem Out to bank your score.`;
    if (sc) sc.textContent = String(this.score);
    if (bub) bub.textContent = String(this.bubbledGemsCount);

    // Populate 3 random Roguelite Gem Boon cards + keyboard arrow navigation state
    this.selectedArcadeBoonId = null;
    this.arcadeModalFocus = { row: 'boon', boonIdx: 0, btnIdx: 0, boons: [] };
    const boonSection = document.getElementById('arcadeBoonSection');
    const boonGrid = document.getElementById('arcadeBoonGrid');
    if (boonSection && boonGrid && typeof ARCADE_BOONS !== 'undefined' && ARCADE_BOONS.length > 0) {
      boonSection.style.display = 'block';
      boonGrid.innerHTML = '';
      const shuffled = [...ARCADE_BOONS].sort(() => Math.random() - 0.5).slice(0, 3);
      this.selectedArcadeBoonId = shuffled[0].id;
      this.arcadeModalFocus.boons = shuffled;
      shuffled.forEach((b, idx) => {
        const stacks = (this.arcadeBoons && this.arcadeBoons[b.id]) || 0;
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'arcade-boon-card' + (idx === 0 ? ' selected' : '');
        card.innerHTML = `<span class="arcade-boon-icon">${this.getBoonEmblemSvg(b.id)}</span><span class="arcade-boon-name">${b.name || b.title}${stacks > 0 ? ` (Lv.${stacks + 1})` : ''}</span><span class="arcade-boon-desc">${b.desc}</span>`;
        card.addEventListener('click', () => {
          this.selectedArcadeBoonId = b.id;
          this.arcadeModalFocus.row = 'boon';
          this.arcadeModalFocus.boonIdx = idx;
          this.syncArcadeModalFocus();
          if (this.audio) this.audio.playSfx('menuTap');
        });
        boonGrid.appendChild(card);
      });
    }
    this.syncArcadeModalFocus();
    if (modal) modal.style.display = 'flex';
  }

}
