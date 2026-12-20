const CHAR_VFX_PROFILES = {
  steven:         { color: '#ff6097', accent: '#fbcfe8', shape: 'petal' },
  rose:           { color: '#f43f5e', accent: '#ffe4e6', shape: 'petal' },
  garnet:         { color: '#ef4444', accent: '#60a5fa', shape: 'electric' },
  amethyst:       { color: '#c084fc', accent: '#f3e8ff', shape: 'whip' },
  pearl:          { color: '#22d3ee', accent: '#e0f2fe', shape: 'prism' },
  bismuth:        { color: '#f97316', accent: '#fde047', shape: 'ember' },
  peridot:        { color: '#84cc16', accent: '#d9f99d', shape: 'ferro' },
  lapis:          { color: '#38bdf8', accent: '#bae6fd', shape: 'droplet' },
  connie:         { color: '#f472b6', accent: '#f8fafc', shape: 'glint' },
  jasper:         { color: '#ea580c', accent: '#fde047', shape: 'flame' },
  stevonnie:      { color: '#f472b6', accent: '#e2e8f0', shape: 'glint',    fusionMotif: 'stevonnie' },
  opal:           { color: '#67e8f9', accent: '#f0f9ff', shape: 'prism',    fusionMotif: 'opal' },
  smoky:          { color: '#a855f7', accent: '#fde047', shape: 'whip',     fusionMotif: 'smoky' },
  rainbow2:       { color: '#67e8f9', accent: '#f472b6', shape: 'prism',    fusionMotif: 'rainbow' },
  rainbowclassic: { color: '#f9a8d4', accent: '#a5f3fc', shape: 'prism',    fusionMotif: 'rainbowClassic' },
  sunstone:       { color: '#fb923c', accent: '#fde047', shape: 'flame',    fusionMotif: 'sunstone' },
  sugilite:       { color: '#9333ea', accent: '#ef4444', shape: 'whip',     fusionMotif: 'sugilite' },
  sardonyx:       { color: '#fde047', accent: '#f43f5e', shape: 'electric', fusionMotif: 'sardonyx' },
  malachite:      { color: '#14b8a6', accent: '#bae6fd', shape: 'droplet',  fusionMotif: 'malachite' }
};

class ParticleSystem {
  constructor() {
    this.particles = [];
    this.texts = [];
    this.callouts = [];
    this._calloutLastAt = {};
    this.quality = 'high';
    this.maxParticles = 140;
    this.particleScale = 1.0;
    this.glowEnabled = true;
  }

  setQualityPreset(tier = 'high') {
    const t = (tier === 'low' || tier === 'medium' || tier === 'high') ? tier : 'high';
    this.quality = t;
    if (t === 'low') {
      this.maxParticles = 50;
      this.particleScale = 0.35;
      this.glowEnabled = false;
    } else if (t === 'medium') {
      this.maxParticles = 90;
      this.particleScale = 0.62;
      this.glowEnabled = true;
    } else {
      this.maxParticles = 140;
      this.particleScale = 0.85;
      this.glowEnabled = true;
    }
  }

  _room(desired = 1) {
    const cap = this.maxParticles || 140;
    const want = Math.min(cap, Math.max(0, desired));
    if (want <= 0) return 0;
    const overflow = (this.particles.length + want) - cap;
    if (overflow > 0) {
      this.particles.splice(0, Math.min(this.particles.length, overflow));
    }
    return want;
  }

