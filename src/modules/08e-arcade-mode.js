// StevenUniverseGame — Arcade Mode Maps, Waves, Boons & Result Screen
Object.assign(StevenUniverseGame.prototype, {
  renderMapSelectCards() {
    const grid = document.getElementById('mapSelectGrid');
    if (!grid || typeof ARCADE_MAPS === 'undefined') return;
    grid.innerHTML = '';
    const selected = this.arcadeMapStage || 1;
    ARCADE_MAPS.forEach((m) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'map-card-item' + (m.stage === selected ? ' selected' : '');
      card.dataset.stage = String(m.stage);

      const cvs = document.createElement('canvas');
      cvs.className = 'map-thumb-canvas';
      cvs.width = 320;
      cvs.height = 180;
      const pctx = cvs.getContext('2d');
      if (pctx && typeof EnvironmentRenderer === 'function') {
        if (typeof EnvironmentRenderer.preloadAllBackdrops === 'function') {
          EnvironmentRenderer.preloadAllBackdrops();
        }
        if (!this._previewRenderer) this._previewRenderer = new EnvironmentRenderer(1280, 720, 1280);
        const drawThumb = () => {
          try {
            pctx.save();
            pctx.clearRect(0, 0, 320, 180);
            pctx.scale(0.25, 0.25);
            this._previewRenderer.drawBackground(pctx, m.stage, 160, false);
            this._previewRenderer.drawForeground(pctx, m.stage, false);
            pctx.restore();
          } catch (err) {
            pctx.fillStyle = '#0f172a';
            pctx.fillRect(0, 0, 320, 180);
          }
        };
        const rawImg = typeof this._previewRenderer.getRawBackdropImg === 'function'
          ? this._previewRenderer.getRawBackdropImg(m.stage)
          : null;
        if (rawImg && (!rawImg.complete || rawImg.naturalWidth === 0)) {
          // Wait for WebP decode so old procedural maps never flash in Select Arena
          pctx.fillStyle = '#0f172a';
          pctx.fillRect(0, 0, 320, 180);
          rawImg.addEventListener('load', drawThumb, { once: true });
        } else {
          drawThumb();
        }
      }

      const cap = document.createElement('div');
      cap.className = 'map-card-caption';
      cap.innerHTML = `<span class="map-card-title">${m.name}</span><span class="map-card-tag">${m.tag}</span>`;

      card.appendChild(cvs);
      card.appendChild(cap);
      card.addEventListener('click', () => {
        this.arcadeMapStage = m.stage;
        SafeStorage.setItem('su_arcadeMapStage', String(m.stage));
        grid.querySelectorAll('.map-card-item').forEach(el => el.classList.remove('selected'));
        card.classList.add('selected');
        if (this.audio) this.audio.playSfx('menuTap');
      });
      grid.appendChild(card);
    });
  },

  startArcadeRun(mapStage = 1) {
    const st = Math.max(1, Math.min(10, parseInt(mapStage, 10) || 1));
    this.arcadeMapStage = st;
    SafeStorage.setItem('su_arcadeMapStage', String(st));
    this.startNewGame('arcade', { stage: st });
  },

  startArcadeWave(waveNum = 1) {
    this.arcadeWave = Math.max(1, waveNum);
    this.arcadeWavePending = false;
    this.isWaitingForWaveClear = false;
    this.isWaitingForBoss = false;
    this.waveSpawnQueue = [];
    const diff = DIFFICULTY_CONFIG[this.difficulty] || DIFFICULTY_CONFIG.medium;
    this.enemyManager.reset(this.stageIndex, diff, this.pickups);
    this.enemyManager.wave = this.arcadeWave;
    this.enemyManager.maxWaves = this.arcadeWave + 1;

    const mapInfo = (typeof ARCADE_MAPS !== 'undefined' && ARCADE_MAPS[this.stageIndex - 1])
      ? ARCADE_MAPS[this.stageIndex - 1]
      : { name: `ARENA ${this.stageIndex}`, mobs: ['centipeetle', 'acid_centipeetle', 'blade_quartz'], boss: 'boss_spitter', bossName: 'CORRUPTED BOSS' };

    const badge = document.getElementById('hudStageBadge');
    if (badge) {
      badge.textContent = 'ARCADE';
      badge.style.display = 'block';
    }
    const epSep = document.getElementById('hudEpSep');
    if (epSep) epSep.style.display = 'inline';
    const objText = document.getElementById('hudObjectiveText');
    if (objText) {
      objText.textContent = '';
      objText.style.display = 'none';
    }
    this.arcadeDefeatedBossThisWave = false;
    const bossHud = document.getElementById('bossHud');
    if (bossHud) bossHud.style.display = 'none';
    this.updateWaveLine();

    const populateWave = () => {
      if (this.state !== 'playing' || this.gameMode !== 'arcade') return;
      // Roguelite Endless Progression: genuine wave scaling past Wave 7 + escalating arena mix
      this.enemyManager.arcadeWaveMult = 1 + (this.arcadeWave - 1) * 0.085;
      const count = Math.min(16, 4 + Math.floor(this.arcadeWave * 1.15));
      const allMixPool = ['centipeetle', 'acid_centipeetle', 'blade_quartz', 'cluster', 'obsidian', 'ice_monster', 'snow_monster', 'carnelian_enforcer', 'destabilizer_soldier', 'robonoid_scout'];
      const pool = this.arcadeWave >= 4 ? mapInfo.mobs.concat(allMixPool) : mapInfo.mobs;

      for (let i = 0; i < count; i++) {
        const mType = pool[Math.floor(Math.random() * pool.length)];
        const spawnX = (i % 2 === 0 ? 1120 + (i * 85) : 140 + (i * 55)) % 2200 + 180;
        this.waveSpawnQueue.push({
          type: mType,
          spawnX: Math.max(160, Math.min(this.stageWidth - 180, spawnX)),
          timer: i * 0.20
        });
      }

      // Spawn a roaring Boss every 3rd wave (and Double Boss gauntlet from Wave 9+!)
      const isBossWave = (this.arcadeWave % (this.arcadeBossEvery || 3) === 0);
      if (isBossWave) {
        const altBosses = (typeof ARCADE_MAPS !== 'undefined') ? ARCADE_MAPS : [mapInfo];
        const chosenBossInfo = this.arcadeWave === 3 ? mapInfo : altBosses[(this.stageIndex + this.arcadeWave - 1) % altBosses.length];
        this.waveSpawnQueue.push({
          type: chosenBossInfo.boss,
          spawnX: Math.min(this.stageWidth - 260, (this.player ? this.player.x : 400) + 520),
          timer: 0.75
        });
        if (this.arcadeWave >= 9) {
          const secondBoss = altBosses[(this.stageIndex + this.arcadeWave + 2) % altBosses.length];
          this.waveSpawnQueue.push({
            type: secondBoss.boss,
            spawnX: Math.max(220, (this.player ? this.player.x : 400) - 460),
            timer: 1.55
          });
        }
        if (bossHud) {
          bossHud.classList.add('story-mode-boss');
          bossHud.style.display = 'flex';
          const bName = document.getElementById('bossName');
          if (bName) bName.textContent = (this.arcadeWave >= 9 ? 'DOUBLE BOSS: ' : '') + (chosenBossInfo.bossName || 'ARCADE BOSS');
        }
        this.triggerWaveWarning(this.arcadeWave >= 9 ? `WAVE ${this.arcadeWave} · DOUBLE BOSS!` : `WAVE ${this.arcadeWave} · BOSS INCOMING!`, true);
      } else {
        if (bossHud) bossHud.style.display = 'none';
        if (this.arcadeWave > 1) {
          this.triggerWaveWarning(`ARCADE WAVE ${this.arcadeWave}`, false);
        }
      }
      this.updateWaveLine();
    };

    if (this.arcadeWave === 1) {
      this.startMatchCountdown(() => {
        if (this.state !== 'playing' || this.gameMode !== 'arcade') return;
        if (this.audio) this.audio.playStageMusic(this.stageIndex, false);
        populateWave();
      });
    } else {
      populateWave();
    }
  },

  syncArcadeModalFocus() {
    const nav = this.arcadeModalFocus || { row: 'boon', boonIdx: 0, btnIdx: 0, boons: [] };
    const boonGrid = document.getElementById('arcadeBoonGrid');
    if (boonGrid) {
      const cards = boonGrid.querySelectorAll('.arcade-boon-card');
      cards.forEach((c, idx) => {
        c.classList.toggle('selected', idx === nav.boonIdx);
        c.classList.toggle('kb-focused', nav.row === 'boon' && idx === nav.boonIdx);
      });
    }
    const btnCont = document.getElementById('btnArcadeContinue');
    const btnGem = document.getElementById('btnArcadeGemOut');
    if (btnCont) btnCont.classList.toggle('kb-focused', nav.row === 'action' && nav.btnIdx === 0);
    if (btnGem) btnGem.classList.toggle('kb-focused', nav.row === 'action' && nav.btnIdx === 1);
  },

  continueArcadeWave() {
    if (this.gameMode !== 'arcade') return;
    this.arcadeWavePending = false;
    const modal = document.getElementById('arcadeWaveModal');
    if (modal) modal.style.display = 'none';
    if (this.selectedArcadeBoonId) {
      this.applyArcadeBoon(this.selectedArcadeBoonId);
      this.selectedArcadeBoonId = null;
    }
    this.healPlayerHearts(false, 1);
    if (this.playerMode === '2p' && this.player2) {
      this.healPlayerHearts(true, 1);
    }
    this.state = 'playing';
    this.lastTime = performance.now();
    this.updateHUD();
    if (this.audio) this.audio.playSfx('warpPad');
    this.startArcadeWave(this.arcadeWave + 1);
  },

  gemOutArcade() {
    this.arcadeWavePending = false;
    const modal = document.getElementById('arcadeWaveModal');
    if (modal) modal.style.display = 'none';
    if (this.score > this.highScore) {
      this.highScore = this.score;
      SafeStorage.setItem('su_highScore', this.highScore.toString());
    }
    this.showArcadeResultScreen('GEMMED OUT WITH TREASURE!');
  },

  showArcadeResultScreen(headline = 'ARCADE COMPLETE') {
    this.state = 'gameover';
    this.arcadeWavePending = false;
    this.releaseAllInputs();
    if (this.audio) this.audio.stopMusic();
    if (document.body) document.body.classList.remove('in-game');
    const hudEl = document.getElementById('hud');
    if (hudEl) hudEl.style.display = 'none';
    const abEl = document.getElementById('actionBarsContainer') || document.getElementById('actionBar');
    if (abEl) abEl.style.display = 'none';
    const bhEl = document.getElementById('bossHud');
    if (bhEl) bhEl.style.display = 'none';
    const mapInfo = (typeof ARCADE_MAPS !== 'undefined' && ARCADE_MAPS[this.stageIndex - 1])
      ? ARCADE_MAPS[this.stageIndex - 1]
      : { name: `Arena ${this.stageIndex}` };
    const scr = document.getElementById('arcadeResultScreen');
    const tEl = document.getElementById('arcadeResultTitle');
    const mEl = document.getElementById('arcadeResultMapLabel');
    const sEl = document.getElementById('arcadeResultScore');
    const bEl = document.getElementById('arcadeResultBubbled');
    const wEl = document.getElementById('arcadeResultWaves');
    if (tEl) tEl.textContent = headline;
    if (mEl) mEl.textContent = `Arena: ${mapInfo.name}`;
    if (sEl) sEl.textContent = String(this.score || 0);
    if (bEl) bEl.textContent = String(this.bubbledGemsCount || 0);
    if (wEl) wEl.textContent = String(this.arcadeWave || 1);
    if (scr) scr.style.display = 'flex';
  }

});
