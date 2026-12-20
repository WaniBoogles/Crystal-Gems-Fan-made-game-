// StevenUniverseGame — Story Episode Flow, Cutscenes, Puzzles & Credits
Object.assign(StevenUniverseGame.prototype, {
  startStoryEpisodeFlow(epNum) {
    const ep = Math.max(1, Math.min(10, parseInt(epNum, 10) || 1));
    this.stageIndex = ep;
    const diff = DIFFICULTY_CONFIG[this.difficulty] || DIFFICULTY_CONFIG.medium;
    this.enemyManager.reset(ep, diff, this.pickups);
    this.audio.lastStageIndex = ep;
    this.audio.playStageMusic(ep, false);

    const launchCombat = () => {
      this.state = 'playing';
      this.lastTime = performance.now();
      this.startStageWave();
    };
    const runPuzzleThenCombat = () => {
      // Paced Story Flow: puzzles appear at milestone episodes (1, 3, 6, 9) so combat momentum stays crisp
      const puzzleMilestones = [1, 3, 6, 9];
      const hasDomPuzzle = !!(typeof document !== 'undefined' && document.getElementById('storyPuzzleScreen'));
      if (this.storyMode !== false && puzzleMilestones.includes(ep) && typeof STORY_PUZZLE_CONFIGS !== 'undefined' && STORY_PUZZLE_CONFIGS[ep] && hasDomPuzzle) {
        this.startStoryPuzzle(ep, launchCombat);
      } else {
        launchCombat();
      }
    };
    const hasDomCutscene = !!(typeof document !== 'undefined' && document.getElementById('cutsceneScreen'));
    if (this.storyMode !== false && typeof STORY_CUTSCENES !== 'undefined' && STORY_CUTSCENES[ep] && hasDomCutscene) {
      this.playStoryCutscene(STORY_CUTSCENES[ep], runPuzzleThenCombat);
    } else {
      runPuzzleThenCombat();
    }
  },

  playStoryCutscene(sceneObj, onDone) {
    if (!sceneObj || !sceneObj.lines || sceneObj.lines.length === 0) {
      if (onDone) onDone();
      return;
    }
    const screen = document.getElementById('cutsceneScreen');
    if (!screen) {
      if (onDone) onDone();
      return;
    }
    this.cutsceneActive = true;
    this.cutsceneData = sceneObj;
    this.cutsceneIndex = 0;
    this.cutsceneOnDone = onDone || null;
    this.state = 'cutscene';
    this.releaseAllInputs();
    screen.style.display = 'flex';
    this.renderCutsceneLine();
  },

  renderCutsceneLine() {
    if (!this.cutsceneData || !this.cutsceneData.lines) { this.finishCutscene(); return; }
    const line = this.cutsceneData.lines[this.cutsceneIndex];
    if (!line) { this.finishCutscene(); return; }

    const tagEl = document.getElementById('cutsceneEpisodeTag');
    const spEl = document.getElementById('cutsceneSpeaker');
    const txtEl = document.getElementById('cutsceneText');
    const portEl = document.getElementById('cutscenePortrait');
    const nextBtn = document.getElementById('btnCutsceneNext');

    const speaker = (typeof this.resolveStorySpeaker === 'function')
      ? this.resolveStorySpeaker(line)
      : { id: line.w || 'steven', name: (line.w || 'Steven').toUpperCase(), color: '#ff4f8b' };

    if (tagEl) tagEl.textContent = this.cutsceneData.tag || 'STORY CUTSCENE';
    if (spEl) {
      spEl.textContent = speaker.name;
      spEl.style.color = speaker.color || '#ffd700';
    }
    if (txtEl) txtEl.textContent = line.t || '';
    if (portEl) {
      portEl.innerHTML = (typeof getGuardianAvatarHtml === 'function')
        ? getGuardianAvatarHtml(speaker.id, 78)
        : '';
    }
    if (nextBtn) {
      nextBtn.textContent = (this.cutsceneIndex >= this.cutsceneData.lines.length - 1) ? 'CONTINUE ➔' : 'NEXT ▸';
    }
    this.renderCutsceneCanvas(line.scene || 'beach');
  },

  renderCutsceneCanvas(sceneKind = 'beach') {
    const cvs = document.getElementById('cutsceneCanvas');
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;
    const w = cvs.width, h = cvs.height;
    ctx.clearRect(0, 0, w, h);

    // Map episode numbers cleanly when generic sceneKind is passed
    const epFallback = {
      1: 'beach', 2: 'warp', 3: 'kindergarten', 4: 'mantle', 5: 'forge',
      6: 'ice', 7: 'zoo', 8: 'homeworld', 9: 'palace', 10: 'mecha'
    };
    const kind = sceneKind || epFallback[this.stageIndex] || 'beach';

    // Use lush hand-painted Steven Universe storyboard art when available (window.STAGE_BACKDROP_ART)
    if (typeof window !== 'undefined' && window.STAGE_BACKDROP_ART) {
      const artKeyMap = {
        beach: 'beach', fountain: 'beach', era3: 'beach',
        warp: 'warp', spire: 'warp',
        kindergarten: 'kindergarten',
        mantle: 'forge', forge: 'forge',
        ice: 'ice',
        zoo: 'sky_arena', arena: 'sky_arena',
        homeworld: 'palace', trial: 'palace', palace: 'palace',
        mecha: 'citadel', citadel: 'citadel', pink_merge: 'citadel', white_blush: 'citadel'
      };
      const artKey = artKeyMap[kind] || (window.STAGE_BACKDROP_MAP && window.STAGE_BACKDROP_MAP[String(this.stageIndex)]) || 'beach';
      const uri = window.STAGE_BACKDROP_ART[artKey];
      if (uri) {
        if (!this._cutsceneArtCache) this._cutsceneArtCache = {};
        let img = this._cutsceneArtCache[artKey];
        if (!img && typeof Image !== 'undefined') {
          img = new Image();
          img.onload = () => {
            if (this.cutsceneActive) this.renderCutsceneCanvas(sceneKind);
          };
          img.src = uri;
          this._cutsceneArtCache[artKey] = img;
        }
        if (img && img.complete && img.naturalWidth > 0) {
          ctx.drawImage(img, 0, 0, w, h);
          // Subtle cinematic top/bottom vignette for editorial readability
          const vig = ctx.createLinearGradient(0, 0, 0, h);
          vig.addColorStop(0, 'rgba(11, 14, 22, 0.28)');
          vig.addColorStop(0.25, 'rgba(11, 14, 22, 0)');
          vig.addColorStop(0.78, 'rgba(11, 14, 22, 0)');
          vig.addColorStop(1, 'rgba(11, 14, 22, 0.35)');
          ctx.fillStyle = vig;
          ctx.fillRect(0, 0, w, h);
          return;
        }
      }
    }

    const drawStars = (count, maxY, alpha = 0.7) => {
      ctx.fillStyle = `rgba(255,255,255,${alpha})`;
      for (let i = 0; i < count; i++) {
        const sx = (i * 97 + 41) % w;
        const sy = (i * 53 + 17) % maxY;
        const r = (i % 5 === 0) ? 2.4 : (i % 2 === 0 ? 1.5 : 1.0);
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawSUCloud = (cx, cy, s, col, rim) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(cx - 26 * s, cy + 6 * s, 18 * s, 0, Math.PI * 2);
      ctx.arc(cx, cy - 4 * s, 26 * s, 0, Math.PI * 2);
      ctx.arc(cx + 28 * s, cy + 5 * s, 20 * s, 0, Math.PI * 2);
      ctx.fillRect(cx - 30 * s, cy + 6 * s, 60 * s, 16 * s);
      ctx.fill();
      if (rim) {
        ctx.fillStyle = rim;
        ctx.beginPath();
        ctx.arc(cx, cy - 8 * s, 19 * s, Math.PI * 1.1, Math.PI * 1.9);
        ctx.fill();
      }
    };

    const drawSky = (c0, c1, c2) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, c0);
      g.addColorStop(0.56, c1);
      g.addColorStop(1, c2);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    };

    ctx.save();

    if (kind === 'beach') {
      // Ep 1: Beach City Temple Cliff + Lighthouse + Sunset Ocean
      drawSky('#1e1b4b', '#db2777', '#fb923c');
      drawStars(26, h * 0.36, 0.55);
      // Giant warm setting sun
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(w * 0.34, h * 0.54, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(w * 0.34, h * 0.54, 36, 0, Math.PI * 2);
      ctx.fill();
      drawSUCloud(150, 76, 1.1, '#fda4af', '#fff1f2');
      drawSUCloud(440, 62, 0.9, '#f9a8d4', '#fef08a');
      // Ocean & sunset reflection bands
      const sea = ctx.createLinearGradient(0, h * 0.58, 0, h * 0.84);
      sea.addColorStop(0, '#be185d');
      sea.addColorStop(0.5, '#312e81');
      sea.addColorStop(1, '#1e3a8a');
      ctx.fillStyle = sea;
      ctx.fillRect(0, h * 0.58, w, h * 0.28);
      ctx.fillStyle = 'rgba(254, 240, 138, 0.55)';
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(w * 0.34 - (42 - i * 5), h * 0.60 + i * 11, (84 - i * 10), 4);
      }
      // Sandy beach shore
      ctx.fillStyle = '#fcd34d';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.82);
      ctx.quadraticCurveTo(w * 0.4, h * 0.77, w, h * 0.84);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
      // Iconic Crystal Temple Cliff & Statue silhouette on right
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(w * 0.60, h * 0.86);
      ctx.lineTo(w * 0.65, h * 0.38);
      ctx.lineTo(w * 0.73, h * 0.25);
      ctx.lineTo(w * 0.84, h * 0.22);
      ctx.lineTo(w * 0.94, h * 0.32);
      ctx.lineTo(w, h * 0.42);
      ctx.lineTo(w, h);
      ctx.lineTo(w * 0.58, h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Grass cap on cliff
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.moveTo(w * 0.65, h * 0.38);
      ctx.lineTo(w * 0.73, h * 0.25);
      ctx.lineTo(w * 0.84, h * 0.22);
      ctx.lineTo(w * 0.94, h * 0.32);
      ctx.lineTo(w * 0.88, h * 0.38);
      ctx.closePath();
      ctx.fill();
      // Lighthouse atop cliff + warm lantern beam
      const lx = w * 0.80, ly = h * 0.22;
      ctx.fillStyle = 'rgba(254, 240, 138, 0.24)';
      ctx.beginPath();
      ctx.moveTo(lx + 4, ly - 40);
      ctx.lineTo(w * 0.32, ly - 78);
      ctx.lineTo(w * 0.32, ly - 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx - 11, ly);
      ctx.lineTo(lx - 7, ly - 44);
      ctx.lineTo(lx + 7, ly - 44);
      ctx.lineTo(lx + 11, ly);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(lx - 8, ly - 28, 16, 8);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(lx - 6, ly - 52, 12, 8);
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(lx - 10, ly - 52);
      ctx.lineTo(lx, ly - 64);
      ctx.lineTo(lx + 10, ly - 52);
      ctx.closePath();
      ctx.fill();
      // Steven's Beach House at base of cliff
      ctx.fillStyle = '#fef3c7';
      ctx.strokeStyle = '#1e293b';
      ctx.fillRect(w * 0.67, h * 0.66, 78, 44);
      ctx.strokeRect(w * 0.67, h * 0.66, 78, 44);
      ctx.fillStyle = '#991b1b';
      ctx.beginPath();
      ctx.moveTo(w * 0.65, h * 0.66);
      ctx.lineTo(w * 0.715, h * 0.56);
      ctx.lineTo(w * 0.78, h * 0.66);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.fillRect(w * 0.69, h * 0.71, 18, 16);
      ctx.fillRect(w * 0.73, h * 0.71, 18, 16);
      // Boardwalk posts on left
      ctx.fillStyle = '#78350f';
      for (let i = 0; i < 5; i++) {
        ctx.fillRect(24 + i * 38, h * 0.78, 10, 44);
      }
      ctx.fillStyle = '#92400e';
      ctx.fillRect(10, h * 0.80, 190, 9);
    } else if (kind === 'warp') {
      // Ep 2: Galaxy Warp Crystal Spires + Warp Beam
      drawSky('#090d26', '#1e3a8a', '#38bdf8');
      drawStars(54, h * 0.68, 0.8);
      // Reflective cosmic ocean
      ctx.fillStyle = '#0c4a6e';
      ctx.fillRect(0, h * 0.72, w, h * 0.28);
      // Towering faceted crystal spires
      const spires = [
        { x: 110, bw: 44, top: 82, c1: '#38bdf8', c2: '#0284c7' },
        { x: 215, bw: 34, top: 120, c1: '#7dd3fc', c2: '#0369a1' },
        { x: 645, bw: 36, top: 110, c1: '#7dd3fc', c2: '#0369a1' },
        { x: 750, bw: 48, top: 72, c1: '#38bdf8', c2: '#0284c7' }
      ];
      for (const sp of spires) {
        ctx.fillStyle = sp.c2;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sp.x - sp.bw, h * 0.78);
        ctx.lineTo(sp.x, sp.top);
        ctx.lineTo(sp.x + sp.bw, h * 0.78);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = sp.c1;
        ctx.beginPath();
        ctx.moveTo(sp.x - sp.bw * 0.9, h * 0.78);
        ctx.lineTo(sp.x, sp.top);
        ctx.lineTo(sp.x + 6, h * 0.78);
        ctx.closePath();
        ctx.fill();
      }
      // Grand central Warp Beam
      const beam = ctx.createLinearGradient(w * 0.5, 0, w * 0.5, h * 0.82);
      beam.addColorStop(0, 'rgba(186, 230, 253, 0.12)');
      beam.addColorStop(0.5, 'rgba(56, 189, 248, 0.42)');
      beam.addColorStop(1, 'rgba(224, 242, 254, 0.65)');
      ctx.fillStyle = beam;
      ctx.fillRect(w * 0.41, 0, w * 0.18, h * 0.80);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(w * 0.47, 0, w * 0.06, h * 0.80);
      // Central Galaxy Warp Pad
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.80, 155, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.79, 118, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.785, 64, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'kindergarten') {
      // Ep 3: Prime Kindergarten Injectors + Canyon
      drawSky('#1e102d', '#581c87', '#be185d');
      drawStars(22, h * 0.35, 0.5);
      // Canyon cliffs left & right
      ctx.fillStyle = '#4c1d3d';
      ctx.strokeStyle = '#1e102d';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 42);
      ctx.lineTo(210, 74);
      ctx.lineTo(240, h * 0.84);
      ctx.lineTo(0, h * 0.84);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w, 36);
      ctx.lineTo(w - 220, 68);
      ctx.lineTo(w - 250, h * 0.84);
      ctx.lineTo(w, h * 0.84);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Gem exit holes in cliff walls
      ctx.fillStyle = '#1e102d';
      [68, 136, w - 95, w - 165].forEach((hx, idx) => {
        const hy = 135 + (idx % 2) * 44;
        ctx.beginPath();
        ctx.arc(hx, hy - 14, 12, 0, Math.PI * 2);
        ctx.fillRect(hx - 9, hy - 6, 18, 28);
        ctx.fill();
      });
      // Iconic Prime Kindergarten Injectors
      const drawInjector = (ix, baseY, sc) => {
        ctx.strokeStyle = '#1e102d';
        ctx.lineWidth = 2.5;
        // Strut legs
        ctx.beginPath();
        ctx.moveTo(ix - 34 * sc, baseY);
        ctx.lineTo(ix - 10 * sc, baseY - 58 * sc);
        ctx.moveTo(ix + 34 * sc, baseY);
        ctx.lineTo(ix + 10 * sc, baseY - 58 * sc);
        ctx.stroke();
        // Drill shaft
        ctx.fillStyle = '#64748b';
        ctx.fillRect(ix - 7 * sc, baseY - 120 * sc, 14 * sc, 90 * sc);
        ctx.strokeRect(ix - 7 * sc, baseY - 120 * sc, 14 * sc, 90 * sc);
        // Faceted magenta quartz crystal head
        ctx.fillStyle = '#db2777';
        ctx.beginPath();
        ctx.moveTo(ix, baseY - 172 * sc);
        ctx.lineTo(ix + 24 * sc, baseY - 140 * sc);
        ctx.lineTo(ix + 18 * sc, baseY - 106 * sc);
        ctx.lineTo(ix - 18 * sc, baseY - 106 * sc);
        ctx.lineTo(ix - 24 * sc, baseY - 140 * sc);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f472b6';
        ctx.beginPath();
        ctx.moveTo(ix, baseY - 172 * sc);
        ctx.lineTo(ix + 8 * sc, baseY - 106 * sc);
        ctx.lineTo(ix - 18 * sc, baseY - 106 * sc);
        ctx.lineTo(ix - 24 * sc, baseY - 140 * sc);
        ctx.closePath();
        ctx.fill();
      };
      drawInjector(w * 0.36, h * 0.84, 0.85);
      drawInjector(w * 0.52, h * 0.84, 1.05);
      drawInjector(w * 0.67, h * 0.84, 0.78);
      // Dry cracked canyon floor
      ctx.fillStyle = '#2e1029';
      ctx.fillRect(0, h * 0.82, w, h * 0.18);
    } else if (kind === 'mantle' || kind === 'spire') {
      // Ep 4: Subterranean Mantle / Frozen Sea Spire Chamber
      drawSky('#1b0912', '#7f1d1d', '#ea580c');
      // Jagged volcanic cavern ceiling & stalactites
      ctx.fillStyle = '#1c1917';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w, 0);
      ctx.lineTo(w, 66);
      for (let x = w; x >= 0; x -= 64) {
        ctx.lineTo(x - 32, (x % 128 === 0) ? 98 : 54);
      }
      ctx.closePath();
      ctx.fill();
      // Glowing geothermal magma fissures
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(140, h * 0.82);
      ctx.lineTo(230, h * 0.62);
      ctx.lineTo(310, h * 0.72);
      ctx.moveTo(w - 150, h * 0.82);
      ctx.lineTo(w - 240, h * 0.58);
      ctx.stroke();
      // Central Cluster Crystal Core (geometric cel-shaded cluster)
      const cx = w * 0.5, cy = h * 0.56;
      const shards = [
        { a: -1.1, len: 86, col: '#f472b6' },
        { a: -0.45, len: 98, col: '#38bdf8' },
        { a: 0.2, len: 92, col: '#facc15' },
        { a: 0.85, len: 80, col: '#c084fc' }
      ];
      for (const sh of shards) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(sh.a);
        ctx.fillStyle = sh.col;
        ctx.strokeStyle = '#1e1b4b';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, -sh.len);
        ctx.lineTo(22, -sh.len * 0.35);
        ctx.lineTo(14, 18);
        ctx.lineTo(-14, 18);
        ctx.lineTo(-22, -sh.len * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      // Cavern floor
      ctx.fillStyle = '#291518';
      ctx.fillRect(0, h * 0.80, w, h * 0.20);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(0, h * 0.82, w, 5);
    } else if (kind === 'forge') {
      // Ep 5: Bismuth's Lava Forge
      drawSky('#1c0a0a', '#7c2d12', '#f97316');
      // Lava waterfall on right
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(w * 0.76, 20, 62, h * 0.75);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(w * 0.785, 20, 22, h * 0.75);
      // Cavern arches
      ctx.fillStyle = '#27171a';
      ctx.fillRect(0, 0, 120, h);
      ctx.fillRect(w - 75, 0, 75, h);
      // Molten lava river
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(0, h * 0.78, w, h * 0.22);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(140, h * 0.83, 210, 6);
      ctx.fillRect(520, h * 0.86, 220, 6);
      // Central Bismuth Anvil Dais
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w * 0.34, h * 0.86);
      ctx.lineTo(w * 0.39, h * 0.66);
      ctx.lineTo(w * 0.61, h * 0.66);
      ctx.lineTo(w * 0.66, h * 0.86);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Anvil silhouette
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(w * 0.44, h * 0.66);
      ctx.lineTo(w * 0.46, h * 0.56);
      ctx.lineTo(w * 0.56, h * 0.56);
      ctx.lineTo(w * 0.59, h * 0.52);
      ctx.lineTo(w * 0.42, h * 0.52);
      ctx.lineTo(w * 0.45, h * 0.58);
      ctx.lineTo(w * 0.55, h * 0.66);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Rising embers
      ctx.fillStyle = '#fef08a';
      for (let i = 0; i < 18; i++) {
        ctx.fillRect((i * 73 + 90) % w, (i * 41 + 30) % (h * 0.75), 4, 4);
      }
    } else if (kind === 'ice' || kind === 'arena') {
      // Ep 6: Frozen North & Sky Arena Columns
      drawSky('#0c1c36', '#1e40af', '#bae6fd');
      drawStars(34, h * 0.45, 0.7);
      // Aurora ribbons
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.beginPath();
      ctx.moveTo(0, 74);
      ctx.quadraticCurveTo(w * 0.3, 28, w * 0.6, 68);
      ctx.quadraticCurveTo(w * 0.8, 92, w, 46);
      ctx.lineTo(w, 86);
      ctx.quadraticCurveTo(w * 0.7, 118, w * 0.4, 72);
      ctx.lineTo(0, 108);
      ctx.closePath();
      ctx.fill();
      // Distant snowy mountain peaks
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.80);
      ctx.lineTo(140, h * 0.40);
      ctx.lineTo(270, h * 0.68);
      ctx.lineTo(440, h * 0.30);
      ctx.lineTo(610, h * 0.66);
      ctx.lineTo(760, h * 0.36);
      ctx.lineTo(w, h * 0.62);
      ctx.lineTo(w, h * 0.84);
      ctx.closePath();
      ctx.fill();
      // Ancient Sky Arena marble columns
      const cols = [150, 290, 570, 710];
      cols.forEach((cx, i) => {
        const ch = (i === 1 || i === 2) ? 148 : 112;
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2.2;
        ctx.fillRect(cx - 18, h * 0.80 - ch, 36, ch);
        ctx.strokeRect(cx - 18, h * 0.80 - ch, 36, ch);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(cx - 24, h * 0.80 - ch - 10, 48, 12);
        ctx.strokeRect(cx - 24, h * 0.80 - ch - 10, 48, 12);
      });
      // Snow ground
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(0, h * 0.79, w, h * 0.21);
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(0, h * 0.84, w, h * 0.16);
    } else if (kind === 'zoo' || kind === 'handship') {
      // Ep 7: Homeworld Hand Ship & Space Zoo
      drawSky('#06121e', '#064e3b', '#10b981');
      drawStars(52, h * 0.75, 0.85);
      // Giant Emerald Hand Ship silhouette
      ctx.fillStyle = '#047857';
      ctx.strokeStyle = '#022c22';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(w * 0.30, 56, 260, 120, 26) : ctx.rect(w * 0.30, 56, 260, 120);
      ctx.fill();
      ctx.stroke();
      // Ship fingers extending left
      for (let f = 0; f < 4; f++) {
        ctx.fillStyle = '#059669';
        ctx.fillRect(w * 0.16, 66 + f * 26, 130, 18);
        ctx.strokeRect(w * 0.16, 66 + f * 26, 130, 18);
      }
      // Glowing green energy veins
      ctx.strokeStyle = '#6ee7b7';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w * 0.32, 116);
      ctx.lineTo(w * 0.58, 116);
      ctx.moveTo(w * 0.44, 66);
      ctx.lineTo(w * 0.44, 166);
      ctx.stroke();
      // Tractor beam
      ctx.fillStyle = 'rgba(110, 231, 183, 0.22)';
      ctx.beginPath();
      ctx.moveTo(w * 0.42, 176);
      ctx.lineTo(w * 0.56, 176);
      ctx.lineTo(w * 0.66, h);
      ctx.lineTo(w * 0.32, h);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, h * 0.84, w, h * 0.16);
    } else if (kind === 'homeworld' || kind === 'trial') {
      // Ep 8: Homeworld Trial Chamber Spotlights
      drawSky('#1a0b2e', '#3b0764', '#581c87');
      drawStars(30, h * 0.45, 0.65);
      // Twin Diamond Authority Spotlights (Yellow & Blue)
      ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
      ctx.beginPath();
      ctx.moveTo(150, 0);
      ctx.lineTo(250, 0);
      ctx.lineTo(w * 0.58, h * 0.84);
      ctx.lineTo(w * 0.38, h * 0.84);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.beginPath();
      ctx.moveTo(w - 250, 0);
      ctx.lineTo(w - 150, 0);
      ctx.lineTo(w * 0.62, h * 0.84);
      ctx.lineTo(w * 0.42, h * 0.84);
      ctx.closePath();
      ctx.fill();
      // Angular Homeworld pillars
      [85, 220, w - 220, w - 85].forEach(px => {
        ctx.fillStyle = '#312e81';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.5;
        ctx.fillRect(px - 22, 18, 44, h * 0.72);
        ctx.strokeRect(px - 22, 18, 44, h * 0.72);
        ctx.fillStyle = '#c084fc';
        ctx.fillRect(px - 4, 34, 8, h * 0.62);
      });
      // Floating central witness dais
      ctx.fillStyle = '#1e1b4b';
      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.80, 145, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, h * 0.85, w, h * 0.15);
    } else if (kind === 'palace') {
      // Ep 9: Diamond Palace Arches
      drawSky('#2e1065', '#6b21a8', '#f472b6');
      drawStars(34, h * 0.48, 0.7);
      // Sweeping cathedral arches
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 5;
      for (let i = 0; i < 3; i++) {
        const ax = w * (0.22 + i * 0.28);
        ctx.beginPath();
        ctx.arc(ax, h * 0.56, 92, Math.PI, 0);
        ctx.stroke();
      }
      // Four-Diamond Authority Emblem in center
      const cx = w * 0.5, cy = h * 0.44;
      const drawDia = (dx, dy, r, fill) => {
        ctx.fillStyle = fill;
        ctx.strokeStyle = '#1e1b4b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(dx, dy - r);
        ctx.lineTo(dx + r * 0.75, dy);
        ctx.lineTo(dx, dy + r);
        ctx.lineTo(dx - r * 0.75, dy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      };
      drawDia(cx, cy - 36, 26, '#f8fafc');
      drawDia(cx - 32, cy, 24, '#facc15');
      drawDia(cx + 32, cy, 24, '#38bdf8');
      drawDia(cx, cy + 36, 24, '#f472b6');
      ctx.fillStyle = '#1e1b4b';
      ctx.fillRect(0, h * 0.82, w, h * 0.18);
    } else if (kind === 'mecha' || kind === 'citadel' || kind === 'pink_merge' || kind === 'white_blush') {
      // Ep 10: White Diamond's Citadel & Finale Diamond Beats
      if (kind === 'pink_merge') drawSky('#3b0764', '#db2777', '#fbcfe8');
      else if (kind === 'white_blush') drawSky('#1e293b', '#f472b6', '#ffffff');
      else drawSky('#0f172a', '#475569', '#e2e8f0');
      drawStars(40, h * 0.55, 0.75);
      // Monumental Citadel Spires
      const cx = w * 0.5, cy = h * 0.46;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + i * 165 - 32, 0);
        ctx.lineTo(cx + i * 165 + 32, 0);
        ctx.closePath();
        ctx.fill();
      }
      [140, 260, w - 260, w - 140].forEach((sx, idx) => {
        ctx.fillStyle = idx % 2 === 0 ? '#cbd5e1' : '#94a3b8';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx - 24, h * 0.84);
        ctx.lineTo(sx, 54 + (idx % 2) * 32);
        ctx.lineTo(sx + 24, h * 0.84);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
      // Colossal Diamond Centerpiece
      ctx.fillStyle = kind === 'pink_merge' ? '#f472b6' : (kind === 'white_blush' ? '#fbcfe8' : '#f8fafc');
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 82);
      ctx.lineTo(cx + 62, cy);
      ctx.lineTo(cx, cy + 82);
      ctx.lineTo(cx - 62, cy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 64);
      ctx.lineTo(cx + 38, cy);
      ctx.lineTo(cx, cy + 64);
      ctx.lineTo(cx - 38, cy);
      ctx.closePath();
      ctx.fill();
      // Reflective marble plaza
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, h * 0.82, w, h * 0.18);
    } else if (kind === 'fountain' || kind === 'era3') {
      // Finale: Rose's Healing Fountain & Era 3 Dawn
      if (kind === 'fountain') drawSky('#064e3b', '#0284c7', '#f9a8d4');
      else drawSky('#1e1b4b', '#ec4899', '#fde047');
      drawStars(26, h * 0.42, 0.65);
      drawSUCloud(190, 74, 1.0, '#fbcfe8', '#ffffff');
      drawSUCloud(670, 68, 1.05, '#fef08a', '#ffffff');
      // Fountain pool / Golden Era 3 sunrise glow
      const glow = ctx.createRadialGradient(w * 0.5, h * 0.70, 14, w * 0.5, h * 0.70, 220);
      glow.addColorStop(0, 'rgba(254, 240, 138, 0.8)');
      glow.addColorStop(0.55, 'rgba(244, 114, 182, 0.35)');
      glow.addColorStop(1, 'rgba(244, 114, 182, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = kind === 'fountain' ? '#f472b6' : '#38bdf8';
      ctx.strokeStyle = '#1e1b4b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.82, 220, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, h * 0.86, w, h * 0.14);
    } else {
      drawSky('#0f172a', '#312e81', '#38bdf8');
      drawStars(36, h * 0.65, 0.7);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, h * 0.82, w, h * 0.18);
    }

    ctx.restore();
  },

  advanceCutscene() {
    if (!this.cutsceneActive) return;
    this.cutsceneIndex++;
    if (this.audio) this.audio.playSfx('menuTap');
    if (!this.cutsceneData || this.cutsceneIndex >= this.cutsceneData.lines.length) {
      this.finishCutscene();
    } else {
      this.renderCutsceneLine();
    }
  },

  finishCutscene() {
    this.cutsceneActive = false;
    const screen = document.getElementById('cutsceneScreen');
    if (screen) screen.style.display = 'none';
    const cb = this.cutsceneOnDone;
    this.cutsceneOnDone = null;
    this.cutsceneData = null;
    if (cb) cb();
  },

  // ---- INTERACTIVE STORY GEM PUZZLES (4 DISTINCT SOLVABLE MECHANICS) ----
  getPuzzleEmblemSvg(key, size = 34) {
    const s = size;
    const svgs = {
      rose_shield: `<svg viewBox="0 0 64 64" width="${s}" height="${s}" aria-hidden="true">
        <circle cx="32" cy="32" r="24" fill="#fb7185" stroke="#881337" stroke-width="3"/>
        <circle cx="32" cy="32" r="16" fill="#fda4af" stroke="#be123c" stroke-width="2"/>
        <polygon points="32,20 35.5,28.5 44.5,29 37.5,34.5 40,43.5 32,38.5 24,43.5 26.5,34.5 19.5,29 28.5,28.5" fill="#fff1f2" stroke="#9f1239" stroke-width="1.5" stroke-linejoin="round"/>
      </svg>`,
      garnet_gauntlet: `<svg viewBox="0 0 64 64" width="${s}" height="${s}" aria-hidden="true">
        <path d="M18 26 Q18 14 32 14 Q46 14 46 26 L48 44 Q48 52 38 52 L26 52 Q16 52 16 44 Z" fill="#dc2626" stroke="#450a0a" stroke-width="3" stroke-linejoin="round"/>
        <rect x="20" y="16" width="6" height="10" rx="3" fill="#f87171" stroke="#450a0a" stroke-width="1.8"/>
        <rect x="29" y="14" width="6" height="11" rx="3" fill="#f87171" stroke="#450a0a" stroke-width="1.8"/>
        <rect x="38" y="16" width="6" height="10" rx="3" fill="#f87171" stroke="#450a0a" stroke-width="1.8"/>
        <polygon points="32,29 39,36 32,43 25,36" fill="#fde047" stroke="#78350f" stroke-width="1.8"/>
      </svg>`,
      pearl_spear: `<svg viewBox="0 0 64 64" width="${s}" height="${s}" aria-hidden="true">
        <line x1="14" y1="50" x2="40" y2="24" stroke="#bae6fd" stroke-width="5" stroke-linecap="round"/>
        <polygon points="52,12 42,32 37,27 32,22" fill="#38bdf8" stroke="#0c4a6e" stroke-width="2.5" stroke-linejoin="round"/>
        <polygon points="48,16 39,28 36,25" fill="#e0f2fe"/>
        <ellipse cx="32" cy="32" rx="4.5" ry="4.5" fill="#f8fafc" stroke="#0369a1" stroke-width="2"/>
      </svg>`,
      amethyst_whip: `<svg viewBox="0 0 64 64" width="${s}" height="${s}" aria-hidden="true">
        <path d="M16 48 C14 32 28 20 40 24 C48 27 46 39 36 38 C28 37 28 24 38 18 L50 14" fill="none" stroke="#c084fc" stroke-width="5" stroke-linecap="round"/>
        <path d="M16 48 C14 32 28 20 40 24 C48 27 46 39 36 38" fill="none" stroke="#581c87" stroke-width="2" stroke-linecap="round"/>
        <polygon points="52,13 46,19 45,12" fill="#e9d5ff" stroke="#581c87" stroke-width="1.6"/>
        <circle cx="16" cy="48" r="5" fill="#a855f7" stroke="#3b0764" stroke-width="2"/>
      </svg>`,
      star: `<svg viewBox="0 0 64 64" width="${s}" height="${s}" aria-hidden="true">
        <polygon points="32,10 38.5,24.5 54,26 42.5,36.5 45.5,52 32,44.5 18.5,52 21.5,36.5 10,26 25.5,24.5" fill="#facc15" stroke="#78350f" stroke-width="2.5" stroke-linejoin="round"/>
        <polygon points="32,17 36,26.5 46,27.5 38.5,34 40.5,44 32,39.5" fill="#fef08a" opacity="0.65"/>
      </svg>`,
      diamond: `<svg viewBox="0 0 64 64" width="${s}" height="${s}" aria-hidden="true">
        <polygon points="32,10 52,24 44,52 20,52 12,24" fill="#38bdf8" stroke="#0c4a6e" stroke-width="2.5" stroke-linejoin="round"/>
        <polygon points="32,17 44,26 39,45 25,45 20,26" fill="#bae6fd" opacity="0.65"/>
        <line x1="12" y1="24" x2="20" y2="26" stroke="#0369a1" stroke-width="1.8"/>
        <line x1="52" y1="24" x2="44" y2="26" stroke="#0369a1" stroke-width="1.8"/>
        <line x1="32" y1="10" x2="32" y2="17" stroke="#0369a1" stroke-width="1.8"/>
      </svg>`,
      ice: `<svg viewBox="0 0 64 64" width="${s}" height="${s}" aria-hidden="true">
        <polygon points="32,8 46,20 46,44 32,56 18,44 18,20" fill="#7dd3fc" stroke="#075985" stroke-width="2.5" stroke-linejoin="round"/>
        <polygon points="32,15 40,23 40,41 32,49 24,41 24,23" fill="#e0f2fe" opacity="0.7"/>
        <line x1="32" y1="8" x2="32" y2="56" stroke="#0284c7" stroke-width="1.8"/>
      </svg>`,
      forge: `<svg viewBox="0 0 64 64" width="${s}" height="${s}" aria-hidden="true">
        <path d="M32 10 C42 22 48 30 48 40 C48 49 41 54 32 54 C23 54 16 49 16 40 C16 32 22 25 25 22 C25 28 29 30 30 24 Z" fill="#fb923c" stroke="#7c2d12" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M32 27 C37 33 40 38 40 43 C40 47 36 50 32 50 C28 50 24 47 24 43 C24 38 28 33 32 27 Z" fill="#fde047"/>
      </svg>`,
      wave: `<svg viewBox="0 0 64 64" width="${s}" height="${s}" aria-hidden="true">
        <path d="M10 44 C14 26 28 16 42 18 C36 22 34 28 38 32 C42 36 50 34 54 28 C52 44 40 52 24 52 C16 52 12 49 10 44 Z" fill="#0ea5e9" stroke="#0c4a6e" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M16 42 C20 30 30 24 37 24" fill="none" stroke="#e0f2fe" stroke-width="2.5" stroke-linecap="round"/>
      </svg>`,
      orb: `<svg viewBox="0 0 64 64" width="${s}" height="${s}" aria-hidden="true">
        <circle cx="32" cy="32" r="21" fill="#c084fc" stroke="#581c87" stroke-width="2.5"/>
        <ellipse cx="26" cy="24" rx="7" ry="4" transform="rotate(-25 26 24)" fill="#f3e8ff" opacity="0.8"/>
        <polygon points="32,26 36,32 32,38 28,32" fill="#e9d5ff" stroke="#6b21a8" stroke-width="1.5"/>
      </svg>`,
      bubble: `<svg viewBox="0 0 64 64" width="${s}" height="${s}" aria-hidden="true">
        <circle cx="32" cy="32" r="21" fill="rgba(244,114,182,0.35)" stroke="#f472b6" stroke-width="3"/>
        <path d="M20 24 A14 14 0 0 1 32 16" fill="none" stroke="#fbcfe8" stroke-width="3" stroke-linecap="round"/>
        <polygon points="32,25 38,32 32,39 26,32" fill="#f9a8d4" stroke="#9d174d" stroke-width="1.5"/>
      </svg>`,
      shield: `<svg viewBox="0 0 64 64" width="${s}" height="${s}" aria-hidden="true">
        <path d="M16 14 L48 14 L48 34 C48 45 32 53 32 53 C32 53 16 45 16 34 Z" fill="#f472b6" stroke="#831843" stroke-width="2.5" stroke-linejoin="round"/>
        <polygon points="32,22 35,29 42,30 36.5,34.5 38,41.5 32,37.5 26,41.5 27.5,34.5 22,30 29,29" fill="#fef08a"/>
      </svg>`,
      question: `<svg viewBox="0 0 64 64" width="${s}" height="${s}" aria-hidden="true">
        <polygon points="32,12 49,26 42,50 22,50 15,26" fill="rgba(148,163,184,0.16)" stroke="#64748b" stroke-width="2.2" stroke-linejoin="round"/>
        <polygon points="32,23 35,30 42,31 36.5,35.5 38,42 32,38 26,42 27.5,35.5 22,31 29,30" fill="#94a3b8" opacity="0.55"/>
      </svg>`,
      emitter: `<svg viewBox="0 0 64 64" width="${s}" height="${s}" aria-hidden="true">
        <circle cx="24" cy="32" r="13" fill="#f472b6" stroke="#831843" stroke-width="2.5"/>
        <circle cx="24" cy="32" r="6" fill="#fef08a"/>
        <path d="M40 32 L54 32 M47 25 L55 32 L47 39" fill="none" stroke="#fde047" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`,
      blocker: `<svg viewBox="0 0 64 64" width="${s}" height="${s}" aria-hidden="true">
        <polygon points="16,50 18,22 30,13 46,20 48,50" fill="#334155" stroke="#0f172a" stroke-width="2.5" stroke-linejoin="round"/>
        <polygon points="30,13 46,20 40,36 26,30" fill="#475569"/>
        <line x1="22" y1="36" x2="36" y2="42" stroke="#1e293b" stroke-width="2"/>
      </svg>`
    };
    return svgs[key] || svgs.diamond;
  },

  getConduitPipeSvg(mask, isLit, isSolved) {
    const outerCol = '#1e293b';
    const rimCol = isSolved ? '#34d399' : (isLit ? '#f472b6' : '#64748b');
    const coreCol = isSolved ? '#a7f3d0' : (isLit ? '#fef08a' : '#334155');
    const segs = [];
    if (mask & 1) segs.push({ x: 32, y: 0 });
    if (mask & 2) segs.push({ x: 64, y: 32 });
    if (mask & 4) segs.push({ x: 32, y: 64 });
    if (mask & 8) segs.push({ x: 0, y: 32 });

    const lines = (stroke, width) => segs.map(pt =>
      `<line x1="32" y1="32" x2="${pt.x}" y2="${pt.y}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round"/>`
    ).join('');

    return `<svg viewBox="0 0 64 64" width="54" height="54" aria-hidden="true">
      ${lines(outerCol, 18)}
      ${lines(rimCol, 13)}
      ${lines(coreCol, 5)}
      <circle cx="32" cy="32" r="8" fill="${rimCol}" stroke="${outerCol}" stroke-width="2"/>
      <circle cx="32" cy="32" r="3.5" fill="${coreCol}"/>
    </svg>`;
  },

  getMirrorTileSvg(mir, isLit, isSolved) {
    const frameCol = isSolved ? '#34d399' : (isLit ? '#fde047' : '#cbd5e1');
    const glassCol = isSolved ? '#a7f3d0' : (isLit ? '#fef9c3' : '#7dd3fc');
    const coords = mir === '/'
      ? { x1: 14, y1: 50, x2: 50, y2: 14 }
      : { x1: 14, y1: 14, x2: 50, y2: 50 };
    return `<svg viewBox="0 0 64 64" width="46" height="46" aria-hidden="true">
      <line x1="${coords.x1}" y1="${coords.y1}" x2="${coords.x2}" y2="${coords.y2}" stroke="#0f172a" stroke-width="11" stroke-linecap="round"/>
      <line x1="${coords.x1}" y1="${coords.y1}" x2="${coords.x2}" y2="${coords.y2}" stroke="${frameCol}" stroke-width="7" stroke-linecap="round"/>
      <line x1="${coords.x1}" y1="${coords.y1}" x2="${coords.x2}" y2="${coords.y2}" stroke="${glassCol}" stroke-width="2.5" stroke-linecap="round"/>
    </svg>`;
  },

  syncPuzzleHintUI() {
    const box = document.getElementById('puzzleHintBox');
    const textEl = document.getElementById('puzzleHintText');
    const btn = document.getElementById('btnPuzzleHint');
    const visible = !!(this.puzzleState && this.puzzleState.hintVisible);
    const hintText = (this.puzzleState && this.puzzleState.cfg && this.puzzleState.cfg.hint)
      ? this.puzzleState.cfg.hint
      : 'Study the Crystal board carefully and test your pattern step by step.';
    if (textEl) textEl.textContent = hintText;
    if (box) box.style.display = visible ? 'block' : 'none';
    if (btn) {
      btn.textContent = visible ? 'HIDE HINT' : 'SHOW HINT';
      btn.setAttribute('aria-expanded', visible ? 'true' : 'false');
    }
  },

  startStoryPuzzle(epNum, onSolved) {
    const ep = Math.max(1, Math.min(10, parseInt(epNum, 10) || 1));
    const cfg = (typeof STORY_PUZZLE_CONFIGS !== 'undefined' && STORY_PUZZLE_CONFIGS[ep])
      ? STORY_PUZZLE_CONFIGS[ep]
      : {
          kind: 'pattern',
          title: `EPISODE ${ep} TEMPLE SEAL`,
          desc: 'Align the Gem Harmony sequence!',
          hint: 'Watch the chime order closely and repeat the 4 tiles.'
        };

    const screen = document.getElementById('storyPuzzleScreen');
    if (!screen) { if (onSolved) onSolved(); return; }

    this.puzzleActive = true;
    this.state = 'puzzle';
    this.releaseAllInputs();
    this._puzzleGen = (this._puzzleGen || 0) + 1;
    this.puzzleState = {
      ep,
      cfg,
      gen: this._puzzleGen,
      hintVisible: false,
      onSolved: onSolved || null
    };

    const epTagEl = document.getElementById('puzzleEpTag');
    const titleEl = document.getElementById('puzzleTitle');
    const descEl = document.getElementById('puzzleLoreDesc');
    if (epTagEl) epTagEl.textContent = `EPISODE ${ep} · PUZZLE`;
    if (titleEl) titleEl.textContent = cfg.title;
    if (descEl) descEl.textContent = cfg.desc;
    this.syncPuzzleHintUI();
    screen.style.display = 'flex';
    this.buildPuzzleState();
  },

  resetCurrentPuzzle() {
    if (!this.puzzleActive || !this.puzzleState) return;
    if (this.audio) this.audio.playSfx('menuTap');
    this._puzzleGen = (this._puzzleGen || 0) + 1;
    this.puzzleState.gen = this._puzzleGen;
    this.buildPuzzleState();
  },

  skipCurrentPuzzle() {
    if (!this.puzzleActive) return;
    const cb = this.puzzleState ? this.puzzleState.onSolved : null;
    this._puzzleGen = (this._puzzleGen || 0) + 1;
    this.puzzleActive = false;
    this.puzzleState = null;
    this.syncPuzzleHintUI();
    const screen = document.getElementById('storyPuzzleScreen');
    if (screen) screen.style.display = 'none';
    if (cb) cb();
  },

  completeCurrentPuzzle() {
    if (!this.puzzleActive || !this.puzzleState) return;
    const gen = this.puzzleState.gen;
    const statusEl = document.getElementById('puzzleStatusBar');
    if (statusEl) {
      statusEl.textContent = 'GEM SEAL UNLOCKED · +500 SCORE · +50% SURGE · +1 BONUS HEART!';
      statusEl.style.color = '#34d399';
    }
    this.score = (this.score || 0) + 500;
    this.starPowerMeter = Math.min(100, (this.starPowerMeter || 0) + 50);
    if (this.playerMode === '2p') {
      this.starPowerMeterP2 = Math.min(100, (this.starPowerMeterP2 || 0) + 50);
    }
    this.healPlayerHearts(false, 1);
    if (this.playerMode === '2p' && this.player2) this.healPlayerHearts(true, 1);
    this.updateHUD();
    if (this.audio) this.audio.playSfx('victory');
    const cb = this.puzzleState ? this.puzzleState.onSolved : null;
    setTimeout(() => {
      if (this._puzzleGen !== gen) return;
      this.puzzleActive = false;
      this.puzzleState = null;
      this.syncPuzzleHintUI();
      const screen = document.getElementById('storyPuzzleScreen');
      if (screen) screen.style.display = 'none';
      if (cb) cb();
    }, 620);
  },

  setPuzzleStatus(text, current = 0, total = 0, tone = 'info') {
    const status = document.getElementById('puzzleStatusBar');
    if (!status) return;
    const toneColors = {
      info: '#7dd3fc',
      good: '#34d399',
      warn: '#fde047',
      error: '#fb7185'
    };
    const col = toneColors[tone] || toneColors.info;
    status.style.color = col;
    if (total > 0) {
      const clampedCur = Math.max(0, Math.min(total, current));
      let pipsHtml = '';
      for (let i = 0; i < total; i++) {
        const bg = i < clampedCur ? '#34d399' : (i === clampedCur && tone !== 'error' ? '#fde047' : 'rgba(148,163,184,0.32)');
        const bd = i < clampedCur ? '#059669' : (i === clampedCur && tone !== 'error' ? '#f59e0b' : 'rgba(148,163,184,0.45)');
        pipsHtml += `<span style="display:inline-block;width:12px;height:12px;border-radius:999px;background:${bg};border:1.5px solid ${bd};transition:background 0.18s ease;"></span>`;
      }
      status.innerHTML = `<div style="display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;">` +
        `<span style="display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:999px;background:rgba(15,23,42,0.72);border:1px solid rgba(148,163,184,0.35);font-size:11px;font-weight:800;color:#f8fafc;">` +
        `STEP ${clampedCur} / ${total} <span style="display:inline-flex;gap:4px;margin-left:4px;">${pipsHtml}</span></span>` +
        `<span>${text}</span></div>`;
    } else {
      status.textContent = text;
    }
  },

  shufflePuzzleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  },

  buildPuzzleState() {
    if (!this.puzzleState) return;
    const { cfg, ep } = this.puzzleState;
    const board = document.getElementById('puzzleBoard');
    const status = document.getElementById('puzzleStatusBar');
    if (!board) return;
    board.innerHTML = '';
    if (status) status.style.color = '#7dd3fc';

    if (cfg.kind === 'pattern') {
      const gems = [
        { label: 'ROSE SHIELD', color: '#ff4f8b', key: 'rose_shield' },
        { label: 'GARNET GAUNTLET', color: '#ef4444', key: 'garnet_gauntlet' },
        { label: 'PEARL SPEAR', color: '#38bdf8', key: 'pearl_spear' },
        { label: 'AMETHYST WHIP', color: '#a855f7', key: 'amethyst_whip' }
      ];
      const sequence = this.shufflePuzzleArray([0, 1, 2, 3]);
      this.puzzleState.data = { sequence, input: [], locked: false };
      board.style.gridTemplateColumns = 'repeat(2, 124px)';
      this.setPuzzleStatus('Watch the Crystal Gems chime!', 0, sequence.length, 'info');

      const btns = gems.map((g, idx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'puzzle-tile';
        b.style.width = '124px';
        b.style.height = '94px';
        b.style.gap = '6px';
        b.style.borderColor = g.color;
        b.innerHTML = `${this.getPuzzleEmblemSvg(g.key, 40)}<span style="font-size:10px;letter-spacing:0.6px;color:#e2e8f0;">${g.label}</span>`;
        b.addEventListener('click', () => this.handlePatternTileClick(idx, btns));
        board.appendChild(b);
        return b;
      });
      this.puzzleState.data.btns = btns;
      this.playPatternPreview();
    } else if (cfg.kind === 'memory') {
      const pairs = ep === 6
        ? ['ice', 'forge', 'shield', 'diamond', 'ice', 'forge', 'shield', 'diamond']
        : ['star', 'wave', 'orb', 'bubble', 'star', 'wave', 'orb', 'bubble'];
      const order = this.shufflePuzzleArray(pairs);
      this.puzzleState.data = { deck: order, revealed: [], matched: new Set(), busy: false };
      board.style.gridTemplateColumns = 'repeat(4, 74px)';
      this.setPuzzleStatus('Click two tiles to reveal matching Gem emblems', 0, order.length / 2, 'info');

      const qMarkup = this.getPuzzleEmblemSvg('question', 36);
      order.forEach((_, idx) => {
        const t = document.createElement('button');
        t.type = 'button';
        t.className = 'puzzle-tile';
        t.style.width = '74px';
        t.style.height = '74px';
        t.innerHTML = qMarkup;
        t.addEventListener('click', () => this.handleMemoryTileClick(idx));
        board.appendChild(t);
      });
    } else if (cfg.kind === 'conduit') {
      // RNG shortest monotone circuit from (0,0) W-inlet to (2,2) E-outlet
      const steps = this.shufflePuzzleArray(['R', 'R', 'D', 'D']);
      const path = [0];
      let pr = 0, pc = 0;
      for (const s of steps) {
        if (s === 'R') pc += 1;
        else pr += 1;
        path.push(pr * 3 + pc);
      }
      const maskToPiece = {
        10: { type: 'straight', base: 10, sol: 0 },
        5:  { type: 'straight', base: 10, sol: 1 },
        6:  { type: 'elbow',    base: 6,  sol: 0 },
        12: { type: 'elbow',    base: 6,  sol: 1 },
        9:  { type: 'elbow',    base: 6,  sol: 2 },
        3:  { type: 'elbow',    base: 6,  sol: 3 }
      };
      const pathSet = new Set(path);
      const cells = Array.from({ length: 9 }, () => ({
        type: Math.random() < 0.35 ? 'straight' : 'elbow',
        base: 6,
        sol: 0,
        rot: Math.floor(Math.random() * 4),
        isPath: false
      }));
      cells.forEach(c => { if (c.type === 'straight') c.base = 10; });

      for (let k = 0; k < path.length; k++) {
        const idx = path[k];
        const r = Math.floor(idx / 3), c = idx % 3;
        let inBit = 8;
        if (k > 0) {
          const prev = path[k - 1];
          const prPrev = Math.floor(prev / 3), pcPrev = prev % 3;
          inBit = (prPrev < r) ? 1 : (pcPrev < c ? 8 : (prPrev > r ? 4 : 2));
        }
        let outBit = 2;
        if (k < path.length - 1) {
          const next = path[k + 1];
          const nrNext = Math.floor(next / 3), ncNext = next % 3;
          outBit = (ncNext > c) ? 2 : (nrNext > r ? 4 : (ncNext < c ? 8 : 1));
        }
        const piece = maskToPiece[inBit | outBit] || maskToPiece[6];
        cells[idx] = {
          type: piece.type,
          base: piece.base,
          sol: piece.sol,
          rot: piece.sol,
          isPath: true
        };
      }

      // Scramble 3 path tiles by only 1-2 clicks so each play is intuitive & fresh
      const scramblePick = this.shufflePuzzleArray(path).slice(0, 3);
      for (const idx of scramblePick) {
        const cell = cells[idx];
        const offset = cell.type === 'straight' ? 1 : (Math.random() < 0.65 ? 3 : 2);
        cell.rot = (cell.sol + offset) % 4;
      }

      this.puzzleState.data = { cells, solutionPath: path, pathSet, lit: new Set() };
      if (this.evaluateConduitPower()) {
        cells[0].rot = (cells[0].rot + 1) % 4;
      }
      board.style.gridTemplateColumns = 'repeat(3, 80px)';
      this.renderConduitBoard();
    } else if (cfg.kind === 'mirrors') {
      // RNG 4x4 beam path: Emitter (0,0) East -> corner mirrors '\\' -> Diamond Lock (3,3)
      const c1 = 1 + Math.floor(Math.random() * 2);
      const r1 = 1 + Math.floor(Math.random() * 3);
      const solutions = {};
      const beamCells = new Set(['0,0']);
      for (let c = 1; c <= c1; c++) beamCells.add(`0,${c}`);
      solutions[`0,${c1}`] = '\\';
      for (let r = 1; r <= r1; r++) beamCells.add(`${r},${c1}`);
      solutions[`${r1},${c1}`] = '\\';
      if (r1 < 3) {
        for (let c = c1 + 1; c <= 3; c++) beamCells.add(`${r1},${c}`);
        solutions[`${r1},3`] = '\\';
        for (let r = r1 + 1; r <= 3; r++) beamCells.add(`${r},3`);
      } else {
        for (let c = c1 + 1; c <= 3; c++) beamCells.add(`3,${c}`);
      }

      const spareCells = [];
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const k = `${r},${c}`;
          if (!beamCells.has(k) && k !== '0,0' && k !== '3,3') spareCells.push(k);
        }
      }
      const shuffledSpare = this.shufflePuzzleArray(spareCells);
      const blockers = shuffledSpare.slice(0, 2);
      const mirrors = { ...solutions };
      shuffledSpare.slice(2, 4).forEach(k => {
        mirrors[k] = '/';
      });

      const solKeys = this.shufflePuzzleArray(Object.keys(solutions));
      const flipCount = Math.min(solKeys.length, 2 + Math.floor(Math.random() * 2));
      for (let i = 0; i < flipCount; i++) {
        mirrors[solKeys[i]] = '/';
      }
      // Always flip the first corner mirror so initial beam exits North and never pre-solves via decoys
      mirrors[`0,${c1}`] = '/';

      this.puzzleState.data = {
        size: 4,
        mirrors,
        solutions,
        blockers: new Set(blockers),
        beam: new Set(),
        reached: false
      };
      board.style.gridTemplateColumns = 'repeat(4, 68px)';
      this.renderMirrorBoard();
    }
  },

  playPatternPreview() {
    if (!this.puzzleActive || !this.puzzleState || this.puzzleState.cfg.kind !== 'pattern') return;
    const gen = this.puzzleState.gen;
    const d = this.puzzleState.data;
    d.locked = true;
    d.input = [];
    this.setPuzzleStatus('Watch closely · Temple gems are chiming', 0, d.sequence.length, 'info');
    d.sequence.forEach((padIdx, step) => {
      setTimeout(() => {
        if (!this.puzzleActive || !this.puzzleState || this.puzzleState.gen !== gen || !d.btns || !d.btns[padIdx]) return;
        const btn = d.btns[padIdx];
        btn.classList.add('lit');
        this.setPuzzleStatus(`Watch chime ${step + 1} of ${d.sequence.length}`, step + 1, d.sequence.length, 'warn');
        if (this.audio) this.audio.playSfx('menuTap');
        setTimeout(() => btn.classList.remove('lit'), 380);
        if (step === d.sequence.length - 1) {
          setTimeout(() => {
            if (!this.puzzleActive || !this.puzzleState || this.puzzleState.gen !== gen) return;
            d.locked = false;
            this.setPuzzleStatus('Your turn · Tap the gems in the same order!', 0, d.sequence.length, 'info');
          }, 460);
        }
      }, step * 580 + 200);
    });
  },

  handlePatternTileClick(idx, btns) {
    if (!this.puzzleActive || !this.puzzleState || this.puzzleState.cfg.kind !== 'pattern') return;
    const gen = this.puzzleState.gen;
    const d = this.puzzleState.data;
    if (d.locked) return;
    const btn = btns[idx];
    const expected = d.sequence[d.input.length];
    if (idx === expected) {
      d.input.push(idx);
      if (btn) {
        btn.classList.add('lit', 'solved');
        setTimeout(() => btn.classList.remove('lit', 'solved'), 260);
      }
      if (this.audio) this.audio.playSfx('cookie');
      this.setPuzzleStatus(`Harmony matched! Keep going!`, d.input.length, d.sequence.length, 'good');
      if (d.input.length >= d.sequence.length) {
        this.completeCurrentPuzzle();
      }
    } else {
      if (btn) {
        const origBg = btn.style.background;
        btn.style.background = 'rgba(244, 63, 94, 0.35)';
        setTimeout(() => { btn.style.background = origBg; }, 340);
      }
      if (this.audio) this.audio.playSfx('hit');
      this.setPuzzleStatus('Wrong chime · Replaying sequence...', 0, d.sequence.length, 'error');
      d.input = [];
      setTimeout(() => {
        if (this.puzzleActive && this.puzzleState && this.puzzleState.gen === gen) {
          this.playPatternPreview();
        }
      }, 540);
    }
  },

  handleMemoryTileClick(idx) {
    if (!this.puzzleActive || !this.puzzleState || this.puzzleState.cfg.kind !== 'memory') return;
    const gen = this.puzzleState.gen;
    const d = this.puzzleState.data;
    if (d.busy || d.matched.has(idx) || d.revealed.includes(idx)) return;
    const tiles = document.querySelectorAll('#puzzleBoard .puzzle-tile');
    const totalPairs = d.deck.length / 2;
    d.revealed.push(idx);
    if (tiles[idx]) {
      tiles[idx].innerHTML = this.getPuzzleEmblemSvg(d.deck[idx], 40);
      tiles[idx].classList.add('lit');
    }
    if (this.audio) this.audio.playSfx('menuTap');

    if (d.revealed.length === 1) {
      this.setPuzzleStatus('Pick a second tile to match', d.matched.size / 2, totalPairs, 'info');
    } else if (d.revealed.length === 2) {
      const [a, b] = d.revealed;
      if (d.deck[a] === d.deck[b]) {
        d.matched.add(a);
        d.matched.add(b);
        d.revealed = [];
        [a, b].forEach(i => tiles[i] && tiles[i].classList.add('solved'));
        if (this.audio) this.audio.playSfx('cookie');
        this.setPuzzleStatus('Gem pair matched!', d.matched.size / 2, totalPairs, 'good');
        if (d.matched.size === d.deck.length) {
          this.completeCurrentPuzzle();
        }
      } else {
        d.busy = true;
        if (this.audio) this.audio.playSfx('hit');
        [a, b].forEach(i => { if (tiles[i]) tiles[i].style.borderColor = '#fb7185'; });
        this.setPuzzleStatus('Not a match · Try another pair', d.matched.size / 2, totalPairs, 'error');
        setTimeout(() => {
          if (!this.puzzleActive || !this.puzzleState || this.puzzleState.gen !== gen) return;
          d.revealed = [];
          d.busy = false;
          const qMarkup = this.getPuzzleEmblemSvg('question', 36);
          [a, b].forEach(i => {
            if (tiles[i] && !d.matched.has(i)) {
              tiles[i].innerHTML = qMarkup;
              tiles[i].classList.remove('lit');
              tiles[i].style.borderColor = '';
            }
          });
        }, 720);
      }
    }
  },

  getConduitMask(cell) {
    let m = cell.base;
    for (let r = 0; r < (cell.rot % 4); r++) {
      m = ((m << 1) | (m >> 3)) & 15;
    }
    return m;
  },

  evaluateConduitPower() {
    if (!this.puzzleState || this.puzzleState.cfg.kind !== 'conduit') return false;
    const d = this.puzzleState.data;
    const lit = new Set();
    const firstMask = this.getConduitMask(d.cells[0]);
    if ((firstMask & 8) !== 0) {
      const queue = [0];
      lit.add(0);
      while (queue.length) {
        const cur = queue.shift();
        const r = Math.floor(cur / 3), c = cur % 3;
        const mask = this.getConduitMask(d.cells[cur]);
        const dirs = [
          { dr: -1, dc: 0, outBit: 1, inBit: 4 },
          { dr: 0, dc: 1, outBit: 2, inBit: 8 },
          { dr: 1, dc: 0, outBit: 4, inBit: 1 },
          { dr: 0, dc: -1, outBit: 8, inBit: 2 }
        ];
        for (const dir of dirs) {
          if ((mask & dir.outBit) === 0) continue;
          const nr = r + dir.dr, nc = c + dir.dc;
          if (nr < 0 || nr > 2 || nc < 0 || nc > 2) continue;
          const ni = nr * 3 + nc;
          if (lit.has(ni)) continue;
          if ((this.getConduitMask(d.cells[ni]) & dir.inBit) !== 0) {
            lit.add(ni);
            queue.push(ni);
          }
        }
      }
    }
    d.lit = lit;
    return lit.has(8) && (this.getConduitMask(d.cells[8]) & 2) !== 0;
  },

  renderConduitBoard() {
    const board = document.getElementById('puzzleBoard');
    const status = document.getElementById('puzzleStatusBar');
    if (!board || !this.puzzleState || this.puzzleState.cfg.kind !== 'conduit') return;
    const d = this.puzzleState.data;
    const isSolved = this.evaluateConduitPower();
    board.innerHTML = '';

    d.cells.forEach((cell, idx) => {
      const m = this.getConduitMask(cell);
      const isLit = d.lit.has(idx);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'puzzle-tile' + (isLit ? ' lit' : '') + (isSolved && isLit ? ' solved' : '');
      btn.style.width = '80px';
      btn.style.height = '80px';
      const tag = idx === 0
        ? '<small style="position:absolute;top:3px;left:5px;font-size:9px;font-weight:800;letter-spacing:0.5px;color:#38bdf8;pointer-events:none;">➔ IN</small>'
        : idx === 8
          ? '<small style="position:absolute;bottom:3px;right:5px;font-size:9px;font-weight:800;letter-spacing:0.5px;color:#34d399;pointer-events:none;">OUT ➔</small>'
          : '';
      btn.innerHTML = `${tag}${this.getConduitPipeSvg(m, isLit, isSolved)}`;
      btn.addEventListener('click', () => {
        if (!this.puzzleActive) return;
        const prevLit = d.lit.size;
        cell.rot = (cell.rot + 1) % 4;
        this.renderConduitBoard();
        if (this.audio) this.audio.playSfx(d.lit.size > prevLit ? 'cookie' : 'menuTap');
      });
      board.appendChild(btn);
    });
    const pathTarget = (d.solutionPath && d.solutionPath.length) ? d.solutionPath.length : 5;
    if (isSolved) {
      this.setPuzzleStatus('CONDUIT ALIGNED!', pathTarget, pathTarget, 'good');
    } else if (!d.lit.has(0)) {
      this.setPuzzleStatus('Click ➔ IN (top-left) so its pipe opens LEFT to catch power', 0, pathTarget, 'warn');
    } else {
      this.setPuzzleStatus('Click dark pipes next to pink flow to reach OUT ➔', Math.min(pathTarget, d.lit.size), pathTarget, 'info');
    }
    if (isSolved && this.puzzleActive) this.completeCurrentPuzzle();
  },

  evaluateMirrorBeam() {
    if (!this.puzzleState || this.puzzleState.cfg.kind !== 'mirrors') return false;
    const d = this.puzzleState.data;
    d.beam = new Set();
    let r = 0, c = 0, dir = 1; // 0:N, 1:E, 2:S, 3:W
    const dr = [-1, 0, 1, 0], dc = [0, 1, 0, -1];
    for (let steps = 0; steps < 25; steps++) {
      if (r < 0 || r >= d.size || c < 0 || c >= d.size) break;
      const key = `${r},${c}`;
      if (d.blockers.has(key)) break;
      d.beam.add(key);
      if (r === d.size - 1 && c === d.size - 1) {
        d.reached = true;
        return true;
      }
      const mir = d.mirrors[key];
      if (mir === '/') {
        dir = dir === 1 ? 0 : dir === 0 ? 1 : dir === 2 ? 3 : 2;
      } else if (mir === '\\') {
        dir = dir === 1 ? 2 : dir === 2 ? 1 : dir === 0 ? 3 : 0;
      }
      r += dr[dir];
      c += dc[dir];
    }
    d.reached = false;
    return false;
  },

  renderMirrorBoard() {
    const board = document.getElementById('puzzleBoard');
    const status = document.getElementById('puzzleStatusBar');
    if (!board || !this.puzzleState || this.puzzleState.cfg.kind !== 'mirrors') return;
    const d = this.puzzleState.data;
    const reached = this.evaluateMirrorBeam();
    board.innerHTML = '';

    for (let r = 0; r < d.size; r++) {
      for (let c = 0; c < d.size; c++) {
        const key = `${r},${c}`;
        const mir = d.mirrors[key];
        const isBlk = d.blockers.has(key);
        const isLit = d.beam.has(key);
        const isStart = (r === 0 && c === 0);
        const isEnd = (r === d.size - 1 && c === d.size - 1);

        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = 'puzzle-tile' + (isLit ? ' lit' : '') + (reached && isLit ? ' solved' : '');
        tile.style.width = '68px';
        tile.style.height = '68px';

        if (isStart) {
          tile.innerHTML = `${this.getPuzzleEmblemSvg('emitter', 36)}<small style="position:absolute;top:2px;left:4px;font-size:8px;font-weight:800;color:#38bdf8;pointer-events:none;">IN ➔</small>`;
          tile.disabled = true;
        } else if (isEnd) {
          tile.innerHTML = `${this.getPuzzleEmblemSvg('diamond', 34)}<small style="position:absolute;bottom:2px;right:4px;font-size:8px;font-weight:800;color:${reached ? '#34d399' : '#38bdf8'};pointer-events:none;">LOCK</small>`;
          tile.style.borderColor = reached ? '#34d399' : '#38bdf8';
          tile.disabled = true;
        } else if (isBlk) {
          tile.innerHTML = this.getPuzzleEmblemSvg('blocker', 36);
          tile.disabled = true;
        } else if (mir) {
          tile.innerHTML = this.getMirrorTileSvg(mir, isLit, reached);
          tile.addEventListener('click', () => {
            if (!this.puzzleActive) return;
            const prevBeam = d.beam.size;
            d.mirrors[key] = d.mirrors[key] === '/' ? '\\' : '/';
            this.renderMirrorBoard();
            if (this.audio) this.audio.playSfx(d.beam.size > prevBeam ? 'cookie' : 'menuTap');
          });
        } else {
          tile.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="${isLit ? 5 : 2.5}" fill="${isLit ? '#fde047' : '#64748b'}" opacity="${isLit ? '0.95' : '0.45'}"/></svg>`;
          tile.disabled = true;
        }
        board.appendChild(tile);
      }
    }
    const solKeys = Object.keys(d.solutions || {});
    const totalMirrors = Math.max(1, solKeys.length);
    const alignedMirrors = solKeys.filter(k => d.mirrors[k] === d.solutions[k]).length;
    if (reached) {
      this.setPuzzleStatus('DIAMOND LOCK ILLUMINATED!', totalMirrors, totalMirrors, 'good');
    } else {
      this.setPuzzleStatus('Click / or \\ mirrors to bounce the beam into LOCK', alignedMirrors, totalMirrors, 'info');
    }
    if (reached && this.puzzleActive) this.completeCurrentPuzzle();
  },

  showPuzzleHint() {
    if (!this.puzzleActive || !this.puzzleState) return;
    this.puzzleState.hintVisible = !this.puzzleState.hintVisible;
    this.syncPuzzleHintUI();
    if (this.audio) this.audio.playSfx('menuTap');
  },

  bindCreditsHoldControls() {
    if (this._creditsHoldBound) return;
    this._creditsHoldBound = true;
    const speedBtn = document.getElementById('btnCreditsSpeed');
    const viewport = document.querySelector('#creditsScreen .credits-viewport');
    const startFast = (e) => {
      if (!this.creditsActive) return;
      if (e && e.cancelable && e.type === 'touchstart') e.preventDefault();
      this.setCreditsSpeedUp(true);
    };
    const stopFast = () => {
      if (this.creditsSpeedUp) this.setCreditsSpeedUp(false);
    };
    [speedBtn, viewport].forEach((target) => {
      if (!target) return;
      target.addEventListener('pointerdown', startFast);
      target.addEventListener('mousedown', startFast);
      target.addEventListener('touchstart', startFast, { passive: false });
      target.addEventListener('pointerleave', stopFast);
      target.addEventListener('pointercancel', stopFast);
    });
    if (typeof window !== 'undefined') {
      window.addEventListener('pointerup', stopFast);
      window.addEventListener('mouseup', stopFast);
      window.addEventListener('touchend', stopFast);
      window.addEventListener('blur', stopFast);
      window.addEventListener('keydown', (e) => {
        if (!this.creditsActive) return;
        if (e.code === 'Space' || e.code === 'ArrowDown') {
          e.preventDefault();
          this.setCreditsSpeedUp(true);
        }
      });
      window.addEventListener('keyup', (e) => {
        if (e.code === 'Space' || e.code === 'ArrowDown') stopFast();
      });
    }
  },

  setCreditsSpeedUp(active) {
    this.creditsSpeedUp = !!active;
    this.creditsSpeed = this.creditsSpeedUp ? 4 : 1;
    const speedBtn = document.getElementById('btnCreditsSpeed');
    if (speedBtn) {
      if (this.creditsSpeedUp) {
        speedBtn.classList.add('fast-active');
        speedBtn.textContent = '⏩ SPEEDING UP (4X)';
      } else {
        speedBtn.classList.remove('fast-active');
        speedBtn.textContent = 'HOLD TO SPEED UP (4X)';
      }
    }
  },

  openCreditsScreen() {
    this.hideAllScreens();
    this.creditsActive = true;
    this.state = 'credits';
    this.setCreditsSpeedUp(false);
    this.bindCreditsHoldControls();
    this.releaseAllInputs();
    const screen = document.getElementById('creditsScreen');
    const track = document.getElementById('creditsTrack');
    const viewport = document.querySelector('#creditsScreen .credits-viewport');
    if (screen) screen.style.display = 'flex';
    const vpH = (viewport && viewport.clientHeight) ? viewport.clientHeight : 520;
    this.creditsScrollY = Math.round(vpH * 0.32);
    if (track) {
      track.style.animation = 'none';
      track.style.transform = `translate3d(0, ${this.creditsScrollY}px, 0)`;
    }
    this._creditsLastTs = 0;
    if (this._creditsRaf) cancelAnimationFrame(this._creditsRaf);
    const stepCredits = (ts) => {
      if (!this.creditsActive) {
        this._creditsRaf = 0;
        return;
      }
      if (!this._creditsLastTs) this._creditsLastTs = ts;
      const dt = Math.min(0.05, Math.max(0.001, (ts - this._creditsLastTs) / 1000));
      this._creditsLastTs = ts;
      const tr = document.getElementById('creditsTrack');
      const vp = document.querySelector('#creditsScreen .credits-viewport');
      const curVpH = (vp && vp.clientHeight) ? vp.clientHeight : 520;
      const trH = (tr && tr.scrollHeight) ? tr.scrollHeight : 1400;
      const pxPerSec = this.creditsSpeedUp ? 220 : 44;
      this.creditsScrollY -= pxPerSec * dt;
      if (this.creditsScrollY < -(trH + 40)) {
        this.creditsScrollY = curVpH - 30;
      }
      if (tr) tr.style.transform = `translate3d(0, ${this.creditsScrollY.toFixed(1)}px, 0)`;
      this._creditsRaf = requestAnimationFrame(stepCredits);
    };
    this._creditsRaf = requestAnimationFrame(stepCredits);
    if (this.audio) {
      this.audio.isManuallyPaused = false;
      this.audio.playTrackById('intro_launch', false);
    }
  },

  toggleCreditsSpeed() {
    this.setCreditsSpeedUp(!this.creditsSpeedUp);
  },

  closeCreditsScreen() {
    this.creditsActive = false;
    this.setCreditsSpeedUp(false);
    if (this._creditsRaf) {
      cancelAnimationFrame(this._creditsRaf);
      this._creditsRaf = 0;
    }
    const screen = document.getElementById('creditsScreen');
    if (screen) screen.style.display = 'none';
    this.showTitleScreen();
  }
});