  addSparkle(x, y, color = '#ffd700', count = 8, speed = 4) {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    const n = this._room(Math.max(1, Math.round(count * (this.particleScale || 1))));
    if (n <= 0) return;
    for (let i = 0; i < n; i++) {
      const angle = (Math.PI * 2 * i) / n + (Math.random() - 0.5);
      const spd = (Math.random() * 0.7 + 0.3) * speed;
      const isFour = i % 2 === 0;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 1,
        life: 1.0,
        decay: Math.random() * 0.03 + 0.02,
        color,
        size: Math.random() * 4 + 3.2,
        angle: Math.random() * Math.PI * 0.5,
        isStar: isFour || Math.random() > 0.35,
        fourPoint: isFour,
        celOutline: isFour
      });
    }
  }

  addImpactSparks(x, y, dirX = 1, color = '#ffd700', count = 12) {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    const baseAngle = dirX >= 0 ? 0 : Math.PI;
    const scaled = Math.max(1, Math.round(count * (this.particleScale || 1)));
    const heavySpark = count >= 10;

    // Crisp 4-point cartoon star core at impact origin
    this.addHitSpark(x, y, color, heavySpark ? 20 : 15, baseAngle + (Math.random() - 0.5) * 0.35);

    const room = this._room(scaled);
    if (room <= 0) return;
    const streakCount = Math.max(1, Math.floor(room * 0.45));
    const starCount = room - streakCount;

    for (let i = 0; i < streakCount; i++) {
      const angle = baseAngle + (Math.random() - 0.5) * 1.35;
      const spd = 6.0 + Math.random() * 5.2;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - (Math.random() * 1.4 + 0.5),
        angle,
        length: (heavySpark ? 22 : 16) + Math.random() * 10,
        width: heavySpark ? 2.5 : 2.0,
        color: i % 3 === 0 ? '#ffffff' : color,
        celOutline: heavySpark,
        life: 0.40,
        decay: 0.056,
        isImpactStreak: true
      });
    }

    for (let i = 0; i < starCount; i++) {
      const angle = baseAngle + (Math.random() - 0.5) * 1.45 - 0.18;
      const spd = Math.random() * 7.5 + 3.8;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - (Math.random() * 2.2 + 1.0),
        life: 0.92,
        decay: Math.random() * 0.045 + 0.032,
        color: i % 3 === 0 ? '#ffffff' : color,
        size: Math.random() * 4.5 + 3.4,
        angle: Math.random() * Math.PI * 0.5,
        isStar: true,
        fourPoint: true,
        celOutline: true
      });
    }
  }

  _getCharVfxProfile(charId) {
    if (!charId) return null;
    const key = String(charId).toLowerCase();
    return CHAR_VFX_PROFILES[key] || null;
  }

  // Directional 4-point sharp cel-shaded cartoon hit spark (optional charId for character-matched shape)
  addHitSpark(x, y, color = '#fde047', size = 18, angle = Math.PI / 4, charId = null) {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    const prof = this._getCharVfxProfile(charId);
    this.particles.push({
      x, y,
      vx: 0, vy: 0,
      size,
      angle,
      color: color || (prof ? prof.color : '#fde047'),
      accentColor: prof ? prof.accent : null,
      sparkShape: prof ? prof.shape : null,
      celOutline: true,
      heavy: size >= 24,
      life: 1.0,
      decay: 0.11,
      isHitSpark: true
    });
  }

  // Kinetic Hit Burst: differentiated light vs heavy vs crit impact choreography
  addImpactBurst(x, y, dirX = 1, color = '#fde047', tier = 'light', charId = null) {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    const scale = this.particleScale || 1;
    const facing = dirX >= 0 ? 1 : -1;
    const baseAngle = facing >= 0 ? 0 : Math.PI;
    const isCrit = tier === 'crit';
    const isHeavy = tier === 'heavy' || isCrit;

    // 1. Sharp 4-point cartoon star core(s) with crisp dark-ink cel outline
    this.addHitSpark(x, y, isCrit ? '#fde047' : color, isCrit ? 36 : (isHeavy ? 27 : 17), (Math.random() - 0.5) * 0.55, charId);
    if (isHeavy) {
      this.addHitSpark(x, y, '#ffffff', isCrit ? 25 : 19, Math.PI / 4 + (Math.random() - 0.5) * 0.3, charId);
    }

    // 2. Crisp expanding shockwave ring(s) with dual-ring cel contrast
    if (isCrit) {
      this._addStyledRing(x, y, 122, '#fde047', 4.2, true, true, charId);
      this._addStyledRing(x, y, 82, '#ffffff', 2.4, false, true, charId);
      this.addImpactFrame(x, y, color, 136);
    } else if (isHeavy) {
      this._addStyledRing(x, y, 90, color, 3.2, true, true, charId);
    } else {
      this._addStyledRing(x, y, 42, color, 2.0, false, false, charId);
    }

    // 3. Tapered speed-line impact streaks
    const streakTarget = Math.max(2, Math.round((isCrit ? 8 : (isHeavy ? 6 : 4)) * scale));
    const streakCount = this._room(streakTarget);
    for (let i = 0; i < streakCount; i++) {
      const spread = isHeavy ? 1.68 : 1.1;
      const ang = baseAngle + (Math.random() - 0.5) * spread;
      const spd = (isCrit ? 10.8 : (isHeavy ? 8.4 : 5.6)) + Math.random() * 4.5;
      this.particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (Math.random() * 1.2),
        angle: ang,
        length: (isCrit ? 32 : (isHeavy ? 24 : 14)) + Math.random() * 10,
        width: isCrit ? 3.2 : (isHeavy ? 2.5 : 1.8),
        color: (i % 3 === 0) ? '#ffffff' : (isCrit && i % 3 === 1 ? '#fde047' : color),
        celOutline: isHeavy,
        life: isHeavy ? 0.44 : 0.34,
        decay: isHeavy ? 0.052 : 0.062,
        isImpactStreak: true
      });
    }

    // 4. Faceted 4-point cel sparks for heavy/crit tail
    if (isHeavy) {
      const emberTarget = Math.max(2, Math.round((isCrit ? 6 : 4) * scale));
      const emberCount = this._room(emberTarget);
      for (let i = 0; i < emberCount; i++) {
        const ang = baseAngle + (Math.random() - 0.5) * 2.1;
        const spd = 2.8 + Math.random() * 5.2;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 1.5,
          size: (isCrit ? 5.2 : 4.0) + Math.random() * 2.2,
          angle: Math.random() * Math.PI * 0.5,
          color: i % 2 === 0 ? '#ffffff' : (isCrit ? '#fde047' : color),
          life: 0.85,
          decay: 0.032,
          isStar: true,
          fourPoint: true,
          celOutline: true
        });
      }
    }
  }

  _addStyledRing(x, y, maxRadius, color, width, dualRing = false, celOutline = false, charId = null) {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    const prof = this._getCharVfxProfile(charId);
    this.particles.push({
      x, y,
      vx: 0, vy: 0,
      radius: 8,
      maxRadius,
      growSpeed: maxRadius * 4.6,
      color,
      accentColor: prof ? prof.accent : null,
      ringShape: prof ? prof.shape : null,
      width,
      dualRing,
      celOutline,
      life: 1.0,
      decay: 0.048,
      isShockwaveRing: true
    });
  }

  // Front-Guard Shield Shatter VFX: flying energy shards + expanding shatter ring
  addGuardShatterVFX(x, y, color = '#38bdf8') {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    const scale = this.particleScale || 1;
    this._addStyledRing(x, y, 130, color, 4.2, true, true);
    this.addShockwaveRing(x, y, 85, '#ffffff', 2.8);
    this.addHitSpark(x, y, '#ffffff', 30, 0);
    const shardCount = this._room(Math.max(4, Math.round(14 * scale)));
    for (let i = 0; i < shardCount; i++) {
      const ang = (i / shardCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const spd = 4.5 + Math.random() * 6.5;
      this.particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 2.2,
        gravity: 0.28,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.42,
        size: 5 + Math.random() * 5,
        color: i % 3 === 0 ? '#ffffff' : color,
        life: 0.95,
        decay: 0.028,
        isDebris: true
      });
    }
  }

  // Hyper-Armor Clang VFX: crisp metallic cross sparks + amber ring
  addArmorClangVFX(x, y, color = '#fbbf24') {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    this.addHitSpark(x, y, color, 20, Math.PI / 4);
    this._addStyledRing(x, y, 56, color, 2.5, false, true);
    const count = this._room(Math.max(2, Math.round(6 * (this.particleScale || 1))));
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 3.5 + Math.random() * 4.5;
      this.particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.2,
        angle: ang,
        length: 14 + Math.random() * 8,
        width: 2.2,
        color: i % 2 === 0 ? '#ffffff' : color,
        celOutline: true,
        life: 0.42,
        decay: 0.055,
        isImpactStreak: true
      });
    }
  }

  addPerfectParryVFX(x, y) {
    this.addParryClash(x, y, '#fde047');
  }

  // Parry Clash: X-blade flash lines, 4-point star flares, segmented broken ring arcs & spark spray
  addParryClash(x, y, color = '#fde047') {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    this._addStyledRing(x, y, 160, color, 4.5, true, true);
    this.addShockwaveRing(x, y, 95, '#ffffff', 3.0);
    // Crossing X-edge flash
    const edgeCount = this._room(4);
    const edgeAngles = [-0.62, Math.PI + 0.62, 0.62, Math.PI - 0.62];
    for (let i = 0; i < edgeCount; i++) {
      this.particles.push({
        x, y,
        vx: 0, vy: 0,
        angle: edgeAngles[i],
        length: 52,
        color,
        life: 0.42,
        decay: 0.055,
        isClashEdge: true
      });
    }
    // Segmented broken ring arcs
    const arcCount = this._room(6);
    for (let i = 0; i < arcCount; i++) {
      this.particles.push({
        x, y,
        vx: 0, vy: 0,
        radius: 18,
        growSpeed: 210,
        startAngle: (i / 6) * Math.PI * 2 + 0.1,
        endAngle: (i / 6) * Math.PI * 2 + 0.58,
        color: i % 2 === 0 ? '#ffffff' : color,
        width: 3.5,
        life: 0.48,
        decay: 0.045,
        isBrokenArc: true
      });
    }
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
      this.addHitSpark(x + Math.cos(a) * 32, y + Math.sin(a) * 32, color, 24, a);
    }
    this.addImpactFrame(x, y, color, 175);
    this.addSparkle(x, y, '#ffffff', 20, 8);
  }

  // Cel-Anime Impact Frame: high-contrast spiky core + radial burst speed wedges for finishers & crits
  addImpactFrame(x, y, color = '#ffffff', radius = 185) {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    this.particles.push({
      x, y,
      vx: 0, vy: 0,
      radius,
      color,
      phase: Math.random() * Math.PI * 2,
      life: 0.24,
      decay: 0.048,
      isImpactFrame: true
    });
  }

  // Collect Burst: pop flash + 4-way cross flare + dual snap rings + curving-path twinkles
  addCollectBurst(x, y, color = '#ff86e6') {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    this.addHitSpark(x, y, '#ffffff', 24, 0);
    this.addShockwaveRing(x, y, 68, '#ffffff', 2.2);
    this.addShockwaveRing(x, y, 48, color, 3.2);
    const n = this._room(12);
    for (let i = 0; i < n; i++) {
      const a = (i / Math.max(1, n)) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const spd = 4.2 + Math.random() * 2.8;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 0.6,
        turn: (i % 2 === 0 ? 1 : -1) * 0.08,
        size: i % 3 === 0 ? 5.2 : 3.4,
        color: i % 4 === 0 ? '#ffffff' : color,
        life: 0.85,
        decay: 0.032,
        isCurvingTwinkle: true
      });
    }
  }

  // Heavy Landing: dual expanding floor cel shockwaves + rising grit chips & cartoon dust puffs
  addHeavyLanding(x, y, color = '#e2e8f0') {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    this._addStyledRing(x, y, 108, '#ffffff', 3.4, true, true);
    this._addStyledRing(x, y, 76, color, 5.0, true, true);
    this.addDebris(x, y, '#94a3b8', 10);
    const n = this._room(Math.max(4, Math.round(10 * (this.particleScale || 1))));
    for (let i = 0; i < n; i++) {
      const s = i % 2 === 0 ? 1 : -1;
      this.particles.push({
        x: x + s * (4 + Math.random() * 10),
        y: y - 3 - Math.random() * 4,
        vx: s * (2.5 + Math.random() * 4.5),
        vy: -0.6 - Math.random() * 1.4,
        size: 7 + Math.random() * 6,
        color: i % 3 === 0 ? '#ffffff' : color,
        life: 0.72,
        decay: 0.035,
        isCloud: true
      });
    }
  }

  // Shield Block Lattice Dome Ripple
  addShieldBlockRipple(x, y, facing = 1, color = '#62c8f4') {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    this.particles.push({
      x: x + facing * 14,
      y,
      vx: 0, vy: 0,
      facing,
      color,
      radius: 44,
      life: 0.55,
      decay: 0.042,
      isShieldDomeRipple: true
    });
    this.addImpactSparks(x + facing * 28, y - 6, -facing, '#ffe26b', 10);
  }

  // Double Slash X-Cross
  addDoubleSlashX(x, y, facing = 1, color = '#ff86a6') {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    const edgeAngles = [-0.68 * facing, 0.68 * facing];
    const edgeCount = this._room(2);
    for (let i = 0; i < edgeCount; i++) {
      this.particles.push({
        x: x + facing * 22,
        y,
        vx: facing * 1.2,
        vy: 0,
        angle: edgeAngles[i],
        length: 58,
        color,
        life: 0.36,
        decay: 0.05,
        isClashEdge: true
      });
    }
    this.addHitSpark(x + facing * 22, y, color, 26, Math.PI / 4);
    this.addImpactSparks(x + facing * 26, y, facing, color, 10);
  }

  // Dash After-Image & Speed Streaks
  addDashAfterImage(x, y, facing = 1, color = '#38bdf8') {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    const n = this._room(5);
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x: x - facing * (8 + i * 10),
        y: y - 16 - i * 8,
        vx: -facing * (1.5 + Math.random() * 1.5),
        vy: 0,
        length: 26 + Math.random() * 18,
        height: 2.8,
        facing: -facing,
        color: i % 2 === 0 ? '#ffffff' : color,
        celOutline: true,
        life: 0.32,
        decay: 0.045,
        isSpeedStreak: true
      });
    }
    this.addSparkle(x, y - 18, color, 8, 4.5);
  }

  // Radiant Victory Light Rays
  addVictoryLightRays(x, y, color = '#ffd700', rayCount = 14) {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    const n = this._room(rayCount);
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x, y,
        vx: 0, vy: 0,
        angle: (i / Math.max(1, n)) * Math.PI * 2,
        rotSpeed: 0.65,
        length: 260,
        width: 22,
        color,
        life: 1.6,
        decay: 0.016,
        isVictoryRay: true
      });
    }
  }

  // Crisp Cel-Shaded Thrust / Lance Pierce VFX
  addThrustPierce(x, y, facing = 1, color = '#38bdf8') {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    const dir = facing >= 0 ? 1 : -1;
    this.addHitSpark(x + dir * 28, y, color, 28, 0);
    const streakCount = this._room(Math.max(2, Math.round(5 * (this.particleScale || 1))));
    for (let i = 0; i < streakCount; i++) {
      const yOff = (i - (streakCount - 1) * 0.5) * 6.5;
      this.particles.push({
        x: x - dir * (i * 7),
        y: y + yOff,
        vx: dir * (4.2 + Math.random() * 2.4),
        vy: 0,
        length: (i === Math.floor(streakCount / 2) ? 44 : 28) + Math.random() * 14,
        height: i === Math.floor(streakCount / 2) ? 3.8 : 2.4,
        facing: dir,
        color: i % 2 === 0 ? color : '#ffffff',
        celOutline: true,
        life: 0.30,
        decay: 0.046,
        isSpeedStreak: true
      });
    }
    if (this.particles.length < (this.maxParticles || 140)) {
      this.particles.push({
        x: x + dir * 18,
        y,
        vx: 0, vy: 0,
        radius: 12,
        growSpeed: 84,
        color,
        dualRing: true,
        life: 0.28,
        decay: 0.042,
        isPierceRing: true
      });
    }
  }

  addWhipSnap(x, y, facing = 1, color = '#c084fc') {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    this.addHitSpark(x, y, color, 24, Math.PI / 4);
    this._addStyledRing(x, y, 65, color, 3.2, true, true);
    const n = this._room(8);
    for (let i = 0; i < n; i++) {
      const a = (Math.random() - 0.5) * 1.2 + (facing === 1 ? 0 : Math.PI);
      const spd = Math.random() * 4.5 + 2.0;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: Math.random() * 3.5 + 2.6,
        angle: Math.random() * Math.PI * 0.5,
        color: i % 2 === 0 ? '#ffffff' : color,
        life: 0.45,
        decay: 0.038,
        isStar: true,
        fourPoint: true,
        celOutline: true
      });
    }
  }

  // Heavy Ground Impact Shockwave: dual-ring cel ellipse + fissures + rising debris chips + poof
  addHammerQuake(x, y, color = '#f97316') {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    this._addStyledRing(x, y, 145, color, 4.4, true, true);
    this.addGroundFissure(x - 36, y, 72, color);
    this.addGroundFissure(x + 36, y, 72, color);
    this.addDebris(x, y, '#94a3b8', 11);
    this.addHitSpark(x, y - 8, '#fde047', 26, 0);
    // Compact twin dust puffs without flooding the budget
    const puffRoom = this._room(4);
    for (let i = 0; i < puffRoom; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      this.particles.push({
        x: x + side * (22 + i * 6),
        y: y - 4,
        vx: side * (1.8 + Math.random() * 2.2),
        vy: -0.7 - Math.random() * 1.2,
        life: 0.72,
        decay: 0.036,
        color: i < 2 ? '#e2e8f0' : '#ffffff',
        size: 9 + Math.random() * 5,
        isCloud: true
      });
    }
  }

  // Stylized Hydro Stream: oriented cel water droplets + tapered hydro streaks + prism sparkles
  addWaterStream(x, y, facing = 1, color = '#38bdf8') {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    const dir = facing >= 0 ? 1 : -1;
    const dropCount = this._room(Math.max(2, Math.round(7 * (this.particleScale || 1))));
    for (let i = 0; i < dropCount; i++) {
      const a = (Math.random() - 0.5) * 0.65 + (dir === 1 ? 0 : Math.PI);
      const spd = Math.random() * 5.2 + 3.2;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 10,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 0.8,
        size: Math.random() * 4 + 3.0,
        color: i % 3 === 0 ? '#bae6fd' : color,
        celOutline: true,
        life: 0.56,
        decay: 0.034,
        isWaterDroplet: true
      });
    }
    const streakCount = this._room(2);
    for (let i = 0; i < streakCount; i++) {
      this.particles.push({
        x: x + dir * 6,
        y: y + (i === 0 ? -5 : 5),
        vx: dir * (5.2 + Math.random() * 1.8),
        vy: (i === 0 ? -0.6 : 0.6),
        length: 26 + Math.random() * 10,
        height: 2.5,
        facing: dir,
        color: '#e0f2fe',
        celOutline: true,
        life: 0.34,
        decay: 0.048,
        isSpeedStreak: true
      });
    }
    this.addSparkle(x, y, '#e0f2fe', 6, 3);
  }

  addLightningArc(x1, y1, x2, y2, color = '#facc15') {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    const points = [{ x: x1, y: y1 }];
    const steps = 5;
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      const lx = x1 + (x2 - x1) * t + (Math.random() - 0.5) * 24;
      const ly = y1 + (y2 - y1) * t + (Math.random() - 0.5) * 24;
      points.push({ x: lx, y: ly });
    }
    points.push({ x: x2, y: y2 });
    this.particles.push({
      x: x1, y: y1,
      x1, y1, points,
      vx: 0, vy: 0,
      color,
      life: 0.22,
      decay: 0.048,
      isLightningBolt: true
    });
  }

  // Fiery Cel Shockwave + Stylized Flame Tongues
  addFireRing(x, y, color = '#ea580c') {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    this._addStyledRing(x, y, 100, color, 3.8, true, true);
    const count = this._room(Math.max(4, Math.round(10 * (this.particleScale || 1))));
    for (let i = 0; i < count; i++) {
      const a = (i / Math.max(1, count)) * Math.PI * 2;
      const r = 22 + Math.random() * 20;
      this.particles.push({
        x: x + Math.cos(a) * r,
        y: y + Math.sin(a) * r * 0.35,
        vx: Math.cos(a) * 0.9,
        vy: -Math.random() * 2.4 - 0.9,
        size: Math.random() * 11 + 7,
        color,
        life: 0.58,
        decay: 0.036,
        isFlameTongue: true
      });
    }
  }

  // Healing Aura: rising dual-band cel halos + rose petals + faceted 4-point stars
  addHolyHeal(x, y, color = '#ff94ba') {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    const rings = this._room(3);
    for (let h = 0; h < rings; h++) {
      this.particles.push({
        x,
        y: y - h * 18,
        vx: 0, vy: 0,
        radius: 26 + h * 8,
        color,
        life: 0.68 - h * 0.1,
        decay: 0.032,
        isHolyHeal: true
      });
    }
    this.addRosePetals(x, y - 24, 8);
    // Clean faceted 4-point stars
    const starCount = this._room(Math.max(3, Math.round(10 * (this.particleScale || 1))));
    for (let i = 0; i < starCount; i++) {
      const angle = (Math.PI * 2 * i) / Math.max(1, starCount) + (Math.random() - 0.5) * 0.4;
      const spd = 1.6 + Math.random() * 2.8;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 26,
        y: y - 24 + (Math.random() - 0.5) * 18,
        vx: Math.cos(angle) * spd,
        vy: -Math.abs(Math.sin(angle) * spd) - 1.1,
        life: 0.95,
        decay: 0.024,
        color: i % 2 === 0 ? '#ffffff' : color,
        size: 4.5 + Math.random() * 3.5,
        angle: 0,
        isStar: true,
        fourPoint: true,
        celOutline: true
      });
    }
  }

  addRosePetals(x, y, count = 6) {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    const n = this._room(Math.max(1, Math.round(count * (this.particleScale || 1))));
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 24,
        y: y + (Math.random() - 0.5) * 20,
        vx: (Math.random() - 0.5) * 3,
        vy: Math.random() * -2 - 1,
        life: 1.0,
        decay: 0.02,
        color: i % 3 === 0 ? '#fb7185' : '#f43f5e',
        size: 5.5 + Math.random() * 2,
        isPetal: true,
        angle: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.15
      });
    }
  }

  addPoof(x, y, color = '#ffffff') {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    // Cartoon smoke puff ring + radial speed lines + 4-point sparkle burst
    const puffs = this._room(Math.max(4, Math.round(10 * (this.particleScale || 1))));
    for (let i = 0; i < puffs; i++) {
      const angle = (i / Math.max(1, puffs)) * Math.PI * 2 + (Math.random() - 0.5) * 0.28;
      const spd = Math.random() * 3.8 + 1.8;
      this.particles.push({
        x: x + Math.cos(angle) * 6,
        y: y + Math.sin(angle) * 6,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 0.5,
        life: 1.0,
        decay: 0.028,
        color: i % 2 === 0 ? color : '#ffffff',
        size: Math.random() * 14 + 10,
        isCloud: true
      });
      if (i % 2 === 0 && this.particles.length < (this.maxParticles || 140)) {
        this.particles.push({
          x: x + Math.cos(angle) * 14,
          y: y + Math.sin(angle) * 14,
          vx: Math.cos(angle) * 4.5,
          vy: Math.sin(angle) * 4.5,
          angle,
          length: 22,
          color: '#ffffff',
          life: 0.34,
          decay: 0.055,
          isClashEdge: true
        });
      }
    }
    this.addSparkle(x, y, '#ffcf33', 10, 6);
  }

  // Lightweight footstep / dash cartoon dust puffs (bounded by cap, zero shadowBlur)
  addDustPuff(x, y, dirX = -1, size = 1) {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    const count = this._room(Math.random() < 0.5 ? 2 : 3);
    if (count <= 0) return;
    const dir = dirX === 0 ? 0 : (dirX > 0 ? 1 : -1);
    const scale = Math.max(0.4, size || 1);
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + dir * (2 + i * 3) + (Math.random() - 0.5) * 6,
        y: y - 2 - Math.random() * 4,
        vx: dir * (0.7 + Math.random() * 1.1) + (Math.random() - 0.5) * 0.45,
        vy: -(0.35 + Math.random() * 0.55) * Math.min(1.5, scale),
        size: (4.5 + Math.random() * 3.5) * scale,
        color: i % 2 === 0 ? '#f1f5f9' : '#cbd5e1',
        life: 1.0,
        decay: 0.052 + Math.random() * 0.017,
        isCloud: true
      });
    }
  }

  // Heavy-hit launch smoke trail puff + occasional directional speed-streak (bounded by cap, zero shadowBlur)
  addLaunchSmokePuff(x, y, vx = 0, vy = 0, tintColor = '#e2e8f0') {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    const emitStreak = Math.random() < 0.42;
    const room = this._room(emitStreak ? 2 : 1);
    if (room <= 0) return;
    const spd = Math.hypot(vx, vy) || 1;
    const nx = -vx / spd;
    const ny = -vy / spd;
    this.particles.push({
      x: x + (Math.random() - 0.5) * 8,
      y: y + (Math.random() - 0.5) * 8,
      vx: nx * (0.85 + Math.random() * 0.9) + (Math.random() - 0.5) * 0.45,
      vy: ny * (0.85 + Math.random() * 0.9) - 0.25,
      size: 7 + Math.random() * 6,
      color: (tintColor && Math.random() < 0.35) ? tintColor : '#ffffff',
      life: 0.78,
      decay: 0.05,
      isCloud: true
    });
    if (room >= 2) {
      const dir = vx >= 0 ? -1 : 1;
      this.particles.push({
        x: x + nx * 6,
        y: y + (Math.random() - 0.5) * 10,
        vx: nx * 2.2,
        vy: ny * 2.2,
        length: 14 + Math.random() * 12,
        height: 2.2,
        facing: dir,
        color: Math.random() < 0.5 ? '#ffffff' : (tintColor || '#f1f5f9'),
        celOutline: true,
        life: 0.34,
        decay: 0.058,
        isSpeedStreak: true
      });
    }
  }

  // Arena wall-bounce vertical elliptical shock-ring + 3 radial cel-sparks (zero shadowBlur)
  addWallBounceRing(x, y, normalX = 1, color = '#fde047') {
    const dir = normalX >= 0 ? 1 : -1;
    const room = this._room(4);
    if (room <= 0) return;
    this.particles.push({
      x: x + dir * 4,
      y,
      vx: 0,
      vy: 0,
      radius: 14,
      growSpeed: 155,
      color: color || '#fde047',
      dualRing: true,
      life: 0.44,
      decay: 0.042,
      isPierceRing: true
    });
    const sparkCount = Math.min(3, room - 1);
    const baseAngle = dir >= 0 ? 0 : Math.PI;
    for (let i = 0; i < sparkCount; i++) {
      const ang = baseAngle + (i - 1) * 0.58 + (Math.random() - 0.5) * 0.22;
      const spd = 4.6 + Math.random() * 3.4;
      this.particles.push({
        x: x + dir * 6,
        y: y + (i - 1) * 8,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.8,
        size: 4.6 + Math.random() * 2.4,
        angle: Math.random() * Math.PI * 0.5,
        color: i === 1 ? '#ffffff' : (color || '#fde047'),
        life: 0.72,
        decay: 0.044,
        isStar: true,
        fourPoint: true,
        celOutline: true
      });
    }
  }

  // Dramatic Boss KO Lightning Flash: cel-outlined jagged crimson/white diagonal bolt + radial impact ring (zero shadowBlur)
  addBossKOLightning(x, y, color = '#f43f5e') {
    if (this._room(1) <= 0) return;
    const diagSign = Math.random() < 0.5 ? 1 : -1;
    const halfW = 148;
    const halfH = 132 * diagSign;
    const steps = 8;
    const points = [];
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const bx = x + (t - 0.5) * 2 * halfW;
      const by = y + (t - 0.5) * 2 * halfH;
      const edgeFade = (s === 0 || s === steps) ? 0 : 1;
      const jag = edgeFade * ((s % 2 === 0 ? 1 : -1) * (16 + Math.random() * 18));
      points.push({
        x: bx - jag * 0.65 * diagSign,
        y: by + jag * 0.75
      });
    }
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      points,
      radius: 22,
      growSpeed: 360,
      color: color || '#f43f5e',
      life: 1.0,
      decay: 0.044,
      isBossKOLightning: true
    });
  }

  addExplosion(x, y, color = '#f97316', count = 22) {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    this._addStyledRing(x, y, 115, color, 3.8, true, true);
    const n = this._room(Math.max(4, Math.round(count * (this.particleScale || 1))));
    for (let i = 0; i < n; i++) {
      const angle = (Math.PI * 2 * i) / Math.max(1, n) + (Math.random() - 0.5) * 0.4;
      const spd = Math.random() * 4.5 + 2.5;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 16,
        y: y + (Math.random() - 0.5) * 16,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 0.6,
        life: 1.0,
        decay: 0.032,
        color: (i % 3 === 0) ? '#ffd700' : (i % 3 === 1 ? color : '#ffffff'),
        size: Math.random() * 15 + 9,
        isCloud: true
      });
    }
    this.addSparkle(x, y, '#ffd700', 12, 7);
  }

  // Sweeping Cel-Shaded Weapon Slash Arc + Trailing 4-Point Stars
  addSlashArc(x, y, facing = 1, color = '#38bdf8') {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    const dir = facing >= 0 ? 1 : -1;
    this.addCelSlashSmear(x, y, 46, -1.15, 0.95, color, '#ffffff', dir);
    const n = this._room(Math.max(2, Math.round(6 * (this.particleScale || 1))));
    for (let i = 0; i < n; i++) {
      const angle = (-0.65 + i * 0.24) * dir;
      const dist = 34 + i * 4;
      this.particles.push({
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        vx: dir * (Math.random() * 2.2 + 1.1),
        vy: (Math.random() - 0.5) * 1.5,
        life: 0.62,
        decay: 0.052,
        color: (i % 2 === 0) ? color : '#ffffff',
        size: 4.5 + (3 - Math.abs(i - 2.5)),
        angle: 0,
        isStar: true,
        fourPoint: true,
        celOutline: true
      });
    }
  }

  addShockwaveRing(x, y, maxRadius = 80, color = '#fbbf24', width = 3, charId = null) {
    this._addStyledRing(x, y, maxRadius, color, width, width >= 3.0, width >= 2.8, charId);
  }

  // Gem Surge / Overdrive Transformation: 3-4 rising translucent cel-shaded Diamond Energy Pillars + shockwave + 4-point stars
  addSurgeTransformation(x, y, charId = 'steven') {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    const prof = this._getCharVfxProfile(charId);
    const key = charId ? String(charId).toLowerCase() : 'steven';
    const odTheme = (typeof OVERDRIVE_THEMES !== 'undefined' && OVERDRIVE_THEMES[key]) ? OVERDRIVE_THEMES[key] : null;
    const col = (odTheme && odTheme.color) || (prof && prof.color) || '#ff4d9e';
    const acc = (prof && prof.accent) || '#fbcfe8';

    // Crisp ground shockwave ring at hero base
    this.addShockwaveRing(x, y, 118, col, 3.8, charId);

    // 3-4 vertical rising translucent cel-shaded Diamond Energy Pillars (0.48s duration)
    const desiredPillars = (this.particleScale || 1) < 0.5 ? 3 : 4;
    const pillarCount = this._room(desiredPillars);
    const offsets = pillarCount <= 3 ? [-24, 0, 24] : [-30, -10, 10, 30];
    for (let i = 0; i < pillarCount; i++) {
      const isInner = pillarCount === 4 ? (i === 1 || i === 2) : (i === 1);
      this.particles.push({
        x: x + offsets[i],
        y: y - 4,
        vx: 0,
        vy: isInner ? -2.4 : -1.9,
        width: isInner ? 16 : 12,
        height: isInner ? 114 : 88,
        color: col,
        accentColor: acc,
        life: 1.0,
        decay: 0.0347,
        isSurgePillar: true
      });
    }

    // Faceted 4-point diamond stars spiraling upward
    const starTarget = Math.max(3, Math.round(8 * (this.particleScale || 1)));
    const starCount = this._room(starTarget);
    for (let i = 0; i < starCount; i++) {
      const side = (i % 2 === 0 ? 1 : -1);
      this.particles.push({
        x: x + side * (8 + Math.random() * 28),
        y: y - 12 - Math.random() * 64,
        vx: side * (0.7 + Math.random() * 1.4),
        vy: -(1.8 + Math.random() * 2.4),
        life: 0.92,
        decay: 0.032,
        color: i % 3 === 0 ? '#ffffff' : (i % 2 === 0 ? acc : col),
        size: 4.5 + Math.random() * 2.8,
        angle: Math.random() * Math.PI * 0.5,
        isStar: true,
        fourPoint: true,
        celOutline: true
      });
    }
  }

  // Super-Move Radial Speed-Burst Showcase for [V] Ultimate (6-8 tapered radial star-rays + twin shockwave rings + skill burst)
  addUltimateShowcase(x, y, charId = 'steven', facing = 1) {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    const prof = this._getCharVfxProfile(charId) || { color: '#fde047', accent: '#ffffff', shape: 'prism' };
    const col = prof.color;
    const acc = prof.accent;
    const dir = facing >= 0 ? 1 : -1;

    // Twin expanding cel-shaded shockwave rings
    this._addStyledRing(x, y, 165, col, 4.4, true, true, charId);
    this._addStyledRing(x, y, 112, acc, 3.2, false, true, charId);

    // 6-8 crisp tapered radial star-rays
    const desiredRays = (this.particleScale || 1) < 0.5 ? 6 : 8;
    const rayCount = this._room(desiredRays);
    const angleOffset = dir > 0 ? 0.14 : -0.14;
    for (let i = 0; i < rayCount; i++) {
      const ang = (i / Math.max(1, rayCount)) * Math.PI * 2 + angleOffset;
      this.particles.push({
        x, y,
        vx: 0, vy: 0,
        angle: ang,
        rotSpeed: dir * 0.22,
        length: (i % 2 === 0 ? 118 : 92),
        width: (i % 2 === 0 ? 9.5 : 6.8),
        color: i % 2 === 0 ? col : acc,
        life: 1.0,
        decay: 0.048,
        isUltimateRay: true
      });
    }

    // Character-matched skill burst layered at burst core
    this.addSkillBurst(x, y, charId, facing);
  }

  // Character-matched cartoon skill burst (bounded by maxParticles, zero shadowBlur)
  addSkillBurst(x, y, charId = 'steven', facing = 1) {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    const prof = this._getCharVfxProfile(charId) || { color: '#fde047', accent: '#ffffff', shape: 'prism' };
    const dir = facing >= 0 ? 1 : -1;
    const baseAngle = dir >= 0 ? 0 : Math.PI;
    const shape = prof.shape;
    const col = prof.color;
    const acc = prof.accent;

    // Central character-matched spark + expanding shockwave ring
    this.addHitSpark(x, y, col, 24, Math.PI / 4, charId);
    this.addShockwaveRing(x, y, 76, col, 3.2, charId);

    if (prof.fusionMotif) {
      this.addShockwaveRing(x, y, 52, acc, 2.2, charId);
      this._addFusionSkillBurst(x, y, prof, dir, baseAngle);
      return;
    }

    const n = this._room(Math.max(2, Math.round(7 * (this.particleScale || 1))));
    if (n <= 0) return;

    if (shape === 'petal') {
      const petals = Math.max(2, Math.ceil(n * 0.65));
      for (let i = 0; i < petals; i++) {
        const ang = baseAngle + (Math.random() - 0.5) * 1.9;
        const spd = 2.4 + Math.random() * 3.4;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 14,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 1.2,
          life: 0.92,
          decay: 0.025,
          color: i % 2 === 0 ? col : acc,
          size: 5.2 + Math.random() * 2.2,
          isPetal: true,
          angle: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 0.16
        });
      }
      for (let i = petals; i < n; i++) {
        const ang = (i / Math.max(1, n - petals)) * Math.PI * 2;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * 3.5,
          vy: Math.sin(ang) * 3.5 - 0.8,
          life: 0.72,
          decay: 0.036,
          color: '#ffffff',
          size: 4.5,
          angle: 0,
          isStar: true,
          fourPoint: true,
          celOutline: true
        });
      }
    } else if (shape === 'electric') {
      const arcs = Math.min(2, n);
      for (let i = 0; i < arcs; i++) {
        const ang = baseAngle + (i === 0 ? -0.42 : 0.42) + (Math.random() - 0.5) * 0.35;
        const dist = 42 + Math.random() * 22;
        this.addLightningArc(x, y, x + Math.cos(ang) * dist, y + Math.sin(ang) * dist, i === 0 ? '#fde047' : acc);
      }
      for (let i = arcs; i < n; i++) {
        const ang = baseAngle + (Math.random() - 0.5) * 1.8;
        const spd = 5.5 + Math.random() * 4.0;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          angle: ang,
          length: 18 + Math.random() * 10,
          width: 2.4,
          color: i % 2 === 0 ? col : acc,
          celOutline: true,
          life: 0.36,
          decay: 0.052,
          isImpactStreak: true
        });
      }
    } else if (shape === 'whip') {
      const ribbons = Math.min(2, n);
      this.addEnergyRibbon(x, y, dir, col, acc, ribbons);
      for (let i = ribbons; i < n; i++) {
        const ang = baseAngle + (Math.random() - 0.5) * 1.7;
        const spd = 3.2 + Math.random() * 4.2;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.6,
          life: 0.62,
          decay: 0.04,
          color: i % 2 === 0 ? col : acc,
          size: 4.2 + Math.random() * 2.4,
          angle: Math.random() * Math.PI * 0.5,
          isStar: true,
          fourPoint: true,
          celOutline: true
        });
      }
    } else if (shape === 'prism') {
      for (let i = 0; i < n; i++) {
        const ang = baseAngle + (Math.random() - 0.5) * 1.65;
        const spd = 4.2 + Math.random() * 4.4;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.4,
          rot: ang,
          rotSpeed: (Math.random() - 0.5) * 0.22,
          size: 5.5 + Math.random() * 3.5,
          color: i % 3 === 0 ? '#ffffff' : col,
          accentColor: acc,
          life: 0.62,
          decay: 0.042,
          isPrismShard: true
        });
      }
    } else if (shape === 'ember' || shape === 'flame') {
      const flames = Math.max(2, Math.ceil(n * 0.55));
      for (let i = 0; i < flames; i++) {
        const ang = baseAngle + (Math.random() - 0.5) * 2.0;
        const spd = 2.6 + Math.random() * 3.6;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 16,
          y: y + (Math.random() - 0.5) * 12,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 1.4,
          size: 7.5 + Math.random() * 4.5,
          color: i % 2 === 0 ? col : acc,
          life: 0.54,
          decay: 0.038,
          isFlameTongue: true
        });
      }
      for (let i = flames; i < n; i++) {
        const ang = baseAngle + (Math.random() - 0.5) * 1.6;
        const spd = 5.0 + Math.random() * 4.5;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.6,
          angle: ang,
          length: 20 + Math.random() * 10,
          width: 2.6,
          color: i % 2 === 0 ? '#fde047' : col,
          celOutline: true,
          life: 0.38,
          decay: 0.05,
          isImpactStreak: true
        });
      }
    } else if (shape === 'ferro') {
      const bolts = n >= 4 ? 1 : 0;
      if (bolts > 0) {
        this.addLightningArc(x, y, x + dir * 44, y + (Math.random() - 0.5) * 28, col);
      }
      for (let i = bolts; i < n; i++) {
        const ang = baseAngle + (Math.random() - 0.5) * 1.7;
        const spd = 3.8 + Math.random() * 4.0;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          rot: ang,
          rotSpeed: (Math.random() - 0.5) * 0.25,
          size: 5.0 + Math.random() * 2.5,
          color: i % 2 === 0 ? col : acc,
          accentColor: '#ffffff',
          life: 0.58,
          decay: 0.042,
          isFerroSpark: true
        });
      }
    } else if (shape === 'droplet') {
      for (let i = 0; i < n; i++) {
        const ang = baseAngle + (Math.random() - 0.5) * 1.5;
        const spd = 3.6 + Math.random() * 4.2;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 10,
          y: y + (Math.random() - 0.5) * 10,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.9,
          size: 3.4 + Math.random() * 3.0,
          color: i % 3 === 0 ? acc : col,
          celOutline: true,
          life: 0.56,
          decay: 0.036,
          isWaterDroplet: true
        });
      }
    } else if (shape === 'glint') {
      for (let i = 0; i < n; i++) {
        const ang = baseAngle + (Math.random() - 0.5) * 1.35;
        const spd = 4.6 + Math.random() * 4.2;
        this.particles.push({
          x: x + dir * 10,
          y: y + (Math.random() - 0.5) * 14,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          angle: ang,
          size: 11 + Math.random() * 7,
          color: i % 2 === 0 ? col : acc,
          life: 0.42,
          decay: 0.048,
          isSwordGlint: true
        });
      }
    }
  }

  // Bespoke twin-gem fusion motifs for all 9 Fusions (bounded by maxParticles, zero shadowBlur)
  _addFusionSkillBurst(x, y, prof, dir, baseAngle) {
    const motif = prof.fusionMotif;
    const col = prof.color;
    const acc = prof.accent;
    const target = Math.max(2, Math.round(8 * (this.particleScale || 1)));

    if (motif === 'smoky') {
      this.addMotionArc(x, y, 32, acc, baseAngle - 1.05, baseAngle + 1.05);
      this.addEnergyRibbon(x, y, dir, col, acc, 2);
      const n = this._room(target);
      if (n <= 0) return;
      for (let i = 0; i < n; i++) {
        const ang = baseAngle + (Math.random() - 0.5) * 2.2;
        const spd = 3.2 + Math.random() * 4.2;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 14,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.6,
          life: 0.58,
          decay: 0.04,
          color: i % 2 === 0 ? acc : (i % 3 === 0 ? '#fda4af' : col),
          size: 4.4 + Math.random() * 2.4,
          angle: Math.random() * Math.PI * 0.5,
          isStar: true,
          fourPoint: true,
          celOutline: true
        });
      }
      return;
    }

    if (motif === 'sugilite') {
      this.addEnergyRibbon(x, y, dir, col, acc, 2);
      const n = this._room(target);
      if (n <= 0) return;
      const streaks = Math.max(1, Math.ceil(n * 0.5));
      for (let i = 0; i < streaks; i++) {
        const ang = baseAngle + (Math.random() - 0.5) * 1.75;
        const spd = 5.4 + Math.random() * 4.8;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.5,
          angle: ang,
          length: 22 + Math.random() * 10,
          width: 3.0,
          color: i % 2 === 0 ? acc : col,
          celOutline: true,
          life: 0.42,
          decay: 0.048,
          isImpactStreak: true
        });
      }
      for (let i = streaks; i < n; i++) {
        const ang = baseAngle + (Math.random() - 0.5) * 2.1;
        const spd = 3.4 + Math.random() * 3.8;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.8,
          life: 0.6,
          decay: 0.038,
          color: i % 2 === 0 ? col : acc,
          size: 4.8 + Math.random() * 2.2,
          angle: Math.random() * Math.PI * 0.5,
          isStar: true,
          fourPoint: true,
          celOutline: true
        });
      }
      return;
    }

    const n = this._room(target);
    if (n <= 0) return;

    if (motif === 'stevonnie') {
      const petals = Math.max(1, Math.ceil(n * 0.5));
      for (let i = 0; i < petals; i++) {
        const ang = baseAngle + (Math.random() - 0.5) * 1.9;
        const spd = 2.6 + Math.random() * 3.4;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 14,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 1.1,
          life: 0.9,
          decay: 0.026,
          color: i % 2 === 0 ? col : '#fb7185',
          size: 5.2 + Math.random() * 2.0,
          isPetal: true,
          angle: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 0.16
        });
      }
      for (let i = petals; i < n; i++) {
        const ang = baseAngle + (Math.random() - 0.5) * 1.35;
        const spd = 4.8 + Math.random() * 4.2;
        this.particles.push({
          x: x + dir * 10,
          y: y + (Math.random() - 0.5) * 14,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          angle: ang,
          size: 11 + Math.random() * 6,
          color: i % 2 === 0 ? acc : '#f8fafc',
          life: 0.44,
          decay: 0.046,
          isSwordGlint: true
        });
      }
    } else if (motif === 'opal') {
      const arrows = Math.max(1, Math.ceil(n * 0.5));
      for (let i = 0; i < arrows; i++) {
        const ang = baseAngle + (Math.random() - 0.5) * 1.15;
        const spd = 6.4 + Math.random() * 4.6;
        this.particles.push({
          x: x + dir * 8,
          y: y + (Math.random() - 0.5) * 14,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          angle: ang,
          length: 26 + Math.random() * 12,
          width: 2.6,
          color: i % 2 === 0 ? col : '#ffffff',
          celOutline: true,
          life: 0.38,
          decay: 0.052,
          isImpactStreak: true
        });
      }
      for (let i = arrows; i < n; i++) {
        const ang = baseAngle + (Math.random() - 0.5) * 1.7;
        const spd = 3.8 + Math.random() * 4.0;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.4,
          rot: ang,
          rotSpeed: (Math.random() - 0.5) * 0.24,
          size: 5.5 + Math.random() * 3.0,
          color: i % 2 === 0 ? '#ffffff' : col,
          accentColor: '#e9d5ff',
          life: 0.62,
          decay: 0.04,
          isPrismShard: true
        });
      }
    } else if (motif === 'rainbow' || motif === 'rainbowClassic') {
      const palette = motif === 'rainbowClassic'
        ? ['#f9a8d4', '#fef08a', '#a5f3fc', '#d8b4fe', '#bbf7d0']
        : ['#f472b6', '#fde047', '#67e8f9', '#c084fc', '#86efac'];
      const stars = Math.max(1, Math.ceil(n * 0.55));
      for (let i = 0; i < stars; i++) {
        const ang = (i / Math.max(1, stars)) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
        const spd = 3.4 + Math.random() * 3.8;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.7,
          life: 0.72,
          decay: 0.034,
          color: palette[i % palette.length],
          size: 4.6 + Math.random() * 2.4,
          angle: Math.random() * Math.PI * 0.5,
          isStar: true,
          fourPoint: true,
          celOutline: true
        });
      }
      for (let i = stars; i < n; i++) {
        const ang = baseAngle + (Math.random() - 0.5) * 2.2;
        const spd = 3.6 + Math.random() * 3.2;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.5,
          turn: (i % 2 === 0 ? 1 : -1) * 0.08,
          size: 3.8 + Math.random() * 1.8,
          color: palette[(i + 2) % palette.length],
          life: 0.78,
          decay: 0.034,
          isCurvingTwinkle: true
        });
      }
    } else if (motif === 'sunstone') {
      const flames = Math.max(1, Math.ceil(n * 0.55));
      for (let i = 0; i < flames; i++) {
        const ang = baseAngle + (Math.random() - 0.5) * 2.1;
        const spd = 2.8 + Math.random() * 3.8;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 16,
          y: y + (Math.random() - 0.5) * 12,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 1.5,
          size: 8.0 + Math.random() * 4.2,
          color: i % 2 === 0 ? col : '#f97316',
          life: 0.56,
          decay: 0.036,
          isFlameTongue: true
        });
      }
      for (let i = flames; i < n; i++) {
        const ang = baseAngle + (Math.random() - 0.5) * 1.8;
        const spd = 5.4 + Math.random() * 4.2;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.7,
          angle: ang,
          length: 22 + Math.random() * 10,
          width: 2.8,
          color: i % 2 === 0 ? acc : col,
          celOutline: true,
          life: 0.38,
          decay: 0.048,
          isImpactStreak: true
        });
      }
    } else if (motif === 'sardonyx') {
      const stars = Math.max(1, Math.ceil(n * 0.55));
      for (let i = 0; i < stars; i++) {
        const ang = (i / Math.max(1, stars)) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        const spd = 3.2 + Math.random() * 3.8;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.7,
          life: 0.68,
          decay: 0.036,
          color: i % 2 === 0 ? col : acc,
          size: 5.4 + Math.random() * 2.4,
          angle: 0,
          isStar: true,
          fourPoint: true,
          celOutline: true
        });
      }
      for (let i = stars; i < n; i++) {
        const ang = baseAngle + (Math.random() - 0.5) * 1.65;
        const spd = 4.4 + Math.random() * 4.0;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.3,
          rot: ang,
          rotSpeed: (Math.random() - 0.5) * 0.24,
          size: 6.0 + Math.random() * 3.0,
          color: i % 2 === 0 ? '#ffffff' : '#f472b6',
          accentColor: col,
          life: 0.58,
          decay: 0.042,
          isPrismShard: true
        });
      }
    } else if (motif === 'malachite') {
      const drops = Math.max(1, Math.ceil(n * 0.5));
      for (let i = 0; i < drops; i++) {
        const ang = baseAngle + (Math.random() - 0.5) * 1.8;
        const spd = 3.8 + Math.random() * 3.8;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 12,
          y: y + (Math.random() - 0.5) * 12,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.8,
          swirl: (i % 2 === 0 ? 1 : -1) * 0.09,
          size: 3.6 + Math.random() * 2.8,
          color: i % 2 === 0 ? col : '#2dd4bf',
          celOutline: true,
          life: 0.58,
          decay: 0.036,
          isWaterDroplet: true
        });
      }
      for (let i = drops; i < n; i++) {
        const ang = baseAngle + (Math.random() - 0.5) * 1.75;
        const spd = 4.2 + Math.random() * 4.2;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.4,
          rot: ang,
          rotSpeed: (Math.random() - 0.5) * 0.32,
          size: 5.8 + Math.random() * 3.2,
          color: i % 2 === 0 ? acc : '#e0f2fe',
          accentColor: '#ffffff',
          life: 0.62,
          decay: 0.04,
          isPrismShard: true
        });
      }
    }
  }

  addDebris(x, y, color = '#94a3b8', count = 8) {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    const n = this._room(Math.max(1, Math.round(count * (this.particleScale || 1))));
    for (let i = 0; i < n; i++) {
      const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.5;
      const spd = Math.random() * 240 + 100;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 20,
        y: y - Math.random() * 4,
        vx: Math.cos(ang) * spd * 0.016,
        vy: Math.sin(ang) * spd * 0.016,
        gravity: 0.42,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.35,
        size: Math.random() * 5 + 3.5,
        life: 1.0,
        decay: 0.034,
        color,
        isDebris: true
      });
    }
  }

  addGroundFissure(x, y, width = 60, color = '#fbbf24') {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    this.particles.push({
      x, y,
      vx: 0, vy: 0,
      width,
      color,
      life: 1.0,
      decay: 0.038,
      isFissure: true
    });
  }

  addHitSparks(x, y, color = '#ffd700', count = 10) {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    const n = this._room(Math.max(1, Math.round(count * (this.particleScale || 1))));
    if (n <= 0) return;
    this.addHitSpark(x, y, color, 16, Math.PI / 4);
    for (let i = 0; i < n; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = Math.random() * 4.2 + 2.2;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 0.8,
        life: 0.7,
        decay: 0.045,
        color: (i % 2 === 0) ? color : '#ffffff',
        size: Math.random() * 4 + 3,
        angle: Math.random() * Math.PI * 0.5,
        isStar: true,
        fourPoint: true,
        celOutline: true
      });
    }
  }

  // Zero-alloc Cel-Anime Sweeping Crescent Smear impact ribbon
  addCelSlashSmear(x, y, radius = 58, startAngle = -1.35, endAngle = 1.05, color = '#f472b6', accentColor = '#ffffff', dir = 1) {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    this.particles.push({
      x, y,
      vx: dir * 1.4,
      vy: 0,
      radius,
      startAngle,
      endAngle,
      facing: dir >= 0 ? 1 : -1,
      color,
      accentColor,
      life: 1.0,
      decay: 0.085,
      isCelSlashSmear: true
    });
  }

  // Lightweight cel-shaded motion arc for Jump / Roll / Fast-Fall / Evade trails (zero shadowBlur)
  addMotionArc(x, y, radius = 36, color = '#ffffff', startAngle = -Math.PI * 0.75, endAngle = Math.PI * 0.25) {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    const r = Math.max(8, radius || 36);
    const sa = typeof startAngle === 'number' ? startAngle : -Math.PI * 0.75;
    const ea = typeof endAngle === 'number' ? endAngle : Math.PI * 0.25;
    this.particles.push({
      x, y,
      vx: 0,
      vy: 0,
      radius: r,
      growSpeed: r * 0.75,
      startAngle: sa,
      endAngle: ea,
      color: color || '#ffffff',
      width: 3.4,
      life: 0.44,
      decay: 0.048,
      isMotionArc: true
    });
  }

  // Zero-alloc Cel Energy Ribbon Streamers
  addEnergyRibbon(x, y, dir = 1, color = '#67e8f9', accentColor = '#ffffff', count = 4) {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    const n = this._room(Math.max(1, Math.round(count * (this.particleScale || 1))));
    for (let i = 0; i < n; i++) {
      const spread = (i - (n - 1) * 0.5) * 0.28;
      const spd = 4.5 + i * 1.1;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 18,
        vx: dir * Math.cos(spread) * spd,
        vy: Math.sin(spread) * spd - 0.8,
        length: 26 + Math.random() * 18,
        width: 3.2 + Math.random() * 2.0,
        wavePhase: Math.random() * Math.PI * 2,
        facing: dir >= 0 ? 1 : -1,
        color,
        accentColor,
        life: 0.9,
        decay: 0.042,
        isEnergyRibbon: true
      });
    }
  }

  // Zero-alloc Tectonic Ground Crater + Leaping Cel Shard Wedges
  addGroundCrater(x, y, color = '#f97316', radius = 64) {
    if (this.particles.length >= (this.maxParticles || 140)) return;
    this.particles.push({
      x, y,
      vx: 0,
      vy: 0,
      radius,
      color,
      life: 1.0,
      decay: 0.036,
      isGroundCrater: true
    });
    const shards = this._room(Math.max(2, Math.round(7 * (this.particleScale || 1))));
    for (let i = 0; i < shards; i++) {
      const side = (i % 2 === 0 ? 1 : -1);
      const frac = 0.35 + (i / Math.max(1, shards)) * 0.75;
      this.particles.push({
        x: x + side * frac * radius * 0.55,
        y: y - 4,
        vx: side * (2.2 + Math.random() * 3.8),
        vy: -(4.2 + Math.random() * 4.5),
        gravity: 0.32,
        rot: Math.random() * Math.PI,
        rotSpeed: (Math.random() - 0.5) * 0.28,
        size: 5 + Math.random() * 5,
        color: i % 3 === 0 ? color : '#e2e8f0',
        life: 0.85,
        decay: 0.035,
        isDebris: true
      });
    }
  }

  addDamageText(x, y, text, isCrit = false, color = '#ffffff') {
    const str = String(text ?? '').trim();
    if (!str) return;
    // Numeric damage/heal popups stay in this.texts; tactical callouts route cleanly to throttled addCalloutText()
    const isNum = /^[-+]?\d+[!]?(\s*(HP|DMG|HEARTS?))?$/i.test(str);
    if (!isNum) {
      this.addCalloutText(x, y, str, color, isCrit ? 2 : 1);
      return;
    }

    if (this.texts.length >= 22) {
      this.texts.shift();
    }
    this.texts.push({
      x, y,
      vy: -2.4,
      text: str,
      isCrit,
      color: isCrit ? '#ffcf33' : color,
      life: 0.85,
      decay: 0.026
    });
  }

  addCalloutText(x, y, text, color = '#fde047', priority = 1) {
    const str = String(text ?? '').trim();
    if (!str) return;
    const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    const last = this._calloutLastAt[str] || 0;
    if (now - last < 260) return;
    this._calloutLastAt[str] = now;

    // Auto-stack vertically so nearby callouts never overlap into an unreadable mess
    let targetY = y;
    for (const c of this.callouts) {
      if (Math.abs(c.x - x) < 58 && Math.abs(c.y - targetY) < 22) {
        targetY -= 22;
      }
    }
    if (this.callouts.length >= 5) {
      // Evict lowest-priority oldest callout
      let evictIdx = 0;
      for (let i = 1; i < this.callouts.length; i++) {
        if (this.callouts[i].priority < this.callouts[evictIdx].priority) evictIdx = i;
      }
      this.callouts.splice(evictIdx, 1);
    }
    this.callouts.push({
      x,
      y: targetY,
      vy: -1.15,
      text: str,
      color,
      priority,
      life: 0.85,
      decay: 0.022
    });
  }

  update(dt = 0.016) {
    const step = Math.min(2.5, (dt || 0.016) * 60);
    // Respect graphics tier particle budget (Low: 55, Medium: 95, High: 140)
    const cap = this.maxParticles || 140;
    if (this.particles.length > cap) {
      this.particles.splice(0, this.particles.length - cap);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * step;
      p.y += p.vy * step;
      p.life -= p.decay * step;
      if (p.isCloud) {
        p.size += 0.35 * step;
        const damp = Math.pow(0.94, step);
        p.vx *= damp;
        p.vy *= damp;
      }
      if (p.isPetal) {
        p.angle += p.rotSpeed * step;
        p.vy += 0.05 * step;
      }
      if (p.isShockwaveRing || p.isBrokenArc || p.isMotionArc) {
        p.radius += p.growSpeed * (dt || 0.016);
      }
      if (p.isWaterDroplet && p.swirl) {
        const ca = Math.cos(p.swirl * step);
        const sa = Math.sin(p.swirl * step);
        const nvx = p.vx * ca - p.vy * sa;
        const nvy = p.vx * sa + p.vy * ca;
        p.vx = nvx;
        p.vy = nvy;
      }
      if (p.isCurvingTwinkle) {
        const ca = Math.cos(p.turn * step);
        const sa = Math.sin(p.turn * step);
        const nvx = p.vx * ca - p.vy * sa;
        const nvy = p.vx * sa + p.vy * ca;
        const damp = Math.pow(0.92, step);
        p.vx = nvx * damp;
        p.vy = nvy * damp + 0.06 * step;
      }
      if (p.isDebris) {
        p.vy += p.gravity * step;
        p.rot += p.rotSpeed * step;
      }
      if (p.isImpactStreak) {
        const damp = Math.pow(0.90, step);
        p.vx *= damp;
        p.vy *= damp;
      }
      if (p.isVictoryRay || p.isUltimateRay) {
        p.angle += (p.rotSpeed || 0) * (dt || 0.016);
      }
      if (p.isPierceRing || p.isBossKOLightning) {
        p.radius += p.growSpeed * (dt || 0.016);
      }
      if (p.isHolyHeal) {
        p.y -= 1.4 * step;
        p.radius += 0.5 * step;
      }
      if (p.isEnergyRibbon) {
        p.wavePhase += 0.24 * step;
        const damp = Math.pow(0.95, step);
        p.vx *= damp;
        p.vy *= damp;
      }
      if (p.isPrismShard || p.isFerroSpark) {
        p.rot += (p.rotSpeed || 0.14) * step;
        const damp = Math.pow(0.93, step);
        p.vx *= damp;
        p.vy *= damp;
      }
      if (p.isSwordGlint) {
        const damp = Math.pow(0.90, step);
        p.vx *= damp;
        p.vy *= damp;
      }
      if (p.life <= 0) {
        const last = this.particles.length - 1;
        if (i !== last) this.particles[i] = this.particles[last];
        this.particles.pop();
      }
    }

    if (this.texts.length > 25) {
      this.texts.splice(0, this.texts.length - 25);
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.y += t.vy * step;
      t.vy *= Math.pow(0.96, step);
      t.life -= t.decay * step;
      if (t.life <= 0) {
        const last = this.texts.length - 1;
        if (i !== last) this.texts[i] = this.texts[last];
        this.texts.pop();
      }
    }

    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.y += c.vy * step;
      c.vy *= Math.pow(0.94, step);
      c.life -= c.decay * step;
      if (c.life <= 0) {
        this.callouts.splice(i, 1);
      }
    }
  }

  draw(ctx, camMinX = -Infinity, camMaxX = Infinity) {
    ctx.save();
    const dense = this.particles.length > 55;
    for (const p of this.particles) {
      if (!p.isImpactFrame && !p.isVictoryRay && !p.isUltimateRay && !p.isBossKOLightning && (p.x + 140 < camMinX || p.x - 140 > camMaxX)) continue;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;

      if (p.isStar) {
        if (dense && p.size < 5) {
          if (p.size < 3.6) {
            const s = p.size;
            ctx.fillRect(p.x - s, p.y - s, s * 2, s * 2);
          } else {
            const r = p.size * 1.15;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y - r);
            ctx.lineTo(p.x + r, p.y);
            ctx.lineTo(p.x, p.y + r);
            ctx.lineTo(p.x - r, p.y);
            ctx.closePath();
            ctx.fill();
          }
        } else if (p.fourPoint) {
          this.drawFourPointStar(ctx, p.x, p.y, p.size * 1.35, p.size * 0.42, p.angle || 0, p.celOutline, p.color, dense);
        } else {
          this.drawStar(ctx, p.x, p.y, 5, p.size, p.size * 0.5);
        }
      } else if (p.isCloud) {
        ctx.globalAlpha = Math.max(0, p.life) * 0.92;
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Top-left cel highlight crescent
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = Math.max(0, p.life) * 0.45;
        ctx.beginPath();
        ctx.arc(p.x - p.size * 0.24, p.y - p.size * 0.24, p.size * 0.48, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.isPetal) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        const s = p.size;
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#9f1239';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-s, 0);
        ctx.quadraticCurveTo(-s * 0.15, -s * 0.78, s, 0);
        ctx.quadraticCurveTo(-s * 0.15, s * 0.78, -s, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffe4e6';
        ctx.beginPath();
        ctx.ellipse(-s * 0.1, -s * 0.14, s * 0.42, s * 0.16, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.isShockwaveRing) {
        ctx.globalAlpha = Math.max(0, p.life);
        const rx = p.radius;
        const ry = p.radius * 0.28;
        const lw = Math.max(1.2, p.width * p.life);
        if (p.celOutline) {
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = lw + 2.4;
          ctx.beginPath();
          if (ctx.ellipse) ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2);
          else ctx.arc(p.x, p.y, rx, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.strokeStyle = p.color;
        ctx.lineWidth = lw;
        ctx.beginPath();
        if (ctx.ellipse) ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2);
        else ctx.arc(p.x, p.y, rx, 0, Math.PI * 2);
        ctx.stroke();
        if (p.dualRing && rx > 14) {
          ctx.globalAlpha = Math.max(0, p.life) * 0.85;
          ctx.strokeStyle = p.accentColor || '#ffffff';
          ctx.lineWidth = Math.max(1, lw * 0.55);
          ctx.beginPath();
          if (ctx.ellipse) ctx.ellipse(p.x, p.y, rx * 0.74, ry * 0.74, 0, 0, Math.PI * 2);
          else ctx.arc(p.x, p.y, rx * 0.74, 0, Math.PI * 2);
          ctx.stroke();
        }
        if ((p.dualRing || p.maxRadius >= 75 || p.ringShape) && rx > 12) {
          this._drawShockwaveAccents(ctx, p, rx, ry);
        }
      } else if (p.isDebris) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        const hs = p.size * 0.6;
        // Faceted angular rock/crystal chip with dark-ink cel outline
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.5;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(0, -hs);
        ctx.lineTo(hs * 0.95, -hs * 0.25);
        ctx.lineTo(hs * 0.65, hs * 0.85);
        ctx.lineTo(-hs * 0.75, hs * 0.65);
        ctx.lineTo(-hs, -hs * 0.3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = Math.max(0, p.life) * 0.55;
        ctx.beginPath();
        ctx.moveTo(0, -hs * 0.85);
        ctx.lineTo(hs * 0.55, -hs * 0.2);
        ctx.lineTo(-hs * 0.2, -hs * 0.1);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (p.isHitSpark) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        const s = p.size * (0.82 + (1 - p.life) * 0.45);
        ctx.lineJoin = 'round';
        // Sharp 4-point cartoon star core
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.quadraticCurveTo(s * 0.11, -s * 0.11, s, 0);
        ctx.quadraticCurveTo(s * 0.11, s * 0.11, 0, s);
        ctx.quadraticCurveTo(-s * 0.11, s * 0.11, -s, 0);
        ctx.quadraticCurveTo(-s * 0.11, -s * 0.11, 0, -s);
        ctx.closePath();
        // Dark-ink outer cel outline for crisp readability on every stage background
        if (p.celOutline) {
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = p.heavy ? 4.4 : 3.2;
          ctx.stroke();
        }
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.heavy ? 2.6 : 2.0;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        if (p.heavy || p.sparkShape || p.size >= 16) {
          this._drawHitSparkShape(ctx, p, s);
        }
        // Colored inner diamond facet + white-hot core pinpoint
        const cs = s * 0.42;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -cs);
        ctx.lineTo(cs * 0.35, 0);
        ctx.lineTo(0, cs);
        ctx.lineTo(-cs * 0.35, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(1.5, s * 0.16), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.isFissure) {
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const hw = p.width / 2;
        ctx.beginPath();
        ctx.moveTo(p.x - hw, p.y);
        ctx.lineTo(p.x - hw * 0.42, p.y + 4.5);
        ctx.lineTo(p.x + hw * 0.18, p.y - 3.5);
        ctx.lineTo(p.x + hw, p.y + 2);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 4.6;
        ctx.stroke();
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.0;
        ctx.stroke();
      } else if (p.isVictoryRay) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        // Zero-alloc 2-layer cel light cone (replaces per-frame createLinearGradient)
        if (this.glowEnabled) {
          ctx.globalAlpha = Math.max(0, p.life) * 0.24;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(p.length, -p.width);
          ctx.lineTo(p.length, p.width);
          ctx.closePath();
          ctx.fill();
        }
        ctx.globalAlpha = Math.max(0, p.life) * 0.34;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(p.length * 0.58, -p.width * 0.42);
        ctx.lineTo(p.length * 0.58, p.width * 0.42);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (p.isImpactStreak) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.8));
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        const len = p.length * (0.55 + p.life);
        const w = Math.max(1.2, (p.width || 2.4) * p.life * 1.6);
        ctx.beginPath();
        ctx.moveTo(len * 0.68, 0);
        ctx.lineTo(-len * 0.55, -w);
        ctx.lineTo(-len * 0.22, 0);
        ctx.lineTo(-len * 0.55, w);
        ctx.closePath();
        if (p.celOutline) {
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2.0;
          ctx.lineJoin = 'round';
          ctx.stroke();
        }
        ctx.fillStyle = p.color;
        ctx.fill();
        // Crisp inner bright spine
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(len * 0.52, 0);
        ctx.lineTo(-len * 0.25, -w * 0.38);
        ctx.lineTo(-len * 0.25, w * 0.38);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (p.isSpeedStreak) {
        ctx.globalAlpha = Math.max(0, p.life) * 0.88;
        const dir = p.facing || 1;
        const h = (p.height || 2.5) * 0.7;
        const xEnd = p.x + p.length * dir;
        ctx.beginPath();
        ctx.moveTo(xEnd, p.y);
        ctx.lineTo(p.x, p.y - h);
        ctx.lineTo(p.x + p.length * 0.14 * dir, p.y);
        ctx.lineTo(p.x, p.y + h);
        ctx.closePath();
        if (p.celOutline) {
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.6;
          ctx.lineJoin = 'round';
          ctx.stroke();
        }
        ctx.fillStyle = p.color;
        ctx.fill();
      } else if (p.isPierceRing) {
        ctx.globalAlpha = Math.max(0, p.life) * 0.85;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.radius * 0.35, p.radius, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        if (p.dualRing) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, p.radius * 0.22, p.radius * 0.72, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (p.isWaterDroplet) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life) * 0.92;
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.atan2(p.vy, p.vx));
        const r = p.size;
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#0369a1';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-r * 1.4, 0);
        ctx.quadraticCurveTo(0, -r * 0.95, r, 0);
        ctx.quadraticCurveTo(0, r * 0.95, -r * 1.4, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(r * 0.28, -r * 0.22, r * 0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.isLightningBolt) {
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.points[0].x, p.points[0].y);
        for (let seg = 1; seg < p.points.length; seg++) {
          ctx.lineTo(p.points[seg].x, p.points[seg].y);
        }
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 5.0;
        ctx.stroke();
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3.2;
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (p.isBossKOLightning) {
        const alpha = Math.max(0, Math.min(1, p.life * 1.35));
        ctx.globalAlpha = alpha;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        // Expanding high-contrast crimson & white radial impact ring
        const ringLw = Math.max(2.0, 7.5 * p.life);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = ringLw + 4.5;
        ctx.stroke();
        ctx.strokeStyle = p.color || '#f43f5e';
        ctx.lineWidth = ringLw + 1.4;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * 0.72, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.5, ringLw * 0.6);
        ctx.stroke();
        // Jagged diagonal crimson-and-white lightning bolt with dark-ink cel outline
        if (p.points && p.points.length > 1) {
          const boltScale = 0.55 + p.life * 0.65;
          ctx.beginPath();
          ctx.moveTo(p.points[0].x, p.points[0].y);
          for (let seg = 1; seg < p.points.length; seg++) {
            ctx.lineTo(p.points[seg].x, p.points[seg].y);
          }
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 11.5 * boltScale;
          ctx.stroke();
          ctx.strokeStyle = '#dc2626';
          ctx.lineWidth = 7.0 * boltScale;
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3.2 * boltScale;
          ctx.stroke();
        }
        // Crisp 4-point center impact star flash during initial burst
        if (p.life > 0.4) {
          const s = 38 * p.life;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - s);
          ctx.quadraticCurveTo(p.x + s * 0.14, p.y - s * 0.14, p.x + s, p.y);
          ctx.quadraticCurveTo(p.x + s * 0.14, p.y + s * 0.14, p.x, p.y + s);
          ctx.quadraticCurveTo(p.x - s * 0.14, p.y + s * 0.14, p.x - s, p.y);
          ctx.quadraticCurveTo(p.x - s * 0.14, p.y - s * 0.14, p.x, p.y - s);
          ctx.closePath();
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 4.2;
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.fill();
        }
      } else if (p.isFlameTongue) {
        ctx.save();
        ctx.translate(p.x, p.y);
        const s = p.size;
        // Zero-alloc 3-tone cel flame teardrop (dark-ink rim -> colored body -> gold -> white-hot core)
        ctx.globalAlpha = Math.max(0, p.life) * 0.92;
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.35);
        ctx.quadraticCurveTo(s * 0.95, -s * 0.15, s * 0.65, s * 0.55);
        ctx.quadraticCurveTo(0, s * 0.95, -s * 0.65, s * 0.55);
        ctx.quadraticCurveTo(-s * 0.95, -s * 0.15, 0, -s * 1.35);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.72);
        ctx.quadraticCurveTo(s * 0.48, 0, s * 0.34, s * 0.42);
        ctx.quadraticCurveTo(0, s * 0.64, -s * 0.34, s * 0.42);
        ctx.quadraticCurveTo(-s * 0.48, 0, 0, -s * 0.72);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, s * 0.18, s * 0.24, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.isHolyHeal) {
        ctx.globalAlpha = Math.max(0, p.life) * 0.85;
        ctx.strokeStyle = '#831843';
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.radius, p.radius * 0.35, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.radius * 0.82, p.radius * 0.26, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.isCelSlashSmear) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.scale(p.facing || 1, 1);
        const prog = 1 - Math.max(0, p.life);
        const rad = p.radius * (0.85 + prog * 0.28);
        const inner = rad * (0.56 + prog * 0.22);
        if (this.glowEnabled) {
          ctx.globalAlpha = Math.max(0, p.life) * 0.32;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(0, 0, rad + 5, p.startAngle, p.endAngle, false);
          ctx.arc(-5, 0, inner, p.endAngle, p.startAngle, true);
          ctx.closePath();
          ctx.fill();
        }
        ctx.globalAlpha = Math.max(0, p.life) * 0.92;
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.2;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, rad, p.startAngle, p.endAngle, false);
        ctx.arc(-6, 0, inner, p.endAngle, p.startAngle, true);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = p.accentColor || '#ffffff';
        ctx.lineWidth = Math.max(1.5, 4.0 * p.life);
        ctx.beginPath();
        ctx.arc(0, 0, rad - 2.0, p.startAngle + 0.08, p.endAngle - 0.08, false);
        ctx.stroke();
        ctx.restore();
      } else if (p.isEnergyRibbon) {
        ctx.globalAlpha = Math.max(0, p.life) * 0.88;
        const dir = p.facing || 1;
        const len = p.length * (0.55 + p.life * 0.65);
        const wave = Math.sin(p.wavePhase || 0) * 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.quadraticCurveTo(p.x - dir * len * 0.5, p.y + wave, p.x - dir * len, p.y - wave * 0.6);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = Math.max(2.6, p.width * p.life + 2.0);
        ctx.stroke();
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.4, p.width * p.life);
        ctx.stroke();
        ctx.strokeStyle = p.accentColor || '#ffffff';
        ctx.lineWidth = Math.max(0.8, p.width * p.life * 0.42);
        ctx.stroke();
      } else if (p.isGroundCrater) {
        ctx.save();
        ctx.translate(p.x, p.y);
        const prog = 1 - Math.max(0, p.life);
        const rx = p.radius * (0.65 + prog * 0.45);
        const ry = rx * 0.24;
        ctx.globalAlpha = Math.max(0, p.life) * 0.82;
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.ellipse(0, 0, rx * 0.72, ry * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = Math.max(2.5, 5.2 * p.life);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.5, 3.2 * p.life);
        ctx.stroke();
        // Radial tectonic fracture spokes
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1, 2.0 * p.life);
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + 0.35;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * rx * 0.25, Math.sin(a) * ry * 0.25);
          ctx.lineTo(Math.cos(a) * rx * 1.05, Math.sin(a) * ry * 1.05);
          ctx.stroke();
        }
        ctx.restore();
      } else if (p.isClashEdge) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        const halfL = p.length * (0.65 + (1 - p.life) * 0.5);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = Math.max(2.5, 6.2 * p.life);
        ctx.beginPath();
        ctx.moveTo(-halfL, 0);
        ctx.lineTo(halfL, 0);
        ctx.stroke();
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.5, 4.2 * p.life);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1, 2.0 * p.life);
        ctx.beginPath();
        ctx.moveTo(-halfL * 0.6, 0);
        ctx.lineTo(halfL * 0.6, 0);
        ctx.stroke();
        ctx.restore();
      } else if (p.isBrokenArc) {
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = Math.max(2.2, p.width * p.life + 1.8);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, p.startAngle, p.endAngle);
        ctx.stroke();
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.2, p.width * p.life);
        ctx.stroke();
      } else if (p.isImpactFrame) {
        ctx.save();
        const prog = 1 - Math.min(1, p.life / 0.24);
        const invert = prog > 0.25 && prog < 0.55;
        ctx.globalAlpha = Math.max(0, p.life * 2.4) * 0.72;
        ctx.translate(p.x, p.y);
        const wedgeCount = 16;
        for (let w = 0; w < wedgeCount; w++) {
          const a = (w / wedgeCount) * Math.PI * 2 + p.phase;
          const inner = (24 + prog * p.radius * 0.85);
          const outer = Math.max(inner + 18, p.radius * (0.75 + prog * 0.6));
          ctx.fillStyle = invert ? '#0f172a' : (w % 2 === 0 ? '#ffffff' : p.color);
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
          ctx.lineTo(Math.cos(a - 0.05) * outer, Math.sin(a - 0.05) * outer);
          ctx.lineTo(Math.cos(a + 0.05) * outer, Math.sin(a + 0.05) * outer);
          ctx.closePath();
          ctx.fill();
        }
        if (prog < 0.5) {
          ctx.fillStyle = invert ? p.color : '#ffffff';
          this.drawStar(ctx, 0, 0, 8, 22 * (1 - prog), 8 * (1 - prog));
        }
        ctx.restore();
      } else if (p.isCurvingTwinkle) {
        if (dense && p.size < 5) {
          const r = p.size * 1.15;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - r);
          ctx.lineTo(p.x + r, p.y);
          ctx.lineTo(p.x, p.y + r);
          ctx.lineTo(p.x - r, p.y);
          ctx.closePath();
          ctx.fill();
        } else {
          this.drawFourPointStar(ctx, p.x, p.y, p.size * 1.45, p.size * 0.45, 0, true, p.color, dense);
        }
      } else if (p.isShieldDomeRipple) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life) * 0.85;
        ctx.translate(p.x, p.y);
        ctx.scale(p.facing, 1);
        const r = p.radius;
        ctx.fillStyle = 'rgba(98, 200, 244, 0.22)';
        ctx.strokeStyle = p.life > 0.38 ? '#ffffff' : p.color;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(0, 0, r, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Expanding inner lattice ripple arc
        const rPulse = r * (1 - p.life / 0.55);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(4, rPulse), -Math.PI * 0.42, Math.PI * 0.42);
        ctx.stroke();
        ctx.restore();
      } else if (p.isPrismShard) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot || 0);
        const s = p.size;
        ctx.beginPath();
        ctx.moveTo(s * 1.25, 0);
        ctx.lineTo(0, -s * 0.52);
        ctx.lineTo(-s * 1.05, 0);
        ctx.lineTo(0, s * 0.52);
        ctx.closePath();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(s * 1.15, 0);
        ctx.lineTo(0, -s * 0.42);
        ctx.lineTo(-s * 0.2, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (p.isFerroSpark) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot || 0);
        const s = p.size;
        ctx.beginPath();
        ctx.moveTo(s * 1.1, 0);
        ctx.lineTo(s * 0.25, -s * 0.72);
        ctx.lineTo(-s * 0.9, -s * 0.4);
        ctx.lineTo(-s * 0.45, 0);
        ctx.lineTo(-s * 0.9, s * 0.4);
        ctx.lineTo(s * 0.25, s * 0.72);
        ctx.closePath();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.fillStyle = p.accentColor || '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(1.2, s * 0.24), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.isSwordGlint) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle || 0);
        const l = p.size * (0.8 + p.life * 0.4);
        const w = l * 0.22;
        ctx.beginPath();
        ctx.moveTo(l, 0);
        ctx.lineTo(w * 0.65, -w * 0.55);
        ctx.lineTo(0, -l * 0.46);
        ctx.lineTo(-w * 0.65, -w * 0.55);
        ctx.lineTo(-l, 0);
        ctx.lineTo(-w * 0.65, w * 0.55);
        ctx.lineTo(0, l * 0.46);
        ctx.lineTo(w * 0.65, w * 0.55);
        ctx.closePath();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.restore();
      } else if (p.isMotionArc) {
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 2.1)) * 0.86;
        ctx.lineCap = 'round';
        const lw = Math.max(1.2, (p.width || 3.4) * (p.life / 0.44));
        const r = Math.max(4, p.radius);
        const ccw = p.endAngle < p.startAngle;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = lw + 1.8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, p.startAngle, p.endAngle, ccw);
        ctx.stroke();
        ctx.strokeStyle = p.color;
        ctx.lineWidth = lw;
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(0.8, lw * 0.45);
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(2, r - 1.2), p.startAngle, p.endAngle, ccw);
        ctx.stroke();
      } else if (p.isSurgePillar) {
        ctx.save();
        const prog = 1 - Math.max(0, p.life);
        const hw = (p.width * 0.5) * (0.35 + Math.min(1, p.life * 1.25) * 0.65);
        const h = p.height * Math.min(1, 0.45 + prog * 1.4);
        ctx.translate(p.x, p.y);
        // Translucent cel-shaded Diamond Energy Pillar with #0f172a crisp outline
        ctx.beginPath();
        ctx.moveTo(0, -h);
        ctx.lineTo(hw, -h * 0.82);
        ctx.lineTo(hw * 0.85, -h * 0.08);
        ctx.lineTo(0, 8);
        ctx.lineTo(-hw * 0.85, -h * 0.08);
        ctx.lineTo(-hw, -h * 0.82);
        ctx.closePath();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.35)) * 0.56;
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.4)) * 0.88;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.0;
        ctx.lineJoin = 'round';
        ctx.stroke();
        // Bright pink/character-accent inner core
        ctx.beginPath();
        ctx.moveTo(0, -h * 0.88);
        ctx.lineTo(hw * 0.46, -h * 0.72);
        ctx.lineTo(hw * 0.38, -h * 0.14);
        ctx.lineTo(0, 0);
        ctx.lineTo(-hw * 0.38, -h * 0.14);
        ctx.lineTo(-hw * 0.46, -h * 0.72);
        ctx.closePath();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.35)) * 0.78;
        ctx.fillStyle = p.accentColor || '#fbcfe8';
        ctx.fill();
        // Crisp white-hot center highlight spine
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.0, hw * 0.22);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, -h * 0.78);
        ctx.lineTo(0, -h * 0.12);
        ctx.stroke();
        ctx.restore();
      } else if (p.isUltimateRay) {
        ctx.save();
        const prog = 1 - Math.max(0, p.life);
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.45));
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        const startR = 12 + prog * 26;
        const tipR = startR + p.length * (0.55 + prog * 0.55);
        const span = tipR - startR;
        const halfW = Math.max(1.5, p.width * (0.45 + p.life * 0.65));
        ctx.beginPath();
        ctx.moveTo(tipR, 0);
        ctx.lineTo(startR, -halfW);
        ctx.lineTo(startR + span * 0.16, 0);
        ctx.lineTo(startR, halfW);
        ctx.closePath();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.0;
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(startR + span * 0.85, 0);
        ctx.lineTo(startR + span * 0.08, -halfW * 0.42);
        ctx.lineTo(startR + span * 0.22, 0);
        ctx.lineTo(startR + span * 0.08, halfW * 0.42);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        if (p.size <= 3.5 || (dense && p.size < 5)) {
          const s = p.size;
          ctx.fillRect(p.x - s, p.y - s, s * 2, s * 2);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    for (const t of this.texts) {
      ctx.globalAlpha = Math.max(0, t.life);
      ctx.font = t.isCrit ? "900 20px 'Fredoka One', 'Nunito', sans-serif" : "800 15px 'Fredoka One', 'Nunito', sans-serif";
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#000000';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }

    // Crisp pill-framed tactical combat callouts (capped at 5, auto-stacked)
    for (const c of this.callouts) {
      const alpha = Math.max(0, Math.min(1, c.life * 1.45));
      ctx.globalAlpha = alpha;
      ctx.font = "900 12px 'Nunito', system-ui, sans-serif";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const tw = ctx.measureText(c.text).width;
      const pw = tw + 16;
      const ph = 18;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
      ctx.strokeStyle = c.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') ctx.roundRect(c.x - pw / 2, c.y - ph / 2, pw, ph, 9);
      else ctx.rect(c.x - pw / 2, c.y - ph / 2, pw, ph);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, c.x, c.y + 0.5);
    }
    ctx.restore();
  }

  drawFourPointStar(ctx, cx, cy, outerRadius, innerRadius, angle = 0, celOutline = false, fillColor = '#ffffff', simplified = false) {
    const hasRot = !!angle;
    if (hasRot) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
    }
    const ox = hasRot ? 0 : cx;
    const oy = hasRot ? 0 : cy;
    ctx.beginPath();
    ctx.moveTo(ox, oy - outerRadius);
    ctx.lineTo(ox + innerRadius, oy - innerRadius);
    ctx.lineTo(ox + outerRadius, oy);
    ctx.lineTo(ox + innerRadius, oy + innerRadius);
    ctx.lineTo(ox, oy + outerRadius);
    ctx.lineTo(ox - innerRadius, oy + innerRadius);
    ctx.lineTo(ox - outerRadius, oy);
    ctx.lineTo(ox - innerRadius, oy - innerRadius);
    ctx.closePath();
    if (celOutline) {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
    ctx.fillStyle = fillColor || '#ffffff';
    ctx.fill();
    // Bright faceted inner star highlight (streamlined to crisp core rect when dense)
    ctx.fillStyle = '#ffffff';
    if (simplified && outerRadius < 9) {
      const c = Math.max(1.2, innerRadius * 0.85);
      ctx.fillRect(ox - c, oy - c, c * 2, c * 2);
    } else {
      ctx.beginPath();
      ctx.moveTo(ox, oy - outerRadius * 0.52);
      ctx.lineTo(ox + innerRadius * 0.5, oy - innerRadius * 0.5);
      ctx.lineTo(ox + outerRadius * 0.52, oy);
      ctx.lineTo(ox + innerRadius * 0.5, oy + innerRadius * 0.5);
      ctx.lineTo(ox, oy + outerRadius * 0.52);
      ctx.lineTo(ox - innerRadius * 0.5, oy + innerRadius * 0.5);
      ctx.lineTo(ox - outerRadius * 0.52, oy);
      ctx.lineTo(ox - innerRadius * 0.5, oy - innerRadius * 0.5);
      ctx.closePath();
      ctx.fill();
    }
    if (hasRot) ctx.restore();
  }

  drawStar(ctx, cx, cy, spikes, outerRadius, innerRadius) {
    let rot = (Math.PI / 2) * 3;
    let x = cx;
    let y = cy;
    const step = Math.PI / spikes;

    ctx.beginPath();
    ctx.moveTo(cx, cy - outerRadius);
    for (let i = 0; i < spikes; i++) {
      x = cx + Math.cos(rot) * outerRadius;
      y = cy + Math.sin(rot) * outerRadius;
      ctx.lineTo(x, y);
      rot += step;

      x = cx + Math.cos(rot) * innerRadius;
      y = cy + Math.sin(rot) * innerRadius;
      ctx.lineTo(x, y);
      rot += step;
    }
    ctx.lineTo(cx, cy - outerRadius);
    ctx.closePath();
    ctx.fill();
  }

  _drawHitSparkShape(ctx, p, s) {
    const shape = p.sparkShape;
    const acc = p.accentColor || p.color;
    // Crisp diagonal comic-pop flare needles on heavy or character-matched sparks
    ctx.save();
    ctx.strokeStyle = acc;
    ctx.lineWidth = p.heavy ? 1.8 : 1.3;
    ctx.lineCap = 'round';
    const d1 = s * 0.46;
    const d2 = s * 0.78;
    for (let k = 0; k < 4; k++) {
      const a = Math.PI * 0.25 + k * (Math.PI * 0.5);
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      ctx.beginPath();
      ctx.moveTo(ca * d1, sa * d1);
      ctx.lineTo(ca * d2, sa * d2);
      ctx.stroke();
    }

    if (shape === 'petal') {
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#9f1239';
      ctx.lineWidth = 1;
      for (let k = 0; k < 4; k++) {
        ctx.save();
        ctx.rotate(k * Math.PI * 0.5 + Math.PI * 0.25);
        ctx.beginPath();
        ctx.ellipse(s * 0.72, 0, s * 0.22, s * 0.11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    } else if (shape === 'electric') {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.6;
      for (let k = 0; k < 2; k++) {
        const dir = k === 0 ? 1 : -1;
        ctx.beginPath();
        ctx.moveTo(-s * 0.9 * dir, -s * 0.35);
        ctx.lineTo(-s * 0.45 * dir, -s * 0.55);
        ctx.lineTo(-s * 0.32 * dir, -s * 0.22);
        ctx.stroke();
      }
    } else if (shape === 'whip') {
      ctx.strokeStyle = acc;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.68, -0.5, 0.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.68, Math.PI - 0.5, Math.PI + 0.85);
      ctx.stroke();
    } else if (shape === 'prism') {
      ctx.fillStyle = acc;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.66);
      ctx.lineTo(s * 0.42, 0);
      ctx.lineTo(0, s * 0.66);
      ctx.lineTo(-s * 0.42, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
    } else if (shape === 'ember' || shape === 'flame') {
      ctx.fillStyle = acc;
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI * 0.5 + Math.PI * 0.25;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * s * 0.92, Math.sin(a) * s * 0.92);
        ctx.lineTo(Math.cos(a - 0.2) * s * 0.48, Math.sin(a - 0.2) * s * 0.48);
        ctx.lineTo(Math.cos(a + 0.2) * s * 0.48, Math.sin(a + 0.2) * s * 0.48);
        ctx.closePath();
        ctx.fill();
      }
    } else if (shape === 'ferro') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.8;
      for (let k = 0; k < 2; k++) {
        const sx = k === 0 ? 1 : -1;
        ctx.beginPath();
        ctx.moveTo(sx * s * 0.52, -s * 0.45);
        ctx.lineTo(sx * s * 0.78, 0);
        ctx.lineTo(sx * s * 0.52, s * 0.45);
        ctx.stroke();
      }
    } else if (shape === 'droplet') {
      ctx.fillStyle = acc;
      ctx.strokeStyle = '#0369a1';
      ctx.lineWidth = 1;
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI * 0.5 + Math.PI * 0.25;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * s * 0.72, Math.sin(a) * s * 0.72, Math.max(1.6, s * 0.12), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (shape === 'glint') {
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-s * 1.18, 0);
      ctx.lineTo(s * 1.18, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawShockwaveAccents(ctx, p, rx, ry) {
    const shape = p.ringShape;
    const acc = p.accentColor || '#ffffff';
    ctx.globalAlpha = Math.max(0, p.life) * 0.9;
    if (shape === 'electric') {
      ctx.strokeStyle = acc;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI * 0.5 + 0.35;
        const px = p.x + Math.cos(a) * rx;
        const py = p.y + Math.sin(a) * ry;
        ctx.moveTo(px - 4, py - 4);
        ctx.lineTo(px + 2, py);
        ctx.lineTo(px - 2, py + 4);
      }
      ctx.stroke();
    } else if (shape === 'petal' || shape === 'prism') {
      ctx.fillStyle = acc;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI * 0.5;
        const px = p.x + Math.cos(a) * rx;
        const py = p.y + Math.sin(a) * ry;
        ctx.moveTo(px, py - 4.5);
        ctx.lineTo(px + 3.5, py);
        ctx.lineTo(px, py + 4.5);
        ctx.lineTo(px - 3.5, py);
        ctx.closePath();
      }
      ctx.fill();
      ctx.stroke();
    } else if (shape === 'ember' || shape === 'flame') {
      ctx.fillStyle = acc;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const px = p.x + Math.cos(a) * rx;
        const py = p.y + Math.sin(a) * ry;
        ctx.moveTo(px + Math.cos(a) * 8, py + Math.sin(a) * 4);
        ctx.lineTo(px + Math.cos(a - 0.16) * 1, py + Math.sin(a - 0.16) * 1);
        ctx.lineTo(px + Math.cos(a + 0.16) * 1, py + Math.sin(a + 0.16) * 1);
        ctx.closePath();
      }
      ctx.fill();
    } else {
      // Crisp radial sonic shock ticks along the ring edges
      ctx.strokeStyle = acc;
      ctx.lineWidth = Math.max(1.2, (p.width || 2.8) * 0.55 * p.life);
      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI * 0.5 + 0.25;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        ctx.moveTo(p.x + ca * rx * 0.94, p.y + sa * ry * 0.94);
        ctx.lineTo(p.x + ca * (rx + 7), p.y + sa * (ry + 3));
      }
      ctx.stroke();
    }
  }
}

