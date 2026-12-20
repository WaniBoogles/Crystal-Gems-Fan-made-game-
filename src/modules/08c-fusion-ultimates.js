// StevenUniverseGame — Canonical Gem Fusion, Tag-Team & Ultimate Controller
Object.assign(StevenUniverseGame.prototype, {
  // ==========================================================
  // CANONICAL GEM FUSION CONTROLLER
  // ==========================================================
  addFusionSync(amount) {
    if (this.isFused || this.isHyperAttack) return;
    const meterMult = (this.arcadeBoons && this.arcadeBoons.meterMult) || 1;
    // Cap cleanly at 100% to prevent overdrive runaway
    this.fusionEnergy = Math.min(100, (this.fusionEnergy || 0) + amount * meterMult);
    this.updateFusionHUD();
  },

  hasValidTagPartner() {
    if (this.playerMode === '2p' || !!this.player2 || this.gameMode === 'versus') return false;
    if (!this.partnerChar1P || this.partnerChar1P === 'none') return false;
    if (typeof GUARDIAN_DATA !== 'undefined' && !GUARDIAN_DATA[this.partnerChar1P]) return false;
    const activeChar = this.player ? this.player.activeChar : this.selectedCharP1;
    if (!activeChar || this.partnerChar1P === activeChar) return false;
    return true;
  },

  isTagSwapActive() {
    return this.hasValidTagPartner() && !this.isFused && !this.isHyperAttack;
  },

  // ==========================================================
  // 1P TAG-TEAM SWAP, QUICK ASSIST, SOLO ULTIMATE, FUSION & DUAL ULTIMATE
  // ==========================================================
  swapTagPartner(isEmergency = false) {
    if (this.state !== 'playing' || !this.hasValidTagPartner()) return;
    if (this.isFused || this.isHyperAttack) return;
    if (!isEmergency && (this.tagSwapCooldown || 0) > 0) return;
    if ((this.reserveHeartHp1P || 0) <= 0) {
      if (this.particles) this.particles.addCalloutText(this.player.x, this.player.y - 72, 'PARTNER POOFED!', '#ef4444', 2);
      return;
    }

    const prevChar = this.player.activeChar;
    const nextChar = this.partnerChar1P;
    if (!nextChar || nextChar === prevChar) return;

    // Swap active & reserve HP / Heart / Overdrive pools cleanly using canonical heartHpP1/maxHeartHpP1 fields
    const prevHp = this.heartHpP1 || 0;
    const prevMaxHp = this.maxHeartHpP1 || this.getHeartPoolSpec(this.player).maxHp;
    const prevHearts = this.currentHearts || 0;
    const prevOd = this.starPowerMeter || 0;

    this.partnerChar1P = prevChar;
    this.selectedCharP1 = nextChar;
    this.player.switchCharacter(nextChar, this.audio, this.particles);

    this.maxHeartHpP1 = this.reserveMaxHeartHp1P || this.getHeartPoolSpec(this.player).maxHp;
    this.heartHpP1 = Math.max(1, Math.min(this.maxHeartHpP1, this.reserveHeartHp1P || this.maxHeartHpP1));
    this.starPowerMeter = this.reserveOverdrive1P || 0;

    this.reserveMaxHeartHp1P = prevMaxHp;
    this.reserveHeartHp1P = Math.max(0, prevHp);
    this.reserveHearts1P = Math.max(0, prevHearts);
    this.reserveOverdrive1P = prevOd;

    this.syncHeartPoolCounts();
    this.tagSwapCooldown = isEmergency ? 6.0 : 4.5;
    // Brief clean tag-in invulnerability (explicitly overwrites any 999 fallen invulnerableTimer!)
    this.player.invulnerableTimer = isEmergency ? 1.1 : 0.65;
    this.player.hitstunTimer = 0;
    this.player.guardBrokenTimer = 0;
    this.player.guardMeter = this.player.guardMax;

    // Tag-in entry shockwave strike!
    const partnerMeta = GUARDIAN_DATA[nextChar] || {};
    const tagDir = this.player.facing || 1;
    const tagCol = partnerMeta.color || '#38bdf8';
    this.projectiles.push({
      x: this.player.x + tagDir * 44,
      y: this.player.y - 36,
      vx: tagDir * 420,
      vy: 0,
      radius: 36,
      damage: 28,
      type: 'plungeShockwave',
      color: tagCol,
      ownerPlayerId: 'p1',
      life: 0.28
    });
    this.triggerHitstop(0.035, 3.2, tagDir * 4.5, -1.5);
    if (this.triggerCameraZoom) this.triggerCameraZoom(0.045, 0.22, this.player.x, this.player.y - 44);
    if (this.audio) this.audio.playSfx('tagSwap');
    if (this.particles) {
      this.particles.addPoof(this.player.x, this.player.y - 34, tagCol);
      this.particles.addShockwaveRing(this.player.x, this.player.y - 36, 115, tagCol, 3.5);
      this.particles.addHitSpark(this.player.x + tagDir * 26, this.player.y - 36, tagCol, 10, tagDir > 0 ? 0 : Math.PI);
      this.particles.addSparkle(this.player.x + tagDir * 24, this.player.y - 40, '#ffffff', 10, 6.5);
    }
    this.addFusionSync(8);
    this.updateHUD();
    this.updateActionBar();
  },

  triggerPartnerAssist() {
    if (this.playerMode === '2p' || !this.partnerChar1P || this.gameMode === 'versus') return false;
    if ((this.reserveHeartHp1P || 0) <= 0) return false;
    if (this.fusionEnergy < 50 && this.gameMode !== 'practice') return false;
    if (this.gameMode !== 'practice') this.fusionEnergy = Math.max(0, this.fusionEnergy - 50);

    const pMeta = GUARDIAN_DATA[this.partnerChar1P] || { name: 'Partner', color: '#38bdf8' };
    const dir = this.player.facing || 1;
    for (let s = 0; s < 3; s++) {
      this.projectiles.push({
        x: this.player.x + dir * (36 + s * 20),
        y: this.player.y - 42 + (s - 1) * 16,
        vx: dir * (580 + s * 60),
        vy: (s - 1) * 45,
        radius: 22,
        damage: 38,
        type: 'assistStrike',
        color: pMeta.color || '#38bdf8',
        ownerPlayerId: 'p1',
        homing: 120,
        life: 0.9
      });
    }
    if (this.audio) this.audio.playSfx('tagSwap');
    if (this.particles) {
      this.particles.addSparkle(this.player.x + dir * 24, this.player.y - 40, pMeta.color || '#38bdf8', 14, 6);
    }
    this.updateFusionHUD();
    return true;
  },

  executeDualTagUltimate(c1, c2) {
    const m1 = GUARDIAN_DATA[c1] || { name: c1, color: '#f472b6' };
    const m2 = GUARDIAN_DATA[c2] || { name: c2, color: '#38bdf8' };
    this.fusionEnergy = (this.gameMode === 'practice') ? 100 : 0;
    this.synergyBuffTimer = 8.0;
    this.player.hasSynergyBuff = true;
    if (this.player2) this.player2.hasSynergyBuff = true;
    this.triggerHitstop(0.075, 6);
    if (typeof this.triggerUltimateCutin === 'function' && this.player) {
      this.triggerUltimateCutin(
        this.player,
        'DUAL TAG ULTIMATE!',
        m1.color || '#f472b6',
        m2.color || '#38bdf8'
      );
    }
    if (this.gameMode === 'practice' && this.isOverdriveActive && typeof this.completePracticeTrial === 'function') {
      this.completePracticeTrial('surgeUlt');
    }
    if (this.audio) {
      this.audio.playSfx('overdrive');
      this.audio.playSfx('stageClear');
    }
    for (const dir of [-1, 1]) {
      this.projectiles.push({
        x: this.player.x + dir * 40,
        y: this.player.y - 48,
        vx: dir * 680,
        vy: 0,
        width: 260,
        height: 150,
        damage: 240,
        type: 'hyperPrismaticLaser',
        color: dir < 0 ? (m1.color || '#f472b6') : (m2.color || '#38bdf8'),
        ownerPlayerId: 'p1',
        life: 1.1
      });
    }
    this.healPlayerHearts(false, 1);
    if (this.player2) this.healPlayerHearts(true, 1);
    if (this.particles) {
      this.particles.addImpactFrame(this.player.x, this.player.y - 45, m1.color || '#fde047', 210);
    }
    this.showCombatBadge('DUAL TAG ULTIMATE + SYNERGY!', '#fde047', 1.6);
    this.updateHUD();
    this.updateFusionHUD();
  },

  executeSoloUltimate(charKey) {
    const ult = (typeof SOLO_ULTIMATES !== 'undefined' && SOLO_ULTIMATES[charKey])
      ? SOLO_ULTIMATES[charKey]
      : { name: 'Crystal Starburst', shortName: 'STARBURST', color: '#f472b6', accent: '#fde047', dmg: 240, heal: 0, style: 'dome', quote: 'CRYSTAL GEM ULTIMATE!' };
    const meta = (typeof GUARDIAN_DATA !== 'undefined' && GUARDIAN_DATA[charKey]) || { name: charKey, color: ult.color };
    const p = this.player;
    if (!p) return;

    this.fusionEnergy = (this.gameMode === 'practice') ? 100 : 0;
    p.invulnerableTimer = Math.max(p.invulnerableTimer || 0, 1.15);
    if (p && typeof p.startUltimateAnim === 'function') p.startUltimateAnim(0.85);
    const dir = p.facing || 1;
    const isRadialUlt = (charKey === 'steven' || charKey === 'rose');
    const isVerticalUlt = (charKey === 'bismuth' || charKey === 'lapis');
    const punchX = dir * (isRadialUlt ? 4.5 : (isVerticalUlt ? 5.0 : 7.5));
    const punchY = isRadialUlt ? -3.5 : (isVerticalUlt ? -4.5 : -2.0);
    this.triggerHitstop(0.075, 6.5, punchX, punchY);
    if (typeof this.triggerUltimateCutin === 'function') {
      this.triggerUltimateCutin(
        p,
        `${ult.name}!`,
        ult.color || meta.color || '#f472b6',
        ult.accent || '#fde047'
      );
    } else if (this.triggerCameraZoom) {
      this.triggerCameraZoom(0.22, 0.44, p.x, p.y - 50);
    }
    if (this.gameMode === 'practice' && this.isOverdriveActive && typeof this.completePracticeTrial === 'function') {
      this.completePracticeTrial('surgeUlt');
    }
    if (this.audio) {
      this.audio.playSfx('overdrive');
      this.audio.playSfx('stageClear');
    }

    const baseDmg = Math.round(ult.dmg * ((this.arcadeBoons && this.arcadeBoons.atkMult) || 1));

    // 10 Lore-Accurate Individual Gem Ultimates (Distinct visuals & patterns — no shared rainbow beam!)
    if (charKey === 'steven') {
      // Steven: SU Future Hexagonal Pink Diamond Barrier Dome expanding outward
      this.projectiles.push({
        x: p.x,
        y: p.y - 44,
        vx: 0,
        vy: 0,
        radius: 175,
        damage: baseDmg,
        type: 'ultStevenDome',
        color: '#ff4d9e',
        ownerPlayerId: 'p1',
        life: 0.95,
        maxLife: 0.95
      });
    } else if (charKey === 'garnet') {
      // Garnet: 4 Twin Superheated Rocket Gauntlets blasting left & right
      for (const d of [-1, 1]) {
        for (let k = 0; k < 2; k++) {
          this.projectiles.push({
            x: p.x + d * (36 + k * 24),
            y: p.y - 38 - k * 28,
            vx: d * (740 + k * 110),
            vy: 0,
            radius: 38,
            damage: Math.round(baseDmg * 0.62),
            type: 'ultGarnetRocket',
            color: '#ef4444',
            ownerPlayerId: 'p1',
            life: 1.05
          });
        }
      }
    } else if (charKey === 'amethyst') {
      // Amethyst: 3 Violet Quartz Spin-Dash Meteors spiraling outward
      for (let i = -1; i <= 1; i++) {
        this.projectiles.push({
          x: p.x + i * 26,
          y: p.y - 46,
          vx: (i === 0 ? dir : i) * 640,
          vy: i === 0 ? -90 : -40,
          radius: 46,
          damage: Math.round(baseDmg * 0.72),
          type: 'ultAmethystCyclone',
          color: '#a855f7',
          ownerPlayerId: 'p1',
          life: 1.0
        });
      }
    } else if (charKey === 'pearl') {
      // Pearl: 6 Radiant Cyan-White Holo-Spear Lances fanning across the arena
      for (let i = 0; i < 6; i++) {
        const angle = (-0.28 + i * 0.11);
        this.projectiles.push({
          x: p.x + dir * 24,
          y: p.y - 54 + (i - 2.5) * 14,
          vx: dir * Math.cos(angle) * 880,
          vy: Math.sin(angle) * 300,
          radius: 28,
          damage: Math.round(baseDmg * 0.48),
          type: 'ultPearlSpear',
          color: '#38bdf8',
          ownerPlayerId: 'p1',
          life: 1.05
        });
      }
    } else if (charKey === 'bismuth') {
      // Bismuth: 5 Molten Magma Forge Anvil Pillars erupting across the ground
      for (let i = -2; i <= 2; i++) {
        this.projectiles.push({
          x: p.x + i * 115,
          y: this.groundY - 58,
          vx: 0,
          vy: 0,
          width: 78,
          height: 126,
          damage: Math.round(baseDmg * 0.78),
          type: 'ultBismuthAnvil',
          color: '#f97316',
          ownerPlayerId: 'p1',
          life: 0.95,
          maxLife: 0.95
        });
      }
    } else if (charKey === 'peridot') {
      // Peridot: 6 Emerald Ferrokinetic Levitated Metal Scrap Blades & Plasma Rings
      for (let i = 0; i < 6; i++) {
        const d = (i % 2 === 0) ? dir : -dir;
        const lane = Math.floor(i / 2);
        this.projectiles.push({
          x: p.x + d * (34 + lane * 26),
          y: p.y - 32 - lane * 28,
          vx: d * (680 + lane * 95),
          vy: (lane - 1) * 45,
          radius: 30,
          damage: Math.round(baseDmg * 0.52),
          type: 'ultPeridotScrap',
          color: '#22c55e',
          ownerPlayerId: 'p1',
          life: 1.05
        });
      }
    } else if (charKey === 'lapis') {
      // Lapis Lazuli: Towering Cerulean Ocean Monarch Tsunami Wave
      this.projectiles.push({
        x: p.x + dir * 56,
        y: this.groundY - 82,
        vx: dir * 640,
        vy: 0,
        width: 195,
        height: 170,
        damage: baseDmg,
        type: 'ultLapisTsunami',
        color: '#0ea5e9',
        ownerPlayerId: 'p1',
        life: 1.25
      });
    } else if (charKey === 'rose') {
      // Rose Quartz: Radiant Swirling Rose Petal & Starlight Sanctuary Vortex
      this.projectiles.push({
        x: p.x,
        y: p.y - 48,
        vx: 0,
        vy: 0,
        radius: 195,
        damage: baseDmg,
        type: 'ultRoseSanctuary',
        color: '#f43f5e',
        ownerPlayerId: 'p1',
        life: 1.05,
        maxLife: 1.05
      });
    } else if (charKey === 'connie') {
      // Connie: 5 Razor-Sharp Pink-Gold Rose Sword Crescent Slash Waves
      for (let i = 0; i < 5; i++) {
        const offset = (i - 2) * 18;
        this.projectiles.push({
          x: p.x + dir * (36 + i * 26),
          y: p.y - 46 + offset,
          vx: dir * (820 + i * 35),
          vy: offset * 2.2,
          radius: 36,
          damage: Math.round(baseDmg * 0.52),
          type: 'ultConnieCrescent',
          color: '#ec4899',
          ownerPlayerId: 'p1',
          life: 0.95
        });
      }
    } else {
      // Jasper: Blazing Golden-Orange Apex Quartz Helmet Comet Drill
      this.projectiles.push({
        x: p.x + dir * 48,
        y: p.y - 48,
        vx: dir * 820,
        vy: 0,
        width: 210,
        height: 112,
        damage: baseDmg,
        type: 'ultJasperComet',
        color: '#f59e0b',
        ownerPlayerId: 'p1',
        life: 1.05
      });
    }

    if (ult.heal > 0) {
      this.healPlayerHearts(false, ult.heal);
    }

    if (this.particles) {
      const charId = charKey || p.activeChar || 'steven';
      if (this.particles.addSkillBurst) {
        this.particles.addSkillBurst(p.x + dir * 32, p.y - 50, charId, dir);
      }
      this.particles.addImpactFrame(p.x, p.y - 46, ult.color, 195);
      this.particles.addShockwaveRing(p.x, p.y - 44, 170, ult.color, 4.0, charId);
      this.particles.addHitSpark(p.x + dir * 28, p.y - 46, ult.accent, 12, dir > 0 ? 0 : Math.PI, charId);
      this.particles.addSparkle(p.x, p.y - 46, ult.accent, 14, 7.5);
      if (charKey === 'steven' || charKey === 'rose') {
        this.particles.addRosePetals(p.x, p.y - 46, 14);
      } else if (charKey === 'bismuth') {
        this.particles.addHammerQuake(p.x, this.groundY, '#f97316');
      } else if (charKey === 'garnet' || charKey === 'amethyst' || charKey === 'jasper') {
        this.particles.addExplosion(p.x + dir * 32, p.y - 44, ult.color, 10);
      } else {
        this.particles.addCollectBurst(p.x + dir * 30, p.y - 46, ult.accent);
      }
    }
    this.showCombatBadge(`${ult.shortName}!`, ult.color, 1.6);
    this.updateHUD();
    this.updateFusionHUD();
  },

  triggerFusion() {
    if (this.gameMode === 'versus') return;
    if (this.isHyperAttack || this.isFused) return;

    const is2P = (this.playerMode === '2p' && !!this.player2);
    const hasTag = !is2P && this.hasValidTagPartner();
    const partnerChar = is2P ? this.player2.activeChar : (hasTag ? this.partnerChar1P : null);
    const fusion = partnerChar ? getCanonFusion(this.player.activeChar, partnerChar) : null;

    // Solo Mode OR any 2-character team with NO canonical Fusion -> ONLY ONE Ultimate (active Gem's Solo [V] Ultimate)
    if (!fusion) {
      if (this.player.isFallen) return;
      if (this.fusionEnergy < 100 && this.gameMode !== 'practice') {
        this.audio.playSfx('hit');
        this.particles.addCalloutText(this.player.x, this.player.y - 70, `ULTIMATE ${Math.floor(this.fusionEnergy)}% / 100%`, '#f59e0b', 2);
        return;
      }
      this.executeSoloUltimate(this.player.activeChar);
      return;
    }

    if (this.player.isFallen || (is2P && this.player2.isFallen) || (!is2P && (this.reserveHeartHp1P || 0) <= 0)) {
      this.audio.playSfx('hit');
      this.particles.addCalloutText(this.player.x, this.player.y - 70, 'PARTNER IS DOWN!', '#ef4444', 2);
      return;
    }

    // 1P Quick Assist at 50%-99% Sync (only when canonical Fusion pair is active)
    if (!is2P && this.fusionEnergy >= 50 && this.fusionEnergy < 100 && this.gameMode !== 'practice') {
      this.triggerPartnerAssist();
      return;
    }

    if (this.fusionEnergy < 100 && this.gameMode !== 'practice') {
      this.audio.playSfx('hit');
      this.particles.addCalloutText(this.player.x, this.player.y - 70, `NEED ${is2P ? '100%' : '50%/100%'} SYNC (${Math.floor(this.fusionEnergy)}%)`, '#f59e0b', 2);
      return;
    }

    // Pair-specific fusion identity (Extended to match 12s Overdrive duration!)
    const power = FUSION_POWER[fusion.id] || { nuke: 1.0, duration: 12.0, heal: 1, title: 'GEM FUSION' };
    const overcharge = Math.max(0, (this.fusionEnergy || 0) - 100);
    const duration = power.duration + Math.min(2.5, overcharge * 0.08);
    this.activeFusionNukeMult = power.nuke * (1 + Math.min(0.3, overcharge * 0.008));
    this.activeFusionHeal = power.heal;
    this.hyperAttackDuration = duration;

    // ACTIVATE TAG-TEAM HYPER FUSION ATTACK (pair-tuned cinematic screen nuke!)
    if (this.audio) this.audio.duckMusic(0.70, 2.0);
    this.isFused = true;
    this.isHyperAttack = true;
    this.fusionPlayable = false;
    this.hyperAttackTimer = duration;
    this.hyperAttackFired = false;
    this.fusionTimer = duration;
    this.fusionEnergy = (this.gameMode === 'practice') ? 100 : 0;

    this.player.isFusion = true;
    this.player.fusionKey = fusion.id;
    this.player.fusionData = fusion;
    const fusedOdRemaining = Math.max(
      this.isOverdriveActive ? (this.overdriveTimer || 0) : 0,
      this.isOverdriveActiveP2 ? (this.overdriveTimerP2 || 0) : 0
    );
    if (fusedOdRemaining > 0) {
      this.player.activatePinkOverdrive(fusedOdRemaining);
      this.player.dualOverdrive = !!(this.isOverdriveActive && this.isOverdriveActiveP2);
    } else {
      this.player.dualOverdrive = false;
    }
    this.player.invulnerableTimer = duration + 0.5;
    this.player.actionType = 'skill';
    this.player.actionDuration = 1.3;
    this.player.actionTimer = 1.3;

    const targetX = (this.playerMode === '2p' && this.player2) ? (this.player.x + this.player2.x) / 2 : this.player.x;
    this.player.x = targetX;
    this.player.y = this.groundY;
    this.player.vx = 0;
    this.player.vy = 0;
    if (typeof this.triggerUltimateCutin === 'function') {
      this.triggerUltimateCutin(
        this.player,
        `${fusion.name} — ${power.title}!`,
        fusion.color || '#ec4899',
        fusion.glowColor || '#fde047'
      );
    } else {
      this.triggerCameraZoom(0.22, 0.44, targetX, this.groundY - 50);
    }
    if (this.gameMode === 'practice' && this.isOverdriveActive && typeof this.completePracticeTrial === 'function') {
      this.completePracticeTrial('surgeUlt');
    }

    if (this.playerMode === '2p' && this.player2) {
      this.player2.x = targetX;
      this.player2.y = this.groundY;
      this.player2.vx = 0;
      this.player2.vy = 0;
      this.player2.invulnerableTimer = duration + 0.5;
      this.player2.isMergedInFusion = true;
    }

    this.audio.playSfx('fusion');
    this.audio.playSfx('overdrive');
    this.audio.playSfx('stageClear');
    this.particles.addPoof(targetX, this.groundY - 45, fusion.color || '#ec4899');
    this.particles.addSparkle(targetX, this.groundY - 45, '#ffffff', 20, 9);
    this.particles.addSparkle(targetX, this.groundY - 45, fusion.glowColor || '#ffd700', 20, 9);

    this.updateFusionHUD();
    this.updateActionBar();
  },

  unfuseGems() {
    this.finishTagTeamHyperAttack();
  },

  executePlayer2FusionAction(slot) {
    if (!this.isFused || !this.player || !this.player.isFusion || !this.player.fusionData) return;
    const fid = this.player.fusionData.id;
    const coop = COOP_FUSION_MOVES[fid];
    const odP1 = !!this.isOverdriveActive;
    const odP2 = !!this.isOverdriveActiveP2;
    const dmgMult = (odP1 && odP2) ? 2.2 : ((odP2 || odP1 || this.player.isPinkOverdrive) ? 1.65 : 1.0);
    const cdScale = (odP2 || (odP1 && odP2)) ? 0.65 : 1.0;

    if (slot === 'j') {
      this.player2AttackCooldown = 0.26 * cdScale;
      this.triggerSlotAnimation('slotP2_J');
      this.player.facing = this.player.facing || 1;
      if (typeof this.player.executeAttackJ === 'function') {
        this.player.executeAttackJ(this.audio, this.particles, this.projectiles);
      }
    } else if (slot === 'k') {
      // Fixed: P2 [K] executes Fusion Special K (no longer spams Skill L!)
      this.player2SpecialCooldown = 1.05 * cdScale;
      this.triggerSlotAnimation('slotP2_K');
      if (typeof this.player.executeFusionSpecialK === 'function') {
        this.player.executeFusionSpecialK(this.audio, this.particles, this.projectiles, dmgMult);
      }
    } else if (slot === 'l') {
      // Fixed: P2 [L] executes Fusion Skill L (no longer spams the Hyper Screen Nuke!)
      this.player2SkillCooldown = 3.6 * cdScale;
      this.triggerSlotAnimation('slotP2_L');
      if (typeof this.player.executeFusionSkillL === 'function') {
        this.player.executeFusionSkillL(this.audio, this.particles, this.pickups, this.projectiles, dmgMult);
      }
    }
  },

  updateHyperAttack(dt, platforms) {
    this.hyperAttackTimer -= dt;
    this.fusionTimer = Math.max(0, this.hyperAttackTimer);

    if (this.player2) {
      this.player2.x = this.player.x;
      this.player2.y = this.player.y;
      this.player2.isMergedInFusion = true;
    }

    // Phase 2: Unleash Colossal Screen Nuke early in the fusion intro
    if (this.hyperAttackTimer <= (this.hyperAttackDuration - 0.6) && !this.hyperAttackFired) {
      this.hyperAttackFired = true;
      this.executeHyperAttackBlast(this.player.fusionData);

      // Pair-based heal: Malachite is a forced fusion and grants none
      const fusionHeal = this.activeFusionHeal || 0;
      if (fusionHeal > 0) {
        this.healPlayerHearts(false, fusionHeal);
        if (this.player2) {
          this.healPlayerHearts(true, fusionHeal);
        }
        this.updateHUD();
        this.particles.addDamageText(this.player.x, this.player.y - 120, `💖 +${fusionHeal} HEART HEALED TO BOTH GEMS! 💖`, false, '#ff4081');
      } else {
        this.particles.addDamageText(this.player.x, this.player.y - 120, '🌊 UNSTABLE FUSION: NO HEAL, PURE POWER!', false, '#2dd4bf');
      }
    }

    // Once the cinematic has had its moment, hand control back to the players while
    // the fusion is still standing: from here the pair drives ONE body with the fused
    // shared kit (J/K/L blend both partners' skills).
    // Now with extended 12s fusion, players get ~10.7+ seconds of active playable fusion!
    if (!this.fusionPlayable && this.hyperAttackTimer <= (this.hyperAttackDuration - 1.3)) {
      this.fusionPlayable = true;
      this.isHyperAttack = false;
      this.fusionTimer = Math.max(10.0, this.hyperAttackTimer);
      this.hyperAttackTimer = 0;
      this.player.actionType = null;
      this.player.actionTimer = 0;
      this.particles.addDamageText(this.player.x, this.player.y - 150, '💎 SHARED KIT UNLOCKED — PLAY AS THE FUSION!', true, '#f472b6');
      this.audio.playSfx('powerup');
      this.updateFusionHUD();
      return;
    }

    // At T <= 0: Complete Tag-Team Hyper Attack and cleanly return to heroes!
    if (this.hyperAttackTimer <= 0) {
      this.finishTagTeamHyperAttack();
      return;
    }

    this.player.invulnerableTimer = Math.max(this.player.invulnerableTimer, 0.5);
    if (this.player2) this.player2.invulnerableTimer = Math.max(this.player2.invulnerableTimer, 0.5);

    this.updateFusionHUD();
  },

  executeHyperAttackBlast(fusion) {
    if (!fusion) return;
    const fid = fusion.id;
    const odP1 = !!this.isOverdriveActive;
    const odP2 = !!this.isOverdriveActiveP2;
    const dmgMult = (odP1 && odP2) ? 2.5 : ((odP1 || odP2 || this.player.isPinkOverdrive) ? 2.0 : 1.0);
    const blastStartIndex = this.projectiles.length;

    this.audio.playSfx('overdrive');
    this.audio.playSfx('stageClear');

    if (fid === 'stevonnie') {
      this.audio.playSfx('sword');
      this.audio.playSfx('shield');
      for (const dir of [-1, 1]) {
        this.projectiles.push({
          x: this.player.x + dir * 40,
          y: this.player.y - 45,
          vx: dir * 680,
          vy: 0,
          width: 260,
          height: 160,
          damage: Math.round(300 * dmgMult),
          type: 'hyperRoseSwordWave',
          color: '#ec4899',
          life: 1.2
        });
      }
      this.particles.addRosePetals(this.player.x, this.player.y - 45, 30);
      this.particles.addDamageText(this.player.x, this.player.y - 100, '⚔️ SHIELD HOVER & ROSE SWORD WAVE! (300 DMG)', true, '#ec4899');
    } else if (fid === 'smoky') {
      this.audio.playSfx('whip');
      this.audio.playSfx('spindash');
      for (const dir of [-1, 1]) {
        this.projectiles.push({
          x: this.player.x + dir * 40,
          y: this.player.y - 50,
          vx: dir * 640,
          vy: 0,
          width: 280,
          height: 180,
          damage: Math.round(320 * dmgMult),
          type: 'hyperYoYoCyclone',
          color: '#a855f7',
          life: 1.2
        });
      }
      this.particles.addSparkle(this.player.x, this.player.y - 45, '#c084fc', 35, 10);
      this.particles.addDamageText(this.player.x, this.player.y - 100, '🌪️ SUPERSONIC YO-YO CYCLONE! (320 DMG)', true, '#a855f7');
    } else if (fid === 'rainbow2') {
      this.audio.playSfx('laser');
      this.audio.playSfx('whoosh');
      for (let i = -6; i <= 6; i++) {
        this.projectiles.push({
          x: this.player.x + i * 30,
          y: this.player.y - 50,
          vx: i * 80 + Math.sign(i || 1) * 450,
          vy: -80 + Math.abs(i) * 15,
          radius: 20,
          damage: Math.round(75 * dmgMult),
          type: 'hyperPrismaticLaser',
          color: '#38bdf8',
          life: 1.3
        });
      }
      this.particles.addDamageText(this.player.x, this.player.y - 100, '☂️ PRISMATIC PARASOL BARRAGE! (300 DMG)', true, '#38bdf8');
    } else if (fid === 'sunstone') {
      this.audio.playSfx('rocket');
      this.audio.playSfx('punch');
      for (const dir of [-1, 1]) {
        this.projectiles.push({
          x: this.player.x + dir * 45,
          y: this.player.y - 45,
          vx: dir * 660,
          vy: 0,
          radius: 40,
          damage: Math.round(340 * dmgMult),
          type: 'hyperSunGauntlet',
          color: '#f97316',
          life: 1.2
        });
      }
      this.particles.addSparkle(this.player.x, this.player.y - 45, '#fde047', 40, 10);
      this.particles.addDamageText(this.player.x, this.player.y - 100, '☀️ SOLAR CATACLYSM PUNCH! (340 DMG)', true, '#f97316');
    } else if (fid === 'sugilite') {
      this.audio.playSfx('hammer');
      for (const dir of [-1, 1]) {
        this.projectiles.push({
          x: this.player.x + dir * 40,
          y: this.groundY - 30,
          vx: dir * 600,
          vy: 0,
          width: 300,
          height: 140,
          damage: Math.round(360 * dmgMult),
          type: 'hyperSeismicFlail',
          color: '#7e22ce',
          life: 1.2
        });
      }
      this.particles.addDamageText(this.player.x, this.player.y - 100, '🟣 TITANIC WRECKING FLAIL SLAM! (360 DMG)', true, '#7e22ce');
    } else if (fid === 'sardonyx') {
      this.audio.playSfx('hammer');
      this.audio.playSfx('whoosh');
      for (const dir of [-1, 1]) {
        this.projectiles.push({
          x: this.player.x + dir * 40,
          y: this.player.y - 45,
          vx: dir * 640,
          vy: 0,
          radius: 42,
          damage: Math.round(340 * dmgMult),
          type: 'hyperWarHammerDrill',
          color: '#fb7185',
          life: 1.2
        });
      }
      this.particles.addDamageText(this.player.x, this.player.y - 100, '🔨 COLOSSAL WAR HAMMER DRILL! (340 DMG)', true, '#fb7185');
    } else if (fid === 'opal') {
      this.audio.playSfx('laser');
      for (let k = 0; k < 18; k++) {
        this.scheduleGameEvent(k * 0.045, () => {
          if (this.state !== 'playing') return;
          this.projectiles.push({
            x: 80 + Math.random() * (this.stageWidth - 160),
            y: 40,
            vx: (Math.random() - 0.5) * 60,
            vy: 680,
            radius: 16,
            damage: Math.round(75 * dmgMult),
            type: 'hyperOpalLightArrow',
            color: '#818cf8',
            ownerPlayerId: 'p1',
            life: 1.1
          });
        });
      }
      this.particles.addDamageText(this.player.x, this.player.y - 100, '🏹 CELESTIAL LIGHT ARROW RAIN! (330 DMG)', true, '#818cf8');
    } else if (fid === 'malachite') {
      this.audio.playSfx('water');
      this.audio.playSfx('hammer');
      for (const dir of [-1, 1]) {
        this.projectiles.push({
          x: this.player.x + dir * 80,
          y: this.groundY - 60,
          vx: dir * 540,
          vy: 0,
          width: 280,
          height: 180,
          damage: Math.round(350 * dmgMult),
          type: 'hyperGlacialFist',
          color: '#2dd4bf',
          life: 1.2
        });
      }
      this.particles.addDamageText(this.player.x, this.player.y - 100, '🧊 GLACIAL ICE CATACLYSM! (350 DMG)', true, '#0d9488');
    } else if (fid === 'rainbowClassic') {
      this.audio.playSfx('sword');
      this.audio.playSfx('shield');
      for (const dir of [-1, 1]) {
        this.projectiles.push({
          x: this.player.x + dir * 40,
          y: this.player.y - 45,
          vx: dir * 650,
          vy: 0,
          width: 250,
          height: 150,
          damage: Math.round(320 * dmgMult),
          type: 'hyperRoseMandala',
          color: '#f43f5e',
          life: 1.2
        });
      }
      this.particles.addRosePetals(this.player.x, this.player.y - 45, 30);
      this.particles.addDamageText(this.player.x, this.player.y - 100, '🌹 CELESTIAL ROSE MANDALA! (320 DMG)', true, '#f43f5e');
    }

    // Apply the pair's nuke multiplier to every wave spawned by this fusion
    const nukeMult = this.activeFusionNukeMult || 1.0;
    if (nukeMult !== 1.0) {
      for (let i = blastStartIndex; i < this.projectiles.length; i++) {
        const proj = this.projectiles[i];
        if (proj && typeof proj.damage === 'number') {
          proj.damage = Math.round(proj.damage * nukeMult);
        }
      }
    }
  },

  finishTagTeamHyperAttack() {
    this.isFused = false;
    this.isHyperAttack = false;
    this.fusionPlayable = false;
    this.hyperAttackTimer = 0;
    this.hyperAttackFired = false;
    this.fusionTimer = 0;

    this.player.isFusion = false;
    this.player.fusionKey = null;
    this.player.fusionData = null;
    this.player.dualOverdrive = false;
    this.player.actionType = null;
    this.player.actionTimer = 0;
    if (this.isOverdriveActive && this.overdriveTimer > 0) {
      this.player.isPinkOverdrive = true;
      this.player.pinkOverdriveTimer = this.overdriveTimer;
    } else {
      this.player.deactivatePinkOverdrive();
    }

    if (this.playerMode === '2p' && this.player2) {
      this.player2.isFusion = false;
      this.player2.fusionKey = null;
      this.player2.fusionData = null;
      this.player2.isMergedInFusion = false;
      this.player2.actionType = null;
      this.player2.actionTimer = 0;
      if (this.isOverdriveActiveP2 && this.overdriveTimerP2 > 0) {
        this.player2.isPinkOverdrive = true;
        this.player2.pinkOverdriveTimer = this.overdriveTimerP2;
      } else {
        this.player2.deactivatePinkOverdrive();
      }

      // Graceful side-by-side landing
      this.player.x = Math.max(60, this.player.x - 70);
      this.player.y = this.groundY;
      this.player.vx = 0;
      this.player2.x = Math.min(this.stageWidth - 60, this.player.x + 140);
      this.player2.y = this.groundY;
      this.player2.vx = 0;

      // Grant 8s Harmony Synergy Buff (+25% power & speed!)
      this.synergyBuffTimer = 8.0;
      this.player.hasSynergyBuff = true;
      this.player2.hasSynergyBuff = true;
      this.audio.playSfx('cookie');
      this.particles.addPoof(this.player.x, this.player.y - 30, '#ff94ba');
      this.particles.addPoof(this.player2.x, this.player2.y - 30, '#c084fc');
      this.particles.addDamageText(this.player.x, this.player.y - 70, '⚡ GEM HARMONY SYNERGY BUFF! ⚡', true, '#ffd700');
      this.particles.addDamageText(this.player2.x, this.player2.y - 70, '⚡ +25% SPEED & ATTACK! ⚡', false, '#38bdf8');
    } else {
      this.synergyBuffTimer = 8.0;
      this.player.hasSynergyBuff = true;
      this.audio.playSfx('cookie');
      this.particles.addPoof(this.player.x, this.player.y - 30, '#ff94ba');
      this.particles.addDamageText(this.player.x, this.player.y - 70, '⚡ FUSION POWER UNLEASHED! ⚡', true, '#ffd700');
    }

    this.updateHUD();
    this.updateActionBar();
    this.updateFusionHUD();
  },

  updateFusionHUD() {
    if (!this._domFusion && typeof document !== 'undefined') {
      this._domFusion = {
        container: document.getElementById('hudFusionContainer'),
        iconEl: document.getElementById('hudFusionIcon'),
        labelEl: document.getElementById('hudFusionLabel'),
        pctEl: document.getElementById('hudFusionPct'),
        fillEl: document.getElementById('hudFusionFill'),
        btnEl: document.getElementById('btnFuseHud'),
        btnText: document.getElementById('btnFuseText'),
        btnElP2: document.getElementById('btnFuseHudP2'),
        btnTextP2: document.getElementById('btnFuseTextP2'),
        touchFuse: document.getElementById('touchFuse'),
        touchLbl: document.getElementById('touchLblFuse'),
        slotV: document.getElementById('slotV'),
        cdV: document.getElementById('cdV'),
        cdTimerV: document.getElementById('cdTimerV'),
        slotP2_V: document.getElementById('slotP2_V'),
        cdP2_V: document.getElementById('cdP2_V'),
        cdTimerP2_V: document.getElementById('cdTimerP2_V')
      };
    }
    const d = this._domFusion || {};
    const container = d.container;
    const iconEl = d.iconEl;
    const labelEl = d.labelEl;
    const pctEl = d.pctEl;
    const fillEl = d.fillEl;
    const btnEl = d.btnEl;
    const btnText = d.btnText;
    const btnElP2 = d.btnElP2;
    const btnTextP2 = d.btnTextP2;
    const touchFuse = d.touchFuse;
    const touchLbl = d.touchLbl;

    // Hide Sync/Ultimate HUD only in 1v1 Versus mode
    const is2P = (this.playerMode === '2p' && !!this.player2);
    const hasTag = !is2P && this.hasValidTagPartner();
    const isSoloMode = !is2P && !hasTag;
    const partnerChar = is2P ? this.player2.activeChar : (hasTag ? this.partnerChar1P : null);

    if (this.gameMode === 'versus') {
      if (container) container.style.display = 'none';
      if (btnEl) btnEl.style.display = 'none';
      if (btnElP2) btnElP2.style.display = 'none';
      if (touchFuse) touchFuse.style.display = 'none';
      if (d.slotV) d.slotV.style.display = 'none';
      if (d.slotP2_V) d.slotP2_V.style.display = 'none';
      this.isFused = false;
      this.isHyperAttack = false;
      if (this.player && this.player.isFusion) {
        this.player.isFusion = false;
        this.player.fusionKey = null;
        this.player.fusionData = null;
        this.player.isMergedInFusion = false;
        this.player.switchCharacter(this.selectedCharP1);
      }
      return;
    }

    const fusion = partnerChar ? getCanonFusion(this.player.activeChar, partnerChar) : null;
    const hasCanonicalFusion = !!fusion;
    const useSingleSoloUlt = isSoloMode || !hasCanonicalFusion;
    const soloUlt = (typeof SOLO_ULTIMATES !== 'undefined' && this.player) ? SOLO_ULTIMATES[this.player.activeChar] : null;

    if (container) container.style.display = 'flex';
    if (btnEl) btnEl.style.display = 'inline-flex';
    // Only show P2's Fusion Ultimate button when 2P pair actually has a canonical Fusion
    if (btnElP2) btnElP2.style.display = (is2P && hasCanonicalFusion) ? 'inline-flex' : 'none';
    if (touchFuse) touchFuse.style.display = this.isRealMobile ? 'flex' : 'none';
    if (d.slotV) d.slotV.style.display = 'flex';
    if (d.slotP2_V) d.slotP2_V.style.display = (is2P && hasCanonicalFusion) ? 'flex' : 'none';

    const syncUltSlot = (slotEl, cdEl, timerEl, deg, timerText, isReadyState, isOnCd) => {
      if (!slotEl) return;
      if (cdEl) cdEl.style.setProperty('--cd-deg', `${deg.toFixed(1)}deg`);
      if (timerEl && timerEl.textContent !== timerText) timerEl.textContent = timerText;
      slotEl.classList.toggle('ult-ready', !!isReadyState);
      slotEl.classList.toggle('on-cooldown', !!isOnCd);
    };

    if (this.isHyperAttack || this.isFused) {
      if (container) container.style.display = 'flex';
      const timerVal = this.isHyperAttack
        ? Math.max(0, this.hyperAttackTimer || 0)
        : Math.max(0, this.fusionTimer || 0);
      const remainingPct = Math.max(0, (timerVal / (this.hyperAttackDuration || 12.0)) * 100);
      if (fillEl) {
        fillEl.style.width = `${remainingPct}%`;
        fillEl.style.background = 'linear-gradient(90deg, #ec4899, #a855f7, #38bdf8, #fbbf24)';
      }
      if (iconEl) iconEl.textContent = this.player.fusionData?.icon || '💎';
      if (labelEl) labelEl.textContent = `HYPER: ${this.player.fusionData?.name || 'FUSION'}`.toUpperCase();
      if (pctEl) pctEl.textContent = `${Math.ceil(timerVal)}s`;

      if (btnEl) {
        btnEl.className = 'btn-fuse-hud fused';
        if (btnText) btnText.textContent = `HYPER FUSION! (${Math.ceil(timerVal)}s)`;
      }
      if (btnElP2 && is2P && hasCanonicalFusion) {
        btnElP2.className = 'btn-fuse-hud fused';
        if (btnTextP2) btnTextP2.textContent = `HYPER FUSION! (${Math.ceil(timerVal)}s)`;
      }
      if (touchFuse) {
        touchFuse.classList.add('ready');
        if (touchLbl) touchLbl.textContent = 'HYPER!';
      }
      const elapsedDeg = Math.min(360, Math.max(0, (1 - remainingPct / 100) * 360));
      const secTxt = `${Math.ceil(timerVal)}s`;
      syncUltSlot(d.slotV, d.cdV, d.cdTimerV, elapsedDeg, secTxt, true, false);
      if (is2P && hasCanonicalFusion) {
        syncUltSlot(d.slotP2_V, d.cdP2_V, d.cdTimerP2_V, elapsedDeg, secTxt, true, false);
      }
    } else {
      const isReady = this.fusionEnergy >= 100 || this.gameMode === 'practice';
      const isAssistReady = hasTag && hasCanonicalFusion && this.fusionEnergy >= 50 && !isReady;
      const displayPct = Math.min(100, Math.floor(this.fusionEnergy));

      if (fillEl) {
        fillEl.style.width = `${isReady ? 100 : displayPct}%`;
        if (useSingleSoloUlt && soloUlt) {
          fillEl.style.background = isReady
            ? `linear-gradient(90deg, ${soloUlt.color}, ${soloUlt.accent})`
            : soloUlt.color;
        } else {
          fillEl.style.background = isReady
            ? 'linear-gradient(90deg, #f472b6, #facc15)'
            : isAssistReady
              ? '#38bdf8'
              : '#a855f7';
        }
      }
      if (iconEl) iconEl.textContent = useSingleSoloUlt ? '★' : (fusion.icon || '💎');
      if (labelEl) {
        if (useSingleSoloUlt) {
          labelEl.textContent = soloUlt ? soloUlt.shortName : 'ULTIMATE';
        } else {
          labelEl.textContent = `SYNC: ${fusion.name.toUpperCase()}`;
        }
      }
      if (pctEl) {
        pctEl.textContent = isReady ? 'READY' : `${displayPct}%`;
      }

      let btnLabel;
      if (useSingleSoloUlt) {
        btnLabel = isReady ? 'ULTIMATE! [V]' : `ULT [V] ${displayPct}%`;
      } else if (isReady) {
        btnLabel = 'FUSE! [V]';
      } else if (isAssistReady) {
        btnLabel = 'ASSIST! [V]';
      } else {
        btnLabel = `FUSE ${displayPct}%`;
      }

      if (btnEl) {
        btnEl.className = `btn-fuse-hud ${(isReady || isAssistReady) ? 'ready' : 'disabled'}`;
        if (btnText) btnText.textContent = btnLabel;
        btnEl.title = useSingleSoloUlt
          ? (isReady ? `Press [V] to unleash ${soloUlt ? soloUlt.name : 'Ultimate'}!` : 'Build Ultimate meter by landing combos & collecting gems.')
          : (isReady
            ? `Fuse into ${fusion.name}!`
            : (isAssistReady ? 'Press [V] for Quick Partner Assist (50% Sync), or save to 100%!' : 'Build Sync by landing combos & collecting gems.'));
      }
      if (btnElP2 && is2P && hasCanonicalFusion) {
        btnElP2.className = `btn-fuse-hud ${isReady ? 'ready' : 'disabled'}`;
        if (btnTextP2) btnTextP2.textContent = isReady ? 'FUSE! [V]' : `SYNC ${displayPct}%`;
      }
      if (touchFuse) {
        if (isReady || isAssistReady) touchFuse.classList.add('ready');
        else touchFuse.classList.remove('ready');
        if (touchLbl) touchLbl.textContent = isReady ? (useSingleSoloUlt ? 'ULT!' : 'FUSE!') : (isAssistReady ? 'ASSIST!' : `${displayPct}%`);
      }

      const chargeDeg = isReady ? 0 : Math.min(360, Math.max(0, ((100 - displayPct) / 100) * 360));
      const pctLabel = isReady ? '' : `${displayPct}%`;
      syncUltSlot(d.slotV, d.cdV, d.cdTimerV, chargeDeg, pctLabel, isReady || isAssistReady, !isReady && !isAssistReady);
      if (is2P && hasCanonicalFusion) {
        syncUltSlot(d.slotP2_V, d.cdP2_V, d.cdTimerP2_V, chargeDeg, pctLabel, isReady, !isReady);
      }
    }
  }
});
