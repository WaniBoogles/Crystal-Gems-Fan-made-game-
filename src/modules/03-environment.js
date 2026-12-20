class EnvironmentRenderer {
  constructor(canvasWidth, canvasHeight, stageWidth = 2600) {
    this.width = canvasWidth;
    this.canvasWidth = canvasWidth;
    this.stageWidth = stageWidth;
    this.height = canvasHeight;
    this.groundY = canvasHeight - 120; // 600px
    this.quality = 'high';
    this.animTime = 0;
    this._gradientCache = {};
    this._groundGradCache = {};
    this._platCache = new Map();
    this._platformsByStage = {};
    this._hazardsByStage = {};
    EnvironmentRenderer.preloadAllBackdrops();
    this.clouds = [
      { x: 80, y: 68, speed: 0.2, scale: 1.25 },
      { x: 480, y: 108, speed: 0.34, scale: 0.92 },
      { x: 920, y: 56, speed: 0.24, scale: 1.42 },
      { x: 1380, y: 98, speed: 0.3, scale: 1.12 },
      { x: 1850, y: 72, speed: 0.22, scale: 1.32 },
      { x: 2300, y: 112, speed: 0.28, scale: 1.0 }
    ];
    this.stars = Array.from({ length: 75 }, () => ({
      x: Math.random() * stageWidth,
      y: Math.random() * (canvasHeight - 200),
      radius: Math.random() * 2 + 1,
      twinkle: Math.random() * Math.PI * 2
    }));
  }

  update(dt = 0.016) {
    const step = Math.min(2.5, (dt || 0.016) * 60);
    this.animTime = (this.animTime || 0) + (dt || 0.016);
    for (let i = 0; i < this.clouds.length; i++) {
      const c = this.clouds[i];
      c.x += c.speed * step;
      if (c.x > this.stageWidth + 160) c.x = -220;
    }
    for (let i = 0; i < this.stars.length; i++) {
      this.stars[i].twinkle += 0.05 * step;
    }
  }

  getSkyGradient(ctx, stageIndex, isPractice = false) {
    if (!this._gradientCache) this._gradientCache = {};
    const key = (stageIndex === 0 || isPractice) ? 'practice_0' : `stage_${stageIndex}`;
    if (this._gradientCache[key]) return this._gradientCache[key];

    const skyGradient = ctx.createLinearGradient(0, 0, 0, this.height);
    if (stageIndex === 0 || isPractice) {
      // Practice Sky Arena: Pastel-to-twilight lavender, rose-peach & soft sky-cyan
      skyGradient.addColorStop(0, '#2e1b5b');
      skyGradient.addColorStop(0.32, '#5b3a8c');
      skyGradient.addColorStop(0.64, '#d986b5');
      skyGradient.addColorStop(0.86, '#fcd5ce');
      skyGradient.addColorStop(1, '#bae6fd');
    } else if (stageIndex === 1) {
      // Stage 1 (Beach City): Iconic Steven Universe rose-violet -> coral -> warm peach-gold sunset
      skyGradient.addColorStop(0, '#3b1554');
      skyGradient.addColorStop(0.30, '#8d2d6b');
      skyGradient.addColorStop(0.58, '#eb6b8b');
      skyGradient.addColorStop(0.80, '#f9a875');
      skyGradient.addColorStop(1, '#fde6a8');
    } else if (stageIndex === 2) {
      // Stage 2 (Galaxy Warp & Sea Spire): Deep starlit indigo -> sapphire -> luminous cyan horizon
      skyGradient.addColorStop(0, '#0b102c');
      skyGradient.addColorStop(0.35, '#1b2663');
      skyGradient.addColorStop(0.70, '#2c4a9c');
      skyGradient.addColorStop(1, '#67e8f9');
    } else if (stageIndex === 3) {
      // Stage 3 (Prime Kindergarten Canyon): Dusty twilight amethyst -> burnt-sienna canyon haze
      skyGradient.addColorStop(0, '#1e0e36');
      skyGradient.addColorStop(0.36, '#4a1d5e');
      skyGradient.addColorStop(0.68, '#8a3a5c');
      skyGradient.addColorStop(1, '#c26952');
    } else if (stageIndex === 4) {
      // Stage 4 (Earth's Mantle Core): Deep obsidian-crimson subterranean abyss -> molten amber glow
      skyGradient.addColorStop(0, '#160509');
      skyGradient.addColorStop(0.38, '#4a0e14');
      skyGradient.addColorStop(0.72, '#9a2414');
      skyGradient.addColorStop(1, '#f97316');
    } else if (stageIndex === 5) {
      // Stage 5 (Bismuth's Volcanic Forge): Smoky foundry plum-obsidian -> roaring furnace gold
      skyGradient.addColorStop(0, '#1c090b');
      skyGradient.addColorStop(0.38, '#5c1c12');
      skyGradient.addColorStop(0.72, '#c2410c');
      skyGradient.addColorStop(1, '#fde047');
    } else if (stageIndex === 6) {
      // Stage 6 (The Frozen North): Crisp arctic twilight -> turquoise aurora -> frost cyan
      skyGradient.addColorStop(0, '#071c33');
      skyGradient.addColorStop(0.35, '#0e4866');
      skyGradient.addColorStop(0.70, '#1fb8a6');
      skyGradient.addColorStop(1, '#d6f5ff');
    } else if (stageIndex === 7) {
      // Stage 7 (Pink Diamond's Space Zoo): Velvet cosmos -> opulent rose-magenta -> blush pink
      skyGradient.addColorStop(0, '#120521');
      skyGradient.addColorStop(0.35, '#4c1149');
      skyGradient.addColorStop(0.68, '#c0266e');
      skyGradient.addColorStop(1, '#fbcfe8');
    } else if (stageIndex === 8) {
      // Stage 8 (Homeworld Abduction Shore & Hand Ship): Stormy Homeworld emerald-teal sci-fi dusk
      skyGradient.addColorStop(0, '#071b24');
      skyGradient.addColorStop(0.36, '#0d3d47');
      skyGradient.addColorStop(0.70, '#117a6b');
      skyGradient.addColorStop(1, '#7ce8cf');
    } else if (stageIndex === 9) {
      // Stage 9 (Homeworld Trial Chamber & Palace): Regal judicial blue-teal -> pastel violet-jade mist
      skyGradient.addColorStop(0, '#0b1838');
      skyGradient.addColorStop(0.38, '#17375e');
      skyGradient.addColorStop(0.72, '#246673');
      skyGradient.addColorStop(1, '#a7f3d0');
    } else {
      // Stage 10 (White Diamond's Citadel): Monumental pearl-lavender -> radiant silver-white starlight
      skyGradient.addColorStop(0, '#1e2040');
      skyGradient.addColorStop(0.30, '#4f4c7a');
      skyGradient.addColorStop(0.62, '#d8dcf2');
      skyGradient.addColorStop(0.86, '#f8fafc');
      skyGradient.addColorStop(1, '#fef9c3');
    }
    this._gradientCache[key] = skyGradient;
    return skyGradient;
  }

  getGroundGradient(ctx, stageIndex, isPractice = false) {
    if (!this._groundGradCache) this._groundGradCache = {};
    const key = (stageIndex === 0 || isPractice) ? 'practice_0' : `stage_${stageIndex}`;
    if (this._groundGradCache[key]) return this._groundGradCache[key];

    const g = ctx.createLinearGradient(0, this.groundY, 0, this.height + 240);
    if (stageIndex === 0 || isPractice) {
      g.addColorStop(0, '#e2e8f0');
      g.addColorStop(0.25, '#94a3b8');
      g.addColorStop(1, '#334155');
    } else if (stageIndex === 1) {
      g.addColorStop(0, '#f6c278');
      g.addColorStop(0.35, '#d9914b');
      g.addColorStop(1, '#8c4c24');
    } else if (stageIndex === 2) {
      g.addColorStop(0, '#27306b');
      g.addColorStop(0.4, '#151c47');
      g.addColorStop(1, '#080c24');
    } else if (stageIndex === 3) {
      g.addColorStop(0, '#7c3a3a');
      g.addColorStop(0.35, '#4a2138');
      g.addColorStop(1, '#1e0d24');
    } else if (stageIndex === 4) {
      g.addColorStop(0, '#2e252a');
      g.addColorStop(0.4, '#1c1519');
      g.addColorStop(1, '#0c080a');
    } else if (stageIndex === 5) {
      g.addColorStop(0, '#451a12');
      g.addColorStop(0.35, '#29100c');
      g.addColorStop(1, '#120706');
    } else if (stageIndex === 6) {
      g.addColorStop(0, '#38bdf8');
      g.addColorStop(0.3, '#0284c7');
      g.addColorStop(1, '#0c4a6e');
    } else if (stageIndex === 7) {
      g.addColorStop(0, '#9d245d');
      g.addColorStop(0.38, '#5e1138');
      g.addColorStop(1, '#260618');
    } else if (stageIndex === 8) {
      g.addColorStop(0, '#0f3d3e');
      g.addColorStop(0.38, '#08252b');
      g.addColorStop(1, '#031217');
    } else if (stageIndex === 9) {
      g.addColorStop(0, '#115e59');
      g.addColorStop(0.38, '#08333a');
      g.addColorStop(1, '#041c24');
    } else {
      g.addColorStop(0, '#f8fafc');
      g.addColorStop(0.32, '#e2e8f0');
      g.addColorStop(1, '#94a3b8');
    }
    this._groundGradCache[key] = g;
    return g;
  }

  // Helper: Draw concentric flat-alpha cel glow halo (zero blur filters, zero per-frame gradient alloc)
  drawCelHalo(ctx, x, y, radius, color, alpha = 0.25) {
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha * 0.45;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = alpha * 0.75;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Shared global cache for studio-painted Steven Universe stage backdrops (window.STAGE_BACKDROP_ART)
  // Preloaded eagerly so Select Arena thumbnails, cutscenes, and stage transitions never flash old procedural maps.
  static preloadAllBackdrops() {
    if (typeof window === 'undefined' || typeof Image === 'undefined' || !window.STAGE_BACKDROP_ART) return;
    if (!EnvironmentRenderer._globalBackdropCache) EnvironmentRenderer._globalBackdropCache = {};
    const cache = EnvironmentRenderer._globalBackdropCache;
    const keys = Object.keys(window.STAGE_BACKDROP_ART);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (!cache[k] && window.STAGE_BACKDROP_ART[k]) {
        const img = new Image();
        img.src = window.STAGE_BACKDROP_ART[k];
        cache[k] = img;
      }
    }
  }

  getStageBackdropImg(effStage) {
    if (typeof window === 'undefined' || !window.STAGE_BACKDROP_ART || !window.STAGE_BACKDROP_MAP) return null;
    const key = window.STAGE_BACKDROP_MAP[String(effStage)] || window.STAGE_BACKDROP_MAP['0'];
    if (!key || !window.STAGE_BACKDROP_ART[key]) return null;
    if (!EnvironmentRenderer._globalBackdropCache) EnvironmentRenderer._globalBackdropCache = {};
    const cache = EnvironmentRenderer._globalBackdropCache;
    let img = cache[key];
    if (!img && typeof Image !== 'undefined') {
      img = new Image();
      img.src = window.STAGE_BACKDROP_ART[key];
      cache[key] = img;
    }
    return (img && img.complete && img.naturalWidth > 0) ? img : null;
  }

  getRawBackdropImg(effStage) {
    if (typeof window === 'undefined' || !window.STAGE_BACKDROP_ART || !window.STAGE_BACKDROP_MAP) return null;
    const key = window.STAGE_BACKDROP_MAP[String(effStage)] || window.STAGE_BACKDROP_MAP['0'];
    if (!key || !window.STAGE_BACKDROP_ART[key]) return null;
    if (!EnvironmentRenderer._globalBackdropCache) EnvironmentRenderer.preloadAllBackdrops();
    return (EnvironmentRenderer._globalBackdropCache && EnvironmentRenderer._globalBackdropCache[key]) || null;
  }

  // Draw Screen-Space Parallax Background (Studio Steven Universe Painting or Procedural Fallback)
  drawBackground(ctx, stageIndex, cameraX = 0, isPractice = false) {
    ctx.save();
    const effStage = isPractice ? 0 : stageIndex;
    const paintedImg = this.getStageBackdropImg(effStage);
    if (paintedImg) {
      // Single GPU-cached drawImage with gentle horizontal parallax -> official-show art + locked 60 FPS!
      const overW = Math.round(this.canvasWidth * 1.16);
      const maxShift = Math.max(1, overW - this.canvasWidth);
      const panRatio = Math.max(0, Math.min(1, (cameraX || 0) / 1400));
      const drawX = -Math.round(panRatio * maxShift);
      ctx.drawImage(paintedImg, drawX, 0, overW, this.height);
      // Subtle atmospheric ground-horizon readability tint so sprites & projectiles pop cleanly
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.fillRect(0, 0, this.canvasWidth, this.height);
      ctx.restore();
      return;
    }

    const skyGradient = this.getSkyGradient(ctx, stageIndex, isPractice);
    ctx.fillStyle = skyGradient;
    ctx.fillRect(0, 0, this.canvasWidth, this.height);

    // Parallax Twinkling 4-Point Cartoon Stars (scaled by Graphics Quality tier)
    const starStep = this.quality === 'low' ? 3 : (this.quality === 'medium' ? 2 : 1);
    const showBrightStars = (effStage === 2 || effStage === 7 || effStage === 8 || effStage === 10 || effStage === 0);
    ctx.fillStyle = effStage === 1 ? '#fef9c3' : '#ffffff';
    for (let i = 0; i < this.stars.length; i += starStep) {
      const s = this.stars[i];
      if (!showBrightStars && s.y > this.groundY * 0.55) continue;
      const sx = ((s.x - cameraX * 0.08) % this.canvasWidth + this.canvasWidth) % this.canvasWidth;
      const alpha = (showBrightStars ? 0.45 : 0.25) + 0.50 * Math.sin(s.twinkle);
      ctx.globalAlpha = alpha > 0.1 ? alpha : 0.1;
      const r = s.radius;
      if (r > 2.2) {
        // 4-point Steven Universe twinkle star
        ctx.beginPath();
        ctx.moveTo(sx, s.y - r * 1.9);
        ctx.lineTo(sx + r * 0.55, s.y - r * 0.55);
        ctx.lineTo(sx + r * 1.9, s.y);
        ctx.lineTo(sx + r * 0.55, s.y + r * 0.55);
        ctx.lineTo(sx, s.y + r * 1.9);
        ctx.lineTo(sx - r * 0.55, s.y + r * 0.55);
        ctx.lineTo(sx - r * 1.9, s.y);
        ctx.lineTo(sx - r * 0.55, s.y - r * 0.55);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(sx - r, s.y - r, r * 1.8, r * 1.8);
      }
    }
    ctx.globalAlpha = 1.0;

    // Parallax Drifting Sculpted Cel Clouds (skipped in subterranean Stage 4/5)
    if (effStage !== 4 && effStage !== 5) {
      for (let ci = 0; ci < this.clouds.length; ci++) {
        if (this.quality === 'low' && ci % 2 === 1) continue;
        const c = this.clouds[ci];
        const span = this.canvasWidth + 280;
        const cx = ((c.x - cameraX * 0.16) % span + span) % span - 140;
        this.drawCloud(ctx, cx, c.y, c.scale, effStage);
      }
    }

    const bgOffset = cameraX * 0.30;
    const farOffset = cameraX * 0.14;
    const anim = this.animTime || 0;

    if (effStage === 0) {
      // ======================================================================
      // STAGE 0 (PRACTICE / SKY ARENA): Pastel-to-Twilight Floating Marble Colosseum
      // ======================================================================
      ctx.save();
      // Warm pastel horizon sun & cel halo
      const sunX = this.canvasWidth * 0.52 - farOffset * 0.25;
      const sunY = this.groundY - 145;
      this.drawCelHalo(ctx, sunX, sunY, 180, '#fde68a', 0.24);
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
      ctx.fill();

      // Distant floating skyward marble ruins (far parallax)
      const farIsles = [160, 560, 1020, 1480];
      for (let i = 0; i < farIsles.length; i++) {
        const ix = farIsles[i] - farOffset;
        const bob = Math.sin(anim * 0.8 + i * 1.7) * 6;
        const iy = this.groundY - 230 - (i % 2) * 35 + bob;
        // Floating tapered rock underside
        ctx.fillStyle = '#6d5196';
        ctx.beginPath();
        ctx.moveTo(ix - 56, iy);
        ctx.lineTo(ix + 56, iy);
        ctx.lineTo(ix + 24, iy + 36);
        ctx.lineTo(ix - 12, iy + 52);
        ctx.lineTo(ix - 36, iy + 28);
        ctx.closePath();
        ctx.fill();
        // Lit cream top cap
        ctx.fillStyle = '#e9d5ff';
        ctx.fillRect(ix - 58, iy - 6, 116, 8);
        // Tiny classical broken columns on floating island
        ctx.fillStyle = '#f3e8ff';
        ctx.fillRect(ix - 32, iy - 52, 12, 46);
        ctx.fillRect(ix + 18, iy - 38, 12, 32);
      }

      // Midground classical Steven Universe fluted stone arches & Rose Rebellion banners
      const archXs = [240, 720, 1240, 1740];
      for (let i = 0; i < archXs.length; i++) {
        const ax = archXs[i];
        const x = ax - bgOffset * 0.72;
        const bobY = Math.sin(anim * 0.9 + ax * 0.01) * 4;
        const topY = this.groundY - 228 + bobY;

        // Arch body (2-tone pastel marble + ink stroke)
        ctx.fillStyle = '#c4b5fd';
        ctx.strokeStyle = '#312e81';
        ctx.lineWidth = 2;
        ctx.fillRect(x - 66, topY, 20, this.groundY - topY);
        ctx.strokeRect(x - 66, topY, 20, this.groundY - topY);
        ctx.fillRect(x + 46, topY, 20, this.groundY - topY);
        ctx.strokeRect(x + 46, topY, 20, this.groundY - topY);

        // Lit left bevel on fluted columns
        ctx.fillStyle = '#f5f3ff';
        ctx.fillRect(x - 64, topY + 2, 7, this.groundY - topY - 4);
        ctx.fillRect(x + 48, topY + 2, 7, this.groundY - topY - 4);

        // Capitals
        ctx.fillStyle = '#fde68a';
        ctx.fillRect(x - 72, topY - 8, 32, 10);
        ctx.strokeRect(x - 72, topY - 8, 32, 10);
        ctx.fillRect(x + 40, topY - 8, 32, 10);
        ctx.strokeRect(x + 40, topY - 8, 32, 10);

        // Clean stone arch spanning pillars
        ctx.strokeStyle = '#e9d5ff';
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.arc(x, topY - 4, 56, Math.PI, 0);
        ctx.stroke();
        ctx.strokeStyle = '#312e81';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, topY - 4, 62, Math.PI, 0);
        ctx.stroke();

        // Fluttering Rose Quartz Pink Banner Pennant
        const wave = Math.sin(anim * 2.5 + ax) * 7;
        ctx.fillStyle = '#f472b6';
        ctx.strokeStyle = '#831843';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - 18, topY - 2);
        ctx.lineTo(x + 18, topY - 2);
        ctx.quadraticCurveTo(x + 15 + wave, topY + 62, x + 10 + wave * 1.3, topY + 104);
        ctx.lineTo(x + wave * 0.7, topY + 86);
        ctx.lineTo(x - 10 + wave * 1.1, topY + 104);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Gold diamond star emblem on banner
        ctx.fillStyle = '#fef08a';
        this.drawDiamondInsignia(ctx, x + wave * 0.3, topY + 40, 8);
      }

      // Rolling pastel cloud sea hugging the horizon
      ctx.fillStyle = '#fbcfe8';
      ctx.globalAlpha = 0.35;
      for (let cx = -80; cx < this.canvasWidth + 180; cx += 130) {
        const bx = cx - (farOffset % 130);
        ctx.beginPath();
        ctx.arc(bx, this.groundY - 4, 72, Math.PI, 0);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Drifting white-pink rose petals
      for (let p = 0; p < 12; p++) {
        const px = ((p * 127 + anim * 38) % (this.canvasWidth + 40)) - 20;
        const py = 90 + ((p * 61 + anim * 22) % (this.groundY - 120)) + Math.sin(anim * 2.4 + p) * 10;
        ctx.fillStyle = p % 2 === 0 ? '#fbcfe8' : '#ffffff';
        ctx.beginPath();
        ctx.ellipse(px, py, 5, 2.5, anim + p, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (effStage === 1) {
      // ======================================================================
      // STAGE 1 (BEACH CITY & CRYSTAL TEMPLE): Iconic Steven Universe Sunset
      // ======================================================================
      ctx.save();
      // Large warm peach-gold sunset disc + layered cel halo
      const sunX = 740 - farOffset * 0.45;
      const sunY = this.groundY - 142;
      this.drawCelHalo(ctx, sunX, sunY, 175, '#fb923c', 0.30);
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(sunX, sunY, 42, 0, Math.PI * 2);
      ctx.fill();

      // Distant soft lavender-rose coastal headland
      ctx.fillStyle = '#7e3068';
      ctx.beginPath();
      ctx.moveTo(0, this.groundY - 58);
      ctx.quadraticCurveTo(220 - farOffset * 0.5, this.groundY - 125, 480 - farOffset * 0.5, this.groundY - 62);
      ctx.lineTo(480 - farOffset * 0.5, this.groundY);
      ctx.lineTo(0, this.groundY);
      ctx.closePath();
      ctx.fill();

      // Cel-shaded Sunset Ocean Band + Shimmering Sun Path & Gentle Waves
      const seaY = this.groundY - 66;
      ctx.fillStyle = '#9d2a6b';
      ctx.fillRect(0, seaY, this.canvasWidth, 24);
      ctx.fillStyle = '#6d2875';
      ctx.fillRect(0, seaY + 24, this.canvasWidth, 22);
      ctx.fillStyle = '#3b2066';
      ctx.fillRect(0, seaY + 46, this.canvasWidth, 22);
      // Warm peach horizon sheen
      ctx.fillStyle = '#fde68a';
      ctx.globalAlpha = 0.65;
      for (let r = 0; r < 5; r++) {
        const rw = 104 - r * 14 + Math.sin(anim * 2.1 + r) * 8;
        ctx.fillRect(sunX - rw * 0.5, seaY + 5 + r * 10, rw, 3.5);
      }
      // Subtle cel ocean wave crests
      ctx.fillStyle = '#fbcfe8';
      ctx.globalAlpha = 0.38;
      for (let wx = 40; wx < this.canvasWidth; wx += 140) {
        const ox = ((wx - farOffset * 0.8) % (this.canvasWidth + 140) + (this.canvasWidth + 140)) % (this.canvasWidth + 140) - 60;
        const wy = seaY + 18 + (wx % 3) * 14 + Math.sin(anim * 1.8 + wx) * 2;
        ctx.fillRect(ox, wy, 48, 2.5);
      }
      ctx.globalAlpha = 1;

      // Iconic Crystal Temple Goddess Statue Cliff Bluff
      const tx = 1080 - bgOffset;
      // Warm sunset cliff silhouette + lit rim
      ctx.fillStyle = '#4a1d5c';
      ctx.strokeStyle = '#1e0b2e';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(tx - 245, this.groundY);
      ctx.lineTo(tx - 160, this.groundY - 218);
      ctx.lineTo(tx - 58, this.groundY - 248);
      ctx.lineTo(tx + 128, this.groundY - 236);
      ctx.lineTo(tx + 244, this.groundY - 128);
      ctx.lineTo(tx + 315, this.groundY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Sunlit coral cliff rim highlight (left side facing sunset)
      ctx.fillStyle = '#7e3078';
      ctx.beginPath();
      ctx.moveTo(tx - 242, this.groundY);
      ctx.lineTo(tx - 158, this.groundY - 216);
      ctx.lineTo(tx - 126, this.groundY - 212);
      ctx.lineTo(tx - 196, this.groundY);
      ctx.closePath();
      ctx.fill();

      // Lush grassy green hill cap atop the Temple cliff
      ctx.fillStyle = '#2d7a4d';
      ctx.strokeStyle = '#14452b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tx - 162, this.groundY - 216);
      ctx.quadraticCurveTo(tx - 12, this.groundY - 262, tx + 132, this.groundY - 234);
      ctx.lineTo(tx + 122, this.groundY - 214);
      ctx.quadraticCurveTo(tx - 10, this.groundY - 232, tx - 148, this.groundY - 200);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Carved Obsidian Crystal Temple Goddess Statue (billowing curls, serene face, arms)
      ctx.fillStyle = '#5a2b78';
      ctx.strokeStyle = '#240c38';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(tx - 60, this.groundY - 188, 36, 0, Math.PI * 2);
      ctx.arc(tx + 60, this.groundY - 188, 36, 0, Math.PI * 2);
      ctx.arc(tx, this.groundY - 224, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Sculpted Goddess head & serene face
      ctx.fillStyle = '#6c348d';
      ctx.beginPath();
      ctx.ellipse(tx, this.groundY - 186, 42, 46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Sunset rim highlight on left cheek
      ctx.fillStyle = '#a8559e';
      ctx.beginPath();
      ctx.ellipse(tx - 14, this.groundY - 188, 16, 32, 0.1, 0, Math.PI * 2);
      ctx.fill();
      // Serene closed eyes & Rose forehead gem
      ctx.strokeStyle = '#fbcfe8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tx - 15, this.groundY - 184, 8, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.moveTo(tx + 7, this.groundY - 184);
      ctx.arc(tx + 15, this.groundY - 184, 8, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = '#f472b6';
      this.drawDiamondInsignia(ctx, tx, this.groundY - 205, 8);

      // Outstretched stone forearms framing Steven's Beach House
      ctx.fillStyle = '#5a2b78';
      ctx.strokeStyle = '#240c38';
      ctx.beginPath();
      ctx.moveTo(tx - 144, this.groundY - 108);
      ctx.lineTo(tx - 64, this.groundY - 142);
      ctx.lineTo(tx - 58, this.groundY - 96);
      ctx.lineTo(tx - 126, this.groundY - 80);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(tx + 144, this.groundY - 108);
      ctx.lineTo(tx + 64, this.groundY - 142);
      ctx.lineTo(tx + 58, this.groundY - 96);
      ctx.lineTo(tx + 126, this.groundY - 80);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Steven's Wooden Beach House with Warm Glowing Windows & Deck!
      ctx.fillStyle = '#854d27';
      ctx.strokeStyle = '#1e0f07';
      ctx.lineWidth = 2.2;
      ctx.fillRect(tx - 56, this.groundY - 94, 112, 56);
      ctx.strokeRect(tx - 56, this.groundY - 94, 112, 56);
      // Warm cream stucco/timber interior wall
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(tx - 50, this.groundY - 88, 100, 44);
      // Iconic pitched cedar roof with crisp cel overhang
      ctx.fillStyle = '#b4532a';
      ctx.beginPath();
      ctx.moveTo(tx - 66, this.groundY - 88);
      ctx.lineTo(tx, this.groundY - 130);
      ctx.lineTo(tx + 66, this.groundY - 88);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Roof highlight slope
      ctx.fillStyle = '#ea8a54';
      ctx.beginPath();
      ctx.moveTo(tx - 60, this.groundY - 90);
      ctx.lineTo(tx, this.groundY - 126);
      ctx.lineTo(tx - 12, this.groundY - 90);
      ctx.closePath();
      ctx.fill();
      // Warm glowing yellow Beach House windows + screen door
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.8;
      ctx.fillRect(tx - 38, this.groundY - 80, 22, 24);
      ctx.strokeRect(tx - 38, this.groundY - 80, 22, 24);
      ctx.fillRect(tx + 16, this.groundY - 80, 22, 24);
      ctx.strokeRect(tx + 16, this.groundY - 80, 22, 24);
      // Window mullions
      ctx.beginPath();
      ctx.moveTo(tx - 27, this.groundY - 80); ctx.lineTo(tx - 27, this.groundY - 56);
      ctx.moveTo(tx - 38, this.groundY - 68); ctx.lineTo(tx - 16, this.groundY - 68);
      ctx.moveTo(tx + 27, this.groundY - 80); ctx.lineTo(tx + 27, this.groundY - 56);
      ctx.moveTo(tx + 16, this.groundY - 68); ctx.lineTo(tx + 38, this.groundY - 68);
      ctx.stroke();
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(tx - 9, this.groundY - 78, 18, 32);
      ctx.strokeRect(tx - 9, this.groundY - 78, 18, 32);
      // Wooden porch deck & support posts
      ctx.fillStyle = '#78350f';
      ctx.fillRect(tx - 64, this.groundY - 46, 128, 7);
      ctx.strokeRect(tx - 64, this.groundY - 46, 128, 7);
      ctx.fillRect(tx - 54, this.groundY - 39, 8, 39);
      ctx.fillRect(tx + 46, this.groundY - 39, 8, 39);

      // Beach City Headland & Red-White Striped Lighthouse + Rotating Light Cone
      const lx = 380 - bgOffset;
      ctx.fillStyle = '#4c2063';
      ctx.strokeStyle = '#1e0b2e';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(lx - 86, this.groundY);
      ctx.quadraticCurveTo(lx, this.groundY - 104, lx + 92, this.groundY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Grassy headland cap
      ctx.fillStyle = '#2d7a4d';
      ctx.beginPath();
      ctx.moveTo(lx - 52, this.groundY - 38);
      ctx.quadraticCurveTo(lx, this.groundY - 84, lx + 56, this.groundY - 38);
      ctx.quadraticCurveTo(lx, this.groundY - 58, lx - 52, this.groundY - 38);
      ctx.fill();

      // Lighthouse tower
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx - 15, this.groundY - 68);
      ctx.lineTo(lx - 10, this.groundY - 160);
      ctx.lineTo(lx + 10, this.groundY - 160);
      ctx.lineTo(lx + 15, this.groundY - 68);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e11d48';
      ctx.fillRect(lx - 12, this.groundY - 138, 24, 15);
      ctx.fillRect(lx - 13, this.groundY - 104, 26, 15);
      ctx.fillStyle = '#be123c';
      ctx.beginPath();
      ctx.arc(lx, this.groundY - 164, 13, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(lx - 8, this.groundY - 165, 16, 9);
      ctx.strokeRect(lx - 8, this.groundY - 165, 16, 9);
      // Sweeping cel-alpha light cone (zero gradient allocation!)
      const beamAngle = Math.sin(anim * 0.9) * 0.30;
      ctx.save();
      ctx.translate(lx, this.groundY - 160);
      ctx.rotate(beamAngle);
      ctx.fillStyle = 'rgba(254, 249, 195, 0.20)';
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(310, -54);
      ctx.lineTo(310, 54);
      ctx.lineTo(0, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Funland Ferris Wheel on the distant boardwalk
      const fx = 1780 - bgOffset;
      const fy = this.groundY - 132;
      const fr = 84;
      ctx.strokeStyle = '#fbcfe8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(fx - 46, this.groundY); ctx.lineTo(fx, fy); ctx.lineTo(fx + 46, this.groundY);
      ctx.stroke();
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(fx, fy, fr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(fx, fy, fr * 0.66, 0, Math.PI * 2);
      ctx.stroke();
      const rot = anim * 0.25;
      for (let g = 0; g < 10; g++) {
        const a = rot + (g * Math.PI * 2) / 10;
        const gx = fx + Math.cos(a) * fr;
        const gy = fy + Math.sin(a) * fr;
        ctx.strokeStyle = 'rgba(251, 207, 232, 0.42)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(fx, fy); ctx.lineTo(gx, gy);
        ctx.stroke();
        ctx.fillStyle = g % 2 === 0 ? '#fde047' : '#f472b6';
        ctx.strokeStyle = '#4c1d6e';
        ctx.lineWidth = 1.5;
        ctx.fillRect(gx - 5, gy - 2, 10, 9);
        ctx.strokeRect(gx - 5, gy - 2, 10, 9);
      }
      ctx.restore();
    } else if (effStage === 2) {
      // ======================================================================
      // STAGE 2 (GALAXY WARP & ANCIENT SPIRE): Starlit Cyan Crystal Spires & Warp Streams
      // ======================================================================
      ctx.save();
      // Cosmic nebula cloud glow (flat cel halos)
      this.drawCelHalo(ctx, this.canvasWidth * 0.35, 165, 240, '#38bdf8', 0.16);
      this.drawCelHalo(ctx, this.canvasWidth * 0.72, 140, 210, '#a78bfa', 0.14);

      // Crescent moon with soft halo
      const moonX = 240 - farOffset * 0.3;
      const moonY = 105;
      this.drawCelHalo(ctx, moonX, moonY, 68, '#bae6fd', 0.22);
      ctx.fillStyle = '#f0f9ff';
      ctx.beginPath();
      ctx.arc(moonX, moonY, 26, 0, Math.PI * 2);
      ctx.fill();

      // Fractured floating Galaxy Warp arches (far parallax)
      for (const fx of [180, 660, 1180, 1720]) {
        const x = fx - farOffset;
        const fy = Math.sin(anim * 0.8 + fx) * 6;
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.32)';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(x, this.groundY - 120 + fy, 74, Math.PI * 1.12, -0.12 * Math.PI);
        ctx.stroke();
      }

      // Towering Faceted Cyan Galaxy Warp Crystal Spires & Shimmering Warp-Stream Pillars
      const spireXs = [320, 860, 1440, 2040];
      for (let i = 0; i < spireXs.length; i++) {
        const sx = spireXs[i];
        const x = sx - bgOffset;
        const floatY = Math.sin(anim * 1.05 + sx * 0.01) * 7;
        const topY = this.groundY - 285 + floatY;

        // Rising cyan warp-stream pillar behind spire
        ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
        ctx.fillRect(x - 16, 0, 32, this.groundY);
        ctx.fillStyle = 'rgba(186, 230, 253, 0.22)';
        ctx.fillRect(x - 5, 0, 10, this.groundY);

        // Faceted 2-tone cel crystal obelisk
        ctx.fillStyle = '#1e3a8a';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(x - 34, this.groundY - 46 + floatY);
        ctx.lineTo(x - 24, topY + 46);
        ctx.lineTo(x, topY);
        ctx.lineTo(x + 24, topY + 46);
        ctx.lineTo(x + 34, this.groundY - 46 + floatY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Lit cyan-ice left crystal facet
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(x - 32, this.groundY - 48 + floatY);
        ctx.lineTo(x - 22, topY + 46);
        ctx.lineTo(x, topY + 3);
        ctx.lineTo(x - 2, this.groundY - 48 + floatY);
        ctx.closePath();
        ctx.fill();

        // Bright specular ridge
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.moveTo(x - 8, topY + 42);
        ctx.lineTo(x, topY + 5);
        ctx.lineTo(x + 3, topY + 42);
        ctx.closePath();
        ctx.fill();

        // Cascading Sea Spire waterfall ribbon
        ctx.fillStyle = 'rgba(125, 211, 252, 0.42)';
        ctx.fillRect(x - 8, this.groundY - 175 + floatY, 16, 175 - floatY);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
        const dropY = ((anim * 95 + sx) % 150);
        ctx.fillRect(x - 4, this.groundY - 170 + dropY, 3, 22);
        ctx.fillRect(x + 2, this.groundY - 170 + ((dropY + 75) % 150), 2.5, 18);

        // Orbiting gold-cyan warp ring
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(x, topY + 62, 46, 11, -0.14, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    } else if (effStage === 3) {
      // ======================================================================
      // STAGE 3 (PRIME KINDERGARTEN CANYON): Burnt-Sienna/Violet Cliffs, Exit Holes & Injectors
      // ======================================================================
      ctx.save();
      // Distant striated burnt-sienna mesa silhouette
      ctx.fillStyle = '#5c2640';
      ctx.beginPath();
      ctx.moveTo(-120, this.groundY);
      ctx.lineTo(-120, this.groundY - 290);
      for (let mx = -60; mx < 2700; mx += 220) {
        const px = mx - farOffset * 0.65;
        const h = 250 + Math.sin(mx * 0.012) * 48;
        ctx.lineTo(px, this.groundY - h);
      }
      ctx.lineTo(this.canvasWidth + 200, this.groundY);
      ctx.closePath();
      ctx.fill();

      // Main Sheer Striated Canyon Wall (with crisp cel strata bands)
      ctx.fillStyle = '#3b1544';
      ctx.strokeStyle = '#18061f';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-200, this.groundY);
      ctx.lineTo(-200, this.groundY - 245);
      for (let cx = -120; cx < 2800; cx += 180) {
        const px = cx - farOffset;
        const h = 215 + Math.sin(cx * 0.016) * 38;
        ctx.lineTo(px, this.groundY - h);
      }
      ctx.lineTo(this.canvasWidth + 200, this.groundY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Horizontal sedimentary canyon rock strata bands
      ctx.fillStyle = 'rgba(180, 83, 66, 0.28)';
      ctx.fillRect(0, this.groundY - 190, this.canvasWidth, 16);
      ctx.fillRect(0, this.groundY - 130, this.canvasWidth, 22);
      ctx.fillRect(0, this.groundY - 68, this.canvasWidth, 14);

      // Iconic Human-Shaped Kindergarten Gem Exit Holes carved into the cliff!
      for (let hx = 110; hx < 2520; hx += 155) {
        const x = hx - farOffset;
        if (x < -40 || x > this.canvasWidth + 40) continue;
        const hy = this.groundY - 66 - ((hx * 37) % 122);
        // Dark hollow interior
        ctx.fillStyle = '#11041a';
        ctx.beginPath();
        ctx.arc(x, hy - 19, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(x - 10, hy - 11, 20, 22);
        ctx.fillRect(x - 17, hy - 10, 34, 6);
        ctx.fillRect(x - 9, hy + 11, 6.5, 14);
        ctx.fillRect(x + 2.5, hy + 11, 6.5, 14);
        // Rim highlight edge on rock lip
        ctx.strokeStyle = '#c084fc';
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(x - 10, hy - 11, 20, 22);
        ctx.globalAlpha = 1;
      }

      // Iconic Towering Kindergarten Injector Silhouettes (cel-shaded)
      const drillXs = [310, 790, 1290, 1780, 2240];
      for (let i = 0; i < drillXs.length; i++) {
        const drillX = drillXs[i];
        const dx = drillX - bgOffset;
        if (dx < -90 || dx > this.canvasWidth + 90) continue;

        // Jointed metallic tripod legs with dark ink outline
        ctx.strokeStyle = '#140821';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(dx - 16, this.groundY - 125); ctx.lineTo(dx - 56, this.groundY - 62); ctx.lineTo(dx - 44, this.groundY);
        ctx.moveTo(dx + 16, this.groundY - 125); ctx.lineTo(dx + 56, this.groundY - 62); ctx.lineTo(dx + 44, this.groundY);
        ctx.stroke();
        ctx.strokeStyle = '#6d28d9';
        ctx.lineWidth = 4.5;
        ctx.stroke();

        // Central drill shaft & pointed auger cone
        ctx.fillStyle = '#2e1065';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.fillRect(dx - 10, this.groundY - 135, 20, 135);
        ctx.strokeRect(dx - 10, this.groundY - 135, 20, 135);
        ctx.fillStyle = '#581c87';
        ctx.beginPath();
        ctx.moveTo(dx - 24, this.groundY - 140);
        ctx.lineTo(dx + 24, this.groundY - 140);
        ctx.lineTo(dx, this.groundY - 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Faceted glowing crystal bio-reservoir atop injector
        const glowA = 0.62 + 0.18 * Math.sin(anim * 2.1 + drillX);
        ctx.fillStyle = `rgba(232, 121, 249, ${glowA})`;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(dx, this.groundY - 278);
        ctx.lineTo(dx + 26, this.groundY - 234);
        ctx.lineTo(dx + 22, this.groundY - 148);
        ctx.lineTo(dx - 22, this.groundY - 148);
        ctx.lineTo(dx - 26, this.groundY - 234);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Crisp specular cel facet
        ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
        ctx.beginPath();
        ctx.moveTo(dx, this.groundY - 272);
        ctx.lineTo(dx - 16, this.groundY - 232);
        ctx.lineTo(dx - 13, this.groundY - 152);
        ctx.lineTo(dx - 2, this.groundY - 152);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    } else if (effStage === 4) {
      // ======================================================================
      // STAGE 4 (EARTH'S MANTLE CORE): Subterranean Cavern, Lava Falls & Cluster Bubble
      // ======================================================================
      ctx.save();
      // Colossal Pulsing Cluster Bubble in the Chasm (flat cel concentric halo)
      const clX = 960 - farOffset;
      const clY = this.groundY - 168;
      const clPulse = 1 + Math.sin(anim * 1.8) * 0.03;
      this.drawCelHalo(ctx, clX, clY, 188 * clPulse, '#f472b6', 0.28);
      this.drawCelHalo(ctx, clX, clY, 134 * clPulse, '#fde047', 0.24);
      ctx.strokeStyle = '#fed7aa';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(clX, clY, 128 * clPulse, 0, Math.PI * 2);
      ctx.stroke();

      // Swirling multicolored gem-shard constellations sealed inside the Cluster bubble
      const shardCols = ['#fb7185', '#38bdf8', '#fde047', '#c084fc', '#4ade80'];
      for (let s = 0; s < 14; s++) {
        const ang = anim * 0.35 + (s * Math.PI * 2) / 14;
        const rad = 32 + (s % 4) * 22;
        ctx.fillStyle = shardCols[s % shardCols.length];
        ctx.globalAlpha = 0.65;
        this.drawDiamondInsignia(ctx, clX + Math.cos(ang) * rad, clY + Math.sin(ang) * rad, 5 + (s % 3) * 2);
      }
      ctx.globalAlpha = 1;

      // Subterranean basalt cavern ceiling stalactites with cel ink edge
      ctx.fillStyle = '#24080c';
      ctx.strokeStyle = '#0c0305';
      ctx.lineWidth = 2;
      for (let sx = 60; sx < 2600; sx += 155) {
        const x = sx - bgOffset;
        if (x < -50 || x > this.canvasWidth + 50) continue;
        const len = 76 + ((sx * 17) % 84);
        ctx.beginPath();
        ctx.moveTo(x - 36, 0); ctx.lineTo(x + 36, 0); ctx.lineTo(x, len);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Geothermal Magma Spires & Pouring Lava Columns
      for (const gx of [430, 1120, 1780, 2320]) {
        const x = gx - bgOffset;
        if (x < -70 || x > this.canvasWidth + 70) continue;
        ctx.fillStyle = '#3b0b0e';
        ctx.strokeStyle = '#0f0406';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(x - 58, this.groundY);
        ctx.lineTo(x - 22, this.groundY - 214);
        ctx.lineTo(x + 22, this.groundY - 214);
        ctx.lineTo(x + 58, this.groundY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Glowing lava fissure streak
        ctx.fillStyle = '#f97316';
        ctx.fillRect(x - 6, this.groundY - 204, 12, 204);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(x - 2, this.groundY - 204, 4, 204);
      }
      ctx.restore();
    } else if (effStage === 5) {
      // ======================================================================
      // STAGE 5 (BISMUTH'S VOLCANIC FORGE): Obsidian Cavern, Lava Rivers, Chains & Anvils
      // ======================================================================
      ctx.save();
      // Distant volcanic cavern pillars
      ctx.fillStyle = '#2b0c09';
      for (let px = 120; px < 2600; px += 280) {
        const x = px - farOffset;
        ctx.fillRect(x - 30, 0, 60, this.groundY);
      }

      // Vaulted Obsidian Forge Smelter Arches, Molten Gold Lava Falls & Swaying Chains
      for (const fx of [420, 1080, 1740, 2320]) {
        const x = fx - bgOffset;
        if (x < -120 || x > this.canvasWidth + 120) continue;
        // Heavy vaulted obsidian masonry arch
        ctx.fillStyle = '#38120c';
        ctx.strokeStyle = '#0f0504';
        ctx.lineWidth = 2.4;
        ctx.fillRect(x - 76, this.groundY - 246, 152, 246);
        ctx.strokeRect(x - 76, this.groundY - 246, 152, 246);
        // Stone anvil capital cap
        ctx.fillStyle = '#572016';
        ctx.fillRect(x - 86, this.groundY - 258, 172, 16);
        ctx.strokeRect(x - 86, this.groundY - 258, 172, 16);

        // Blazing circular smelter hearth (zero-alloc flat cel halo)
        const fPulse = 0.72 + 0.22 * Math.sin(anim * 3.6 + fx);
        this.drawCelHalo(ctx, x, this.groundY - 118, 62, '#f97316', fPulse * 0.65);
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(x, this.groundY - 118, 22, 0, Math.PI * 2);
        ctx.fill();

        // Vertical pouring molten-gold lava river cascade
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(x - 11, 0, 22, this.groundY);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(x - 4, 0, 8, this.groundY);

        // Heavy swaying iron forge chains beside smelter
        const sway = Math.sin(anim * 1.4 + fx) * 6;
        ctx.strokeStyle = '#1c1917';
        ctx.lineWidth = 4;
        for (const side of [-54, 54]) {
          ctx.beginPath();
          ctx.moveTo(x + side, 0);
          ctx.quadraticCurveTo(x + side + sway, 135, x + side + sway * 1.3, 245);
          ctx.stroke();
          for (let cy = 18; cy < 238; cy += 24) {
            ctx.beginPath();
            ctx.ellipse(x + side + sway * (cy / 245), cy, 4.5, 7.5, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    } else if (effStage === 6) {
      // ======================================================================
      // STAGE 6 (THE FROZEN NORTH): Turquoise Aurora, Faceted Glacial Spires & Snowdrifts
      // ======================================================================
      ctx.save();
      // Multi-ribbon luminous Aurora Borealis curtains
      const ribbons = [
        { y: 76, col: 'rgba(45, 212, 191, 0.30)', phase: 0 },
        { y: 112, col: 'rgba(56, 189, 248, 0.24)', phase: 1.8 },
        { y: 52, col: 'rgba(192, 132, 252, 0.18)', phase: 3.4 }
      ];
      for (let i = 0; i < ribbons.length; i++) {
        const r = ribbons[i];
        const w1 = Math.sin(anim * 1.1 + r.phase) * 24;
        const w2 = Math.cos(anim * 0.9 + r.phase) * 22;
        ctx.fillStyle = r.col;
        ctx.beginPath();
        ctx.moveTo(0, r.y);
        ctx.bezierCurveTo(this.canvasWidth * 0.33, r.y - 36 + w1, this.canvasWidth * 0.66, r.y + 40 + w2, this.canvasWidth, r.y - 12);
        ctx.lineTo(this.canvasWidth, r.y + 68);
        ctx.bezierCurveTo(this.canvasWidth * 0.66, r.y + 92 + w2, this.canvasWidth * 0.33, r.y + 20 + w1, 0, r.y + 64);
        ctx.closePath();
        ctx.fill();
      }

      // Far 2-tone cel-shaded glacial mountain range
      const peaks = [220, 660, 1160, 1700, 2240];
      for (let i = 0; i < peaks.length; i++) {
        const x = peaks[i] - farOffset;
        ctx.fillStyle = '#0e4f73';
        ctx.strokeStyle = '#082f49';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - 140, this.groundY);
        ctx.lineTo(x, this.groundY - 268);
        ctx.lineTo(x + 140, this.groundY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Bright sunlit snow-ice facet on right slope
        ctx.fillStyle = '#bae6fd';
        ctx.beginPath();
        ctx.moveTo(x, this.groundY - 266);
        ctx.lineTo(x + 138, this.groundY);
        ctx.lineTo(x + 16, this.groundY);
        ctx.closePath();
        ctx.fill();
      }

      // Closer Faceted Frosted Crystal Cathedral Spires
      const iceXs = [380, 960, 1580, 2140];
      for (let i = 0; i < iceXs.length; i++) {
        const x = iceXs[i] - bgOffset;
        if (x < -70 || x > this.canvasWidth + 70) continue;
        ctx.fillStyle = '#38bdf8';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(x - 36, this.groundY);
        ctx.lineTo(x - 18, this.groundY - 180);
        ctx.lineTo(x, this.groundY - 224);
        ctx.lineTo(x + 18, this.groundY - 170);
        ctx.lineTo(x + 36, this.groundY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Crisp white-ice left cel highlight
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.moveTo(x - 34, this.groundY);
        ctx.lineTo(x - 16, this.groundY - 178);
        ctx.lineTo(x, this.groundY - 220);
        ctx.lineTo(x - 2, this.groundY);
        ctx.closePath();
        ctx.fill();
      }

      // Rolling cel-shaded snowdrifts along base horizon
      ctx.fillStyle = '#e0f2fe';
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-20, this.groundY);
      for (let sx = -20; sx <= this.canvasWidth + 120; sx += 160) {
        const bx = sx - (bgOffset % 160);
        ctx.quadraticCurveTo(bx + 80, this.groundY - 38, bx + 160, this.groundY - 8);
      }
      ctx.lineTo(this.canvasWidth + 40, this.groundY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (effStage === 7) {
      // ======================================================================
      // STAGE 7 (PINK DIAMOND'S ZOO): Ringed Rose Gas Giant, Bio-Domes & Blossom Trees
      // ======================================================================
      ctx.save();
      // Giant Ringed Rose-Gold Gas Giant Planet (2-tone cel shading)
      const plX = 720 - farOffset * 0.45;
      const plY = 148;
      this.drawCelHalo(ctx, plX, plY, 118, '#f472b6', 0.20);
      ctx.fillStyle = '#db2777';
      ctx.strokeStyle = '#4c0519';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(plX, plY, 80, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Lit pastel crescent highlight on planet
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.arc(plX - 18, plY - 16, 52, 0, Math.PI * 2);
      ctx.fill();
      // Planetary ring
      ctx.strokeStyle = '#fdf2f8';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(plX, plY + 4, 146, 22, -0.22, 0, Math.PI * 2);
      ctx.stroke();

      // Gleaming Rose-Quartz Habitat Bio-Domes enclosing Pink Blossom Trees
      for (const zx of [460, 1180, 1920]) {
        const x = zx - bgOffset;
        if (x < -140 || x > this.canvasWidth + 140) continue;
        // Translucent rose-glass dome shell
        ctx.fillStyle = 'rgba(244, 114, 182, 0.22)';
        ctx.strokeStyle = '#fbcfe8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, this.groundY, 116, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Glossy cel arc reflection inside dome
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(x, this.groundY, 102, Math.PI * 1.15, Math.PI * 1.45);
        ctx.stroke();
        // Sculpted pink cherry-blossom sanctuary trees inside dome
        ctx.fillStyle = '#831843';
        ctx.fillRect(x - 36, this.groundY - 54, 8, 54);
        ctx.fillRect(x + 22, this.groundY - 68, 9, 68);
        ctx.fillStyle = '#f9a8d4';
        ctx.strokeStyle = '#831843';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x - 32, this.groundY - 64, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x + 26, this.groundY - 78, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    } else if (effStage === 8) {
      // ======================================================================
      // STAGE 8 (HOMEWORLD ABDUCTION SHORE & HAND SHIP): Emerald Hand Warship & Hex Tech
      // ======================================================================
      ctx.save();
      // Subtle hexagonal Homeworld architectural grid panels in far background
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.14)';
      ctx.lineWidth = 1.5;
      for (let gx = -60; gx < this.canvasWidth + 120; gx += 120) {
        const hx = gx - (farOffset % 120);
        ctx.beginPath();
        ctx.moveTo(hx, this.groundY - 220);
        ctx.lineTo(hx + 60, this.groundY - 160);
        ctx.lineTo(hx + 60, this.groundY - 60);
        ctx.lineTo(hx, this.groundY);
        ctx.stroke();
      }

      // Colossal Emerald Homeworld Hand Warship descending through storm clouds
      const shipX = 820 - bgOffset * 0.72;
      const shipY = 152 + Math.sin(anim * 1.1) * 6;

      // Pulsing emerald tractor-beam cone (flat alpha, zero gradient alloc)
      const beamAlpha = 0.14 + 0.06 * Math.sin(anim * 2.8);
      ctx.fillStyle = `rgba(52, 211, 153, ${beamAlpha})`;
      ctx.beginPath();
      ctx.moveTo(shipX - 52, shipY + 36);
      ctx.lineTo(shipX + 52, shipY + 36);
      ctx.lineTo(shipX + 205, this.groundY);
      ctx.lineTo(shipX - 205, this.groundY);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = `rgba(167, 243, 208, ${beamAlpha * 0.8})`;
      ctx.beginPath();
      ctx.moveTo(shipX - 18, shipY + 36);
      ctx.lineTo(shipX + 18, shipY + 36);
      ctx.lineTo(shipX + 75, this.groundY);
      ctx.lineTo(shipX - 75, this.groundY);
      ctx.closePath();
      ctx.fill();

      // Articulated 5 Warship Fingers (2-tone emerald cel-shaded with crisp ink border)
      const fingers = [
        { x: -115, y: -118, w: 32, h: 98 },
        { x: -62, y: -142, w: 34, h: 122 },
        { x: -6, y: -148, w: 34, h: 128 },
        { x: 50, y: -134, w: 32, h: 112 },
        { x: 90, y: -24, w: 58, h: 32 }
      ];
      for (let i = 0; i < fingers.length; i++) {
        const fg = fingers[i];
        ctx.fillStyle = '#059669';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(shipX + fg.x, shipY + fg.y, fg.w, fg.h, 12);
        else ctx.rect(shipX + fg.x, shipY + fg.y, fg.w, fg.h);
        ctx.fill();
        ctx.stroke();
        // Lit emerald bevel
        ctx.fillStyle = '#34d399';
        ctx.fillRect(shipX + fg.x + 4, shipY + fg.y + 8, Math.max(6, fg.w * 0.32), Math.max(10, fg.h - 18));
        // Glowing yellow-green Homeworld power conduit
        ctx.fillStyle = '#d9f99d';
        ctx.fillRect(shipX + fg.x + fg.w * 0.52, shipY + fg.y + 12, 4, Math.max(12, fg.h - 24));
      }

      // Main Palm Hull
      ctx.fillStyle = '#047857';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(shipX - 135, shipY - 34, 245, 92, 24);
      else ctx.rect(shipX - 135, shipY - 34, 245, 92);
      ctx.fill();
      ctx.stroke();
      // Top highlight band on hull
      ctx.fillStyle = '#10b981';
      ctx.fillRect(shipX - 120, shipY - 28, 215, 18);
      // Central emerald bridge diamond core
      ctx.fillStyle = '#fef08a';
      this.drawDiamondInsignia(ctx, shipX - 12, shipY + 14, 18);
      ctx.fillStyle = '#ffffff';
      this.drawDiamondInsignia(ctx, shipX - 12, shipY + 14, 10);
      ctx.restore();
    } else if (effStage === 9) {
      // ======================================================================
      // STAGE 9 (HOMEWORLD TRIAL CHAMBER): Towering Blue & Yellow Fluted Pillars & Spotlights
      // ======================================================================
      ctx.save();
      // Dramatic diagonal judicial spotlight shafts
      for (let s = 0; s < 3; s++) {
        const sx = 240 + s * 420 - farOffset * 0.4;
        ctx.fillStyle = s % 2 === 0 ? 'rgba(250, 204, 21, 0.08)' : 'rgba(56, 189, 248, 0.09)';
        ctx.beginPath();
        ctx.moveTo(sx - 38, 0);
        ctx.lineTo(sx + 38, 0);
        ctx.lineTo(sx + 195, this.groundY);
        ctx.lineTo(sx + 35, this.groundY);
        ctx.closePath();
        ctx.fill();
      }

      // Towering Blue & Yellow Fluted Judicial Columns + Diamond Authority Stained Windows
      for (const cx of [460, 1080, 1720, 2320]) {
        const x = cx - bgOffset;
        if (x > -120 && x < this.canvasWidth + 120) {
          // Fluted jade-indigo pillar with crisp ink edges
          ctx.fillStyle = '#0f3d4c';
          ctx.strokeStyle = '#061924';
          ctx.lineWidth = 2.4;
          ctx.fillRect(x - 42, 0, 84, this.groundY);
          ctx.strokeRect(x - 42, 0, 84, this.groundY);
          // Fluted highlight grooves (Yellow & Blue Diamond motifs)
          ctx.fillStyle = 'rgba(110, 231, 183, 0.22)';
          ctx.fillRect(x - 26, 0, 10, this.groundY);
          ctx.fillRect(x + 16, 0, 10, this.groundY);
          // Gold judicial collar band
          ctx.fillStyle = '#facc15';
          ctx.fillRect(x - 46, this.groundY - 58, 92, 12);
          ctx.strokeRect(x - 46, this.groundY - 58, 92, 12);
        }

        // Tall Diamond Authority stained-glass crest window between columns
        const wx = x + 310;
        if (wx > -100 && wx < this.canvasWidth + 100) {
          ctx.fillStyle = '#092330';
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(wx, 42);
          ctx.lineTo(wx + 74, 185);
          ctx.lineTo(wx, 330);
          ctx.lineTo(wx - 74, 185);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Luminous Yellow, Blue, White & Pink Diamond Authority panes
          ctx.fillStyle = 'rgba(250, 204, 21, 0.62)';
          this.drawDiamondInsignia(ctx, wx - 27, 185, 22);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.62)';
          this.drawDiamondInsignia(ctx, wx + 27, 185, 22);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
          this.drawDiamondInsignia(ctx, wx, 132, 20);
          ctx.fillStyle = 'rgba(244, 114, 182, 0.58)';
          this.drawDiamondInsignia(ctx, wx, 238, 18);
        }
      }
      ctx.restore();
    } else {
      // ======================================================================
      // STAGE 10 (WHITE DIAMOND'S CITADEL): Monumental Pearl Spires & Prismatic Starlight
      // ======================================================================
      ctx.save();
      const mechaX = 760 - bgOffset * 0.55;
      const mechaY = 175;
      const pulse = 0.24 + 0.10 * Math.sin(anim * 1.8);

      // Ethereal prismatic starlight cathedral beams radiating from White Diamond's crown
      for (let i = -5; i <= 5; i++) {
        const ang = i * 0.22 + Math.sin(anim * 0.4) * 0.03;
        ctx.fillStyle = i % 2 === 0
          ? `rgba(255, 255, 255, ${pulse * 0.80})`
          : `rgba(254, 240, 138, ${pulse * 0.52})`;
        ctx.beginPath();
        ctx.moveTo(mechaX, mechaY);
        ctx.lineTo(mechaX + Math.sin(ang - 0.05) * 680, mechaY - Math.cos(ang - 0.05) * 480);
        ctx.lineTo(mechaX + Math.sin(ang + 0.05) * 680, mechaY - Math.cos(ang + 0.05) * 480);
        ctx.closePath();
        ctx.fill();
      }

      // Geometric diamond cathedral window tracery in far background
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.30)';
      ctx.lineWidth = 2;
      for (let wx = 120; wx < this.canvasWidth + 200; wx += 220) {
        const tx = wx - (farOffset % 220);
        ctx.beginPath();
        ctx.moveTo(tx, 30);
        ctx.lineTo(tx + 55, 180);
        ctx.lineTo(tx, 330);
        ctx.lineTo(tx - 55, 180);
        ctx.closePath();
        ctx.stroke();
      }

      // Towering White Diamond Head-Ship Silhouette (5-pointed star crown + radiant jewel)
      this.drawCelHalo(ctx, mechaX, mechaY, 175, '#ffffff', 0.34);
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(mechaX - 95, mechaY + 80);
      ctx.lineTo(mechaX - 185, mechaY + 12);
      ctx.lineTo(mechaX - 115, mechaY - 30);
      ctx.lineTo(mechaX - 140, mechaY - 120);
      ctx.lineTo(mechaX - 48, mechaY - 76);
      ctx.lineTo(mechaX, mechaY - 165);
      ctx.lineTo(mechaX + 48, mechaY - 76);
      ctx.lineTo(mechaX + 140, mechaY - 120);
      ctx.lineTo(mechaX + 115, mechaY - 30);
      ctx.lineTo(mechaX + 185, mechaY + 12);
      ctx.lineTo(mechaX + 95, mechaY + 80);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Monumental Pearl-Silver Mecha Torso
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(mechaX - 115, this.groundY);
      ctx.lineTo(mechaX - 68, mechaY + 62);
      ctx.lineTo(mechaX + 68, mechaY + 62);
      ctx.lineTo(mechaX + 115, this.groundY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Radiant Forehead White Diamond Jewel + Halo Ring
      ctx.fillStyle = '#ffffff';
      this.drawDiamondInsignia(ctx, mechaX, mechaY - 22, 24);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(mechaX, mechaY - 22, 34 + Math.sin(anim * 3) * 4, 0, Math.PI * 2);
      ctx.stroke();

      // Floating Gleaming Pearl-Silver Citadel Obelisks
      for (const ox of [240, 1360, 1880, 2360]) {
        const x = ox - bgOffset;
        if (x < -60 || x > this.canvasWidth + 60) continue;
        const fy = Math.sin(anim * 1.2 + ox) * 8;
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, this.groundY - 238 + fy);
        ctx.lineTo(x + 28, this.groundY - 126 + fy);
        ctx.lineTo(x, this.groundY - 34 + fy);
        ctx.lineTo(x - 28, this.groundY - 126 + fy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Lit pearl left facet
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(x, this.groundY - 234 + fy);
        ctx.lineTo(x - 24, this.groundY - 126 + fy);
        ctx.lineTo(x, this.groundY - 38 + fy);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Subtle atmospheric separation scrim so combat silhouettes & telegraphs pop cleanly
    const scrimAlpha = (effStage === 4 || effStage === 5 || effStage === 7 || effStage === 10) ? 0.12 : 0.06;
    ctx.fillStyle = (effStage === 10)
      ? `rgba(15, 23, 42, ${scrimAlpha})`
      : `rgba(8, 12, 24, ${scrimAlpha})`;
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.restore();
  }

  // Draw World-Space Elements (Cel-Shaded Ground, Platforms & Hazards across full 2600px width)
  drawForeground(ctx, stageIndex, isPractice = false) {
    ctx.save();
    const effStage = isPractice ? 0 : stageIndex;
    const anim = this.animTime || 0;
    const bleedL = -500;
    const bleedW = (this.stageWidth || 2600) + 1000;
    const bleedH = (this.height - this.groundY) + 400;

    // Base cached ground gradient fill (zero per-frame gradient allocation!)
    ctx.fillStyle = this.getGroundGradient(ctx, stageIndex, isPractice);
    ctx.fillRect(bleedL, this.groundY, bleedW, bleedH);

    if (effStage === 0) {
      // Practice Sky Arena: Classical Fluted Marble Colonnade + Clean Marble Floor Fascia
      ctx.fillStyle = 'rgba(241, 245, 249, 0.24)';
      for (let cx = 80; cx < this.stageWidth; cx += 240) {
        ctx.fillRect(cx, 175, 34, this.groundY - 175);
        ctx.fillRect(cx - 8, 165, 50, 12);
        ctx.fillRect(cx - 8, this.groundY - 12, 50, 12);
      }
      // Crisp cel marble floor slab fascia
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(bleedL, this.groundY, bleedW, 18);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(bleedL, this.groundY + 18, bleedW, 10);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let gx = bleedL; gx < bleedL + bleedW; gx += 140) {
        ctx.moveTo(gx, this.groundY);
        ctx.lineTo(gx - 34, this.groundY + 58);
      }
      ctx.stroke();
      // Gold-trim + 2px #0f172a ink border
      ctx.fillStyle = '#fde047';
      ctx.fillRect(bleedL, this.groundY + 14, bleedW, 4);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bleedL, this.groundY - 2, bleedW, 2.5);
    } else if (effStage === 1) {
      // Stage 1: Beach City Warm Sandy Boardwalk & Cel-Shaded Ocean Surf
      // Heavy timber pilings sinking into warm sand
      for (let px = bleedL + 60; px < bleedL + bleedW; px += 160) {
        ctx.fillStyle = '#5c280b';
        ctx.fillRect(px, this.groundY + 20, 18, bleedH - 20);
        ctx.fillStyle = '#381504';
        ctx.fillRect(px, this.groundY + 20, 5, bleedH - 20);
      }
      // Weathered cedar boardwalk decking (2-tone cel fill + 2px ink line)
      const deckH = 22;
      ctx.fillStyle = '#c47231';
      ctx.fillRect(bleedL, this.groundY, bleedW, deckH);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(bleedL, this.groundY + 1, bleedW, 5);
      ctx.fillStyle = '#854217';
      ctx.fillRect(bleedL, this.groundY + deckH - 6, bleedW, 6);
      // Drop-depth shadow lip
      ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
      ctx.fillRect(bleedL, this.groundY + deckH, bleedW, 7);
      // Crisp 2px #0f172a cartoon ink borders
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bleedL, this.groundY - 2, bleedW, 2.5);
      ctx.fillRect(bleedL, this.groundY + deckH - 1, bleedW, 2);

      // Plank seams & carriage bolts
      ctx.strokeStyle = '#381504';
      ctx.lineWidth = 2;
      for (let x = bleedL; x < bleedL + bleedW; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, this.groundY);
        ctx.lineTo(x, this.groundY + deckH);
        ctx.stroke();
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(x + 12, this.groundY + 5, 3, 3);
        ctx.fillRect(x + 12, this.groundY + deckH - 7, 3, 3);
      }

      // Cel-shaded Turquoise Ocean Surf & Crisp White Foam Crest at bottom shore
      const waveY = this.height - 28;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.beginPath();
      ctx.moveTo(bleedL, this.height + 400);
      for (let x = bleedL; x <= bleedL + bleedW; x += 36) {
        const wy = waveY + Math.sin(anim * 1.8 + x * 0.018) * 5;
        ctx.lineTo(x, wy);
      }
      ctx.lineTo(bleedL + bleedW, this.height + 400);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = bleedL; x <= bleedL + bleedW; x += 36) {
        const wy = waveY + Math.sin(anim * 1.8 + x * 0.018) * 5;
        if (x === bleedL) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    } else if (effStage === 2) {
      // Stage 2: Galaxy Warp Celestial Marble Slab & Active Warp Pad Daises
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let rx = bleedL + 40; rx < bleedL + bleedW; rx += 240) {
        ctx.moveTo(rx, this.groundY + 14);
        ctx.lineTo(rx + 60, this.groundY + 42);
        ctx.lineTo(rx + 140, this.groundY + 42);
        ctx.lineTo(rx + 180, this.groundY + 14);
      }
      ctx.stroke();
      ctx.fillStyle = '#67e8f9';
      ctx.fillRect(bleedL, this.groundY, bleedW, 6);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bleedL, this.groundY - 2, bleedW, 2.5);

      // Authentic Galaxy Warp Pad Daises
      const warpPulse = 0.38 + 0.24 * Math.sin(anim * 2.5);
      for (const padX of [350, 900, 1450, 2050]) {
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(padX, this.groundY - 2, 58, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(padX, this.groundY - 2, 48, 10, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = `rgba(103, 232, 249, ${warpPulse})`;
        ctx.beginPath();
        ctx.ellipse(padX, this.groundY - 2, 38, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        // Flat-alpha rising warp beam (zero gradient alloc)
        ctx.fillStyle = `rgba(103, 232, 249, ${warpPulse * 0.22})`;
        ctx.fillRect(padX - 24, this.groundY - 170, 48, 168);
        ctx.fillStyle = '#ffffff';
        this.drawDiamondInsignia(ctx, padX, this.groundY - 2, 6);
      }
    } else if (effStage === 3) {
      // Stage 3: Prime Kindergarten Red-Violet Rock Shelf & Amethyst Geodes
      ctx.fillStyle = '#5c2638';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      for (let bx = bleedL; bx < bleedL + bleedW; bx += 48) {
        const colH = 24 + Math.sin(bx * 0.12) * 12;
        ctx.fillRect(bx, this.groundY, 42, colH);
        ctx.strokeRect(bx, this.groundY, 42, colH);
      }
      ctx.fillStyle = '#d97757';
      ctx.fillRect(bleedL, this.groundY, bleedW, 6);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bleedL, this.groundY - 2, bleedW, 2.5);

      // Raw Amethyst Crystal Clusters sprouting along rock edge
      for (let gx = 180; gx < this.stageWidth; gx += 280) {
        ctx.fillStyle = '#c084fc';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(gx - 10, this.groundY - 2); ctx.lineTo(gx - 6, this.groundY - 20); ctx.lineTo(gx - 1, this.groundY - 2);
        ctx.moveTo(gx - 1, this.groundY - 2); ctx.lineTo(gx + 4, this.groundY - 26); ctx.lineTo(gx + 9, this.groundY - 2);
        ctx.moveTo(gx + 9, this.groundY - 2); ctx.lineTo(gx + 13, this.groundY - 16); ctx.lineTo(gx + 17, this.groundY - 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (effStage === 4) {
      // Stage 4: Subterranean Mantle Core — Volcanic Basalt & Molten Magma Veins
      const lavaPulse = 0.65 + 0.35 * Math.sin(anim * 3);
      ctx.strokeStyle = `rgba(249, 115, 22, ${lavaPulse})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(bleedL, this.groundY + 26);
      for (let mx = bleedL + 120; mx <= bleedL + bleedW; mx += 140) {
        ctx.lineTo(mx, this.groundY + 18 + Math.sin(mx + anim) * 14);
      }
      ctx.stroke();
      ctx.fillStyle = '#f97316';
      ctx.fillRect(bleedL, this.groundY, bleedW, 6);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bleedL, this.groundY - 2, bleedW, 2.5);
    } else if (effStage === 5) {
      // Stage 5: Bismuth's Forge — Forged Basalt Floor, Molten Channel & Heavy Anvils
      ctx.fillStyle = '#f97316';
      ctx.fillRect(bleedL, this.groundY + 34, bleedW, 14);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(bleedL, this.groundY + 38, bleedW, 5);
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(bleedL, this.groundY, bleedW, 6);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bleedL, this.groundY - 2, bleedW, 2.5);

      // Heavy Iron Blacksmith Anvils with crisp cel outlines
      for (const ax of [300, 850, 1400, 1950, 2350]) {
        ctx.fillStyle = '#292524';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.2;
        ctx.fillRect(ax - 34, this.groundY - 44, 68, 44);
        ctx.strokeRect(ax - 34, this.groundY - 44, 68, 44);
        ctx.fillStyle = '#57534e';
        ctx.fillRect(ax - 48, this.groundY - 58, 96, 16);
        ctx.strokeRect(ax - 48, this.groundY - 58, 96, 16);
        // Red-hot forging billet
        ctx.fillStyle = '#f97316';
        ctx.fillRect(ax - 12, this.groundY - 64, 24, 6);
      }
    } else if (effStage === 6) {
      // Stage 6: The Frozen North — Cel-Shaded Glacial Ice Shelf
      ctx.fillStyle = '#f0f9ff';
      ctx.fillRect(bleedL, this.groundY, bleedW, 9);
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(bleedL, this.groundY + 9, bleedW, 6);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bleedL, this.groundY - 2, bleedW, 2.5);
      for (let ix = bleedL + 80; ix < bleedL + bleedW; ix += 210) {
        ctx.fillStyle = '#bae6fd';
        ctx.strokeStyle = '#0369a1';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(ix - 14, this.groundY);
        ctx.lineTo(ix, this.groundY - 24);
        ctx.lineTo(ix + 14, this.groundY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (effStage === 7) {
      // Stage 7: Pink Diamond's Zoo — Rose-Gold Marble Deck & Stasis Arches
      ctx.fillStyle = '#f9a8d4';
      ctx.fillRect(bleedL, this.groundY, bleedW, 7);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(bleedL, this.groundY + 14, bleedW, 3);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bleedL, this.groundY - 2, bleedW, 2.5);
      ctx.strokeStyle = 'rgba(251, 207, 232, 0.45)';
      ctx.lineWidth = 3;
      for (const domeX of [350, 950, 1550, 2150]) {
        ctx.beginPath();
        ctx.arc(domeX, this.groundY, 108, Math.PI, 0);
        ctx.stroke();
      }
    } else if (effStage === 8) {
      // Stage 8: Homeworld Hand Ship / Abduction Shore — Emerald Alloy Tech-Deck
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let tx = bleedL + 80; tx < bleedL + bleedW; tx += 200) {
        ctx.moveTo(tx, this.groundY + 18);
        ctx.lineTo(tx + 80, this.groundY + 18);
        ctx.lineTo(tx + 120, this.groundY + 45);
      }
      ctx.stroke();
      ctx.fillStyle = '#34d399';
      ctx.fillRect(bleedL, this.groundY, bleedW, 6);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bleedL, this.groundY - 2, bleedW, 2.5);
    } else if (effStage === 9) {
      // Stage 9: Homeworld Trial Chamber — Polished Jade & Gold Judicial Fascia
      ctx.fillStyle = '#facc15';
      ctx.fillRect(bleedL, this.groundY, bleedW, 7);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.26)';
      ctx.fillRect(bleedL, this.groundY + 18, bleedW, 4);
      ctx.strokeStyle = 'rgba(110, 231, 183, 0.26)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let qx = bleedL; qx < bleedL + bleedW; qx += 160) {
        ctx.moveTo(qx, this.groundY + 7);
        ctx.lineTo(qx - 32, this.groundY + 66);
      }
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bleedL, this.groundY - 2, bleedW, 2.5);
    } else {
      // Stage 10: White Diamond's Citadel — Gleaming Pearl Marble Floor
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let gx = bleedL; gx < bleedL + bleedW; gx += 120) {
        ctx.moveTo(gx, this.groundY);
        ctx.lineTo(gx - 40, this.groundY + 74);
      }
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bleedL, this.groundY, bleedW, 8);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(bleedL, this.groundY + 14, bleedW, 4);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bleedL, this.groundY - 2, bleedW, 2.5);
    }

    // Atmospheric god-rays, stage beacons & drifting motes
    this.drawSampleMapAtmosphere(ctx, stageIndex, isPractice || stageIndex === 0);

    // Render multi-tiered cel-shaded cartoon platforms across the stage
    const platforms = this.getPlatformsForStage(stageIndex, isPractice || stageIndex === 0);
    for (let i = 0; i < platforms.length; i++) {
      this.drawPlatform(ctx, platforms[i], effStage);
    }

    // Render interactive stage hazards & environmental gimmicks
    const hazards = this.getHazardsForStage(stageIndex, isPractice || stageIndex === 0);
    for (let i = 0; i < hazards.length; i++) {
      this.drawHazard(ctx, hazards[i]);
    }

    ctx.restore();
  }

  // Atmospheric Light Shafts, Stage Beacons & Drifting Motes (flat-alpha cel passes, zero gradient alloc)
  drawSampleMapAtmosphere(ctx, stageIndex, isPractice = false) {
    if (this.quality === 'low') return;
    const isMedium = (this.quality === 'medium');
    const anim = this.animTime || 0;
    const effStage = isPractice ? 0 : stageIndex;
    const wSpan = (effStage === 0) ? 1320 : (this.stageWidth || 2600);
    const palettes = {
      0: { ray: 'rgba(255, 240, 196, 0.085)', core: 'rgba(255, 250, 224, 0.14)', mote: '#fde68a', glow: '#f472b6' },
      1: { ray: 'rgba(253, 224, 71, 0.075)', core: 'rgba(255, 247, 200, 0.13)', mote: '#fef08a', glow: '#fb923c' },
      2: { ray: 'rgba(56, 189, 248, 0.08)', core: 'rgba(186, 230, 253, 0.14)', mote: '#67e8f9', glow: '#06b6d4' },
      3: { ray: 'rgba(192, 132, 252, 0.075)', core: 'rgba(243, 232, 255, 0.12)', mote: '#d8b4fe', glow: '#a855f7' },
      4: { ray: 'rgba(249, 115, 22, 0.075)', core: 'rgba(254, 215, 170, 0.12)', mote: '#fb923c', glow: '#ea580c' },
      5: { ray: 'rgba(251, 146, 60, 0.08)', core: 'rgba(254, 240, 138, 0.12)', mote: '#fbbf24', glow: '#ea580c' },
      6: { ray: 'rgba(186, 230, 253, 0.085)', core: 'rgba(240, 249, 255, 0.15)', mote: '#e0f2fe', glow: '#38bdf8' },
      7: { ray: 'rgba(244, 114, 182, 0.08)', core: 'rgba(253, 242, 248, 0.13)', mote: '#fbcfe8', glow: '#f43f5e' },
      8: { ray: 'rgba(52, 211, 153, 0.075)', core: 'rgba(209, 250, 229, 0.12)', mote: '#6ee7b7', glow: '#10b981' },
      9: { ray: 'rgba(52, 211, 153, 0.08)', core: 'rgba(254, 240, 138, 0.13)', mote: '#fde047', glow: '#10b981' },
      10: { ray: 'rgba(255, 255, 255, 0.10)', core: 'rgba(254, 249, 195, 0.17)', mote: '#ffffff', glow: '#ffd700' }
    };
    const pal = palettes[effStage] || palettes[1];

    // 1. Slanted Breathing God-Ray Shafts (High quality only)
    if (!isMedium) {
      ctx.save();
      for (let i = 0; i < 6; i++) {
        const baseX = ((i + 0.45) / 6) * wSpan + Math.sin(anim * 0.45 + i * 1.3) * 18;
        const topW = 36 + (i % 3) * 18;
        const botW = topW * 2.5;
        const slant = 165;
        const pulse = 0.72 + 0.28 * Math.sin(anim * 0.8 + i * 2.1);
        ctx.globalAlpha = pulse;
        ctx.fillStyle = pal.ray;
        ctx.beginPath();
        ctx.moveTo(baseX - topW * 0.5, 0);
        ctx.lineTo(baseX + topW * 0.5, 0);
        ctx.lineTo(baseX + slant + botW * 0.5, this.groundY);
        ctx.lineTo(baseX + slant - botW * 0.5, this.groundY);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = pal.core;
        ctx.beginPath();
        ctx.moveTo(baseX - topW * 0.16, 0);
        ctx.lineTo(baseX + topW * 0.16, 0);
        ctx.lineTo(baseX + slant + botW * 0.16, this.groundY);
        ctx.lineTo(baseX + slant - botW * 0.16, this.groundY);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 2. Glowing Stage Lantern Posts / Crystal Beacons along the ground
    const spacing = (effStage === 0) ? 380 : 480;
    for (let px = 190; px < wSpan - 120; px += spacing) {
      const flicker = 0.75 + 0.25 * Math.sin(anim * 5.2 + px);
      ctx.save();
      ctx.translate(px, this.groundY);
      ctx.fillStyle = (effStage === 1 || effStage === 0) ? '#451a03' : '#1e293b';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.fillRect(-3, -52, 6, 52);
      ctx.strokeRect(-3, -52, 6, 52);
      ctx.fillRect(-10, -52, 20, 4);
      if (!isMedium) {
        const rad = 26 * flicker;
        ctx.globalAlpha = 0.28 * flicker;
        ctx.fillStyle = pal.mote;
        ctx.beginPath();
        ctx.arc(0, -43, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.55 * flicker;
        ctx.beginPath();
        ctx.arc(0, -43, rad * 0.48, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else {
        ctx.globalAlpha = 0.35 * flicker;
        ctx.fillStyle = pal.mote;
        ctx.beginPath();
        ctx.arc(0, -43, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = '#ffffff';
      this.drawDiamondInsignia(ctx, 0, -43, 5.5);
      ctx.restore();
    }

    // 3. Drifting Fireflies / Atmospheric Dust Motes
    const baseCount = (effStage === 0) ? 14 : 24;
    const count = isMedium ? Math.round(baseCount * 0.45) : baseCount;
    ctx.save();
    for (let i = 0; i < count; i++) {
      const seed = (i * 197 + effStage * 53) % wSpan;
      const fx = seed + Math.sin(anim * (0.9 + (i % 3) * 0.35) + i * 2.1) * 28;
      const fy = (this.groundY - 45) - ((i * 73) % 340) + Math.sin(anim * 1.4 + i) * 16;
      const glowPulse = Math.max(0.15, 0.55 + 0.45 * Math.sin(anim * 2.6 + i * 1.7));
      if (!isMedium) {
        ctx.globalAlpha = glowPulse * 0.35;
        ctx.fillStyle = pal.glow;
        ctx.beginPath();
        ctx.arc(fx, fy, 7.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = glowPulse;
      ctx.fillStyle = pal.mote;
      ctx.beginPath();
      ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  getHazardsForStage(stageIndex, isPractice = false) {
    if (!this._hazardsByStage) this._hazardsByStage = {};
    const key = (stageIndex === 0 || isPractice) ? 'practice_0' : `stage_${stageIndex}`;
    if (this._hazardsByStage[key]) return this._hazardsByStage[key];

    let list = [];
    if (stageIndex === 0 || isPractice) {
      list = [
        { id: 'bounce_spire', type: 'bounce_pad', x: 600, y: this.groundY - 14, width: 80, height: 16, color: '#f472b6' }
      ];
    } else if (stageIndex === 1) {
      list = [
        { id: 'bounce_beach', type: 'bounce_pad', x: 740, y: this.groundY - 14, width: 85, height: 16, color: '#f472b6' },
        { id: 'pillar_beach', type: 'pillar', x: 1440, y: this.groundY - 110, width: 44, height: 110, hp: 60, maxHp: 60, color: '#cbd5e1' }
      ];
    } else if (stageIndex === 2) {
      list = [
        { id: 'antigrav_spire', type: 'low_gravity', x: 1180, y: 160, width: 140, height: 440, color: 'rgba(56, 189, 248, 0.28)' }
      ];
    } else if (stageIndex === 3) {
      list = [
        { id: 'destabilizer_kinder', type: 'destabilizer', x: 1020, y: this.groundY - 140, width: 34, height: 140, cycleTimer: 0, active: true, color: '#facc15' }
      ];
    } else if (stageIndex === 4) {
      list = [
        { id: 'geyser_mantle1', type: 'geyser', x: 700, y: this.groundY - 14, width: 75, height: 140, cycleTimer: 0, active: false, color: '#f97316' },
        { id: 'geyser_mantle2', type: 'geyser', x: 1950, y: this.groundY - 14, width: 75, height: 140, cycleTimer: 1.8, active: false, color: '#f97316' }
      ];
    } else if (stageIndex === 5) {
      list = [
        { id: 'pillar_forge', type: 'pillar', x: 960, y: this.groundY - 110, width: 44, height: 110, hp: 70, maxHp: 70, color: '#fb923c' },
        { id: 'geyser_forge', type: 'geyser', x: 1640, y: this.groundY - 14, width: 78, height: 145, cycleTimer: 0.6, active: false, color: '#f97316' }
      ];
    } else if (stageIndex === 6) {
      list = [
        { id: 'updraft_ice', type: 'low_gravity', x: 1120, y: 160, width: 150, height: 440, color: 'rgba(186, 230, 253, 0.25)' },
        { id: 'pillar_ice', type: 'pillar', x: 1850, y: this.groundY - 110, width: 44, height: 110, hp: 70, maxHp: 70, color: '#bae6fd' }
      ];
    } else if (stageIndex === 7) {
      list = [
        { id: 'bounce_zoo1', type: 'bounce_pad', x: 680, y: this.groundY - 14, width: 85, height: 16, color: '#fb7185' },
        { id: 'stasis_zoo', type: 'low_gravity', x: 1200, y: 170, width: 145, height: 430, color: 'rgba(244, 114, 182, 0.24)' },
        { id: 'bounce_zoo2', type: 'bounce_pad', x: 1840, y: this.groundY - 14, width: 85, height: 16, color: '#fb7185' }
      ];
    } else if (stageIndex === 8) {
      list = [
        { id: 'destabilizer_shore', type: 'destabilizer', x: 860, y: this.groundY - 140, width: 34, height: 140, cycleTimer: 0.4, active: true, color: '#facc15' },
        { id: 'tractor_shore', type: 'low_gravity', x: 1660, y: 160, width: 145, height: 440, color: 'rgba(56, 189, 248, 0.28)' }
      ];
    } else if (stageIndex === 9) {
      list = [
        { id: 'pillar_trial1', type: 'pillar', x: 820, y: this.groundY - 110, width: 44, height: 110, hp: 75, maxHp: 75, color: '#6ee7b7' },
        { id: 'destabilizer_trial', type: 'destabilizer', x: 1280, y: this.groundY - 140, width: 34, height: 140, cycleTimer: 1.1, active: true, color: '#facc15' },
        { id: 'pillar_trial2', type: 'pillar', x: 1760, y: this.groundY - 110, width: 44, height: 110, hp: 75, maxHp: 75, color: '#6ee7b7' }
      ];
    } else {
      list = [
        { id: 'bounce_citadel', type: 'bounce_pad', x: 640, y: this.groundY - 14, width: 90, height: 16, color: '#fde047' },
        { id: 'prism_citadel', type: 'low_gravity', x: 1200, y: 150, width: 155, height: 450, color: 'rgba(255, 255, 255, 0.24)' },
        { id: 'pillar_citadel', type: 'pillar', x: 1820, y: this.groundY - 115, width: 46, height: 115, hp: 85, maxHp: 85, color: '#f8fafc' }
      ];
    }
    this._hazardsByStage[key] = list;
    return list;
  }

  drawHazard(ctx, h) {
    ctx.save();
    const anim = this.animTime || 0;
    if (h.type === 'bounce_pad') {
      const pulse = Math.sin(anim * 6) * 2.5;
      ctx.fillStyle = '#be185d';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(h.x, h.y, h.width, h.height, 8);
      else ctx.rect(h.x, h.y, h.width, h.height);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = h.color || '#f472b6';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(h.x + 4, h.y + 2, h.width - 8, h.height - 5, 5);
      else ctx.rect(h.x + 4, h.y + 2, h.width - 8, h.height - 5);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      this.drawDiamondInsignia(ctx, h.x + h.width / 2, h.y + h.height / 2, 7 + pulse);
    } else if (h.type === 'pillar') {
      if (h.hp > 0) {
        // 2-tone cel pillar with crisp 2px #0f172a ink outline (zero gradient alloc)
        ctx.fillStyle = h.color || '#cbd5e1';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.fillRect(h.x, h.y, h.width, h.height);
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.42;
        ctx.fillRect(h.x + 3, h.y + 2, h.width * 0.30, h.height - 4);
        ctx.globalAlpha = 0.25;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(h.x + h.width * 0.72, h.y + 2, h.width * 0.25, h.height - 4);
        ctx.globalAlpha = 1;
        ctx.strokeRect(h.x, h.y, h.width, h.height);

        if (h.hp < h.maxHp) {
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(h.x + 10, h.y + 20);
          ctx.lineTo(h.x + 24, h.y + 45);
          ctx.lineTo(h.x + 16, h.y + 70);
          ctx.stroke();
        }
      }
    } else if (h.type === 'low_gravity') {
      ctx.fillStyle = h.color;
      ctx.fillRect(h.x, h.y, h.width, h.height);
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.65)';
      ctx.lineWidth = 2;
      ctx.strokeRect(h.x, h.y, h.width, h.height);
      for (let i = 0; i < 4; i++) {
        const arrowY = h.y + h.height - (((anim * 80 + i * 90) % h.height));
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(h.x + h.width * 0.25, arrowY + 12);
        ctx.lineTo(h.x + h.width * 0.5, arrowY);
        ctx.lineTo(h.x + h.width * 0.75, arrowY + 12);
        ctx.stroke();
      }
    } else if (h.type === 'destabilizer') {
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.fillRect(h.x, h.y, 8, h.height);
      ctx.strokeRect(h.x, h.y, 8, h.height);
      ctx.fillRect(h.x + h.width - 8, h.y, 8, h.height);
      ctx.strokeRect(h.x + h.width - 8, h.y, 8, h.height);
      if (h.warning && !h.active) {
        const pulse = 0.35 + Math.abs(Math.sin(anim * 22)) * 0.5;
        ctx.fillStyle = `rgba(250, 204, 21, ${pulse * 0.45})`;
        ctx.fillRect(h.x + 8, h.y, h.width - 16, h.height);
        ctx.strokeStyle = `rgba(250, 204, 21, ${pulse})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(h.x + h.width / 2, h.y + 6);
        ctx.lineTo(h.x + h.width / 2, h.y + h.height - 6);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (h.active) {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.18)';
        ctx.fillRect(h.x + 8, h.y, h.width - 16, h.height);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3 + Math.sin(anim * 35) * 1.4;
        ctx.beginPath();
        ctx.moveTo(h.x + 4, h.y + 10);
        for (let py = h.y + 20; py < h.y + h.height - 10; py += 15) {
          const jitter = Math.sin(anim * 42 + py * 0.4) * (h.width - 14) * 0.45;
          ctx.lineTo(h.x + h.width / 2 + jitter, py);
        }
        ctx.lineTo(h.x + h.width - 4, h.y + h.height - 10);
        ctx.stroke();
      }
    } else if (h.type === 'geyser') {
      ctx.fillStyle = '#450a0a';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(h.x + h.width / 2, h.y + 8, h.width / 2, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (h.warning && !h.active) {
        const pulse = 0.4 + Math.abs(Math.sin(anim * 24)) * 0.55;
        ctx.fillStyle = `rgba(249, 115, 22, ${pulse})`;
        ctx.beginPath();
        ctx.ellipse(h.x + h.width / 2, h.y + 6, h.width * 0.42, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (h.active) {
        // Flat 2-tone cel flame jet (zero gradient alloc)
        ctx.fillStyle = 'rgba(239, 68, 68, 0.82)';
        ctx.fillRect(h.x + 8, h.y - h.height, h.width - 16, h.height);
        ctx.fillStyle = 'rgba(251, 146, 60, 0.90)';
        ctx.fillRect(h.x + 16, h.y - h.height * 0.85, h.width - 32, h.height * 0.85);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(h.x + 24, h.y - h.height * 0.55, h.width - 48, h.height * 0.55);
      }
    }
    ctx.restore();
  }

  // Backward-compatible monolithic draw method
  draw(ctx, stageIndex, isPractice = false) {
    this.drawBackground(ctx, stageIndex, 0, isPractice);
    this.drawForeground(ctx, stageIndex, isPractice);
  }

  drawDiamondInsignia(ctx, cx, cy, radius) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - radius);
    ctx.lineTo(cx + radius * 0.7, cy);
    ctx.lineTo(cx, cy + radius);
    ctx.lineTo(cx - radius * 0.7, cy);
    ctx.closePath();
    ctx.fill();
  }

  // Sculpted 2-Tone Steven Universe Painterly-Cel Clouds
  drawCloud(ctx, cx, cy, scale, stage) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Stage-harmonized cel cloud top & shadow belly palette
    let topCol = 'rgba(255, 241, 242, 0.72)';
    let botCol = 'rgba(216, 180, 254, 0.48)';
    if (stage === 0) {
      topCol = 'rgba(255, 237, 245, 0.76)';
      botCol = 'rgba(216, 180, 254, 0.46)';
    } else if (stage === 1) {
      topCol = 'rgba(255, 243, 214, 0.82)';
      botCol = 'rgba(244, 114, 182, 0.45)';
    } else if (stage === 2) {
      topCol = 'rgba(186, 230, 253, 0.36)';
      botCol = 'rgba(49, 46, 129, 0.40)';
    } else if (stage === 3) {
      topCol = 'rgba(253, 186, 116, 0.34)';
      botCol = 'rgba(107, 33, 168, 0.36)';
    } else if (stage === 6) {
      topCol = 'rgba(224, 242, 254, 0.58)';
      botCol = 'rgba(56, 189, 248, 0.32)';
    } else if (stage === 7) {
      topCol = 'rgba(253, 242, 248, 0.42)';
      botCol = 'rgba(190, 24, 93, 0.34)';
    } else if (stage === 8) {
      topCol = 'rgba(167, 243, 208, 0.32)';
      botCol = 'rgba(6, 78, 59, 0.44)';
    } else if (stage === 9) {
      topCol = 'rgba(209, 250, 229, 0.34)';
      botCol = 'rgba(15, 118, 110, 0.38)';
    } else if (stage === 10) {
      topCol = 'rgba(255, 255, 255, 0.75)';
      botCol = 'rgba(203, 213, 225, 0.52)';
    }

    // Lit sculpted cloud puffs
    ctx.fillStyle = topCol;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(-48, -4, 96, 18, 9);
    } else {
      ctx.rect(-48, -4, 96, 18);
    }
    ctx.arc(-22, -8, 21, 0, Math.PI * 2);
    ctx.arc(10, -14, 26, 0, Math.PI * 2);
    ctx.arc(34, -6, 17, 0, Math.PI * 2);
    ctx.fill();

    // Flat cel-shaded cloud underside belly
    ctx.fillStyle = botCol;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(-46, 3, 92, 11, 6);
    } else {
      ctx.rect(-46, 3, 92, 11);
    }
    ctx.fill();
    ctx.restore();
  }

  getPlatformsForStage(stageIndex, isPractice = false) {
    if (!this._platformsByStage) this._platformsByStage = {};
    const effStage = (stageIndex === 0 || isPractice) ? 0 : stageIndex;
    const key = effStage === 0 ? 'practice_0' : `stage_${effStage}`;
    if (this._platformsByStage[key]) return this._platformsByStage[key];

    const stageMaterials = {
      0: 'sky_marble',
      1: 'boardwalk_wood',
      2: 'warp_marble',
      3: 'kindergarten_rock',
      4: 'mantle_obsidian',
      5: 'forge_iron',
      6: 'glacier_ice',
      7: 'zoo_rose',
      8: 'homeworld_alloy',
      9: 'trial_jade',
      10: 'citadel_pearl'
    };
    const mat = stageMaterials[effStage] || 'sky_marble';

    if (effStage === 0) {
      // Balanced Sky Spire Colonnade Arena (1280px single-screen combat ring)
      const practicePlats = [
        { x: 120, y: 460, width: 220, height: 24, type: 'stone', material: mat },
        { x: 220, y: 260, width: 190, height: 22, type: 'stone', material: mat },
        { x: 480, y: 360, width: 320, height: 24, type: 'stone', material: mat },
        { x: 540, y: 190, width: 200, height: 22, type: 'stone', material: mat },
        { x: 870, y: 260, width: 190, height: 22, type: 'stone', material: mat },
        { x: 940, y: 460, width: 220, height: 24, type: 'stone', material: mat }
      ];
      this._platformsByStage[key] = practicePlats;
      return practicePlats;
    }

    // 10 Bespoke Per-Stage Arena Geometries (exact coordinates preserved!)
    const layouts = {
      1: [
        { x: 110, y: 480, width: 320, height: 24, type: 'wood' },
        { x: 520, y: 390, width: 240, height: 24, type: 'wood' },
        { x: 900, y: 470, width: 340, height: 26, type: 'wood' },
        { x: 1160, y: 310, width: 260, height: 24, type: 'wood' },
        { x: 1520, y: 420, width: 260, height: 24, type: 'wood' },
        { x: 1890, y: 485, width: 320, height: 24, type: 'wood' },
        { x: 2140, y: 325, width: 240, height: 24, type: 'wood' }
      ],
      2: [
        { x: 140, y: 455, width: 190, height: 22, type: 'stone' },
        { x: 390, y: 330, width: 200, height: 22, type: 'stone' },
        { x: 670, y: 220, width: 210, height: 22, type: 'stone' },
        { x: 1020, y: 345, width: 380, height: 26, type: 'stone' },
        { x: 1120, y: 185, width: 220, height: 22, type: 'stone' },
        { x: 1540, y: 240, width: 200, height: 22, type: 'stone' },
        { x: 1820, y: 365, width: 210, height: 22, type: 'stone' },
        { x: 2160, y: 460, width: 230, height: 22, type: 'stone' }
      ],
      3: [
        { x: 130, y: 485, width: 210, height: 24, type: 'metal' },
        { x: 190, y: 330, width: 170, height: 22, type: 'metal' },
        { x: 540, y: 430, width: 220, height: 24, type: 'metal' },
        { x: 860, y: 290, width: 220, height: 22, type: 'metal' },
        { x: 1190, y: 455, width: 250, height: 24, type: 'metal' },
        { x: 1560, y: 310, width: 220, height: 22, type: 'metal' },
        { x: 1900, y: 440, width: 220, height: 24, type: 'metal' },
        { x: 2210, y: 295, width: 210, height: 22, type: 'metal' }
      ],
      4: [
        { x: 120, y: 450, width: 240, height: 26, type: 'obsidian' },
        { x: 470, y: 345, width: 230, height: 24, type: 'obsidian' },
        { x: 850, y: 465, width: 230, height: 26, type: 'obsidian' },
        { x: 1140, y: 260, width: 320, height: 26, type: 'obsidian' },
        { x: 1520, y: 465, width: 240, height: 26, type: 'obsidian' },
        { x: 1880, y: 340, width: 240, height: 24, type: 'obsidian' },
        { x: 2200, y: 450, width: 260, height: 26, type: 'obsidian' }
      ],
      5: [
        { x: 150, y: 470, width: 260, height: 24, type: 'metal' },
        { x: 480, y: 340, width: 260, height: 24, type: 'metal' },
        { x: 920, y: 475, width: 280, height: 26, type: 'metal' },
        { x: 1080, y: 235, width: 440, height: 24, type: 'metal' },
        { x: 1400, y: 475, width: 280, height: 26, type: 'metal' },
        { x: 1860, y: 340, width: 260, height: 24, type: 'metal' },
        { x: 2190, y: 470, width: 260, height: 24, type: 'metal' }
      ],
      6: [
        { x: 130, y: 475, width: 250, height: 24, type: 'stone' },
        { x: 430, y: 365, width: 200, height: 24, type: 'stone' },
        { x: 750, y: 260, width: 240, height: 22, type: 'stone' },
        { x: 1140, y: 420, width: 280, height: 26, type: 'stone' },
        { x: 1200, y: 190, width: 220, height: 22, type: 'stone' },
        { x: 1580, y: 320, width: 240, height: 24, type: 'stone' },
        { x: 1940, y: 465, width: 260, height: 24, type: 'stone' },
        { x: 2240, y: 285, width: 210, height: 22, type: 'stone' }
      ],
      7: [
        { x: 160, y: 450, width: 220, height: 24, type: 'stone' },
        { x: 460, y: 270, width: 230, height: 22, type: 'stone' },
        { x: 840, y: 410, width: 280, height: 26, type: 'stone' },
        { x: 1180, y: 215, width: 260, height: 24, type: 'stone' },
        { x: 1500, y: 410, width: 280, height: 26, type: 'stone' },
        { x: 1910, y: 270, width: 230, height: 22, type: 'stone' },
        { x: 2210, y: 450, width: 230, height: 24, type: 'stone' }
      ],
      8: [
        { x: 120, y: 475, width: 260, height: 24, type: 'metal' },
        { x: 440, y: 350, width: 280, height: 24, type: 'metal' },
        { x: 880, y: 255, width: 280, height: 22, type: 'metal' },
        { x: 1240, y: 430, width: 320, height: 26, type: 'metal' },
        { x: 1620, y: 255, width: 280, height: 22, type: 'metal' },
        { x: 1940, y: 370, width: 260, height: 24, type: 'metal' },
        { x: 2230, y: 480, width: 240, height: 24, type: 'metal' }
      ],
      9: [
        { x: 140, y: 465, width: 240, height: 24, type: 'metal' },
        { x: 470, y: 330, width: 220, height: 22, type: 'metal' },
        { x: 820, y: 475, width: 320, height: 26, type: 'metal' },
        { x: 1120, y: 335, width: 360, height: 26, type: 'metal' },
        { x: 1180, y: 185, width: 240, height: 22, type: 'metal' },
        { x: 1520, y: 475, width: 300, height: 26, type: 'metal' },
        { x: 1930, y: 330, width: 220, height: 22, type: 'metal' },
        { x: 2220, y: 465, width: 240, height: 24, type: 'metal' }
      ],
      10: [
        { x: 120, y: 485, width: 260, height: 24, type: 'stone' },
        { x: 430, y: 380, width: 240, height: 24, type: 'stone' },
        { x: 740, y: 275, width: 240, height: 24, type: 'stone' },
        { x: 1080, y: 435, width: 440, height: 28, type: 'stone' },
        { x: 1150, y: 210, width: 300, height: 24, type: 'stone' },
        { x: 1620, y: 275, width: 240, height: 24, type: 'stone' },
        { x: 1930, y: 380, width: 240, height: 24, type: 'stone' },
        { x: 2220, y: 485, width: 260, height: 24, type: 'stone' }
      ]
    };

    const chosen = layouts[effStage];
    const result = (chosen || [
      { x: 120, y: 475, width: 240, height: 24, type: 'stone' },
      { x: 400, y: 360, width: 230, height: 24, type: 'stone' },
      { x: 860, y: 460, width: 300, height: 26, type: 'stone' },
      { x: 1200, y: 320, width: 280, height: 26, type: 'stone' },
      { x: 1520, y: 460, width: 280, height: 26, type: 'stone' },
      { x: 1880, y: 360, width: 250, height: 24, type: 'stone' },
      { x: 2160, y: 475, width: 270, height: 24, type: 'stone' }
    ]).map(p => ({ ...p, material: mat }));

    this._platformsByStage[key] = result;
    return result;
  }

  // Biome-Matched Hand-Crafted World Platforms (Offscreen-Cached, Crisp #0f172a Ink, ZERO shadowBlur!)
  drawPlatform(ctx, plat, stageIndex = null) {
    const x = plat.x;
    const y = plat.y;
    const w = plat.width;
    const h = plat.height;
    const anim = this.animTime || 0;
    const mat = plat.material || (
      plat.type === 'wood' ? 'boardwalk_wood' :
      plat.type === 'obsidian' ? 'mantle_obsidian' :
      plat.type === 'metal' ? 'forge_iron' : 'warp_marble'
    );

    // Offscreen-cache static platform geometry per (stage, style, width, height) -> 1 drawImage/frame!
    if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
      if (!this._platCache) this._platCache = new Map();
      const key = `${stageIndex ?? 's'}_${mat}_${Math.round(w)}_${Math.round(h)}`;
      let cached = this._platCache.get(key);
      if (!cached) {
        const padX = 16;
        const padTop = 18;
        const padBottom = (mat === 'boardwalk_wood') ? 132 : 54;
        const off = document.createElement('canvas');
        off.width = Math.ceil(w) + padX * 2;
        off.height = Math.ceil(h) + padTop + padBottom;
        const offCtx = typeof off.getContext === 'function' ? off.getContext('2d') : null;
        if (offCtx) {
          this._renderPlatformArt(offCtx, padX, padTop, w, h, mat, false);
          cached = { canvas: off, padX, padTop };
          this._platCache.set(key, cached);
        }
      }
      if (cached) {
        ctx.drawImage(cached.canvas, x - cached.padX, y - cached.padTop);
        if (mat === 'boardwalk_wood') {
          this._drawBoardwalkRope(ctx, x, y, w, h, anim);
        }
        return;
      }
    }

    ctx.save();
    this._renderPlatformArt(ctx, x, y, w, h, mat, true);
    ctx.restore();
  }

  _drawBoardwalkRope(ctx, x, y, w, h, anim) {
    // Gently swaying coastal mooring rope (animated live over cached boardwalk slab)
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let rx = x + 68; rx < x + w - 54; rx += 84) {
      const sway = Math.sin(anim * 2.2 + rx * 0.05) * 3.5;
      ctx.moveTo(rx, y + h + 7);
      ctx.quadraticCurveTo(rx + sway, y + h + 17, rx + sway * 0.5, y + h + 26);
    }
    ctx.stroke();
  }

  _renderPlatformArt(ctx, x, y, w, h, mat, includeAnimated = true) {
    const anim = this.animTime || 0;

    // Helper: chamfered architectural slab path (sharper, more hand-crafted than generic rounded UI pills)
    const traceChamferedSlab = (sx, sy, sw, sh, c = 5) => {
      const ch = Math.min(c, sh * 0.4, sw * 0.15);
      ctx.beginPath();
      ctx.moveTo(sx + ch, sy);
      ctx.lineTo(sx + sw - ch, sy);
      ctx.lineTo(sx + sw, sy + ch);
      ctx.lineTo(sx + sw, sy + sh - ch);
      ctx.lineTo(sx + sw - ch, sy + sh);
      ctx.lineTo(sx + ch, sy + sh);
      ctx.lineTo(sx, sy + sh - ch);
      ctx.lineTo(sx, sy + ch);
      ctx.closePath();
    };

    // Helper: draw beveled architectural slab with crisp 2.2px #0f172a ink outline (zero shadowBlur)
    const drawBevelSlab = (baseCol, hiCol, midShadeCol, deepShadeCol, chamfer = 5) => {
      // Soft flat drop-shadow lip beneath platform
      ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
      ctx.fillRect(x + 6, y + h, w - 12, 5);

      // Main slab fill
      ctx.fillStyle = baseCol;
      traceChamferedSlab(x, y, w, h, chamfer);
      ctx.fill();

      // Clipped interior cel-bevel bands
      ctx.save();
      traceChamferedSlab(x, y, w, h, chamfer);
      ctx.clip();

      // Crisp top key-light bevel
      ctx.fillStyle = hiCol;
      ctx.fillRect(x, y, w, Math.max(4, Math.round(h * 0.24)));

      // Mid-lower form shadow band
      ctx.fillStyle = midShadeCol;
      ctx.fillRect(x, y + Math.round(h * 0.60), w, Math.round(h * 0.40));

      // Deep underside rim shadow
      ctx.fillStyle = deepShadeCol;
      ctx.fillRect(x, y + h - 5, w, 5);

      // Subtle right-edge directional ambient shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.fillRect(x + w - 12, y, 12, h);
      ctx.restore();

      // Crisp #0f172a cartoon ink outline
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.2;
      ctx.lineJoin = 'round';
      traceChamferedSlab(x, y, w, h, chamfer);
      ctx.stroke();
    };

    if (mat === 'sky_marble' || mat === 'zoo_rose') {
      // Stages 0 & 7 (Ancient Sky Arena): Weathered Warm Ivory/Sandstone Marble Temple Slabs
      const isStage7 = (mat === 'zoo_rose');

      // Shaded carved stone corbel brackets underneath
      const drawBracket = (bx, dir) => {
        ctx.fillStyle = '#c4b49a';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx, y + h);
        ctx.lineTo(bx + dir * 24, y + h);
        ctx.lineTo(bx + dir * 16, y + h + 14);
        ctx.lineTo(bx + dir * 4, y + h + 14);
        ctx.closePath();
        ctx.fill();
        // Bracket shadow facet
        ctx.fillStyle = '#8c7a62';
        ctx.beginPath();
        ctx.moveTo(bx + dir * 12, y + h);
        ctx.lineTo(bx + dir * 24, y + h);
        ctx.lineTo(bx + dir * 16, y + h + 14);
        ctx.lineTo(bx + dir * 10, y + h + 14);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(bx, y + h);
        ctx.lineTo(bx + dir * 24, y + h);
        ctx.lineTo(bx + dir * 16, y + h + 14);
        ctx.lineTo(bx + dir * 4, y + h + 14);
        ctx.closePath();
        ctx.stroke();
      };
      drawBracket(x + 14, 1);
      drawBracket(x + w - 14, -1);

      // Recessed sandstone sub-cornice
      ctx.fillStyle = '#a8967c';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.8;
      ctx.fillRect(x + 28, y + h, w - 56, 6);
      ctx.strokeRect(x + 28, y + h, w - 56, 6);

      // Main weathered warm ivory/sandstone marble slab
      drawBevelSlab(
        isStage7 ? '#f5e8de' : '#f2e8d5',
        '#fffdf7',
        isStage7 ? '#dfc6b8' : '#dbcaa9',
        '#9c886c',
        4
      );

      // Stone ashlar block seams & subtle weathered cracks
      ctx.strokeStyle = '#786752';
      ctx.lineWidth = 1.5;
      let blockIdx = 0;
      for (let sx = x + 46; sx < x + w - 26; sx += 52) {
        ctx.beginPath();
        ctx.moveTo(sx, y + 2);
        ctx.lineTo(sx, y + h - 2);
        ctx.stroke();
        // Delicate sunlit seam highlight
        ctx.strokeStyle = 'rgba(255, 253, 245, 0.7)';
        ctx.beginPath();
        ctx.moveTo(sx + 1.5, y + 3);
        ctx.lineTo(sx + 1.5, y + h - 4);
        ctx.stroke();
        ctx.strokeStyle = '#786752';
        // Subtle weathered crack on alternating blocks
        if (blockIdx % 2 === 0) {
          ctx.beginPath();
          ctx.moveTo(sx - 18, y + 2);
          ctx.lineTo(sx - 13, y + 8);
          ctx.lineTo(sx - 16, y + 13);
          ctx.stroke();
        }
        blockIdx++;
      }

      // Carved gold trim line with recessed shadow groove
      const trimY = y + Math.round(h * 0.5) - 1;
      ctx.fillStyle = '#92400e';
      ctx.fillRect(x + 12, trimY + 2, w - 24, 1.5);
      ctx.fillStyle = isStage7 ? '#f59e0b' : '#eab308';
      ctx.fillRect(x + 12, trimY - 1, w - 24, 3);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(x + 14, trimY - 1, w - 28, 1.2);

      // Temple corner gold filigree & center diamond relief
      ctx.fillStyle = isStage7 ? '#f472b6' : '#facc15';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      this.drawDiamondInsignia(ctx, x + w * 0.5, y + h * 0.5, 5.5);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.fillRect(x + 5, y + 4, 5, 5);
      ctx.fillRect(x + w - 10, y + 4, 5, 5);

    } else if (mat === 'boardwalk_wood') {
      // Stage 1 (Beach City): Warm Weathered Boardwalk Timber Planks & Support Beams
      // Vertical wooden support pilings with sunlit & shadow faces
      const drawBeam = (bx) => {
        ctx.fillStyle = '#5c280b';
        ctx.fillRect(bx, y + h, 16, 124);
        ctx.fillStyle = '#85421a';
        ctx.fillRect(bx + 2, y + h, 5, 124);
        ctx.fillStyle = '#361405';
        ctx.fillRect(bx + 11, y + h, 5, 124);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, y + h, 16, 124);
      };
      drawBeam(x + 22);
      drawBeam(x + w - 38);

      // Diagonal timber knee-brace struts
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + 30, y + h + 26); ctx.lineTo(x + 8, y + h + 3);
      ctx.moveTo(x + w - 30, y + h + 26); ctx.lineTo(x + w - 8, y + h + 3);
      ctx.stroke();
      ctx.strokeStyle = '#7c3610';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(x + 30, y + h + 26); ctx.lineTo(x + 8, y + h + 3);
      ctx.moveTo(x + w - 30, y + h + 26); ctx.lineTo(x + w - 8, y + h + 3);
      ctx.stroke();

      // Dark cedar underside cross-beam shadow
      ctx.fillStyle = '#451a07';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.fillRect(x + 8, y + h, w - 16, 7);
      ctx.strokeRect(x + 8, y + h, w - 16, 7);

      // Main weathered boardwalk timber slab
      drawBevelSlab('#c67b38', '#f6cf8a', '#9c541f', '#5e2b0d', 3);

      // Individual plank seams, alternating plank warmth, wood grain & nail heads
      let pIdx = 0;
      for (let px = x + 36; px < x + w - 10; px += 38) {
        if (pIdx % 2 === 0) {
          ctx.fillStyle = 'rgba(69, 26, 3, 0.13)';
          ctx.fillRect(px - 36, y + 3, 35, h - 6);
        }
        // Subtle horizontal wood grain streaks
        ctx.strokeStyle = 'rgba(92, 40, 11, 0.32)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px - 30, y + Math.round(h * 0.42));
        ctx.lineTo(px - 8, y + Math.round(h * 0.42));
        ctx.moveTo(px - 24, y + Math.round(h * 0.68));
        ctx.lineTo(px - 4, y + Math.round(h * 0.68));
        ctx.stroke();

        // Crisp vertical plank seam
        ctx.strokeStyle = '#3b1706';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(px, y + 1.5);
        ctx.lineTo(px, y + h - 1.5);
        ctx.stroke();

        // Nail heads (2 per plank)
        for (const ny of [y + 6, y + h - 8]) {
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(px - 9, ny, 2.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fde68a';
          ctx.fillRect(px - 10, ny - 1, 1.4, 1.4);
        }
        pIdx++;
      }

      if (includeAnimated) {
        this._drawBoardwalkRope(ctx, x, y, w, h, anim);
      }

    } else if (mat === 'warp_marble') {
      // Stage 2 (Galaxy Warp): Ancient Sea-Spire Cyan-Teal & White Marble Crystal Slabs
      // Faceted crystal underside spire teeth
      for (let sx = x + 34; sx < x + w - 26; sx += 52) {
        const drop = 11 + ((sx * 5) % 8);
        ctx.fillStyle = '#0e7490';
        ctx.beginPath();
        ctx.moveTo(sx - 9, y + h);
        ctx.lineTo(sx + 9, y + h);
        ctx.lineTo(sx, y + h + drop);
        ctx.closePath();
        ctx.fill();
        // Lit pale-aqua left crystal facet
        ctx.fillStyle = '#67e8f9';
        ctx.beginPath();
        ctx.moveTo(sx - 9, y + h);
        ctx.lineTo(sx, y + h);
        ctx.lineTo(sx, y + h + drop);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(sx - 9, y + h);
        ctx.lineTo(sx + 9, y + h);
        ctx.lineTo(sx, y + h + drop);
        ctx.closePath();
        ctx.stroke();
      }

      // Main cyan-teal & white marble crystal slab
      drawBevelSlab('#c8eef5', '#f2feff', '#67cfe3', '#155e75', 6);

      // Faceted diamond-cut geometric grooves along front face
      ctx.strokeStyle = '#0e7490';
      ctx.lineWidth = 1.6;
      const midY = y + h * 0.5;
      ctx.beginPath();
      ctx.moveTo(x + 12, midY);
      ctx.lineTo(x + w - 12, midY);
      ctx.stroke();
      for (let gx = x + 36; gx < x + w - 24; gx += 46) {
        ctx.beginPath();
        ctx.moveTo(gx - 10, midY);
        ctx.lineTo(gx, y + 4);
        ctx.lineTo(gx + 10, midY);
        ctx.lineTo(gx, y + h - 4);
        ctx.closePath();
        ctx.fillStyle = 'rgba(236, 254, 255, 0.55)';
        ctx.fill();
        ctx.stroke();
      }

      // Crisp pale-aqua top specular highlight streak & center crystal insignia
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 10, y + 2, w - 20, 2.5);
      ctx.fillStyle = '#22d3ee';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      this.drawDiamondInsignia(ctx, x + w * 0.5, midY, 6);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      this.drawDiamondInsignia(ctx, x + w * 0.5 - 1, midY - 1, 2.5);

    } else if (mat === 'kindergarten_rock') {
      // Stage 3 (Kindergarten): Cracked Dusky Burgundy-Slate Canyon Rock Ledges
      // Jagged layered rock underside silhouette
      ctx.fillStyle = '#3b172c';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 6, y + h);
      const segs = Math.max(4, Math.floor(w / 42));
      for (let i = 1; i < segs; i++) {
        const rx = x + (w * i) / segs;
        const jag = 9 + ((Math.round(rx) * 13) % 10);
        ctx.lineTo(rx, y + h + jag);
      }
      ctx.lineTo(x + w - 6, y + h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Main dusky burgundy-slate canyon rock body
      drawBevelSlab('#7a3b4b', '#b86d78', '#542438', '#2e1121', 4);

      // Layered geological strata bands
      ctx.fillStyle = 'rgba(46, 17, 33, 0.35)';
      ctx.fillRect(x + 4, y + Math.round(h * 0.34), w - 8, 3);
      ctx.fillStyle = 'rgba(184, 109, 120, 0.32)';
      ctx.fillRect(x + 6, y + Math.round(h * 0.54), w - 12, 2.5);

      // Jagged canyon rock cracks
      ctx.strokeStyle = '#240b18';
      ctx.lineWidth = 1.6;
      for (let rx = x + 32; rx < x + w - 24; rx += 48) {
        ctx.beginPath();
        ctx.moveTo(rx, y + 3);
        ctx.lineTo(rx + 6, y + Math.round(h * 0.48));
        ctx.lineTo(rx - 2, y + h - 4);
        ctx.stroke();
      }

      // Faint rose-quartz crystal flecks embedded in the canyon rock
      for (let fx = x + 22; fx < x + w - 18; fx += 34) {
        const fy = y + 6 + ((Math.round(fx) * 7) % Math.max(4, h - 12));
        ctx.fillStyle = (Math.round(fx) % 2 === 0) ? '#f9a8d4' : '#e879f9';
        this.drawDiamondInsignia(ctx, fx, fy, 3.2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(fx - 1, fy - 1.5, 1.5, 1.5);
      }

      // Emerging amethyst/rose-quartz crystal tooth on left edge
      ctx.fillStyle = '#f472b6';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + 16, y); ctx.lineTo(x + 22, y - 10); ctx.lineTo(x + 28, y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

    } else if (mat === 'mantle_obsidian' || mat === 'forge_iron') {
      // Stages 4–5 (Bismuth's Forge): Dark Forged Obsidian-Ironstone Slabs with Bolted Plates & Lava Veins
      // Heavy ironstone underside brackets / basalt teeth
      for (let bx = x + 34; bx < x + w - 24; bx += 64) {
        ctx.fillStyle = '#1b1424';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(bx - 10, y + h);
        ctx.lineTo(bx + 10, y + h);
        ctx.lineTo(bx + 5, y + h + 11);
        ctx.lineTo(bx - 5, y + h + 11);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Warm amber lava reflection dot on underside tooth
        ctx.fillStyle = '#f97316';
        ctx.fillRect(bx - 3, y + h + 7, 6, 2);
      }

      // Main dark forged obsidian-ironstone slab
      drawBevelSlab('#2d2438', '#615375', '#1c1526', '#0d0914', 4);

      // Bolted bevel armor plates & rivets
      for (let rx = x + 44; rx < x + w - 16; rx += 46) {
        // Plate seam + lit bevel edge
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(rx, y + 2);
        ctx.lineTo(rx, y + h - 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(148, 134, 173, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(rx + 2, y + 3);
        ctx.lineTo(rx + 2, y + h - 4);
        ctx.stroke();

        // Corner bolts
        for (const by of [y + 6, y + h - 7]) {
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(rx - 9, by, 2.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#94a3b8';
          ctx.beginPath();
          ctx.arc(rx - 9.4, by - 0.4, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Glowing warm amber lava-vein seam accents (crisp 2-layer flat cel stroke, ZERO shadowBlur!)
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(x + 10, y + Math.round(h * 0.56));
      for (let lx = x + 38; lx < x + w - 16; lx += 44) {
        const zig = ((Math.round(lx) % 88) < 44) ? -3 : 3;
        ctx.lineTo(lx, y + Math.round(h * 0.56) + zig);
      }
      ctx.lineTo(x + w - 10, y + Math.round(h * 0.56));
      ctx.strokeStyle = '#ea580c';
      ctx.lineWidth = 3.8;
      ctx.stroke();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.5;
      ctx.stroke();

    } else if (mat === 'glacier_ice') {
      // Stage 6 (Frozen North): Faceted Glacial Ice-Crystal Shelves with Snow Cap & Icicle Teeth
      // Subtle translucent icicle teeth underneath
      for (let ix = x + 22; ix < x + w - 18; ix += 34) {
        const len = 9 + ((Math.round(ix) * 7) % 13);
        ctx.fillStyle = 'rgba(125, 211, 252, 0.78)';
        ctx.beginPath();
        ctx.moveTo(ix - 5, y + h);
        ctx.lineTo(ix + 5, y + h);
        ctx.lineTo(ix, y + h + len);
        ctx.closePath();
        ctx.fill();
        // Bright left icicle highlight
        ctx.fillStyle = 'rgba(240, 249, 255, 0.85)';
        ctx.beginPath();
        ctx.moveTo(ix - 4, y + h);
        ctx.lineTo(ix, y + h);
        ctx.lineTo(ix, y + h + len * 0.8);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(ix - 5, y + h);
        ctx.lineTo(ix + 5, y + h);
        ctx.lineTo(ix, y + h + len);
        ctx.closePath();
        ctx.stroke();
      }

      // Main faceted glacial ice-crystal shelf
      drawBevelSlab('#38bdf8', '#e0f2fe', '#0284c7', '#075985', 6);

      // Diagonal crystal facet refraction planes
      ctx.save();
      traceChamferedSlab(x, y, w, h, 6);
      ctx.clip();
      for (let rx = x + 18; rx < x + w - 20; rx += 46) {
        ctx.fillStyle = 'rgba(240, 249, 255, 0.48)';
        ctx.beginPath();
        ctx.moveTo(rx, y + 4);
        ctx.lineTo(rx + 15, y + 4);
        ctx.lineTo(rx + 5, y + h - 2);
        ctx.lineTo(rx - 10, y + h - 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(12, 74, 110, 0.22)';
        ctx.beginPath();
        ctx.moveTo(rx + 15, y + 4);
        ctx.lineTo(rx + 24, y + 4);
        ctx.lineTo(rx + 14, y + h - 2);
        ctx.lineTo(rx + 5, y + h - 2);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Crisp white snow-cap drift along top edge with scalloped overhangs
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x + 3, y + 6);
      ctx.lineTo(x + 3, y + 1);
      ctx.quadraticCurveTo(x + w * 0.25, y - 3, x + w * 0.5, y);
      ctx.quadraticCurveTo(x + w * 0.75, y - 3, x + w - 3, y + 1);
      ctx.lineTo(x + w - 3, y + 6);
      // Scalloped snow drift underside
      for (let sx = x + w - 16; sx >= x + 10; sx -= 28) {
        const dip = 6 + ((Math.round(sx) * 3) % 5);
        ctx.quadraticCurveTo(sx + 8, y + dip + 3, sx, y + 6);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

    } else {
      // Stages 8–10 (Homeworld Palace & White Diamond Citadel):
      // Sleek Faceted Pearl-White & Pale-Lavender Diamond-Authority Architectural Ledges
      const isCitadel = (mat === 'citadel_pearl');

      // Geometric diamond-cut underside notches
      const notchXs = [x + 32, x + w * 0.5, x + w - 32];
      for (let i = 0; i < notchXs.length; i++) {
        const nx = notchXs[i];
        const halfW = (i === 1) ? 20 : 12;
        const drop = (i === 1) ? 14 : 9;
        ctx.fillStyle = isCitadel ? '#ddd6fe' : '#c4b5fd';
        ctx.beginPath();
        ctx.moveTo(nx - halfW, y + h);
        ctx.lineTo(nx + halfW, y + h);
        ctx.lineTo(nx, y + h + drop);
        ctx.closePath();
        ctx.fill();
        // Right shadow facet on diamond notch
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.moveTo(nx, y + h);
        ctx.lineTo(nx + halfW, y + h);
        ctx.lineTo(nx, y + h + drop);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(nx - halfW, y + h);
        ctx.lineTo(nx + halfW, y + h);
        ctx.lineTo(nx, y + h + drop);
        ctx.closePath();
        ctx.stroke();
      }

      // Main sleek pearl-white & pale-lavender faceted slab
      drawBevelSlab(
        isCitadel ? '#f8fafc' : '#ede9fe',
        '#ffffff',
        isCitadel ? '#e2e8f0' : '#c4b5fd',
        isCitadel ? '#94a3b8' : '#7c6fa8',
        6
      );

      // Angular Diamond-authority architectural facet lines
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.55)';
      ctx.lineWidth = 1.5;
      for (let fx = x + 42; fx < x + w - 28; fx += 56) {
        ctx.beginPath();
        ctx.moveTo(fx, y + 2);
        ctx.lineTo(fx - 9, y + h - 2);
        ctx.stroke();
      }

      // Subtle gold & cyan Diamond-authority horizontal trim
      const midY = y + Math.round(h * 0.5);
      ctx.fillStyle = isCitadel ? '#fde047' : '#22d3ee';
      ctx.fillRect(x + 14, midY - 1.5, w - 28, 3);
      ctx.fillStyle = isCitadel ? '#a5f3fc' : '#fde047';
      ctx.fillRect(x + 24, midY - 0.5, w - 48, 1);

      // Centerpiece faceted Diamond-authority emblem
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      this.drawDiamondInsignia(ctx, x + w * 0.5, midY, 7);
      ctx.stroke();
      ctx.fillStyle = isCitadel ? '#fde047' : '#67e8f9';
      this.drawDiamondInsignia(ctx, x + w * 0.5, midY, 3.2);
    }
  }
}

// ============================================================================
// 4. REALISTIC CRYSTAL GEMS HERO CLASS
// ============================================================================
// ============================================================================
// FREEBUFF COMBAT OVERHAUL — LORE-ACCURATE COMBO PROFILES
// Every Guardian keeps their canonical 3-hit chain, but each step now has its own
// cadence, reach, damage curve and a unique finisher based on their real weapon.
// ============================================================================
// ============================================================================
// 3.6. UNIVERSAL COMBAT TRAITS & STATUS RIDERS
// ============================================================================
// Every hero move (J / K / L), fusion move, and enemy species maps onto 3 clean
// real-time combat traits (Guard Break, Armor Pierce, Elemental Status) with zero
// hidden rock-paper-scissors immunity walls.