// ============================================================================

const OVERDRIVE_THEMES = {
  steven: {
    name: 'STEVEN DIAMOND SURGE',
    short: 'DIAMOND SURGE',
    msg: 'PINK DIAMOND SURGE: FUTURE HYPER STATE!',
    color: '#ff1493'
  },
  garnet: {
    name: 'GARNET FUTURE SURGE',
    short: 'FUTURE SURGE',
    msg: 'GARNET FUTURE SURGE: DUAL RESONANCE!',
    color: '#ef4444'
  },
  amethyst: {
    name: 'AMETHYST QUARTZ SURGE',
    short: 'QUARTZ SURGE',
    msg: 'AMETHYST QUARTZ SURGE: VOLCANIC FURY!',
    color: '#a855f7'
  },
  pearl: {
    name: 'PEARL PRISM SURGE',
    short: 'PRISM SURGE',
    msg: 'PEARL PRISM SURGE: PRISMATIC RADIANCE!',
    color: '#22d3ee'
  },
  bismuth: {
    name: 'BISMUTH FORGE SURGE',
    short: 'FORGE SURGE',
    msg: 'BISMUTH FORGE SURGE: MOLTEN FORGEMASTER!',
    color: '#f97316'
  },
  peridot: {
    name: 'PERIDOT FERRO SURGE',
    short: 'FERRO SURGE',
    msg: 'PERIDOT FERRO SURGE: MAGNETIC OVERCLOCK!',
    color: '#22c55e'
  },
  lapis: {
    name: 'LAPIS HYDRO SURGE',
    short: 'HYDRO SURGE',
    msg: 'LAPIS HYDRO SURGE: OCEAN EMPRESS TIDE!',
    color: '#0ea5e9'
  },
  rose: {
    name: 'ROSE CELESTIAL SURGE',
    short: 'CELESTIAL SURGE',
    msg: 'ROSE CELESTIAL SURGE: DIAMOND MANDALA!',
    color: '#f43f5e'
  },
  connie: {
    name: 'CONNIE KNIGHT SURGE',
    short: 'KNIGHT SURGE',
    msg: 'CONNIE KNIGHT SURGE: CRYSTAL BLADE FOCUS!',
    color: '#ec4899'
  },
  jasper: {
    name: 'JASPER APEX SURGE',
    short: 'APEX SURGE',
    msg: 'JASPER APEX SURGE: SUPREME BETA JUGGERNAUT!',
    color: '#ea580c'
  }
};

// 3. PARALLAX ENVIRONMENT & SCENERY
// ============================================================================
