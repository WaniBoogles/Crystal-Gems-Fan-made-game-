// PlayerHero — Procedural Fusion Character Renderers & Fusion Attack VFX
Object.assign(PlayerHero.prototype, {
  drawFusionHero(ctx) {
    const fusion = this.fusionData;
    if (!fusion) return;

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
      const combo = this.attackCombo || 0;
      if (this.actionType === 'punch') {
        if (combo === 0) {
          actionLunge = strike * 26;
          actionLiftY = -posStrike * 4;
          actionTorsoTilt = strike * 0.15;
          actionScaleX = 1 + posStrike * 0.06;
          actionScaleY = 1 - posStrike * 0.04;
        } else if (combo === 1) {
          actionLunge = strike * 24;
          actionLiftY = posStrike * 5;
          actionTorsoTilt = -strike * 0.16;
          actionScaleX = 1 + posStrike * 0.06;
        } else if (combo === 2) {
          actionLunge = strike * 26;
          actionLiftY = -posStrike * 14;
          actionTorsoTilt = -posStrike * 0.14;
          actionScaleY = 1 + posStrike * 0.06;
        } else {
          actionLunge = strike * 34;
          if (animP < 0.38) {
            const leap = Math.sin((animP / 0.38) * (Math.PI / 2));
            actionLiftY = -20 * leap;
            actionTorsoTilt = -0.20 * leap;
            actionScaleY = 1 + 0.07 * leap;
          } else {
            const slam = Math.sin(((animP - 0.38) / 0.62) * Math.PI);
            actionLiftY = 10 * slam;
            actionTorsoTilt = 0.24 * slam;
            actionScaleX = 1 + 0.08 * slam;
            actionScaleY = 1 - 0.06 * slam;
          }
        }
      } else if (this.actionType === 'throw') {
        // Distinct per-fusion K Special body kinematics!
        if (fusion.id === 'opal') {
          actionLunge = -16 * posStrike; actionLiftY = -posStrike * 10; actionTorsoTilt = -posStrike * 0.12;
        } else if (fusion.id === 'stevonnie') {
          actionLunge = 32 * posStrike; actionLiftY = -Math.sin(animP * Math.PI) * 24; actionTorsoTilt = 0.24 * posStrike;
        } else if (fusion.id === 'sardonyx') {
          actionLunge = 34 * posStrike; actionTorsoTilt = 0.22 * posStrike; actionScaleX = 1 + posStrike * 0.12; actionScaleY = 1 - posStrike * 0.06;
        } else if (fusion.id === 'rainbow2') {
          actionLunge = 18 * posStrike; actionLiftY = -Math.sin(animP * Math.PI) * 28; actionTorsoTilt = -0.14 * posStrike;
        } else if (fusion.id === 'malachite' || fusion.id === 'sugilite') {
          actionLunge = 28 * strike; actionLiftY = posStrike * 6; actionTorsoTilt = 0.22 * strike; actionScaleX = 1 + posStrike * 0.08;
        } else {
          actionLunge = 24 * strike; actionTorsoTilt = strike * 0.16; actionScaleX = 1 + posStrike * 0.06; actionScaleY = 1 - posStrike * 0.04;
        }
      } else if (this.actionType === 'skill') {
        // Distinct per-fusion L Skill & Hyper choreography!
        const pulse = Math.sin(animP * Math.PI);
        if (fusion.id === 'sunstone' || fusion.id === 'sugilite') {
          // Soaring meteor leap -> crushing ground slam!
          if (animP < 0.42) {
            const p = animP / 0.42;
            actionLiftY = -36 * Math.sin(p * Math.PI * 0.5);
            actionTorsoTilt = -0.18 * p;
            actionScaleY = 1 + 0.10 * p;
          } else {
            const p = (animP - 0.42) / 0.58;
            const sm = Math.sin(p * Math.PI);
            actionLiftY = 10 * sm;
            actionTorsoTilt = 0.26 * sm;
            actionScaleX = 1 + 0.12 * sm;
            actionScaleY = 1 - 0.08 * sm;
          }
        } else if (fusion.id === 'opal') {
          // Serene levitating sky-aim volley!
          actionLiftY = -pulse * 26; actionTorsoTilt = -pulse * 0.22; actionScaleY = 1 + pulse * 0.08;
        } else if (fusion.id === 'sardonyx' || fusion.id === 'rainbowClassic') {
          // Theatrical pirouette-spotlight lift!
          actionLiftY = -pulse * 24;
          actionScaleX = 1 - Math.abs(Math.sin(animP * Math.PI * 2)) * 0.28;
          actionScaleY = 1 + pulse * 0.09;
        } else if (fusion.id === 'smoky') {
          // Whirlwind yo-yo cyclone torque!
          actionLiftY = -pulse * 14;
          actionTorsoTilt = Math.sin(animP * Math.PI * 4) * 0.18;
          actionScaleX = 1 + pulse * 0.08;
        } else if (fusion.id === 'rainbow2') {
          // Buoyant umbrella-cannon aerial hover + graceful recoil!
          actionLiftY = -pulse * 26;
          actionTorsoTilt = -pulse * 0.16 + Math.sin(animP * Math.PI * 2) * 0.08;
          actionScaleX = 1 - pulse * 0.05;
          actionScaleY = 1 + pulse * 0.09;
        } else if (fusion.id === 'malachite') {
          // Surging hydro-tremor tidal heave!
          actionLiftY = animP < 0.36 ? (-pulse * 18) : (pulse * 6);
          actionTorsoTilt = animP < 0.36 ? (-0.18 * pulse) : (0.24 * pulse);
          actionScaleX = 1 + pulse * 0.10;
          actionScaleY = 1 - (animP < 0.36 ? -0.06 : 0.07) * pulse;
        } else {
          actionLiftY = -pulse * 20; actionTorsoTilt = -pulse * 0.14; actionScaleX = 1 - pulse * 0.04; actionScaleY = 1 + pulse * 0.08;
        }
      }
    }

    const motion = this.getCharacterMotionState();
    const uSq = this.getUnleashIdleSquash();
    const dynPose = this.getDynamicPoseTransforms();
    const bob = motion.bob + actionLiftY;
    const scale = fusion.scale || 1.45;
    const fid = fusion.id;
    const useFusionSprite = !!getHeroSpriteSheetImg(fid);
    const fusionDrawH = HERO_SPRITE_HEIGHTS[fid] || 110;

    // 0. Fusion Dodge / Sprint / Overdrive Tinted Silhouette Afterimages (zero shadowBlur)
    if (this.afterimages && this.afterimages.length > 0) {
      const fTheme = FUSION_AFTERIMAGE_THEMES[fid] || { fill: fusion.color || '#f472b6', stroke: '#ffffff' };
      const fillCol = this.dualOverdrive ? 'rgba(253, 224, 71, 0.42)' : fTheme.fill;
      const strokeCol = this.dualOverdrive ? '#ffffff' : fTheme.stroke;
      for (const img of this.afterimages) {
        const lifeFrac = Math.max(0, img.life / Math.max(0.01, img.maxLife));
        ctx.save();
        ctx.translate(img.x, img.y);
        ctx.scale(img.facing * scale, scale);
        if (img.tilt) ctx.rotate(img.tilt);
        ctx.globalAlpha = lifeFrac * (img.isDodge ? 0.48 : (img.isSprint ? 0.34 : 0.42));
        this.drawFusionSilhouette(ctx, fid, fillCol, strokeCol);
        ctx.restore();
      }
    }

    ctx.save();
    if (useFusionSprite) {
      // Single clean, un-fought transform stack for ALL 9 HD Fusion sprites (including Rainbow Quartz 2.0)
      ctx.translate(this.x, this.y);
      ctx.scale(this.facing * scale, scale);
    } else {
      ctx.translate(this.x + (actionLunge + dynPose.lunge) * this.facing, this.y + motion.hoverY + dynPose.liftY);
      ctx.scale(
        this.facing * scale * actionScaleX * dynPose.sx * motion.breathScaleX * uSq.sx,
        scale * actionScaleY * dynPose.sy * motion.breathScaleY * uSq.sy
      );
      ctx.rotate(actionTorsoTilt + motion.torsoTilt + dynPose.tilt);
    }
    if (dynPose.spinAngle) {
      // Curved acrobatic 360° front-flip glow ribbon trailing cleanly behind forward spin for all 9 Fusions
      const spinP = this.airSpinDuration > 0 ? Math.max(0, Math.min(1, 1 - (this.airSpinTimer / this.airSpinDuration))) : 0;
      const flipAlpha = Math.sin(spinP * Math.PI);
      const pivotY = useFusionSprite ? (-fusionDrawH * 0.45) : -48;
      if (flipAlpha > 0.05) {
        const flipCol = fusion.glowColor || fusion.color || '#fde047';
        ctx.save();
        ctx.globalAlpha = flipAlpha * 0.72;
        ctx.strokeStyle = flipCol;
        ctx.lineWidth = 5.5 * flipAlpha + 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, pivotY, Math.abs(pivotY) * 0.92, dynPose.spinAngle - 1.5, dynPose.spinAngle + 0.3);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, pivotY, Math.abs(pivotY) * 0.96, dynPose.spinAngle - 1.1, dynPose.spinAngle + 0.1);
        ctx.stroke();
        ctx.restore();
      }
      const tuck = Math.sin(spinP * Math.PI);
      ctx.translate(0, pivotY);
      ctx.rotate(dynPose.spinAngle);
      ctx.scale(1 - tuck * 0.10, 1 - tuck * 0.12);
      ctx.translate(0, -pivotY);
    }
    if (this.isCrouching) {
      ctx.scale(1.06, 0.80);
    }

    // Sprint Speed-Lines & Ground Speed-Dust Puffs behind running/sprinting Canon Fusions!
    if (!useFusionSprite && this.isGrounded && Math.abs(this.vx || 0) > 110 && !this.isAttacking && !(this.ultimateAnimTimer > 0) && !(this.overdriveAnimTimer > 0)) {
      const fSpeed = Math.abs(this.vx || 0);
      const dustInt = Math.min(1, (fSpeed - 100) / 210);
      const puffP = ((this.walkAnim || 0) / Math.PI) % 1;
      ctx.save();
      for (let d = 0; d < 3; d++) {
        const dp = (puffP + d * 0.33) % 1;
        const dAlpha = Math.sin(dp * Math.PI) * 0.42 * dustInt;
        if (dAlpha <= 0.03) continue;
        const dxP = -12 - dp * (22 + (this.isSprinting ? 14 : 0)) - d * 5;
        const dyP = -3 - dp * (7 + d * 2.5);
        ctx.globalAlpha = dAlpha;
        ctx.fillStyle = d === 0 ? '#f8fafc' : '#e2e8f0';
        ctx.beginPath();
        ctx.ellipse(dxP, dyP, 5 + dp * 6.5, 2.8 + dp * 3.2, -0.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    if (this.isSprinting) {
      ctx.save();
      const sPulse = Math.sin((this.animTime || 0) * 26);
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
      ctx.lineCap = 'round';
      for (let sl = 0; sl < 5; sl++) {
        const ly = -16 - sl * 16 + (sl % 2 === 0 ? sPulse * 2 : -sPulse * 2);
        const len = 26 + (sl % 3) * 14;
        ctx.lineWidth = sl === 2 ? 2.4 : 1.6;
        ctx.beginPath();
        ctx.moveTo(-22 - sl * 5, ly);
        ctx.lineTo(-22 - sl * 5 - len, ly);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 1. Luminous Grand Rainbow / Prism Fusion Aura + Parry Flash + Plunge/Fast-Fall Streak + Zero-Alloc Cel Rim Halo
    this.drawFusionAura(ctx, fusion, bob);
    this.drawParryAura(ctx, bob, 44);
    this.drawPlungeStreak(ctx, bob, fusion.color || '#f59e0b');
    if (!useFusionSprite && (this.ultimateAnimTimer || 0) > 0) {
      this.drawUltimateAnimFX(ctx, fid, 108, 'back');
    } else if (!useFusionSprite && (this.overdriveAnimTimer || 0) > 0) {
      this.drawOverdriveAnimFX(ctx, fid, 108, 'back');
    }
    if (!useFusionSprite && !this.isGrounded && (this.isFastFalling || (this.vy || 0) > 260) && !this.isPlunging) {
      this.drawFastFallStreaks(ctx, 104, fusion.glowColor || fusion.color || '#bae6fd');
    }
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = fusion.glowColor || fusion.color || '#f472b6';
    ctx.beginPath();
    ctx.arc(0, -50 + bob, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. 2D Cartoon Sprite Sheet (if available for this Fusion) or High-Fidelity Procedural Vector Fusion
    const renderedFusionSprite = this.drawSpriteHero(ctx, bob, animP, fid);
    if (renderedFusionSprite) {
      // Rendered with crisp 2D cel-shaded fusion sprite sheet + fusion skill FX!
    } else if (fid === 'stevonnie') {
      this.drawStevonnie(ctx, bob, animP, this.actionType);
    } else if (fid === 'smoky') {
      this.drawSmokyQuartz(ctx, bob, animP, this.actionType);
    } else if (fid === 'rainbow2') {
      this.drawRainbowQuartz2(ctx, bob, animP, this.actionType);
    } else if (fid === 'sunstone') {
      this.drawSunstone(ctx, bob, animP, this.actionType);
    } else if (fid === 'sugilite') {
      this.drawSugilite(ctx, bob, animP, this.actionType);
    } else if (fid === 'sardonyx') {
      this.drawSardonyx(ctx, bob, animP, this.actionType);
    } else if (fid === 'opal') {
      this.drawOpal(ctx, bob, animP, this.actionType);
    } else if (fid === 'malachite') {
      this.drawMalachite(ctx, bob, animP, this.actionType);
    } else if (fid === 'rainbowClassic') {
      this.drawRainbowQuartzClassic(ctx, bob, animP, this.actionType);
    }

    // Crisp 2-tone cel rim highlight + Per-Fusion Animated Signature Polish (vector fusions only so HD faces stay crisp!)
    if (!renderedFusionSprite) {
      this.drawCelRimHighlight(ctx, -50 + bob, 24, 40, fusion.glowColor ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.20)');
      this.drawFusionSignatureFlourish(ctx, fid, bob, animP);
    }

    // Fusion Energy Guard Barrier & Guard-Crush warning ring (zero shadowBlur!)
    if (this.isShielding) {
      const gRatio = Math.max(0, Math.min(1, (this.guardMeter || 0) / Math.max(1, this.guardMax || 100)));
      const gCol = gRatio > 0.4 ? (fusion.glowColor || fusion.color || '#38bdf8') : (gRatio > 0.2 ? '#f59e0b' : '#ef4444');
      const gPulse = 1 + Math.sin((this.animTime || 0) * 5.2) * 0.025;
      const bracePop = Math.sin(Math.min(1, (this.shieldEnterTimer || 0) / 0.14) * Math.PI) * 0.08;
      const r = ((renderedFusionSprite ? fusionDrawH * 0.44 : 46) + gRatio * 10) * (gPulse + bracePop);
      const guardCy = renderedFusionSprite ? (-fusionDrawH * 0.46) : -50;
      ctx.save();
      ctx.globalAlpha = 0.16 + bracePop * 0.55;
      ctx.fillStyle = gCol;
      ctx.beginPath();
      ctx.arc(0, guardCy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.88;
      ctx.strokeStyle = gCol;
      ctx.lineWidth = 2.8;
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
    } else if (this.guardBrokenTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.ellipse(0, renderedFusionSprite ? (-fusionDrawH * 0.90) : -98, 22, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 3. Dynamic Attack Slashes & Impact Visuals for Procedural Fusions (HD sprite fusions use drawSpriteSkillFX)
    if (this.isAttacking && !renderedFusionSprite) {
      this.drawFusionAttackVisuals(ctx, bob, fusion, animP);
    }
    if (!renderedFusionSprite && (this.ultimateAnimTimer || 0) > 0) {
      this.drawUltimateAnimFX(ctx, fid, 108, 'front');
    } else if (!renderedFusionSprite && (this.overdriveAnimTimer || 0) > 0) {
      this.drawOverdriveAnimFX(ctx, fid, 108, 'front');
    }

    ctx.restore();
  },

  drawFusionAura(ctx, fusion, bob) {
    const t = (typeof performance !== 'undefined' && performance.now) ? performance.now() / 1000 : Date.now() / 1000;
    const pulse = 1 + Math.sin(t * 5) * 0.15;
    const isOd = !!this.isPinkOverdrive;
    const isDual = !!this.dualOverdrive;

    ctx.save();
    // Overdrive Prismatic Back-Flame & Halo when Overdrive is active on the Fusion
    if (isOd) {
      const odCol = isDual ? '#fde047' : (fusion.color || '#f472b6');
      const odGlow = isDual ? '#f472b6' : (fusion.glowColor || '#ffffff');
      const flameH = 98 + Math.sin(t * 14) * 10;
      const flameW = (isDual ? 44 : 36) + Math.cos(t * 11) * 4;
      ctx.save();
      ctx.globalAlpha = isDual ? 0.34 : 0.25;
      ctx.fillStyle = odCol;
      ctx.beginPath();
      ctx.moveTo(-flameW, 0);
      ctx.quadraticCurveTo(-flameW * 1.15, -flameH * 0.55, 0, -flameH + bob);
      ctx.quadraticCurveTo(flameW * 1.15, -flameH * 0.55, flameW, 0);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = odGlow;
      ctx.beginPath();
      ctx.moveTo(-flameW * 0.68, 0);
      ctx.quadraticCurveTo(-flameW * 0.8, -flameH * 0.45, 0, -flameH * 0.84 + bob);
      ctx.quadraticCurveTo(flameW * 0.8, -flameH * 0.45, flameW * 0.68, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Rotating 4-point cel overdrive star crests around torso
      this.drawCelStarBurst(ctx, 0, -52 + bob, isDual ? 34 : 26, odCol, '#ffffff', isDual ? 6 : 4, t * 2.4);
    }

    // Glowing prismatic base ring
    ctx.beginPath();
    ctx.ellipse(0, 0, (isOd ? 46 : 38) * pulse, (isOd ? 14 : 12) * pulse, 0, 0, Math.PI * 2);
    ctx.fillStyle = isOd ? 'rgba(255, 235, 130, 0.24)' : 'rgba(255, 255, 255, 0.18)';
    ctx.fill();
    ctx.strokeStyle = isOd ? (isDual ? '#fde047' : '#ff66b2') : (fusion.glowColor || '#ffffff');
    ctx.lineWidth = isOd ? 3 : 2.2;
    ctx.stroke();

    // Floating starlight motes orbiting the fusion
    const count = isOd ? (isDual ? 8 : 6) : 4;
    for (let i = 0; i < count; i++) {
      const angle = t * (isOd ? 4.8 : 3) + (i * (Math.PI * 2 / count));
      const orbX = Math.cos(angle) * (isOd ? 38 : 32);
      const orbY = -45 + Math.sin(angle) * (isOd ? 22 : 18) + bob;
      ctx.fillStyle = (i % 2 === 0) ? (isDual ? '#fde047' : (fusion.color || '#ec4899')) : '#ffffff';
      ctx.beginPath();
      ctx.arc(orbX, orbY, isOd ? 3.5 : 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },

  // --- 1. STEVONNIE (Steven + Connie) ---
  drawStevonnie(ctx, bob, animP, actionType) {
    const legs = this.getLegKinematics(animP, actionType);
    const hair = this.getHairSway(animP, actionType);
    const strike = (actionType === 'punch' || actionType === 'throw' || actionType === 'skill') ? this.getStrikeCurve(animP) : 0;
    const isShieldStance = (actionType === 'shield');

    // 1. BACK LAYER: Lush billowing dark-espresso waves with two-tone cel sheen
    const swX = hair.swayX * 0.9;
    const swY = hair.swayY * 0.55;
    ctx.fillStyle = '#1c1216';
    ctx.beginPath();
    ctx.moveTo(4, -90 + bob);
    ctx.bezierCurveTo(-15, -94 + bob, -28 + swX * 0.45, -75 + bob, -23 + swX * 0.75, -56 + bob + swY * 0.5);
    ctx.bezierCurveTo(-31 + swX, -41 + bob + swY, -19 + swX * 1.1, -24 + bob + swY, -25 + swX * 1.2, -13 + bob + swY);
    ctx.bezierCurveTo(-12 + swX * 0.9, -12 + bob, -3 + swX * 0.5, -24 + bob, 6, -42 + bob);
    ctx.lineTo(10, -76 + bob);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#3b242c';
    ctx.beginPath();
    ctx.moveTo(-8, -86 + bob);
    ctx.bezierCurveTo(-20 + swX * 0.3, -72 + bob, -15 + swX * 0.65, -52 + bob, -20 + swX * 0.95, -28 + bob + swY);
    ctx.bezierCurveTo(-14 + swX * 0.8, -32 + bob + swY, -10 + swX * 0.5, -54 + bob, -4, -76 + bob);
    ctx.closePath();
    ctx.fill();

    // 2. Sculpted Honey-Tan Barefoot Legs & Rolled Blue Denim Shorts (matches Stevonnie.png!)
    const drawStevonnieLeg = (lx, ly, rot, darken) => {
      ctx.save();
      ctx.translate(lx, -29 + bob + ly);
      ctx.rotate(rot);
      const jeanCol = darken ? '#1e40af' : '#2563eb';
      const jeanShade = darken ? '#172554' : '#1d4ed8';
      this.drawCelTaperedLimb(ctx, 0, 0, 0, 10.5, 6.0, 5.2, jeanCol, jeanShade, 1);
      // Rolled light-denim cuff
      ctx.fillStyle = darken ? '#3b82f6' : '#60a5fa';
      ctx.beginPath();
      ctx.ellipse(0, 11, 5.6, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
      // Bare warm-honey calf + barefoot contoured toes!
      this.drawCelTaperedLimb(ctx, 0, 12.5, 0, 26, 4.1, 3.3, darken ? '#c28358' : '#d4976a', '#a16640', 1);
      ctx.fillStyle = darken ? '#c28358' : '#d4976a';
      ctx.strokeStyle = '#7c4a2a';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-3.2, 25);
      ctx.quadraticCurveTo(3.5, 24.5, 7.2, 27.2);
      ctx.quadraticCurveTo(7.5, 29.5, -2.5, 29.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };
    drawStevonnieLeg(-6.5 + legs.backX, legs.backY, legs.backRot, true);
    drawStevonnieLeg(7 + legs.frontX, legs.frontY, legs.frontRot, false);

    // 3. Rear Arm + Pink Glow Bracelet + Rose's Crystalline Shield
    const m = this.getCharacterMotionState();
    const poise = Math.max(0, strike) * 9 + m.armSwingB * 10;
    if (isShieldStance) {
      this.drawArticulatedArm(ctx, -11, -56 + bob, -2, -52 + bob, 13, -47 + bob, '#e11d48', '#d4976a', 6.5, 5.2, '#d4976a', 4.2);
      ctx.save();
      ctx.translate(15, -47 + bob);
      const sg = ctx.createRadialGradient(-5, -5, 2, 0, 0, 22);
      sg.addColorStop(0, 'rgba(255, 228, 236, 0.96)');
      sg.addColorStop(0.45, 'rgba(244, 63, 94, 0.92)');
      sg.addColorStop(1, 'rgba(190, 24, 93, 0.94)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.8;
      ctx.stroke();
      // Rose thorn spiral filigree on shield
      ctx.strokeStyle = '#fda4af';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0.1, Math.PI * 1.55);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      this.drawMiniStar(ctx, 0, 0, 8.5);
      ctx.restore();
    } else {
      const shHx = -24 - poise;
      const shHy = -49 + bob + m.armSwingB * 6;
      this.drawArticulatedArm(ctx, -11, -56 + bob, -18 - poise * 0.5, -56 + bob + m.armSwingB * 4, shHx, shHy, '#e11d48', '#d4976a', 6.5, 5.2, '#d4976a', 4.0);
      // Pink glow bracelet
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.ellipse(shHx + 3, shHy - 1, 3.2, 2.2, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(shHx, shHy);
      const sg2 = ctx.createRadialGradient(-4, -4, 2, 0, 0, 16.5);
      sg2.addColorStop(0, 'rgba(255, 228, 236, 0.95)');
      sg2.addColorStop(0.5, 'rgba(255, 96, 151, 0.92)');
      sg2.addColorStop(1, 'rgba(219, 39, 119, 0.92)');
      ctx.fillStyle = sg2;
      ctx.beginPath();
      ctx.arc(0, 0, 16.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.strokeStyle = '#be185d';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 9.5, 0.2, Math.PI * 1.65);
      ctx.stroke();
      ctx.fillStyle = '#fbcfe8';
      this.drawMiniStar(ctx, 0, 0, 4.8);
      ctx.restore();
    }

    // 4. Contoured Cropped Salmon-Red Star Tee + Exposed Midriff + Navel Gem (ZERO detached box!)
    ctx.fillStyle = '#d4976a';
    ctx.beginPath();
    ctx.moveTo(-10.5, -35 + bob);
    ctx.lineTo(11, -35 + bob);
    ctx.quadraticCurveTo(12, -28 + bob, 9.5, -26 + bob);
    ctx.lineTo(-9.5, -26 + bob);
    ctx.quadraticCurveTo(-12, -28 + bob, -10.5, -35 + bob);
    ctx.closePath();
    ctx.fill();

    // Sculpted waist-to-shoulder torso with crisp cel-ink contour!
    ctx.fillStyle = '#f43f5e';
    ctx.strokeStyle = '#3b0a1a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-13.5, -60 + bob);
    ctx.quadraticCurveTo(0, -63 + bob, 14.5, -60 + bob);
    ctx.quadraticCurveTo(13, -46 + bob, 11.5, -34 + bob);
    ctx.quadraticCurveTo(0, -32.5 + bob, -11.5, -34 + bob);
    ctx.quadraticCurveTo(-13, -46 + bob, -13.5, -60 + bob);
    ctx.closePath();
    ctx.fill();
    // Hard-edged back cel shadow on shirt (aligned properly with bob!)
    ctx.fillStyle = '#be123c';
    ctx.beginPath();
    ctx.moveTo(-13.5, -60 + bob);
    ctx.lineTo(-4, -61 + bob);
    ctx.quadraticCurveTo(-6, -47 + bob, -5, -33.5 + bob);
    ctx.lineTo(-11.5, -34 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-13.5, -60 + bob);
    ctx.quadraticCurveTo(0, -63 + bob, 14.5, -60 + bob);
    ctx.quadraticCurveTo(13, -46 + bob, 11.5, -34 + bob);
    ctx.quadraticCurveTo(0, -32.5 + bob, -11.5, -34 + bob);
    ctx.quadraticCurveTo(-13, -46 + bob, -13.5, -60 + bob);
    ctx.closePath();
    ctx.stroke();

    // Crisp Star + Rose Quartz Navel Gem
    ctx.fillStyle = '#ffd166';
    this.drawMiniStar(ctx, 2.5, -47.5 + bob, 8.2);
    ctx.fillStyle = '#fda4af';
    this.drawMiniStar(ctx, 1.8, -30.5 + bob, 4.1);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(1.2, -31.5 + bob, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // 5. Sculpted Neck & Lineless Cel Face (`Character style.mp4` proportions!)
    this.drawCelTaperedLimb(ctx, -0.5, -59 + bob, 0.5, -67 + bob, 4.3, 3.8, '#d4976a', '#b6784e', 1);
    this.drawCelFace(ctx, {
      cx: 0.5, cy: -76 + bob, rx: 12.2, ry: 12.8,
      skin: '#d4976a', shadow: '#b6784e',
      eyeY: -76.5 + bob, eyeXBack: -2.2, eyeXFront: 6.4, eyeW: 2.7, eyeH: 3.3,
      irisCol: '#1f1418', browCol: '#1c1216',
      noseStyle: 'button', noseX: 4.2, noseY: -73 + bob,
      mouthY: -68.5 + bob, mouthStyle: 'auto'
    });

    // Sweeping front hairline & locks framing face with Peridot-grade cel sheen + contour
    ctx.fillStyle = '#1c1216';
    ctx.strokeStyle = '#090507';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-13, -76 + bob);
    ctx.bezierCurveTo(-15, -90 + bob, -3, -96 + bob, 8, -91.5 + bob);
    ctx.bezierCurveTo(15, -88 + bob, 15.5, -80 + bob, 11.5, -75 + bob);
    ctx.bezierCurveTo(8, -81.5 + bob, 2.5, -83.5 + bob, -3, -81.5 + bob);
    ctx.bezierCurveTo(-8.5, -80 + bob, -10.5, -75 + bob, -13, -76 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Hair cel specular sheen crescent + warm blush on Stevonnie's cheeks
    ctx.fillStyle = 'rgba(244, 114, 182, 0.30)';
    ctx.beginPath();
    ctx.ellipse(-4.5, -72.5 + bob, 2.8, 1.5, 0, 0, Math.PI * 2);
    ctx.ellipse(8.2, -72.5 + bob, 2.8, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5b3946';
    ctx.beginPath();
    ctx.ellipse(-1.5, -87.5 + bob, 6.8, 2.3, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a87d8b';
    ctx.beginPath();
    ctx.ellipse(-2.5, -88 + bob, 3.2, 1.0, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // 6. Front Arm + Cyan Glow Bracelet + Rose's Broadsword (multi-angle sword guard & slashes)
    const comboStep = this.attackCombo || 0;
    const isAct = (actionType === 'punch' || actionType === 'throw' || actionType === 'skill');
    const handX = 14 + strike * (comboStep === 0 ? 22 : 18);
    const handY = -46 + bob - strike * (comboStep === 2 ? 14 : 6);
    this.drawArticulatedArm(ctx, 11.5, -56 + bob, 14.5 + strike * 9, -50 + bob, handX, handY, '#f43f5e', '#d4976a', 6.8, 5.2, '#d4976a', 4.3);
    // Cyan Connie glow bracelet on sword wrist
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.ellipse(handX - 3.5, handY - 1, 3.2, 2.2, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(handX, handY);
    const swordSwing = isAct
      ? (comboStep === 0 ? (Math.PI * 0.42 + strike * 0.4) : comboStep === 1 ? (-Math.PI * 0.1 + strike * 1.35) : (-0.55 + strike * 1.85))
      : 0.26;
    ctx.rotate(swordSwing);
    ctx.fillStyle = '#9f1239';
    ctx.strokeStyle = '#4c0519';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-2.2, -4, 4.4, 11, 2);
    ctx.fill();
    ctx.stroke();
    // Curved thorny rose brass crossguard + ruby rose pommel gem
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#78350f';
    ctx.beginPath();
    ctx.moveTo(-9.5, -4.5);
    ctx.quadraticCurveTo(0, -9, 9.5, -4.5);
    ctx.lineTo(7.2, -2);
    ctx.quadraticCurveTo(0, -5.2, -7.2, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Rose gem medallion at hilt center + golden pommel bead
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath(); ctx.arc(0, -5.2, 2.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.arc(0, 8.2, 2.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fda4af';
    ctx.strokeStyle = '#881337';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-4.4, -6);
    ctx.lineTo(-3.4, -43);
    ctx.lineTo(0, -55);
    ctx.lineTo(3.4, -43);
    ctx.lineTo(4.4, -6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#be185d';
    ctx.beginPath();
    ctx.moveTo(-4.4, -6);
    ctx.lineTo(-3.4, -43);
    ctx.lineTo(0, -55);
    ctx.lineTo(0, -6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-4.4, -6);
    ctx.lineTo(-3.4, -43);
    ctx.lineTo(0, -55);
    ctx.lineTo(3.4, -43);
    ctx.lineTo(4.4, -6);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0.2, -8);
    ctx.lineTo(1.6, -48);
    ctx.lineTo(2.4, -8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },

  // --- 2. SMOKY QUARTZ (Steven + Amethyst) ---
  drawSmokyQuartz(ctx, bob, animP, actionType) {
    const legs = this.getLegKinematics(animP, actionType);
    const hair = this.getHairSway(animP, actionType);
    const strike = (actionType === 'punch' || actionType === 'throw' || actionType === 'skill') ? this.getStrikeCurve(animP) : 0;

    // 1. BACK LAYER: Tousled puffy chocolate-brown curls swaying behind neck (matches Smoky Quartz.png!)
    const swX = hair.swayX * 0.85;
    const swY = hair.swayY * 0.45;
    ctx.fillStyle = '#291c19';
    ctx.beginPath();
    ctx.moveTo(6, -90 + bob);
    ctx.bezierCurveTo(-14, -96 + bob, -28 + swX * 0.5, -82 + bob, -26 + swX * 0.8, -64 + bob + swY);
    ctx.bezierCurveTo(-31 + swX, -52 + bob + swY, -21 + swX, -42 + bob + swY, -12 + swX * 0.7, -45 + bob);
    ctx.lineTo(9, -66 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4a322c';
    ctx.beginPath();
    ctx.ellipse(-12 + swX * 0.35, -75 + bob, 7.5, 4.2, -0.45, 0, Math.PI * 2);
    ctx.fill();

    // 2. Sculpted Denim Shorts w/ Lavender Frayed Hem + Dark Tights & White Slip-On Sneakers (matches Smoky Quartz.png!)
    const drawSmokyLeg = (lx, ly, rot, darken) => {
      ctx.save();
      ctx.translate(lx, -26 + bob + ly);
      ctx.rotate(rot);
      // Indigo shorts leg + jagged pastel lavender frayed cuff
      this.drawCelTaperedLimb(ctx, 0, 0, 0, 9.5, 7.2, 6.2, darken ? '#1e3a8a' : '#2563eb', '#172554', 1);
      ctx.fillStyle = '#c4b5fd';
      ctx.beginPath();
      ctx.moveTo(-6.5, 9);
      ctx.lineTo(-3, 12.2); ctx.lineTo(0, 9.2); ctx.lineTo(3.2, 12.4); ctx.lineTo(6.5, 9);
      ctx.closePath();
      ctx.fill();
      // Taupe-plum knee skin & dark tights + clean white slip-on sneaker
      this.drawCelTaperedLimb(ctx, 0, 10.5, 0, 14.5, 4.9, 4.5, darken ? '#7c656b' : '#8b797d', '#5c494f', 1);
      this.drawCelTaperedLimb(ctx, 0, 14, 0, 21, 4.4, 3.8, '#18181b', '#09090b', 1);
      this.drawCelBoot(ctx, 0.5, 25, 9.5, 5.5, '#f8fafc', '#18181b');
      ctx.restore();
    };
    drawSmokyLeg(-7.5 + legs.backX, legs.backY, legs.backRot, true);
    drawSmokyLeg(8 + legs.frontX, legs.frontY, legs.frontRot, false);

    // 3. Exposed Taupe Belly + Cropped Dark Tee w/ Orange/Red Stripes & Horizontal Keyhole Gem Cutout
    ctx.fillStyle = '#8b797d';
    ctx.beginPath();
    ctx.ellipse(0, -25.5 + bob, 13.5, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fda4af';
    this.drawMiniStar(ctx, 1.5, -26.5 + bob, 4.0);

    ctx.fillStyle = '#18181b';
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-17, -61 + bob);
    ctx.quadraticCurveTo(0, -64 + bob, 17, -61 + bob);
    ctx.bezierCurveTo(18, -46 + bob, 16, -34 + bob, 13.5, -29 + bob);
    ctx.quadraticCurveTo(0, -27 + bob, -13.5, -29 + bob);
    ctx.bezierCurveTo(-16, -35 + bob, -18, -48 + bob, -17, -61 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Red/Orange/Gold curved collar trim around horizontal keyhole cutout
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(0.5, -52 + bob, 9.2, 4.4, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(0.5, -52 + bob, 10.6, 5.4, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#8b797d';
    ctx.beginPath(); ctx.ellipse(0.5, -52 + bob, 7.6, 3.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a855f7';
    this.drawMiniStar(ctx, 1.5, -52 + bob, 4.2);

    // 4. Sculpted Neck + Lineless Cel Face + Cheek Freckles + Mischievous Fang Smile!
    this.drawCelTaperedLimb(ctx, 0, -60 + bob, 0.5, -67 + bob, 5.2, 4.6, '#8b797d', '#6d5c60', 1);
    this.drawCelFace(ctx, {
      cx: 0.5, cy: -76 + bob, rx: 14.2, ry: 13.6,
      skin: '#8b797d', shadow: '#6d5c60',
      eyeY: -76.5 + bob, eyeXBack: -2.6, eyeXFront: 6.8, eyeW: 2.9, eyeH: 3.3,
      irisCol: '#1e102d', browCol: '#18181b',
      noseStyle: 'button', noseX: 4.5, noseY: -73 + bob,
      mouthY: -68.5 + bob, mouthStyle: 'auto'
    });
    // Signature Quartz cheek freckles & cheeky fang tooth
    ctx.fillStyle = '#524046';
    for (const [fx, fy] of [[-5.5, -72], [-3.2, -71], [8.5, -72.5], [10.6, -71]]) {
      ctx.beginPath();
      ctx.arc(fx, fy + bob, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(4.2, -68.8 + bob);
    ctx.lineTo(6.2, -68.8 + bob);
    ctx.lineTo(5.2, -66.4 + bob);
    ctx.closePath();
    ctx.fill();

    // Sculpted tousled chocolate-brown curls + warm highlight
    ctx.fillStyle = '#291c19';
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-14.5, -74 + bob);
    ctx.bezierCurveTo(-18, -91 + bob, -3, -97 + bob, 9, -92 + bob);
    ctx.bezierCurveTo(17, -89 + bob, 17, -79 + bob, 13, -73.5 + bob);
    ctx.bezierCurveTo(9, -80 + bob, 3, -83 + bob, -3, -80 + bob);
    ctx.bezierCurveTo(-8.5, -82.5 + bob, -11.5, -78 + bob, -14.5, -74 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5c3f38';
    ctx.beginPath();
    ctx.ellipse(-1, -88.5 + bob, 7.2, 2.5, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8b685e';
    ctx.beginPath();
    ctx.ellipse(-2, -89 + bob, 3.2, 1.0, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // 5. THREE ARTICULATED ARMS (2 from rear shoulder, 1 front) + Giant Brown/Cream Star Yo-Yo!
    const mSmoky = this.getCharacterMotionState();
    const spinRot = mSmoky.t * 15;
    const swB = mSmoky.armSwingB * 12;
    const swF = mSmoky.armSwingF * 12;

    const drawCelYoyo = (yx, yy, r, angle) => {
      ctx.save();
      ctx.translate(yx, yy);
      ctx.rotate(angle);
      // Spinning kinetic aura ring around each yo-yo
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(0, 0, r + 3.2, 0.2, Math.PI * 1.4); ctx.stroke();
      ctx.fillStyle = '#78350f';
      ctx.strokeStyle = '#291c19';
      ctx.lineWidth = 1.9;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Metallic bronze inner rim groove
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#b45309';
      ctx.beginPath(); ctx.arc(-r * 0.22, -r * 0.22, r * 0.44, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fef3c7';
      this.drawMiniStar(ctx, 0, 0, r * 0.58);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(-r * 0.25, -r * 0.28, r * 0.14, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };

    const isSmokyCyclone = (actionType === 'skill');
    const isSmokyBarrage = (actionType === 'throw');
    const rearWhip = isSmokyCyclone ? (Math.sin(animP * Math.PI * 5) * 22) : (isSmokyBarrage ? strike * 26 : 0);
    const yo1x = -29 - swB + rearWhip;
    const yo1y = -55 + bob + Math.sin(mSmoky.t * 4) * 3 - (isSmokyCyclone ? 14 : 0);
    this.drawArticulatedArm(ctx, -14, -56 + bob, -22 - swB * 0.4 + rearWhip * 0.4, -63 + bob, yo1x, yo1y, '#18181b', '#8b797d', 7.4, 5.8, '#8b797d', 4.3);
    drawCelYoyo(yo1x, yo1y, 9.6, spinRot * (isSmokyCyclone ? 2.8 : 1.2));

    const yo2x = -24 + swF * 0.8 + (isSmokyBarrage ? strike * 32 : -rearWhip * 0.7);
    const yo2y = -31 + bob + Math.cos(mSmoky.t * 4.4) * 3.5;
    this.drawArticulatedArm(ctx, -14, -51 + bob, -20 + swF * 0.4 + rearWhip * 0.3, -43 + bob, yo2x, yo2y, '#18181b', '#8b797d', 7.0, 5.4, '#8b797d', 4.1);
    drawCelYoyo(yo2x, yo2y, 10.0, -spinRot * (isSmokyCyclone ? 2.6 : 1.0));

    // Front Primary Brown Star Yo-Yo Whip with glowing braided cord
    const yoyoReach = 34 + strike * 42;
    const yoyoY = -37 + bob - strike * 7;
    const handX = 14 + strike * 15;
    const handY = -45 + bob - strike * 4;
    this.drawArticulatedArm(ctx, 13, -55 + bob, 16 + strike * 8, -49 + bob, handX, handY, '#ef4444', '#8b797d', 7.5, 6.2, '#8b797d', 4.6);

    ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(handX, handY);
    ctx.quadraticCurveTo(handX + strike * 16, -45 + bob, yoyoReach, yoyoY);
    ctx.stroke();
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(handX, handY);
    ctx.quadraticCurveTo(handX + strike * 16, -45 + bob, yoyoReach, yoyoY);
    ctx.stroke();

    drawCelYoyo(yoyoReach, yoyoY, 14.6, spinRot * 1.6);
  },

  // --- 3. RAINBOW QUARTZ 2.0 (Steven + Pearl) ---
  drawRainbowQuartz2(ctx, bob, animP, actionType) {
    const legs = this.getLegKinematics(animP, actionType);
    const hair = this.getHairSway(animP, actionType);
    const strike = (actionType === 'punch' || actionType === 'throw' || actionType === 'skill') ? this.getStrikeCurve(animP) : 0;

    // 1. BACK LAYER: Sculpted swirling pastel cotton-candy curls (turquoise, lavender & rose!)
    const swX = hair.swayX * 0.75;
    ctx.fillStyle = '#06b6d4';
    ctx.beginPath();
    ctx.moveTo(-4, -90 + bob);
    ctx.bezierCurveTo(-22 + swX * 0.4, -92 + bob, -26 + swX * 0.7, -75 + bob, -16 + swX * 0.6, -64 + bob);
    ctx.quadraticCurveTo(-8, -68 + bob, -2, -76 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c4b5fd';
    ctx.beginPath();
    ctx.moveTo(-8, -94 + bob);
    ctx.bezierCurveTo(-20 + swX * 0.4, -98 + bob, -16 + swX * 0.5, -80 + bob, -4, -84 + bob);
    ctx.closePath();
    ctx.fill();

    // 2. Slender Dancer Legs: Rolled denim jeans + TALL PASTEL-PINK BOOTS (matches Rainbow Quartz 2.0.png!)
    const drawRainbowLeg = (lx, ly, rot, darken) => {
      ctx.save();
      ctx.translate(lx, -28 + bob + ly);
      ctx.rotate(rot);
      this.drawCelTaperedLimb(ctx, 0, 0, 0, 12.5, 5.4, 4.6, darken ? '#1e40af' : '#2563eb', '#172554', 1);
      ctx.fillStyle = '#93c5fd';
      ctx.beginPath(); ctx.ellipse(0, 12.5, 5.2, 2.2, 0, 0, Math.PI * 2); ctx.fill();
      this.drawCelBoot(ctx, 0.5, 24, 9.6, 13.5, darken ? '#ec4899' : '#f472b6', '#fdf2f8', '#fbcfe8');
      ctx.restore();
    };
    drawRainbowLeg(-5.5 + legs.backX, legs.backY, legs.backRot, true);
    drawRainbowLeg(6 + legs.frontX, legs.frontY, legs.frontRot, false);

    // 3. Fitted Mint-Seafoam Blazer over Red Yellow-Star Tee & Exposed Midriff (matches Rainbow Quartz 2.0.png!)
    ctx.fillStyle = '#5eead4';
    ctx.strokeStyle = '#0f3d3e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-13, -64 + bob);
    ctx.quadraticCurveTo(0, -66 + bob, 14, -64 + bob);
    ctx.quadraticCurveTo(13, -46 + bob, 11.5, -26 + bob);
    ctx.quadraticCurveTo(0, -24 + bob, -11.5, -26 + bob);
    ctx.quadraticCurveTo(-13, -46 + bob, -13, -64 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Hard cel back shade
    ctx.fillStyle = '#14b8a6';
    ctx.beginPath();
    ctx.moveTo(-13, -64 + bob);
    ctx.lineTo(-4, -64.5 + bob);
    ctx.lineTo(-4.5, -25.5 + bob);
    ctx.lineTo(-11.5, -26 + bob);
    ctx.closePath();
    ctx.fill();

    // Inner red tee + exposed peach midriff + sharp tailored blazer lapels
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.moveTo(-6.5, -64 + bob);
    ctx.lineTo(7, -64 + bob);
    ctx.lineTo(4.5, -36 + bob);
    ctx.lineTo(-4.5, -36 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fde2e4';
    ctx.beginPath();
    ctx.ellipse(0.5, -30.5 + bob, 6.2, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#99f6e4';
    ctx.beginPath();
    ctx.moveTo(-11, -64 + bob); ctx.lineTo(-4, -50 + bob); ctx.lineTo(-9, -46 + bob); ctx.closePath();
    ctx.moveTo(11, -64 + bob); ctx.lineTo(5, -50 + bob); ctx.lineTo(10, -46 + bob); ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fde047';
    this.drawMiniStar(ctx, 1, -50 + bob, 4.6);
    ctx.fillStyle = '#f472b6';
    this.drawMiniStar(ctx, 1, -30.5 + bob, 4.0);

    // 4. Sculpted Neck + Pointed-Nose Warm-Peach Cel Face + 4 Expressive Eyes + Pastel Lavender Curl Pompadour!
    this.drawCelTaperedLimb(ctx, 0, -63 + bob, 0.5, -70 + bob, 3.6, 3.2, '#fde2e4', '#f9a8d4', 1);
    this.drawCelFace(ctx, {
      cx: 0.5, cy: -78.5 + bob, rx: 11.4, ry: 12.6,
      skin: '#fde2e4', shadow: '#f5d0e6',
      eyeY: -75.5 + bob, eyeXBack: -2.0, eyeXFront: 5.5, eyeW: 2.3, eyeH: 2.6,
      irisCol: '#0284c7', browCol: '#7c3aed',
      noseStyle: 'pointed', noseX: 5.4, noseY: -76.5 + bob,
      mouthY: -69.5 + bob, mouthStyle: 'grin',
      gemForehead: { shape: 'oval', col: '#ffffff', x: 1.2, y: -86.5 + bob, w: 2.5, h: 3.3 },
      extraEyes: [
        { x: -2.4, y: -81 + bob, w: 2.2, h: 2.4, iris: '#38bdf8' },
        { x: 5.8, y: -81 + bob, w: 2.2, h: 2.4, iris: '#38bdf8' }
      ]
    });

    // Sweeping pastel-lavender curly pompadour crest with multi-hue pastel sheen
    ctx.fillStyle = '#ddd6fe';
    ctx.strokeStyle = '#6d28d9';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-12.5, -83 + bob);
    ctx.bezierCurveTo(-15, -96 + bob, 2, -101 + bob, 12, -91.5 + bob);
    ctx.bezierCurveTo(16, -87 + bob, 10, -83 + bob, 4, -86.5 + bob);
    ctx.bezierCurveTo(-2, -88.5 + bob, -8, -85.5 + bob, -12.5, -83 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f9a8d4';
    ctx.beginPath();
    ctx.ellipse(-4.5, -90.5 + bob, 4.6, 2.0, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#67e8f9';
    ctx.beginPath();
    ctx.ellipse(5.5, -91 + bob, 3.8, 1.7, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5f3ff';
    ctx.beginPath();
    ctx.ellipse(1, -93.5 + bob, 5.5, 1.9, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // 5. Arms + Gold Cufflinks + Rainbow Parasol (Floats wide on K Rocket, Tightens into Prism Cannon on L!)
    const mR2 = this.getCharacterMotionState();
    const swB2 = mR2.armSwingB * 10;
    const swF2 = mR2.armSwingF * 10;
    const isRocketFloat = (actionType === 'throw');
    const isCannonBlast = (actionType === 'skill');
    const isShooting = (actionType === 'punch' || isRocketFloat || isCannonBlast);
    const rearFlourish = isShooting ? Math.max(0, strike) * 14 : 0;
    this.drawArticulatedArm(ctx, -10.5, -59 + bob, -18 - swB2 * 0.4 - rearFlourish * 0.4, -66 + bob - rearFlourish * 0.5, -24 - swB2 - rearFlourish, -56 + bob + swB2 * 0.3 - rearFlourish, '#0d9488', '#fce7f3', 5.8, 4.6, '#fce7f3', 3.7);

    const handX = 13 + strike * 18 + swF2 * 0.45;
    const handY = -49 + bob - strike * 5 + (isRocketFloat ? -12 : 0) + swF2 * 0.3;
    this.drawArticulatedArm(ctx, 10.5, -59 + bob, 13.5 + strike * 8 + swF2 * 0.2, -52 + bob, handX, handY, '#2dd4bf', '#fce7f3', 6.2, 5.0, '#fce7f3', 4.0);
    // Gold blazer cufflink glint
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.arc(handX - 3, handY - 1, 2.1, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.translate(handX, handY);
    const angle = isRocketFloat ? (0.12 + strike * 0.1) : (isShooting ? (Math.PI * 0.46 + strike * 0.14) : (0.52 + mR2.armSwingF * 0.14));
    ctx.rotate(angle);
    // Pearl-white shaft + magenta curved crook handle + golden star finial
    ctx.fillStyle = '#f1f5f9';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.roundRect(-2, -54, 4, 66, 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#ec4899'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(-4, 12, 5, 0, Math.PI); ctx.stroke();

    const colors = ['#f43f5e', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#a855f7'];
    const openSpread = isRocketFloat ? 0.42 : (isShooting ? 0.18 : 0.35);
    const rimR = isRocketFloat ? 30 : (isShooting ? 28 : 24);
    for (let c = 0; c < colors.length; c++) {
      ctx.fillStyle = colors[c];
      const a0 = -Math.PI * 0.5 - (colors.length * openSpread) * 0.5 + c * openSpread;
      const a1 = a0 + openSpread;
      ctx.beginPath();
      ctx.arc(0, -34, rimR, a0 - Math.PI * 0.5, a1 - Math.PI * 0.5);
      ctx.lineTo(0, -34);
      ctx.closePath();
      ctx.fill();
      // Crisp white canopy rib line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(Math.cos(a0 - Math.PI * 0.5) * rimR, -34 + Math.sin(a0 - Math.PI * 0.5) * rimR);
      ctx.stroke();
    }
    // Golden star finial tip on parasol
    ctx.fillStyle = '#fde047';
    this.drawMiniStar(ctx, 0, -58, 5.2);
    if (isShooting) {
      this.drawCelStarBurst(ctx, 0, -65, 16, '#ffffff', '#fde047', 5, strike * 2.5);
    }
    ctx.restore();
  },

  // --- 4. SUNSTONE (Steven + Garnet) — Character style.mp4 Unleash Cel! ---
  drawSunstone(ctx, bob, animP, actionType) {
    const legs = this.getLegKinematics(animP, actionType);
    const strike = (actionType === 'punch' || actionType === 'throw' || actionType === 'skill') ? this.getStrikeCurve(animP) : 0;

    // 1. Sturdy Cuffed Denim Shorts & Coral-Red Flip-Flops (matches Sunstone.webp!)
    const drawSunstoneLeg = (lx, ly, rot, darken) => {
      ctx.save();
      ctx.translate(lx, -28 + bob + ly);
      ctx.rotate(rot);
      this.drawCelTaperedLimb(ctx, 0, 0, 0, 11.5, 6.8, 5.4, darken ? '#1e3a8a' : '#2563eb', '#172554', 1);
      ctx.fillStyle = '#60a5fa';
      ctx.beginPath(); ctx.ellipse(0, 12, 6.1, 2.5, 0, 0, Math.PI * 2); ctx.fill();
      this.drawCelTaperedLimb(ctx, 0, 13, 0, 23, 4.6, 3.8, darken ? '#c2410c' : '#ea580c', '#7c2d12', 1);
      // Bare orange foot + coral-red flip-flop strap & sole
      ctx.fillStyle = '#fb923c';
      ctx.beginPath(); ctx.ellipse(1.5, 24.5, 6.5, 3.0, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(-5, 26.2, 13.5, 2.8);
      ctx.strokeStyle = '#be123c';
      ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.moveTo(-2, 23.5); ctx.lineTo(4.5, 26.2); ctx.stroke();
      ctx.restore();
    };
    drawSunstoneLeg(-9 + legs.backX, legs.backY, legs.backRot, true);
    drawSunstoneLeg(9 + legs.frontX, legs.frontY, legs.frontRot, false);

    // 2. Exposed Orange Tummy w/ Navel Gem + Open Pink Varsity Jacket over Black Yellow-Star Crop Top!
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.ellipse(0, -32 + bob, 14.5, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f472b6';
    this.drawMiniStar(ctx, 1, -30.5 + bob, 4.5);

    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.moveTo(-16, -64 + bob);
    ctx.quadraticCurveTo(0, -68 + bob, 16, -64 + bob);
    ctx.lineTo(14.5, -39 + bob);
    ctx.lineTo(-14.5, -39 + bob);
    ctx.closePath();
    ctx.fill();
    // Open Hot-Pink Varsity Jacket Panels w/ White Trim
    ctx.fillStyle = '#ec4899';
    ctx.beginPath();
    ctx.moveTo(-21, -65 + bob); ctx.lineTo(-9, -65 + bob); ctx.lineTo(-10, -37 + bob); ctx.lineTo(-17, -38 + bob); ctx.closePath();
    ctx.moveTo(21, -65 + bob); ctx.lineTo(9, -65 + bob); ctx.lineTo(10, -37 + bob); ctx.lineTo(17, -38 + bob); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-9, -65 + bob); ctx.lineTo(-10, -37 + bob); ctx.moveTo(9, -65 + bob); ctx.lineTo(10, -37 + bob); ctx.stroke();

    ctx.fillStyle = '#ffd166';
    this.drawMiniStar(ctx, 1, -51 + bob, 8.8);

    // 3. FOUR ARTICULATED ARMS (ALL 4 arms animate on J/K/L attacks!)
    const mSun = this.getCharacterMotionState();
    const sSwF = mSun.armSwingF * 13;
    const sSwB = mSun.armSwingB * 13;
    const isSunSkill = (actionType === 'skill');
    const isSunAtk = (actionType === 'punch' || actionType === 'throw' || isSunSkill);
    const sunCombo = this.attackCombo || 0;
    const lowerKick = isSunAtk ? strike * 16 : 0;
    // Lower thin orange arms with burgundy fingerless gloves pump dynamically on attack!
    this.drawArticulatedArm(ctx, -15, -45 + bob, -23 - sSwB * 0.4, -40 + bob - lowerKick * 0.3, -26 - sSwB - lowerKick * 0.5, -30 + bob + sSwB * 0.3 - lowerKick * 0.5, '#ea580c', '#881337', 5.2, 4.4, '#881337', 4.6);
    this.drawArticulatedArm(ctx, 15, -45 + bob, 22 + sSwF * 0.3 + lowerKick * 0.4, -40 + bob, 26 + sSwF + lowerKick, -30 + bob - sSwF * 0.3 - lowerKick * 0.3, '#f97316', '#881337', 5.2, 4.4, '#881337', 4.6);
    // Massive Pink Varsity upper punching arms (alternating uppercuts + dual dive-slam on L!)
    const rearPunch = (isSunAtk && (sunCombo % 2 === 1 || isSunSkill)) ? strike * 38 : 0;
    const rearGx = isSunSkill ? (12 + rearPunch * 0.7) : (-28 - sSwB * 0.7 + rearPunch * 1.3);
    const rearGy = isSunSkill ? (-76 + bob + Math.max(0, strike) * 52) : (-80 + bob + Math.abs(sSwB) * 0.3 + rearPunch * 0.3);
    this.drawArticulatedArm(ctx, -16, -61 + bob, -26 - sSwB * 0.3 + rearPunch * 0.5, -68 + bob, rearGx, rearGy, '#ec4899', '#ec4899', 11.4, 9.2, '#f97316', 7.6);
    // Rear Suction-Cup Gauntlet Detail & Solar Rim
    ctx.save();
    ctx.translate(rearGx, rearGy);
    ctx.fillStyle = '#ea580c';
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, 12.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.arc(-2, -2.5, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fed7aa';
    ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.arc(0, -8, 6.2, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.restore();

    const reach = strike * 44;
    const fx = isSunSkill ? (20 + reach * 0.65) : (24 + reach + sSwF * 0.65);
    const fy = isSunSkill ? (-72 + bob + Math.max(0, strike) * 56) : (-54 + bob - strike * 9 + sSwF * 0.35);
    this.drawArticulatedArm(ctx, 16, -61 + bob, 20 + reach * 0.45 + sSwF * 0.3, -57 + bob, fx, fy, '#ec4899', '#ec4899', 12, 9.6, '#ea580c', 8.5);

    // Crisp Double-Striped Varsity Cuff
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(15 + reach * 0.25, -46 + bob, 3.6, 6.4, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.ellipse(16.8 + reach * 0.25, -46 + bob, 1.5, 5.6, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Suction-Cup Gauntlet Head + Solar Energy Ring + Cel Impact Flame
    ctx.save();
    ctx.translate(fx, fy);
    ctx.fillStyle = '#ea580c';
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, 14.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fb923c';
    ctx.beginPath(); ctx.arc(-2.5, -3.5, 7.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.arc(-4.5, -5.2, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c2410c';
    ctx.beginPath();
    ctx.moveTo(8, -10.5);
    ctx.quadraticCurveTo(18, -11.5, 17, 0);
    ctx.quadraticCurveTo(18, 11.5, 8, 10.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (strike > 0.2) {
      this.drawCelStarBurst(ctx, 21, 0, 17, '#ffffff', '#fde047', 5, strike * 3);
    }
    ctx.restore();

    // 4. BLAZING 3-TIER CEL SUN-FLAME HEAD (Jagged Comic Spikes!)
    const t = (typeof performance !== 'undefined' ? performance.now() / 300 : Date.now() / 300);
    ctx.save();
    ctx.translate(0.5, -81 + bob);
    // Outer crimson-orange 9-flame corona with cel contour
    ctx.fillStyle = '#ea580c';
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let s = 0; s < 18; s++) {
      const a = (s * Math.PI / 9) - Math.PI / 2 + Math.sin(t + s * 0.7) * 0.08;
      const r = (s % 2 === 0) ? (s === 0 ? 32 : 28) : 16;
      if (s === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Mid-layer blazing amber tongues
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    for (let s = 0; s < 16; s++) {
      const a = (s * Math.PI / 8) - Math.PI / 2 - Math.sin(t * 1.2 + s) * 0.07;
      const r = (s % 2 === 0) ? 24.5 : 14.5;
      if (s === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();

    // Inner bright solar gold-yellow face
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    for (let s = 0; s < 12; s++) {
      const a = (s * Math.PI / 6) + Math.sin(t * 1.4 + s) * 0.06;
      const r = (s % 2 === 0) ? 19.5 : 13.5;
      if (s === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();

    // Cool Angular Crimson Shades with Crisp Frame Rim + Specular Star Gleam + Wide Smile
    ctx.fillStyle = '#be123c';
    ctx.strokeStyle = '#4c0519';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-13, -7);
    ctx.lineTo(0, -4);
    ctx.lineTo(15, -8.5);
    ctx.lineTo(12.5, 2.5);
    ctx.lineTo(1.5, 1.5);
    ctx.lineTo(-10.5, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-9, -4.5); ctx.lineTo(-3.5, -4); ctx.lineTo(-7, 1.5); ctx.closePath();
    ctx.moveTo(4.5, -4.5); ctx.lineTo(10, -6); ctx.lineTo(7, 1); ctx.closePath();
    ctx.fill();
    // Star glint on shades corner
    this.drawMiniStar(ctx, 13.5, -8.2, 4.2);
    // Mood-aware Sunstone mouth
    const sunMood = this.getFaceMood();
    if (sunMood === 'hurt') {
      this.drawHeroHurtMouth(ctx, 1.5, 7.5, '#991b1b', 5.2);
    } else if (sunMood === 'guard') {
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.moveTo(-4, 7); ctx.lineTo(7, 6.5); ctx.stroke();
    } else {
      ctx.fillStyle = '#991b1b';
      ctx.beginPath(); ctx.arc(1.5, 5.5, sunMood === 'fierce' ? 7.0 : 6.2, 0, Math.PI); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-4, 5.5);
      ctx.lineTo(7, 5.5);
      ctx.quadraticCurveTo(1.5, 8.2, -4, 5.5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  },

  // --- 5. SUGILITE (Garnet + Amethyst) ---
  drawSugilite(ctx, bob, animP, actionType) {
    const legs = this.getLegKinematics(animP, actionType);
    const hair = this.getHairSway(animP, actionType);
    const strike = (actionType === 'punch' || actionType === 'throw' || actionType === 'skill') ? this.getStrikeCurve(animP) : 0;

    // 1. BACK LAYER: Jagged spiky midnight-indigo anime mane + cel violet highlight
    const swX = hair.swayX * 0.9;
    const swY = hair.swayY * 0.55;
    ctx.fillStyle = '#1e102d';
    ctx.beginPath();
    ctx.moveTo(6, -104 + bob);
    ctx.lineTo(-10 + swX * 0.3, -125 + bob);
    ctx.lineTo(-16 + swX * 0.4, -108 + bob);
    ctx.lineTo(-37 + swX * 0.7, -115 + bob);
    ctx.lineTo(-27 + swX * 0.6, -94 + bob);
    ctx.bezierCurveTo(-45 + swX, -82 + bob, -39 + swX * 1.1, -56 + bob + swY, -46 + swX * 1.3, -33 + bob + swY);
    ctx.bezierCurveTo(-30 + swX, -31 + bob, -18 + swX * 0.7, -42 + bob, -8, -56 + bob);
    ctx.lineTo(10, -88 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4c1d95';
    ctx.beginPath();
    ctx.moveTo(-10, -108 + bob);
    ctx.quadraticCurveTo(-30 + swX * 0.6, -86 + bob, -33 + swX, -42 + bob + swY);
    ctx.quadraticCurveTo(-22 + swX * 0.7, -64 + bob, -4, -92 + bob);
    ctx.closePath();
    ctx.fill();

    // 2. Massive Tapered Dark-Indigo Shorts w/ Purple Star Knee Cutouts & Stomping Boots (matches Sugilite.jpeg!)
    const drawSugiliteLeg = (lx, ly, rot, darken) => {
      ctx.save();
      ctx.translate(lx, -31 + bob + ly);
      ctx.rotate(rot);
      this.drawCelTaperedLimb(ctx, 0, 0, 0, 18, 9.4, 7.0, darken ? '#1e1b4b' : '#312e81', '#0f0717', 1);
      ctx.fillStyle = '#a855f7';
      this.drawMiniStar(ctx, 1, 10, 4.2);
      this.drawCelBoot(ctx, 1, 27, 13, 9, darken ? '#3b0764' : '#4c1d95', '#e9d5ff', '#7e22ce');
      ctx.restore();
    };
    drawSugiliteLeg(-11 + legs.backX, legs.backY, legs.backRot, true);
    drawSugiliteLeg(11 + legs.frontX, legs.frontY, legs.frontRot, false);

    // 3. Broad Shredded Purple/Indigo Vest Torso & Keyhole Chest Amethyst Gem (Crisp Cel-Ink Contour!)
    ctx.fillStyle = '#6b21a8';
    ctx.strokeStyle = '#1e0b36';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-25, -75 + bob);
    ctx.quadraticCurveTo(0, -80 + bob, 25, -75 + bob);
    ctx.bezierCurveTo(24, -52 + bob, 19, -34 + bob, 15, -28 + bob);
    ctx.quadraticCurveTo(0, -25 + bob, -15, -28 + bob);
    ctx.bezierCurveTo(-19, -34 + bob, -24, -52 + bob, -25, -75 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Indigo vest sides & teardrop keyhole window
    ctx.fillStyle = '#1e1b4b';
    ctx.beginPath();
    ctx.moveTo(-25, -75 + bob);
    ctx.lineTo(-10, -76 + bob);
    ctx.lineTo(-4, -34 + bob);
    ctx.lineTo(-15, -28 + bob);
    ctx.closePath();
    ctx.moveTo(25, -75 + bob);
    ctx.lineTo(10, -76 + bob);
    ctx.lineTo(5, -34 + bob);
    ctx.lineTo(15, -28 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#9333ea';
    this.drawMiniStar(ctx, 0.5, -59 + bob, 6.8);
    ctx.fillStyle = '#f3e8ff';
    this.drawMiniStar(ctx, -0.5, -60.5 + bob, 2.3);

    // 4. FOUR STRIPE-BANDED MUSCULAR ARMS (All 4 arms slam/thrash on J/K/L!)
    const mSug = this.getCharacterMotionState();
    const ugB = mSug.armSwingB * 13;
    const ugF = mSug.armSwingF * 13;
    const isSugSlam = (actionType === 'skill' || actionType === 'throw' || (actionType === 'punch' && (this.attackCombo || 0) >= 2));
    const slamDrop = isSugSlam ? Math.max(0, strike) * 58 : (strike * 18);
    this.drawArticulatedArm(ctx, -20, -73 + bob, -26 - ugB * 0.4 + slamDrop * 0.45, -87 + bob + slamDrop * 0.45, -24 - ugB + slamDrop * 0.85, -104 + bob + ugB * 0.25 + slamDrop, '#3b0764', '#7e22ce', 11, 9, '#6b21a8', 7);
    this.drawArticulatedArm(ctx, -18, -54 + bob, -26 + ugB * 0.3 + strike * 10, -51 + bob, -20 + ugB * 0.6 + strike * 22, -35 + bob - strike * 10, '#3b0764', '#7e22ce', 10, 8.2, '#6b21a8', 7);
    this.drawArticulatedArm(ctx, 19, -73 + bob, 31 + ugF * 0.4 + slamDrop * 0.25, -85 + bob + slamDrop * 0.4, 34 + ugF + slamDrop * 0.45, -101 + bob - ugF * 0.25 + slamDrop, '#4c1d95', '#7e22ce', 11, 9, '#6b21a8', 7);

    const handX = 22 + strike * 22 + ugF * 0.55;
    const handY = -48 + bob - strike * 8 + (actionType === 'skill' ? Math.max(0, strike) * 26 : 0) + ugF * 0.35;
    this.drawArticulatedArm(ctx, 18, -54 + bob, 22 + strike * 10 + ugF * 0.25, -51 + bob, handX, handY, '#4c1d95', '#7e22ce', 11, 9, '#6b21a8', 7.5);
    // Banded plum wrist cuffs on front arms
    ctx.fillStyle = '#9333ea';
    ctx.beginPath(); ctx.ellipse(handX - 5, handY - 3, 4.2, 6.2, 0.3, 0, Math.PI * 2); ctx.fill();

    // 5. Sculpted Broad Jaw Face (`drawCelFace`) + 5 Sharp Eyes + Pointed Cyan Visor + Fanged Sneer!
    this.drawCelTaperedLimb(ctx, 0, -74 + bob, 0.5, -80 + bob, 7.5, 6.8, '#6b21a8', '#4c1d95', 1);
    this.drawCelFace(ctx, {
      cx: 0.5, cy: -89 + bob, rx: 16.5, ry: 15.2,
      skin: '#6b21a8', shadow: '#4c1d95',
      eyeY: -87 + bob, eyeXBack: -5, eyeXFront: 5.5, eyeW: 2.3, eyeH: 2.5,
      irisCol: '#f3e8ff', scleraCol: '#2e1065', browCol: '#1e102d',
      noseStyle: 'broad', noseX: 2.2, noseY: -84 + bob,
      mouthY: -78.5 + bob, mouthStyle: 'battle',
      extraEyes: [
        { x: 0.5, y: -96 + bob, w: 2.2, h: 2.3, iris: '#f3e8ff' },
        { x: -7.5, y: -91.5 + bob, w: 2.3, h: 2.4, iris: '#f3e8ff' },
        { x: 8, y: -91.5 + bob, w: 2.3, h: 2.4, iris: '#f3e8ff' }
      ]
    });

    // Widow's peak crown spikes + 3-tone cel highlight
    ctx.fillStyle = '#1e102d';
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-16, -93 + bob);
    ctx.lineTo(-10, -114 + bob);
    ctx.lineTo(0, -102 + bob);
    ctx.lineTo(10, -115 + bob);
    ctx.lineTo(16, -94 + bob);
    ctx.quadraticCurveTo(0, -101 + bob, -16, -93 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Translucent Cyan Pointed Kamina Visor + Exposed 3rd Magenta Forehead Eye (matches Sugilite.jpeg!)
    ctx.fillStyle = 'rgba(56, 189, 248, 0.78)';
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0.5, -90 + bob);
    ctx.lineTo(20, -100 + bob);
    ctx.lineTo(11.5, -85 + bob);
    ctx.lineTo(0.5, -84 + bob);
    ctx.lineTo(-10.5, -85 + bob);
    ctx.lineTo(-19, -100 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.beginPath();
    ctx.moveTo(4, -91 + bob); ctx.lineTo(15, -97 + bob); ctx.lineTo(10.5, -88 + bob); ctx.closePath();
    ctx.fill();
    // Glowing 3rd forehead magenta eye above visor
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath(); ctx.ellipse(0.5, -97.5 + bob, 3.0, 2.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0.8, -97.5 + bob, 1.1, 0, Math.PI * 2); ctx.fill();

    // 6. WEAPON: Dark Whip Cord w/ Crackling Violet Arcs + Garnet's Colossal Spiked Wrecking Ball!
    ctx.save();
    ctx.translate(handX, handY);
    const flailX = 28 + strike * 36;
    const flailY = 16 - strike * 25;
    ctx.strokeStyle = '#312e81';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(flailX * 0.5, -14 * strike, flailX, flailY);
    ctx.stroke();
    // Crackling violet lightning wrapping the chain
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(4, -2);
    ctx.lineTo(flailX * 0.35, flailY * 0.25 - 6);
    ctx.lineTo(flailX * 0.65, flailY * 0.6 + 5);
    ctx.lineTo(flailX - 6, flailY - 3);
    ctx.stroke();

    // Glowing aura rim behind morningstar ball
    ctx.fillStyle = 'rgba(168, 85, 247, 0.32)';
    ctx.beginPath(); ctx.arc(flailX, flailY, 22, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#581c87';
    ctx.strokeStyle = '#1e102d';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(flailX, flailY, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#a21caf';
    ctx.beginPath(); ctx.arc(flailX + 3, flailY - 3, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#facc15';
    this.drawMiniStar(ctx, flailX, flailY, 5.8);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(flailX - 4, flailY - 5, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e9d5ff';
    ctx.strokeStyle = '#3b0764';
    ctx.lineWidth = 1.2;
    for (let s = 0; s < 6; s++) {
      const a = s * Math.PI / 3 + strike * 1.5;
      ctx.beginPath();
      ctx.moveTo(flailX + Math.cos(a) * 16.5, flailY + Math.sin(a) * 16.5);
      ctx.lineTo(flailX + Math.cos(a) * 28.5, flailY + Math.sin(a) * 28.5);
      ctx.lineTo(flailX + Math.cos(a + 0.34) * 16.5, flailY + Math.sin(a + 0.34) * 16.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  },

  // --- 6. SARDONYX (Garnet + Pearl) ---
  drawSardonyx(ctx, bob, animP, actionType) {
    const legs = this.getLegKinematics(animP, actionType);
    const strike = (actionType === 'punch' || actionType === 'throw' || actionType === 'skill') ? this.getStrikeCurve(animP) : 0;

    // 1. BACK LAYER: Smooth Curved Pale-Peach Dorito Coiffure (matches Sardonyx.png!)
    ctx.fillStyle = '#fdba74';
    ctx.strokeStyle = '#9a3412';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -120 + bob);
    ctx.quadraticCurveTo(20, -104 + bob, 25, -83 + bob);
    ctx.quadraticCurveTo(0, -79 + bob, -25, -83 + bob);
    ctx.quadraticCurveTo(-20, -104 + bob, 0, -120 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.moveTo(0, -119 + bob);
    ctx.lineTo(0, -82 + bob);
    ctx.lineTo(-24, -83 + bob);
    ctx.quadraticCurveTo(-18, -102 + bob, 0, -119 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffedd5';
    ctx.beginPath();
    ctx.moveTo(-2, -112 + bob);
    ctx.lineTo(-4, -88 + bob);
    ctx.lineTo(-14, -89 + bob);
    ctx.closePath();
    ctx.fill();

    // 2. Ultra-Tall Maroon-Burgundy Tuxedo Trousers & Pointed Black-White Showbiz Heels
    const drawSardonyxLeg = (lx, ly, rot, darken) => {
      ctx.save();
      ctx.translate(lx, -34 + bob + ly);
      ctx.rotate(rot);
      this.drawCelTaperedLimb(ctx, 0, 0, 0, 22, 5.2, 3.6, darken ? '#4c0519' : '#6b0f26', '#2a040f', 1);
      this.drawCelBoot(ctx, 1, 29, 9.5, 6.5, '#0f172a', '#f8fafc', '#4c0519');
      ctx.restore();
    };
    drawSardonyxLeg(-6.5 + legs.backX, legs.backY, legs.backRot, true);
    drawSardonyxLeg(7 + legs.frontX, legs.frontY, legs.frontRot, false);

    // 3. Tuxedo Coat w/ Coral Underside Tails + White Vest & Cummerbund + Red Bowtie
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.moveTo(-14, -42 + bob); ctx.lineTo(-22, -21 + bob); ctx.lineTo(-7, -30 + bob); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#4c0519';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-16, -76 + bob);
    ctx.quadraticCurveTo(0, -78 + bob, 16, -76 + bob);
    ctx.bezierCurveTo(15, -58 + bob, 14, -44 + bob, 11.5, -39 + bob);
    ctx.lineTo(-11.5, -39 + bob);
    ctx.bezierCurveTo(-14, -44 + bob, -15, -58 + bob, -16, -76 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(0, -37 + bob, 11, 3.2, 0, 0, Math.PI * 2); ctx.fill();
    // White dress shirt triangle + Golden lapel piping + Ruby bowtie + yellow chest star
    ctx.beginPath();
    ctx.moveTo(-6, -76 + bob); ctx.lineTo(6, -76 + bob); ctx.lineTo(0.5, -52 + bob); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-8.5, -76 + bob); ctx.lineTo(-1, -51 + bob);
    ctx.moveTo(8.5, -76 + bob); ctx.lineTo(2, -51 + bob);
    ctx.stroke();
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.moveTo(-5, -73 + bob); ctx.lineTo(0, -70 + bob); ctx.lineTo(5, -73 + bob);
    ctx.lineTo(5, -67 + bob); ctx.lineTo(0, -70 + bob); ctx.lineTo(-5, -67 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fde047';
    this.drawMiniStar(ctx, 1, -59 + bob, 4.6);

    // 4. Sculpted Neck + Warm Crimson-Burgundy Cel Face (`Sardonyx.png`!) + 4 Eyes + Ruby Shades!
    this.drawCelTaperedLimb(ctx, 0, -75 + bob, 0.5, -80 + bob, 3.8, 3.4, '#be123c', '#881337', 1);
    this.drawCelFace(ctx, {
      cx: 0.5, cy: -87 + bob, rx: 11.6, ry: 12.6,
      skin: '#be123c', shadow: '#881337',
      eyeY: -83.5 + bob, eyeXBack: -2.0, eyeXFront: 5.5, eyeW: 2.2, eyeH: 2.5,
      irisCol: '#0f172a', browCol: '#4c0519',
      noseStyle: 'pointed', noseX: 5, noseY: -84.5 + bob,
      mouthY: -79 + bob, mouthStyle: 'grin',
      gemForehead: { shape: 'oval', col: '#ffffff', x: 1, y: -94.5 + bob, w: 2.5, h: 3.3 },
      extraEyes: [
        { x: -2.5, y: -88 + bob, w: 2.1, h: 2.3, iris: '#0f172a' },
        { x: 5.8, y: -88 + bob, w: 2.1, h: 2.3, iris: '#0f172a' }
      ]
    });

    // Ruby Translucent Butterfly Glasses + Crisp Rim & Specular
    ctx.fillStyle = 'rgba(244, 63, 94, 0.78)';
    ctx.strokeStyle = '#4c0519';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0.5, -87.5 + bob);
    ctx.lineTo(13.5, -94 + bob);
    ctx.lineTo(9.5, -82.5 + bob);
    ctx.lineTo(0.5, -84.5 + bob);
    ctx.lineTo(-8.5, -82.5 + bob);
    ctx.lineTo(-12.5, -94 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.moveTo(4, -89.5 + bob); ctx.lineTo(10.5, -92.5 + bob); ctx.lineTo(8, -84.5 + bob); ctx.closePath();
    ctx.fill();

    // 5. FOUR CRIMSON ARMS w/ White Tuxedo Cuffs + Theatrical Showbiz War Hammer / Drill Spin!
    const mSar = this.getCharacterMotionState();
    const sB = mSar.armSwingB * 10;
    const sF = mSar.armSwingF * 10;
    const isSarDrill = (actionType === 'throw');
    const isSarShow = (actionType === 'skill');
    const flourishLift = isSarShow ? Math.sin(animP * Math.PI) * 18 : (strike * 8);
    this.drawArticulatedArm(ctx, -14, -74 + bob, -24 - sB * 0.4, -82 + bob - flourishLift * 0.5, -28 - sB - flourishLift * 0.3, -96 + bob + sB * 0.3 - flourishLift, '#0f172a', '#ffffff', 6, 4.8, '#be123c', 4);
    this.drawArticulatedArm(ctx, 14, -74 + bob, 22 + sF * 0.4, -84 + bob - flourishLift * 0.5, 26 + sF + flourishLift * 0.3, -98 + bob - sF * 0.3 - flourishLift, '#0f172a', '#ffffff', 6, 4.8, '#be123c', 4);

    const handX = 16 + (isSarDrill ? strike * 26 : strike * 16) + sF * 0.5;
    const handY = -56 + bob - strike * 4 + sF * 0.3;
    this.drawArticulatedArm(ctx, -10, -56 + bob, 2, -54 + bob, handX - 4, handY, '#0f172a', '#ffffff', 5.8, 4.8, '#be123c', 3.9);
    this.drawArticulatedArm(ctx, 12, -56 + bob, 16 + strike * 8, -52 + bob, handX + 4, handY, '#0f172a', '#ffffff', 6, 4.8, '#be123c', 4);

    ctx.save();
    ctx.translate(handX, handY);
    const hammerRot = isSarDrill
      ? (Math.PI * 0.5 + Math.sin(animP * Math.PI * 10) * 0.14)
      : (isSarShow ? (-0.35 + animP * Math.PI * 2) : (strike * 1.35 + mSar.armSwingF * 0.14));
    ctx.rotate(hammerRot);
    this.drawCelTaperedLimb(ctx, 0, 26, 0, -48, 3.0, 2.6, '#f43f5e', '#881337', 1);
    // Garnet double-gauntlet mallet head + spinning showbiz energy core + top star crest
    ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
    ctx.beginPath(); ctx.ellipse(0, -48, 26, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9f1239';
    ctx.strokeStyle = '#4c0519';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-22, -57); ctx.lineTo(-14, -63); ctx.lineTo(14, -63); ctx.lineTo(22, -57);
    ctx.lineTo(22, -37); ctx.lineTo(14, -33); ctx.lineTo(-14, -33); ctx.lineTo(-22, -37);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(-17, -58, 34, 10);
    // Gold center rotary band & glowing diamond glints
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-3.5, -62, 7, 28);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, -48, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fde047';
    this.drawMiniStar(ctx, 0, -64, 7.2);
    this.drawMiniStar(ctx, -13, -47, 4.5);
    this.drawMiniStar(ctx, 13, -47, 4.5);
    ctx.restore();
  },

  // --- 7. OPAL (Pearl + Amethyst) ---
  drawOpal(ctx, bob, animP, actionType) {
    const legs = this.getLegKinematics(animP, actionType);
    const hair = this.getHairSway(animP, actionType);
    const strike = (actionType === 'punch' || actionType === 'throw' || actionType === 'skill') ? this.getStrikeCurve(animP) : 0;

    // 1. BACK LAYER: Pale-Cream High Ponytail + 2 Bound Shoulder-Tails w/ Gold Rings (matches Opal.webp!)
    const swX = hair.swayX * 0.85;
    const swY = hair.swayY * 0.5;
    ctx.fillStyle = '#fef9c3';
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(-2.5, -101 + bob, 8.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.moveTo(-4, -99 + bob);
    ctx.bezierCurveTo(-24 + swX * 0.4, -92 + bob, -32 + swX * 0.8, -68 + bob, -26 + swX, -45 + bob + swY);
    ctx.bezierCurveTo(-34 + swX * 1.2, -26 + bob + swY, -21 + swX * 1.3, -11 + bob + swY, -13 + swX, -13 + bob);
    ctx.bezierCurveTo(-7 + swX * 0.7, -28 + bob, -12 + swX * 0.4, -56 + bob, 2, -84 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Bound shoulder framing hair tails cinched with golden rings
    for (const [tx, ty] of [[-12.5, -78], [11.5, -78]]) {
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.moveTo(tx - 2.6, ty + bob);
      ctx.quadraticCurveTo(tx + swX * 0.2, ty + 20 + bob, tx - 1 + swX * 0.25, ty + 33 + bob);
      ctx.lineTo(tx + 3.2 + swX * 0.25, ty + 32 + bob);
      ctx.quadraticCurveTo(tx + 2.8, ty + 16 + bob, tx + 2.6, ty + bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(tx - 2.5, ty + 14 + bob, 5.5, 2.5);
    }

    // 2. Plum-Mauve Leggings + Pale-Yellow Ankle Boots (matches Opal.webp!)
    const drawOpalLeg = (lx, ly, rot, darken) => {
      ctx.save();
      ctx.translate(lx, -33 + bob + ly);
      ctx.rotate(rot);
      this.drawCelTaperedLimb(ctx, 0, 0, 0, 23, 5.2, 3.5, darken ? '#581c87' : '#6b4c7a', '#3b0764', 1);
      this.drawCelBoot(ctx, 0.5, 29, 8.8, 5.5, darken ? '#eab308' : '#fef08a', '#ffffff', '#fde047');
      ctx.restore();
    };
    drawOpalLeg(-6 + legs.backX, legs.backY, legs.backRot, true);
    drawOpalLeg(6.5 + legs.frontX, legs.frontY, legs.frontRot, false);

    // 3. Mint Halter Top -> Deep-Teal Corset -> Long Mint Front Tabard Skirt w/ Big YELLOW 5-Pt Star!
    ctx.fillStyle = '#5eead4';
    ctx.beginPath();
    ctx.moveTo(-13, -74 + bob);
    ctx.quadraticCurveTo(0, -76 + bob, 13, -74 + bob);
    ctx.lineTo(11, -55 + bob);
    ctx.lineTo(-11, -55 + bob);
    ctx.closePath();
    ctx.fill();
    // Teal corset waist
    ctx.fillStyle = '#115e59';
    ctx.beginPath();
    ctx.moveTo(-11.5, -55 + bob);
    ctx.lineTo(11.5, -55 + bob);
    ctx.lineTo(9.5, -42 + bob);
    ctx.lineTo(0.5, -39 + bob);
    ctx.lineTo(-9.5, -42 + bob);
    ctx.closePath();
    ctx.fill();
    // Long flowing mint tabard skirt down to knees + translucent opalescent side veils + Yellow Star
    ctx.fillStyle = 'rgba(165, 243, 252, 0.45)';
    ctx.beginPath();
    ctx.moveTo(-10, -43 + bob);
    ctx.quadraticCurveTo(-20 + swX * 0.3, -28 + bob, -17 + swX * 0.45, -14 + bob + swY * 0.2);
    ctx.lineTo(-9 + swX * 0.2, -16 + bob);
    ctx.closePath();
    ctx.moveTo(10, -43 + bob);
    ctx.quadraticCurveTo(19 + swX * 0.2, -28 + bob, 16 + swX * 0.35, -15 + bob + swY * 0.2);
    ctx.lineTo(9 + swX * 0.15, -16 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5eead4';
    ctx.strokeStyle = '#0f766e';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-10, -43 + bob);
    ctx.lineTo(10, -43 + bob);
    ctx.quadraticCurveTo(13, -24 + bob, 11 + swX * 0.2, -13 + bob);
    ctx.lineTo(-10 + swX * 0.2, -13 + bob);
    ctx.quadraticCurveTo(-12, -24 + bob, -10, -43 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    this.drawMiniStar(ctx, 1.5, -26 + bob, 9.2);

    // Amethyst Chest Gem framed in dark purple diamond/ring cutout
    ctx.fillStyle = '#a855f7';
    this.drawMiniStar(ctx, 1.2, -64 + bob, 5.2);
    ctx.fillStyle = '#f3e8ff';
    this.drawMiniStar(ctx, 0.4, -65 + bob, 2.0);

    // 4. Sculpted Neck & Graceful Opal Cel Face
    this.drawCelTaperedLimb(ctx, 0, -73 + bob, 0.5, -78 + bob, 3.6, 3.2, '#d8b4fe', '#a855f7', 1);
    this.drawCelFace(ctx, {
      cx: 0.5, cy: -85.5 + bob, rx: 11.5, ry: 12.6,
      skin: '#ddd6fe', shadow: '#c4b5fd',
      eyeY: -85.5 + bob, eyeXBack: -2.0, eyeXFront: 5.5, eyeW: 2.3, eyeH: 2.8,
      irisCol: '#06b6d4', browCol: '#6366f1',
      noseStyle: 'pointed', noseX: 5.4, noseY: -83.5 + bob,
      mouthY: -78 + bob, mouthStyle: 'smirk',
      gemForehead: { shape: 'oval', col: '#ffffff', x: 1, y: -92.5 + bob, w: 2.6, h: 3.5 }
    });

    // Parted Cream Bangs Framing Forehead Gem
    ctx.fillStyle = '#fef9c3';
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-12.5, -84 + bob);
    ctx.quadraticCurveTo(-11, -98 + bob, 0.5, -96 + bob);
    ctx.quadraticCurveTo(12, -97 + bob, 12.5, -83 + bob);
    ctx.quadraticCurveTo(7.5, -90.5 + bob, 0.5, -92 + bob);
    ctx.quadraticCurveTo(-7.5, -90.5 + bob, -12.5, -84 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 5. FOUR LILAC ARMS + Ornate Gold-Hilted Aqua/Periwinkle Greatbow (Sky-Aim Volley on L!)
    const mOpal = this.getCharacterMotionState();
    const comboOpal = this.attackCombo || 0;
    const isSkyRain = (actionType === 'skill');
    const isFiring = (actionType === 'punch' || actionType === 'throw' || isSkyRain);
    const oPull = isFiring ? (isSkyRain ? 12 : (comboOpal === 2 ? 4 : 8)) : Math.sin(mOpal.t * 2.6) * 2.5;
    const bowX = isSkyRain ? (18 + strike * 8) : (25 + strike * 11 + oPull * 0.35);
    const bowY = isSkyRain ? (-76 + bob - Math.sin(animP * Math.PI) * 10) : (-58 + bob + (comboOpal === 2 && isFiring ? -8 : 0));
    const drawPull = -10 - strike * 18 - oPull;

    this.drawArticulatedArm(ctx, 10, -70 + bob, 19, -66 + bob - (isSkyRain ? 10 : 0), bowX, bowY - 12, '#2dd4bf', '#ddd6fe', 5.8, 4.6, '#ddd6fe', 3.7);
    this.drawArticulatedArm(ctx, 10, -56 + bob, 17, -56 + bob - (isSkyRain ? 8 : 0), bowX, bowY + 12, '#2dd4bf', '#ddd6fe', 5.8, 4.6, '#ddd6fe', 3.7);
    this.drawArticulatedArm(ctx, -10, -70 + bob, -2, -62 + bob, bowX + drawPull, bowY - 2, '#0d9488', '#ddd6fe', 5.8, 4.6, '#ddd6fe', 3.7);
    this.drawArticulatedArm(ctx, -10, -56 + bob, -2, -56 + bob, bowX + drawPull, bowY + 2, '#0d9488', '#ddd6fe', 5.8, 4.6, '#ddd6fe', 3.7);

    ctx.save();
    ctx.translate(bowX, bowY);
    if (isSkyRain) ctx.rotate(-0.78);
    else if (isFiring && comboOpal === 2) ctx.rotate(-0.18);
    else if (isFiring && comboOpal === 1) ctx.rotate(0.10);
    // Angled aqua & periwinkle bow limbs + gold grip handle
    ctx.strokeStyle = '#6366f1';
    ctx.lineWidth = 5.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(10, -49);
    ctx.lineTo(-4, -22);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-4, 22);
    ctx.lineTo(10, 49);
    ctx.stroke();
    ctx.strokeStyle = '#5eead4';
    ctx.lineWidth = 3.2;
    ctx.stroke();
    // Gold center bow grip
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(-5, -10, 7, 20, 3); ctx.fill(); ctx.stroke();
    // Drawn luminous bowstring + glowing opalescent fletched light arrow
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.45)';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(10, -49); ctx.lineTo(drawPull, 0); ctx.lineTo(10, 49);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(10, -49); ctx.lineTo(drawPull, 0); ctx.lineTo(10, 49);
    ctx.stroke();
    this.drawCelTaperedLimb(ctx, drawPull, 0, 38, 0, 2.2, 2.0, '#67e8f9');
    // Glowing feather fletching at nock
    ctx.fillStyle = '#c084fc';
    ctx.beginPath();
    ctx.moveTo(drawPull, 0); ctx.lineTo(drawPull - 7, -5.5); ctx.lineTo(drawPull + 3, 0); ctx.lineTo(drawPull - 7, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(33, -7); ctx.lineTo(49, 0); ctx.lineTo(33, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    this.drawMiniStar(ctx, 44, 0, 4.8);
    ctx.restore();
  },

  // --- 8. MALACHITE (Lapis + Jasper) ---
  drawMalachite(ctx, bob, animP, actionType) {
    const legs = this.getLegKinematics(animP, actionType);
    const hair = this.getHairSway(animP, actionType);
    const strike = (actionType === 'punch' || actionType === 'throw' || actionType === 'skill') ? this.getStrikeCurve(animP) : 0;

    // 1. BACK LAYER: Twin Sweeping Translucent Hydro-Ice Wings (LEFT & RIGHT!) & Wild Mint-Cream Lion Mane
    const swX = hair.swayX * 0.9;
    const swY = hair.swayY * 0.55;
    const wFlap = Math.sin((typeof performance !== 'undefined' ? performance.now() : Date.now()) / 240) * 6;
    ctx.save();
    // Rear-left billowing hydro wing
    const wGradL = ctx.createLinearGradient(-16, -65 + bob, -66, -110 + bob);
    wGradL.addColorStop(0, 'rgba(14, 165, 233, 0.78)');
    wGradL.addColorStop(0.6, 'rgba(56, 189, 248, 0.68)');
    wGradL.addColorStop(1, 'rgba(224, 242, 254, 0.82)');
    ctx.fillStyle = wGradL;
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-16, -65 + bob);
    ctx.bezierCurveTo(-62 + swX * 0.6, -114 + bob + wFlap, -72 + swX, -42 + bob + swY - wFlap * 0.5, -24, -44 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Seafoam inner wing ripple vein (left)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-22, -60 + bob);
    ctx.quadraticCurveTo(-48 + swX * 0.5, -84 + bob + wFlap * 0.7, -56 + swX * 0.7, -64 + bob);
    ctx.stroke();

    // Symmetric right billowing hydro wing!
    const wGradR = ctx.createLinearGradient(16, -65 + bob, 66, -108 + bob);
    wGradR.addColorStop(0, 'rgba(14, 165, 233, 0.72)');
    wGradR.addColorStop(0.6, 'rgba(56, 189, 248, 0.62)');
    wGradR.addColorStop(1, 'rgba(224, 242, 254, 0.78)');
    ctx.fillStyle = wGradR;
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(16, -65 + bob);
    ctx.bezierCurveTo(58 + swX * 0.4, -110 + bob - wFlap, 66 + swX * 0.6, -42 + bob + swY + wFlap * 0.5, 22, -46 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#a7f3d0';
    ctx.beginPath();
    ctx.moveTo(8, -108 + bob);
    ctx.bezierCurveTo(-10, -126 + bob, -34 + swX * 0.5, -110 + bob, -31 + swX * 0.8, -88 + bob);
    ctx.bezierCurveTo(-45 + swX, -70 + bob, -35 + swX * 1.1, -46 + bob + swY, -42 + swX * 1.3, -24 + bob + swY);
    ctx.bezierCurveTo(-24 + swX, -22 + bob, -12 + swX * 0.6, -38 + bob, -4, -56 + bob);
    ctx.lineTo(10, -90 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6ee7b7';
    ctx.beginPath();
    ctx.moveTo(-12, -104 + bob);
    ctx.bezierCurveTo(-28 + swX * 0.6, -80 + bob, -22 + swX * 0.9, -54 + bob, -31 + swX, -30 + bob + swY);
    ctx.bezierCurveTo(-20 + swX * 0.7, -50 + bob, -16 + swX * 0.5, -76 + bob, -4, -92 + bob);
    ctx.closePath();
    ctx.fill();

    // 2. Four Gripping Monstrous Claw Hand-Feet on the Ground (NO boots — matches Malachite.png!)
    const drawMalachiteHandFoot = (lx, ly, rot, darken) => {
      ctx.save();
      ctx.translate(lx, -25 + bob + ly);
      ctx.rotate(rot);
      this.drawCelTaperedLimb(ctx, 0, 0, 0, 19, 6.4, 5.2, darken ? '#0f766e' : '#2dd4bf', '#064e3b', 1);
      // Splayed clawed spider-hand palm + fingers gripping ground
      ctx.fillStyle = darken ? '#0d9488' : '#5eead4';
      ctx.strokeStyle = '#064e3b';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 21, 9.5, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (const fx of [-6.5, -2, 2.5, 7]) {
        ctx.beginPath(); ctx.moveTo(fx - 1.5, 22); ctx.lineTo(fx, 27); ctx.lineTo(fx + 2, 22); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    };
    drawMalachiteHandFoot(-21 + legs.backX * 0.8, legs.backY, legs.backRot, true);
    drawMalachiteHandFoot(-7.5 + legs.backX, legs.backY, legs.backRot, false);
    drawMalachiteHandFoot(7 + legs.frontX * 0.8, legs.frontY, legs.frontRot, true);
    drawMalachiteHandFoot(21 + legs.frontX, legs.frontY, legs.frontRot, false);
    // Frothing glacial mist pool swirling beneath Malachite's four gripping hand-feet
    ctx.fillStyle = 'rgba(186, 230, 253, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 34, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3. Monstrous Neon-Mint Juggernaut Torso w/ Dark-Teal X-Halter, Swirls & Yellow Diamond Belt
    ctx.fillStyle = '#5eead4';
    ctx.strokeStyle = '#064e3b';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-26, -77 + bob);
    ctx.quadraticCurveTo(0, -82 + bob, 26, -77 + bob);
    ctx.bezierCurveTo(25, -54 + bob, 21, -34 + bob, 16, -24 + bob);
    ctx.quadraticCurveTo(0, -21 + bob, -16, -24 + bob);
    ctx.bezierCurveTo(-21, -34 + bob, -25, -54 + bob, -26, -77 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Dark forest-green X-halter top & tiger markings
    ctx.fillStyle = '#065f46';
    ctx.beginPath();
    ctx.moveTo(-21, -77 + bob); ctx.lineTo(0, -56 + bob); ctx.lineTo(21, -77 + bob);
    ctx.lineTo(14, -55 + bob); ctx.lineTo(15, -35 + bob); ctx.lineTo(-15, -35 + bob); ctx.lineTo(-14, -55 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0f766e';
    ctx.beginPath();
    ctx.moveTo(-25, -67 + bob); ctx.lineTo(-9, -68 + bob); ctx.lineTo(-11, -61 + bob); ctx.lineTo(-24, -61 + bob); ctx.closePath();
    ctx.moveTo(25, -60 + bob); ctx.lineTo(9, -58 + bob); ctx.lineTo(10, -52 + bob); ctx.lineTo(24, -53 + bob); ctx.closePath();
    ctx.fill();
    // Yellow Diamond Belt
    ctx.fillStyle = '#fde047';
    this.drawDiamondInsignia(ctx, 1, -39 + bob, 8.0);

    // 4. Hydro-Ice Clawed Thrashing Arms (BOTH colossal arms thrash & slam on J/K/L!)
    const mMal = this.getCharacterMotionState();
    const malSwF = mMal.armSwingF * 14;
    const malSwB = mMal.armSwingB * 14;
    const isMalSkill = (actionType === 'skill');
    const isMalThrow = (actionType === 'throw');
    const reach = strike * (isMalThrow ? 42 : 34);
    const rearReach = (isMalSkill || isMalThrow || (actionType === 'punch' && (this.attackCombo || 0) >= 1)) ? strike * 36 : 0;
    const malLift = isMalSkill ? -Math.sin(animP * Math.PI) * 26 : 0;
    this.drawArticulatedArm(ctx, -18, -72 + bob, -26 - malSwB * 0.4 + rearReach * 0.7, -68 + bob + malLift * 0.6, -24 - malSwB + rearReach * 1.45, -50 + bob + malSwB * 0.35 + malLift, '#2dd4bf', '#0f766e', 10.5, 8.5, '#0d9488', 8);
    this.drawArticulatedArm(ctx, 18, -72 + bob, 26 + reach * 0.5 + malSwF * 0.4, -66 + bob + malLift * 0.5, 34 + reach + malSwF, -48 + bob - strike * 8 + malSwF * 0.35 + malLift, '#2dd4bf', '#0f766e', 10.5, 8.5, '#0d9488', 8.5);
    if (reach > 6) {
      // Glowing glacial claw-sheath aura on leading hand!
      ctx.fillStyle = 'rgba(204, 251, 241, 0.78)';
      ctx.beginPath();
      ctx.moveTo(36 + reach, -56 + bob + malLift);
      ctx.lineTo(54 + reach, -48 + bob + malLift);
      ctx.lineTo(36 + reach, -40 + bob + malLift);
      ctx.closePath();
      ctx.fill();
    }

    // 5. Fierce Cel Face (`drawCelFace`) with Jasper Orange Nose Gem & All 6 Neon-Lime Eyes!
    this.drawCelTaperedLimb(ctx, 0, -76 + bob, 0.5, -81 + bob, 7.5, 6.8, '#0d9488', '#0f766e', 1);
    this.drawCelFace(ctx, {
      cx: 0.5, cy: -91 + bob, rx: 17.5, ry: 15.8,
      skin: '#0d9488', shadow: '#065f46',
      eyeY: -90 + bob, eyeXBack: -5, eyeXFront: 7, eyeW: 2.3, eyeH: 2.5,
      irisCol: '#a3e635', scleraCol: '#042f2e', browCol: '#022c22',
      noseStyle: 'none', noseX: 3.5, noseY: -86.5 + bob,
      mouthY: -80 + bob, mouthStyle: 'battle',
      extraEyes: [
        { x: -8.5, y: -96 + bob, w: 2.1, h: 2.2, iris: '#a3e635' },
        { x: 0.5, y: -96 + bob, w: 2.1, h: 2.2, iris: '#a3e635' },
        { x: 9.5, y: -96 + bob, w: 2.1, h: 2.2, iris: '#a3e635' },
        { x: 0.8, y: -89.5 + bob, w: 2.1, h: 2.2, iris: '#a3e635' }
      ]
    });

    // Swept mint-cream widow's peak crown with crisp contour + bright specular glint
    ctx.fillStyle = '#a7f3d0';
    ctx.strokeStyle = '#064e3b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-17.5, -96 + bob);
    ctx.bezierCurveTo(-18, -116 + bob, 4, -120 + bob, 17, -102 + bob);
    ctx.quadraticCurveTo(4, -106 + bob, 0.5, -101 + bob);
    ctx.quadraticCurveTo(-8, -106 + bob, -17.5, -96 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ecfdf5';
    ctx.beginPath();
    ctx.ellipse(-2, -110 + bob, 7.2, 2.2, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Jasper's Orange Crystal Nose Gem + Rim
    ctx.fillStyle = '#ea580c';
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0.5, -88.5 + bob);
    ctx.lineTo(8.5, -86.5 + bob);
    ctx.lineTo(3, -83 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fdba74';
    ctx.beginPath();
    ctx.arc(3.2, -86.8 + bob, 1.2, 0, Math.PI * 2);
    ctx.fill();
  },

  // --- 9. RAINBOW QUARTZ CLASSIC (Rose + Pearl) ---
  drawRainbowQuartzClassic(ctx, bob, animP, actionType) {
    const legs = this.getLegKinematics(animP, actionType);
    const hair = this.getHairSway(animP, actionType);
    const strike = (actionType === 'punch' || actionType === 'throw' || actionType === 'skill') ? this.getStrikeCurve(animP) : 0;

    // 1. BACK LAYER: Voluminous 80s Cascading Blonde & Pastel-Rose Spiral Mane
    const swX = hair.swayX * 0.88;
    const swY = hair.swayY * 0.5;
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.moveTo(6, -96 + bob);
    ctx.bezierCurveTo(-14, -104 + bob, -28 + swX * 0.5, -86 + bob, -24 + swX * 0.8, -64 + bob + swY);
    ctx.bezierCurveTo(-34 + swX, -46 + bob + swY, -22 + swX * 1.1, -24 + bob + swY, -28 + swX * 1.3, -12 + bob + swY);
    ctx.bezierCurveTo(-14 + swX, -10 + bob, -4 + swX * 0.6, -24 + bob, 4, -46 + bob);
    ctx.lineTo(8, -80 + bob);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fbcfe8';
    ctx.beginPath();
    ctx.moveTo(-6, -90 + bob);
    ctx.bezierCurveTo(-22 + swX * 0.6, -72 + bob, -16 + swX * 0.9, -46 + bob, -22 + swX, -20 + bob + swY);
    ctx.bezierCurveTo(-14 + swX * 0.8, -20 + bob, -10 + swX * 0.6, -44 + bob, -2, -76 + bob);
    ctx.closePath();
    ctx.fill();

    // 2. Pink Tights + Scrunched Hot-Pink & Lavender Leg Warmers + Bare Toes (matches Rainbow Quartz.webp!)
    const drawClassicLeg = (lx, ly, rot, darken) => {
      ctx.save();
      ctx.translate(lx, -31 + bob + ly);
      ctx.rotate(rot);
      this.drawCelTaperedLimb(ctx, 0, 0, 0, 14, 5.2, 4.2, darken ? '#f472b6' : '#f9a8d4', '#db2777', 1);
      // Scrunched 80s leg warmer layers
      ctx.fillStyle = darken ? '#9333ea' : '#c084fc';
      ctx.beginPath(); ctx.ellipse(0, 13.5, 5.8, 3.0, 0, 0, Math.PI * 2); ctx.fill();
      this.drawCelTaperedLimb(ctx, 0, 14, 0, 23, 5.6, 5.0, darken ? '#db2777' : '#ec4899', '#9d174d', 1);
      // Pointed bare dancer foot
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath(); ctx.ellipse(1.5, 26, 6.2, 2.7, 0.15, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };
    drawClassicLeg(-6 + legs.backX, legs.backY, legs.backRot, true);
    drawClassicLeg(6.5 + legs.frontX, legs.frontY, legs.frontRot, false);

    // White Strapless Leotard + Translucent Cyan Off-Shoulder Wrap Veil + Teal Sash Belt (matches Rainbow Quartz.webp!)
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-13, -70 + bob);
    ctx.quadraticCurveTo(0, -72 + bob, 13, -70 + bob);
    ctx.quadraticCurveTo(13, -52 + bob, 10, -32 + bob);
    ctx.quadraticCurveTo(0, -29 + bob, -10, -32 + bob);
    ctx.quadraticCurveTo(-13, -52 + bob, -13, -70 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Translucent cyan wrap veil across bust/shoulders
    ctx.fillStyle = 'rgba(103, 232, 249, 0.65)';
    ctx.beginPath();
    ctx.moveTo(-15, -68 + bob);
    ctx.quadraticCurveTo(0, -61 + bob, 15, -68 + bob);
    ctx.lineTo(14, -56 + bob);
    ctx.quadraticCurveTo(0, -50 + bob, -14, -56 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#14b8a6';
    ctx.beginPath(); ctx.ellipse(0, -45 + bob, 12.5, 3.6, -0.05, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fda4af';
    this.drawMiniStar(ctx, 1, -37.5 + bob, 5.0);

    // 3. Sculpted Neck & Graceful Cel Face + 4 Expressive Eyes + Lavender-Violet Eye Mask!
    this.drawCelTaperedLimb(ctx, 0, -69 + bob, 0.5, -74 + bob, 3.8, 3.3, '#fed7aa', '#fdba74', 1);
    this.drawCelFace(ctx, {
      cx: 0.5, cy: -81 + bob, rx: 11.8, ry: 12.6,
      skin: '#fed7aa', shadow: '#fdba74',
      eyeY: -78.5 + bob, eyeXBack: -2.0, eyeXFront: 5.5, eyeW: 2.3, eyeH: 2.6,
      irisCol: '#38bdf8', browCol: '#9d174d',
      noseStyle: 'pointed', noseX: 5.2, noseY: -80 + bob,
      mouthY: -74.5 + bob, mouthStyle: 'grin',
      gemForehead: { shape: 'oval', col: '#ffffff', x: 1, y: -88 + bob, w: 2.6, h: 3.4 },
      extraEyes: [
        { x: -2.5, y: -83.5 + bob, w: 2.1, h: 2.3, iris: '#f43f5e' },
        { x: 5.5, y: -83.5 + bob, w: 2.1, h: 2.3, iris: '#f43f5e' }
      ]
    });
    // Signature Lavender-Violet Translucent Eye Mask!
    ctx.fillStyle = 'rgba(167, 139, 250, 0.52)';
    ctx.strokeStyle = '#7c3aed';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(2, -81 + bob, 11.2, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Feathered 80s Blonde-Pink Crown Bangs + Crisp Cel Outline & Specular Crest
    ctx.fillStyle = '#fbcfe8';
    ctx.strokeStyle = '#9d174d';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-12.5, -83 + bob);
    ctx.bezierCurveTo(-14, -99 + bob, 2, -103 + bob, 13.5, -92 + bob);
    ctx.quadraticCurveTo(2, -90.5 + bob, -12.5, -83 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff1f2';
    ctx.beginPath();
    ctx.ellipse(-1, -95.5 + bob, 5.2, 1.8, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // 4. Articulated Dancer Arms + Flowing 80s Neon-Prism Ribbons + Gleaming Fencing Foil
    const mRC = this.getCharacterMotionState();
    const rcB = mRC.armSwingB * 12;
    const rcF = mRC.armSwingF * 12;
    const rearRx = -22 - rcB;
    const rearRy = -84 + bob + rcB * 0.3;
    this.drawArticulatedArm(ctx, -10, -64 + bob, -18 - rcB * 0.4, -72 + bob, rearRx, rearRy, '#fed7aa', '#fed7aa', 6, 4.8, '#fed7aa', 3.8);
    // Flowing translucent 80s neon-prism dancer ribbon streaming from rear wrist
    ctx.save();
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.72)';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(rearRx, rearRy);
    ctx.bezierCurveTo(rearRx - 16 + swX * 0.6, rearRy + 12, rearRx - 8 + swX, rearRy + 30 + swY, rearRx - 22 + swX * 1.1, rearRy + 42 + swY);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.78)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(rearRx, rearRy);
    ctx.bezierCurveTo(rearRx - 12 + swX * 0.5, rearRy + 16, rearRx - 14 + swX * 0.9, rearRy + 28 + swY, rearRx - 20 + swX, rearRy + 40 + swY);
    ctx.stroke();
    ctx.restore();

    const handX = 14 + strike * 18 + rcF * 0.55;
    const handY = -52 + bob - strike * 4 + rcF * 0.35;
    this.drawArticulatedArm(ctx, 10, -64 + bob, 14 + strike * 8 + rcF * 0.25, -56 + bob, handX, handY, '#fed7aa', '#fed7aa', 6.4, 5.2, '#fed7aa', 4);

    ctx.save();
    ctx.translate(handX, handY);
    ctx.rotate(mRC.armSwingF * 0.14);
    // Prismatic rainbow aura edge along fencing foil
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.45)';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(4, -1); ctx.lineTo(39 + strike * 12, -8 + strike * 6);
    ctx.stroke();
    this.drawCelTaperedLimb(ctx, 0, 0, 40 + strike * 12, -8 + strike * 6, 2.5, 0.8, '#f8fafc', '#cbd5e1', 1);
    ctx.fillStyle = '#f43f5e';
    ctx.strokeStyle = '#881337';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(0, 0, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fde047';
    this.drawMiniStar(ctx, 0, 0, 3.2);
    ctx.fillStyle = '#ffffff';
    this.drawMiniStar(ctx, 40 + strike * 12, -8 + strike * 6, 4.0);
    ctx.restore();
  },

  // --- CANONICAL FUSION COMBAT VFX (Combo-Aware Kinetic Slashes, Elemental Bursts & Starbursts) ---
  drawFusionAttackVisuals(ctx, bob, fusion, animP = 0.5) {
    if (this.attackPhase === 'startup') return;
    const fid = fusion.id;
    const strike = Math.max(0.2, this.getStrikeCurve(animP));
    const combo = this.attackCombo || 0;
    const glow = fusion.glowColor || '#ffffff';
    const base = fusion.color || '#f472b6';
    const isSkillL = (this.attackType === 'L' || this.actionType === 'skill');
    const isSpecialK = (this.attackType === 'K' || this.actionType === 'throw');
    const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const fTheme = FUSION_AFTERIMAGE_THEMES[fid];
    const fusionSmearPal = {
      outer: fTheme ? fTheme.fill : 'rgba(244, 114, 182, 0.44)',
      mid: base,
      core: glow,
      spark: '#fde047'
    };
    ctx.save();

    if (this.attackType === 'J' && this.attackVariant && this.attackVariant !== 'neutral') {
      this.drawActiveWeaponSmear(ctx, bob, fusionSmearPal, animP, 1.15);
      ctx.restore();
      return;
    }

    if (this.attackType === 'J' && (this.attackPhase === 'active' || this.isFinisherSwing)) {
      this.drawActiveWeaponSmear(ctx, bob, fusionSmearPal, animP, 1.12);
    }

    if (fid === 'stevonnie') {
      // Multi-angle Rose-sword crescent waves + Rose Petal Storm + Shield Resonance Ring
      const startA = combo % 2 === 1 ? Math.PI * 0.52 : -Math.PI * 0.58;
      const endA = combo % 2 === 1 ? -Math.PI * 0.52 : Math.PI * 0.46;
      this.drawCrescentSlash(ctx, 28 + strike * 16, -46 + bob, (isSkillL ? 68 : 50 + (combo % 3) * 6) + strike * 12, startA, endA, 'rgba(244, 114, 182, 0.48)', '#f43f5e', '#ffffff', isSkillL ? 22 : 17);
      if (isSkillL || isSpecialK || combo >= 2) {
        this.drawCrescentSlash(ctx, 24 + strike * 12, -46 + bob, (isSkillL ? 54 : 38) + strike * 10, -endA * 0.85, -startA * 0.85, 'rgba(253, 224, 71, 0.35)', '#fb7185', '#fde047', 12);
      }
      this.drawSpeedLines(ctx, 16, -46 + bob, 54 * strike, 26, 5, '#fb7185');
      this.drawCelStarBurst(ctx, 64 + strike * 14, -46 + bob, isSkillL ? 19 : 13, '#ffffff', '#fde047', 5, animP * 2.5);
      for (let p = 0; p < (isSkillL ? 6 : 3); p++) {
        const pa = animP * 4 + p * 1.1;
        ctx.fillStyle = p % 2 === 0 ? '#fbcfe8' : '#f472b6';
        ctx.beginPath();
        ctx.ellipse(42 + strike * 20 + Math.cos(pa) * 18, -48 + bob + Math.sin(pa) * 24, 5, 2.4, pa, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (fid === 'smoky') {
      // Triple spinning yo-yo whirlwind trails, vacuum cyclone rings & star shockwave
      const rot = now / 24;
      ctx.save();
      ctx.translate(36 + strike * 20, -42 + bob);
      ctx.rotate(rot);
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.82)';
      ctx.lineWidth = isSkillL ? 5.6 : 4.2;
      ctx.beginPath();
      ctx.arc(0, 0, (isSkillL ? 54 : 38 + (combo % 3) * 5) + strike * 12, 0, Math.PI * 1.72);
      ctx.stroke();
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.arc(0, 0, (isSkillL ? 42 : 28) + strike * 10, 0.8, Math.PI * 2.2);
      ctx.stroke();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, (isSkillL ? 28 : 19) + strike * 8, 0.3, Math.PI * 1.5);
      ctx.stroke();
      ctx.restore();
      if (isSkillL) {
        // Funnel cyclone drafts
        ctx.strokeStyle = 'rgba(233, 213, 255, 0.65)';
        ctx.lineWidth = 2.6;
        for (let cy = -10; cy >= -78; cy -= 17) {
          ctx.beginPath();
          ctx.ellipse(38 + strike * 14, cy + bob, 22 + (-cy) * 0.45, 7, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      this.drawSpeedLines(ctx, 16, -42 + bob, 54 * strike, 30, 5, '#c084fc');
      this.drawCelStarBurst(ctx, 64 + strike * 18, -42 + bob, isSkillL ? 20 : 13, '#ffffff', '#fde047', 5, rot * 0.3);
    } else if (fid === 'rainbow2') {
      // Prismatic 6-Band Rainbow Umbrella-Blaster Beam + Orbiting Pastel Starbursts
      const colors = ['#f43f5e', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#a855f7'];
      for (let i = 0; i < colors.length; i++) {
        ctx.strokeStyle = colors[i];
        ctx.lineWidth = isSkillL ? 4.2 : 2.8;
        ctx.beginPath();
        ctx.arc(24 + strike * 14, -48 + bob, (isSkillL ? 46 : 34) + i * 4.2, -Math.PI * 0.46, Math.PI * 0.42);
        ctx.stroke();
      }
      if (isSkillL || isSpecialK || combo >= 2) {
        // Zero-alloc 5-band pastel rainbow prism fan (replaces per-frame createLinearGradient!)
        const beamLen = (isSkillL ? 136 : 98) + strike * 22;
        const bands = ['rgba(244,63,94,0.58)', 'rgba(250,204,21,0.68)', 'rgba(255,255,255,0.9)', 'rgba(56,189,248,0.68)', 'rgba(168,85,247,0.58)'];
        for (let b = 0; b < 5; b++) {
          const yTop = -68 + b * 8;
          ctx.fillStyle = bands[b];
          ctx.beginPath();
          ctx.moveTo(42, -52 + bob);
          ctx.lineTo(42 + beamLen, yTop + bob);
          ctx.lineTo(42 + beamLen, yTop + 9 + bob);
          ctx.closePath();
          ctx.fill();
        }
      }
      this.drawCelStarBurst(ctx, 68 + strike * 16, -48 + bob, isSpecialK || isSkillL ? 19 : 13, '#ffffff', '#fde047', 5, animP * 3);
      this.drawCelStarBurst(ctx, 50 + strike * 10, -72 + bob, 9, '#ffffff', '#38bdf8', 4, -animP * 2);
    } else if (fid === 'sunstone') {
      // Blazing Multi-Ring Solar Fire Crown Shockwave & Radial Impact Flames
      const crX = 50 + strike * 20;
      const crY = isSkillL ? -8 + bob : -44 + bob;
      const crR = isSkillL ? 44 : (24 + (combo % 3) * 4);
      // Outer shockwave ring
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
      ctx.lineWidth = isSkillL ? 4.5 : 3.0;
      ctx.beginPath();
      ctx.arc(crX, crY, crR * 1.48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      for (let s = 0; s < 16; s++) {
        const a = (s * Math.PI / 8) + animP;
        const r = (s % 2 === 0) ? crR * 1.5 : crR * 0.65;
        if (s === 0) ctx.moveTo(crX + Math.cos(a) * r, crY + Math.sin(a) * r);
        else ctx.lineTo(crX + Math.cos(a) * r, crY + Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      for (let s = 0; s < 12; s++) {
        const a = (s * Math.PI / 6) - animP;
        const r = (s % 2 === 0) ? crR * 0.98 : crR * 0.44;
        if (s === 0) ctx.moveTo(crX + Math.cos(a) * r, crY + Math.sin(a) * r);
        else ctx.lineTo(crX + Math.cos(a) * r, crY + Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      this.drawSpeedLines(ctx, 18, crY, 54 * strike, 28, 5, '#fb923c');
      this.drawCelImpactPuff(ctx, crX, crY, isSkillL ? 28 : 17, '#ffffff');
      this.drawCelStarBurst(ctx, crX + 18, crY - 6, isSkillL ? 21 : 14, '#ffffff', '#fde047', 5, animP * 2);
    } else if (fid === 'sugilite') {
      // Colossal violet wrecking-ball cataclysm wave + crackling purple lightning + tectonic ground rings
      this.drawCrescentSlash(ctx, 36 + strike * 16, -40 + bob, (isSkillL ? 82 : 66) + strike * 16, -Math.PI * 0.68, Math.PI * 0.48, 'rgba(126, 34, 206, 0.58)', '#7e22ce', '#e9d5ff', 24);
      this.drawCrescentSlash(ctx, 32 + strike * 12, -40 + bob, (isSkillL ? 62 : 48) + strike * 12, -Math.PI * 0.55, Math.PI * 0.32, 'rgba(232, 121, 249, 0.42)', '#d946ef', '#fde047', 12);
      // Crackling lightning bolts
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(26, -72 + bob); ctx.lineTo(52 + strike * 12, -46 + bob); ctx.lineTo(44 + strike * 10, -24 + bob); ctx.lineTo(74 + strike * 18, -6 + bob);
      ctx.stroke();
      if (isSkillL || combo >= 2) {
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.ellipse(58 + strike * 12, -2, 42 + strike * 14, 11, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      this.drawSpeedLines(ctx, 20, -40 + bob, 66 * strike, 38, 6, '#c084fc');
      this.drawCelStarBurst(ctx, 72 + strike * 16, -40 + bob, isSkillL ? 22 : 14, '#ffffff', '#c084fc', 5, animP);
    } else if (fid === 'sardonyx') {
      // Grand theatrical hammer shockwave, golden spotlight beams & diamond star glints
      if (isSkillL || isSpecialK) {
        ctx.fillStyle = 'rgba(253, 224, 71, 0.28)';
        ctx.beginPath();
        ctx.moveTo(56 + strike * 10, -120 + bob);
        ctx.lineTo(14 + strike * 8, 4);
        ctx.lineTo(96 + strike * 16, 4);
        ctx.closePath();
        ctx.fill();
      }
      this.drawCrescentSlash(ctx, 32 + strike * 14, -46 + bob, (isSkillL ? 72 : 56) + strike * 14, -Math.PI * 0.72, Math.PI * 0.38, 'rgba(251, 146, 60, 0.54)', '#fb7185', '#fde047', 20);
      this.drawCrescentSlash(ctx, 28 + strike * 10, -46 + bob, 42 + strike * 10, -Math.PI * 0.55, Math.PI * 0.25, 'rgba(253, 224, 71, 0.42)', '#f59e0b', '#ffffff', 11);
      this.drawCelStarBurst(ctx, 68 + strike * 14, -54 + bob, isSkillL ? 19 : 14, '#ffffff', '#fde047', 4, animP * 2);
      this.drawCelStarBurst(ctx, 48 + strike * 10, -78 + bob, 11, '#ffffff', '#fb7185', 4, 0.4);
      this.drawCelStarBurst(ctx, 78 + strike * 12, -26 + bob, 10, '#ffffff', '#fde047', 4, -0.4);
    } else if (fid === 'opal') {
      // Radiant opalescent starlight arrow volleys + bowstring resonance rings
      const spreadAngles = isSkillL ? [-0.26, -0.13, 0, 0.13, 0.26] : (isSpecialK || combo >= 2 ? [-0.15, 0, 0.15] : [0]);
      for (const ang of spreadAngles) {
        const len = (isSkillL ? 88 : 62) + strike * 32;
        const ex = 24 + Math.cos(ang) * len;
        const ey = -58 + bob + Math.sin(ang) * len;
        ctx.strokeStyle = 'rgba(129, 140, 248, 0.55)';
        ctx.lineWidth = isSkillL ? 7.5 : 5.5;
        ctx.beginPath(); ctx.moveTo(24, -58 + bob); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(24, -58 + bob); ctx.lineTo(ex, ey); ctx.stroke();
        this.drawCelStarBurst(ctx, ex, ey, isSkillL ? 13 : 10, '#ffffff', '#67e8f9', 4, animP * 2);
      }
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.85)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(36 + strike * 8, -58 + bob, 8, 26, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (fid === 'malachite') {
      // Abyssal surging hydro-frost tidal claws + jagged erupting ice shards
      this.drawCrescentSlash(ctx, 34 + strike * 16, -46 + bob, (isSkillL ? 74 : 58) + strike * 16, -Math.PI * 0.58, Math.PI * 0.48, 'rgba(45, 212, 191, 0.58)', '#0d9488', '#ccfbf1', 20);
      this.drawCrescentSlash(ctx, 28 + strike * 12, -46 + bob, (isSkillL ? 56 : 42) + strike * 12, Math.PI * 0.48, -Math.PI * 0.52, 'rgba(56, 189, 248, 0.48)', '#0284c7', '#ffffff', 13);
      // Erupting glacial ice spikes ahead of swipe
      ctx.fillStyle = 'rgba(186, 230, 253, 0.88)';
      ctx.strokeStyle = '#0f766e';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < (isSkillL ? 4 : 2); i++) {
        const ix = 50 + strike * 16 + i * 14;
        const ih = 26 + (i % 2) * 14;
        ctx.beginPath();
        ctx.moveTo(ix - 6, -4); ctx.lineTo(ix, -4 - ih); ctx.lineTo(ix + 6, -4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      this.drawSpeedLines(ctx, 22, -46 + bob, 60 * strike, 32, 5, '#2dd4bf');
      this.drawCelStarBurst(ctx, 70 + strike * 16, -46 + bob, isSkillL ? 19 : 14, '#ffffff', '#2dd4bf', 4, animP);
    } else {
      // Rainbow Quartz Classic: Graceful 80s neon-prism fencing ribbons + rose starburst mandala
      const pCols = ['#f472b6', '#fde047', '#38bdf8', '#c084fc'];
      this.drawCrescentSlash(ctx, 28 + strike * 14, -48 + bob, (isSkillL ? 64 : 48) + strike * 12, -Math.PI * 0.52, Math.PI * 0.48, 'rgba(251, 207, 232, 0.48)', base, glow, isSkillL ? 19 : 15);
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = pCols[i];
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(26 + strike * 10, -48 + bob, 32 + i * 8 + strike * 8, -Math.PI * 0.4 + i * 0.12, Math.PI * 0.4 + i * 0.12);
        ctx.stroke();
      }
      this.drawSpeedLines(ctx, 16, -48 + bob, 52 * strike, 26, 5, glow);
      this.drawCelStarBurst(ctx, 64 + strike * 14, -48 + bob, isSkillL ? 18 : 13, '#ffffff', '#f472b6', 5, animP * 2);
    }

    ctx.restore();
  }
});
