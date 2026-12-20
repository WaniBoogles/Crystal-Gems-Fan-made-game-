class PlayerHero {
  constructor(groundY, playerId = 'p1', stageWidth = 2600) {
    this.groundY = (typeof groundY === 'number' && !isNaN(groundY)) ? groundY : 600;
    this.playerId = playerId;
    this.stageWidth = stageWidth;
    this.x = (playerId === 'p2') ? 340 : 200;
    this.currentPlatform = null;
    this.landSquash = 0;      // 1 right after a fall, decays into a squash/stretch
    this.runDustTimer = 0;
    this.wasGrounded = true;
    this.dropThroughTimer = 0;
    this.y = groundY;
    this.vx = 0;
    this.vy = 0;
    this.width = 56;
    this.height = 104;
    this.facing = 1;
    this.isGrounded = true;
    this.sprintRamp = 0;
    this.turnSkidTimer = 0;
    this._moveBlend = 0;
    this._locoShear = 0;
    this._idleTime = 0;
    this._prevSpriteFrame = 0;
    this._prevSpriteSheet = null;
    this._spriteFade = 0;
    this._lastRenderedFrame = 0;
    this._lastRenderedSheet = null;

    this.activeChar = 'steven';

    this.isAttacking = false;
    this.attackFrame = 0;
    this.attackCombo = 0;
    this.attackType = 'J';
    this.attackCooldown = 0;
    this.specialCooldown = 0;
    this.skillCooldown = 0;

    // Signature per-Guardian combo-chain state: timing window, step impulses, reach, damage and traits
    this.comboStep = 0;
    this.comboStepTimer = 0;
    this.comboLinkBonus = 0;
    this.attackDamageMult = 1;
    this.attackRangeBonus = 0;
    this.attackKnockMult = 1;
    this.attackStyle = 'guardBrawler';
    this.attackGuardTimer = 0;
    this.attackSuperArmorTimer = 0;
    this.attackPullIn = false;
    this.attackLiftY = 0;
    this.attackArmorBreak = false;
    this.comboImpulseVx = 0;
    this.comboImpulseTimer = 0;
    this.comboMoveName = '';

    // Double-Tap Sprint / Speed-Run state
    this.isSprinting = false;
    this.sprintBurstTimer = 0;

    // Universal Finite Guard Gauge & Shield State (Decoupled from Down/Drop-Through)
    this.isShielding = false;
    this.bubbleTimer = 0;
    this.guardMax = 100;
    this.guardMeter = 100;
    this.guardBrokenTimer = 0;
    this.guardRegenDelay = 0;
    this.guardHitDebounce = 0;

    // Amethyst / Jasper Spin Dash state
    this.isSpinDashing = false;
    this.spinDashTimer = 0;

    // Action Animation & Explicit Startup -> Active -> Recovery Frame Machine
    this.actionType = null; // 'punch', 'throw', 'shield', 'heal', 'skill', 'hitstun', 'tech'
    this.actionTimer = 0;
    this.actionDuration = 0.28;
    this.attackPhase = 'idle'; // 'idle' | 'startup' | 'active' | 'recovery'
    this.attackElapsed = 0;
    this.attackStartupDur = 0.06;
    this.attackActiveDur = 0.11;
    this.attackRecoveryDur = 0.12;
    this.attackVariant = 'neutral'; // 'neutral' | 'up' | 'down' | 'air' | 'plunge'
    this.attackInflictsScorch = false;
    this.isPlunging = false;
    this.airJuggleRefreshes = 0;
    this.isCrouching = false;
    this.attackRecoveryTimer = 0; // Runs strictly during recovery phase (cancelable on hit-confirm)
    // Per-swing melee hit registry (prevents duplicate frame-by-frame hits per swing)
    this._swingId = 0;
    this._swingHitSet = new Set();
    // Pause/hitstop-safe scheduled combat actions (replaces gameplay setTimeout calls)
    this._scheduledActions = [];
    // Tracked cooldown maxima for accurate HUD sweep bars
    this.maxAttackCd = 0.25;
    this.maxSpecialCd = 0.85;
    this.maxSkillCd = 3.2;

    // Player Hitstun, Knockback & Tech-Roll Recovery
    this.hitstunTimer = 0;
    this.canTechRoll = false;
    this.parryCounterTimer = 0; // 1.5x damage counter window after Perfect Parry

    this.invulnerableTimer = 0;
    this.walkAnim = 0;

    // Steven Universe Future: Pink Overdrive / Diamond Hyper State
    this.isPinkOverdrive = false;
    this.pinkOverdriveTimer = 0;
    this.overdriveAnimTimer = 0;
    this.overdriveAnimDuration = 0.65;
    this.ultimateAnimTimer = 0;
    this.ultimateAnimDuration = 0.85;
    this.afterimages = [];
    this.afterimageTimer = 0;

    // Universal Dodge / Evasive Dash System (Dedicated animation for all 8 Gems!)
    this.isDodging = false;
    this.dodgeTimer = 0;
    this.dodgeDuration = 0.30;
    this.dodgeCooldown = 0;
    this.dodgeDirection = 1;
    this.dodgeVx = 0;

    // Acrobatics & Jump Enhancements (Reach platforms effortlessly!)
    this.canDoubleJump = true;
    this.airJumpsLeft = 1;
    this.airSpinAngle = 0;
    this.airSpinTimer = 0;
    this.airSpinDuration = 0.34;
    this.jumpTakeoffTimer = 0;
    this.shieldEnterTimer = 0;
    this.jumpDebounce = false;
    this.inputBuffer = null; // 6-frame (105ms) rising-edge & hitstop-safe input buffer ({ action, timer })
    this.prevInputs = { attack: false, special: false, skill: false, dodge: false, jump: false };
    this.hitConfirmTimer = 0;      // Active cancel window after landing a hit
    this.hitConfirmSwingId = -1;
    this.isFinisherSwing = false;
    this.lastPerfectLink = false;
    this.lastCancelTag = '';
    this.lastCancelTimer = 0;

    // Canonical Gem Fusion Attributes
    this.isFusion = false;
    this.fusionKey = null;
    this.fusionData = null;
    this.isMergedInFusion = false;
    this.hasSynergyBuff = false;

    // Lore-Accurate Knockout & Gem Poofing System
    this.isFallen = false;
    this.fallenType = null; // 'lie_down' for Steven/Connie, 'poofed' for Gems
    this.fallenTimer = 0;
    this.reviveTimer = 0;
    this.reviveTotal = 0;
    this.isReforming = false;
    this.reformProgress = 0;
    this.isPinkRevived = false;

    // Advanced Combat & Acrobatic Attributes
    this.parryWindow = 0;
    this.prevShieldPressed = false;
    this.isWallSliding = false;
    this.blinkTimer = 0;
    this.isBlinking = false;
    this.gameRef = null;

    // Lore-Accurate Unique Passive Ability States (All 10 Guardians!)
    this.futureVisionTimer = 0;      // Garnet: auto-parry charge (7s)
    this.futureVisionReady = true;
    this.counterBuffTimer = 0;       // Garnet: +35% counter damage window
    this.momentumStacks = 0;         // Amethyst: up to 5 stacks (+speed/+dmg)
    this.momentumDecayTimer = 0;
    this.precisionHitCount = 0;      // Pearl: every 3rd hit = 1.6x crit + CDR
    this.forgeHitCount = 0;          // Bismuth: every 3rd hit = Molten Burn
    this.orbitZapTimer = 0;          // Peridot: orbiting metal shards auto-zap
    this.sanctuaryHealTimer = 0;     // Rose: periodic healing petals
    this.riposteTimer = 0;           // Connie: dodge/finisher +35% crit & speed
    this.spikeBubbleTickTimer = 0;   // Steven: [S] Spiked Rose Bubble contact thorns
  }

  switchCharacter(charName, audioEngine, particles) {
    const valid = ['steven', 'garnet', 'amethyst', 'pearl', 'bismuth', 'peridot', 'lapis', 'rose', 'connie', 'jasper'];
    if (valid.includes(charName)) {
      this.activeChar = charName;
      this.isShielding = false;
      this.isSpinDashing = false;
      this.isFusion = false;
      this.fusionKey = null;
      this.fusionData = null;
      this.isMergedInFusion = false;
      this.hasSynergyBuff = false;
      this.isFallen = false;
      this.fallenType = null;
      this.fallenTimer = 0;
      this.reviveTimer = 0;
      this.reviveTotal = 0;
      this.isReforming = false;
      this.reformProgress = 0;
      this.invulnerableTimer = 0;
      this.attackCooldown = 0;
      this.specialCooldown = 0;
      this.skillCooldown = 0;
      this.dodgeCooldown = 0;
      this.bubbleTimer = 0;
      this.parryCounterTimer = 0;
      this.parryWindow = 0;
      this.isDodging = false;
      this.dodgeTimer = 0;
      this.isAttacking = false;
      if (charName !== 'connie') this.isPinkRevived = false;
      this.actionType = null;
      this.actionTimer = 0;
      this.attackPhase = 'idle';
      this.attackElapsed = 0;
      this.attackRecoveryTimer = 0;
      this.hitstunTimer = 0;
      this.canTechRoll = false;
      this.isPlunging = false;
      this.isCrouching = false;
      this.airJuggleRefreshes = 0;
      this.airSpinAngle = 0;
      this.airSpinTimer = 0;
      this.jumpTakeoffTimer = 0;
      this.ultimateAnimTimer = 0;
      this.overdriveAnimTimer = 0;
      this._scheduledActions = [];
      this.guardMax = this.getGuardMax();
      this.guardMeter = this.guardMax;
      this.guardBrokenTimer = 0;
      this.guardRegenDelay = 0;
      this.vx = 0;
      this.vy = 0;
      if (audioEngine) audioEngine.playSfx('switch');
      if (particles) {
        particles.addSparkle(this.x, this.y - 40, '#ffd700', 16, 5);
        particles.addPoof(this.x, this.y - 35, '#ff94ba');
      }
    }
  }

  getGuardMax() {
    let base = 100;
    if (!this.isFusion) {
      if (this.activeChar === 'steven' || this.activeChar === 'rose') base = 140;
      else if (this.activeChar === 'connie' || this.activeChar === 'bismuth') base = 120;
    } else {
      base = 145;
    }
    const boonMult = (this.gameRef && this.gameRef.arcadeBoons && this.gameRef.arcadeBoons.guardMult) ? this.gameRef.arcadeBoons.guardMult : 1;
    return Math.round(base * boonMult);
  }

  getHpRatio() {
    if (!this.gameRef) return 1;
    if (this.playerId === 'p2') {
      const max = this.gameRef.maxHeartHpP2 || 1;
      return Math.max(0, Math.min(1, (this.gameRef.heartHpP2 ?? max) / max));
    }
    const max = this.gameRef.maxHeartHpP1 || 1;
    return Math.max(0, Math.min(1, (this.gameRef.heartHpP1 ?? max) / max));
  }

  // Strict active-frame melee hitbox gate (prevents Frame-1 startup hits & phantom K/L melee hits)
  isMeleeActive() {
    return this.isAttacking && this.attackType === 'J' && this.attackPhase === 'active';
  }

  // Crouching shrinks hurtbox top so players can duck high projectiles cleanly
  getHurtbox() {
    const h = this.isCrouching ? 44 : 68;
    const hw = this.isFusion ? 24 : 18;
    return {
      x: this.x - hw,
      y: this.y - h,
      w: hw * 2,
      h,
      left: this.x - hw,
      right: this.x + hw,
      top: this.y - h,
      bottom: this.y
    };
  }

  getMeleeReach() {
    let base = 92;
    if (this.isFusion) {
      base = 148;
    } else if (this.activeChar === 'amethyst' || this.activeChar === 'lapis' || this.activeChar === 'peridot') {
      base = 126;
    } else if (this.activeChar === 'pearl' || this.activeChar === 'connie' || this.activeChar === 'rose') {
      base = 112;
    } else if (this.activeChar === 'bismuth' || this.activeChar === 'jasper') {
      base = 106;
    }
    return base + (this.attackRangeBonus || 0);
  }

  scheduleAction(delaySec, fn) {
    if (typeof fn !== 'function') return;
    if (!this._scheduledActions) this._scheduledActions = [];
    this._scheduledActions.push({ delay: Math.max(0, delaySec || 0), fn });
  }

  // --- GEM COMBAT TRAITS ----------------------------------------------------
  // The combat trait/element channelled by a given move slot ('j' | 'k' | 'l').
  getMoveType(slot = 'j') {
    const key = String(slot || 'j').toLowerCase();
    if (this.isFusion && this.fusionData) {
      const fusionSet = FUSION_MOVE_TYPES[this.fusionData.id];
      if (fusionSet && fusionSet[key]) return fusionSet[key];
    }
    const set = HERO_MOVE_TYPES[this.activeChar] || HERO_MOVE_TYPES.steven;
    return set[key] || 'strike';
  }

  getTypeList() {
    if (this.isFusion && this.fusionData && Array.isArray(this.fusionData.gems)) {
      const merged = [];
      this.fusionData.gems.forEach(gemId => {
        const d = (typeof GUARDIAN_DATA !== 'undefined') ? GUARDIAN_DATA[gemId] : null;
        ((d && d.types) || []).forEach(t => {
          const key = String(t).toLowerCase();
          if (!merged.includes(key)) merged.push(key);
        });
      });
      if (merged.length) return merged;
    }
    const data = (typeof GUARDIAN_DATA !== 'undefined' && GUARDIAN_DATA[this.activeChar]) || null;
    const raw = (data && data.types) || ['strike'];
    return raw.map(t => String(t).toLowerCase());
  }

  // Signature weapon resonance bonus
  getStabMultiplier(slot = 'j') {
    const moveType = this.getMoveType(slot);
    return (moveType === 'break' || moveType === 'pierce') ? 1.1 : 1.0;
  }

  getCombatStats() {
    const base = (typeof getHeroCombatStats === 'function')
      ? { ...getHeroCombatStats(this.activeChar, (this.isFusion && this.fusionData) ? this.fusionData : null, !!this.isPinkRevived) }
      : { hp: 140, attack: 34, magic: 36, defense: 35, critChance: 0.16, critDamage: 1.65 };
    const boons = this.gameRef && this.gameRef.arcadeBoons;
    if (boons) {
      if (boons.atkMult) {
        base.attack = Math.round(base.attack * boons.atkMult);
        base.magic = Math.round(base.magic * boons.atkMult);
      }
      if (boons.critChanceAdd) base.critChance = Math.min(0.65, base.critChance + boons.critChanceAdd);
      if (boons.critDmgAdd) base.critDamage += boons.critDmgAdd;
    }
    return base;
  }

  startUltimateAnim(duration = 0.85) {
    const dur = Math.max(0.2, duration || 0.85);
    this.ultimateAnimTimer = dur;
    this.ultimateAnimDuration = dur;
    this.actionType = 'ultimate';
    this.actionTimer = dur;
    this.actionDuration = dur;
  }

  activatePinkOverdrive(audioOrDuration = 12.0, particles = null) {
    this.isPinkOverdrive = true;
    this.pinkOverdriveTimer = typeof audioOrDuration === 'number' ? audioOrDuration : 12.0;
    this.overdriveAnimTimer = 0.65;
    this.overdriveAnimDuration = 0.65;
    this.invulnerableTimer = 1.0;
    const audio = (audioOrDuration && typeof audioOrDuration.playSfx === 'function') ? audioOrDuration : null;
    if (audio) audio.playSfx('overdrive');
    if (particles) {
      const titles = {
        steven: { msg: '⚡ PINK DIAMOND SURGE (SU FUTURE)!', color: '#ff1493' },
        garnet: { msg: '🔥 DUAL RESONANCE GEM SURGE!', color: '#ef4444' },
        amethyst: { msg: '🟣 VOLCANIC QUARTZ SURGE!', color: '#a855f7' },
        pearl: { msg: '⚔️ PRISMATIC HOLOGRAM SURGE!', color: '#22d3ee' },
        bismuth: { msg: '🌋 MOLTEN FORGEMASTER SURGE!', color: '#f97316' },
        peridot: { msg: '⚡ FERROKINETIC GEM SURGE!', color: '#22c55e' },
        lapis: { msg: '🌊 OCEAN EMPRESS HYDRO SURGE!', color: '#0ea5e9' },
        rose: { msg: '🌹 CELESTIAL DIAMOND SURGE!', color: '#f43f5e' },
        connie: { msg: '🗡️ CRYSTAL KNIGHT SURGE!', color: '#ec4899' },
        jasper: { msg: '🔶 SUPREME BETA QUARTZ SURGE!', color: '#ea580c' }
      };
      const t = titles[this.activeChar] || titles.steven;
      const burstId = (this.isFusion && this.fusionData) ? this.fusionData.id : this.activeChar;
      particles.addDamageText(this.x, this.y - 75, `${t.msg} (2X POWER)`, true, t.color);
      particles.addSparkle(this.x, this.y - 35, '#ffffff', 30, 8);
      particles.addPoof(this.x, this.y - 35, t.color);
      if (particles.addShockwaveRing) {
        particles.addShockwaveRing(this.x, this.y - 38, this.isFusion ? 135 : 96, t.color, 4.4);
      }
      if (particles.addSkillBurst) {
        particles.addSkillBurst(this.x + this.facing * 18, this.y - 44, burstId, this.facing);
      }
      if (particles.addSurgeTransformation) {
        particles.addSurgeTransformation(this.x, this.y, burstId);
      }
    }
  }

  deactivatePinkOverdrive(audioEngine, particles) {
    this.isPinkOverdrive = false;
    this.pinkOverdriveTimer = 0;
    if (particles) {
      particles.addDamageText(this.x, this.y - 65, 'GEM SURGE ENDED', false, '#cbd5e1');
    }
  }

  revive(audioEngine, particles) {
    this.isFallen = false;
    this.fallenType = null;
    this.fallenTimer = 0;
    this.reviveTimer = 0;
    this.reviveTotal = 0;
    this.isReforming = false;
    this.reformProgress = 0;
    this.invulnerableTimer = 2.0;
    this.vx = 0;
    this.vy = 0;
    this.isAttacking = false;
    this.isShielding = false;
    this.isSpinDashing = false;
    this.isDodging = false;
    this.attackPhase = 'idle';
    this.attackElapsed = 0;
    this.attackRecoveryTimer = 0;
    this.hitstunTimer = 0;
    this.canTechRoll = false;
    this.isPlunging = false;
    this.airSpinAngle = 0;
    this.airSpinTimer = 0;
    this.jumpTakeoffTimer = 0;
    this.ultimateAnimTimer = 0;
    this.overdriveAnimTimer = 0;
    this._scheduledActions = [];
    this.guardMax = this.getGuardMax();
    this.guardMeter = this.guardMax;
    this.guardBrokenTimer = 0;
    if (audioEngine) {
      try {
        audioEngine.playSfx('stageClear');
      } catch (e) {}
    }
    if (particles) {
      particles.addSparkle(this.x, this.y - 35, '#ffffff', 25, 8);
      particles.addSparkle(this.x, this.y - 35, '#38bdf8', 20, 6);
      particles.addDamageText(this.x, this.y - 65, '✨ REVIVED FOR NEXT STAGE! ✨', false, '#38bdf8');
    }
  }

  // Queue an action into the 6-frame (105ms) buffer — safe to call from keydown even during hitstop!
  bufferInput(action, windowSec = 0.105) {
    if (!action || this.isFallen) return;
    this.inputBuffer = { action, timer: Math.max(0.06, windowSec) };
  }

  // Open a responsive Hit-Confirm Cancel window (allows dash/jump cancel out of recovery frames)
  markHitConfirm(isHeavy = false) {
    this.hitConfirmTimer = isHeavy ? 0.28 : 0.22;
    this.hitConfirmSwingId = this._swingId || 0;
  }

  update(dt, input, audioEngine, particles, projectiles, pickups, platforms = []) {
    this.animTime = (this.animTime || 0) + dt;
    // Lore-Accurate Knockout / Poofed state freeze: Skip inputs and actions
    if (this.isFallen) {
      this.fallenTimer += dt;
      this.vx = 0;
      this.isAttacking = false;
      this.isShielding = false;
      this.isSpinDashing = false;
      this.isDodging = false;
      this.invulnerableTimer = 999;

      if (!this.isGrounded) {
        this.vy += 1200 * dt;
        this.y += this.vy * dt;
        if (platforms && platforms.length > 0 && this.vy >= 0) {
          for (const plat of platforms) {
            if (this.x >= plat.x - 16 && this.x <= plat.x + plat.width + 16) {
              if (this.y >= plat.y) {
                this.y = plat.y;
                this.vy = 0;
                this.isGrounded = true;
                this.currentPlatform = plat;
                break;
              }
            }
          }
        }
        if (this.y >= this.groundY) {
          this.y = this.groundY;
          this.vy = 0;
          this.isGrounded = true;
          this.currentPlatform = null;
        }
      }
      return;
    }

    // Tick pause/hitstop-safe scheduled combat actions (replaces gameplay setTimeout calls)
    if (this._scheduledActions && this._scheduledActions.length > 0) {
      for (let i = this._scheduledActions.length - 1; i >= 0; i--) {
        const act = this._scheduledActions[i];
        act.delay -= dt;
        if (act.delay <= 0) {
          this._scheduledActions.splice(i, 1);
          try { act.fn(); } catch (e) {}
        }
      }
    }

    // Cooldown decrements
    if (this.attackCooldown > 0) this.attackCooldown -= dt;
    if (this.specialCooldown > 0) this.specialCooldown -= dt;
    if (this.skillCooldown > 0) this.skillCooldown -= dt;
    if (this.dodgeCooldown > 0) this.dodgeCooldown -= dt;
    if (this.invulnerableTimer > 0) this.invulnerableTimer -= dt;
    if (this.parryWindow > 0) this.parryWindow -= dt;
    if (this.parryCounterTimer > 0) this.parryCounterTimer -= dt;
    if (this.counterBuffTimer > 0) this.counterBuffTimer -= dt;
    if (this.riposteTimer > 0) this.riposteTimer -= dt;
    if (this.attackGuardTimer > 0) this.attackGuardTimer -= dt;
    if (this.attackSuperArmorTimer > 0) this.attackSuperArmorTimer -= dt;
    if (this.guardBrokenTimer > 0) {
      this.guardBrokenTimer = Math.max(0, this.guardBrokenTimer - dt);
      if (this.guardBrokenTimer === 0) {
        this.guardMeter = Math.max(this.guardMeter, this.guardMax * 0.40);
      }
    }
    if (this.guardRegenDelay > 0) this.guardRegenDelay = Math.max(0, this.guardRegenDelay - dt);
    if (this.guardHitDebounce > 0) this.guardHitDebounce = Math.max(0, this.guardHitDebounce - dt);
    if (this.hitstunTimer > 0) this.hitstunTimer = Math.max(0, this.hitstunTimer - dt);
    if (this.jumpTakeoffTimer > 0) this.jumpTakeoffTimer = Math.max(0, this.jumpTakeoffTimer - dt);
    if (this.shieldEnterTimer > 0) this.shieldEnterTimer = Math.max(0, this.shieldEnterTimer - dt);
    if (this.ultimateAnimTimer > 0) this.ultimateAnimTimer = Math.max(0, this.ultimateAnimTimer - dt);
    if (this.overdriveAnimTimer > 0) this.overdriveAnimTimer = Math.max(0, this.overdriveAnimTimer - dt);
    if (this.landSquash > 0) this.landSquash = Math.max(0, this.landSquash - dt * 5.2);
    if (this.turnSkidTimer > 0) this.turnSkidTimer = Math.max(0, this.turnSkidTimer - dt);
    if (this._spriteFade > 0) this._spriteFade = Math.max(0, this._spriteFade - dt);
    if (!this.isGrounded && this.airSpinTimer > 0) {
      this.airSpinTimer = Math.max(0, this.airSpinTimer - dt);
      const spinDur = this.airSpinDuration || 0.38;
      const rawP = 1 - (this.airSpinTimer / spinDur);
      // True acrobatic 360-degree forward front-flip with cubic ease-in-out
      const easeP = rawP < 0.5 ? 4 * rawP * rawP * rawP : 1 - Math.pow(-2 * rawP + 2, 3) / 2;
      this.airSpinAngle = this.airSpinTimer > 0 ? (+easeP * Math.PI * 2) : 0;
    } else if (this.isGrounded) {
      this.airSpinTimer = 0;
      this.airSpinAngle = 0;
    }
    this.guardMax = this.getGuardMax();
    if (this.guardMeter > this.guardMax) this.guardMeter = this.guardMax;

    // --- UNIQUE CHARACTER PASSIVES TICK (ALL 10 GUARDIANS) ---
    if (!this.isFusion) {
      const c = this.activeChar;
      if (c === 'steven' && this.isShielding) {
        // Steven Passive: Spiked Pink Bubble damages & knocks back enemies on contact!
        this.spikeBubbleTickTimer -= dt;
        if (this.spikeBubbleTickTimer <= 0 && this.gameRef?.enemyManager?.enemies) {
          let hitAny = false;
          for (const e of this.gameRef.enemyManager.enemies) {
            if (e.hp > 0 && Math.hypot(e.x - this.x, (e.y - 35) - (this.y - 35)) < 76) {
              const thornDmg = this.isPinkOverdrive ? 26 : 15;
              if (!e.isImmortalDummy) e.hp = Math.max(0, e.hp - thornDmg);
              e.hurtTimer = 0.28;
              e.vx = (e.x < this.x ? -1 : 1) * 260;
              e.vy = -120;
              hitAny = true;
              if (particles) {
                particles.addDamageText(e.x, e.y - 48, `-${thornDmg} SPIKE!`, false, '#ff6097');
                particles.addHitSpark(e.x, e.y - 30, '#ff6097', 16, 0);
              }
            }
          }
          if (hitAny) {
            this.spikeBubbleTickTimer = 0.42;
            if (audioEngine) audioEngine.playSfx('shield');
          }
        }
      } else if (c === 'garnet') {
        // Garnet Passive: Future Vision auto-recharges every 7s
        if (!this.futureVisionReady) {
          this.futureVisionTimer += dt;
          if (this.futureVisionTimer >= 7.0) {
            this.futureVisionReady = true;
            this.futureVisionTimer = 0;
            if (particles) particles.addDamageText(this.x, this.y - 96, '👁️ FUTURE VISION READY', false, '#fde047');
          }
        }
      } else if (c === 'amethyst' && this.momentumStacks > 0) {
        this.momentumDecayTimer -= dt;
        if (this.momentumDecayTimer <= 0) this.momentumStacks = 0;
      } else if (c === 'peridot') {
        // Peridot Passive: Orbiting Ferrokinetic Steel Shards auto-zap nearby enemies!
        this.orbitZapTimer -= dt;
        if (this.orbitZapTimer <= 0 && this.gameRef?.enemyManager?.enemies) {
          for (const e of this.gameRef.enemyManager.enemies) {
            if (e.hp > 0 && Math.hypot(e.x - this.x, e.y - this.y) < 135) {
              const zapDmg = this.isPinkOverdrive ? 22 : 12;
              if (!e.isImmortalDummy) e.hp = Math.max(0, e.hp - zapDmg);
              e.hurtTimer = 0.2;
              this.orbitZapTimer = 1.45;
              if (particles) {
                particles.addLightningArc(this.x, this.y - 45, e.x, e.y - 30, '#a3e635');
                particles.addDamageText(e.x, e.y - 52, `-${zapDmg} FERRO-ZAP`, false, '#a3e635');
              }
              if (audioEngine) audioEngine.playSfx('metal');
              break;
            }
          }
        }
      } else if (c === 'rose') {
        // Rose Passive: Maternal Sanctuary — periodic healing rose petals!
        this.sanctuaryHealTimer += dt;
        if (this.sanctuaryHealTimer >= 6.5) {
          this.sanctuaryHealTimer = 0;
          if (particles) particles.addRosePetals(this.x, this.y - 36, 8);
          if (typeof this.onTeamHeal === 'function') this.onTeamHeal(this, 1);
        }
      }
    }

    // Guard / Shield input edge detection for Perfect Parry (strictly decoupled from Down/Drop-Through!)
    const shieldHeld = !!input.shield;
    if (shieldHeld && !this.prevShieldPressed && this.guardBrokenTimer <= 0 && this.guardMeter > 8) {
      this.parryWindow = 0.14;
    }
    this.prevShieldPressed = shieldHeld;

    // Natural eye blinking timer (every 3.6s)
    this.blinkTimer = (this.blinkTimer || 0) + dt;
    if (this.blinkTimer > 3.6) {
      this.isBlinking = true;
      if (this.blinkTimer > 3.74) {
        this.isBlinking = false;
        this.blinkTimer = 0;
      }
    }

    // Combo chain window: let it lapse and the next press starts from step 1 again
    if (this.comboStepTimer > 0) {
      this.comboStepTimer -= dt;
      if (this.comboStepTimer <= 0) {
        this.comboStep = 0;
        this.attackCombo = 0;
        this.comboLinkBonus = 0;
        this.attackDamageMult = 1;
        this.attackRangeBonus = 0;
        this.attackKnockMult = 1;
      }
    }

    // 6-Frame (~105ms) Rising-Edge Input Buffering (works seamlessly with keydown hitstop buffering)
    if (this.hitConfirmTimer > 0) this.hitConfirmTimer = Math.max(0, this.hitConfirmTimer - dt);
    if (this.attackRecoveryTimer > 0) this.attackRecoveryTimer = Math.max(0, this.attackRecoveryTimer - dt);
    if (this.lastCancelTimer > 0) this.lastCancelTimer = Math.max(0, this.lastCancelTimer - dt);
    const prev = this.prevInputs || { attack: false, special: false, skill: false, dodge: false, jump: false };
    if (input.attack && !prev.attack) this.bufferInput('attack', 0.105);
    else if (input.special && !prev.special) this.bufferInput('special', 0.105);
    else if (input.skill && !prev.skill) this.bufferInput('skill', 0.105);
    else if (input.dodge && !prev.dodge) this.bufferInput('dodge', 0.105);
    else if (input.jump && !prev.jump && !this.jumpDebounce) this.bufferInput('jump', 0.105);
    this.prevInputs = {
      attack: !!input.attack,
      special: !!input.special,
      skill: !!input.skill,
      dodge: !!input.dodge,
      jump: !!input.jump
    };

    if (this.inputBuffer) {
      this.inputBuffer.timer -= dt;
      if (this.inputBuffer.timer <= 0) this.inputBuffer = null;
    }

    // Dodge / Tech-Roll Execution Check (Strict Hit-Confirm Dash Cancel — no raw-whiff bypass!)
    if (this.canTechRoll && this.hitstunTimer > 0 && this.hitstunTimer <= 0.16 && (input.dodge || this.inputBuffer?.action === 'dodge')) {
      // Agile Tech-Roll out of knockback recovery!
      if (this.inputBuffer?.action === 'dodge') this.inputBuffer = null;
      this.hitstunTimer = 0;
      this.canTechRoll = false;
      this.isDodging = true;
      this.dodgeDuration = 0.24;
      this.dodgeTimer = 0.24;
      this.dodgeCooldown = 0.36;
      this.invulnerableTimer = 0.26;
      const tDir = input.left ? -1 : (input.right ? 1 : -this.facing);
      this.facing = tDir;
      this.dodgeDirection = tDir;
      this.dodgeVx = tDir * 560;
      this.vy = Math.min(0, this.vy);
      this.actionType = 'dodge';
      if (audioEngine) audioEngine.playSfx('techRoll');
      if (particles) {
        particles.addShockwaveRing(this.x, this.y - 24, 52, '#38bdf8', 2.6);
      }
    }

    const canDashCancel = this.hitConfirmTimer > 0 && (this.attackPhase === 'active' || this.attackPhase === 'recovery');
    const dodgeReady = this.hitstunTimer <= 0 && !this.isDodging && !this.isSpinDashing && (this.dodgeCooldown <= 0 || (canDashCancel && this.dodgeCooldown <= 0.16));
    const dodgeActionable = (this.attackPhase === 'idle' || canDashCancel);
    const tryDodge = dodgeActionable && ((input.dodge && !prev.dodge) || this.inputBuffer?.action === 'dodge');
    if (tryDodge && dodgeReady) {
      if (this.inputBuffer?.action === 'dodge') this.inputBuffer = null;
      if (canDashCancel) {
        this.actionTimer = 0;
        this.attackPhase = 'idle';
        this.attackRecoveryTimer = 0;
        this.attackCooldown = 0;
        this.dodgeCooldown = 0;
        this.hitConfirmTimer = 0;
        this.isAttacking = false;
        this.isPlunging = false;
        this.lastCancelTag = 'DASH CANCEL';
        this.lastCancelTimer = 0.85;
      }
      this.executeDodge(audioEngine, particles, input);
    }

    // Active Dodge Slide Physics & Crisp Timed Invulnerability (ease-out cubic glide -> zero jerky halt!)
    if (this.isDodging) {
      this.dodgeTimer -= dt;
      const dRem = Math.max(0, this.dodgeTimer / Math.max(0.01, this.dodgeDuration));
      const easeOut = 0.16 + 0.84 * (dRem * dRem);
      this.vx = this.dodgeVx * easeOut;

      this.afterimageTimer += dt;
      if (this.afterimageTimer >= 0.075 && this.afterimages.length < 3) {
        this.afterimageTimer = 0;
        const isFloaty = (this.activeChar === 'lapis' || this.activeChar === 'rose' || this.activeChar === 'pearl');
        this.afterimages.push({
          x: this.x,
          y: this.y,
          facing: this.facing,
          life: 0.22,
          maxLife: 0.22,
          isDodge: true,
          tilt: 0.18,
          spriteFrame: isFloaty ? 3 : 7
        });
      }

      if (this.dodgeTimer <= 0) {
        this.isDodging = false;
        this.vx *= 0.35;
        this.dodgeCooldown = Math.max(this.dodgeCooldown, 0.26);
      }
    }

    // Pink Overdrive State (Steven Universe Future Diamond Power-Up!)
    if (this.isPinkOverdrive) {
      this.pinkOverdriveTimer -= dt;
      // 3x Faster Cooldown Recovery
      if (this.attackCooldown > 0) this.attackCooldown -= dt * 2;
      if (this.specialCooldown > 0) this.specialCooldown -= dt * 2;
      if (this.skillCooldown > 0) this.skillCooldown -= dt * 2;

      // Spawn glowing Gem Surge ghost afterimages only while in motion (capped & throttled for 60 FPS)
      this.afterimageTimer += dt;
      if ((Math.abs(this.vx) > 25 || Math.abs(this.vy) > 25) && this.afterimageTimer >= 0.14 && this.afterimages.length < 2) {
        this.afterimageTimer = 0;
        this.afterimages.push({
          x: this.x,
          y: this.y,
          facing: this.facing,
          life: 0.22,
          maxLife: 0.22
        });
      }

      if (this.pinkOverdriveTimer <= 0) {
        this.deactivatePinkOverdrive(audioEngine, particles);
      }
    }

    // Update afterimages
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) {
        this.afterimages.splice(i, 1);
      }
    }

    // Steven Temporary [L] Bubble Barrier Timer + Universal Finite Guard Gauge Drain/Regen
    if (this.bubbleTimer > 0) {
      this.bubbleTimer = Math.max(0, this.bubbleTimer - dt);
      this.isShielding = true;
      if (this.bubbleTimer <= 0 && !input.shield) {
        this.isShielding = false;
      }
    } else if (this.isShielding) {
      // Holding Guard drains the Guard Gauge cleanly (Steven & Rose drain slower!)
      const drainRate = (!this.isFusion && (this.activeChar === 'steven' || this.activeChar === 'rose')) ? 14 : 22;
      this.guardMeter = Math.max(0, this.guardMeter - drainRate * dt);
      this.guardRegenDelay = 0.55;
      if (this.guardMeter <= 0) {
        this.isShielding = false;
        this.guardBrokenTimer = 2.0;
        this.hitstunTimer = Math.max(this.hitstunTimer, 0.85);
        this.actionType = 'hitstun';
        if (audioEngine) audioEngine.playSfx('shieldBreak');
        if (particles) {
          particles.addCalloutText(this.x, this.y - 84, 'GUARD CRUSH!', '#ef4444', 3);
          particles.addShockwaveRing(this.x, this.y - 36, 85, '#ef4444', 3.5);
        }
      }
    } else if (this.guardBrokenTimer <= 0 && this.guardRegenDelay <= 0 && this.guardMeter < this.guardMax) {
      this.guardMeter = Math.min(this.guardMax, this.guardMeter + 30 * dt);
    }

    // Amethyst / Jasper Spin Dash Timer (Smooth throttled trail, zero per-frame particle lag!)
    if (this.isSpinDashing) {
      this.spinDashTimer -= dt;
      this.invulnerableTimer = 0.2;
      this._spinTrailTimer = (this._spinTrailTimer || 0) - dt;
      if (this._spinTrailTimer <= 0 && particles) {
        this._spinTrailTimer = 0.075;
        particles.addSparkle(this.x, this.y - 20, this.activeChar === 'jasper' ? '#f97316' : '#c084fc', 2, 2);
      }
      if (this.spinDashTimer <= 0) {
        this.isSpinDashing = false;
        this.vx = 0; // Strictly clear dash velocity on completion!
      }
    }

    // Movement Speeds for 8 Canon Gems
    let speed = 280;
    if (this.activeChar === 'pearl') speed = 330;
    else if (this.activeChar === 'lapis') speed = 320;
    else if (this.activeChar === 'connie') speed = 315;
    else if (this.activeChar === 'amethyst') speed = 310;
    else if (this.activeChar === 'peridot') speed = 300;
    else if (this.activeChar === 'steven') speed = 280;
    else if (this.activeChar === 'rose') speed = 275;
    else if (this.activeChar === 'bismuth') speed = 270;
    else if (this.activeChar === 'garnet') speed = 265;
    else if (this.activeChar === 'jasper') speed = 265;

    // Pink Overdrive accelerates speed by 1.85x! (Harmony Synergy grants +25%!)
    if (this.isPinkOverdrive) speed *= 1.85;
    if (this.hasSynergyBuff) speed *= 1.25;
    if (this.isFusion) speed *= 1.12;   // a fusion moves with both partners' weight
    if (this.riposteTimer > 0 && this.activeChar === 'connie') speed *= 1.25; // Connie Knight's Riposte speed
    if (this.momentumStacks > 0 && this.activeChar === 'amethyst') speed *= (1 + this.momentumStacks * 0.04);
    if (this.isSpinDashing) speed = 520;

    // Double-Tap A / D Sprint (controlled 1.34x athletic surge with smooth 0.16s ramp — zero rushed teleporting!)
    // Steven's Spiky Bubble ([L] skill & [Shift]/[C] passive) preserves full walk, sprint & jump mobility!
    const isStevenBubble = (!this.isFusion && this.activeChar === 'steven' && (this.isShielding || this.bubbleTimer > 0));
    const wantsMove = !!(input.left || input.right);
    const wasSprinting = this.isSprinting;
    const baseWalkSpeed = speed;
    this.isSprinting = !!(input.sprint && wantsMove && (!this.isShielding || isStevenBubble) && !this.isAttacking && !this.isDodging && !this.isSpinDashing);
    if (this.isSprinting) {
      this.sprintRamp = Math.min(1, (this.sprintRamp || 0) + dt / 0.16);
      const rampEase = 1 - (1 - this.sprintRamp) * (1 - this.sprintRamp);
      speed *= (1 + 0.34 * rampEase);
      if (!wasSprinting && this.isGrounded && particles) {
        if (particles.addDustPuff) particles.addDustPuff(this.x - this.facing * 14, this.y, -this.facing, 1.15);
        else if (particles.addPoof) particles.addPoof(this.x - this.facing * 14, this.y - 6, '#e2e8f0');
        if (audioEngine && audioEngine.playSfx) audioEngine.playSfx('whoosh');
      }
    } else {
      this.sprintRamp = Math.max(0, (this.sprintRamp || 0) - dt / 0.12);
    }

    // Landing squash & cartoon dust puff when touching down
    if (!this.wasGrounded && this.isGrounded) {
      this.landSquash = 1;
      if (particles) {
        if (particles.addDustPuff) {
          particles.addDustPuff(this.x - 10, this.y, -1, 1.1);
          particles.addDustPuff(this.x + 10, this.y, 1, 1.1);
        } else if (particles.addSparkle) {
          particles.addSparkle(this.x, this.y - 4, '#e2e8f0', 6, 2.2);
        }
      }
    }
    this.wasGrounded = this.isGrounded;

    // Fluid Horizontal Movement (smooth accel/decel, turnaround skid, speed-synced walkAnim)
    const inputDir = input.left ? -1 : (input.right ? 1 : 0);
    const targetVx = inputDir !== 0 ? inputDir * speed : (this.isSpinDashing ? this.facing * 480 : 0);
    if (this.comboImpulseTimer > 0) {
      this.comboImpulseTimer = Math.max(0, this.comboImpulseTimer - dt);
      if (this.comboImpulseTimer <= 0) this.comboImpulseVx = 0;
    }
    const prevWalkAnim = this.walkAnim || 0;
    if (this.hitstunTimer > 0) {
      this.vx *= Math.pow(0.08, dt);
      this.walkAnim = 0;
    } else if (this.isDodging) {
      // Movement velocity is handled smoothly by ease-out dodge physics
    } else if (this.isShielding && this.bubbleTimer <= 0 && !isStevenBubble) {
      this.vx *= Math.pow(0.001, dt);
      if (Math.abs(this.vx) < 8) this.vx = 0;
      this.walkAnim = 0;
    } else if (this.attackPhase === 'recovery' && this.isGrounded && !this.isSpinDashing) {
      this.vx *= Math.pow(0.002, dt);
      if (Math.abs(this.vx) < 8) this.vx = 0;
      this.walkAnim = 0;
    } else if (inputDir !== 0) {
      const isReversing = this.isGrounded && (inputDir * this.vx < -45);
      if (isReversing) {
        this.turnSkidTimer = 0.09;
        if (particles && particles.addDustPuff && Math.random() < 0.45) {
          particles.addDustPuff(this.x + inputDir * 10, this.y, -inputDir, 0.85);
        }
      }
      this.facing = inputDir;
      const rate = isReversing ? 22 : (this.isGrounded ? 13 : 8.5);
      const blend = 1 - Math.exp(-rate * dt);
      this.vx = this.vx + (targetVx - this.vx) * blend;
      const speedRatio = Math.min(1.35, Math.abs(this.vx) / Math.max(1, baseWalkSpeed));
      const stepFreq = (this.isFusion ? 9.5 : (this.isSprinting ? 14.2 : 10.8));
      this.walkAnim += dt * stepFreq * Math.max(0.28, speedRatio);
    } else {
      if (this.isSpinDashing) {
        this.vx = this.facing * 480;
      } else if (this.comboImpulseTimer > 0 && Math.abs(this.comboImpulseVx) > 8) {
        this.vx = this.comboImpulseVx * (this.comboImpulseTimer / 0.16);
      } else {
        // Smooth crisp deceleration (~0.11s ground settle, gentle air glide)
        this.vx *= this.isGrounded ? Math.pow(0.0008, dt) : Math.pow(0.35, dt);
        if (Math.abs(this.vx) < 12) {
          this.vx = 0;
          this.walkAnim = 0;
        } else if (this.isGrounded) {
          const speedRatio = Math.min(1.0, Math.abs(this.vx) / Math.max(1, baseWalkSpeed));
          this.walkAnim += dt * 8.5 * speedRatio;
        }
      }
    }

    // Smooth locomotion blend (0 = true idle stillness, 1 = active walk/run/sprint) & shear tracking
    const groundedSpeed = this.isGrounded ? Math.abs(this.vx || 0) : 0;
    const targetMoveBlend = (this.isGrounded && groundedSpeed > 14 && !this.isAttacking && !this.isDodging && !this.isShielding && this.hitstunTimer <= 0)
      ? Math.min(1, (groundedSpeed - 14) / 115)
      : 0;
    const blendRate = targetMoveBlend > (this._moveBlend || 0) ? 14 : 11;
    this._moveBlend = (this._moveBlend || 0) + (targetMoveBlend - (this._moveBlend || 0)) * (1 - Math.exp(-blendRate * dt));
    if (this._moveBlend < 0.004 && targetMoveBlend === 0) this._moveBlend = 0;

    // Track continuous true-idle poise time (smoothly resets when moving or fighting)
    if (this._moveBlend < 0.05 && this.isGrounded && !this.isAttacking && !this.isDodging && this.hitstunTimer <= 0) {
      this._idleTime = (this._idleTime || 0) + dt;
    } else {
      this._idleTime = 0;
    }

    // Smoothly interpolated velocity-tiered forward lean shear (walk -> run -> sprint -> turnaround skid -> idle)
    const walkTier = Math.min(1, groundedSpeed / 165);
    const runTier = Math.max(0, Math.min(1, (groundedSpeed - 135) / 155));
    const sprintTier = this.sprintRamp || 0;
    let targetLocoShear = -(0.032 * walkTier + 0.048 * runTier + 0.088 * sprintTier) * this._moveBlend;
    if ((this.turnSkidTimer || 0) > 0 && this.isGrounded) {
      targetLocoShear = 0.14 * (this.turnSkidTimer / 0.09);
    }
    this._locoShear = (this._locoShear || 0) + (targetLocoShear - (this._locoShear || 0)) * (1 - Math.exp(-15 * dt));
    if (Math.abs(this._locoShear) < 0.001 && targetLocoShear === 0) this._locoShear = 0;

    // Footfall cartoon dust synced cleanly to actual foot-plant zero-crossings!
    if (this.isGrounded && Math.abs(this.vx) > 60 && particles) {
      const prevSin = Math.sin(prevWalkAnim);
      const currSin = Math.sin(this.walkAnim);
      if ((prevSin < 0 && currSin >= 0) || (prevSin > 0 && currSin <= 0)) {
        if (particles.addDustPuff) {
          particles.addDustPuff(this.x - this.facing * 12, this.y, -this.facing, this.isSprinting ? 0.95 : 0.65);
        }
      }
    }

    // Platform Drop-Down & Timers
    if (this.dropThroughTimer > 0) {
      this.dropThroughTimer -= dt;
    }

    // Drop down through platform when Down/S is held
    if (this.currentPlatform && (input.down || (input.down && input.jump))) {
      this.dropThroughTimer = 0.32;
      this.y = this.currentPlatform.y + 10;
      this.vy = 180;
      this.isGrounded = false;
      this.currentPlatform = null;
    }

    // Enhanced Jump & Double Jump System with 6-Frame Input Buffer, Extra Air Jump Boons & Hit-Confirm Jump Cancel
    const maxAirJumps = 1 + ((this.gameRef && this.gameRef.arcadeBoons && this.gameRef.arcadeBoons.extraAirJump) || 0);
    const canJumpCancel = this.hitConfirmTimer > 0 && (this.attackPhase === 'active' || this.attackPhase === 'recovery');
    const jumpAllowed = this.hitstunTimer <= 0 && (!this.isShielding || isStevenBubble);
    const tryJump = jumpAllowed && ((input.jump && !this.jumpDebounce && !input.down) || ((this.isGrounded || canJumpCancel) && this.inputBuffer?.action === 'jump'));
    if (tryJump) {
      if (this.inputBuffer?.action === 'jump') this.inputBuffer = null;
      if (canJumpCancel) {
        this.actionTimer = 0;
        this.attackPhase = 'idle';
        this.attackRecoveryTimer = 0;
        this.isAttacking = false;
        this.isPlunging = false;
        this.attackCooldown = Math.min(this.attackCooldown, 0.05);
        this.hitConfirmTimer = 0;
        this.lastCancelTag = 'JUMP CANCEL';
        this.lastCancelTimer = 0.85;
      }
      if (this.isGrounded) {
        this.vy = -680; // Crisp leap: reaches 192px apex
        this.isGrounded = false;
        this.canDoubleJump = true;
        this.airJumpsLeft = maxAirJumps;
        this.airJuggleRefreshes = 0;
        this.jumpTakeoffTimer = 0.14;
        this.airSpinTimer = 0;
        this.airSpinAngle = 0;
        this.currentPlatform = null;
        this.jumpDebounce = true;
        if (audioEngine) audioEngine.playSfx('jump');
        if (particles) particles.addSparkle(this.x, this.y, '#ffffff', 6, 3);
      } else if (this.airJumpsLeft > 0 || this.canDoubleJump) {
        this.vy = -600; // Gem Aerial Flutter / Double Jump
        this.airJumpsLeft = Math.max(0, (this.airJumpsLeft || 1) - 1);
        this.canDoubleJump = this.airJumpsLeft > 0;
        this.jumpTakeoffTimer = 0.12;
        this.airSpinDuration = 0.38;
        this.airSpinTimer = this.airSpinDuration;
        this.airSpinAngle = 0.01;
        this.jumpDebounce = true;
        if (audioEngine) audioEngine.playSfx('jump');
        if (particles) {
          particles.addSparkle(this.x, this.y - 15, '#fde047', 10, 4.5);
          particles.addSparkle(this.x, this.y - 15, '#c084fc', 8, 3.8);
        }
      }
    }
    if (!input.jump) {
      this.jumpDebounce = false;
    }

    // Track Crouching stance (lets players duck high beams/projectiles cleanly!)
    this.isCrouching = !!(this.isGrounded && input.down && !this.currentPlatform && !this.isAttacking && !this.isDodging && this.hitstunTimer <= 0);

    // Fast-Fall Mechanic (Reference: Jump and Land)
    // "for characters who do a double jump and press keyboard 'S', double the pace of character's going down when that key is pressed"
    let gravity = 1200;
    if (!this.isGrounded && input.down && !this.currentPlatform) {
      gravity = 4200; // Double the pace of going down!
      if (this.vy < 700) this.vy = 700;
      this.isFastFalling = true;
      this._fastFallVfxTimer = (this._fastFallVfxTimer || 0) + dt;
      if (particles && this._fastFallVfxTimer >= 0.085) {
        this._fastFallVfxTimer = 0;
        particles.addSparkle(this.x + (Math.random() * 18 - 9), this.y - 20, '#ffffff', 2, 1.5);
      }
    } else if (this.isGrounded) {
      this.isFastFalling = false;
    }

    // Gravity & Position Updates (Lapis Passive: Hydro-Wing Glide while holding Jump midair!)
    const prevY = this.y;
    const prevVy = this.vy;
    this.vy += gravity * dt;
    if (!this.isGrounded && this.activeChar === 'lapis' && !this.isFusion && input.jump && this.vy > 95 && !this.isFastFalling) {
      this.vy = 95;
      this._glideVfxTimer = (this._glideVfxTimer || 0) + dt;
      if (particles && this._glideVfxTimer >= 0.095) {
        this._glideVfxTimer = 0;
        particles.addSparkle(this.x + (Math.random() * 24 - 12), this.y - 45, '#bae6fd', 2, 1.8);
      }
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Platform collision check (One-way jump-through platforms)
    this._lastPlatforms = platforms || [];
    let landedOnPlat = false;
    if (platforms && platforms.length > 0 && this.vy >= 0 && this.dropThroughTimer <= 0) {
      for (const plat of platforms) {
        if (this.x >= plat.x - 16 && this.x <= plat.x + plat.width + 16) {
          if (prevY <= plat.y + 6 && this.y >= plat.y) {
            const hadFastFall = this.isFastFalling;
            this.y = plat.y;
            this.vy = 0;
            this.isGrounded = true;
            this.canDoubleJump = true;
            this.airJumpsLeft = maxAirJumps;
            this.airJuggleRefreshes = 0;
            this.currentPlatform = plat;
            landedOnPlat = true;
            this.isFastFalling = false;
            this.isPlunging = false;
            this.airSpinTimer = 0;
            this.airSpinAngle = 0;
            if (prevVy > 220) {
              if (audioEngine) audioEngine.playSfx('land');
              if (particles) {
                particles.addHeavyLanding(this.x, plat.y, hadFastFall ? '#fde68a' : '#e2e8f0');
                particles.addPoof(this.x - 14, plat.y - 4, '#e2e8f0');
                particles.addPoof(this.x + 14, plat.y - 4, '#e2e8f0');
                particles.addShockwaveRing(this.x, plat.y, hadFastFall ? 75 : 45, '#cbd5e1', 2.8);
                particles.addDebris(this.x, plat.y, '#94a3b8', hadFastFall ? 8 : 4);
              }
            }
            break;
          }
        }
      }
    }

    // Walk off platform check
    if (this.currentPlatform && !landedOnPlat) {
      const inX = this.x >= this.currentPlatform.x - 16 && this.x <= this.currentPlatform.x + this.currentPlatform.width + 16;
      if (!inX && this.y < this.groundY) {
        this.currentPlatform = null;
        this.isGrounded = false;
      }
    }

    // Main Stage Ground Collision
    if (this.y >= this.groundY) {
      const wasAirborne = !this.isGrounded;
      const hadFastFall = this.isFastFalling;
      const wasPlunging = this.isPlunging;
      this.y = this.groundY;
      this.vy = 0;
      this.isGrounded = true;
      this.canDoubleJump = true;
      this.airJumpsLeft = maxAirJumps;
      this.airJuggleRefreshes = 0;
      this.currentPlatform = null;
      this.isFastFalling = false;
      this.isPlunging = false;
      this.airSpinTimer = 0;
      this.airSpinAngle = 0;

      if (wasPlunging) {
        // Meteor Plunge Dive impact shockwave!
        if (audioEngine) audioEngine.playSfx('explosion');
        if (particles) {
          particles.addHeavyLanding(this.x, this.groundY, '#fde047');
          particles.addShockwaveRing(this.x, this.groundY, 125, '#f59e0b', 4.2);
          particles.addDebris(this.x, this.groundY, '#f59e0b', 8);
        }
        if (projectiles) {
          const odMult = this.isPinkOverdrive ? 2.0 : 1.0;
          projectiles.push({
            x: this.x,
            y: this.groundY - 24,
            width: 190,
            height: 56,
            vx: 0,
            vy: 0,
            damage: Math.round(44 * odMult * (this.isFusion ? 1.4 : 1.0)),
            type: 'plungeShockwave',
            color: '#f59e0b',
            life: 0.28,
            knockX: 310,
            knockY: -260
          });
        }
        this.attackPhase = 'recovery';
        this.attackRecoveryTimer = 0.14;
        this.actionTimer = 0.14;
        this.actionDuration = 0.14;
        this.attackElapsed = (this.attackStartupDur || 0.065) + (this.attackActiveDur || 0.380);
      } else if (wasAirborne && prevVy > 220) {
        if (audioEngine) audioEngine.playSfx('land');
        if (particles) {
          particles.addHeavyLanding(this.x, this.groundY, hadFastFall ? '#fbbf24' : '#e2e8f0');
          particles.addPoof(this.x - 16, this.groundY - 5, '#e2e8f0');
          particles.addPoof(this.x + 16, this.groundY - 5, '#e2e8f0');
          particles.addShockwaveRing(this.x, this.groundY, hadFastFall ? 100 : 65, hadFastFall ? '#f59e0b' : '#cbd5e1', 3.5);
          particles.addDebris(this.x, this.groundY, '#94a3b8', hadFastFall ? 10 : 5);
        }

        // Steven's bubble slam impact damage (only when Bubble Shield skill is active — silent & clean!)
        if (this.activeChar === 'steven' && (this.bubbleTimer > 0 || this.actionType === 'shield')) {
          if (audioEngine) {
            audioEngine.playSfx('bubble');
          }
          if (particles) {
            particles.addShockwaveRing(this.x, this.y, 120, '#ff94ba', 4.5);
            particles.addRosePetals(this.x, this.y - 10, 12);
            particles.addExplosion(this.x, this.y - 15, '#ff94ba', 16);
          }
          if (projectiles) {
            projectiles.push({
              x: this.x,
              y: this.y - 25,
              width: 170,
              height: 55,
              vx: 0,
              vy: 0,
              damage: Math.round(55 * (this.isPinkOverdrive ? 2.0 : 1.0)),
              type: 'bubbleShockwave',
              life: 0.32,
              color: '#ff94ba'
            });
          }
        }
      }
    }

    // Stage bounds (Widescreen 2600px Arena)
    const maxX = this.stageWidth || 2600;
    if (this.x < 35) this.x = 35;
    if (this.x > maxX - 35) this.x = maxX - 35;

    // Wall-Slide & Wall-Kick Acrobatic Movement
    const isAtStageWall = (this.x <= 45 || this.x >= maxX - 45);
    if (!this.isGrounded && isAtStageWall && this.vy > 80) {
      this.isWallSliding = true;
      this.vy = Math.min(180, this.vy); // Wall friction slows descent
      this._wallSlideVfxTimer = (this._wallSlideVfxTimer || 0) + dt;
      if (particles && this._wallSlideVfxTimer >= 0.14) {
        this._wallSlideVfxTimer = 0;
        particles.addSparkle(this.x, this.y - 16, '#cbd5e1', 3, 2.2);
      }
      if (input.jump && !this.jumpDebounce) {
        this.jumpDebounce = true;
        this.vy = -720;
        const kickDir = (this.x <= 45 ? 1 : -1);
        this.vx = kickDir * 450;
        this.facing = kickDir;
        this.canDoubleJump = true;
        if (audioEngine) audioEngine.playSfx('jump');
        if (particles) particles.addSparkle(this.x, this.y - 20, '#38bdf8', 10, 4);
      }
    } else {
      this.isWallSliding = false;
    }

    // Guard / Shielding Stance (Universal Finite Guard Gauge — strictly [Shift]/[C] / P2 [RShift]/[/], NEVER [S]!)
    const canHoldGuard = this.isShielding ? (this.guardMeter > 0) : (this.guardMeter >= 20);
    if (input.shield && this.guardBrokenTimer <= 0 && canHoldGuard && this.hitstunTimer <= 0 && !this.isDodging && !this.isSpinDashing && this.attackPhase === 'idle') {
      if (!this.isShielding) this.shieldEnterTimer = 0.14;
      this.isShielding = true;
      this.actionType = 'shield';
      this.vx = 0;
    } else if (this.bubbleTimer <= 0) {
      if (this.isShielding) {
        this.isShielding = false;
        this.shieldEnterTimer = 0;
        if (this.actionType === 'shield') this.actionType = null;
      }
    }

    // Attack Triggers (J, K, L) — Strict Frame Discipline (No raw-key bypass on whiff; cancels require hit-confirm!)
    const canChainCancel = this.hitConfirmTimer > 0 && this.attackPhase === 'recovery';
    const canSkillHitConfirmCancel = this.hitConfirmTimer > 0 && this.attackType === 'J' && this.attackPhase === 'active'
      && (this.attackElapsed || 0) >= ((this.attackStartupDur || 0.06) + (this.attackActiveDur || 0.11) * 0.45);
    const isActionable = this.hitstunTimer <= 0 && !this.isDodging && !this.isSpinDashing && !(this.isShielding && this.bubbleTimer <= 0) && (this.attackPhase === 'idle' || canChainCancel);
    const isSkillActionable = isActionable || (this.hitstunTimer <= 0 && !this.isDodging && !this.isSpinDashing && !(this.isShielding && this.bubbleTimer <= 0) && canSkillHitConfirmCancel);
    const tryAttack = isActionable && ((input.attack && !prev.attack) || (input.attack && this.attackCooldown <= 0 && this.attackPhase === 'idle') || this.inputBuffer?.action === 'attack');
    const trySpecial = isSkillActionable && ((input.special && !prev.special) || this.inputBuffer?.action === 'special');
    const trySkill = isSkillActionable && ((input.skill && !prev.skill) || this.inputBuffer?.action === 'skill');

    if (tryAttack && this.attackCooldown <= 0) {
      if (this.inputBuffer?.action === 'attack') this.inputBuffer = null;
      this.executeAttackJ(audioEngine, particles, projectiles, input);
    } else if (trySpecial && this.specialCooldown <= 0) {
      if (this.inputBuffer?.action === 'special') this.inputBuffer = null;
      this.hitConfirmTimer = 0;
      this.executeSpecialK(audioEngine, particles, projectiles);
    } else if (trySkill && this.skillCooldown <= 0) {
      if (this.inputBuffer?.action === 'skill') this.inputBuffer = null;
      this.hitConfirmTimer = 0;
      this.executeSkillL(audioEngine, particles, pickups, projectiles);
    }

    // Explicit Startup -> Active -> Recovery Frame Machine
    if (this.actionTimer > 0) {
      this.actionTimer -= dt;
      this.attackElapsed = (this.attackElapsed || 0) + dt;
      this.attackFrame = (1 - Math.max(0, this.actionTimer) / Math.max(0.01, this.actionDuration)) * 3;
      if (this.attackPhase !== 'idle') {
        const sDur = this.attackStartupDur || 0.06;
        const aDur = this.attackActiveDur || 0.11;
        if (this.attackElapsed < sDur) {
          this.attackPhase = 'startup';
          this.attackRecoveryTimer = 0;
        } else if (this.attackElapsed < sDur + aDur) {
          this.attackPhase = 'active';
          this.attackRecoveryTimer = 0;
        } else {
          this.attackPhase = 'recovery';
          this.attackRecoveryTimer = Math.max(0, this.actionTimer);
        }
      }
      if (this.actionTimer <= 0) {
        this.actionTimer = 0;
        this.isAttacking = false;
        this.attackPhase = 'idle';
        this.attackElapsed = 0;
        this.attackRecoveryTimer = 0;
        this.attackFrame = 0;
        if (this.actionType !== 'shield' || (!input.shield && this.bubbleTimer <= 0)) {
          this.actionType = null;
        }
      }
    } else {
      this.isAttacking = false;
      this.attackPhase = 'idle';
      this.attackElapsed = 0;
      this.attackRecoveryTimer = 0;
      this.attackFrame = 0;
      if (this.hitstunTimer <= 0 && this.actionType === 'hitstun') {
        this.actionType = null;
        this.canTechRoll = false;
      }
    }
  }

  // --- UNIVERSAL DODGE / EVASIVE DASH (ALL 10 GUARDIANS) ---
  executeDodge(audioEngine, particles, input = null) {
    if (this.dodgeCooldown > 0 || this.isDodging || this.isSpinDashing || this.hitstunTimer > 0) return;

    this.isDodging = true;
    this.dodgeDuration = 0.30;
    this.dodgeTimer = this.dodgeDuration;
    this.dodgeCooldown = 0.58;
    this.invulnerableTimer = 0.22; // Crisp timed i-frames inside 0.30s dash (rewards reading telegraphs!)
    this.parryWindow = 0.12; // Precision flash-step parry window

    // Determine dodge direction
    let dir = this.facing;
    if (input && input.left && !input.right) {
      dir = -1;
      this.facing = -1;
    } else if (input && input.right && !input.left) {
      dir = 1;
      this.facing = 1;
    }
    this.dodgeDirection = dir;
    this.dodgeVx = dir * 520;

    // Clean state transition into dodge
    this.isAttacking = false;
    this.isPlunging = false;
    this.attackPhase = 'idle';
    this.actionTimer = 0;
    this.actionType = 'dodge';
    if (this.activeChar === 'connie' && !this.isFusion) {
      this.riposteTimer = 2.8;
    }

    if (audioEngine) audioEngine.playSfx('dash');

    if (particles) {
      const c = this.activeChar;
      const dashCol = (typeof OVERDRIVE_THEMES !== 'undefined' && OVERDRIVE_THEMES[c]?.color) || '#38bdf8';
      particles.addDashAfterImage(this.x, this.y, this.facing, dashCol);
      if (c === 'steven') {
        particles.addSparkle(this.x, this.y - 20, '#ff94ba', 12, 4);
      } else if (c === 'garnet') {
        particles.addSparkle(this.x, this.y - 20, '#ef4444', 8, 3);
        particles.addSparkle(this.x, this.y - 20, '#38bdf8', 8, 3);
      } else if (c === 'amethyst') {
        particles.addSparkle(this.x, this.y - 15, '#c084fc', 14, 5);
      } else if (c === 'pearl') {
        particles.addSparkle(this.x, this.y - 30, '#a5f3fc', 12, 4);
      } else if (c === 'bismuth') {
        particles.addSparkle(this.x, this.groundY - 5, '#f97316', 16, 5);
      } else if (c === 'peridot') {
        particles.addSparkle(this.x, this.groundY - 5, '#84cc16', 14, 4);
      } else if (c === 'lapis') {
        particles.addSparkle(this.x, this.y - 25, '#38bdf8', 16, 5);
      } else if (c === 'rose') {
        particles.addRosePetals(this.x, this.y - 25, 8);
        particles.addSparkle(this.x, this.y - 25, '#fbcfe8', 12, 4);
      } else if (c === 'connie') {
        particles.addSparkle(this.x, this.y - 25, '#f472b6', 14, 5);
        particles.addSparkle(this.x, this.y - 25, '#93c5fd', 10, 4);
      } else if (c === 'jasper') {
        particles.addSparkle(this.x, this.groundY - 10, '#ea580c', 16, 6);
        particles.addSparkle(this.x, this.groundY - 10, '#fbbf24', 12, 4);
      }
    }
  }

  // --- [J] SIGNATURE PER-GUARDIAN FIGHTING STYLES (DIRECTIONAL & AERIAL NORMALS) ---
  executeAttackJ(audioEngine, particles, projectiles, input = null) {
    this.isAttacking = true;
    this.attackType = 'J';
    this.actionType = 'punch';
    this.attackInflictsScorch = false;
    this.isPlunging = false;
    this._swingId = (this._swingId || 0) + 1;
    if (this._swingHitSet) this._swingHitSet.clear();
    else this._swingHitSet = new Set();

    // Directional & Aerial Normal Selection (Up+J Launcher, Down+J Sweep, Air J, Air Down+J Meteor Plunge!)
    let variant = 'neutral';
    if (!this.isGrounded) {
      variant = (input && input.down) ? 'plunge' : 'air';
    } else if (input && input.up) {
      variant = 'up';
    } else if (input && input.down) {
      variant = 'down';
    }
    this.attackVariant = variant;

    const profile = (this.isFusion && this.fusionData)
      ? (FUSION_COMBO_PROFILES[this.fusionData.id] || FUSION_COMBO_PROFILE)
      : (HERO_COMBO_PROFILES[this.activeChar] || HERO_COMBO_PROFILES.steven);
    const chainLen = (profile.cadence && profile.cadence.length) || 3;
    const isDirectional = (variant !== 'neutral');
    if (isDirectional) {
      this.comboStep = 0;
    } else {
      this.comboStep = (this.comboStepTimer > 0) ? (this.comboStep + 1) % chainLen : 0;
    }
    const isFinisher = (!isDirectional && this.comboStep === chainLen - 1);
    const perfectLink = (!isDirectional && this.comboStepTimer > 0.12 && this.comboStep > 0);
    this.isFinisherSwing = isFinisher;
    this.lastPerfectLink = perfectLink;
    this.comboLinkBonus = perfectLink ? 0.12 : 0;
    this.attackCombo = this.comboStep;
    this.attackStyle = profile.style || 'boxer';
    this.comboStepTimer = isDirectional ? 0.38 : (profile.cadence[this.comboStep] + 0.36);
    this.attackDamageMult = (isDirectional ? 1.15 : profile.damage[this.comboStep]) * (1 + this.comboLinkBonus);
    this.attackRangeBonus = profile.range ? (profile.range[this.comboStep] || 0) : 0;
    this.attackKnockMult = isDirectional ? 1.15 : profile.knock[this.comboStep];
    this.attackGuardTimer = (!isDirectional && profile.guard && profile.guard[this.comboStep]) ? profile.guard[this.comboStep] : 0;
    this.attackSuperArmorTimer = (profile.superArmor && profile.superArmor[this.comboStep]) ? (profile.cadence[this.comboStep] + 0.14) : 0;
    this.attackPullIn = (!isDirectional && !!(profile.pull && profile.pull[this.comboStep]));
    this.attackLiftY = (!isDirectional && profile.lift && profile.lift[this.comboStep]) ? profile.lift[this.comboStep] : 0;
    this.attackArmorBreak = (!isDirectional && !!(profile.armorBreak && profile.armorBreak[this.comboStep]));

    // Apply Directional / Aerial Normal Properties
    if (variant === 'up') {
      this.attackDamageMult *= 1.18;
      this.attackLiftY = -410; // High Launcher -> Jump-Cancel into Aerial Rave!
      this.attackRangeBonus += 12;
      this.attackKnockMult = 0.65;
      this.comboMoveName = 'RISING LAUNCHER!';
    } else if (variant === 'down') {
      this.attackDamageMult *= 1.05;
      this.attackRangeBonus += 18;
      this.attackArmorBreak = true; // Low sweep breaks guards & trips!
      this.attackKnockMult = 0.72;
      this.comboMoveName = 'LOW SWEEP!';
    } else if (variant === 'air') {
      this.attackDamageMult *= 1.12;
      this.attackRangeBonus += 14;
      this.comboMoveName = 'AERIAL SLASH!';
    } else if (variant === 'plunge') {
      this.attackDamageMult *= 1.38;
      this.attackArmorBreak = true;
      this.isPlunging = true;
      this.vy = Math.max(this.vy, 580);
      this.vx = this.facing * 120;
      this.comboMoveName = 'METEOR PLUNGE!';
    }

    // Explicit Startup -> Active -> Recovery Frame Data
    let cd = isDirectional ? (variant === 'plunge' ? 0.34 : 0.24) : profile.cadence[this.comboStep];
    const fd = (typeof getMoveFrameData === 'function')
      ? getMoveFrameData(cd, variant, isFinisher)
      : { startup: 0.06, active: 0.11, recovery: 0.12, total: 0.29 };
    this.attackStartupDur = fd.startup;
    this.attackActiveDur = fd.active;
    this.attackRecoveryDur = fd.recovery;
    this.actionDuration = fd.total;
    this.actionTimer = fd.total;
    this.attackElapsed = 0;
    this.attackPhase = 'startup';
    this.attackRecoveryTimer = 0;

    // Style-specific vertical hop / vault / backstep kinematics
    const stepHop = (!isDirectional && profile.hop && profile.hop[this.comboStep]) ? profile.hop[this.comboStep] : 0;
    if (stepHop < 0 && this.isGrounded) {
      this.vy = Math.min(this.vy, stepHop);
      this.isGrounded = false;
    }

    // Parry Counter Window (1.5x next attack after Perfect Parry!)
    if (this.parryCounterTimer > 0) {
      this.attackDamageMult *= 1.50;
      this.parryCounterTimer = 0;
    }

    // Passive Combat Modifiers for All 10 Playable Guardians (All Wired & Functional!)
    if (!this.isFusion) {
      const ch = this.activeChar;
      if (ch === 'garnet' && this.counterBuffTimer > 0) {
        this.attackDamageMult *= 1.35;
      } else if (ch === 'amethyst') {
        this.momentumStacks = Math.min(5, (this.momentumStacks || 0) + 1);
        this.momentumDecayTimer = 4.5;
        this.attackDamageMult *= (1 + this.momentumStacks * 0.05);
        cd *= Math.max(0.70, 1 - this.momentumStacks * 0.06);
      } else if (ch === 'pearl') {
        this.precisionHitCount = (this.precisionHitCount || 0) + 1;
        if (this.precisionHitCount % 3 === 0) {
          this.attackDamageMult *= 1.6;
          this.specialCooldown = Math.max(0, this.specialCooldown - 0.6);
          this.skillCooldown = Math.max(0, this.skillCooldown - 0.6);
        }
      } else if (ch === 'bismuth') {
        this.forgeHitCount = (this.forgeHitCount || 0) + 1;
        if (this.forgeHitCount % 3 === 0) {
          this.attackDamageMult *= 1.35;
          this.attackInflictsScorch = true;
          if (particles) {
            particles.addFireRing(this.x + this.facing * 42, this.y - 18, '#f97316');
          }
        }
      } else if (ch === 'lapis' && !this.isGrounded) {
        this.attackDamageMult *= 1.25;
      } else if (ch === 'rose' && isFinisher) {
        if (typeof this.onTeamHeal === 'function') this.onTeamHeal(this, 0.5);
        if (particles) {
          particles.addRosePetals(this.x, this.y - 38, 10);
        }
      } else if (ch === 'connie') {
        if (this.riposteTimer > 0) this.attackDamageMult *= 1.35;
        if (isFinisher) this.riposteTimer = 2.8;
      } else if (ch === 'jasper') {
        const hpRatio = this.getHpRatio();
        this.attackDamageMult *= (1 + (1 - hpRatio) * 0.35);
      }
    }
    const cdMult = (this.gameRef && this.gameRef.arcadeBoons && this.gameRef.arcadeBoons.cdMult) ? this.gameRef.arcadeBoons.cdMult : 1;
    this.attackCooldown = cd * cdMult;
    this.maxAttackCd = Math.max(0.10, this.attackCooldown);

    const moveLabel = isDirectional ? this.comboMoveName : ((profile.moves && profile.moves[this.comboStep]) || '');
    this.comboMoveName = moveLabel;
    const lungeSpd = isDirectional
      ? (variant === 'down' ? 140 : (variant === 'up' ? 65 : (variant === 'air' ? 90 : 120)))
      : ((profile.lunge && profile.lunge[this.comboStep] !== undefined) ? profile.lunge[this.comboStep] : 110);
    this.comboImpulseVx = this.facing * lungeSpd;
    this.comboImpulseTimer = 0.14;

    if (isFinisher) {
      if (particles) {
        const finCol = (this.isFusion && this.fusionData?.color) || (OVERDRIVE_THEMES[this.activeChar]?.color) || '#fde047';
        if (particles.addShockwaveRing) {
          particles.addShockwaveRing(this.x + this.facing * 36, this.y - 42, this.isFusion ? 88 : 62, finCol, 3.4);
        }
        if (particles.addSkillBurst) {
          particles.addSkillBurst(this.x + this.facing * 32, this.y - 46, this.isFusion && this.fusionData ? this.fusionData.id : this.activeChar, this.facing);
        }
      }
      if (projectiles) {
        this.spawnComboFinisher(audioEngine, particles, projectiles);
        if (typeof this.onComboFinisher === 'function') this.onComboFinisher(this.activeChar, perfectLink, this);
      }
    }

    if (this.isFusion && this.fusionData) {
      const f = this.fusionData;
      const odMult = this.isPinkOverdrive ? (this.dualOverdrive ? 2.5 : 2.0) : 1.0;
      const dmgMult = odMult * (this.hasSynergyBuff ? 1.25 : 1.0) * (1 + this.comboLinkBonus);
      if (f.id === 'opal') {
        // Opal Long-Range Bow String: fires actual seeking starlight arrows at distant targets on every combo step!
        this.actionType = 'throw';
        audioEngine.playSfx('laser');
        const arrowY = this.y - 54;
        const arrowX = this.x + this.facing * 42;
        if (projectiles) {
          if (this.comboStep === 0) {
            // 1: Swift Star Arrow
            projectiles.push({
              x: arrowX, y: arrowY,
              vx: this.facing * 940, vy: 0,
              radius: 17, damage: Math.round(48 * dmgMult),
              type: 'fusionOpalArrow', color: '#67e8f9', life: 1.45,
              homing: 380, pierceLeft: 1, knockX: 210, knockY: -90, hitText: 'STAR ARROW!'
            });
          } else if (this.comboStep === 1) {
            // 2: Twin Spread Volley
            for (const vy of [-80, 80]) {
              projectiles.push({
                x: arrowX, y: arrowY,
                vx: this.facing * 960, vy,
                radius: 17, damage: Math.round(42 * dmgMult),
                type: 'fusionOpalArrow', color: '#a5b4fc', life: 1.45,
                homing: 420, pierceLeft: 1, knockX: 240, knockY: -120, hitText: 'TWIN VOLLEY!'
              });
            }
          } else if (this.comboStep === 2) {
            // 3: Vaulting Backstep Snipe (graceful archer leap back + fast piercing arrow)
            if (this.isGrounded) this.vy = Math.min(this.vy, -190);
            projectiles.push({
              x: arrowX, y: arrowY - 6,
              vx: this.facing * 1060, vy: -35,
              radius: 20, damage: Math.round(68 * dmgMult),
              type: 'fusionOpalArrow', color: '#c084fc', life: 1.55,
              homing: 480, pierceLeft: 2, knockX: 310, knockY: -190, hitText: 'SNIPE PIERCE!'
            });
          } else {
            // 4: Finisher - Great Starlight Piercer + 2 Wingman Arrows
            for (const cfg of [{ vy: 0, r: 26, dmg: 96, p: 4 }, { vy: -120, r: 16, dmg: 42, p: 2 }, { vy: 120, r: 16, dmg: 42, p: 2 }]) {
              projectiles.push({
                x: arrowX, y: arrowY,
                vx: this.facing * 1120, vy: cfg.vy,
                radius: cfg.r, damage: Math.round(cfg.dmg * dmgMult),
                type: 'fusionOpalArrow', color: cfg.r > 20 ? '#fde047' : '#818cf8', life: 1.65,
                homing: 520, pierceLeft: cfg.p, knockX: 420, knockY: -240, hitText: 'STARLIGHT GREAT-ARROW!'
              });
            }
          }
        }
        if (particles) {
          particles.addThrustPierce(arrowX + this.facing * 14, arrowY, this.facing, '#818cf8');
          particles.addSparkle(arrowX + this.facing * 14, arrowY, '#67e8f9', isFinisher ? 22 : 12, 5);
        }
        return;
      }
      else if (f.id === 'stevonnie') {
        audioEngine.playSfx('sword');
        particles.addCelSlashSmear(this.x + this.facing * 42, this.y - 46, isFinisher ? 82 : 64, -1.35, 1.1, '#ec4899', '#fde047', this.facing);
        particles.addRosePetals(this.x + this.facing * 52, this.y - 44, isFinisher ? 9 : 4);
        if (isFinisher) particles.addEnergyRibbon(this.x + this.facing * 48, this.y - 44, this.facing, '#f472b6', '#ffffff', 4);
      }
      else if (f.id === 'rainbow2') {
        audioEngine.playSfx('sword');
        particles.addCelSlashSmear(this.x + this.facing * 46, this.y - 46, isFinisher ? 78 : 60, -1.2, 1.0, '#38bdf8', '#fde047', this.facing);
        particles.addEnergyRibbon(this.x + this.facing * 44, this.y - 44, this.facing, '#f472b6', '#38bdf8', isFinisher ? 5 : 3);
      }
      else if (f.id === 'rainbowClassic') {
        audioEngine.playSfx('sword');
        particles.addCelSlashSmear(this.x + this.facing * 46, this.y - 48, isFinisher ? 82 : 62, -1.45, 1.15, '#f472b6', '#67e8f9', this.facing);
        particles.addEnergyRibbon(this.x + this.facing * 48, this.y - 46, this.facing, '#c084fc', '#fde047', isFinisher ? 5 : 3);
      }
      else if (f.id === 'smoky') {
        audioEngine.playSfx('whip');
        particles.addWhipSnap(this.x + this.facing * 56, this.y - 36, this.facing, '#a855f7');
        particles.addCelSlashSmear(this.x + this.facing * 48, this.y - 38, isFinisher ? 76 : 56, -1.1, 1.25, '#c084fc', '#fde047', this.facing);
      }
      else if (f.id === 'malachite') {
        audioEngine.playSfx('water');
        particles.addWaterStream(this.x + this.facing * 52, this.y - 38, this.facing, '#2dd4bf');
        particles.addCelSlashSmear(this.x + this.facing * 48, this.y - 42, isFinisher ? 86 : 66, -1.4, 1.05, '#0d9488', '#ccfbf1', this.facing);
        if (isFinisher) particles.addGroundCrater(this.x + this.facing * 64, this.groundY, '#2dd4bf', 76);
      }
      else if (f.id === 'sugilite') {
        audioEngine.playSfx('explosion');
        particles.addCelSlashSmear(this.x + this.facing * 52, this.y - 42, isFinisher ? 92 : 70, -1.5, 1.2, '#9333ea', '#fde047', this.facing);
        particles.addGroundCrater(this.x + this.facing * 62, this.groundY, '#a855f7', isFinisher ? 84 : 58);
      }
      else if (f.id === 'sardonyx') {
        audioEngine.playSfx('explosion');
        particles.addCelSlashSmear(this.x + this.facing * 50, this.y - 44, isFinisher ? 86 : 66, -1.3, 1.2, '#e11d48', '#fde047', this.facing);
        particles.addGroundCrater(this.x + this.facing * 58, this.groundY, '#fde047', isFinisher ? 76 : 52);
      }
      else {
        audioEngine.playSfx('punch');
        particles.addCelSlashSmear(this.x + this.facing * 46, this.y - 42, isFinisher ? 82 : 62, -1.25, 1.15, '#ea580c', '#fde047', this.facing);
        if (f.id === 'sunstone') {
          particles.addFireRing(this.x + this.facing * 45, this.groundY, '#ea580c');
          if (isFinisher) particles.addGroundCrater(this.x + this.facing * 56, this.groundY, '#f97316', 74);
        }
      }

      particles.addSparkle(this.x + this.facing * 55, this.y - 35, f.glowColor || '#ffffff', 12, 6);
      return;
    }

    if (this.activeChar === 'steven') {
      audioEngine.playSfx('shield');
      particles.addCelSlashSmear(this.x + this.facing * 32, this.y - 36, isFinisher ? 64 : 48, -1.2, 1.05, '#ff6097', '#ffffff', this.facing);
      particles.addRosePetals(this.x + this.facing * 40, this.y - 35, isFinisher ? 8 : 4);
      if (isFinisher) particles.addShockwaveRing(this.x + this.facing * 44, this.y - 32, 68, '#ff94ba', 3.4);
      particles.addSparkle(this.x + this.facing * 35, this.y - 30, '#ff94ba', 7, 3);
    } else if (this.activeChar === 'garnet') {
      if (isFinisher) {
        audioEngine.playSfx('explosion');
        particles.addGroundCrater(this.x + this.facing * 52, this.groundY, '#ef4444', 72);
        particles.addLightningArc(this.x + this.facing * 20, this.groundY, this.x + this.facing * 68, this.groundY, '#fbbf24');
      } else {
        audioEngine.playSfx('punch');
      }
      const isUppercut = (this.comboStep === 2);
      particles.addCelSlashSmear(this.x + this.facing * 36, this.y - (isUppercut ? 50 : 38), isFinisher ? 68 : 52, isUppercut ? 0.5 : -1.25, isUppercut ? -1.45 : 1.0, '#e11d48', '#fde047', this.facing);
      particles.addSparkle(this.x + this.facing * 45, this.y - 35, '#fbbf24', 9, 5);
    } else if (this.activeChar === 'amethyst') {
      // Spiked Dual Whip Flurry
      audioEngine.playSfx('whip');
      particles.addWhipSnap(this.x + this.facing * 60, this.y - 35, this.facing, '#c084fc');
      particles.addCelSlashSmear(this.x + this.facing * 46, this.y - 36, isFinisher ? 72 : 54, -1.3, 1.25, '#a855f7', '#f0abfc', this.facing);
      particles.addEnergyRibbon(this.x + this.facing * 48, this.y - 35, this.facing, '#c084fc', '#ffffff', isFinisher ? 4 : 2);
    } else if (this.activeChar === 'pearl') {
      audioEngine.playSfx('spear');
      particles.addCelSlashSmear(this.x + this.facing * 44, this.y - 42, isFinisher ? 68 : 52, -1.25, 1.05, '#38bdf8', '#ffffff', this.facing);
      particles.addEnergyRibbon(this.x + this.facing * 46, this.y - 42, this.facing, '#67e8f9', '#fef08a', isFinisher ? 4 : 2);
      if (this.comboStep === 0 || isFinisher) {
        particles.addThrustPierce(this.x + this.facing * 50, this.y - 42, this.facing, '#38bdf8');
      }
    } else if (this.activeChar === 'bismuth') {
      if (isFinisher) {
        audioEngine.playSfx('explosion');
        particles.addGroundCrater(this.x + this.facing * 52, this.groundY, '#f97316', 76);
      } else {
        audioEngine.playSfx('hammer');
      }
      particles.addCelSlashSmear(this.x + this.facing * 42, this.y - 38, isFinisher ? 74 : 56, -1.4, 1.15, '#ea580c', '#fde047', this.facing);
      particles.addSparkle(this.x + this.facing * 50, this.y - 35, '#f59e0b', 10, 5);
    } else if (this.activeChar === 'peridot') {
      // Ferrokinetic Metal Claws + Lime Energy Arcs
      audioEngine.playSfx('metal');
      particles.addCelSlashSmear(this.x + this.facing * 42, this.y - 38, isFinisher ? 64 : 48, -1.15, 1.05, '#84cc16', '#ecfccb', this.facing);
      if (isFinisher) {
        particles.addLightningArc(this.x + this.facing * 20, this.y - 38, this.x + this.facing * 64, this.y - 38, '#a3e635');
      }
      particles.addSparkle(this.x + this.facing * 50, this.y - 38, '#84cc16', 10, 5);
    } else if (this.activeChar === 'lapis') {
      audioEngine.playSfx('water');
      particles.addWaterStream(this.x + this.facing * 55, this.y - 36, this.facing, '#38bdf8');
      particles.addCelSlashSmear(this.x + this.facing * 46, this.y - 38, isFinisher ? 74 : 56, -1.35, 1.1, '#0ea5e9', '#e0f2fe', this.facing);
      particles.addEnergyRibbon(this.x + this.facing * 48, this.y - 36, this.facing, '#38bdf8', '#ffffff', isFinisher ? 4 : 2);
    } else if (this.activeChar === 'rose') {
      audioEngine.playSfx('sword');
      particles.addCelSlashSmear(this.x + this.facing * 42, this.y - 40, isFinisher ? 72 : 54, -1.35, 1.1, '#f43f5e', '#fbcfe8', this.facing);
      particles.addRosePetals(this.x + this.facing * 45, this.y - 40, isFinisher ? 9 : 5);
      if (isFinisher) {
        particles.addHolyHeal(this.x + this.facing * 45, this.y - 40, '#fbcfe8');
      }
    } else if (this.activeChar === 'connie') {
      // Knight's Iaido 5-Hit Swordsmanship: Quick-Draw -> Rising Cross -> Crescent -> Vault -> Helm-Splitter!
      audioEngine.playSfx('sword');
      particles.addCelSlashSmear(this.x + this.facing * 44, this.y - 40, isFinisher ? 74 : 54, -1.4, 1.15, '#f472b6', '#ffffff', this.facing);
      if (this.comboStep === 0) {
        particles.addThrustPierce(this.x + this.facing * 46, this.y - 38, this.facing, '#f472b6');
      } else if (isFinisher) {
        particles.addGroundCrater(this.x + this.facing * 56, this.groundY, '#f43f5e', 66);
      }
      particles.addEnergyRibbon(this.x + this.facing * 44, this.y - 38, this.facing, '#f472b6', '#fde047', 2);
    } else if (this.activeChar === 'jasper') {
      // Beta Quartz Brawler Combo: Gut Punch -> Hammer Fist -> Seismic Helmet Crash!
      if (isFinisher) {
        audioEngine.playSfx('explosion');
        particles.addGroundCrater(this.x + this.facing * 54, this.groundY, '#ea580c', 80);
        particles.addFireRing(this.x + this.facing * 50, this.y, '#ea580c');
      } else {
        audioEngine.playSfx('punch');
      }
      particles.addCelSlashSmear(this.x + this.facing * 44, this.y - 38, isFinisher ? 76 : 56, -1.35, 1.15, '#ea580c', '#fde047', this.facing);
      particles.addSparkle(this.x + this.facing * 50, this.y - 32, '#fbbf24', 10, 5);
    }
  }

  // Freebuff finisher: each Guardian's third hit releases their signature weapon
  // technique as a short-range wave, flurry or shockwave based on canon.
  spawnComboFinisher(audioEngine, particles, projectiles) {
    const profile = (this.isFusion && this.fusionData)
      ? (FUSION_COMBO_PROFILES[this.fusionData.id] || FUSION_COMBO_PROFILE)
      : HERO_COMBO_PROFILES[this.activeChar];
    if (!profile || !profile.finisher || !projectiles) return;
    const f = profile.finisher;
    const dir = this.facing;
    const count = f.count || 1;
    const dmgScale = (this.isPinkOverdrive ? 2.0 : 1.0) * (this.hasSynergyBuff ? 1.25 : 1.0) * (this.isFusion ? 1.35 : 1.0);

    for (let i = 0; i < count; i++) {
      const offsetY = count > 1 ? (i - (count - 1) / 2) * (f.spread || 0) : 0;
      const proj = {
        x: this.x + dir * 48,
        y: this.y - 38 + offsetY,
        vx: dir * (f.speed || 320),
        vy: 0,
        radius: f.radius || 0,
        width: f.width || 0,
        height: f.height || 0,
        damage: Math.round((f.damage || 14) * dmgScale),
        type: f.type,
        color: f.color || '#fbbf24',
        life: this.isFusion ? 0.34 : 0.22,
        hitText: f.label,
        knockX: f.knockX || 280,
        knockY: f.knockY || -120,
        hurtTime: 0.4
      };
      projectiles.push(proj);
    }

    if (audioEngine) {
      try { audioEngine.playSfx('whoosh'); } catch (e) {}
    }
    if (particles) {
      particles.addSparkle(this.x + dir * 60, this.y - 34, f.color || '#fde047', 18, 6);
    }
  }

  // --- [K] SPECIAL WEAPON ATTACK (10 GEMS) ---
  executeSpecialK(audioEngine, particles, projectiles) {
    const cdMult = (this.gameRef && this.gameRef.arcadeBoons && this.gameRef.arcadeBoons.cdMult) ? this.gameRef.arcadeBoons.cdMult : 1;
    this.specialCooldown = 0.85 * cdMult;
    this.maxSpecialCd = Math.max(0.2, this.specialCooldown);
    this.isAttacking = true;
    this.attackType = 'K';
    this.actionType = 'throw';
    this.attackStartupDur = 0.08;
    this.attackActiveDur = 0.14;
    this.attackRecoveryDur = 0.16;
    this.actionDuration = 0.38;
    this.actionTimer = 0.38;
    this.attackElapsed = 0;
    this.attackPhase = 'startup';
    this.attackRecoveryTimer = 0;
    this._swingId = (this._swingId || 0) + 1;
    if (this._swingHitSet) this._swingHitSet.clear();
    const odMult = this.isPinkOverdrive ? (this.dualOverdrive ? 2.5 : 2.0) : 1.0;
    const jasperBerserk = (!this.isFusion && this.activeChar === 'jasper') ? (1 + (1 - this.getHpRatio()) * 0.35) : 1.0;
    const dmgMult = odMult * jasperBerserk * (this.isFusion ? 1.35 : 1.0) * (this.hasSynergyBuff ? 1.25 : 1.0);
    if (particles) {
      const kMeta = getTypeMeta(this.getMoveType('k'));
      particles.addShockwaveRing(this.x + this.facing * 26, this.y - 40, this.isFusion ? 78 : 54, kMeta.color || '#f472b6', 3.6);
      particles.addSparkle(this.x + this.facing * 28, this.y - 42, kMeta.color || '#ffffff', this.isFusion ? 14 : 9, 5);
      if (particles.addSkillBurst) {
        particles.addSkillBurst(this.x + this.facing * 32, this.y - 46, this.isFusion && this.fusionData ? this.fusionData.id : this.activeChar, this.facing);
      }
    }

    if (this.isFusion && this.fusionData) {
      this.executeFusionSpecialK(audioEngine, particles, projectiles, dmgMult);
      return;
    }

    if (this.activeChar === 'steven') {
      // Rose's Shield Throw (Bounces & Ricochets + Healing Petal Surge!)
      audioEngine.playSfx('shield');
      projectiles.push({
        x: this.x + this.facing * 25,
        y: this.y - 36,
        vx: this.facing * 560,
        vy: 0,
        radius: 21,
        damage: Math.round(40 * dmgMult),
        type: 'stevenShield',
        color: '#ff6097',
        bounces: 4,
        startX: this.x,
        life: 2.0
      });
      if (particles) {
        particles.addRosePetals(this.x, this.y - 35, 10);
        particles.addShockwaveRing(this.x + this.facing * 25, this.y - 36, 48, '#f472b6', 3.5);
      }
    } else if (this.activeChar === 'garnet') {
      // Twin Rocket Gauntlet Salvo (Ruby & Sapphire Dual Fists with crisp recoil & muzzle bursts!)
      audioEngine.playSfx('rocket');
      this.comboImpulseVx = -this.facing * 140;
      this.comboImpulseTimer = 0.12;
      for (const offsetY of [-9, 9]) {
        const isRuby = offsetY < 0;
        const spawnX = this.x + this.facing * (30 + (offsetY > 0 ? 12 : 0));
        const spawnY = this.y - 38 + offsetY;
        projectiles.push({
          x: spawnX,
          y: spawnY,
          vx: this.facing * (offsetY > 0 ? 600 : 540),
          vy: 0,
          radius: 21,
          damage: Math.round(34 * dmgMult),
          knockX: 340,
          knockY: -120,
          hurtTime: 0.36,
          type: 'garnetGauntlet',
          color: isRuby ? '#e11d48' : '#2563eb',
          life: 1.05
        });
        if (particles) {
          particles.addHitSpark(spawnX + this.facing * 6, spawnY, isRuby ? '#e11d48' : '#38bdf8', 20, 0);
          particles.addShockwaveRing(spawnX, spawnY, 34, isRuby ? '#fbbf24' : '#38bdf8', 3.0);
        }
      }
      if (particles) {
        particles.addFireRing(this.x + this.facing * 25, this.y - 38, '#e11d48');
        particles.addHitSpark(this.x + this.facing * 32, this.y - 38, '#fbbf24', 24, 0);
      }
      particles.addSparkle(this.x, this.y - 38, '#f59e0b', 18, 5);
    } else if (this.activeChar === 'amethyst') {
      // Authentic Quartz Spin Dash (Melee Quartz Buzzsaw Rush attached to Amethyst!)
      audioEngine.playSfx('spindash');
      this.isSpinDashing = true;
      this.spinDashTimer = 0.55;
      this.actionDuration = 0.55;
      this.actionTimer = 0.55;
      this.vx = this.facing * 560;
      projectiles.push({
        x: this.x + this.facing * 18,
        y: this.y - 24,
        vx: this.facing * 560,
        vy: 0,
        followOwner: this,
        offsetX: 18,
        offsetY: -24,
        radius: 38,
        damage: Math.round(52 * dmgMult),
        type: 'amethystSpinDashHit',
        color: '#c084fc',
        life: 0.55
      });
      if (particles) {
        particles.addWhipSnap(this.x + this.facing * 20, this.y - 20, this.facing, '#c084fc');
        particles.addDashAfterImage(this.x, this.y, this.facing, '#c084fc');
        particles.addShockwaveRing(this.x + this.facing * 20, this.y - 24, 65, '#a855f7', 3);
      }
      particles.addSparkle(this.x, this.y - 20, '#e9d5ff', 20, 6);
    } else if (this.activeChar === 'pearl') {
      // Spear Laser Beam (3 Piercing Cyan Star-Lasers!)
      audioEngine.playSfx('laser');
      for (let k = -1; k <= 1; k++) {
        projectiles.push({
          x: this.x + this.facing * 42,
          y: this.y - 44 + k * 9,
          vx: this.facing * 740,
          vy: k * 24,
          radius: 13,
          damage: Math.round(38 * dmgMult),
          type: 'pearlLaser',
          color: '#38bdf8',
          life: 1.15
        });
      }
      if (particles) {
        particles.addThrustPierce(this.x + this.facing * 40, this.y - 44, this.facing, '#38bdf8');
        particles.addHitSpark(this.x + this.facing * 42, this.y - 44, '#ffffff', 22, 0);
      }
      particles.addSparkle(this.x + this.facing * 40, this.y - 44, '#67e8f9', 14, 5);
    } else if (this.activeChar === 'bismuth') {
      // Lore-Accurate Molten Hammer Leap Slam (preserves actionType='throw' so isAnvilThrow pose renders!)
      audioEngine.playSfx('hammer');
      this.actionType = 'throw';
      this.attackStartupDur = 0.08;
      this.attackActiveDur = 0.20;
      this.attackRecoveryDur = 0.16;
      this.actionDuration = 0.44;
      this.actionTimer = 0.44;
      this.comboImpulseVx = this.facing * 430;
      this.comboImpulseTimer = 0.34;
      if (this.isGrounded) {
        this.vy = -290;
        this.isGrounded = false;
      }
      this.invulnerableTimer = Math.max(this.invulnerableTimer, 0.30);
      projectiles.push({
        x: this.x + this.facing * 42,
        y: this.y - 32,
        vx: 0,
        vy: 0,
        followOwner: this,
        offsetX: 44,
        offsetY: -30,
        width: 92,
        height: 84,
        radius: 44,
        pierceLeft: 6,
        damage: Math.round(64 * dmgMult),
        knockX: 320,
        knockY: -190,
        type: 'bismuthAnvil',
        color: '#f97316',
        hitText: '⚒️ ANVIL SLAM!',
        life: 0.42
      });
      if (particles) {
        particles.addHammerQuake(this.x + this.facing * 44, this.y, '#f97316');
        particles.addFireRing(this.x + this.facing * 40, this.y - 28, '#fbbf24');
      }
      particles.addSparkle(this.x + this.facing * 38, this.y - 36, '#ea580c', 18, 6);
    } else if (this.activeChar === 'peridot') {
      // Authentic Ferrokinetic Scrap Salvo (Levitates 3 Crisp Homing Magnetic Shards!)
      this.attackStartupDur = 0.07;
      this.attackActiveDur = 0.22;
      this.attackRecoveryDur = 0.16;
      this.actionDuration = 0.45;
      this.actionTimer = 0.45;
      audioEngine.playSfx('metal');
      const scrapTypes = ['metalGirder', 'scrapGear', 'trashLid'];
      if (particles) {
        particles.addLightningArc(this.x, this.y - 40, this.x + this.facing * 54, this.y - 40, '#84cc16');
        particles.addHitSpark(this.x + this.facing * 36, this.y - 42, '#ecfccb', 20, 0);
      }
      for (let s = 0; s < 3; s++) {
        this.scheduleAction(s * 0.07, () => {
          projectiles.push({
            x: this.x + this.facing * (35 + s * 22),
            y: this.y - 46 - (s * 8),
            vx: this.facing * (630 + s * 60),
            vy: (s - 1) * 26,
            homing: 300,
            radius: 20,
            damage: Math.round(28 * dmgMult),
            knockX: 220,
            knockY: -95,
            type: scrapTypes[s],
            moveType: 'shock',
            ownerPlayerId: this.playerId,
            color: '#84cc16',
            hitText: '⚡ FERRO SHARD!',
            life: 1.25
          });
          if (particles) particles.addSparkle(this.x + this.facing * 35, this.y - 42, '#a3e635', 10, 4);
        });
      }
    } else if (this.activeChar === 'lapis') {
      // Hydro-Chains & Giant Water Fist (Snares & stuns enemies!)
      audioEngine.playSfx('water');
      projectiles.push({
        x: this.x + this.facing * 35,
        y: this.y - 40,
        vx: this.facing * 620,
        vy: 0,
        radius: 28,
        damage: Math.round(50 * dmgMult),
        type: 'hydroFist',
        color: '#38bdf8',
        stunTime: 0.85,
        hitText: 'HYDRO SNARE!',
        life: 1.25
      });
      if (particles) {
        particles.addWaterStream(this.x + this.facing * 35, this.y - 40, this.facing, '#38bdf8');
        particles.addHitSpark(this.x + this.facing * 38, this.y - 40, '#e0f2fe', 20, 0);
      }
      particles.addSparkle(this.x + this.facing * 35, this.y - 40, '#0284c7', 16, 5);
    } else if (this.activeChar === 'rose') {
      // Healing Petal Cyclone Wave (Pierces foes with rose-petal knockback & restores ally vigor!)
      this.attackStartupDur = 0.08;
      this.attackActiveDur = 0.14;
      this.attackRecoveryDur = 0.16;
      this.actionDuration = 0.38;
      this.actionTimer = 0.38;
      audioEngine.playSfx('shield');
      projectiles.push({
        x: this.x + this.facing * 30,
        y: this.y - 38,
        vx: this.facing * 540,
        vy: 0,
        radius: 26,
        pierceLeft: 3,
        damage: Math.round(44 * dmgMult),
        knockX: 270,
        knockY: -135,
        type: 'roseShield',
        color: '#f43f5e',
        hitText: '🌹 PETAL WAVE!',
        bounces: 3,
        startX: this.x,
        life: 1.8
      });
      if (typeof this.onTeamHeal === 'function') this.onTeamHeal(this, 1);
      if (particles) {
        particles.addHolyHeal(this.x + this.facing * 25, this.y - 38, '#f43f5e');
        particles.addShockwaveRing(this.x + this.facing * 28, this.y - 38, 56, '#f43f5e', 3.4);
      }
      particles.addRosePetals(this.x, this.y - 35, 16);
    } else if (this.activeChar === 'connie') {
      // Lore-Accurate Sworn Sword Iai-Lunge (Pure Human Sword Dash-Cut + Projectile Deflect — NO magic beam!)
      audioEngine.playSfx('sword');
      this.actionType = 'throw';
      this.actionDuration = 0.30;
      this.actionTimer = 0.30;
      this.comboImpulseVx = this.facing * 640;
      this.comboImpulseTimer = 0.24;
      this.invulnerableTimer = Math.max(this.invulnerableTimer, 0.24);
      projectiles.push({
        x: this.x + this.facing * 46,
        y: this.y - 38,
        vx: this.facing * 640,
        vy: 0,
        followOwner: this,
        offsetX: 48,
        offsetY: -38,
        deflectEnemyShots: true,
        width: 82,
        height: 78,
        radius: 40,
        pierceLeft: 5,
        damage: Math.round(52 * dmgMult),
        type: 'connieSwordBeam',
        color: '#f472b6',
        hitText: '⚔️ IAI LUNGE!',
        life: 0.26
      });
      if (particles) {
        particles.addDashAfterImage(this.x, this.y, this.facing, '#f472b6');
        particles.addThrustPierce(this.x + this.facing * 42, this.y - 38, this.facing, '#f472b6');
        particles.addDoubleSlashX(this.x + this.facing * 44, this.y - 38, this.facing, '#fbcfe8');
      }
      particles.addSparkle(this.x + this.facing * 42, this.y - 38, '#fbcfe8', 18, 6);
    } else if (this.activeChar === 'jasper') {
      // Lore-Accurate Crash Helmet Bull-Rush (Pure Physical Armored Quartz Charge — heavy wall-bounce knockback!)
      audioEngine.playSfx('rocket');
      audioEngine.playSfx('hammer');
      this.actionType = 'throw';
      this.attackStartupDur = 0.07;
      this.attackActiveDur = 0.23;
      this.attackRecoveryDur = 0.14;
      this.actionDuration = 0.44;
      this.actionTimer = 0.44;
      this.comboImpulseVx = this.facing * 650;
      this.comboImpulseTimer = 0.40;
      this.invulnerableTimer = Math.max(this.invulnerableTimer, 0.38);
      projectiles.push({
        x: this.x + this.facing * 36,
        y: this.y - 44,
        vx: this.facing * 650,
        vy: 0,
        followOwner: this,
        offsetX: 36,
        offsetY: -44,
        width: 82,
        height: 68,
        radius: 40,
        pierceLeft: 6,
        damage: Math.round(68 * dmgMult),
        knockX: 390,
        knockY: -170,
        type: 'jasperCrashHelmet',
        color: '#ea580c',
        hitText: '🪖 HELMET RAM!',
        life: 0.42
      });
      if (particles) {
        particles.addDashAfterImage(this.x, this.y, this.facing, '#ea580c');
        particles.addHammerQuake(this.x + this.facing * 35, this.y, '#ea580c');
        particles.addFireRing(this.x + this.facing * 35, this.y, '#ea580c');
      }
      particles.addSparkle(this.x + this.facing * 35, this.y - 44, '#f97316', 22, 6);
    }
  }

  // --- [L] SIGNATURE GEM SKILL (10 GUARDIANS) ---
  executeSkillL(audioEngine, particles, pickups = [], projectiles = []) {
    if (!Array.isArray(pickups)) pickups = [];
    if (!Array.isArray(projectiles)) projectiles = [];
    const cdMult = (this.gameRef && this.gameRef.arcadeBoons && this.gameRef.arcadeBoons.cdMult) ? this.gameRef.arcadeBoons.cdMult : 1;
    this.skillCooldown = 3.2 * cdMult;
    this.maxSkillCd = Math.max(0.5, this.skillCooldown);
    this.isAttacking = true;
    this.attackType = 'L';
    this.attackStartupDur = 0.10;
    this.attackActiveDur = 0.22;
    this.attackRecoveryDur = 0.22;
    this.attackElapsed = 0;
    this.attackPhase = 'startup';
    this.attackRecoveryTimer = 0;
    this._swingId = (this._swingId || 0) + 1;
    if (this._swingHitSet) this._swingHitSet.clear();
    const odMult = this.isPinkOverdrive ? (this.dualOverdrive ? 2.5 : 2.0) : 1.0;
    const jasperBerserk = (!this.isFusion && this.activeChar === 'jasper') ? (1 + (1 - this.getHpRatio()) * 0.35) : 1.0;
    const dmgMult = odMult * jasperBerserk * (this.isFusion ? 1.4 : 1.0) * (this.hasSynergyBuff ? 1.25 : 1.0);
    const slamY = this.y;
    // Resolve ground surface or nearest platform directly beneath hero so ground skills never float mid-air!
    let groundSnapY = this.isGrounded ? slamY : this.groundY;
    if (!this.isGrounded && Array.isArray(this._lastPlatforms)) {
      for (const plat of this._lastPlatforms) {
        if (this.x >= plat.x - 24 && this.x <= plat.x + plat.width + 24 && plat.y >= this.y - 8 && plat.y < groundSnapY) {
          groundSnapY = plat.y;
        }
      }
    }
    if (particles) {
      const lMeta = getTypeMeta(this.getMoveType('l'));
      particles.addShockwaveRing(this.x, slamY - 12, this.isFusion ? 135 : 92, lMeta.color || '#fde047', 4.8);
      particles.addSparkle(this.x, slamY - 46, lMeta.color || '#ffffff', this.isFusion ? 20 : 12, 7);
      if (particles.addSkillBurst) {
        particles.addSkillBurst(this.x + this.facing * 32, this.y - 46, this.isFusion && this.fusionData ? this.fusionData.id : this.activeChar, this.facing);
      }
    }

    if (this.isFusion && this.fusionData) {
      this.executeFusionSkillL(audioEngine, particles, pickups, projectiles, dmgMult);
      return;
    }

    if (this.activeChar === 'steven') {
      // Rose's Bubble & Cookie Cat Starburst Heal
      this.actionType = 'shield';
      this.actionDuration = 0.55;
      this.actionTimer = 0.55;
      audioEngine.playSfx('bubble');
      audioEngine.playSfx('cookie');
      this.isShielding = true;
      this.bubbleTimer = 2.2;
      this.invulnerableTimer = 2.2;
      if (typeof this.hp === 'number' && typeof this.maxHp === 'number' && this.hp < this.maxHp) {
        this.hp = Math.min(this.maxHp, this.hp + 1);
      }

      // 2-Player Co-Op Shared Team Heal: Heals partner for +1 Heart directly!
      if (typeof this.onTeamHeal === 'function') {
        this.onTeamHeal(this, 1);
      }

      pickups.push({
        x: this.x,
        y: slamY - 12,
        type: 'cookie',
        life: 15
      });

      projectiles.push({
        x: this.x,
        y: slamY - 36,
        width: 175,
        height: 76,
        damage: Math.round(42 * dmgMult),
        type: 'bubbleShockwave',
        life: 0.38
      });
      if (particles) {
        particles.addHolyHeal(this.x, slamY, '#ff94ba');
        particles.addImpactFrame(this.x, slamY - 35, '#ff94ba', 165);
        particles.addCollectBurst(this.x, slamY - 35, '#ff94ba');
        particles.addHitSpark(this.x, slamY - 40, '#fde047', 26, 0);
      }
      particles.addRosePetals(this.x, slamY - 35, 14);
      particles.addSparkle(this.x, slamY - 35, '#ff94ba', 22, 6);
    } else if (this.activeChar === 'garnet') {
      // Giant Gauntlets Seismic Slam! (Aligned 0.54s duration + extended active slam window synchronized with leap impact!)
      this.actionType = 'skill';
      this.actionDuration = 0.54;
      this.actionTimer = 0.54;
      audioEngine.playSfx('explosion');
      particles.addExplosion(this.x, slamY - 15, '#fbbf24', 26);
      if (particles) {
        particles.addImpactFrame(this.x, slamY - 25, '#fbbf24', 195);
        particles.addHeavyLanding(this.x, slamY, '#e11d48');
        particles.addHammerQuake(this.x, slamY, '#fbbf24');
        particles.addLightningArc(this.x - 75, slamY, this.x + 75, slamY, '#fbbf24');
      }
      particles.addSparkle(this.x, slamY, '#fbbf24', 32, 9);
      particles.addSparkle(this.x, slamY, '#e11d48', 32, 9);
      projectiles.push({
        x: this.x,
        y: slamY - 24,
        width: 250,
        height: 56,
        damage: Math.round(68 * dmgMult),
        type: 'giantGauntletSlam',
        life: 0.56
      });
      for (const dir of [-1, 1]) {
        projectiles.push({
          x: this.x + dir * 38,
          y: slamY - 22,
          vx: dir * 420,
          vy: 0,
          width: 72,
          height: 46,
          damage: Math.round(32 * dmgMult),
          type: 'seismicShockwave',
          color: '#fbbf24',
          life: 0.48
        });
      }
      const slamOriginX = this.x;
      this.scheduleAction(0.19, () => {
        if (particles) {
          particles.addHeavyLanding(slamOriginX, slamY, '#e11d48');
          particles.addHammerQuake(slamOriginX, slamY, '#fbbf24');
          particles.addLightningArc(slamOriginX - 90, slamY - 4, slamOriginX + 90, slamY - 4, '#38bdf8');
        }
      });
    } else if (this.activeChar === 'amethyst') {
      // Dual Whip Ground Slam & Violet Energy Geysers (4 Rising Eruptions at player elevation!)
      this.actionType = 'skill';
      this.actionDuration = 0.60;
      this.actionTimer = 0.60;
      audioEngine.playSfx('whip');
      audioEngine.playSfx('rocket');
      const originX = this.x;
      const originDir = this.facing;
      for (let i = 0; i < 4; i++) {
        this.scheduleAction(i * 0.08, () => {
          const gx = originX + originDir * (52 + i * 56);
          projectiles.push({
            x: gx,
            y: slamY - 60,
            width: 62,
            height: 120,
            radius: 34,
            damage: Math.round(44 * dmgMult),
            type: 'purpleGeyser',
            moveType: 'launch',
            ownerPlayerId: this.playerId,
            color: '#a855f7',
            life: 0.60,
            maxLife: 0.60
          });
          if (particles) {
            particles.addHammerQuake(gx, slamY, '#a855f7');
            particles.addHitSpark(gx, slamY - 65, '#fde047', 18, Math.PI / 4);
            particles.addLightningArc(gx - 20, slamY, gx + 20, slamY - 60, '#c084fc');
            particles.addSparkle(gx, slamY - 15, '#d8b4fe', 10, 5);
          }
        });
      }
    } else if (this.activeChar === 'pearl') {
      // Holo-Pearl Training Clone Summon + Twin Guard Starlight Slash!
      this.actionType = 'skill';
      this.actionDuration = 0.45;
      this.actionTimer = 0.45;
      audioEngine.playSfx('laser');
      const isOd = this.isPinkOverdrive;
      projectiles.push({
        x: this.x + this.facing * 45,
        y: slamY - 42,
        vx: this.facing * 480,
        vy: 0,
        facing: this.facing,
        radius: 34,
        damage: Math.round(58 * dmgMult),
        type: 'holoPearl',
        color: isOd ? '#f472b6' : '#67e8f9',
        isOverdrive: isOd,
        life: 2.4,
        maxLife: 2.4,
        hitCooldowns: {}
      });
      if (particles) {
        const pCol = isOd ? '#f472b6' : '#38bdf8';
        particles.addImpactFrame(this.x + this.facing * 40, slamY - 42, pCol, 155);
        particles.addDoubleSlashX(this.x + this.facing * 45, slamY - 42, this.facing, pCol);
        particles.addThrustPierce(this.x + this.facing * 45, slamY - 42, this.facing, pCol);
      }
      particles.addSparkle(this.x + this.facing * 45, slamY - 42, isOd ? '#f472b6' : '#a5f3fc', 22, 6);
    } else if (this.activeChar === 'bismuth') {
      // Molten Forge Breaking Point! Ground-snapped heavy hammer quake + omnidirectional lava shockwaves
      this.actionType = 'skill';
      this.attackStartupDur = 0.10;
      this.attackActiveDur = 0.22;
      this.attackRecoveryDur = 0.18;
      this.actionDuration = 0.50;
      this.actionTimer = 0.50;
      audioEngine.playSfx('explosion');
      particles.addExplosion(this.x, groundSnapY - 15, '#f97316', 26);
      if (particles) {
        particles.addImpactFrame(this.x, groundSnapY - 22, '#f97316', 185);
        particles.addHeavyLanding(this.x, groundSnapY, '#fb923c');
        particles.addHammerQuake(this.x, groundSnapY, '#f97316');
      }
      particles.addSparkle(this.x, groundSnapY, '#f97316', 30, 9);
      projectiles.push({
        x: this.x,
        y: groundSnapY - 24,
        width: 250,
        height: 54,
        damage: Math.round(70 * dmgMult),
        knockX: 360,
        knockY: -280,
        type: 'moltenShockwave',
        color: '#f97316',
        hitText: '🌋 FORGE QUAKE!',
        life: 0.44
      });
      for (const dir of [-1, 1]) {
        projectiles.push({
          x: this.x + dir * 42,
          y: groundSnapY - 20,
          vx: dir * 390,
          vy: 0,
          width: 78,
          height: 44,
          damage: Math.round(30 * dmgMult),
          knockX: 320,
          knockY: -220,
          type: 'moltenShockwave',
          color: '#fb923c',
          life: 0.42
        });
      }
    } else if (this.activeChar === 'peridot') {
      // Homeworld Flask Robonoid Drone & Ground-Snapped Ferrokinetic Eruption Pulse
      this.actionType = 'skill';
      this.attackStartupDur = 0.10;
      this.attackActiveDur = 0.25;
      this.attackRecoveryDur = 0.20;
      this.actionDuration = 0.55;
      this.actionTimer = 0.55;
      audioEngine.playSfx('metal');
      audioEngine.playSfx('laser');
      projectiles.push({
        x: this.x + this.facing * 35,
        y: groundSnapY - 18,
        vx: this.facing * 380,
        vy: 0,
        radius: 22,
        damage: Math.round(48 * dmgMult),
        knockX: 250,
        knockY: -130,
        type: 'flaskRobonoid',
        color: '#84cc16',
        life: 1.8
      });
      projectiles.push({
        x: this.x,
        y: groundSnapY - 42,
        width: 236,
        height: 84,
        damage: Math.round(58 * dmgMult),
        knockX: 290,
        knockY: -195,
        type: 'magneticVortex',
        color: '#84cc16',
        hitText: '⚡ FERRO ERUPTION!',
        life: 0.52
      });
      if (particles) {
        particles.addImpactFrame(this.x, groundSnapY - 40, '#84cc16', 165);
        particles.addLightningArc(this.x - 65, groundSnapY - 40, this.x + 65, groundSnapY - 40, '#84cc16');
        particles.addLightningArc(this.x - 45, groundSnapY - 60, this.x + 45, groundSnapY - 20, '#a3e635');
      }
      particles.addSparkle(this.x, groundSnapY - 35, '#a3e635', 25, 7);
    } else if (this.activeChar === 'lapis') {
      // Water Wings Tidal Surge! Ground-snapped to floor or nearest platform beneath Lapis so the ocean wave never floats mid-air!
      this.actionType = 'skill';
      this.actionDuration = 0.60;
      this.actionTimer = 0.60;
      audioEngine.playSfx('water');
      const waveFacing = this.facing;
      const waveFloorY = groundSnapY;
      projectiles.push({
        x: this.x + waveFacing * 42,
        y: waveFloorY - 65,
        vx: waveFacing * 520,
        vy: 0,
        facing: waveFacing,
        width: 100,
        height: 145,
        radius: 72,
        damage: Math.round(72 * dmgMult),
        type: 'tidalWave',
        color: '#0284c7',
        life: 1.6,
        maxLife: 1.6
      });
      if (particles) {
        particles.addImpactFrame(this.x + waveFacing * 35, waveFloorY - 45, '#38bdf8', 180);
        particles.addWaterStream(this.x + waveFacing * 40, waveFloorY - 65, waveFacing, '#0284c7');
        particles.addWaterStream(this.x + waveFacing * 60, waveFloorY - 40, waveFacing, '#38bdf8');
      }
      particles.addSparkle(this.x, waveFloorY - 45, '#38bdf8', 28, 8);
      particles.addSparkle(this.x, waveFloorY - 45, '#e0f2fe', 20, 6);
    } else if (this.activeChar === 'rose') {
      // Sacred Tears of Resurrection! Ground-snapped petal shock-dome + sanctuary heal
      this.actionType = 'heal';
      this.attackStartupDur = 0.10;
      this.attackActiveDur = 0.25;
      this.attackRecoveryDur = 0.20;
      this.actionDuration = 0.55;
      this.actionTimer = 0.55;
      audioEngine.playSfx('bubble');
      audioEngine.playSfx('cookie');
      if (typeof this.hp === 'number' && typeof this.maxHp === 'number' && this.hp < this.maxHp) {
        this.hp = Math.min(this.maxHp, this.hp + 1);
      }

      if (typeof this.onTeamHeal === 'function') {
        this.onTeamHeal(this, 1);
      }

      pickups.push({
        x: this.x,
        y: groundSnapY - 12,
        type: 'cookie',
        life: 15
      });
      pickups.push({
        x: this.x + 35,
        y: groundSnapY - 12,
        type: 'cookie',
        life: 15
      });
      projectiles.push({
        x: this.x,
        y: groundSnapY - 42,
        width: 230,
        height: 86,
        damage: Math.round(54 * dmgMult),
        knockX: 310,
        knockY: -205,
        type: 'roseShockwave',
        color: '#f43f5e',
        hitText: '🌹 ROSE SANCTUARY!',
        life: 0.42
      });
      if (particles) {
        particles.addHolyHeal(this.x, groundSnapY, '#fbcfe8');
        particles.addHolyHeal(this.x + 35, groundSnapY, '#f43f5e');
        particles.addVictoryLightRays(this.x, groundSnapY - 40, '#fbcfe8', 12);
        particles.addCollectBurst(this.x, groundSnapY - 35, '#ff86e6');
      }
      particles.addRosePetals(this.x, groundSnapY - 35, 24);
      particles.addSparkle(this.x, groundSnapY - 35, '#fbcfe8', 28, 8);
    } else if (this.activeChar === 'connie') {
      // Sword Stance: Pearl's Disciple (Shadow Step Multi-Slash!)
      this.actionType = 'skill';
      this.actionDuration = 0.55;
      this.actionTimer = 0.55;
      audioEngine.playSfx('whoosh');
      audioEngine.playSfx('sword');
      this.invulnerableTimer = 0.55;
      const dashDist = this.facing * 260;
      const startX = this.x;
      this.x = Math.max(45, Math.min((this.stageWidth || 2600) - 45, this.x + dashDist));
      if (particles) {
        particles.addDashAfterImage(startX, slamY, this.facing, '#f472b6');
        particles.addImpactFrame(this.x, slamY - 38, '#f472b6', 175);
      }

      for (let s = 1; s <= 3; s++) {
        const sx = startX + (dashDist / 4) * s;
        projectiles.push({
          x: sx,
          y: slamY - 38,
          width: 88,
          height: 68,
          damage: Math.round(62 * dmgMult),
          type: 'connieShadowSlash',
          life: 0.36
        });
        if (particles) {
          particles.addThrustPierce(sx, slamY - 38, this.facing, '#f472b6');
          particles.addDoubleSlashX(sx, slamY - 38, this.facing, '#ff94ba');
        }
      }
      particles.addSparkle(this.x, slamY - 35, '#ff94ba', 24, 7);
      particles.addSparkle(startX, slamY - 35, '#f472b6', 20, 6);
    } else if (this.activeChar === 'jasper') {
      // Quartz Tornado Spin Dash (Spiked Beta Comet Vortex with ground-snapped quake dust & heavy wall-bounce knockback!)
      audioEngine.playSfx('explosion');
      this.isSpinDashing = true;
      this.spinDashTimer = 0.65;
      this.attackStartupDur = 0.08;
      this.attackActiveDur = 0.41;
      this.attackRecoveryDur = 0.16;
      this.actionDuration = 0.65;
      this.actionTimer = 0.65;
      this.invulnerableTimer = 0.65;
      this.vx = this.facing * 590;
      projectiles.push({
        x: this.x + this.facing * 20,
        y: slamY - 24,
        vx: this.facing * 520,
        vy: 0,
        followOwner: this,
        offsetX: 20,
        offsetY: -24,
        radius: 40,
        damage: Math.round(68 * dmgMult),
        knockX: 410,
        knockY: -190,
        type: 'jasperSpinDashHit',
        color: '#ea580c',
        hitText: '🔶 COMET VORTEX!',
        life: 0.65
      });
      if (particles) {
        particles.addImpactFrame(this.x + this.facing * 25, slamY - 24, '#ea580c', 180);
        particles.addDashAfterImage(this.x, slamY, this.facing, '#f97316');
        particles.addFireRing(this.x, groundSnapY, '#ea580c');
        particles.addHammerQuake(this.x + this.facing * 35, groundSnapY, '#ea580c');
      }
      particles.addExplosion(this.x + this.facing * 35, groundSnapY - 15, '#ea580c', 22);
      particles.addSparkle(this.x, slamY - 15, '#fbbf24', 22, 7);
      particles.addSparkle(this.x, slamY - 15, '#ea580c', 22, 7);
    }
  }

  executeFusionSpecialK(audioEngine, particles, projectiles, dmgMult = 1.0) {
    const f = this.fusionData;
    const fid = f.id;
    const slamY = this.y;
    this.attackType = 'K';
    this.actionType = 'throw';
    this.attackPhase = 'active';
    this.actionDuration = 0.42;
    this.actionTimer = 0.42;

    if (fid === 'stevonnie') {
      // Stevonnie: Shield Hover Dropkick + Trailing Rose Sword Wave!
      audioEngine.playSfx('shield');
      audioEngine.playSfx('whoosh');
      this.vx = this.facing * 370;
      projectiles.push({
        x: this.x + this.facing * 38,
        y: slamY - 35,
        vx: this.facing * 660,
        vy: 0,
        radius: 38,
        damage: Math.round(80 * dmgMult),
        type: 'fusionHoverDropkick',
        color: '#ec4899',
        life: 1.2
      });
      projectiles.push({
        x: this.x + this.facing * 24,
        y: slamY - 40,
        vx: this.facing * 520,
        vy: 0,
        width: 120,
        height: 80,
        damage: Math.round(38 * dmgMult),
        type: 'connieSwordBeam',
        color: '#f43f5e',
        life: 0.75
      });
      if (particles) {
        particles.addThrustPierce(this.x + this.facing * 35, slamY - 35, this.facing, '#ec4899');
        particles.addHitSpark(this.x + this.facing * 35, slamY - 35, '#fde047', 26, 0);
      }
      particles.addRosePetals(this.x, slamY - 35, 16);
    } else if (fid === 'smoky') {
      // Smoky Quartz: 4-String Tethered Yo-Yo Barrage!
      audioEngine.playSfx('whip');
      for (const offsetY of [-24, -8, 8, 24]) {
        projectiles.push({
          x: this.x + this.facing * 38,
          y: slamY - 36 + offsetY,
          originX: this.x + this.facing * 12,
          originY: slamY - 36,
          vx: this.facing * (620 - Math.abs(offsetY) * 2),
          vy: offsetY * 3.0,
          radius: Math.abs(offsetY) === 8 ? 32 : 21,
          damage: Math.round((Math.abs(offsetY) === 8 ? 52 : 34) * dmgMult),
          type: 'fusionYoYo',
          color: '#a855f7',
          life: 1.05
        });
      }
      if (particles) {
        particles.addWhipSnap(this.x + this.facing * 35, slamY - 35, this.facing, '#a855f7');
        particles.addHitSpark(this.x + this.facing * 38, slamY - 35, '#fde047', 26, Math.PI / 4);
      }
      particles.addSparkle(this.x + this.facing * 35, slamY - 35, '#c084fc', 24, 6);
    } else if (fid === 'rainbow2') {
      // Rainbow Quartz 2.0: Prismatic Parasol Blaster + 5-Color Rainbow Star Volley!
      audioEngine.playSfx('laser');
      audioEngine.playSfx('whoosh');
      projectiles.push({
        x: this.x + this.facing * 40,
        y: slamY - 40,
        vx: this.facing * 660,
        vy: 0,
        radius: 34,
        damage: Math.round(76 * dmgMult),
        type: 'fusionParasolRocket',
        color: '#38bdf8',
        life: 1.05
      });
      const starPalette = ['#f43f5e', '#fb923c', '#fde047', '#34d399', '#c084fc'];
      const fanVy = [-115, -55, 0, 55, 115];
      for (let i = 0; i < fanVy.length; i++) {
        projectiles.push({
          x: this.x + this.facing * 44,
          y: slamY - 42,
          vx: this.facing * 630,
          vy: fanVy[i],
          radius: 17,
          damage: Math.round(28 * dmgMult),
          type: 'fusionPrismCannon',
          color: starPalette[i],
          life: 0.95
        });
      }
      if (particles) {
        particles.addThrustPierce(this.x + this.facing * 35, slamY - 40, this.facing, '#38bdf8');
        particles.addCollectBurst(this.x + this.facing * 35, slamY - 40, '#f472b6');
      }
      particles.addSparkle(this.x, slamY - 40, '#f472b6', 22, 6);
    } else if (fid === 'sunstone') {
      // Sunstone: Solar Rocket Punch!
      audioEngine.playSfx('rocket');
      audioEngine.playSfx('punch');
      projectiles.push({
        x: this.x + this.facing * 38,
        y: slamY - 42,
        vx: this.facing * 660,
        vy: 0,
        radius: 36,
        damage: Math.round(86 * dmgMult),
        type: 'fusionSunGauntlet',
        color: '#ea580c',
        life: 1.15
      });
      if (particles) {
        particles.addFireRing(this.x + this.facing * 35, slamY, '#ea580c');
        particles.addHitSpark(this.x + this.facing * 40, slamY - 42, '#fde047', 26, 0);
      }
      particles.addSparkle(this.x, slamY - 42, '#fde047', 24, 6);
    } else if (fid === 'sugilite') {
      // Sugilite: Earthquake Stomp at current elevation!
      audioEngine.playSfx('hammer');
      for (const dir of [-1, 1]) {
        projectiles.push({
          x: this.x + dir * 48,
          y: slamY - 24,
          vx: dir * 540,
          vy: 0,
          width: 100,
          height: 58,
          damage: Math.round(94 * dmgMult),
          type: 'seismicShockwave',
          color: '#7e22ce',
          life: 0.95
        });
      }
      if (particles) {
        particles.addHammerQuake(this.x, slamY, '#7e22ce');
        particles.addShockwaveRing(this.x, slamY, 145, '#c084fc', 4.5);
      }
    } else if (fid === 'sardonyx') {
      // Sardonyx: Spinning Hammer Drill!
      audioEngine.playSfx('hammer');
      audioEngine.playSfx('whoosh');
      projectiles.push({
        x: this.x + this.facing * 42,
        y: slamY - 40,
        vx: this.facing * 620,
        vy: 0,
        radius: 38,
        damage: Math.round(88 * dmgMult),
        type: 'fusionHammerDrill',
        color: '#fb7185',
        life: 1.05
      });
      if (particles) {
        particles.addHammerQuake(this.x + this.facing * 40, slamY, '#fb7185');
        particles.addHitSpark(this.x + this.facing * 42, slamY - 40, '#fde047', 24, Math.PI / 4);
      }
      particles.addSparkle(this.x, slamY - 40, '#fdba74', 22, 6);
    } else if (fid === 'opal') {
      // Opal: Long-Range Seeking 5-Arrow Volley (reaches clear across the arena!)
      audioEngine.playSfx('laser');
      const angles = [-140, -70, 0, 70, 140];
      for (const vy of angles) {
        projectiles.push({
          x: this.x + this.facing * 42,
          y: slamY - 54,
          vx: this.facing * 920,
          vy: vy,
          radius: 20,
          damage: Math.round(92 * dmgMult),
          type: 'fusionOpalArrow',
          color: '#818cf8',
          life: 1.55,
          homing: 460,
          pierceLeft: 2,
          knockX: 320,
          knockY: -180,
          hitText: 'OPAL VOLLEY!'
        });
      }
      if (particles) {
        particles.addThrustPierce(this.x + this.facing * 42, slamY - 54, this.facing, '#818cf8');
        particles.addHitSpark(this.x + this.facing * 45, slamY - 54, '#67e8f9', 26, 0);
      }
      particles.addSparkle(this.x, slamY - 52, '#c084fc', 24, 6);
    } else if (fid === 'malachite') {
      // Malachite: Glacial Ice Hand Slam at current elevation!
      audioEngine.playSfx('water');
      audioEngine.playSfx('hammer');
      projectiles.push({
        x: this.x + this.facing * 125,
        y: slamY - 58,
        vx: 0,
        vy: 0,
        width: 130,
        height: 120,
        damage: Math.round(98 * dmgMult),
        type: 'fusionGlacialFist',
        color: '#2dd4bf',
        life: 0.85
      });
      if (particles) {
        particles.addWaterStream(this.x + this.facing * 125, slamY - 55, this.facing, '#2dd4bf');
        particles.addShockwaveRing(this.x + this.facing * 125, slamY, 130, '#a7f3d0', 4.0);
      }
      particles.addSparkle(this.x + this.facing * 125, slamY - 45, '#a7f3d0', 26, 7);
    } else if (fid === 'rainbowClassic') {
      // Rainbow Quartz Classic: Rose Petal Barrier Thrust!
      audioEngine.playSfx('sword');
      audioEngine.playSfx('shield');
      projectiles.push({
        x: this.x + this.facing * 42,
        y: slamY - 42,
        vx: this.facing * 580,
        vy: 0,
        width: 118,
        height: 98,
        damage: Math.round(86 * dmgMult),
        type: 'roseShockwave',
        color: '#f43f5e',
        life: 0.80
      });
      if (particles) particles.addHolyHeal(this.x + this.facing * 40, slamY - 40, '#f43f5e');
      particles.addRosePetals(this.x, slamY - 35, 18);
    }
  }

  executeFusionSkillL(audioEngine, particles, pickups, projectiles, dmgMult = 1.0) {
    const f = this.fusionData;
    const fid = f.id;
    const slamY = this.y;
    this.attackType = 'L';
    this.actionType = 'skill';
    this.attackPhase = 'active';
    this.actionDuration = 0.65;
    this.actionTimer = 0.65;
    this.invulnerableTimer = 0.75;
    if (audioEngine && audioEngine.duckMusic) audioEngine.duckMusic(0.75, 1.2);

    if (fid === 'stevonnie') {
      // Stevonnie: Rose Sword Wave + Team Heal Spark!
      audioEngine.playSfx('sword');
      audioEngine.playSfx('whoosh');
      if (typeof this.hp === 'number' && typeof this.maxHp === 'number' && this.hp < this.maxHp) {
        this.hp = Math.min(this.maxHp, this.hp + 1);
      }
      if (typeof this.onTeamHeal === 'function') this.onTeamHeal(this, 1);
      projectiles.push({
        x: this.x + this.facing * 52,
        y: slamY - 50,
        vx: this.facing * 580,
        vy: 0,
        width: 290,
        height: 155,
        damage: Math.round(135 * dmgMult),
        type: 'fusionRoseSwordWave',
        color: '#ec4899',
        life: 1.4
      });
      if (particles) {
        particles.addThrustPierce(this.x + this.facing * 50, slamY - 45, this.facing, '#ec4899');
        particles.addCollectBurst(this.x + this.facing * 45, slamY - 45, '#f43f5e');
      }
      particles.addRosePetals(this.x, slamY - 45, 26);
    } else if (fid === 'smoky') {
      // Smoky Quartz: Cyclone Tornado!
      audioEngine.playSfx('spindash');
      audioEngine.playSfx('whoosh');
      projectiles.push({
        x: this.x + this.facing * 60,
        y: slamY - 64,
        vx: this.facing * 470,
        vy: 0,
        width: 230,
        height: 185,
        damage: Math.round(130 * dmgMult),
        type: 'fusionCyclone',
        color: '#a855f7',
        life: 1.6
      });
      if (particles) {
        particles.addWhipSnap(this.x + this.facing * 60, slamY - 60, this.facing, '#a855f7');
        particles.addHitSpark(this.x + this.facing * 55, slamY - 58, '#fde047', 28, Math.PI / 4);
      }
      particles.addSparkle(this.x, slamY - 50, '#c084fc', 32, 8);
    } else if (fid === 'rainbow2') {
      // Rainbow Quartz 2.0: Prismatic Prism Cannon!
      audioEngine.playSfx('laser');
      projectiles.push({
        x: this.x + this.facing * 68,
        y: slamY - 48,
        vx: this.facing * 700,
        vy: 0,
        width: 330,
        height: 105,
        damage: Math.round(140 * dmgMult),
        type: 'fusionPrismCannon',
        color: '#38bdf8',
        life: 1.35
      });
      if (particles) {
        particles.addLightningArc(this.x, slamY - 45, this.x + this.facing * 185, slamY - 45, '#38bdf8');
        particles.addCollectBurst(this.x + this.facing * 48, slamY - 48, '#f472b6');
      }
      particles.addSparkle(this.x, slamY - 45, '#f472b6', 30, 8);
    } else if (fid === 'sunstone') {
      // Sunstone: Supernova Crater Dive Slam + Twin Solar Shockwaves!
      audioEngine.playSfx('overdrive');
      audioEngine.playSfx('punch');
      projectiles.push({
        x: this.x,
        y: slamY - 82,
        vx: 0,
        vy: 0,
        width: 350,
        height: 185,
        damage: Math.round(156 * dmgMult),
        type: 'fusionSupernova',
        color: '#ea580c',
        life: 1.05
      });
      for (const sdir of [-1, 1]) {
        projectiles.push({
          x: this.x + sdir * 45,
          y: slamY - 38,
          vx: sdir * 460,
          vy: 0,
          radius: 28,
          damage: Math.round(45 * dmgMult),
          type: 'fusionSunGauntlet',
          color: '#fde047',
          life: 0.85
        });
      }
      if (particles) {
        particles.addFireRing(this.x, slamY, '#ea580c');
        particles.addHammerQuake(this.x, slamY, '#f97316');
        particles.addShockwaveRing(this.x, slamY - 24, 185, '#fde047', 5);
        particles.addHitSpark(this.x, slamY - 56, '#ffffff', 32, 0);
      }
      particles.addSparkle(this.x, slamY - 50, '#fde047', 40, 10);
    } else if (fid === 'sugilite') {
      // Sugilite: Flail Cataclysm!
      audioEngine.playSfx('hammer');
      audioEngine.playSfx('overdrive');
      projectiles.push({
        x: this.x + this.facing * 85,
        y: slamY - 72,
        vx: this.facing * 330,
        vy: 0,
        width: 300,
        height: 165,
        damage: Math.round(165 * dmgMult),
        type: 'fusionFlailCataclysm',
        color: '#7e22ce',
        life: 1.2
      });
      if (particles) {
        particles.addHammerQuake(this.x + this.facing * 85, slamY, '#7e22ce');
        particles.addShockwaveRing(this.x + this.facing * 85, slamY - 30, 165, '#c084fc', 4.5);
      }
      particles.addSparkle(this.x, slamY - 60, '#c084fc', 35, 9);
    } else if (fid === 'sardonyx') {
      // Sardonyx: Showstopper Finale (centered spotlight at slamY)!
      audioEngine.playSfx('stageClear');
      projectiles.push({
        x: this.x,
        y: slamY - 90,
        vx: 0,
        vy: 0,
        width: 300,
        height: 195,
        damage: Math.round(150 * dmgMult),
        type: 'fusionShowstopper',
        color: '#fb7185',
        life: 1.1
      });
      if (particles) {
        particles.addHammerQuake(this.x, slamY, '#fb7185');
        particles.addVictoryLightRays(this.x, slamY - 65, '#fde047', 12);
      }
      particles.addSparkle(this.x, slamY - 50, '#fdba74', 36, 9);
    } else if (fid === 'opal') {
      // Opal: Long-Range Celestial Light Rain (rains forward across distant targets + 3 piercing horizon arrows)!
      audioEngine.playSfx('laser');
      for (let a = 0; a < 22; a++) {
        const forwardDist = 90 + a * 34;
        const rainX = Math.max(40, this.x + this.facing * forwardDist);
        projectiles.push({
          x: rainX,
          y: slamY - 360 - (a % 4) * 38,
          vx: this.facing * 140 + (Math.random() - 0.5) * 60,
          vy: 740 + Math.random() * 120,
          radius: 20,
          damage: Math.round(52 * dmgMult),
          type: 'fusionCelestialRain',
          color: '#818cf8',
          life: 1.35,
          homing: 320,
          pierceLeft: 2,
          knockX: 280,
          knockY: -200,
          hitText: 'CELESTIAL RAIN!'
        });
      }
      // Plus 3 ultra-long-range horizon starlight arrows to snipe distant enemies directly!
      for (const vy of [-55, 0, 55]) {
        projectiles.push({
          x: this.x + this.facing * 45,
          y: slamY - 56,
          vx: this.facing * 1050,
          vy,
          radius: 22,
          damage: Math.round(88 * dmgMult),
          type: 'fusionOpalArrow',
          color: '#fde047',
          life: 1.55,
          homing: 520,
          pierceLeft: 3,
          knockX: 380,
          knockY: -220,
          hitText: 'STARLIGHT SNIPE!'
        });
      }
      if (particles) {
        particles.addThrustPierce(this.x + this.facing * 45, slamY - 54, this.facing, '#818cf8');
        particles.addHitSpark(this.x + this.facing * 45, slamY - 68, '#fde047', 28, Math.PI / 4);
      }
      particles.addSparkle(this.x, slamY - 52, '#c084fc', 35, 9);
    } else if (fid === 'malachite') {
      // Malachite: Abyssal Tsunami Cage (centered on Malachite at slamY)!
      audioEngine.playSfx('water');
      projectiles.push({
        x: this.x,
        y: slamY - 82,
        vx: 0,
        vy: 0,
        width: 320,
        height: 170,
        damage: Math.round(168 * dmgMult),
        type: 'fusionTsunamiCage',
        color: '#0d9488',
        life: 1.2
      });
      if (particles) {
        particles.addWaterStream(this.x, slamY - 75, 1, '#0d9488');
        particles.addWaterStream(this.x, slamY - 75, -1, '#2dd4bf');
        particles.addShockwaveRing(this.x, slamY - 25, 170, '#2dd4bf', 4.5);
      }
      particles.addSparkle(this.x, slamY - 60, '#2dd4bf', 36, 9);
    } else if (fid === 'rainbowClassic') {
      // Rainbow Quartz Classic: Prismatic Tears Dance (centered at slamY + team heal)!
      audioEngine.playSfx('bubble');
      audioEngine.playSfx('cookie');
      if (typeof this.onTeamHeal === 'function') this.onTeamHeal(this, 1);
      pickups.push({ x: this.x - 30, y: slamY - 15, type: 'cookie', life: 18 });
      pickups.push({ x: this.x + 30, y: slamY - 15, type: 'cookie', life: 18 });
      projectiles.push({
        x: this.x,
        y: slamY - 70,
        vx: 0,
        vy: 0,
        width: 260,
        height: 145,
        damage: Math.round(140 * dmgMult),
        type: 'fusionPrismRose',
        color: '#f43f5e',
        life: 1.1
      });
      if (particles) particles.addVictoryLightRays(this.x, slamY - 55, '#fbcfe8', 10);
      particles.addRosePetals(this.x, slamY - 45, 30);
    }
  }

  takeDamage(amount, particles, audioEngine, hitOpts = null) {
    if (this.isFallen) return false;
    const opts = hitOpts || {};
    const isUnblockable = !!opts.unblockable;
    const isHeavy = !!opts.heavy || amount >= 2;
    const isGuardBreak = !!opts.guardBreak;

    // 1. PERFECT PARRY / COUNTER-FLASH (140ms precision timing window — rewards meter + 1.5x Counter Strike!)
    if (this.parryWindow > 0 && !isUnblockable) {
      this.parryWindow = 0;
      this.invulnerableTimer = 0.38;
      this.parryCounterTimer = 2.6; // Next attack deals 1.5x Counter Strike DMG!
      this.guardMeter = Math.min(this.guardMax, this.guardMeter + 25);
      if (audioEngine) {
        audioEngine.playSfx('parry');
        audioEngine.playSfx('subBass');
      }
      if (particles) {
        particles.addPerfectParryVFX(this.x, this.y - 30);
      }
      if (this.gameRef) {
        this.gameRef.triggerHitstop(0.075, 4.8, -this.facing * 6, -1.2);
        if (this.gameRef.triggerCameraZoom) {
          this.gameRef.triggerCameraZoom(0.07, 0.28, this.x, this.y - 48);
        }
        if (this.gameRef.showCombatBadge) {
          this.gameRef.showCombatBadge('PERFECT PARRY!', '#4ade80');
        }
        const surgeGain = 20 * ((this.gameRef.arcadeBoons && this.gameRef.arcadeBoons.meterMult) || 1);
        if (this.playerId === 'p2') {
          this.gameRef.starPowerMeterP2 = Math.min(100, (this.gameRef.starPowerMeterP2 || 0) + surgeGain);
        } else {
          this.gameRef.starPowerMeter = Math.min(100, this.gameRef.starPowerMeter + surgeGain);
        }
        this.gameRef.addFusionSync(20);
        const parryRadius = (this.gameRef.arcadeBoons && this.gameRef.arcadeBoons.parryShockwave) ? 260 : 145;
        if (this.gameRef.enemyManager && this.gameRef.enemyManager.enemies) {
          for (const e of this.gameRef.enemyManager.enemies) {
            if (e.hp > 0 && Math.hypot(e.x - this.x, e.y - this.y) < parryRadius) {
              e.hurtTimer = 0.65;
              e.stunTimer = 0.55;
              e.vx = (e.x < this.x ? -1 : 1) * 240;
              if (this.gameRef.arcadeBoons && this.gameRef.arcadeBoons.parryShockwave && !e.isImmortalDummy) {
                e.hp = Math.max(0, e.hp - 36);
              }
              if (particles) particles.addHitSpark(e.x, e.y - 20, '#fde047', 20, 0);
            }
          }
        }
      }
      return false;
    }

    if (this.invulnerableTimer > 0 || this.isSpinDashing) return false;

    // 2. Garnet Passive: Future Vision automatically foresees & parries the next incoming hit!
    if (!this.isFusion && this.activeChar === 'garnet' && this.futureVisionReady) {
      this.futureVisionReady = false;
      this.futureVisionTimer = 0;
      this.counterBuffTimer = 3.0;
      this.invulnerableTimer = 0.50;
      if (audioEngine) audioEngine.playSfx('parry');
      if (particles) {
        particles.addPerfectParryVFX(this.x, this.y - 38);
      }
      return false;
    }

    // 3. Universal Finite Guard Gauge (NO infinite invulnerability! Unblockable Crimson attacks break straight through!)
    if (this.isShielding && this.guardBrokenTimer <= 0) {
      if (isUnblockable && this.bubbleTimer <= 0) {
        // Crimson Unblockable attack shatters normal guard!
        this.isShielding = false;
        this.guardMeter = Math.max(0, this.guardMeter - 55);
        if (audioEngine) audioEngine.playSfx('shieldBreak');
        if (particles) particles.addCalloutText(this.x, this.y - 86, 'UNBLOCKABLE!', '#ef4444', 3);
      } else {
        if (this.guardHitDebounce > 0) return false;
        this.guardHitDebounce = 0.12;
        this.guardRegenDelay = 0.75;
        if (this.bubbleTimer <= 0) {
          const shieldEff = (!this.isFusion && (this.activeChar === 'steven' || this.activeChar === 'rose')) ? 0.65 : 1.0;
          const drain = Math.round((isHeavy ? 38 : 24) * shieldEff * (isGuardBreak ? 1.45 : 1.0));
          this.guardMeter = Math.max(0, this.guardMeter - drain);
        }
        if (audioEngine) audioEngine.playSfx('guardBlock');
        if (particles) {
          particles.addShieldBlockRipple(this.x, this.y - 34, this.facing, this.activeChar === 'steven' ? '#ff6097' : '#38bdf8');
        }
        // Steven Spiked Pink Bubble reflects thorn damage to nearby attackers on block (now reachable!)
        if (this.activeChar === 'steven' && this.gameRef?.enemyManager?.enemies) {
          for (const e of this.gameRef.enemyManager.enemies) {
            if (e.hp > 0 && Math.hypot(e.x - this.x, e.y - this.y) < 125) {
              if (!e.isImmortalDummy) e.hp = Math.max(0, e.hp - 18);
              e.hurtTimer = 0.35;
              e.vx = (e.x < this.x ? -1 : 1) * 290;
              if (particles) {
                particles.addDamageText(e.x, e.y - 42, '18', false, '#ff6097');
              }
            }
          }
        }
        // Guard Crush check!
        if (this.guardMeter <= 0 && this.bubbleTimer <= 0) {
          this.isShielding = false;
          this.guardBrokenTimer = 2.0;
          this.hitstunTimer = 0.85;
          this.canTechRoll = false;
          this.actionType = 'hitstun';
          if (audioEngine) audioEngine.playSfx('shieldBreak');
          if (particles) {
            particles.addCalloutText(this.x, this.y - 84, 'GUARD CRUSH!', '#ef4444', 3);
            particles.addShockwaveRing(this.x, this.y - 36, 92, '#ef4444', 3.6);
          }
        } else {
          // Light pushback on block
          const pushDir = (opts.attackerX !== undefined) ? (this.x < opts.attackerX ? -1 : 1) : -this.facing;
          this.vx = pushDir * (isHeavy ? 175 : 95);
        }
        return false;
      }
    }

    // 4. Steven & Rose Shield-Guard attack frames (50% mitigation, no swing interruption)
    let attackGuardMult = 1.0;
    let hasSuperArmor = false;
    if (this.attackGuardTimer > 0) {
      attackGuardMult = 0.50;
      hasSuperArmor = true;
      if (audioEngine) audioEngine.playSfx('guardBlock');
      if (particles) {
        particles.addShieldBlockRipple(this.x, this.y - 34, this.facing, '#ff94ba');
      }
    }

    // 5. Jasper Super Armor during active/startup attacks (-35% DMG, zero hitstun!)
    let superArmorMult = 1.0;
    if (!this.isFusion && this.attackSuperArmorTimer > 0) {
      superArmorMult = 0.65;
      hasSuperArmor = true;
      if (audioEngine) audioEngine.playSfx('armorClang');
    }

    // Continuous HP mitigation (fixes integer rounding bug that nullified Bismuth -20% armor & attackGuardMult!)
    const bismuthArmor = (!this.isFusion && this.activeChar === 'bismuth') ? 0.80 : 1.0;
    const odMit = this.isPinkOverdrive ? 0.55 : 1.0;
    const mitigatedAmount = Math.max(0.15, (amount || 1) * bismuthArmor * attackGuardMult * superArmorMult * odMit);
    const stats = (typeof this.getCombatStats === 'function') ? this.getCombatStats() : { defense: 35 };
    const defMit = 100 / (100 + (stats.defense || 0));
    const displayHpLoss = Math.max(10, Math.round(mitigatedAmount * 95 * defMit));

    this.invulnerableTimer = hasSuperArmor ? 0.48 : (opts.isPvP ? 0.28 : 0.95);
    if (audioEngine) audioEngine.playSfx('hurt');

    // 6. True Player Hitstun, Knockback & Tech-Roll Window (unless Super Armor / Shield-Guard attack!)
    if (!hasSuperArmor) {
      this.isAttacking = false;
      this.isPlunging = false;
      this.attackPhase = 'idle';
      this.actionTimer = 0;
      this.attackRecoveryTimer = 0;
      this.actionType = 'hitstun';
      this.hitstunTimer = opts.hitstun || (isHeavy ? 0.34 : 0.22);
      this.canTechRoll = true;
      const knockDir = (opts.attackerX !== undefined) ? (this.x < opts.attackerX ? -1 : 1) : -this.facing;
      this.vx = opts.knockX !== undefined ? opts.knockX : (knockDir * (isHeavy ? 270 : 175));
      const ky = opts.knockY !== undefined ? opts.knockY : (isHeavy ? -220 : -110);
      if (ky < 0) {
        this.vy = Math.min(this.vy, ky);
        this.isGrounded = false;
        this.currentPlatform = null;
      }
    }

    if (particles) {
      particles.addDamageText(this.x, this.y - 65, `-${displayHpLoss} HP`, isHeavy, '#ef4444');
      particles.addSparkle(this.x, this.y - 35, '#ef4444', 8, 4);
    }
    this._lastMitigatedHpLoss = displayHpLoss;
    return Math.max(1, Math.round(amount || 1));
  }

  draw(ctx) {
    if (this.isMergedInFusion) return;

    // Arena-Matched Dynamic Ground Contact Shadow + Character Ambient Floor Reflection Glint (zero shadowBlur)
    const floorY = this.currentPlatform ? this.currentPlatform.y : this.groundY;
    const elev = Math.max(0, floorY - this.y);
    const shadowScale = Math.max(0.24, 1 - (elev / 380));
    const fusionWidthMult = (this.isFusion && this.fusionData) ? (this.fusionData.scale || 1.35) * 0.88 : 1.0;
    const charIdForShadow = (this.isFusion && this.fusionData) ? this.fusionData.id : this.activeChar;
    const spriteH = HERO_SPRITE_HEIGHTS[charIdForShadow] || 140;
    const buildWidthMult = (charIdForShadow === 'jasper' || charIdForShadow === 'bismuth') ? 1.24
      : ((charIdForShadow === 'garnet' || charIdForShadow === 'rose') ? 1.16
        : ((charIdForShadow === 'pearl' || charIdForShadow === 'lapis' || charIdForShadow === 'connie') ? 0.96 : 1.04));
    const moveBlendShadow = this._moveBlend || 0;
    const strideTighten = this.isGrounded ? (Math.abs(Math.sin(this.walkAnim || 0)) * 0.08 * moveBlendShadow) : 0;
    const stanceWidth = 1
      + (this.landSquash || 0) * 0.16
      + (this.isCrouching ? 0.14 : 0)
      + (this.isAttacking ? 0.10 : 0)
      + (this.isDodging ? 0.18 : 0)
      - strideTighten;
    const shadowRadius = (spriteH * 0.285) * buildWidthMult * stanceWidth;
    const leanShiftX = this.isGrounded ? (-(this._locoShear || 0) * this.facing * 26) : 0;

    ctx.save();
    ctx.translate(this.x + leanShiftX, floorY + 1);
    ctx.scale(shadowScale * fusionWidthMult, shadowScale * 0.27);
    // Soft outer ambient occlusion penumbra
    ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
    ctx.beginPath();
    ctx.arc(0, 0, shadowRadius * 1.18, 0, Math.PI * 2);
    ctx.fill();
    // Mid ground contact shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.30)';
    ctx.beginPath();
    ctx.arc(0, 0, shadowRadius * 0.82, 0, Math.PI * 2);
    ctx.fill();
    // Crisp dark foot-contact core (anchors feet into floor when grounded)
    if (elev < 26) {
      const groundTight = 1 - (elev / 26);
      ctx.fillStyle = `rgba(9, 13, 24, ${(0.34 * groundTight).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(0, 0, shadowRadius * 0.48, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle character-colored ambient floor reflection glint during skills, Overdrive, or Perfect Parry
    const isCastingSkill = !!(this.isAttacking && (
      this.attackType === 'K' ||
      this.attackType === 'L' ||
      this.actionType === 'skill' ||
      this.actionType === 'special' ||
      this.actionType === 'throw'
    ));
    const glintActive = this.isPinkOverdrive || isCastingSkill || (this.parryCounterTimer || 0) > 0 || (this.ultimateAnimTimer || 0) > 0 || (this.overdriveAnimTimer || 0) > 0;
    if (glintActive && elev < 170) {
      const elevFade = Math.max(0, 1 - elev / 170);
      const pal = HERO_SMEAR_PALETTES[charIdForShadow] || {
        mid: (this.fusionData && this.fusionData.color) || '#f472b6',
        core: (this.fusionData && this.fusionData.glowColor) || '#fde047'
      };
      const pulse = 0.86 + 0.14 * Math.sin((this.animTime || 0) * 11);
      const glintAlpha = (this.isPinkOverdrive ? 0.34 : (isCastingSkill ? 0.30 : 0.26)) * elevFade * pulse;
      ctx.globalAlpha = glintAlpha;
      ctx.fillStyle = pal.mid;
      ctx.beginPath();
      ctx.arc(0, 0, shadowRadius * 1.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = glintAlpha * 0.85;
      ctx.strokeStyle = pal.core;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(0, 0, shadowRadius * 0.94, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    if (this.isFallen) {
      this.drawFallenHero(ctx);
      return;
    }

    if (this.isFusion && this.fusionData) {
      this.drawFusionHero(ctx);
      return;
    }

    // 1. Draw Overdrive / Dodge Afterimages (sprite-matched when HD sheet is active; zero sprint clutter!)
    const activeSpriteSheet = getHeroSpriteSheetImg(this.activeChar);
    if (this.afterimages && this.afterimages.length > 0) {
      const theme = HERO_AFTERIMAGE_THEMES[this.activeChar] || HERO_AFTERIMAGE_THEMES.steven;
      const meta = (typeof window !== 'undefined' && window.SPRITE_SHEET_META)
        ? window.SPRITE_SHEET_META
        : { cols: 4, rows: 2, cellW: 384, cellH: 272, footPadRatio: 0.03676 };
      for (const img of this.afterimages) {
        const lifeFrac = Math.max(0, img.life / Math.max(0.01, img.maxLife));
        ctx.save();
        ctx.translate(img.x, img.y);
        ctx.scale(img.facing, 1);
        if (activeSpriteSheet) {
          const ghostSheet = (typeof img.spriteFrame === 'number')
            ? activeSpriteSheet
            : (this._lastRenderedSheet || activeSpriteSheet);
          const cols = meta.cols || 4;
          const rows = meta.rows || 2;
          const cellW = (ghostSheet.naturalWidth > 0) ? Math.floor(ghostSheet.naturalWidth / cols) : (meta.cellW || 384);
          const cellH = (ghostSheet.naturalHeight > 0) ? Math.floor(ghostSheet.naturalHeight / rows) : (meta.cellH || 272);
          const drawH = HERO_SPRITE_HEIGHTS[this.activeChar] || 136;
          const drawW = drawH * (cellW / Math.max(1, cellH));
          const footPad = (typeof meta.footPadRatio === 'number') ? meta.footPadRatio : 0.03676;
          const yOff = -drawH * (1 - footPad);
          const fr = (typeof img.spriteFrame === 'number') ? img.spriteFrame : (this._lastRenderedFrame || 0);
          ctx.transform(1, 0, img.isDodge ? -0.24 : -0.10, 1, 0, 0);
          ctx.globalAlpha = lifeFrac * (img.isDodge ? 0.28 : 0.22);
          ctx.drawImage(ghostSheet, (fr % cols) * cellW, Math.floor(fr / cols) * cellH, cellW, cellH, -drawW * 0.5, yOff, drawW, drawH);
        } else {
          if (img.tilt) ctx.rotate(img.tilt);
          ctx.globalAlpha = lifeFrac * (img.isDodge ? 0.48 : (img.isSprint ? 0.34 : 0.40));
          this.drawHeroSilhouette(ctx, this.activeChar, theme.fill, theme.stroke);
        }
        ctx.restore();
      }
    }

    // Dynamic Kinetic Action Movement & Body Physics (Anticipation -> Snap -> Hold -> Recovery!)
    let actionLunge = 0;
    let actionLiftY = 0;
    let actionTorsoTilt = 0;
    let actionScaleX = 1;
    let actionScaleY = 1;
    let animP = 0;

    if ((this.ultimateAnimTimer || 0) > 0) {
      const uDur = Math.max(0.01, this.ultimateAnimDuration || 0.85);
      const uP = Math.min(1, Math.max(0, 1 - (this.ultimateAnimTimer / uDur)));
      if (uP < 0.28) {
        const k = uP / 0.28;
        actionScaleX = 1 + 0.16 * k;
        actionScaleY = 1 - 0.16 * k;
        actionLiftY = 5 * k;
      } else if (uP < 0.78) {
        const mp = (uP - 0.28) / 0.50;
        const rise = Math.sin(mp * Math.PI);
        actionLiftY = -22 * rise;
        actionScaleX = 1 + 0.12 * rise;
        actionScaleY = 1 + 0.12 * rise;
      } else {
        const sp = (uP - 0.78) / 0.22;
        const settle = Math.sin(sp * Math.PI);
        actionScaleX = 1 + 0.06 * settle;
        actionScaleY = 1 - 0.06 * settle;
      }
    } else if ((this.overdriveAnimTimer || 0) > 0) {
      const oDur = Math.max(0.01, this.overdriveAnimDuration || 0.65);
      const oP = Math.min(1, Math.max(0, 1 - (this.overdriveAnimTimer / oDur)));
      if (oP < 0.30) {
        const k = oP / 0.30;
        actionScaleX = 1 + 0.18 * k;
        actionScaleY = 1 - 0.18 * k;
        actionLiftY = 5 * k;
      } else {
        const bp = (oP - 0.30) / 0.70;
        const pulse = Math.sin(bp * Math.PI);
        actionLiftY = -14 * pulse;
        actionScaleX = 1 + 0.15 * pulse;
        actionScaleY = 1 + 0.14 * pulse;
      }
    } else if (this.actionTimer > 0 && this.actionDuration > 0) {
      animP = Math.min(1, Math.max(0, 1 - (this.actionTimer / this.actionDuration)));
      const strike = this.getStrikeCurve(animP);
      const posStrike = Math.max(0, strike);
      if (this.actionType === 'punch') {
        // Differentiated per-Guardian fighting style kinetics
        const combo = this.attackCombo || 0;
        const st = this.attackStyle || 'boxer';
        if (st === 'guardBrawler' || st === 'paladin') {
          // Shield-forward braced steps -> rising guardian sweep
          if (combo === 0) {
            actionLunge = strike * 18;
            actionTorsoTilt = strike * 0.12;
            actionScaleX = 1 + posStrike * 0.05;
          } else if (combo === 1) {
            actionLunge = strike * 26;
            actionLiftY = posStrike * 4;
            actionTorsoTilt = strike * 0.18;
            actionScaleX = 1 + posStrike * 0.08;
            actionScaleY = 1 - posStrike * 0.05;
          } else {
            actionLunge = strike * 24;
            actionLiftY = -posStrike * 18;
            actionTorsoTilt = -posStrike * 0.18;
            actionScaleY = 1 + posStrike * 0.08;
          }
        } else if (st === 'whipAcrobat' || st === 'iaido') {
          // Rapid 5-hit fluid martial chain (snaps -> diagonal twist -> vault -> finisher)
          if (combo === 0 || combo === 2) {
            actionLunge = strike * (st === 'iaido' ? 28 : 16);
            actionTorsoTilt = strike * 0.22;
            actionScaleX = 1 + posStrike * 0.07;
          } else if (combo === 1) {
            actionLunge = strike * (st === 'iaido' ? 24 : 10);
            actionLiftY = posStrike * 5;
            actionTorsoTilt = -strike * 0.20;
          } else if (combo === 3) {
            actionLunge = strike * 24;
            actionLiftY = -posStrike * 20;
            actionTorsoTilt = -posStrike * 0.26;
            actionScaleY = 1 + posStrike * 0.09;
          } else {
            actionLunge = strike * 34;
            actionLiftY = (animP < 0.38) ? -18 * Math.sin((animP / 0.38) * (Math.PI / 2)) : 8 * Math.sin(((animP - 0.38) / 0.62) * Math.PI);
            actionTorsoTilt = (animP < 0.38) ? -0.22 : 0.32 * posStrike;
            actionScaleX = 1 + posStrike * 0.09;
          }
        } else if (st === 'fencer' || st === 'hydroWeaver') {
          // Graceful linear thrusts & airborne pirouette/geyser lift
          if (combo === 0 || combo === 1) {
            actionLunge = strike * 26;
            actionLiftY = -posStrike * 4;
            actionTorsoTilt = strike * 0.14;
            actionScaleX = 1 + posStrike * 0.06;
          } else if (combo === 2) {
            actionLunge = strike * 20;
            actionLiftY = -posStrike * 24;
            actionTorsoTilt = -posStrike * 0.22;
            actionScaleY = 1 + posStrike * 0.10;
          } else {
            actionLunge = strike * 30;
            actionLiftY = -posStrike * 10;
            actionTorsoTilt = strike * 0.24;
            actionScaleX = 1 + posStrike * 0.08;
          }
        } else if (st === 'ferroZoner') {
          // Telekinetic stance + Hit 3 tactical backstep hop
          if (combo < 2) {
            actionLunge = strike * 10;
            actionTorsoTilt = -strike * 0.10;
            actionScaleY = 1 + posStrike * 0.05;
          } else {
            actionLunge = -strike * 22;
            actionLiftY = -posStrike * 14;
            actionTorsoTilt = -posStrike * 0.24;
          }
        } else if (st === 'heavyForge' || st === 'juggernaut') {
          // Heavy windup -> thunderous forward shoulder ram / molten anvil drop
          if (combo === 0) {
            actionLunge = strike * 24;
            actionTorsoTilt = strike * 0.22;
            actionScaleX = 1 + posStrike * 0.08;
          } else if (combo === 1) {
            actionLunge = strike * 36;
            actionLiftY = posStrike * 6;
            actionTorsoTilt = strike * 0.30;
            actionScaleX = 1 + posStrike * 0.10;
            actionScaleY = 1 - posStrike * 0.08;
          } else {
            actionLunge = strike * 38;
            if (animP < 0.42) {
              const leap = Math.sin((animP / 0.42) * (Math.PI / 2));
              actionLiftY = -26 * leap;
              actionTorsoTilt = -0.28 * leap;
              actionScaleY = 1 + 0.09 * leap;
            } else {
              const slam = Math.sin(((animP - 0.42) / 0.58) * Math.PI);
              actionLiftY = 12 * slam;
              actionTorsoTilt = 0.34 * slam;
              actionScaleX = 1 + 0.11 * slam;
              actionScaleY = 1 - 0.09 * slam;
            }
          }
        } else {
          // Orthodox Boxer (Garnet): 1-2 Jab-Cross -> Rising Shoryu Uppercut -> Electro-Meteor Slam
          if (combo === 0) {
            actionLunge = strike * 22;
            actionLiftY = -posStrike * 3;
            actionTorsoTilt = strike * 0.16;
            actionScaleX = 1 + posStrike * 0.06;
            actionScaleY = 1 - posStrike * 0.03;
          } else if (combo === 1) {
            actionLunge = strike * 22;
            actionLiftY = posStrike * 4;
            actionTorsoTilt = -strike * 0.18;
            actionScaleX = 1 + posStrike * 0.06;
          } else if (combo === 2) {
            actionLunge = strike * 22;
            actionLiftY = -posStrike * 20;
            actionTorsoTilt = -posStrike * 0.18;
            actionScaleY = 1 + posStrike * 0.09;
          } else {
            actionLunge = strike * 32;
            if (animP < 0.40) {
              const leap = Math.sin((animP / 0.40) * (Math.PI / 2));
              actionLiftY = -22 * leap;
              actionTorsoTilt = -0.24 * leap;
              actionScaleY = 1 + 0.07 * leap;
            } else {
              const slam = Math.sin(((animP - 0.40) / 0.60) * Math.PI);
              actionLiftY = 10 * slam;
              actionTorsoTilt = 0.30 * slam;
              actionScaleX = 1 + 0.08 * slam;
              actionScaleY = 1 - 0.07 * slam;
            }
          }
        }
      } else if (this.actionType === 'throw') {
        // Physical throw: deep windup coil backwards then whipping launch forward
        if (animP < 0.30) {
          const windup = Math.sin((animP / 0.30) * (Math.PI / 2));
          actionLunge = -12 * windup;
          actionTorsoTilt = -0.20 * windup;
          actionScaleX = 1 - 0.04 * windup;
        } else {
          const whip = Math.sin(((animP - 0.30) / 0.70) * Math.PI);
          actionLunge = 22 * whip;
          actionTorsoTilt = 0.24 * whip;
          actionScaleX = 1 + 0.06 * whip;
        }
      } else if (this.actionType === 'shield') {
        // Braced defensive crouch & grounding
        const p = Math.sin(animP * Math.PI);
        actionLiftY = p * 6;
        actionTorsoTilt = p * 0.08;
        actionScaleY = 1 - p * 0.04;
      } else if (this.actionType === 'heal') {
        // Graceful ascending float into divine celestial light
        const p = Math.sin(animP * Math.PI);
        actionLiftY = -p * 16;
        actionTorsoTilt = -p * 0.06;
      } else if (this.actionType === 'skill') {
        // High leap and seismic impact slam
        if (animP < 0.36) {
          const leap = Math.sin((animP / 0.36) * (Math.PI / 2));
          actionLiftY = -18 * leap;
          actionTorsoTilt = -0.16 * leap;
          actionScaleY = 1 + 0.06 * leap;
        } else {
          const slam = Math.sin(((animP - 0.36) / 0.64) * Math.PI);
          actionLunge = 14 * slam;
          actionLiftY = 9 * slam;
          actionTorsoTilt = 0.26 * slam;
          actionScaleX = 1 + 0.06 * slam;
          actionScaleY = 1 - 0.06 * slam;
        }
      }
    }

    // Sleek High-Speed Dash-Dodge Kinetics (clean aerodynamic forward dash pose for every guardian)
    let dodgeTilt = 0;
    let dodgeLiftY = 0;
    let dodgeScaleX = 1;
    let dodgeScaleY = 1;

    if (this.isDodging) {
      const p = Math.min(1, Math.max(0, 1 - (this.dodgeTimer / this.dodgeDuration)));
      const arc = Math.sin(p * Math.PI);
      const isFloaty = (this.activeChar === 'lapis' || this.activeChar === 'rose' || this.activeChar === 'pearl');
      dodgeTilt = arc * (isFloaty ? 0.22 : 0.30);
      dodgeLiftY = -arc * (isFloaty ? 14 : 6);
      dodgeScaleX = 1 + arc * 0.14;
      dodgeScaleY = 1 - arc * 0.08;
    }

    const dynPose = this.getDynamicPoseTransforms();
    const useSpriteSheet = !!activeSpriteSheet;
    const heroDrawH = HERO_SPRITE_HEIGHTS[this.activeChar] || 136;
    const motion = this.getCharacterMotionState();
    const uSq = this.getUnleashIdleSquash();

    ctx.save();
    if (useSpriteSheet) {
      // Single clean, un-fought transform stack for HD sprites (prevents double-stacked wobble!)
      ctx.translate(this.x, this.y);
      ctx.scale(this.facing, 1);
      if (dynPose.spinAngle) {
        // Curved acrobatic 360° front-flip ribbon arc trailing cleanly behind forward spin
        const spinP = this.airSpinDuration > 0 ? Math.max(0, Math.min(1, 1 - (this.airSpinTimer / this.airSpinDuration))) : 0;
        const flipAlpha = Math.sin(spinP * Math.PI);
        if (flipAlpha > 0.05) {
          const flipCol = (HERO_SMEAR_PALETTES[this.activeChar]?.mid) || '#fde047';
          ctx.save();
          ctx.globalAlpha = flipAlpha * 0.72;
          ctx.strokeStyle = flipCol;
          ctx.lineWidth = 6 * flipAlpha + 2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, -heroDrawH * 0.45, heroDrawH * 0.42, dynPose.spinAngle - 1.5, dynPose.spinAngle + 0.3);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(0, -heroDrawH * 0.45, heroDrawH * 0.44, dynPose.spinAngle - 1.1, dynPose.spinAngle + 0.1);
          ctx.stroke();
          ctx.restore();
        }
        const tuck = Math.sin(spinP * Math.PI);
        ctx.translate(0, -heroDrawH * 0.45);
        ctx.rotate(dynPose.spinAngle);
        ctx.scale(1 - tuck * 0.10, 1 - tuck * 0.12);
        ctx.translate(0, heroDrawH * 0.45);
      }
    } else {
      ctx.translate(this.x + (actionLunge + dynPose.lunge) * this.facing, this.y + actionLiftY + dodgeLiftY + dynPose.liftY);
      ctx.scale(
        this.facing * dodgeScaleX * actionScaleX * dynPose.sx * motion.breathScaleX * uSq.sx,
        dodgeScaleY * actionScaleY * dynPose.sy * motion.breathScaleY * uSq.sy
      );
      if (motion.hoverY) ctx.translate(0, motion.hoverY);
      ctx.rotate(actionTorsoTilt + dodgeTilt + motion.torsoTilt + dynPose.tilt);
      if (dynPose.spinAngle) {
        ctx.translate(0, -40);
        ctx.rotate(dynPose.spinAngle);
        ctx.translate(0, 40);
      }
    }

    if (this.isDodging) {
      // Clean cel-shaded Evade slipstream arc (zero cluttered white sprint speed-lines!)
      const dashCol = (typeof OVERDRIVE_THEMES !== 'undefined' && OVERDRIVE_THEMES[this.activeChar]?.color) || '#38bdf8';
      const pDash = Math.min(1, Math.max(0, 1 - (this.dodgeTimer / this.dodgeDuration)));
      const midY = useSpriteSheet ? -heroDrawH * 0.45 : -38;
      ctx.save();
      ctx.globalAlpha = Math.max(0.12, (1 - pDash * 0.72) * 0.75);
      ctx.strokeStyle = dashCol;
      ctx.lineCap = 'round';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(22, midY);
      ctx.quadraticCurveTo(4, midY - 30, -48, midY - 34);
      ctx.moveTo(22, midY);
      ctx.quadraticCurveTo(4, midY + 30, -48, midY + 34);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(22, midY);
      ctx.quadraticCurveTo(8, midY - 20, -26, midY - 24);
      ctx.stroke();
      ctx.restore();
    }

    if (this.isDodging && this.activeChar === 'lapis') {
      ctx.globalAlpha = 0.65; // Lapis phase mist translucency
    } else if (this.invulnerableTimer > 0 && Math.floor(Date.now() / 80) % 2 === 0) {
      ctx.globalAlpha = 0.4;
    }

    const isMoving = motion.isMoving;
    const bob = motion.bob;

    // 2. Character Overdrive Aura, Perfect Parry Flash Aura & Plunge Dive Streak
    if (this.isPinkOverdrive) {
      this.drawCharacterOverdriveAura(ctx, this.activeChar, bob);
    } else if ((this.activeChar === 'connie' && this.isPinkRevived) || this.counterBuffTimer > 0) {
      ctx.fillStyle = this.counterBuffTimer > 0 ? 'rgba(250, 204, 21, 0.22)' : 'rgba(244, 114, 182, 0.22)';
      ctx.beginPath();
      ctx.arc(0, -40 + bob, 32, 0, Math.PI * 2);
      ctx.fill();
    }
    this.drawParryAura(ctx, bob, 36);
    this.drawPlungeStreak(ctx, bob, (HERO_SMEAR_PALETTES[this.activeChar]?.mid) || '#f59e0b');

    // Subtle Crouch posture shift (hitstun recoil handled in dynPose)
    if (this.isCrouching) {
      ctx.scale(1.06, 0.80);
    }



    const renderedSprite = this.drawSpriteHero(ctx, bob, animP);
    if (renderedSprite) {
      // Rendered with HD 2D cel-shaded sprite sheet + unobstructed skill FX!
    } else if (this.activeChar === 'steven') {
      this.drawSteven(ctx, bob, animP, this.actionType);
    } else if (this.activeChar === 'garnet') {
      this.drawGarnet(ctx, bob, animP, this.actionType);
    } else if (this.activeChar === 'amethyst') {
      this.drawAmethyst(ctx, bob, animP, this.actionType);
    } else if (this.activeChar === 'pearl') {
      this.drawPearl(ctx, bob, animP, this.actionType);
    } else if (this.activeChar === 'bismuth') {
      this.drawBismuth(ctx, bob, animP, this.actionType);
    } else if (this.activeChar === 'peridot') {
      this.drawPeridot(ctx, bob, animP, this.actionType);
    } else if (this.activeChar === 'lapis') {
      this.drawLapis(ctx, bob, animP, this.actionType);
    } else if (this.activeChar === 'rose') {
      this.drawRose(ctx, bob, animP, this.actionType);
    } else if (this.activeChar === 'connie') {
      this.drawConnie(ctx, bob, animP, this.actionType);
    } else if (this.activeChar === 'jasper') {
      this.drawJasper(ctx, bob, animP, this.actionType);
    }

    // Legacy vector rim/flourish only for non-sprite rigs so HD faces stay 100% crisp & unobstructed
    if (!renderedSprite) {
      this.drawCelRimHighlight(ctx, -44 + bob, 19, 34, HERO_RIM_COLORS[this.activeChar] || 'rgba(255,255,255,0.24)');
      this.drawHeroSignatureFlourish(ctx, this.activeChar, bob, animP);
    }

    if (this.isShielding) {
      if (this.activeChar === 'steven' || this.bubbleTimer > 0) {
        ctx.save();
        if (renderedSprite) {
          ctx.translate(0, -14);
          ctx.scale(1.38, 1.38);
        }
        this.drawBubbleShield(ctx);
        ctx.restore();
      } else {
        // Universal Crisp Character-Tinted Energy Guard Barrier (scales cleanly to HD hero height, zero shadowBlur!)
        const gRatio = Math.max(0, Math.min(1, (this.guardMeter || 0) / Math.max(1, this.guardMax || 100)));
        const charTint = (HERO_SMEAR_PALETTES[this.activeChar]?.mid) || (OVERDRIVE_THEMES[this.activeChar]?.color) || '#38bdf8';
        const gCol = gRatio > 0.4 ? charTint : (gRatio > 0.2 ? '#f59e0b' : '#ef4444');
        const gPulse = 1 + Math.sin((this.animTime || 0) * 5.2) * 0.025;
        const bracePop = Math.sin(Math.min(1, (this.shieldEnterTimer || 0) / 0.14) * Math.PI) * 0.08;
        const r = ((renderedSprite ? heroDrawH * 0.42 : 34) + gRatio * 12) * (gPulse + bracePop);
        const guardCy = renderedSprite ? -heroDrawH * 0.46 : -38;
        ctx.save();
        ctx.globalAlpha = 0.16 + bracePop * 0.6;
        ctx.fillStyle = gCol;
        ctx.beginPath();
        ctx.arc(0, guardCy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.88;
        ctx.strokeStyle = gCol;
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.arc(0, guardCy, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 0.65;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, guardCy, r - 3.5, -Math.PI * 0.72, -Math.PI * 0.12);
        ctx.stroke();
        ctx.restore();
      }
    } else if (this.guardBrokenTimer > 0) {
      // Dizzy Guard-Crush warning ring
      ctx.save();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.ellipse(0, renderedSprite ? -heroDrawH * 0.88 : -76, 20, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Dynamic Dodge Visual Accents (vector rigs only; HD sprites use dedicated Evade pose & slipstream)
    if (this.isDodging && !renderedSprite) {
      this.drawDodgeVisuals(ctx, bob);
    }

    // 3. Dynamic Attack Slashes & Impact Visuals (skip legacy vector blobs when HD sprite FX already drew!)
    if (this.isAttacking && !renderedSprite) {
      this.drawAttackVisuals(ctx, bob);
    }

    ctx.restore();
  }

  // --- PER-HERO SIGNATURE VISUAL FLOURISHES (ALL 10 GUARDIANS + PINK CONNIE) ---
  drawHeroSignatureFlourish(ctx, charId, bob = 0, animP = 0) {
    const t = (typeof performance !== 'undefined' && performance.now) ? performance.now() / 1000 : Date.now() / 1000;
    const pulse = 0.5 + 0.5 * Math.sin(t * 5.2);
    ctx.save();
    if (charId === 'steven') {
      // Glowing Rose-Quartz belly gem shimmer + drifting diamond starlight
      ctx.fillStyle = `rgba(255, 182, 217, ${0.42 + pulse * 0.35})`;
      this.drawMiniStar(ctx, 2, -26 + bob, 4.5 + pulse * 1.6);
      ctx.strokeStyle = `rgba(244, 114, 182, ${0.45 + pulse * 0.3})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(14, -32 + bob, 14 + pulse * 2, -0.7, 0.9);
      ctx.stroke();
    } else if (charId === 'garnet') {
      // Dual Ruby/Sapphire visor specular streaks + crackling gauntlet lightning
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(1, -67 + bob); ctx.lineTo(8, -62 + bob);
      ctx.stroke();
      ctx.strokeStyle = pulse > 0.5 ? '#38bdf8' : '#fb7185';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(14, -38 + bob);
      ctx.lineTo(19, -43 + bob + Math.sin(t * 24) * 3);
      ctx.lineTo(25, -36 + bob);
      ctx.stroke();
    } else if (charId === 'amethyst') {
      // Faceted chest amethyst sparkle + crackling violet whip energy motes
      ctx.fillStyle = '#e9d5ff';
      this.drawMiniStar(ctx, 3, -39 + bob, 4.2 + pulse * 1.4);
      ctx.strokeStyle = `rgba(192, 132, 252, ${0.55 + pulse * 0.3})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(18, -32 + bob, 11 + pulse * 3, 0.2, 2.2);
      ctx.stroke();
    } else if (charId === 'pearl') {
      // Forehead pearl lustre + flowing translucent cyan ribbon gleam + spear tip glint
      ctx.fillStyle = '#ffffff';
      this.drawMiniStar(ctx, 4, -67 + bob, 3.8 + pulse * 1.2);
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-10, -34 + bob);
      ctx.quadraticCurveTo(-22, -26 + bob + Math.sin(t * 7) * 4, -28, -14 + bob);
      ctx.stroke();
    } else if (charId === 'bismuth') {
      // Recessed rainbow chest gem glow + rising molten forge embers
      const rCol = ['#f43f5e', '#f59e0b', '#38bdf8', '#a855f7'][Math.floor(t * 4) % 4];
      ctx.strokeStyle = rCol;
      ctx.lineWidth = 1.8;
      ctx.strokeRect(-4, -44 + bob, 9, 9);
      for (let i = 0; i < 3; i++) {
        const ey = -28 - ((t * 26 + i * 14) % 34) + bob;
        ctx.fillStyle = i % 2 ? '#fde047' : '#fb923c';
        ctx.beginPath();
        ctx.arc(16 + Math.sin(t * 6 + i * 2) * 6, ey, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (charId === 'peridot') {
      // Glossy visor gleam + orbiting ferrokinetic metal shards
      ctx.strokeStyle = 'rgba(217, 249, 157, 0.8)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-2, -62 + bob); ctx.lineTo(9, -59 + bob);
      ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const a = t * 3.8 + (i * Math.PI * 2) / 3;
        const sx = 14 + Math.cos(a) * 14;
        const sy = -40 + bob + Math.sin(a) * 8;
        ctx.fillStyle = '#a3e635';
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx, sy - 4); ctx.lineTo(sx + 3.5, sy); ctx.lineTo(sx, sy + 4); ctx.lineTo(sx - 3.5, sy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (charId === 'lapis') {
      // Shimmering hydro-wing foam highlights + orbiting water droplets
      for (let i = 0; i < 4; i++) {
        const a = t * 3.2 + (i * Math.PI) / 2;
        const wx = Math.cos(a) * 26;
        const wy = -46 + bob + Math.sin(a) * 12;
        ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
        ctx.beginPath();
        ctx.arc(wx, wy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (charId === 'rose') {
      // Floating rose petals + radiant rose-quartz starlight
      for (let i = 0; i < 3; i++) {
        const py = -18 - ((t * 18 + i * 22) % 58) + bob;
        const px = Math.sin(t * 3 + i * 2.1) * 22;
        ctx.fillStyle = 'rgba(251, 113, 133, 0.78)';
        ctx.beginPath();
        ctx.ellipse(px, py, 3.6, 1.9, t + i, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fff1f2';
      this.drawMiniStar(ctx, 2, -29 + bob, 4.5 + pulse * 1.5);
    } else if (charId === 'connie') {
      // Sword specular blade gleam + Pink Connie Lion/Lars starlight halo!
      ctx.fillStyle = '#ffffff';
      this.drawMiniStar(ctx, 18, -48 + bob, 4.0 + pulse * 1.4);
      if (this.isPinkRevived) {
        ctx.strokeStyle = `rgba(244, 114, 182, ${0.55 + pulse * 0.35})`;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.ellipse(0, -40 + bob, 24 + pulse * 3, 36 + pulse * 3, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#fbcfe8';
        this.drawMiniStar(ctx, -18, -58 + bob, 4.5);
        this.drawMiniStar(ctx, 20, -24 + bob, 3.8);
      }
    } else if (charId === 'jasper') {
      // Glowing orange nose gem + fiery comet sparks off armored shoulders
      ctx.fillStyle = '#fde047';
      this.drawMiniStar(ctx, 7, -58 + bob, 3.4 + pulse * 1.2);
      for (let i = 0; i < 3; i++) {
        const jy = -26 - ((t * 28 + i * 16) % 44) + bob;
        ctx.fillStyle = i % 2 ? '#fb923c' : '#fde047';
        ctx.beginPath();
        ctx.arc(-14 + i * 14, jy, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // --- PER-FUSION SIGNATURE VISUAL FLOURISHES (ALL 9 CANON FUSIONS) ---
  drawFusionSignatureFlourish(ctx, fid, bob = 0, animP = 0) {
    const t = (typeof performance !== 'undefined' && performance.now) ? performance.now() / 1000 : Date.now() / 1000;
    const pulse = 0.5 + 0.5 * Math.sin(t * 5.6);
    ctx.save();
    if (fid === 'stevonnie') {
      ctx.fillStyle = '#fbcfe8';
      this.drawMiniStar(ctx, 22, -52 + bob + Math.sin(t * 3.5) * 3, 5.6 + pulse * 1.8);
      ctx.fillStyle = '#fde047';
      this.drawMiniStar(ctx, -20, -64 + bob + Math.cos(t * 3.2) * 3, 4.0 + pulse * 1.2);
      // Drifting rose petals orbiting Stevonnie
      for (let i = 0; i < 3; i++) {
        const a = t * 2.1 + i * 2.1;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(244, 114, 182, 0.78)' : 'rgba(253, 164, 175, 0.75)';
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 24, -36 + bob + Math.sin(a * 1.3) * 14, 4.4, 2.1, a + 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (fid === 'smoky') {
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.72)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(0, -34 + bob, 30 + pulse * 4, 10, -0.15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.58)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, -36 + bob, 24 + pulse * 3, 8, 0.22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      this.drawMiniStar(ctx, Math.cos(t * 5) * 28, -34 + bob + Math.sin(t * 5) * 9, 4.4);
    } else if (fid === 'rainbow2' || fid === 'rainbowClassic') {
      const pCols = ['#f472b6', '#facc15', '#38bdf8', '#c084fc'];
      // Soft iridescent prism arc halo
      ctx.strokeStyle = `rgba(251, 207, 232, ${0.42 + pulse * 0.25})`;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, -52 + bob, 29 + pulse * 2.5, -Math.PI * 0.85, -Math.PI * 0.15);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = t * 3.4 + (i * Math.PI) / 2;
        ctx.fillStyle = pCols[i];
        this.drawMiniStar(ctx, Math.cos(a) * 27, -50 + bob + Math.sin(a) * 17, 4.5 + (i % 2) * 0.8);
      }
    } else if (fid === 'sunstone') {
      ctx.strokeStyle = `rgba(251, 191, 36, ${0.68 + pulse * 0.28})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, -52 + bob, 32 + pulse * 5, 0, Math.PI * 2);
      ctx.stroke();
      // Rising solar spark motes
      for (let i = 0; i < 3; i++) {
        const lift = ((t * 1.4 + i * 0.33) % 1);
        ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#fb923c';
        this.drawMiniStar(ctx, Math.sin(t * 4 + i * 2.2) * 26, -24 - lift * 62 + bob, 4.2 * (1 - lift * 0.4));
      }
    } else if (fid === 'sugilite') {
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-28, -44 + bob); ctx.lineTo(-17, -58 + bob); ctx.lineTo(-10, -42 + bob); ctx.lineTo(-20, -28 + bob);
      ctx.moveTo(15, -46 + bob); ctx.lineTo(26, -60 + bob); ctx.lineTo(32, -44 + bob); ctx.lineTo(22, -30 + bob);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      this.drawMiniStar(ctx, -22, -56 + bob + Math.sin(t * 7) * 3, 4.6);
      this.drawMiniStar(ctx, 27, -52 + bob + Math.cos(t * 7) * 3, 4.4);
    } else if (fid === 'sardonyx') {
      ctx.fillStyle = '#fde047';
      this.drawMiniStar(ctx, -22, -68 + bob, 6.0 + pulse * 2.0);
      this.drawMiniStar(ctx, 26, -46 + bob, 5.2 + pulse * 1.6);
      ctx.fillStyle = '#fb7185';
      this.drawMiniStar(ctx, 20, -88 + bob, 4.6 + pulse * 1.4);
      // Theatrical spotlight gleam lines
      ctx.strokeStyle = `rgba(253, 224, 71, ${0.35 + pulse * 0.3})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-22, -78 + bob); ctx.lineTo(-22, -58 + bob);
      ctx.moveTo(-32, -68 + bob); ctx.lineTo(-12, -68 + bob);
      ctx.stroke();
    } else if (fid === 'opal') {
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(20, -74 + bob); ctx.lineTo(20, -24 + bob);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      this.drawMiniStar(ctx, 28, -50 + bob, 5.8 + pulse * 1.8);
      ctx.fillStyle = '#67e8f9';
      this.drawMiniStar(ctx, -20, -64 + bob + Math.sin(t * 3) * 4, 4.4);
      ctx.fillStyle = '#fde047';
      this.drawMiniStar(ctx, 16, -84 + bob, 3.8 + pulse * 1.2);
    } else if (fid === 'malachite') {
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.78)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, -48 + bob, 36 + pulse * 4, Math.PI * 0.08, Math.PI * 0.92);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.65)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, -50 + bob, 42 + pulse * 3, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      ctx.fillStyle = '#a3e635';
      this.drawMiniStar(ctx, -26, -58 + bob + Math.sin(t * 5) * 4, 4.6);
      this.drawMiniStar(ctx, 26, -58 + bob + Math.cos(t * 5) * 4, 4.6);
    }
    ctx.restore();
  }

  // --- UNIQUE VISUAL OVERDRIVE AURAS FOR ALL 8 CANON GEMS ---
  drawCharacterOverdriveAura(ctx, charId, bob) {
    const time = Date.now();
    ctx.save();

    switch (charId) {
      case 'steven': {
        // 1. Steven: Steven Universe Future Giant Pink State!
        const pulse = Math.sin(time / 70) * 5;

        // Rotating Spiky Pink Diamond Star Ground Aura
        ctx.strokeStyle = 'rgba(255, 20, 147, 0.75)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        const starPoints = 6;
        for (let i = 0; i < starPoints * 2; i++) {
          const r = (i % 2 === 0) ? (32 + pulse) : 16;
          const a = (Math.PI / starPoints) * i + (time / 300);
          const px = Math.cos(a) * r * 1.2;
          const py = Math.sin(a) * (r * 0.45);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();

        // Concentric Pink Diamond Body Auras
        ctx.strokeStyle = 'rgba(255, 20, 147, 0.3)';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.ellipse(0, -38, 28 + pulse * 0.5, 46 + pulse * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 105, 180, 0.9)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, -38, 25 + pulse * 0.5, 42 + pulse * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Ascending Pink Diamond Energy Shards
        for (let f = 0; f < 5; f++) {
          const fx = -18 + f * 9;
          const fy = -72 - ((time / 12 + f * 22) % 32);
          ctx.fillStyle = 'rgba(255, 105, 180, 0.75)';
          ctx.beginPath();
          ctx.moveTo(fx, fy - 4);
          ctx.lineTo(fx + 3, fy);
          ctx.lineTo(fx, fy + 4);
          ctx.lineTo(fx - 3, fy);
          ctx.closePath();
          ctx.fill();
        }
        break;
      }

      case 'garnet': {
        // 2. Garnet: Ruby & Sapphire Dual Flame Resonance!
        const flamePulse = Math.sin(time / 80) * 4;

        // Ruby Flame Aura (Crimson Red / Ember Orange on back/left)
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(-14, -48, 16 + flamePulse, 42 + flamePulse, -0.2, 0, Math.PI * 2);
        ctx.stroke();

        // Sapphire Glacial Flame Aura (Electric Cyan / Frost Blue on front/right)
        ctx.strokeStyle = 'rgba(6, 182, 212, 0.85)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(14, -48, 16 + flamePulse, 42 + flamePulse, 0.2, 0, Math.PI * 2);
        ctx.stroke();

        // Swirling Dual Flames
        for (let i = 0; i < 6; i++) {
          const t = (time / 150 + i * 1.05);
          const rx = -16 + Math.cos(t) * 10;
          const ry = -20 - ((time / 10 + i * 20) % 70);
          ctx.fillStyle = i % 2 === 0 ? '#ef4444' : '#f97316';
          ctx.beginPath();
          ctx.arc(rx, ry, 3.5, 0, Math.PI * 2);
          ctx.fill();

          const sx = 16 + Math.sin(t) * 10;
          const sy = -20 - ((time / 10 + i * 20 + 35) % 70);
          ctx.fillStyle = i % 2 === 0 ? '#06b6d4' : '#38bdf8';
          ctx.beginPath();
          ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Cosmic Visor Beam Flash
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-22, -82 + bob);
        ctx.lineTo(26, -82 + bob);
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        this.drawMiniStar(ctx, 0, -82 + bob, 6);
        break;
      }

      case 'amethyst': {
        // 3. Amethyst: Prime Kindergarten Volcanic Supercharged Quartz!
        const pulse = Math.sin(time / 65) * 5;

        // Electric Violet Shock Rings
        ctx.strokeStyle = 'rgba(168, 85, 247, 0.38)';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.ellipse(0, -38, 28 + pulse, 44 + pulse, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(233, 213, 255, 0.92)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, -38, 25 + pulse, 40 + pulse, 0, 0, Math.PI * 2);
        ctx.stroke();

        // 4 Orbiting Jagged Amethyst Crystals
        for (let c = 0; c < 4; c++) {
          const angle = (time / 200) + (c * Math.PI / 2);
          const cx = Math.cos(angle) * (34 + pulse);
          const cy = -38 + Math.sin(angle) * (20 + pulse * 0.5);

          ctx.fillStyle = '#a855f7';
          ctx.strokeStyle = '#f3e8ff';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(cx, cy - 8);
          ctx.lineTo(cx + 5, cy);
          ctx.lineTo(cx, cy + 8);
          ctx.lineTo(cx - 5, cy);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Crackling Quartz Lightning Spark
        const lA = (time / 80) % (Math.PI * 2);
        ctx.strokeStyle = '#e9d5ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(lA) * 22, -38 + Math.sin(lA) * 30);
        ctx.lineTo(Math.cos(lA + 0.5) * 28, -38 + Math.sin(lA + 0.5) * 35);
        ctx.stroke();
        break;
      }

      case 'pearl': {
        // 4. Pearl: Prismatic Holographic Mastery & Rainbow Radiant Form!
        const pulse = Math.sin(time / 90) * 4;

        // Rainbow Prism Concentric Arcs
        const colors = ['rgba(34, 211, 238, 0.75)', 'rgba(244, 114, 182, 0.75)', 'rgba(250, 204, 21, 0.75)', 'rgba(255, 255, 255, 0.9)'];
        for (let k = 0; k < colors.length; k++) {
          ctx.strokeStyle = colors[k];
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(0, -42, 22 + k * 4 + pulse * 0.5, 46 + k * 4 + pulse * 0.5, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Holographic Light Ribbons / Wings behind Pearl
        ctx.fillStyle = 'rgba(34, 211, 238, 0.28)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 1.5;
        const wingWave = Math.sin(time / 120) * 8;
        ctx.beginPath();
        ctx.moveTo(0, -60);
        ctx.quadraticCurveTo(-38, -90 + wingWave, -48, -60 + wingWave);
        ctx.quadraticCurveTo(-30, -40, 0, -48);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, -60);
        ctx.quadraticCurveTo(38, -90 - wingWave, 48, -60 - wingWave);
        ctx.quadraticCurveTo(30, -40, 0, -48);
        ctx.fill();
        ctx.stroke();

        // Gleaming Forehead Pearl Star Radiance
        ctx.fillStyle = '#ffffff';
        this.drawMiniStar(ctx, 0, -88 + bob, 7);
        break;
      }

      case 'bismuth': {
        // 5. Bismuth: Incandescent Molten Lava Blacksmith / Forgemaster State!
        const heatPulse = Math.sin(time / 60) * 5;

        // Molten Magma Heat Shield / Volcanic Halo
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.45)';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.ellipse(0, -36, 32 + heatPulse, 44 + heatPulse, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(253, 224, 71, 0.9)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, -36, 28 + heatPulse, 40 + heatPulse, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Rising Forge Embers & Volcanic Sparks
        for (let e = 0; e < 7; e++) {
          const ex = -24 + (e * 8);
          const ey = -5 - ((time / 8 + e * 18) % 75);
          ctx.fillStyle = (e % 2 === 0) ? '#f97316' : '#fde047';
          ctx.beginPath();
          ctx.arc(ex + Math.sin(time / 100 + e) * 5, ey, 3, 0, Math.PI * 2);
          ctx.fill();
        }

        // Glowing Anvil Ground Stamp
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.7)';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(-28, -6, 56, 10);
        break;
      }

      case 'peridot': {
        // 6. Peridot: Ferrokinetic Master / Homeworld Tech Overclock!
        const techPulse = Math.sin(time / 70) * 4;

        // Neon Lime Electromagnetic Field Rings
        ctx.strokeStyle = 'rgba(34, 197, 94, 0.4)';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.ellipse(0, -36, 28 + techPulse, 44 + techPulse, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(134, 239, 172, 0.95)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, -36, 25 + techPulse, 40 + techPulse, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Orbiting Ring of Levitating Magnetic Scrap Metal (5 pieces)
        for (let m = 0; m < 5; m++) {
          const angle = (time / 160) + (m * Math.PI * 2 / 5);
          const mx = Math.cos(angle) * (34 + techPulse);
          const my = -42 + Math.sin(angle) * (20 + techPulse * 0.5);

          ctx.fillStyle = '#e2e8f0';
          ctx.strokeStyle = '#22c55e';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          if (m % 2 === 0) {
            ctx.arc(mx, my, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else {
            ctx.fillRect(mx - 4, my - 3, 8, 6);
            ctx.strokeRect(mx - 4, my - 3, 8, 6);
          }
        }

        // Holographic Visor Targeting Reticle
        ctx.strokeStyle = 'rgba(74, 222, 128, 0.85)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -82 + bob);
        ctx.lineTo(14, -72 + bob);
        ctx.lineTo(0, -62 + bob);
        ctx.lineTo(-14, -72 + bob);
        ctx.closePath();
        ctx.stroke();
        break;
      }

      case 'lapis': {
        // 7. Lapis Lazuli: Massive Translucent Ocean Wings, Whirlpool Vortex at feet!
        const hydroPulse = Math.sin(time / 80) * 5;

        // Giant Majestic Translucent Water Wings (Overdrive scale)
        const wingFlap = Math.sin(time / 100) * 14;
        ctx.fillStyle = 'rgba(14, 165, 233, 0.82)';
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2.5;

        // Grand Left Wing
        ctx.beginPath();
        ctx.moveTo(-6, -56 + bob);
        ctx.bezierCurveTo(-45, -115 + wingFlap, -75, -85 + wingFlap, -65, -50 + wingFlap);
        ctx.bezierCurveTo(-50, -30, -25, -45, -6, -50 + bob);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Grand Right Wing
        ctx.beginPath();
        ctx.moveTo(6, -56 + bob);
        ctx.bezierCurveTo(45, -115 - wingFlap, 75, -85 - wingFlap, 65, -50 - wingFlap);
        ctx.bezierCurveTo(50, -30, 25, -45, 6, -50 + bob);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Water droplets spray
        for (let w = 0; w < 5; w++) {
          const wx = -30 + w * 15 + Math.sin(time / 100 + w) * 8;
          const wy = -30 - ((time / 10 + w * 18) % 65);
          ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
          ctx.beginPath();
          ctx.arc(wx, wy, 3, 0, Math.PI * 2);
          ctx.fill();
        }

        // Swirling Water Whirlpool at feet
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, 36 + hydroPulse, 10 + hydroPulse * 0.3, 0, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }

      case 'rose': {
        // 8. Rose Quartz: Rotating 8-Petaled Sacred Rose Mandala, Floating Rose Petals!
        const pulse = Math.sin(time / 90) * 4;

        // Celestial Rose-Gold Warm Halo
        ctx.strokeStyle = 'rgba(244, 114, 182, 0.35)';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.ellipse(0, -42, 34 + pulse, 48 + pulse, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Rotating 8-Petaled Sacred Rose Mandala behind Rose's back
        ctx.save();
        ctx.translate(0, -44 + bob);
        ctx.rotate(time / 600);
        for (let p = 0; p < 8; p++) {
          const angle = (Math.PI / 4) * p;
          ctx.save();
          ctx.rotate(angle);
          ctx.fillStyle = 'rgba(251, 113, 133, 0.35)';
          ctx.strokeStyle = 'rgba(255, 228, 230, 0.9)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.bezierCurveTo(-10, -20, -14, -36, 0, -44);
          ctx.bezierCurveTo(14, -36, 10, -20, 0, 0);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();

        // Orbiting Floating Rose Petals
        for (let rp = 0; rp < 6; rp++) {
          const pAngle = (time / 250) + (rp * Math.PI / 3);
          const px = Math.cos(pAngle) * (42 + pulse);
          const py = -42 + Math.sin(pAngle) * (26 + pulse * 0.5);

          ctx.fillStyle = '#ff6097';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(px, py, 5, 3, pAngle, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Glowing Rose Navel Star Beacon
        ctx.fillStyle = '#ffffff';
        this.drawMiniStar(ctx, 0, -28 + bob, 6);
        break;
      }

      case 'connie': {
        // Connie: Knight's Stevonnie Radiant Pink Blade State!
        const pulse = Math.sin(time / 70) * 5;
        ctx.strokeStyle = 'rgba(244, 114, 182, 0.75)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 36 + pulse, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#f472b6';
        this.drawMiniStar(ctx, 0, 0, 10 + pulse * 0.4);

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(20, -50 + bob);
        ctx.lineTo(55, -80 + bob);
        ctx.stroke();

        ctx.fillStyle = '#38bdf8';
        for (let i = 0; i < 4; i++) {
          const a = (time / 100) + (i * Math.PI / 2);
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 28, -40 + bob + Math.sin(a) * 22, 3, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'jasper': {
        // Jasper: Supreme Beta Quartz Juggernaut Overdrive!
        const pulse = Math.sin(time / 60) * 6;

        ctx.fillStyle = 'rgba(234, 88, 12, 0.45)';
        ctx.beginPath();
        ctx.arc(0, -42 + bob, 45 + pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 38 + pulse * 0.7, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#ea580c';
        for (let s = 0; s < 5; s++) {
          const sa = (time / 140) + (s * Math.PI * 2 / 5);
          const sx = Math.cos(sa) * (36 + pulse);
          const sy = -35 + bob + Math.sin(sa) * (32 + pulse);
          this.drawMiniStar(ctx, sx, sy, 7);
        }
        break;
      }
    }

    ctx.restore();
  }

  // --- FLUID COMBAT ANIMATION CURVES, HAIR PHYSICS & SMEAR HELPERS ---
  getStrikeCurve(animP) {
    if (animP <= 0 || animP >= 1) return 0;
    if (animP < 0.16) {
      // Quick anticipation coil backward (-0.28)
      return -0.28 * Math.sin((animP / 0.16) * (Math.PI / 2));
    }
    if (animP < 0.42) {
      // Explosive whip-fast strike extension (-0.28 -> +1.0)
      return -0.28 + 1.28 * Math.sin(((animP - 0.16) / 0.26) * (Math.PI / 2));
    }
    if (animP < 0.68) {
      // Impact power hold (1.0 -> 0.86)
      return 1.0 - 0.14 * ((animP - 0.42) / 0.26);
    }
    // Smooth follow-through recovery (0.86 -> 0)
    return 0.86 * Math.cos(((animP - 0.68) / 0.32) * (Math.PI / 2));
  }

  /**
   * Show-accurate continuous motion state for all 10 heroes & 9 fusions.
   * Ensures expressive idle weight-shifts, breathing, hover, sprint lean,
   * and continuous arm/head secondary motion even when standing still.
   */
  getCharacterMotionState() {
    const t = this.animTime || 0;
    const id = (this.isFusion && this.fusionData) ? this.fusionData.id : (this.activeChar || 'steven');
    const isMoving = Math.abs(this.vx) > 22;
    const grounded = this.isGrounded !== false;
    const runSpeed = Math.min(1.4, Math.abs(this.vx) / 280);

    // Character-specific cadence & personality
    let breathFreq = 3.2;
    let breathAmp = 0.018;
    let hoverAmp = 0;
    let idleArmAmp = 0.14;
    let idleSwayAmp = 0.028;
    let sprintLean = 0.085;

    if (id === 'steven' || id === 'rainbow2') {
      breathFreq = 4.1; breathAmp = 0.022; idleArmAmp = 0.22; idleSwayAmp = 0.042; sprintLean = 0.095;
    } else if (id === 'amethyst' || id === 'smoky' || id === 'sugilite') {
      breathFreq = 4.4; breathAmp = 0.025; idleArmAmp = 0.24; idleSwayAmp = 0.048; sprintLean = 0.125;
    } else if (id === 'garnet' || id === 'sunstone' || id === 'bismuth' || id === 'jasper') {
      breathFreq = 2.6; breathAmp = 0.026; idleArmAmp = 0.16; idleSwayAmp = 0.024; sprintLean = 0.075;
    } else if (id === 'pearl' || id === 'connie' || id === 'stevonnie' || id === 'sardonyx') {
      breathFreq = 3.0; breathAmp = 0.015; idleArmAmp = 0.14; idleSwayAmp = 0.022; sprintLean = 0.075;
    } else if (id === 'peridot') {
      breathFreq = 5.4; breathAmp = 0.020; idleArmAmp = 0.28; idleSwayAmp = 0.055; sprintLean = 0.11;
    } else if (id === 'lapis' || id === 'rose' || id === 'opal' || id === 'rainbowClassic') {
      breathFreq = 2.5; breathAmp = 0.016; hoverAmp = (id === 'lapis' || id === 'rose') ? 4.2 : 2.6;
      idleArmAmp = 0.18; idleSwayAmp = 0.032; sprintLean = 0.065;
    } else if (id === 'malachite') {
      breathFreq = 3.4; breathAmp = 0.028; idleArmAmp = 0.26; idleSwayAmp = 0.05; sprintLean = 0.115;
    }

    const bSin = Math.sin(t * breathFreq);
    const bCos = Math.cos(t * breathFreq * 0.5);
    const isSprinting = !!this.isSprinting && isMoving;
    const moveBlend = grounded
      ? Math.max(0, Math.min(1, typeof this._moveBlend === 'number' ? this._moveBlend : (isMoving ? 1 : 0)))
      : (isMoving ? 1 : 0);
    const cadence = this.walkAnim || 0;
    const walkWave = Math.sin(cadence);
    const walkDouble = Math.abs(Math.sin(cadence));
    const strideArc = walkDouble * walkDouble * (3 - 2 * walkDouble);
    const plantSquash = (1 - strideArc) * (isSprinting ? 0.055 : 0.036) * Math.min(1, runSpeed + 0.25);
    const idleBob = grounded ? bSin * 2.1 : Math.sin(t * 4.5) * 1.6;
    const runBob = grounded
      ? (-strideArc * (isSprinting ? 7.4 : 4.8) + Math.sin(cadence * 2) * (isSprinting ? 1.8 : 1.1))
      : Math.max(-5, Math.min(5, this.vy * 0.01));
    const bob = grounded ? (idleBob + (runBob - idleBob) * moveBlend) : (isMoving ? runBob : idleBob);
    const hoverY = hoverAmp ? (Math.sin(t * 2.4) * hoverAmp - (isMoving ? hoverAmp * 0.45 : hoverAmp * 0.6)) : 0;

    // Forward sprint torso lean proportional to |vx| + rhythmic double-beat stride tilt
    const speedLean = Math.min(0.24, Math.abs(this.vx || 0) * 0.00055);
    const idleTilt = bCos * idleSwayAmp;
    const runTilt = grounded
      ? (isSprinting ? (sprintLean + 0.14 + speedLean * 0.45) : (sprintLean * 0.45 + speedLean)) + Math.sin(cadence * 2) * (isSprinting ? 0.044 : 0.028)
      : Math.max(-0.14, Math.min(0.24, this.vy * 0.00035 + (isSprinting ? 0.10 : 0)));
    const torsoTilt = this.isShielding
      ? (0.04 + bSin * 0.01)
      : (grounded ? (idleTilt + (runTilt - idleTilt) * moveBlend) : (isMoving ? runTilt : idleTilt));

    const idleScaleX = 1 - bSin * breathAmp * 0.65;
    const idleScaleY = 1 + bSin * breathAmp;
    const runScaleX = 1 + plantSquash + (isSprinting ? 0.024 : 0);
    const runScaleY = 1 - plantSquash + (strideArc * (isSprinting ? 0.032 : 0.020));
    const breathScaleX = this.isShielding ? (1 + bSin * 0.012) : (idleScaleX + (runScaleX - idleScaleX) * moveBlend);
    const breathScaleY = this.isShielding ? (1 - bSin * 0.014) : (idleScaleY + (runScaleY - idleScaleY) * moveBlend);

    // Continuous dual-phase arm oscillation (vigorous athletic pumping when sprinting, smooth idle <-> run blend!)
    const armAmp = isSprinting ? 0.88 : 0.58;
    const idleArmF = Math.sin(t * breathFreq * 0.85) * idleArmAmp;
    const idleArmB = -Math.sin(t * breathFreq * 0.85 + 0.9) * idleArmAmp * 0.85;
    const runArmF = Math.sin(this.walkAnim || 0) * armAmp;
    const runArmB = -Math.sin(this.walkAnim || 0) * (armAmp * 0.94);
    const armSwingF = this.isShielding ? 0.18 : (idleArmF + (runArmF - idleArmF) * moveBlend);
    const armSwingB = this.isShielding ? -0.14 : (idleArmB + (runArmB - idleArmB) * moveBlend);
    const idleHeadBob = bSin * 1.1;
    const runHeadBob = Math.cos((this.walkAnim || 0) * 2) * (isSprinting ? 1.8 : 1.2);
    const headBob = idleHeadBob + (runHeadBob - idleHeadBob) * moveBlend;
    const idleHeadTilt = Math.sin(t * breathFreq * 0.5) * 0.035;
    const runHeadTilt = walkWave * (isSprinting ? 0.055 : 0.035) + (isSprinting ? 0.06 : 0);
    const headTilt = idleHeadTilt + (runHeadTilt - idleHeadTilt) * moveBlend;

    return {
      id,
      t,
      isMoving,
      isSprinting,
      grounded,
      bob,
      hoverY,
      torsoTilt,
      breathScaleX,
      breathScaleY,
      armSwingF,
      armSwingB,
      headBob,
      headTilt
    };
  }

  // HD 2D Sprite Sheet Renderer (4x2 uniform grid: Idle, Run 1-2, Jump, Attack 1-2, Skill, Guard + 8-frame Run sheet + 4x2 K/L/U/V Skills sheet)
  // Smooth ground-glued shear, 50ms optical cross-fade, silky 8-frame run cadence, 4 unmistakable K/L/U/V animations!
  drawSpriteHero(ctx, bob = 0, animP = 0, charIdOverride = null) {
    const charId = charIdOverride || this.activeChar;
    if (!charIdOverride && this.isFusion) return false;
    const img = getHeroSpriteSheetImg(charId);
    if (!img) return false;
    const runImg = getHeroRunSpriteSheetImg(charId);
    const skillsImg = getHeroSkillsSpriteSheetImg(charId);

    const meta = (typeof window !== 'undefined' && window.SPRITE_SHEET_META)
      ? window.SPRITE_SHEET_META
      : { cols: 4, rows: 2, cellW: 384, cellH: 272, footPadRatio: 0.03676 };
    const cols = meta.cols || 4;
    const rows = meta.rows || 2;
    const runFrameCount = (meta && meta.runFrames) || 8;
    const cellW = meta.cellW || Math.floor(img.naturalWidth / cols);
    const cellH = meta.cellH || Math.floor(img.naturalHeight / rows);

    const t = this.animTime || (typeof performance !== 'undefined' ? performance.now() * 0.001 : 0);
    const speedAbs = Math.abs(this.vx || 0);
    const moveBlend = this._moveBlend || 0;
    const walkTier = Math.min(1, speedAbs / 165);
    const runTier = Math.max(0, Math.min(1, (speedAbs - 135) / 155));
    const sprintTier = this.sprintRamp || 0;
    const wasRunningFrame = (runImg && this._lastRenderedSheet === runImg)
      ? (this._lastRenderedFrame >= 0 && this._lastRenderedFrame < runFrameCount)
      : (this._lastRenderedFrame >= 1 && this._lastRenderedFrame <= 2);
    const isMoving = this.isGrounded && (speedAbs > 24 || (wasRunningFrame && speedAbs > 16));
    const isUltimate = (this.ultimateAnimTimer || 0) > 0;
    const isOverdriveAnim = !isUltimate && (this.overdriveAnimTimer || 0) > 0;
    const uDur = Math.max(0.01, this.ultimateAnimDuration || 0.85);
    const uP = isUltimate ? Math.min(1, Math.max(0, 1 - (this.ultimateAnimTimer / uDur))) : 0;
    const oDur = Math.max(0.01, this.overdriveAnimDuration || 0.65);
    const oP = isOverdriveAnim ? Math.min(1, Math.max(0, 1 - (this.overdriveAnimTimer / oDur))) : 0;
    const isCombat = !!(this.isAttacking || this.actionTimer > 0) && !isUltimate && !isOverdriveAnim;
    const isSkillL = isCombat && (
      this.attackType === 'L' ||
      this.actionType === 'skill' ||
      this.actionType === 'heal'
    );
    const isSpecialK = isCombat && !isSkillL && this.attackType !== 'J' && (
      this.attackType === 'K' ||
      this.actionType === 'special' ||
      this.actionType === 'throw'
    );
    const isSkill = isSkillL || isSpecialK;
    const isFloaty = (charId === 'lapis' || charId === 'rose' || charId === 'pearl');
    const skillProf = getSkillAnimProfile(charId);

    // 1. Select expressive action sheet & frame from live combat & movement state (zero strobe!)
    let activeSheet = img;
    let frame = 0; // [0] Idle
    if (isUltimate) {
      if (skillsImg) {
        // [V] Ultimate: [6] high levitation charge (uP < 0.38) -> [7] colossal full-power release (uP >= 0.38)
        activeSheet = skillsImg;
        frame = (uP < 0.38) ? 6 : 7;
      } else {
        frame = (uP < 0.38) ? 7 : 6;
      }
    } else if (isOverdriveAnim) {
      if (skillsImg) {
        // [U] Surge / Overdrive: [4] intense transformation crouch (oP < 0.32) -> [5] roaring Pink-Diamond burst (oP >= 0.32)
        activeSheet = skillsImg;
        frame = (oP < 0.32) ? 4 : 5;
      } else {
        frame = (oP < 0.32) ? 7 : 6;
      }
    } else if (this.isDodging) {
      frame = isFloaty ? 3 : 7; // Dedicated Evade: floaty vault or low crouched slide
    } else if (this.hitstunTimer > 0 || this.guardBrokenTimer > 0) {
      frame = 7; // [7] Recoil / Guard Broken
    } else if (isCombat) {
      if (isSkillL) {
        if (skillsImg) {
          // [L] Signature Skill: [2] deep ground-charge coil (p < 0.28) -> [3] elevated signature climax (p >= 0.28)
          activeSheet = skillsImg;
          frame = (this.attackPhase === 'startup' || (animP || 0) < 0.28) ? 2 : 3;
        } else {
          frame = 6; // [6] Signature Skill (L)
        }
      } else if (isSpecialK) {
        if (skillsImg) {
          // [K] Special: [0] windup (p < 0.25) -> [1] forward snap-thrust release (p >= 0.25)
          activeSheet = skillsImg;
          frame = (this.attackPhase === 'startup' || (animP || 0) < 0.25) ? 0 : 1;
        } else {
          // [K] Special fallback: fast quick-cast startup [4] -> active projectile cast [5]
          frame = (this.attackPhase === 'startup' || (animP || 0) < 0.25) ? 4 : 5;
        }
      } else if (
        this.attackVariant === 'up' ||
        this.attackVariant === 'down' ||
        this.attackVariant === 'plunge' ||
        (this.comboStep || 0) >= 3 ||
        ((this.attackCombo || 0) % 2 === 1)
      ) {
        frame = 5; // [5] Heavy Attack / Alternating Combo Strike
      } else {
        frame = 4; // [4] Attack 1
      }
    } else if (this.isShielding && !this.isAttacking && !(this.actionTimer > 0)) {
      frame = 7; // [7] Guard / Braced
    } else if (!this.isGrounded) {
      // Brief takeoff crouch-coil for first 45ms before springing into full Jump pose
      frame = (this.jumpTakeoffTimer > 0.095) ? 7 : 3;
    } else if ((this.landSquash || 0) > 0.58) {
      frame = 7; // Cushioned landing brace
    } else if (isMoving) {
      if (runImg) {
        // Silky 8-frame sequential run cycle (frames 0..7) synced smoothly to walkAnim!
        activeSheet = runImg;
        frame = ((Math.floor(((this.walkAnim || 0) / Math.PI) * 4) % runFrameCount) + runFrameCount) % runFrameCount;
      } else {
        // Natural 3.5-4.6 steps/sec synced directly to walkAnim / PI (eliminates cut-by-cut strobe!)
        frame = (Math.floor((this.walkAnim || 0) / Math.PI) % 2 === 0) ? 1 : 2;
      }
    } else if (runImg && runFrameCount < 8) {
      // Legacy 6-frame run sheet fallback: 2-frame Idle on frames 6..7 (8-frame run sheets use img[0] idle with breathing + sway!)
      activeSheet = runImg;
      if (charId === 'pearl') {
        // Gentle eye blink every ~3.2s for 0.28s
        frame = ((t % 3.2) > 2.92) ? 7 : 6;
      } else {
        // Smooth 1.4s breathing cycle for Garnet, Amethyst, and other multi-sheet heroes
        frame = (Math.floor(t / 1.4) % 2 === 1) ? 7 : 6;
      }
    }

    // Track 50ms smooth optical cross-fade whenever frame OR sheet changes (zero glitch across img <-> runImg!)
    if (frame !== this._lastRenderedFrame || activeSheet !== this._lastRenderedSheet) {
      this._prevSpriteFrame = this._lastRenderedFrame || 0;
      this._prevSpriteSheet = this._lastRenderedSheet || activeSheet;
      this._lastRenderedFrame = frame;
      this._lastRenderedSheet = activeSheet;
      this._spriteFade = 0.052;
    }

    // 2. Single Clean Procedural Secondary Animation (seamless idle <-> walk <-> run <-> sprint, acrobatic jump, evade, combat punch)
    let sx = 1.0;
    let sy = 1.0;
    let tx = 0;
    let ty = 0;
    let rot = 0;
    let shearX = 0;
    let spinPivotRot = 0;

    if (isUltimate) {
      // [V] Cinematic Spotlight Finisher: Phase 1 (0..0.38) high-altitude levitation (ty -> -38px, upright regal pose)
      // -> Phase 2 (0.38..0.84) explosive forward/upward finisher snap (scale 1.15) -> landing settle
      if (uP < 0.38) {
        const k = uP / 0.38;
        const riseCharge = Math.sin(k * Math.PI * 0.5);
        sx = 1 + 0.06 * k;
        sy = 1 + 0.09 * k;
        ty = -38 * riseCharge;
        tx = -3 * riseCharge;
        shearX = 0.015 * Math.sin(t * 22) * k; // upright regal levitation hover
      } else if (uP < 0.84) {
        const mp = (uP - 0.38) / 0.46;
        const snap = Math.sin(mp * Math.PI);
        const hold = Math.min(1, mp / 0.18);
        ty = -38 * (1 - mp * 0.52) - 6 * snap;
        tx = 22 * snap * hold;
        sx = 1 + 0.15 * snap;
        sy = 1 + 0.15 * snap;
        shearX = -0.18 * snap;
        rot = 0.06 * snap;
      } else {
        const sp = (uP - 0.84) / 0.16;
        const settle = Math.sin(sp * Math.PI);
        sx = 1 + 0.10 * settle;
        sy = 1 - 0.10 * settle;
        ty = -18 * (1 - sp);
      }
    } else if (isOverdriveAnim) {
      // [U] Pure Transformation Power-Up (Zero Attack Lunge!): rooted wide stance with heroic freeze-tremor -> smooth -8px diamond-aura hover!
      if (oP < 0.32) {
        const k = oP / 0.32;
        sx = 1 + 0.16 * k;
        sy = 1 - 0.14 * k;
        ty = 4 * k;
        tx = Math.sin(t * 48) * 2.5 * k;
        shearX = 0.04 * k;
      } else {
        const bp = (oP - 0.32) / 0.68;
        const pulse = Math.sin(bp * Math.PI);
        const hover = Math.sin(Math.min(1, bp / 0.35) * Math.PI * 0.5) * (1 - Math.max(0, (bp - 0.72) / 0.28));
        ty = -8 * hover;
        tx = Math.sin(t * 48) * 2.5 * pulse;
        sx = 1 + 0.12 * pulse;
        sy = 1 + 0.14 * pulse;
        shearX = 0.04 * pulse; // upright chest-out transformation aura, never a forward attack lunge
      }
    } else if (this.isDodging) {
      const pDash = Math.min(1, Math.max(0, 1 - (this.dodgeTimer / Math.max(0.01, this.dodgeDuration))));
      const arc = Math.sin(pDash * Math.PI);
      shearX = -0.32 * arc;
      sx = 1 + 0.14 * arc;
      sy = 1 - 0.14 * arc;
      ty = isFloaty ? (-14 * arc) : (2 * arc);
    } else if (this.hitstunTimer > 0) {
      tx = Math.sin(t * 58) * 3.5 - 4;
      shearX = 0.18;
      sx = 0.94;
      sy = 1.06;
    } else if (isCombat) {
      // Driven directly by attackPhase (startup -> active -> recovery) for punchy anticipation & snap!
      const p = Math.min(1, Math.max(0, animP || 0));
      if (isSpecialK) {
        // [K] Special (Ranged / Dash-Strike): snappy horizontal forward thrust (tx -> +28px, shearX -> -0.34, rot -> +0.12, grounded ty = 0!)
        if (this.attackPhase === 'startup' || p < 0.22) {
          const k = Math.min(1, p / 0.22);
          shearX = 0.20 * k;
          rot = -0.05 * k;
          tx = -10 * k;
          ty = 0;
          sx = 1 - 0.08 * k;
          sy = 1 + 0.06 * k;
        } else if (this.attackPhase === 'active' || p < 0.66) {
          const k = Math.sin(Math.min(1, Math.max(0, (p - 0.18) / 0.48)) * Math.PI);
          shearX = -0.34 * k;
          rot = 0.12 * k;
          tx = 28 * k;
          ty = 0;
          sx = 1 + 0.20 * k;
          sy = 1 - 0.13 * k;
        } else {
          const k = Math.max(0, 1 - (p - 0.66) / 0.34);
          shearX = 0.07 * k;
          tx = -5 * Math.sin(k * Math.PI);
          ty = 0;
          sx = 1 - 0.04 * k;
          sy = 1 + 0.04 * k;
        }
      } else if (isSkillL) {
        // [L] Signature Skill — per-character power-type non-horizontal choreography!
        if (skillProf.lArchetype === 'spin') {
          // Spin / Vortex archetype (Amethyst, Jasper, Smoky, Sugilite): tucked 360° spin-dash rotation (rot = p * 4PI)
          if (p < 0.15) {
            const k = p / 0.15;
            sx = 1 + 0.14 * k;
            sy = 1 - 0.16 * k;
            ty = 5 * k;
          } else if (p < 0.86) {
            const lp = (p - 0.15) / 0.71;
            const arc = Math.sin(lp * Math.PI);
            spinPivotRot = lp * Math.PI * 4;
            sx = 0.90;
            sy = 0.88;
            ty = -14 * arc;
            tx = 8 * arc;
          } else {
            const sp = (p - 0.86) / 0.14;
            const bounce = Math.sin(sp * Math.PI);
            sx = 1 + 0.14 * bounce;
            sy = 1 - 0.12 * bounce;
            ty = 3 * bounce;
          }
        } else if (skillProf.lArchetype === 'leap') {
          // Leap / Slam archetype (Garnet, Bismuth, Sunstone, Sardonyx, Stevonnie): sharp leap 0..0.34 -> hard slam at p=0.38 -> planted follow-through 0.42..1.0!
          if (p < 0.12) {
            const k = Math.min(1, p / 0.12);
            shearX = 0.08 * k;
            tx = -4 * k;
            sx = 1 + 0.16 * k;
            sy = 1 - 0.18 * k;
            ty = 5 * k;
          } else if (p < 0.34) {
            const lp = Math.min(1, Math.max(0, (p - 0.12) / 0.22));
            const leapArc = Math.sin(lp * Math.PI);
            const sweepRot = -Math.cos(lp * Math.PI);
            shearX = -0.06 * leapArc + 0.08 * Math.max(0, sweepRot);
            rot = 0.14 * sweepRot;
            tx = 5 * lp;
            sx = 1 - 0.08 * leapArc;
            sy = 1 + 0.16 * leapArc;
            ty = -46 * leapArc;
          } else if (p < 0.42) {
            // Hard slam impact peak at p = 0.38 synchronized with giantGauntletSlam + ground shockwaves!
            const sp = Math.min(1, Math.max(0, (p - 0.34) / 0.08));
            const slam = Math.sin(sp * Math.PI);
            shearX = -0.10 * slam;
            sx = 1 + 0.28 * slam;
            sy = 1 - 0.26 * slam;
            ty = 6 * slam;
            tx = 5;
          } else {
            // Powerful planted follow-through from 0.42..1.0
            const fp = Math.min(1, Math.max(0, (p - 0.42) / 0.58));
            const ease = (1 - fp) * (1 - fp);
            sx = 1 + 0.14 * ease;
            sy = 1 - 0.14 * ease;
            ty = 3 * ease;
            tx = 4 * ease;
          }
        } else {
          // Dome / Barrier / Geyser archetype (Steven, Rose, Lapis, Peridot, Pearl, Connie, Opal, Rainbow 2.0, Malachite, Rainbow Classic)
          // Upright channeled stance with arms/aura flaring upward (zero horizontal lunge!)
          const arc = Math.sin(p * Math.PI);
          tx = 0;
          shearX = 0;
          ty = -14 * arc;
          sx = 1 + 0.07 * arc;
          sy = 1 + 0.11 * arc;
          rot = -0.03 * arc;
        }
      } else if (this.attackPhase === 'startup' || p < 0.22) {
        const k = Math.min(1, p / 0.22);
        shearX = 0.16 * k;
        tx = -7 * k;
        sx = 1 - 0.09 * k;
        sy = 1 + 0.08 * k;
      } else if (this.attackPhase === 'active' || p < 0.65) {
        const k = Math.sin(Math.min(1, Math.max(0, (p - 0.18) / 0.48)) * Math.PI);
        shearX = -0.18 * k;
        tx = 14 * k;
        sx = 1 + 0.10 * k;
        sy = 1 - 0.08 * k;
        if (this.attackVariant === 'up') ty = -10 * k;
      } else {
        const k = Math.max(0, 1 - (p - 0.65) / 0.35);
        shearX = -0.06 * k;
        tx = 4 * k;
      }
    } else if (this.isShielding && !this.isAttacking && !(this.actionTimer > 0)) {
      // Smooth brace anticipation (defensive crouch-squash on guard activation) + steady breathing rhythm while holding shield
      const braceP = Math.min(1, Math.max(0, (this.shieldEnterTimer || 0) / 0.14));
      const brace = Math.sin(braceP * Math.PI);
      const gBreath = Math.sin(t * 2.8);
      sx = 1 + brace * 0.09 + gBreath * 0.014;
      sy = 1 - brace * 0.09 - gBreath * 0.016;
      ty = brace * 3.5;
      shearX = 0.05 * brace;
    } else if (!this.isGrounded) {
      const vy = this.vy || 0;
      const horizTilt = Math.min(0.14, (speedAbs / 320) * 0.12);
      if (this.jumpTakeoffTimer > 0.095) {
        // Clean takeoff crouch-coil before springing upward
        sx = 1.12;
        sy = 0.86;
      } else if (this.airSpinTimer > 0) {
        // Compact tucked acrobatic scale during 360° mid-air roll/backflip
        const spinP = this.airSpinDuration > 0 ? Math.max(0, Math.min(1, 1 - (this.airSpinTimer / this.airSpinDuration))) : 0;
        const tuck = Math.sin(spinP * Math.PI);
        sx = 1 - tuck * 0.07;
        sy = 1 - tuck * 0.09;
      } else if (charId === 'lapis') {
        // Dedicated Lapis Lazuli graceful aerial flight/glide/dive posture
        if (vy < -40) {
          // Ascending wing-beat lift
          const up = Math.min(1, (-vy - 40) / 380);
          sx = 1 - up * 0.07;
          sy = 1 + up * 0.09;
          rot = -0.06 * up + horizTilt * 0.85;
          ty = Math.sin(t * 11) * 2.2;
        } else if (this.isFastFalling || vy > 140) {
          // Aerodynamic downward V-dive / descending glide
          const dive = this.isFastFalling ? 1 : Math.min(1, (vy - 140) / 260);
          sx = 1 - dive * 0.08;
          sy = 1 + dive * 0.10;
          rot = 0.11 * dive + horizTilt * 0.9;
          shearX = -0.07 * dive;
        } else {
          // Graceful outstretched water-wing glide / hover (-40 <= vy <= 140)
          const glideWave = Math.sin(t * 7.5);
          sx = 1.02 + glideWave * 0.015;
          sy = 0.99 - glideWave * 0.015;
          ty = glideWave * 2.8;
          rot = 0.03 + horizTilt * 1.05 + glideWave * 0.025;
        }
      } else if (vy < -80) {
        // Upward jump rise stretch (sy -> 1.13, sx -> 0.89, slight upward tilt)
        const up = Math.min(1, (-vy - 80) / 440);
        sx = 1 - up * 0.11;
        sy = 1 + up * 0.13;
        rot = -up * 0.09;
      } else if (this.isFastFalling || vy > 260) {
        // Fast-fall / descending dive posture: crisp vertical stretch (sy -> 1.12, sx -> 0.90) + downward dive pitch
        const dive = this.isFastFalling ? 1 : Math.min(1, (vy - 260) / 340);
        sx = 1 - dive * 0.10;
        sy = 1 + dive * 0.12;
        rot = dive * 0.16;
      } else if (vy > 120) {
        // Gentle descent transition before full dive speed
        const dn = Math.min(1, (vy - 120) / 140);
        sx = 1 + dn * 0.02;
        sy = 1 - dn * 0.02;
        rot = dn * 0.06;
      } else {
        // Buoyant apex float
        sx = 1.03;
        sy = 0.98;
      }
    } else {
      // Seamless Grounded Blend: True Poised Idle <-> Walk <-> Run <-> Sprint (ZERO abrupt cut or jitter!)
      // A) True Idle: slow, calm breathing rhythm (~3s cycle) + occasional gentle weight shift; grounded feet stay planted at ty = 0
      const idleSettle = Math.min(1, (this._idleTime || 0) / 0.35);
      const breath = Math.sin(t * 2.05) * (0.55 + 0.45 * idleSettle);
      const weightWave = Math.sin(t * 0.58);
      const weightShift = Math.sign(weightWave) * Math.pow(Math.abs(weightWave), 3) * 0.011 * idleSettle;
      const idleSx = 1 + breath * 0.015;
      const idleSy = 1 - breath * 0.018;
      const idleTy = isFloaty ? (Math.sin(t * 2.05) * 2.8 - 2.6) : 0;
      const idleShear = weightShift;

      // B) Velocity-Tiered Locomotion for ALL 19 heroes & fusions: smooth forward lean proportional to |vx|, double-beat stride bounce, foot-plant squash, rotational rhythm
      const cadence = this.walkAnim || 0;
      const rawBounce = Math.abs(Math.sin(cadence));
      const strideArc = rawBounce * rawBounce * (3 - 2 * rawBounce); // smoothstepped double-beat stride arc
      const speedNorm = Math.min(1.25, speedAbs / 290);
      let liftAmp = 3.2 * walkTier + 3.0 * runTier + 3.6 * sprintTier;
      let squashAmp = 0.024 * walkTier + 0.026 * runTier + 0.030 * sprintTier;
      let synthTx = Math.sin(cadence) * (1.8 * walkTier + 1.6 * runTier + 1.4 * sprintTier);
      let synthRot = Math.cos(cadence * 2) * (0.016 * walkTier + 0.018 * runTier + 0.020 * sprintTier) + speedNorm * 0.038;
      let synthStretchX = 0;
      let synthStretchY = 0;
      if (!runImg && moveBlend > 0.02) {
        // Extra 4-phase synthetic stride bob + horizontal stretch/foot-plant rhythm for 2-frame sheets
        const phaseWave = Math.sin(cadence * 2);
        const plantPulse = Math.max(0, -Math.cos(cadence * 2));
        const paceScale = 0.55 * walkTier + 0.45 * runTier + 0.35 * sprintTier;
        liftAmp += 1.6 * paceScale;
        synthStretchX = (plantPulse * 0.038 - Math.max(0, phaseWave) * 0.018) * paceScale;
        synthStretchY = (-plantPulse * 0.034 + Math.max(0, phaseWave) * 0.022) * paceScale;
        synthTx += Math.sin(cadence) * 1.4 * paceScale;
        synthRot += Math.cos(cadence) * 0.016 * paceScale;
      }
      const locoTy = -strideArc * liftAmp;
      const locoSx = 1 + (1 - strideArc) * squashAmp + synthStretchX;
      const locoSy = 1 - (1 - strideArc) * squashAmp + strideArc * (0.018 * runTier + 0.022 * sprintTier) + synthStretchY;
      // Smooth sinusoidal forward lean proportional to |vx| blended with existing _locoShear
      const speedShear = -Math.min(0.16, speedNorm * 0.095) - Math.sin(cadence * 2) * (0.018 * speedNorm);
      const locoShear = (this._locoShear || 0) * 0.55 + speedShear * 0.85;

      // Smooth interpolation between Idle and Locomotion via _moveBlend
      sx = idleSx + (locoSx - idleSx) * moveBlend;
      sy = idleSy + (locoSy - idleSy) * moveBlend;
      ty = idleTy + (locoTy - idleTy) * moveBlend;
      tx = synthTx * moveBlend;
      rot = synthRot * moveBlend;
      shearX = idleShear * (1 - moveBlend) + locoShear * moveBlend;
    }

    // Juicy landing squash
    if ((this.landSquash || 0) > 0.01) {
      sx *= 1 + this.landSquash * 0.15;
      sy *= 1 - this.landSquash * 0.14;
    }

    const drawH = HERO_SPRITE_HEIGHTS[charId] || 136;
    const drawW = drawH * (cellW / Math.max(1, cellH));
    const footPad = (typeof meta.footPadRatio === 'number') ? meta.footPadRatio : 0.03676;
    const yOff = -drawH * (1 - footPad);
    const showLapisWings = (charId === 'lapis') && (!this.isGrounded || isSkill || isUltimate || isOverdriveAnim);

    // 3A. Lightweight ground speed-dust puffs behind trailing foot when running/sprinting (zero shadowBlur)
    if (this.isGrounded && moveBlend > 0.35 && speedAbs > 110 && !isCombat && !isUltimate && !isOverdriveAnim) {
      const dustIntensity = Math.min(1, (speedAbs - 100) / 210);
      const puffPhase = ((this.walkAnim || 0) / Math.PI) % 1;
      ctx.save();
      for (let d = 0; d < 3; d++) {
        const dp = (puffPhase + d * 0.33) % 1;
        const dAlpha = Math.sin(dp * Math.PI) * 0.42 * dustIntensity;
        if (dAlpha <= 0.03) continue;
        const dxP = -14 - dp * (24 + sprintTier * 18) - d * 6;
        const dyP = -4 - dp * (8 + d * 3);
        const rxP = (5.5 + dp * 7.5) * (0.85 + sprintTier * 0.3);
        const ryP = (3.2 + dp * 3.8) * (0.85 + sprintTier * 0.25);
        ctx.globalAlpha = dAlpha;
        ctx.fillStyle = d === 0 ? '#f8fafc' : '#e2e8f0';
        ctx.beginPath();
        ctx.ellipse(dxP, dyP, rxP, ryP, -0.12, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3A-bis. Subtle crisp ground footing highlight ring (zero shadowBlur) for clear hero readability over busy waves/backdrops
    if (this.isGrounded && !this.isDodging) {
      const footRx = Math.max(20, drawW * 0.16);
      const footRy = 5.2;
      ctx.save();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = skillProf.primary || '#ffffff';
      ctx.globalAlpha = 0.36;
      ctx.beginPath();
      ctx.ellipse(0, 1, footRx, footRy, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.ellipse(0, 1, footRx + 2.2, footRy + 0.9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 3B. Draw Ultimate / Overdrive / Skill Energy Halo BEHIND sprite so the character's face & reaction stay 100% clear!
    if (isUltimate) {
      this.drawUltimateAnimFX(ctx, charId, drawH, 'back');
    } else if (isOverdriveAnim) {
      this.drawOverdriveAnimFX(ctx, charId, drawH, 'back');
    } else if (isCombat && isSkill) {
      this.drawSpriteSkillFX(ctx, charId, animP, true, drawH, 'back');
    }

    // Dedicated Lapis Lazuli Animated Water-Wings (BACK layer anchored behind sprite)
    if (showLapisWings) {
      ctx.save();
      ctx.translate(tx, ty);
      if (rot) ctx.rotate(rot);
      this.drawLapisWaterWings(ctx, drawH, 'back', animP);
      ctx.restore();
    }

    // Subtle downward wind-streak lines flanking the hero during fast-fall / rapid descent (zero shadowBlur)
    if (!this.isGrounded && (this.isFastFalling || (this.vy || 0) > 260) && !this.isPlunging) {
      const diveTint = (HERO_SMEAR_PALETTES[charId]?.mid) || (this.fusionData && this.fusionData.color) || '#bae6fd';
      this.drawFastFallStreaks(ctx, drawH, diveTint);
    }

    const drawCell = (sheet, frIdx) => {
      if (!sheet) return;
      const sCellW = (sheet.naturalWidth > 0) ? Math.floor(sheet.naturalWidth / cols) : cellW;
      const sCellH = (sheet.naturalHeight > 0) ? Math.floor(sheet.naturalHeight / rows) : cellH;
      const c = frIdx % cols;
      const r = Math.floor(frIdx / cols);
      ctx.drawImage(sheet, c * sCellW, r * sCellH, sCellW, sCellH, -drawW * 0.5, yOff, drawW, drawH);
    };

    // [K] Special horizontal dash-lunge ghost (alpha 0.35, offset -24px) & [V] Ultimate 3 staggered character-colored afterimages!
    const wantsKEcho = isSpecialK && (animP || 0) >= 0.18 && (animP || 0) <= 0.72;
    const wantsVEcho = isUltimate && uP > 0.14 && uP < 0.88;
    if (wantsKEcho || wantsVEcho) {
      const sCellW = (activeSheet.naturalWidth > 0) ? Math.floor(activeSheet.naturalWidth / cols) : cellW;
      const sCellH = (activeSheet.naturalHeight > 0) ? Math.floor(activeSheet.naturalHeight / rows) : cellH;
      const fbEcho = getSpriteFlashBuffer(sCellW, sCellH);
      if (fbEcho && fbEcho.ctx) {
        const echoCol = skillProf.primary || (HERO_SMEAR_PALETTES[charId]?.mid) || (this.fusionData && this.fusionData.color) || '#f472b6';
        const fc = fbEcho.ctx;
        fc.clearRect(0, 0, sCellW, sCellH);
        fc.globalCompositeOperation = 'source-over';
        fc.drawImage(activeSheet, (frame % cols) * sCellW, Math.floor(frame / cols) * sCellH, sCellW, sCellH, 0, 0, sCellW, sCellH);
        fc.globalCompositeOperation = 'source-atop';
        fc.fillStyle = echoCol;
        fc.fillRect(0, 0, sCellW, sCellH);
        fc.globalCompositeOperation = 'source-over';
        const echoOffsets = wantsKEcho
          ? [{ ox: -24, oy: 0, a: 0.35 }]
          : (uP < 0.38)
            ? [{ ox: -8, oy: 12, a: 0.28 }, { ox: -16, oy: 24, a: 0.16 }]
            : [{ ox: -14, oy: -2, a: 0.38 }, { ox: -28, oy: -6, a: 0.26 }, { ox: -42, oy: -10, a: 0.15 }];
        for (const eo of echoOffsets) {
          ctx.save();
          ctx.globalAlpha = eo.a;
          ctx.translate(tx + eo.ox, ty + eo.oy);
          if (shearX) ctx.transform(1, 0, shearX * 0.8, 1, 0, 0);
          if (rot) ctx.rotate(rot);
          ctx.scale(sx, sy);
          ctx.drawImage(fbEcho.canvas, 0, 0, sCellW, sCellH, -drawW * 0.5, yOff, drawW, drawH);
          ctx.restore();
        }
      }
    }

    ctx.save();
    ctx.translate(tx, ty);
    if (spinPivotRot) {
      // Mid-body pivot for tucked 360° Spin/Vortex L skills (keeps hero centered cleanly during rapid spin)
      ctx.translate(0, -drawH * 0.45);
      ctx.rotate(spinPivotRot);
      ctx.scale(sx, sy);
      ctx.translate(0, drawH * 0.45);
    } else {
      if (shearX) ctx.transform(1, 0, shearX, 1, 0, 0);
      if (rot) ctx.rotate(rot);
      ctx.scale(sx, sy);
    }

    // Crisp brief impact-pop silhouette rim when landing a melee hit or activating a skill (zero shadowBlur!)
    const hitPop = (this.hitConfirmTimer || 0) > 0.08
      ? Math.min(1, (this.hitConfirmTimer - 0.08) / 0.14)
      : 0;
    const skillPop = (isSkill && (animP || 0) < 0.34)
      ? Math.sin(((animP || 0) / 0.34) * Math.PI)
      : (isOverdriveAnim && oP < 0.34)
        ? Math.sin((oP / 0.34) * Math.PI)
        : (isUltimate && uP < 0.34)
          ? Math.sin((uP / 0.34) * Math.PI)
          : 0;
    const impactPop = Math.max(hitPop, skillPop);
    if (impactPop > 0.04) {
      const rimCol = hitPop >= skillPop ? (skillProf.core || '#ffffff') : (skillProf.primary || '#ffffff');
      const sCellW = (activeSheet.naturalWidth > 0) ? Math.floor(activeSheet.naturalWidth / cols) : cellW;
      const sCellH = (activeSheet.naturalHeight > 0) ? Math.floor(activeSheet.naturalHeight / rows) : cellH;
      const fbRim = getSpriteFlashBuffer(sCellW, sCellH);
      if (fbRim && fbRim.ctx) {
        const rc = fbRim.ctx;
        rc.clearRect(0, 0, sCellW, sCellH);
        rc.globalCompositeOperation = 'source-over';
        rc.drawImage(activeSheet, (frame % cols) * sCellW, Math.floor(frame / cols) * sCellH, sCellW, sCellH, 0, 0, sCellW, sCellH);
        rc.globalCompositeOperation = 'source-atop';
        rc.fillStyle = rimCol;
        rc.fillRect(0, 0, sCellW, sCellH);
        rc.globalCompositeOperation = 'source-over';
        const rimMidY = yOff + drawH * 0.5;
        ctx.save();
        ctx.globalAlpha = 0.44 * impactPop;
        ctx.translate(0, rimMidY);
        ctx.scale(1.048 + 0.024 * impactPop, 1.036 + 0.018 * impactPop);
        ctx.translate(0, -rimMidY);
        ctx.drawImage(fbRim.canvas, 0, 0, sCellW, sCellH, -drawW * 0.5, yOff, drawW, drawH);
        ctx.restore();
      }
      ctx.save();
      ctx.globalAlpha = 0.42 * impactPop;
      ctx.strokeStyle = rimCol;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 1, Math.max(22, drawW * 0.17) + (1 - impactPop) * 14, 5.8 + (1 - impactPop) * 3.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Smooth 50ms optical cross-fade between outgoing and incoming pose/sheet (zero hard cut-by-cut snap!)
    if ((this._spriteFade || 0) > 0.002 && (this._prevSpriteFrame !== frame || this._prevSpriteSheet !== activeSheet)) {
      const blendRaw = 1 - (this._spriteFade / 0.052);
      const blend = blendRaw * blendRaw * (3 - 2 * blendRaw); // smoothstep
      drawCell(this._prevSpriteSheet || activeSheet, this._prevSpriteFrame);
      ctx.save();
      ctx.globalAlpha = blend;
      drawCell(activeSheet, frame);
      ctx.restore();
    } else {
      drawCell(activeSheet, frame);
    }

    // Crisp offscreen-masked white/gold/pink flash (zero washed-out facial lineart!)
    const wantsWhiteFlash = this.hitstunTimer > 0 && Math.floor(t * 24) % 2 === 0;
    const wantsParryFlash = this.parryCounterTimer > 0 && Math.floor(t * 16) % 2 === 0;
    const wantsOverdriveFlash = isOverdriveAnim && oP >= 0.32 && oP <= 0.56;
    const wantsUltimateFlash = isUltimate && uP >= 0.38 && uP <= 0.58;
    if (wantsWhiteFlash || wantsParryFlash || wantsOverdriveFlash || wantsUltimateFlash) {
      const sCellW = (activeSheet.naturalWidth > 0) ? Math.floor(activeSheet.naturalWidth / cols) : cellW;
      const sCellH = (activeSheet.naturalHeight > 0) ? Math.floor(activeSheet.naturalHeight / rows) : cellH;
      const fb = getSpriteFlashBuffer(sCellW, sCellH);
      if (fb && fb.ctx) {
        const fc = fb.ctx;
        fc.clearRect(0, 0, sCellW, sCellH);
        fc.globalCompositeOperation = 'source-over';
        fc.drawImage(activeSheet, (frame % cols) * sCellW, Math.floor(frame / cols) * sCellH, sCellW, sCellH, 0, 0, sCellW, sCellH);
        fc.globalCompositeOperation = 'source-atop';
        if (wantsWhiteFlash) {
          fc.fillStyle = 'rgba(255, 255, 255, 0.55)';
        } else if (wantsOverdriveFlash) {
          const fAlpha = Math.sin(((oP - 0.32) / 0.24) * Math.PI);
          fc.fillStyle = `rgba(255, 192, 230, ${(0.64 * fAlpha).toFixed(3)})`;
        } else if (wantsUltimateFlash) {
          const fAlpha = Math.sin(((uP - 0.38) / 0.20) * Math.PI);
          const uCol = (HERO_SMEAR_PALETTES[charId]?.core) || (this.fusionData && this.fusionData.color) || '#fbcfe8';
          fc.globalAlpha = 0.48 * fAlpha;
          fc.fillStyle = uCol;
        } else {
          fc.fillStyle = 'rgba(253, 224, 71, 0.42)';
        }
        fc.fillRect(0, 0, sCellW, sCellH);
        fc.globalAlpha = 1;
        fc.globalCompositeOperation = 'source-over';
        ctx.drawImage(fb.canvas, 0, 0, sCellW, sCellH, -drawW * 0.5, yOff, drawW, drawH);
      }
    }
    ctx.restore();

    // Dedicated Lapis Lazuli Animated Water-Wings (FRONT layer: translucent feather tips & water droplets/mist)
    if (showLapisWings) {
      ctx.save();
      ctx.translate(tx, ty);
      if (rot) ctx.rotate(rot);
      this.drawLapisWaterWings(ctx, drawH, 'front', animP);
      ctx.restore();
    }

    // 3C. Draw Ultimate / Overdrive / Character-Matched Weapon Smear & Signature Skill Visuals AHEAD of sprite
    if (isUltimate) {
      this.drawUltimateAnimFX(ctx, charId, drawH, 'front');
    } else if (isOverdriveAnim) {
      this.drawOverdriveAnimFX(ctx, charId, drawH, 'front');
    } else if (isCombat) {
      this.drawSpriteSkillFX(ctx, charId, animP, isSkill, drawH, 'front');
    }
    return true;
  }


  getFaceMood() {
    if (this.hitstunTimer > 0 || this.guardBrokenTimer > 0 || this.isFallen) return 'hurt';
    if (this.isAttacking || this.isPinkOverdrive || this.parryCounterTimer > 0 || this.isSpinDashing || this.actionType === 'skill' || (this.ultimateAnimTimer || 0) > 0 || (this.overdriveAnimTimer || 0) > 0) return 'fierce';
    if (this.isShielding) return 'guard';
    if (this.isSprinting || this.hitConfirmTimer > 0 || (!this.isGrounded && this.vy < -150)) return 'happy';
    return 'calm';
  }

  getDynamicPoseTransforms() {
    let lunge = 0;
    let liftY = 0;
    let tilt = 0;
    let sx = 1;
    let sy = 1;

    // 1. Jump Takeoff, Apex Float, Descent Stretch & Landing Squash (decayed by dt in update())
    const sq = this.landSquash || 0;
    if (sq > 0) {
      sx *= 1 + 0.18 * sq;
      sy *= 1 - 0.20 * sq;
    }

    if (!this.isGrounded) {
      const vy = this.vy || 0;
      if (this.jumpTakeoffTimer > 0.095) {
        // Clean takeoff crouch-coil before springing upward
        sx *= 1.10;
        sy *= 0.88;
      } else if (this.airSpinTimer > 0) {
        // Compact tucked acrobatic scale during 360° mid-air roll/backflip
        const spinP = this.airSpinDuration > 0 ? Math.max(0, Math.min(1, 1 - (this.airSpinTimer / this.airSpinDuration))) : 0;
        const tuck = Math.sin(spinP * Math.PI);
        sx *= 1 - tuck * 0.09;
        sy *= 1 - tuck * 0.11;
      } else if (vy < -80) {
        // Upward jump rise stretch (sy -> 1.13, sx -> 0.89, slight upward tilt)
        const up = Math.min(1, (-vy - 80) / 440);
        sx *= 1 - up * 0.11;
        sy *= 1 + up * 0.13;
        tilt -= up * 0.08;
      } else if (this.isFastFalling || vy > 260) {
        // Fast-fall / descending dive posture (sy -> 1.12, sx -> 0.90, downward dive pitch)
        const dive = this.isFastFalling ? 1 : Math.min(1, (vy - 260) / 340);
        sx *= 1 - dive * 0.10;
        sy *= 1 + dive * 0.12;
        tilt += dive * 0.16;
      } else if (Math.abs(vy) <= 130) {
        // Apex buoyant float
        sx *= 1.03;
        sy *= 0.97;
        liftY -= 2.5;
      }
    } else if (this.isShielding && !this.isAttacking && !(this.actionTimer > 0)) {
      // Smooth brace anticipation (defensive crouch-squash on guard activation) + steady breathing rhythm
      const braceP = Math.min(1, Math.max(0, (this.shieldEnterTimer || 0) / 0.14));
      const brace = Math.sin(braceP * Math.PI);
      const gBreath = Math.sin((this.animTime || 0) * 2.8);
      sx *= 1 + brace * 0.09 + gBreath * 0.012;
      sy *= 1 - brace * 0.09 - gBreath * 0.014;
      liftY += brace * 3.0;
    }

    // Double-jump somersault spin angle when air jumps have been expended (supports negative backflip angles!)
    const maxAirJumps = 1 + ((this.gameRef && this.gameRef.arcadeBoons && this.gameRef.arcadeBoons.extraAirJump) || 0);
    const spinAngle = (!this.isGrounded && (this.airJumpsLeft || 0) < maxAirJumps && Math.abs(this.airSpinAngle || 0) > 0.001)
      ? this.airSpinAngle
      : 0;

    // 2. Crisp Forward Sprint Lean & Aerodynamic Stretch
    if (this.isSprinting && Math.abs(this.vx || 0) > 22) {
      tilt += 0.10;
      sx *= 1.04;
      sy *= 0.96;
    }

    // 3. Explicit Attack Phase Kinematics: Startup Pullback -> Active Snap Pop -> Recovery Settle
    if (this.isAttacking && this.attackPhase && this.attackPhase !== 'idle') {
      const sDur = Math.max(0.01, this.attackStartupDur || 0.06);
      const aDur = Math.max(0.01, this.attackActiveDur || 0.11);
      const rDur = Math.max(0.01, this.attackRecoveryDur || 0.12);
      const elapsed = this.attackElapsed || 0;

      if (this.attackPhase === 'startup') {
        const p = Math.min(1, elapsed / sDur);
        const coil = Math.sin(p * Math.PI * 0.5);
        lunge -= 7 * coil;
        tilt -= 0.16 * coil;
        sx *= 1 - 0.06 * coil;
        sy *= 1 + 0.05 * coil;
      } else if (this.attackPhase === 'active') {
        const p = Math.min(1, Math.max(0, (elapsed - sDur) / aDur));
        const pop = Math.sin(Math.min(1, p * 1.35) * Math.PI * 0.5);
        lunge += (this.isFinisherSwing ? 14 : 10) * pop;
        tilt += 0.11 * pop;
        sx *= 1 + (this.isFinisherSwing ? 0.11 : 0.08) * pop;
        sy *= 1 - (this.isFinisherSwing ? 0.06 : 0.04) * pop;
      } else if (this.attackPhase === 'recovery') {
        const recLeft = Math.min(1, Math.max(0, (this.attackRecoveryTimer || 0) / rDur));
        lunge += 3 * recLeft;
        tilt += 0.06 * recLeft;
        sx *= 1 + 0.02 * recLeft;
        sy *= 1 - 0.015 * recLeft;
      }

      // 4. Directional Attack Body Posture (attackVariant)
      const v = this.attackVariant || 'neutral';
      if (v === 'up') {
        tilt -= 0.22;
        liftY -= 8;
        sx *= 0.94;
        sy *= 1.08;
      } else if (v === 'down') {
        tilt += 0.26;
        liftY += 7;
        sx *= 1.10;
        sy *= 0.84;
      } else if (v === 'plunge') {
        tilt += 0.48;
        sx *= 0.90;
        sy *= 1.12;
      }
    }

    // 5. Hitstun Recoil Tilt
    if (this.hitstunTimer > 0) {
      const jitter = Math.sin((this.animTime || 0) * 42) * 0.05;
      tilt -= 0.24 + jitter;
      lunge -= 5;
      sx *= 0.94;
      sy *= 1.06;
    }

    return { lunge, liftY, tilt, sx, sy, spinAngle };
  }

  getHairSway(animP = 0, actionType = '') {
    const t = this.animTime || (Date.now() / 1000);
    const isMoving = Math.abs(this.vx) > 12;
    const isSprinting = !!this.isSprinting && isMoving;
    const strike = actionType ? this.getStrikeCurve(animP) : 0;
    const localVx = (this.vx || 0) * (this.facing || 1);
    const velSway = Math.max(-7, Math.min(7, -localVx * 0.015));
    // Trailing backward (-X) when running/sprinting forward or lunging into a strike
    const runTrail = isMoving
      ? ((isSprinting ? -8.5 : -3.2) + velSway + Math.sin(this.walkAnim * (isSprinting ? 2.2 : 1.6)) * (isSprinting ? 3.8 : 2.8))
      : (velSway + Math.sin(t * 3.1) * 2.1);
    const strikeTrail = -strike * 7.2;
    const airLift = !this.isGrounded ? Math.max(-8, Math.min(8, this.vy * 0.014)) : (isSprinting ? -1.8 : 0);
    const walkBounce = isMoving ? Math.cos(this.walkAnim * 2) * (isSprinting ? 3.2 : 2.2) : Math.cos(t * 2.7) * 1.2;
    return {
      swayX: runTrail + strikeTrail,
      swayY: airLift + walkBounce
    };
  }

  getLegKinematics(animP = 0, actionType = '') {
    const t = this.animTime || 0;
    const isMoving = Math.abs(this.vx) > 12;
    const isSprinting = !!this.isSprinting && isMoving;
    const moveBlend = Math.max(0, Math.min(1, typeof this._moveBlend === 'number' ? this._moveBlend : (isMoving ? 1 : 0)));
    const walkS = Math.sin(this.walkAnim || 0);
    const walkC = Math.cos(this.walkAnim || 0);
    const liftMult = isSprinting ? 9.0 : 5.2;
    const walkLiftB = Math.max(0, -walkS) * liftMult;
    const walkLiftF = Math.max(0, walkS) * liftMult;

    if (!this.isGrounded && !actionType) {
      const airT = Math.sin(t * 8) * 1.4;
      if (this.airSpinTimer > 0) {
        // Tight tucked somersault legs during mid-air roll/backflip
        return { backX: -2.2, backY: -9.5, backRot: 0.44, frontX: 3.0, frontY: -10.5, frontRot: -0.40 };
      }
      if (this.isFastFalling || (this.vy || 0) > 260) {
        // Aerodynamic downward dive leg posture
        return { backX: -5.8, backY: -5.0 + airT * 0.3, backRot: 0.34, frontX: 2.6, frontY: -1.8 - airT * 0.25, frontRot: 0.14 };
      }
      if ((this.vy || 0) < -80) {
        // Springy athletic knee-up jump ascent
        return { backX: -4.2, backY: -2.2 + airT * 0.35, backRot: 0.22, frontX: 5.5, frontY: -8.2 - airT * 0.35, frontRot: -0.30 };
      }
      return { backX: -4.5, backY: -3 + airT * 0.4, backRot: 0.25, frontX: 5, frontY: -6 - airT * 0.4, frontRot: -0.22 };
    }
    if (actionType === 'punch' || actionType === 'throw' || actionType === 'skill') {
      const s = Math.max(0, this.getStrikeCurve(animP));
      const coil = Math.min(0, this.getStrikeCurve(animP));
      return {
        backX: -5 * s + 2 * coil,
        backY: 0,
        backRot: 0.22 * s - 0.1 * coil,
        frontX: 7 * s + 2 * coil,
        frontY: -2 * s,
        frontRot: -0.18 * s + 0.08 * coil
      };
    }
    if (actionType === 'shield' || this.isShielding) {
      const brace = Math.sin(Math.min(1, (this.shieldEnterTimer || 0) / 0.14) * Math.PI);
      return {
        backX: -4.5 - brace * 1.4,
        backY: brace * 1.2,
        backRot: 0.17 + brace * 0.06,
        frontX: 5.2 + brace * 1.4,
        frontY: brace * 1.0,
        frontRot: -0.15 - brace * 0.05
      };
    }
    // Smoothly blend athletic idle weight-shift <-> walk/run/sprint stride via moveBlend (zero leg twitch!)
    const shift = Math.sin(t * 2.3);
    const idleBackX = -1.6 + shift * 1.1;
    const idleBackY = Math.max(0, shift) * 0.8;
    const idleBackRot = 0.04 + shift * 0.045;
    const idleFrontX = 1.6 - shift * 1.1;
    const idleFrontY = Math.max(0, -shift) * 0.8;
    const idleFrontRot = -0.04 - shift * 0.045;
    if (moveBlend <= 0.01) {
      return { backX: idleBackX, backY: idleBackY, backRot: idleBackRot, frontX: idleFrontX, frontY: idleFrontY, frontRot: idleFrontRot };
    }
    const strideX = isSprinting ? 11.8 : 7.8;
    const strideRot = isSprinting ? 0.44 : 0.28;
    const runBackX = -walkS * strideX + walkC * (isSprinting ? 2.2 : 1.4);
    const runBackY = -walkLiftB;
    const runBackRot = walkS * strideRot;
    const runFrontX = walkS * strideX - walkC * (isSprinting ? 2.2 : 1.4);
    const runFrontY = -walkLiftF;
    const runFrontRot = -walkS * strideRot;
    return {
      backX: idleBackX + (runBackX - idleBackX) * moveBlend,
      backY: idleBackY + (runBackY - idleBackY) * moveBlend,
      backRot: idleBackRot + (runBackRot - idleBackRot) * moveBlend,
      frontX: idleFrontX + (runFrontX - idleFrontX) * moveBlend,
      frontY: idleFrontY + (runFrontY - idleFrontY) * moveBlend,
      frontRot: idleFrontRot + (runFrontRot - idleFrontRot) * moveBlend
    };
  }

}
