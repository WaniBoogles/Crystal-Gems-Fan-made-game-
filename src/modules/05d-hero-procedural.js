// PlayerHero — Procedural Gem Character Renderers, Dodge/Fallen & Attack Visuals
Object.assign(PlayerHero.prototype, {

  drawSteven(ctx, bob, animP = 0, actionType = '') {
    const motion = this.getCharacterMotionState();
    const isPink = this.isPinkOverdrive;
    const skinColor = isPink ? '#ff6097' : '#fde0d7';
    const jacketColor = isPink ? '#ff1493' : '#f472b6';
    const shirtColor = isPink ? '#be185d' : '#18181b';
    const pantsColor = isPink ? '#be185d' : '#2563eb';
    const cuffColor = isPink ? '#f43f5e' : '#93c5fd';
    const hairColor = isPink ? '#be123c' : '#26151c';
    const hairSheen = isPink ? '#fb7185' : '#462633';
    const eyeColor = isPink ? '#ffffff' : '#1e1233';

    const legs = this.getLegKinematics(animP, actionType);
    const hair = this.getHairSway(animP, actionType);
    const strike = this.getStrikeCurve(animP);
    const combo = this.attackCombo;
    const isPunch = (actionType === 'punch');
    const isShieldThrown = (actionType === 'throw' && animP > 0.25);
    const isShieldWindup = (actionType === 'throw' && animP <= 0.25);
    const isShieldStance = (actionType === 'shield');

    // Helper to draw one tapered lineless cel jean leg + cuffed hem + curved flip-flop
    const drawStevenLeg = (lx, ly, rot, darken) => {
      ctx.save();
      ctx.translate(lx, -22 + bob + ly);
      ctx.rotate(rot);
      this.drawCelTaperedLimb(ctx, 0, 0, 0, 12.5, 5.6, 4.8, darken ? (isPink ? '#9d174d' : '#1d4ed8') : pantsColor, isPink ? '#831843' : '#1e3a8a', 1);
      ctx.fillStyle = cuffColor;
      ctx.beginPath(); ctx.ellipse(0, 13, 5.4, 2.3, 0, 0, Math.PI * 2); ctx.fill();
      this.drawCelTaperedLimb(ctx, 0, 14, 0, 19.5, 4.0, 3.3, skinColor, '#dba895', 1);
      this.drawCelBoot(ctx, 0.5, 22, 8.8, 3.2, '#ef4444', '#fca5a5');
      ctx.restore();
    };

    // 1. Articulated Jeans & Flip-Flops (Back leg then Front leg)
    drawStevenLeg(-8 + legs.backX, legs.backY, legs.backRot, true);
    drawStevenLeg(7 + legs.frontX, legs.frontY, legs.frontRot, false);

    // 2. Rear / Left Counter-Balance Arm (Draws behind torso!)
    if (isPunch && combo === 0) {
      // Left arm pulls Rose's Shield back to rear hip for punch torque!
      const pullBack = Math.max(0, strike) * 8;
      this.drawArticulatedArm(ctx, -12, -45 + bob, -19 - pullBack * 0.5, -38 + bob, -16 - pullBack, -30 + bob, shirtColor, skinColor, 8.5, 7, skinColor, 4.5);
      ctx.save();
      ctx.translate(-18 - pullBack, -30 + bob);
      ctx.fillStyle = 'rgba(255, 96, 151, 0.85)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 14, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (isShieldStance && this.bubbleTimer > 0) {
      // Joyful arms-outstretched Bubble/Cookie summon pose!
      this.drawArticulatedArm(ctx, -14, -46 + bob, -23, -52 + bob, -28, -60 + bob, shirtColor, skinColor, 8.5, 7, skinColor, 5);
    } else {
      // Natural continuous swing + pink varsity jacket sleeve with curved white cuff & idle Rose-Bubble bracelet glint
      const armSwing = motion.armSwingB * 14;
      this.drawArticulatedArm(ctx, -13, -45 + bob, -17 - armSwing * 0.55, -36 + bob + Math.abs(armSwing) * 0.15, -15 - armSwing, -28 + bob, jacketColor, jacketColor, 8.5, 7, skinColor, 4.5);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-19 - armSwing, -31 + bob);
      ctx.quadraticCurveTo(-15 - armSwing, -29 + bob, -11 - armSwing, -31 + bob);
      ctx.stroke();
      // Soft luminous pink Rose-Bubble shield aura pulsing softly on Steven's guard wrist
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 96, 151, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(-15 - armSwing, -28 + bob, 6.2 + Math.sin(Date.now() / 160) * 1.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Future Pink Varsity Jacket (Contoured Lapels + Ribbed Collar/Hem + Crisp Ink Outlines!) over Black Star Tee
    const ink = isPink ? '#831843' : '#1a1218';
    ctx.fillStyle = shirtColor;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-17, -51 + bob);
    ctx.lineTo(17, -51 + bob);
    ctx.quadraticCurveTo(19, -35 + bob, 16, -20 + bob);
    ctx.lineTo(-16, -20 + bob);
    ctx.quadraticCurveTo(-19, -35 + bob, -17, -51 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Open pink varsity jacket sculpted panels with crisp cartoon outline (Steven.png!)
    ctx.fillStyle = jacketColor;
    ctx.beginPath();
    ctx.moveTo(-19, -51 + bob);
    ctx.quadraticCurveTo(-22, -37 + bob, -18, -21 + bob);
    ctx.lineTo(-9, -21 + bob);
    ctx.quadraticCurveTo(-10, -37 + bob, -10, -53 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(19, -51 + bob);
    ctx.quadraticCurveTo(22, -37 + bob, 18, -21 + bob);
    ctx.lineTo(9, -21 + bob);
    ctx.quadraticCurveTo(10, -37 + bob, 10, -53 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Crisp white varsity collar & ribbed hem trim
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-15, -53 + bob); ctx.quadraticCurveTo(-12, -55 + bob, -9, -51 + bob);
    ctx.moveTo(15, -53 + bob); ctx.quadraticCurveTo(12, -55 + bob, 9, -51 + bob);
    ctx.moveTo(-18, -21 + bob); ctx.lineTo(-9, -21 + bob);
    ctx.moveTo(9, -21 + bob); ctx.lineTo(18, -21 + bob);
    ctx.stroke();

    // Bold 5-Pointed Gold Star on center black chest
    ctx.fillStyle = '#fde047';
    this.drawMiniStar(ctx, 1, -37 + bob, 8.8);

    // 4. Unified Sculpted 5-Lobe Cloud-Curl Silhouette with Crisp Ink Outline (Steven.png!)
    const hx = hair.swayX * 0.45;
    const hy = hair.swayY * 0.35;
    ctx.fillStyle = hairColor;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-17, -56 + bob);
    ctx.bezierCurveTo(-26 + hx, -58 + bob + hy, -27 + hx, -71 + bob + hy, -19 + hx * 0.8, -74 + bob + hy);
    ctx.bezierCurveTo(-23 + hx, -84 + bob + hy, -12 + hx * 0.6, -91 + bob + hy, -3 + hx * 0.4, -86 + bob + hy);
    ctx.bezierCurveTo(1 + hx * 0.3, -95 + bob + hy, 15 + hx * 0.3, -93 + bob + hy, 15 + hx * 0.2, -83 + bob + hy);
    ctx.bezierCurveTo(24 + hx * 0.2, -82 + bob + hy, 25, -69 + bob + hy, 18, -65 + bob);
    ctx.quadraticCurveTo(21, -59 + bob, 15, -55 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 5. Sculpted Cel Face & Jaw with Warm Shading & Crisp Ink Outline (Show-Accurate Future Steven!)
    ctx.fillStyle = skinColor;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0.5, -61.5 + bob, 15.6, 14.8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Subtle lower-left cel face shading crescent
    ctx.save();
    ctx.clip();
    ctx.fillStyle = isPink ? 'rgba(190, 24, 93, 0.28)' : 'rgba(205, 135, 110, 0.24)';
    ctx.beginPath();
    ctx.ellipse(-4, -55 + bob, 14, 12, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // Warm rosy cheek blushes
    ctx.fillStyle = isPink ? 'rgba(255, 255, 255, 0.25)' : 'rgba(244, 114, 182, 0.28)';
    ctx.beginPath(); ctx.ellipse(-7.5, -57.5 + bob, 3.3, 1.9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(9.5, -57.5 + bob, 3.0, 1.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(0.5, -61.5 + bob, 15.6, 14.8, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Sculpted Front Hairline & Soft Top Curl Overhang + Inner Spiral Accents!
    ctx.fillStyle = hairColor;
    ctx.beginPath();
    ctx.moveTo(-16, -64 + bob);
    ctx.quadraticCurveTo(-14, -75 + bob, -5, -73 + bob);
    ctx.quadraticCurveTo(1, -78 + bob, 7.5, -74 + bob);
    ctx.quadraticCurveTo(13.5, -76 + bob, 16, -68 + bob);
    ctx.lineTo(16, -77 + bob);
    ctx.lineTo(-17, -77 + bob);
    ctx.closePath();
    ctx.fill();

    // Warm cocoa sheen & sculpted inner C-curl swirls
    ctx.strokeStyle = hairSheen;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-8 + hx * 0.4, -80 + bob + hy, 4.5, Math.PI * 0.8, Math.PI * 2.05);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(5 + hx * 0.3, -83 + bob + hy, 5, Math.PI * 0.9, Math.PI * 2.15);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-16 + hx * 0.6, -67 + bob + hy, 4, Math.PI * 0.6, Math.PI * 1.85);
    ctx.stroke();

    // Cute rounded cartoon nose
    ctx.strokeStyle = isPink ? '#9d174d' : '#a86b58';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(2.4, -58.5 + bob, 2.0, -Math.PI * 0.4, Math.PI * 0.55);
    ctx.stroke();

    // 6. Crisp Expressive Cartoon Eyes (Separate paths — zero bridge artifact!)
    const mood = this.getFaceMood();
    if (mood === 'hurt') {
      this.drawHeroHurtEye(ctx, -4.2, -63.0 + bob, 3.4, isPink ? '#ffffff' : '#26151c', 1);
      this.drawHeroHurtEye(ctx, 6.2, -63.0 + bob, 3.4, isPink ? '#ffffff' : '#26151c', -1);
    } else if (this.isBlinking && !isPink && mood !== 'fierce' && mood !== 'guard') {
      ctx.strokeStyle = '#26151c';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(-4.2, -62.5 + bob, 3.6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.arc(6.2, -62.5 + bob, 3.6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    } else {
      for (const [ex, px] of [[-4.2, -3.5], [6.2, 6.8]]) {
        ctx.fillStyle = isPink ? '#ff1493' : '#ffffff';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.ellipse(ex, -63.5 + bob, 3.8, 4.9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = eyeColor;
        ctx.beginPath();
        ctx.ellipse(px, -63.0 + bob, 2.5, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();

        if (!isPink) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(px + 0.8, -64.4 + bob, 1.35, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(px - 0.9, -61.8 + bob, 0.65, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    // Dynamic Eyebrows (Fierce angled, guard braced, hurt furrowed, cheerful arch on idle/happy)
    ctx.strokeStyle = isPink ? '#ffffff' : '#26151c';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    if (mood === 'fierce' || mood === 'guard') {
      ctx.moveTo(-8.8, -71 + bob); ctx.lineTo(-1.2, -68.6 + bob);
      ctx.moveTo(2.4, -68.6 + bob); ctx.lineTo(10.5, -71 + bob);
    } else if (mood === 'hurt') {
      ctx.moveTo(-8.5, -69 + bob); ctx.lineTo(-1.5, -71.5 + bob);
      ctx.moveTo(2.5, -71.5 + bob); ctx.lineTo(10.2, -69 + bob);
    } else {
      ctx.moveTo(-8.5, -70 + bob); ctx.quadraticCurveTo(-4.2, -72.8 + bob, -0.5, -70 + bob);
      ctx.moveTo(2.5, -70 + bob); ctx.quadraticCurveTo(6.5, -72.8 + bob, 10.5, -70 + bob);
    }
    ctx.stroke();

    // 7. Signature Steven Mouth (Hurt grimace, Guard grit, Battle shout, or Open Smile)
    if (mood === 'hurt') {
      this.drawHeroHurtMouth(ctx, 1.0, -52.0 + bob, isPink ? '#ffffff' : '#881337', 5.2);
    } else if (mood === 'guard') {
      ctx.strokeStyle = isPink ? '#ffffff' : '#26151c';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-3.8, -52.5 + bob); ctx.lineTo(5.8, -53.2 + bob);
      ctx.stroke();
    } else {
      ctx.fillStyle = isPink ? '#ffffff' : '#881337';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-5.5, -54.5 + bob);
      ctx.quadraticCurveTo(1.2, -53.2 + bob, 7.2, -54.8 + bob);
      ctx.quadraticCurveTo(1.0, -45.5 + bob, -5.5, -54.5 + bob);
      ctx.fill();
      ctx.stroke();

      if (!isPink) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(-4.8, -54.2 + bob);
        ctx.lineTo(6.4, -54.5 + bob);
        ctx.quadraticCurveTo(1.0, -51.0 + bob, -4.8, -54.2 + bob);
        ctx.fill();
        ctx.fillStyle = '#f472b6';
        ctx.beginPath();
        ctx.arc(1.0, -48.5 + bob, 2.8, Math.PI, 0);
        ctx.fill();
      }
    }

    // 8. Articulated Lead Arm & Rose's Shield Choreography (Distinct 4-Hit Shield-Brawler!)
    if (isPunch) {
      if (combo === 0) {
        // Hit 1: Snappy Star-Fist Cross with Pink Quartz Knuckle Burst!
        const reach = strike * 26;
        const fistX = 20 + reach;
        const fistY = -41 + bob - Math.max(0, strike) * 2;
        this.drawArticulatedArm(ctx, 10, -44 + bob, 15 + reach * 0.45, -42 + bob, fistX, fistY, jacketColor, skinColor, 8.8, 7.2, skinColor, 6.2);
        if (strike > 0.1) {
          ctx.fillStyle = 'rgba(255, 96, 151, 0.55)';
          ctx.beginPath(); ctx.arc(fistX + 2, fistY, 9.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fde047';
          this.drawMiniStar(ctx, fistX + 7, fistY, 6.5);
        }
      } else if (combo === 1) {
        // Hit 2: Wide Spinning Rose-Shield Backhand Slash!
        const sweep = strike * 30;
        const shX = 16 + sweep;
        const shY = -40 + bob - sweep * 0.12;
        this.drawArticulatedArm(ctx, 10, -44 + bob, 12 + sweep * 0.45, -45 + bob, shX, shY, jacketColor, skinColor, 8.8, 7.2);
        ctx.save();
        ctx.translate(shX, shY);
        ctx.rotate(animP * Math.PI * 2.5);
        ctx.fillStyle = 'rgba(255, 96, 151, 0.92)';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(0, 0, 18.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#be185d';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, Math.PI * 1.5); ctx.stroke();
        ctx.fillStyle = '#fde047';
        this.drawMiniStar(ctx, 0, 0, 7.2);
        ctx.restore();
      } else if (combo === 2) {
        // Hit 3: Leaping Rising Star-Shield Skyward Uppercut!
        const lift = Math.max(-6, strike * 34);
        const shX = 18 + Math.max(0, strike) * 14;
        const shY = -44 + bob - lift;
        this.drawArticulatedArm(ctx, 10, -45 + bob, 15 + Math.max(0, strike) * 6, -46 + bob - lift * 0.45, shX, shY, jacketColor, skinColor, 9, 7.5);
        ctx.save();
        ctx.translate(shX, shY);
        ctx.rotate(-0.35 + animP * 1.2);
        ctx.fillStyle = 'rgba(255, 96, 151, 0.96)';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.arc(0, 0, 20.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fde047';
        this.drawMiniStar(ctx, 0, 0, 8.8);
        ctx.restore();
      } else {
        // Hit 4: PINK DIAMOND PULSE — Double-Hand Forward Radiant Star Thrust!
        const push = Math.max(0, strike) * 32;
        this.drawArticulatedArm(ctx, -8, -45 + bob, 6 + push * 0.4, -44 + bob, 20 + push, -42 + bob, jacketColor, skinColor, 8.5, 7, skinColor, 5.5);
        this.drawArticulatedArm(ctx, 10, -44 + bob, 16 + push * 0.45, -40 + bob, 24 + push, -38 + bob, jacketColor, skinColor, 8.8, 7.2, skinColor, 5.8);
        ctx.save();
        ctx.translate(28 + push, -40 + bob);
        ctx.fillStyle = 'rgba(255, 96, 151, 0.45)';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(0, 0, 23 + Math.sin(animP * Math.PI) * 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        this.drawCelStarBurst(ctx, 0, 0, 15, '#ffffff', '#ff6097', 5, animP * 2);
        ctx.restore();
      }
    } else if (isShieldWindup) {
      // Discus Coil Across Chest before hurling Rose's Shield!
      this.drawArticulatedArm(ctx, 10, -44 + bob, 2, -40 + bob, -8, -38 + bob, jacketColor, skinColor, 8.8, 7.2);
      ctx.save();
      ctx.translate(-8, -38 + bob);
      ctx.fillStyle = 'rgba(255, 96, 151, 0.92)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(0, 0, 17, 9, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    } else if (isShieldThrown) {
      // Dynamic Discus Release Follow-Through!
      const ext = Math.sin(((animP - 0.25) / 0.75) * Math.PI) * 12;
      this.drawArticulatedArm(ctx, 10, -44 + bob, 19 + ext * 0.5, -43 + bob, 27 + ext, -41 + bob, jacketColor, skinColor, 8.8, 7.2, skinColor, 5.8);
    } else if (isShieldStance && this.bubbleTimer > 0) {
      // Right arm raised high in Bubble Summon pose!
      this.drawArticulatedArm(ctx, 12, -46 + bob, 21, -52 + bob, 27, -60 + bob, jacketColor, skinColor, 8.5, 7, skinColor, 5);
    } else {
      // Ready Forearm holding Show-Accurate Translucent Rose's Shield cleanly off to the side so star tee shines!
      const fSw = motion.armSwingF * 10;
      const shieldX = (isShieldStance ? 21 : 19) + fSw * 0.45;
      const shieldY = (isShieldStance ? -36 : -31) + bob + fSw * 0.25;
      this.drawArticulatedArm(ctx, 11, -44 + bob, 15 + fSw * 0.25, -38 + bob, shieldX, shieldY, jacketColor, jacketColor, 8.5, 7.0);
      ctx.save();
      ctx.fillStyle = 'rgba(244, 114, 182, 0.78)';
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.arc(shieldX, shieldY, 15.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(shieldX, shieldY, 11.2, 0.3, Math.PI * 1.85); ctx.stroke();

      ctx.strokeStyle = '#be185d';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(shieldX, shieldY, 6.8, 0, Math.PI * 1.65); ctx.stroke();

      // Faceted pink diamond center core
      ctx.fillStyle = '#e11d48';
      ctx.strokeStyle = '#fbcfe8';
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.arc(shieldX, shieldY, 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  },

  // --- SHOW-ACCURATE GARNET ---
  drawGarnet(ctx, bob, animP = 0, actionType = '') {
    const motion = this.getCharacterMotionState();
    const legs = this.getLegKinematics(animP, actionType);
    const hair = this.getHairSway(animP, actionType);
    const strike = this.getStrikeCurve(animP);
    const combo = this.attackCombo;
    const isPunch = (actionType === 'punch');
    const isRocketLaunched = (actionType === 'throw' && animP > 0.25);
    const isRocketWindup = (actionType === 'throw' && animP <= 0.25);
    const isSeismicSlam = (actionType === 'skill');

    // Helper for Garnet's Era 3 crimson banded boxing gauntlet with gold star wrist plate (Garnet.webp!)
    const ink = '#170a1c';
    const drawArmoredGauntlet = (gx, gy, angle, isRuby) => {
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(angle);
      ctx.scale(0.88, 0.88);
      // Crimson-red gauntlet shell with dark plum bands
      ctx.fillStyle = isRuby ? '#dc2626' : '#be123c';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-13, -12, 27, 24, 7);
      ctx.fill();
      ctx.stroke();
      // Signature dark-crimson gauntlet cuff band
      ctx.fillStyle = '#4c0519';
      ctx.fillRect(-10, -11, 5, 22);
      // Knuckle plates & magenta gem knuckles
      ctx.fillStyle = '#ec4899';
      for (const ky of [-7, -2.5, 2.5, 7]) {
        ctx.beginPath();
        ctx.ellipse(12, ky, 3.2, 2.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Iconic bright gold 5-point star plate on wrist
      ctx.fillStyle = '#facc15';
      this.drawMiniStar(ctx, -1, 0, 7.2);
      ctx.restore();
    };

    // 1. Era 3 Powerful Dark-Navy Bodysuit Legs w/ Hot-Pink Toe/Heel Accents (Garnet.webp!)
    const drawGarnetLeg = (lx, ly, rot, darken) => {
      ctx.save();
      ctx.translate(lx, -36 + bob + ly);
      ctx.rotate(rot);
      this.drawCelTaperedLimb(ctx, 0, 0, 0, 29, 8.2, 4.6, darken ? '#090624' : '#0f0a3c', '#050314', 1);
      // Pointed dark-navy boot with hot-pink toe cap & heel flash
      ctx.fillStyle = darken ? '#090624' : '#0f0a3c';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-4.5, 28);
      ctx.lineTo(5, 28);
      ctx.lineTo(11.5, 35.5);
      ctx.lineTo(-5.5, 35.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ec4899';
      ctx.beginPath();
      ctx.moveTo(5.5, 31); ctx.lineTo(11.5, 35.5); ctx.lineTo(5.5, 35.5); ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    drawGarnetLeg(-8.5 + legs.backX, legs.backY, legs.backRot, true);
    drawGarnetLeg(8.5 + legs.frontX, legs.frontY, legs.frontRot, false);

    // 2. Rear Left Ruby Arm (slender magenta-plum upper arm into massive crimson gauntlet!)
    if (isPunch && combo === 0) {
      const jab = strike * 34;
      this.drawArticulatedArm(ctx, -12, -62 + bob, 2 + jab * 0.45, -58 + bob, 16 + jab, -56 + bob, '#9d3b7d', '#9d3b7d', 5.8, 5.2);
      drawArmoredGauntlet(16 + jab, -56 + bob, 0, true);
    } else if (!isSeismicSlam && !(isPunch && combo === 2)) {
      const weaveB = motion.armSwingB * 12;
      const guardX = ((isPunch && combo === 1) ? -22 : -18) + weaveB * 0.5;
      const guardY = ((isPunch && combo === 1) ? -52 : -49) + bob + weaveB * 0.35;
      this.drawArticulatedArm(ctx, -15, -64 + bob, -21 + weaveB * 0.3, -55 + bob, guardX, guardY, '#9d3b7d', '#9d3b7d', 5.6, 5.0);
      drawArmoredGauntlet(guardX, guardY, -0.35, true);
    }

    // 3. Era 3 Split Indigo/Magenta Hourglass Waist + Hot-Pink Chevron Chest & Puff Shoulders (Garnet.webp!)
    // Curvy dark-navy hips
    ctx.fillStyle = '#0f0a3c';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-11, -44 + bob);
    ctx.lineTo(11, -44 + bob);
    ctx.quadraticCurveTo(19, -37 + bob, 17, -29 + bob);
    ctx.lineTo(-17, -29 + bob);
    ctx.quadraticCurveTo(-19, -37 + bob, -11, -44 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Split indigo/plum waist corset
    ctx.fillStyle = '#1e1b5e';
    ctx.beginPath();
    ctx.moveTo(-10, -56 + bob); ctx.lineTo(0, -56 + bob); ctx.lineTo(0, -41 + bob); ctx.lineTo(-12, -41 + bob); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#701a5c';
    ctx.beginPath();
    ctx.moveTo(0, -56 + bob); ctx.lineTo(10, -56 + bob); ctx.lineTo(12, -41 + bob); ctx.lineTo(0, -41 + bob); ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Hot-pink & light-pink chevron chest top (matches Garnet.webp!)
    ctx.fillStyle = '#f43f8e';
    ctx.beginPath();
    ctx.ellipse(0, -61 + bob, 14.5, 9.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f9a8d4';
    ctx.beginPath();
    ctx.moveTo(-12, -64 + bob);
    ctx.quadraticCurveTo(0, -70 + bob, 12, -64 + bob);
    ctx.lineTo(7, -58 + bob);
    ctx.lineTo(0, -63 + bob);
    ctx.lineTo(-7, -58 + bob);
    ctx.closePath();
    ctx.fill();

    // Iconic Hot-Pink Puffed Shoulder Pads
    ctx.fillStyle = '#ec4899';
    ctx.beginPath();
    ctx.ellipse(-15.5, -66 + bob, 8.2, 7.0, -0.3, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(15.5, -66 + bob, 8.2, 7.0, 0.3, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // 4. Signature Rounded-Cube Dark-Plum Afro (Garnet.webp!)
    const afroShift = hair.swayX * 0.35;
    ctx.save();
    ctx.translate(afroShift, hair.swayY * 0.25);
    ctx.fillStyle = '#231126';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.roundRect(-23, -118 + bob, 46, 47, 15);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#361a3b';
    ctx.beginPath();
    ctx.roundRect(-19, -114 + bob, 38, 12, 8);
    ctx.fill();
    ctx.restore();

    // 5. Sculpted Magenta-Plum Jaw & Mood-Aware Garnet Expression
    const mood = this.getFaceMood();
    ctx.fillStyle = '#9d3b7d';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10.5, -88 + bob);
    ctx.lineTo(10.5, -88 + bob);
    ctx.lineTo(9.5, -73 + bob);
    ctx.quadraticCurveTo(0, -69 + bob, -9.5, -73 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (mood === 'hurt') {
      this.drawHeroHurtMouth(ctx, 1, -76.5 + bob, '#3b0726', 4.8);
    } else if (mood === 'guard') {
      ctx.strokeStyle = '#3b0726';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(-3.5, -76 + bob); ctx.lineTo(5.5, -76.5 + bob); ctx.stroke();
    } else if (mood === 'fierce') {
      // Gritted battle teeth
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(-4.2, -78.5 + bob, 9.6, 3.8, 1.5);
      ctx.fill(); ctx.stroke();
    } else {
      // Confident toothy Garnet smile
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(1, -76.5 + bob, 5.2, 2.5, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 6. ICONIC ERA 3 GOLDEN-ORANGE 5-POINT STAR VISOR (Zero-alloc 2-tone cel fill!)
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#9a3412';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -101 + bob);
    ctx.lineTo(5.5, -91.5 + bob);
    ctx.lineTo(16.5, -92.5 + bob);
    ctx.lineTo(9.5, -84.5 + bob);
    ctx.lineTo(12, -76 + bob);
    ctx.lineTo(0, -82 + bob);
    ctx.lineTo(-12, -76 + bob);
    ctx.lineTo(-9.5, -84.5 + bob);
    ctx.lineTo(-16.5, -92.5 + bob);
    ctx.lineTo(-5.5, -91.5 + bob);
    ctx.closePath();
    ctx.fill();
    // Lower-right cel visor shadow band
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(16.5, -92.5 + bob);
    ctx.lineTo(9.5, -84.5 + bob);
    ctx.lineTo(12, -76 + bob);
    ctx.lineTo(0, -82 + bob);
    ctx.lineTo(-12, -76 + bob);
    ctx.lineTo(3, -86.5 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -101 + bob);
    ctx.lineTo(5.5, -91.5 + bob);
    ctx.lineTo(16.5, -92.5 + bob);
    ctx.lineTo(9.5, -84.5 + bob);
    ctx.lineTo(12, -76 + bob);
    ctx.lineTo(0, -82 + bob);
    ctx.lineTo(-12, -76 + bob);
    ctx.lineTo(-9.5, -84.5 + bob);
    ctx.lineTo(-16.5, -92.5 + bob);
    ctx.lineTo(-5.5, -91.5 + bob);
    ctx.closePath();
    ctx.stroke();

    // Crisp specular shine across star visor
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.moveTo(-3, -97 + bob);
    ctx.lineTo(2, -97 + bob);
    ctx.lineTo(-4, -84 + bob);
    ctx.lineTo(-8, -86 + bob);
    ctx.closePath();
    ctx.fill();

    // 7. Kinetic Boxer Gauntlet Action Poses
    if (isSeismicSlam) {
      const slamProgress = Math.max(0, this.getStrikeCurve(animP));
      const slamY = -44 + slamProgress * 34;
      this.drawArticulatedArm(ctx, -16, -64 + bob, -28, -50 + bob, -22, slamY, '#9d3b7d', '#9d3b7d', 6.2, 5.5);
      this.drawArticulatedArm(ctx, 16, -64 + bob, 28, -50 + bob, 22, slamY, '#9d3b7d', '#9d3b7d', 6.2, 5.5);
      drawArmoredGauntlet(-22, slamY + 6, Math.PI * 0.45, true);
      drawArmoredGauntlet(22, slamY + 6, Math.PI * 0.55, false);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-48, 0); ctx.lineTo(-20, -10); ctx.lineTo(20, -10); ctx.lineTo(48, 0);
      ctx.stroke();
    } else if (isRocketWindup) {
      this.drawArticulatedArm(ctx, 14, -62 + bob, 4, -56 + bob, -2, -52 + bob, '#9d3b7d', '#9d3b7d', 6, 5.2);
      drawArmoredGauntlet(2, -52 + bob, -0.2, false);
    } else if (isRocketLaunched) {
      // Sleek twin wrist-rocket jet recoil + glowing ruby/sapphire launch flare
      this.drawArticulatedArm(ctx, 14, -62 + bob, 20, -56 + bob, 26, -54 + bob, '#9d3b7d', '#78350f', 6.2, 5.4);
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(24, -61 + bob); ctx.lineTo(48, -54 + bob); ctx.lineTo(24, -47 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(24, -57 + bob); ctx.lineTo(39, -54 + bob); ctx.lineTo(24, -51 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(34, -54 + bob, 5, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (isPunch) {
      if (combo === 0) {
        const jab = strike * 34;
        drawArmoredGauntlet(20 + jab, -56 + bob, -0.04, true);
        this.drawArticulatedArm(ctx, 14, -62 + bob, 10, -50 + bob, 8, -58 + bob, '#9d3b7d', '#9d3b7d', 5.8, 5.2);
        drawArmoredGauntlet(10, -58 + bob, -0.45, false);
      } else if (combo === 1) {
        const hook = strike * 32;
        const gy = -50 + bob - Math.max(0, strike) * 12;
        this.drawArticulatedArm(ctx, 14, -62 + bob, 18 + hook * 0.45, -48 + bob, 22 + hook, gy, '#9d3b7d', '#9d3b7d', 6.2, 5.5);
        drawArmoredGauntlet(26 + hook, gy, -0.28 * Math.max(0, strike), false);
      } else if (combo === 2) {
        // Hit 3: SHORYU UPPERCUT! Skyward rising golden-spark dragon punch!
        const rise = Math.max(0, strike) * 34;
        const ux = 22 + rise * 0.45;
        const uy = -56 + bob - rise * 1.15;
        this.drawArticulatedArm(ctx, -12, -62 + bob, -16, -48 + bob, -6, -44 + bob, '#9d3b7d', '#9d3b7d', 5.8, 5.2);
        drawArmoredGauntlet(-4, -44 + bob, 0.35, true);
        this.drawArticulatedArm(ctx, 14, -62 + bob, 18 + rise * 0.2, -56 + bob - rise * 0.45, ux, uy, '#9d3b7d', '#9d3b7d', 6.4, 5.6);
        drawArmoredGauntlet(ux + 2, uy - 4, -Math.PI * 0.44, false);
        if (strike > 0.15) {
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(ux + 2, uy - 6, 18, -Math.PI * 0.85, -Math.PI * 0.15);
          ctx.stroke();
        }
      } else {
        // Hit 4: GAUNTLET QUAKE — Two-Handed Overhead Double-Slam!
        const arcP = animP < 0.35 ? -1 + (animP / 0.35) : 1;
        const reach = Math.max(0, strike) * 34;
        const smashY = animP < 0.32 ? (-88 + bob) : (-88 + bob + Math.min(1, (animP - 0.32) / 0.28) * 52);
        const smashAngle = animP < 0.32 ? -1.1 : 0.48;
        this.drawArticulatedArm(ctx, -12, -64 + bob, 6 + reach * 0.4, smashY - 8, 18 + reach, smashY - 4, '#9d3b7d', '#9d3b7d', 6.0, 5.5);
        this.drawArticulatedArm(ctx, 14, -64 + bob, 12 + reach * 0.45, smashY - 4, 24 + reach, smashY + 2, '#9d3b7d', '#9d3b7d', 6.2, 5.5);
        drawArmoredGauntlet(20 + reach + arcP * 2, smashY - 4, smashAngle, true);
        drawArmoredGauntlet(26 + reach + arcP * 2, smashY + 3, smashAngle, false);
      }
    } else {
      const weaveF = motion.armSwingF * 12;
      this.drawArticulatedArm(ctx, 14, -62 + bob, 17 + weaveF * 0.4, -52 + bob, 22 + weaveF, -50 + bob + Math.abs(weaveF) * 0.3, '#9d3b7d', '#9d3b7d', 5.8, 5.2);
      drawArmoredGauntlet(24 + weaveF, -50 + bob + Math.abs(weaveF) * 0.3, -0.1 + motion.armSwingF * 0.15, false);
    }
  },

  // --- SHOW-ACCURATE AMETHYST ---
  drawAmethyst(ctx, bob, animP = 0, actionType = '') {
    if (this.isSpinDashing) {
      this.drawAmethystSpinDash(ctx);
      return;
    }

    const motion = this.getCharacterMotionState();
    const legs = this.getLegKinematics(animP, actionType);
    const hair = this.getHairSway(animP, actionType);
    const strike = this.getStrikeCurve(animP);
    const combo = this.attackCombo;
    const isPunch = (actionType === 'punch');
    const isSkillSlam = (actionType === 'skill');

    // Helper to draw a full-sized braided quartz whip + 8-spiked morningstar flail!
    const drawQuartzWhip = (hx, hy, ctrl1X, ctrl1Y, ctrl2X, ctrl2Y, tipX, tipY, scaleM = 1) => {
      // Outer electric violet cord
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 6 * scaleM;
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.bezierCurveTo(ctrl1X, ctrl1Y, ctrl2X, ctrl2Y, tipX, tipY);
      ctx.stroke();

      // Inner bright lilac braided highlight
      ctx.strokeStyle = '#f3e8ff';
      ctx.lineWidth = 2.2 * scaleM;
      ctx.stroke();

      // Quartz barb nodules along cord
      const midX = (hx + ctrl1X + ctrl2X + tipX) * 0.25;
      const midY = (hy + ctrl1Y + ctrl2Y + tipY) * 0.25;
      ctx.fillStyle = '#7e22ce';
      ctx.beginPath();
      ctx.arc(midX, midY, 3.8 * scaleM, 0, Math.PI * 2);
      ctx.fill();

      // Heavy 8-Spiked Quartz Morningstar Tip
      const starR = 8.5 * scaleM;
      ctx.fillStyle = '#7e22ce';
      ctx.strokeStyle = '#f3e8ff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(tipX, tipY, starR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#c084fc';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 0.9;
      const spin = Date.now() / 160;
      for (let s = 0; s < 8; s++) {
        const sa = (Math.PI * 2 / 8) * s + spin;
        ctx.beginPath();
        ctx.moveTo(tipX + Math.cos(sa) * (starR + 6.5 * scaleM), tipY + Math.sin(sa) * (starR + 6.5 * scaleM));
        ctx.lineTo(tipX + Math.cos(sa + 0.34) * starR, tipY + Math.sin(sa + 0.34) * starR);
        ctx.lineTo(tipX + Math.cos(sa - 0.34) * starR, tipY + Math.sin(sa - 0.34) * starR);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    };

    // 0. LONG, VOLUMINOUS, WILD WAVY PALE-LILAC HAIR MANE (BACK CASCADE — NO CIRCLES!)
    const swX = hair.swayX;
    const swY = hair.swayY;
    // Deep lilac under-wave shadow layer
    ctx.fillStyle = '#d8b4fe';
    ctx.beginPath();
    ctx.moveTo(-4, -86 + bob);
    ctx.bezierCurveTo(-24, -84 + bob, -31 + swX * 0.5, -66 + bob + swY * 0.4, -25 + swX * 0.7, -50 + bob + swY * 0.5);
    ctx.bezierCurveTo(-34 + swX, -36 + bob + swY, -32 + swX * 1.2, -20 + bob + swY, -22 + swX * 1.3, -12 + bob + swY);
    ctx.quadraticCurveTo(-13 + swX, -18 + bob + swY, -12 + swX * 0.8, -26 + bob + swY);
    ctx.quadraticCurveTo(-5 + swX * 0.6, -15 + bob + swY, 2 + swX * 0.4, -22 + bob + swY);
    ctx.bezierCurveTo(14, -34 + bob, 20, -56 + bob, 14, -78 + bob);
    ctx.closePath();
    ctx.fill();

    // Main lush pale-lilac S-wave cascading mane with crisp cartoon ink outline (Amethyst.jpeg!)
    const ink = '#1e1326';
    ctx.fillStyle = '#dcd4ef';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(2, -88 + bob);
    ctx.bezierCurveTo(-18, -90 + bob, -29 + swX * 0.4, -72 + bob + swY * 0.3, -24 + swX * 0.6, -56 + bob + swY * 0.4);
    ctx.bezierCurveTo(-33 + swX * 0.9, -42 + bob + swY * 0.7, -30 + swX * 1.15, -24 + bob + swY, -19 + swX * 1.2, -14 + bob + swY);
    ctx.quadraticCurveTo(-12 + swX * 0.9, -22 + bob + swY, -10 + swX * 0.8, -30 + bob + swY * 0.7);
    ctx.quadraticCurveTo(-6 + swX * 0.7, -19 + bob + swY, 0 + swX * 0.5, -18 + bob + swY);
    ctx.quadraticCurveTo(6 + swX * 0.3, -28 + bob + swY * 0.5, 6, -38 + bob);
    ctx.bezierCurveTo(18, -42 + bob, 22, -62 + bob, 14, -80 + bob);
    ctx.quadraticCurveTo(10, -88 + bob, 2, -88 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sinuous lavender S-wave strand ribbons + bright specular hair shine inside back mane
    ctx.strokeStyle = '#d8b4fe';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, -80 + bob);
    ctx.bezierCurveTo(-22 + swX * 0.4, -66 + bob, -15 + swX * 0.7, -50 + bob, -23 + swX, -32 + bob + swY * 0.7);
    ctx.moveTo(-6, -74 + bob);
    ctx.bezierCurveTo(-14 + swX * 0.3, -58 + bob, -8 + swX * 0.6, -42 + bob, -14 + swX * 0.8, -24 + bob + swY * 0.7);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.moveTo(-5, -86 + bob);
    ctx.quadraticCurveTo(-18, -80 + bob, -20 + swX * 0.4, -62 + bob);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // 1. Era 3 Star Denim Shorts w/ White Frayed Hems + Tapered Lavender Legs & Lilac Boots
    const drawAmethystLeg = (lx, ly, rot, darken) => {
      ctx.save();
      ctx.translate(lx, -26 + bob + ly);
      ctx.rotate(rot);
      this.drawCelTaperedLimb(ctx, 0, 0, 0, 10, 6.2, 5.5, darken ? '#334155' : '#475569', '#1e293b', 1);
      ctx.fillStyle = '#0f172a';
      this.drawMiniStar(ctx, 0.5, 5, 3.6);
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(-6, 9.5); ctx.lineTo(-3, 12.8); ctx.lineTo(0, 9.5); ctx.lineTo(3, 12.8); ctx.lineTo(6, 9.5); ctx.lineTo(6, 8.2); ctx.lineTo(-6, 8.2);
      ctx.closePath();
      ctx.fill();
      this.drawCelTaperedLimb(ctx, 0, 11, 0, 19, 4.4, 3.8, darken ? '#c084fc' : '#d8b4fe', '#a855f7', 1);
      this.drawCelBoot(ctx, 0.5, 24.5, 9.5, 5.8, darken ? '#7e22ce' : '#9333ea', '#f8fafc');
      ctx.restore();
    };
    drawAmethystLeg(-7 + legs.backX, legs.backY, legs.backRot, true);
    drawAmethystLeg(7 + legs.frontX, legs.frontY, legs.frontRot, false);

    // 2. Rear Left Whip Arm (Either resting coiled whip OR Hit 3 Dual-Whip X-Cleave!)
    if (isPunch && combo === 2) {
      // Hit 3: Left arm whips forward in unison for Twin Morningstar X-Cleave!
      const lash = Math.max(0, strike) * 38;
      this.drawArticulatedArm(ctx, -10, -48 + bob, 4 + lash * 0.35, -54 + bob, 16 + lash * 0.55, -52 + bob, '#d8b4fe', '#d8b4fe', 8, 7, '#d8b4fe', 4.5);
      drawQuartzWhip(16 + lash * 0.55, -52 + bob, 28 + lash * 0.8, -68 + bob, 44 + lash, -28 + bob, 56 + lash * 1.15, -18 + bob, 0.92);
    } else if (!isSkillSlam) {
      const swB = motion.armSwingB * 12;
      this.drawArticulatedArm(ctx, -11, -48 + bob, -17 - swB * 0.4, -40 + bob, -15 - swB, -32 + bob, '#d8b4fe', '#d8b4fe', 7.5, 6.5, '#d8b4fe', 4);
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-15 - swB, -32 + bob);
      ctx.bezierCurveTo(-24 - swB, -26 + bob, -22 - swB, -16 + bob, -16 - swB * 0.7, -15 + bob);
      ctx.stroke();
      ctx.fillStyle = '#7e22ce';
      ctx.beginPath();
      ctx.arc(-16 - swB * 0.7, -15 + bob, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Era 3 Contoured Lavender Shoulders & Asymmetric Cutout Charcoal Tank Top
    ctx.fillStyle = '#d8b4fe';
    ctx.beginPath();
    ctx.moveTo(-13, -56 + bob);
    ctx.quadraticCurveTo(0, -59 + bob, 13, -56 + bob);
    ctx.lineTo(15, -42 + bob);
    ctx.lineTo(-15, -42 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.moveTo(-14, -52 + bob);
    ctx.quadraticCurveTo(0, -49 + bob, 14, -52 + bob);
    ctx.quadraticCurveTo(17, -38 + bob, 14, -25 + bob);
    ctx.lineTo(-14, -25 + bob);
    ctx.quadraticCurveTo(-17, -38 + bob, -14, -52 + bob);
    ctx.closePath();
    ctx.fill();
    // Asymmetric single-shoulder black strap
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.moveTo(-13, -56 + bob); ctx.lineTo(-7.5, -56 + bob); ctx.lineTo(-8.5, -48 + bob); ctx.lineTo(-14, -48 + bob);
    ctx.closePath(); ctx.fill();
    // Sleek charcoal highlight rim + open shoulder glow cutout
    ctx.fillStyle = '#3f3f46';
    ctx.beginPath(); ctx.ellipse(-4, -36 + bob, 8, 2.5, 0.15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d8b4fe';
    ctx.beginPath();
    ctx.arc(10, -50 + bob, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // 4. Hexagonal Faceted Amethyst Gem on Chest
    ctx.fillStyle = '#7e22ce';
    ctx.strokeStyle = '#f3e8ff';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    const cx = 0, cy = -44 + bob, r = 6;
    for (let a = 0; a < 6; a++) {
      const angle = (Math.PI / 3) * a;
      const x = cx + Math.cos(angle) * r;
      const y = cy + Math.sin(angle) * r;
      if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (this.isPinkOverdrive) {
      ctx.fillStyle = '#c084fc';
      this.drawMiniStar(ctx, 0, -44 + bob, 5);
    }

    // 5. Lavender Face with Crisp Outline (Amethyst.jpeg!)
    ctx.fillStyle = '#b895d1';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -66 + bob, 15.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 6. Signature Amethyst Expression (Mood-driven!)
    const mood = this.getFaceMood();
    if (mood === 'hurt') {
      this.drawHeroHurtMouth(ctx, 4.5, -58 + bob, ink, 5.5);
    } else if (mood === 'guard') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(0, -58 + bob); ctx.lineTo(9.5, -59 + bob); ctx.stroke();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-2, -60 + bob);
      ctx.quadraticCurveTo(5, -58.5 + bob, 11.5, -61 + bob);
      ctx.quadraticCurveTo(9, -54 + bob, -1, -55.5 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 7. Expressive Dark Violet Right Eye (with mood & natural blink)
    if (mood === 'hurt') {
      this.drawHeroHurtEye(ctx, 6.5, -66.5 + bob, 3.6, ink, -1);
    } else if (this.isBlinking && mood !== 'fierce' && mood !== 'guard') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(6.5, -66 + bob, 3.8, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(6.5, -67 + bob, 4.4, 5.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath();
      ctx.ellipse(7.2, -66.5 + bob, 2.3, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(8.0, -68.0 + bob, 1.1, 0, Math.PI * 2); ctx.fill();
      if (mood === 'fierce' || mood === 'guard') {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(2.5, -71.5 + bob); ctx.lineTo(11.0, -73.2 + bob);
        ctx.stroke();
      }
    }

    // 8. Sculpted Wavy Front Bangs Sweeping Dramatically OVER Her Left Eye!
    ctx.fillStyle = '#dcd4ef';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(5, -84 + bob);
    ctx.bezierCurveTo(-8, -85 + bob, -19, -73 + bob, -15, -58 + bob);
    ctx.bezierCurveTo(-13, -50 + bob, -18 + swX * 0.25, -42 + bob, -9 + swX * 0.2, -39 + bob);
    ctx.bezierCurveTo(-4, -47 + bob, -7, -55 + bob, -1, -63 + bob);
    ctx.quadraticCurveTo(4, -71 + bob, 5, -84 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 9. Kinetic Lead Arm & Dual Spiked Quartz Whip Action Poses
    if (isSkillSlam) {
      const whipWiggle = Math.sin(animP * Math.PI * 4) * 9;
      this.drawArticulatedArm(ctx, -10, -48 + bob, -18, -56 + bob, -8, -44 + bob, '#d8b4fe', '#d8b4fe', 8, 7, '#d8b4fe', 4.5);
      this.drawArticulatedArm(ctx, 10, -48 + bob, 18, -56 + bob, 16, -42 + bob, '#d8b4fe', '#d8b4fe', 8, 7, '#d8b4fe', 4.5);
      drawQuartzWhip(-8, -44 + bob, -22, -65 + bob, -18 + whipWiggle, -18, 18 + whipWiggle, -2, 0.95);
      drawQuartzWhip(16, -42 + bob, 30, -68 + bob, 44 - whipWiggle, -18, 38 - whipWiggle, -2, 1.0);
      ctx.fillStyle = '#fde047';
      this.drawMiniStar(ctx, 18 + whipWiggle, 0, 9);
      this.drawMiniStar(ctx, 38 - whipWiggle, 0, 9);
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(28, 0, 38, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (isPunch) {
      const lash = Math.max(0, strike) * 44;
      const coil = Math.min(0, strike) * 14;
      if (combo === 0) {
        // Hit 1: High-Snapping S-Curve Whip Crack!
        const hx = 18 + lash * 0.35 + coil;
        const hy = -48 + bob - Math.max(0, strike) * 5;
        this.drawArticulatedArm(ctx, 10, -48 + bob, 14 + lash * 0.18 + coil * 0.5, -52 + bob, hx, hy, '#d8b4fe', '#d8b4fe', 8.5, 7, '#d8b4fe', 5);
        const wave = Math.sin(animP * Math.PI * 2.5) * 14;
        drawQuartzWhip(hx, hy, hx + 14 + lash * 0.3, hy - 18 + wave, hx + 28 + lash * 0.65, hy + 14 - wave, 34 + lash * 1.15 + coil, -38 + bob, 1.0);
      } else if (combo === 1) {
        // Hit 2: Low-Sweeping Rising Diagonal Whip Lash!
        const hx = 18 + lash * 0.35 + coil;
        const hy = -42 + bob + Math.max(0, 1 - animP * 2) * 8;
        this.drawArticulatedArm(ctx, 10, -46 + bob, 14 + lash * 0.18, -40 + bob, hx, hy, '#d8b4fe', '#d8b4fe', 8.5, 7, '#d8b4fe', 5);
        const sweepY = -12 + bob - animP * 44;
        drawQuartzWhip(hx, hy, hx + 16 + lash * 0.3, -10 + bob, hx + 30 + lash * 0.7, sweepY + 12, 36 + lash * 1.15, sweepY, 1.0);
      } else if (combo === 2) {
        // Hit 3: Dual-Whip Twin X-Cleave!
        const hx = 20 + lash * 0.4;
        const hy = -42 + bob;
        this.drawArticulatedArm(ctx, 10, -48 + bob, 15 + lash * 0.2, -42 + bob, hx, hy, '#d8b4fe', '#d8b4fe', 8.5, 7, '#d8b4fe', 5);
        drawQuartzWhip(hx, hy, 32 + lash * 0.65, -14 + bob, 48 + lash * 0.9, -58 + bob, 60 + lash * 1.18, -64 + bob, 1.05);
      } else if (combo === 3) {
        // Hit 4: CARTWHEEL HEEL KICK! High-arcing acrobatic flip-kick + trailing violet whip crescent!
        const kick = Math.max(0, strike);
        this.drawArticulatedArm(ctx, -8, -46 + bob, -18, -32 + bob, -14, -18 + bob, '#d8b4fe', '#d8b4fe', 8, 6.8, '#d8b4fe', 4.6);
        this.drawArticulatedArm(ctx, 10, -48 + bob, 18, -60 + bob, 10, -68 + bob, '#d8b4fe', '#d8b4fe', 8, 6.8, '#d8b4fe', 4.6);
        // Extended high-kick boot arc!
        ctx.save();
        ctx.translate(6, -34 + bob);
        ctx.rotate(-1.25 + kick * 1.15);
        this.drawCelTaperedLimb(ctx, 0, 0, 26, -6, 6.2, 4.5, '#1e1b4b', '#0f172a', 1);
        this.drawCelBoot(ctx, 28, -5, 11, 6.4, '#f8fafc', '#e2e8f0', '#94a3b8');
        ctx.restore();
        this.drawCrescentSlash(ctx, 22, -40 + bob, 36 + kick * 14, -1.5, 0.9, 'rgba(168, 85, 247, 0.45)', '#e879f9', '#ffffff', 12);
      } else {
        // Hit 5: WHIP CYCLONE FINISHER — 360° Twin Swirling Spiked Whip Vortex!
        const spin = animP * Math.PI * 3.5;
        const hx = 18 + Math.cos(spin) * 12;
        const hy = -44 + bob + Math.sin(spin) * 8;
        this.drawArticulatedArm(ctx, 10, -48 + bob, 16, -46 + bob, hx, hy, '#d8b4fe', '#d8b4fe', 8.5, 7, '#d8b4fe', 5);
        drawQuartzWhip(hx, hy, 44 + lash * 0.5, -70 + bob, 66 + lash * 0.8, -14 + bob, 24 + Math.cos(spin) * 48, -40 + bob + Math.sin(spin) * 28, 1.1);
        ctx.strokeStyle = '#f0abfc';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.ellipse(24, -40 + bob, 52, 22, 0, spin, spin + Math.PI * 1.45);
        ctx.stroke();
      }
    } else {
      // Idle / Walking Ready Spiked Whip with continuous motion
      const swF = motion.armSwingF * 11;
      const idleWave = Math.sin(motion.t * 4.5) * 4;
      this.drawArticulatedArm(ctx, 10, -48 + bob, 15 + swF * 0.4, -43 + bob, 20 + swF, -44 + bob + swF * 0.2, '#d8b4fe', '#d8b4fe', 8, 7, '#d8b4fe', 4.5);
      drawQuartzWhip(20 + swF, -44 + bob + swF * 0.2, 26 + swF, -34 + bob + idleWave, 24 + swF * 0.5, -24 + bob - idleWave, 32 + swF, -32 + bob + idleWave * 0.5, 0.95);
    }
  },

  // Authentic Lore: Quartz Buzzsaw Spin Dash Ball
  drawAmethystSpinDash(ctx) {
    ctx.save();
    const rot = (Date.now() / 25) * this.facing;
    const r = 24;

    for (let t = 1; t <= 3; t++) {
      ctx.save();
      ctx.globalAlpha = 0.28 / t;
      ctx.fillStyle = '#7e22ce';
      ctx.beginPath();
      ctx.arc(-t * 12, -22, r - t * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = 'rgba(216, 180, 254, 0.45)';
    ctx.beginPath();
    ctx.arc(-20, -6, 8, 0, Math.PI * 2);
    ctx.arc(-28, -8, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, -22);
    ctx.rotate(rot);

    const spikes = 10;
    ctx.fillStyle = '#9333ea';
    ctx.beginPath();
    for (let i = 0; i < spikes; i++) {
      const a = (i * Math.PI * 2) / spikes;
      const x1 = Math.cos(a) * (r + 7);
      const y1 = Math.sin(a) * (r + 7);
      const aMid = a + Math.PI / spikes;
      const x2 = Math.cos(aMid) * (r - 2);
      const y2 = Math.sin(aMid) * (r - 2);
      if (i === 0) ctx.moveTo(x1, y1);
      else ctx.lineTo(x1, y1);
      ctx.lineTo(x2, y2);
    }
    ctx.closePath();
    ctx.fill();

    const coreGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
    coreGrad.addColorStop(0, '#f3e8ff');
    coreGrad.addColorStop(0.4, '#c084fc');
    coreGrad.addColorStop(1, '#6b21a8');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r - 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    for (let s = 0; s < 4; s++) {
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(12, 0);
      ctx.stroke();
      ctx.rotate(Math.PI / 4);
    }

    ctx.restore();
  },

  // --- SHOW-ACCURATE STEVEN UNIVERSE FUTURE PEARL ---
  drawPearl(ctx, bob, animP = 0, actionType = '') {
    const motion = this.getCharacterMotionState();
    const legs = this.getLegKinematics(animP, actionType);
    const hair = this.getHairSway(animP, actionType);
    const strike = this.getStrikeCurve(animP);
    const combo = this.attackCombo;
    const isPunch = (actionType === 'punch');
    const isLaser = (actionType === 'throw');
    const isHolo = (actionType === 'skill');
    const ink = '#1e1626';

    // Helper: SU Future Pearl slender legs (fitted magenta-pink pants, porcelain ankle, soft yellow sock, teal flat)
    const drawPearlLeg = (lx, ly, rot, darken) => {
      ctx.save();
      ctx.translate(lx, -38 + bob + ly);
      ctx.rotate(rot);
      // Fitted SU Future magenta/pink pants down to lower calf
      this.drawCelTaperedLimb(ctx, 0, 0, 0, 22, 4.4, 3.0, darken ? '#db2777' : '#f472b6', '#be185d', 1);
      // Slim porcelain ankle
      this.drawCelTaperedLimb(ctx, 0, 21, 0, 27, 2.7, 2.3, darken ? '#e9e7d6' : '#f5f4e6', '#d6d3be', 1);
      // Pale butter-yellow ankle sock
      this.drawCelTaperedLimb(ctx, 0, 26, 0, 34, 2.7, 2.5, darken ? '#fde68a' : '#fef08a', '#facc15', 1);
      // Pointed teal ballet flat with crisp ink outline
      ctx.fillStyle = darken ? '#14b8a6' : '#2dd4bf';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-3.2, 34);
      ctx.quadraticCurveTo(3.5, 33.5, 9.8, 36.8);
      ctx.quadraticCurveTo(9.2, 38.8, -3.5, 38.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    // 1. Ballet / Fencing Legs
    if (isPunch && combo === 2) {
      drawPearlLeg(-2, 0, 0.06, true);
      ctx.save();
      ctx.translate(3, -38 + bob);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 6.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(11, 13); ctx.lineTo(2, 23);
      ctx.stroke();
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 4.2;
      ctx.stroke();
      ctx.restore();
    } else {
      drawPearlLeg(-4 + legs.backX, legs.backY, legs.backRot, true);
      drawPearlLeg(4 + legs.frontX, legs.frontY, legs.frontRot, false);
    }

    // 2. Rear Left Arm (SU Future mint-teal jacket upper sleeve + porcelain forearm)
    if (isPunch && combo === 0) {
      const poise = Math.max(0, strike) * 5;
      this.drawArticulatedArm(ctx, -5.5, -65 + bob, -18 - poise, -71 + bob, -25 - poise, -80 + bob, '#5eead4', '#f5f4e6', 5.0, 3.8, '#f5f4e6', 3.3);
    } else if (!isPunch && !isLaser && !isHolo) {
      const armSwing = motion.armSwingB * 11;
      this.drawArticulatedArm(ctx, -5.5, -65 + bob, -11 - armSwing * 0.55, -52 + bob, -13 - armSwing, -40 + bob, '#5eead4', '#f5f4e6', 4.8, 3.6, '#f5f4e6', 3.1);
    }

    // 3. SU Future Pearl Outfit: Magenta Pants Waistband + Pale Yellow Star Top + Open Mint-Teal Collared Jacket!
    // Magenta fitted pants waistband
    ctx.fillStyle = '#ec4899';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-7.8, -44 + bob);
    ctx.lineTo(7.8, -44 + bob);
    ctx.lineTo(7.2, -35 + bob);
    ctx.lineTo(-7.2, -35 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner pale butter-yellow sleeveless top
    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-5.5, -70 + bob);
    ctx.lineTo(5.5, -70 + bob);
    ctx.lineTo(7.2, -43 + bob);
    ctx.lineTo(-7.2, -43 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Soft gold-yellow 5-point chest star peeking through the open jacket
    ctx.fillStyle = '#facc15';
    this.drawMiniStar(ctx, 1.5, -56 + bob, 4.8);

    // Open Mint-Teal Collared Blazer/Jacket (left & right tailored panels + lapels)
    ctx.fillStyle = '#5eead4';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    // Left jacket panel
    ctx.beginPath();
    ctx.moveTo(-5.5, -71 + bob);
    ctx.lineTo(-1.2, -70 + bob);
    ctx.lineTo(-2.5, -42 + bob);
    ctx.lineTo(-10.5, -43 + bob);
    ctx.quadraticCurveTo(-9.5, -58 + bob, -5.5, -71 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Right jacket panel
    ctx.beginPath();
    ctx.moveTo(5.5, -71 + bob);
    ctx.lineTo(3.2, -70 + bob);
    ctx.lineTo(5.2, -42 + bob);
    ctx.lineTo(10.8, -43 + bob);
    ctx.quadraticCurveTo(9.8, -58 + bob, 5.5, -71 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Crisp teal folded lapels
    ctx.fillStyle = '#2dd4bf';
    ctx.beginPath();
    ctx.moveTo(-5.2, -71 + bob);
    ctx.lineTo(-1.2, -64 + bob);
    ctx.lineTo(-4.8, -61 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(5.2, -71 + bob);
    ctx.lineTo(3.2, -64 + bob);
    ctx.lineTo(7.0, -61 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // High-waisted pink sash/belt accent line
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(-7.5, -44.5 + bob, 15, 2.5);

    // 5. Iconic Swept-Back Peach Triangular Bob (Pearl.jpeg!)
    const tipX = -21 + hair.swayX * 0.45;
    const tipY = -88 + bob + hair.swayY * 0.35;
    ctx.fillStyle = '#f8c6b3';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(4, -99 + bob);
    ctx.quadraticCurveTo(-5, -101 + bob, tipX, tipY);
    ctx.lineTo(tipX + 4, tipY + 4);
    ctx.lineTo(tipX + 2, tipY + 7);
    ctx.quadraticCurveTo(-12, -74 + bob, -4, -75 + bob);
    ctx.quadraticCurveTo(6, -78 + bob, 10, -89 + bob);
    ctx.quadraticCurveTo(9, -97 + bob, 4, -99 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Hair specular cel highlight
    ctx.fillStyle = '#fde2d7';
    ctx.beginPath();
    ctx.moveTo(2, -97 + bob);
    ctx.quadraticCurveTo(-7, -97 + bob, tipX + 5, tipY + 2);
    ctx.quadraticCurveTo(-5, -92 + bob, 3, -92 + bob);
    ctx.closePath();
    ctx.fill();

    // 6. Slender Porcelain Neck & Show-Accurate Oval Face + Pointed Nose + Forehead Pearl!
    this.drawCelTaperedLimb(ctx, 0.5, -70 + bob, 0.5, -76 + bob, 2.7, 2.4, '#f5f4e6', '#e2dfc9', 1);
    ctx.fillStyle = '#f5f4e6';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(2, -85 + bob, 10.5, 12.2, 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Peach hairline curving over left temple (matches Pearl.jpeg!)
    ctx.fillStyle = '#f8c6b3';
    ctx.beginPath();
    ctx.moveTo(-8.5, -86 + bob);
    ctx.quadraticCurveTo(-10, -96 + bob, 1, -98 + bob);
    ctx.quadraticCurveTo(-4, -93 + bob, -3.5, -84 + bob);
    ctx.quadraticCurveTo(-4, -77 + bob, -7.5, -76 + bob);
    ctx.quadraticCurveTo(-10, -80 + bob, -8.5, -86 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Luminous Oval Forehead Pearl Gem
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = (isLaser || isHolo) ? '#22d3ee' : ink;
    ctx.lineWidth = (isLaser || isHolo) ? 2.0 : 1.4;
    ctx.beginPath();
    ctx.ellipse(4.5, -94.5 + bob, 4.4, 3.2, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fbcfe8';
    ctx.beginPath();
    ctx.ellipse(5.5, -93.8 + bob, 2.2, 1.3, 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Two Large Expressive Sky-Blue Eyes (with mood & natural blink)
    const mood = this.getFaceMood();
    if (mood === 'hurt') {
      this.drawHeroHurtEye(ctx, 0.5, -85.2 + bob, 2.8, ink, 1);
      this.drawHeroHurtEye(ctx, 8.2, -85.2 + bob, 2.7, ink, -1);
    } else if (this.isBlinking && mood !== 'fierce' && mood !== 'guard') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.arc(0.5, -85 + bob, 2.6, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(8.2, -85 + bob, 2.5, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else {
      for (const [ex, erx] of [[0.5, 3.0], [8.2, 2.8]]) {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(ex, -85.5 + bob, erx, 4.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath();
        ctx.ellipse(ex + 1.0, -85.2 + bob, erx * 0.55, 2.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(ex + 1.2, -85.2 + bob, 1.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex + 1.4, -86.6 + bob, 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
      if (mood === 'fierce' || mood === 'guard') {
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-2.5, -90.8 + bob); ctx.lineTo(3.2, -89.4 + bob);
        ctx.moveTo(5.6, -89.4 + bob); ctx.lineTo(11.0, -90.8 + bob);
        ctx.stroke();
      }
    }

    // Iconic Sharp Pointed Pearl Nose (cleanly outlined, pointing forward +X!)
    ctx.fillStyle = '#f5f4e6';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(6.5, -85 + bob);
    ctx.lineTo(18.5, -84 + bob);
    ctx.lineTo(8.5, -80 + bob);
    ctx.stroke();
    ctx.fill();

    // Confident Pearl Mouth (Mood-Aware)
    if (mood === 'hurt') {
      this.drawHeroHurtMouth(ctx, 4.0, -76.5 + bob, ink, 4.0);
    } else if (mood === 'guard') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(1.2, -76.8 + bob); ctx.lineTo(7.2, -77.4 + bob); ctx.stroke();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0.5, -77.5 + bob);
      ctx.quadraticCurveTo(4.5, -77 + bob, 7.5, -78.2 + bob);
      ctx.quadraticCurveTo(4.5, -73.8 + bob, 0.5, -77.5 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 7. SHOW-ACCURATE SPIRALING RIBBON SPEAR & FENCING CHOREOGRAPHY!
    let spearBaseX = 11;
    let spearBaseY = -48 + bob;
    let spearAngle = -0.32;

    if (isPunch) {
      if (combo === 0) {
        const reach = strike * 46;
        spearBaseX = 12 + reach;
        spearBaseY = -52 + bob;
        spearAngle = 0.02;
        this.drawArticulatedArm(ctx, 5, -64 + bob, 9 + reach * 0.45, -56 + bob, spearBaseX, spearBaseY, '#5eead4', '#f5f4e6', 5.0, 4.0, '#f5f4e6', 3.4);
      } else if (combo === 1) {
        const sweepP = Math.min(1, animP * 1.35);
        spearBaseX = 14 + Math.max(0, strike) * 20;
        spearBaseY = -52 + bob;
        spearAngle = -0.95 + sweepP * 1.55;
        this.drawArticulatedArm(ctx, -4, -64 + bob, 4, -56 + bob, spearBaseX - 6, spearBaseY, '#5eead4', '#f5f4e6', 4.8, 3.8);
        this.drawArticulatedArm(ctx, 6, -64 + bob, 11, -55 + bob, spearBaseX, spearBaseY, '#5eead4', '#f5f4e6', 5.0, 4.0, '#f5f4e6', 3.4);
      } else {
        spearBaseX = 14 + Math.max(0, strike) * 22;
        spearBaseY = -54 + bob;
        spearAngle = -Math.PI + animP * Math.PI * 2.2;
        this.drawArticulatedArm(ctx, 4, -64 + bob, 10, -60 + bob, spearBaseX, spearBaseY, '#5eead4', '#f5f4e6', 5.0, 4.0, '#f5f4e6', 3.4);
      }
    } else if (isLaser) {
      spearBaseX = 14 + Math.max(0, strike) * 10;
      spearBaseY = -52 + bob;
      spearAngle = 0.0;
      this.drawArticulatedArm(ctx, -5, -64 + bob, 3, -55 + bob, spearBaseX - 8, spearBaseY, '#5eead4', '#f5f4e6', 4.8, 3.8);
      this.drawArticulatedArm(ctx, 6, -64 + bob, 11, -55 + bob, spearBaseX, spearBaseY, '#5eead4', '#f5f4e6', 5.0, 4.0, '#f5f4e6', 3.4);
    } else if (isHolo) {
      spearBaseX = 16;
      spearBaseY = -44 + bob;
      spearAngle = -Math.PI * 0.48;
      this.drawArticulatedArm(ctx, 5, -64 + bob, 12, -54 + bob, spearBaseX, spearBaseY, '#5eead4', '#f5f4e6', 5.0, 4.0, '#f5f4e6', 3.4);
      ctx.fillStyle = 'rgba(103, 232, 249, 0.28)';
      ctx.beginPath();
      ctx.moveTo(5, -94 + bob);
      ctx.lineTo(50, -78 + bob);
      ctx.lineTo(50, -28 + bob);
      ctx.closePath();
      ctx.fill();
    } else {
      const pSw = motion.armSwingF * 9;
      spearBaseX = 11 + pSw * 0.45;
      spearBaseY = -48 + bob + pSw * 0.25;
      spearAngle = -0.34 + motion.armSwingF * 0.08;
      this.drawArticulatedArm(ctx, 5, -64 + bob, 8 + pSw * 0.25, -54 + bob, spearBaseX, spearBaseY, '#5eead4', '#f5f4e6', 4.8, 3.8, '#f5f4e6', 3.3);
    }

    // Draw Pearl's Iconic White-Pole + Glowing Cyan Spiraling Ribbon Spear (matches Pearl.jpeg!)
    ctx.save();
    ctx.translate(spearBaseX, spearBaseY);
    ctx.rotate(spearAngle);

    // Sleek white pole + cyan collar + yellow-white star pommel
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.2;
    ctx.fillRect(-26, -1.8, 48, 3.6);
    ctx.strokeRect(-26, -1.8, 48, 3.6);
    ctx.fillStyle = '#67e8f9';
    ctx.fillRect(19, -2.5, 4, 5);
    ctx.fillStyle = '#fde047';
    this.drawMiniStar(ctx, -28, 0, 5.2);

    // Iconic Glowing White-Cyan Spiraling Ribbon Spearhead!
    ctx.fillStyle = 'rgba(224, 252, 255, 0.94)';
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(22, -3.5);
    ctx.bezierCurveTo(32, -9, 42, -3, 52, -7);
    ctx.quadraticCurveTo(64, -5, 76, 0);
    ctx.quadraticCurveTo(64, 5, 52, 6.5);
    ctx.bezierCurveTo(42, 3, 32, 9, 22, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Spiral double-helix ribbon line twisting up the blade
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(23, 3);
    ctx.bezierCurveTo(31, -7, 39, 7, 48, -5);
    ctx.bezierCurveTo(56, 4, 63, -3, 72, 0);
    ctx.stroke();

    if (isLaser) {
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(76, 0, 10 + Math.sin(Date.now() / 35) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  },

  drawBubbleShield(ctx) {
    ctx.save();
    const t = (typeof performance !== 'undefined' && performance.now) ? performance.now() / 1000 : Date.now() / 1000;
    const bubbleGrad = ctx.createRadialGradient(0, -45, 10, 0, -45, 55);
    bubbleGrad.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
    bubbleGrad.addColorStop(0.6, 'rgba(255, 96, 151, 0.48)');
    bubbleGrad.addColorStop(1, 'rgba(244, 63, 94, 0.86)');

    // Steven Universe Future: Spiked Pink Diamond Bubble!
    if (this.activeChar === 'steven') {
      const spikes = 12;
      ctx.fillStyle = 'rgba(244, 63, 94, 0.88)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < spikes; i++) {
        const a = (i * Math.PI * 2) / spikes + t * 0.8;
        const bx = Math.cos(a) * 49;
        const by = -45 + Math.sin(a) * 49;
        const tx = Math.cos(a) * 65;
        const ty = -45 + Math.sin(a) * 65;
        const pX = -Math.sin(a) * 6.5;
        const pY = Math.cos(a) * 6.5;
        ctx.beginPath();
        ctx.moveTo(bx + pX, by + pY);
        ctx.lineTo(tx, ty);
        ctx.lineTo(bx - pX, by - pY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.fillStyle = bubbleGrad;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -45, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -45, 46, -Math.PI * 0.75, -Math.PI * 0.25);
    ctx.stroke();
    ctx.restore();
  },

  // --- SHOW-ACCURATE BISMUTH ---
  drawBismuth(ctx, bob, animP = 0, actionType = '') {
    const motion = this.getCharacterMotionState();
    const legs = this.getLegKinematics(animP, actionType);
    const hair = this.getHairSway(animP, actionType);
    const strike = this.getStrikeCurve(animP);
    const combo = this.attackCombo;
    const isPunch = (actionType === 'punch');
    const isSkillSlam = (actionType === 'skill');
    const isAnvilThrow = (actionType === 'throw' && animP > 0.28);
    const ink = '#1e1624';
    const skin = '#8ba0cb';
    const skinShade = '#6b82b2';

    // 1. Articulated BUFFED Plum-Magenta Overalls Legs & Heavy Forge Boots (Bismuth.png!)
    const drawBismuthLeg = (lx, ly, rot, darken) => {
      ctx.save();
      ctx.translate(lx, -30 + bob + ly);
      ctx.rotate(rot);
      this.drawCelTaperedLimb(ctx, 0, 0, 0, 21, 9.5, 7.6, darken ? '#601744' : '#7b2059', '#4a1033', 1);
      this.drawCelBoot(ctx, 1, 28, 14, 8.5, '#23141c', '#12090e', '#3b2430');
      ctx.restore();
    };
    drawBismuthLeg(-11.5 + legs.backX, legs.backY, legs.backRot, true);
    drawBismuthLeg(11.5 + legs.frontX, legs.frontY, legs.frontRot, false);

    // 2. Rear MASSIVE Buffed Periwinkle-Blue Arm with Dark Star Shoulder Tattoo (Bismuth.png!)
    if (!(isPunch && combo === 2)) {
      const armSwing = motion.armSwingB * 13;
      this.drawArticulatedArm(ctx, -22, -64 + bob, -31 - armSwing * 0.4, -48 + bob, -28 - armSwing, -33 + bob, skinShade, skin, 14.5, 12.2, skin, 8.2);
      ctx.fillStyle = '#2d1c2e';
      this.drawMiniStar(ctx, -26 - armSwing * 0.2, -56 + bob, 5.8);
    }

    // 3. POWERFUL Broad Blacksmith Torso + Plum-Magenta Overalls + Gold Chevron Clasps (Bismuth.png!)
    ctx.fillStyle = skin;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-27, -71 + bob);
    ctx.quadraticCurveTo(0, -75 + bob, 27, -71 + bob);
    ctx.quadraticCurveTo(28, -48 + bob, 21, -26 + bob);
    ctx.lineTo(-21, -26 + bob);
    ctx.quadraticCurveTo(-28, -48 + bob, -27, -71 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Plum-magenta blacksmith overalls bib, waist seam & shoulder straps
    ctx.fillStyle = '#7b2059';
    ctx.beginPath();
    ctx.moveTo(-21, -54 + bob);
    ctx.lineTo(21, -54 + bob);
    ctx.quadraticCurveTo(23, -40 + bob, 20.5, -26 + bob);
    ctx.lineTo(-20.5, -26 + bob);
    ctx.quadraticCurveTo(-23, -40 + bob, -21, -54 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Stitched vertical apron seams & waist band
    ctx.strokeStyle = '#4a1033';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-20, -37 + bob); ctx.lineTo(20, -37 + bob);
    ctx.moveTo(-8, -54 + bob); ctx.lineTo(-8, -40 + bob);
    ctx.moveTo(8, -54 + bob); ctx.lineTo(8, -40 + bob);
    ctx.moveTo(0, -54 + bob); ctx.lineTo(0, -42 + bob);
    ctx.stroke();

    // Thick plum straps + iconic golden chevron clasps (Bismuth.png!)
    ctx.fillStyle = '#7b2059';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.7;
    for (const sx of [-19.5, 12]) {
      ctx.beginPath();
      ctx.roundRect(sx, -71 + bob, 7.8, 19, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(sx - 1.5, -57 + bob);
      ctx.lineTo(sx + 9.2, -57 + bob);
      ctx.lineTo(sx + 9.2, -51.5 + bob);
      ctx.lineTo(sx + 3.8, -47.5 + bob);
      ctx.lineTo(sx - 1.5, -51.5 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#7b2059';
    }

    // 4. Iconic Recessed Square-Spiral Rainbow Bismuth Chest Gem (Bismuth.png!)
    const gemX = 0, gemY = -60 + bob;
    ctx.fillStyle = '#9b7ca8';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.fillRect(gemX - 7.5, gemY - 7.5, 15, 15);
    ctx.strokeRect(gemX - 7.5, gemY - 7.5, 15, 15);
    const bandCols = this.isPinkOverdrive
      ? ['#f472b6', '#38bdf8', '#fde047', '#ffffff']
      : ['#a855f7', '#22d3ee', '#4ade80', '#fef08a'];
    ctx.fillStyle = bandCols[0]; ctx.fillRect(gemX - 5.2, gemY - 5.2, 10.4, 10.4);
    ctx.fillStyle = bandCols[1]; ctx.fillRect(gemX - 5.2, gemY - 3.6, 8.6, 8.8);
    ctx.fillStyle = bandCols[2]; ctx.fillRect(gemX - 5.2, gemY - 1.6, 6.4, 6.8);
    ctx.fillStyle = bandCols[3]; ctx.fillRect(gemX - 5.2, gemY + 0.4, 4.2, 4.8);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.1;
    ctx.strokeRect(gemX - 5.2, gemY - 5.2, 10.4, 10.4);

    // 5. Rounded Friendly Periwinkle Face + Thick Rainbow Dreadlocks Framing Head (Bismuth.png!)
    const swX = hair.swayX * 0.5;
    // Back rainbow dreads draping softly behind shoulders
    const backDreads = [
      { col: '#22d3ee', x1: -12, y1: -88, cx: -21 + swX * 0.5, cy: -76, x2: -18 + swX, y2: -64, w: 6.5 },
      { col: '#4ade80', x1: 11, y1: -88, cx: 20 + swX * 0.4, cy: -76, x2: 18 + swX * 0.7, y2: -66, w: 6.2 },
      { col: '#f472b6', x1: 9, y1: -86, cx: 16 + swX * 0.3, cy: -74, x2: 14 + swX * 0.5, y2: -65, w: 5.5 }
    ];
    for (const d of backDreads) {
      ctx.lineCap = 'round';
      ctx.strokeStyle = ink;
      ctx.lineWidth = d.w + 3;
      ctx.beginPath(); ctx.moveTo(d.x1, d.y1 + bob); ctx.quadraticCurveTo(d.cx, d.cy + bob, d.x2, d.y2 + bob); ctx.stroke();
      ctx.strokeStyle = d.col;
      ctx.lineWidth = d.w;
      ctx.stroke();
    }

    // Top rainbow crown braids arching over forehead
    const topBraids = [
      { col: '#fef08a', cx: -8, cy: -96, rx: 5.5, ry: 4.5 },
      { col: '#fb923c', cx: -3, cy: -97.5, rx: 5.5, ry: 4.5 },
      { col: '#ec4899', cx: 3, cy: -97.5, rx: 5.5, ry: 4.5 },
      { col: '#a855f7', cx: 8, cy: -96, rx: 5.5, ry: 4.5 },
      { col: '#22d3ee', cx: 12, cy: -92, rx: 5.0, ry: 4.2 }
    ];
    for (const tb of topBraids) {
      ctx.fillStyle = tb.col;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(tb.cx, tb.cy + bob, tb.rx, tb.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Lavender-slate hairline band + broad warm rounded periwinkle face
    ctx.fillStyle = '#9281a8';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, -83 + bob, 16.5, 14.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(0.5, -81.5 + bob, 14.8, 12.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Front signature cream-yellow & cyan framing dreadlocks (Bismuth.png!)
    const frontDreads = [
      { col: '#22d3ee', x1: -13, y1: -88, cx: -18 + swX * 0.4, cy: -75, x2: -14 + swX * 0.6, y2: -63, w: 6.2 },
      { col: '#fef08a', x1: 12, y1: -87, cx: 17 + swX * 0.3, cy: -74, x2: 14 + swX * 0.5, y2: -61, w: 6.2 }
    ];
    for (const d of frontDreads) {
      ctx.lineCap = 'round';
      ctx.strokeStyle = ink;
      ctx.lineWidth = d.w + 3;
      ctx.beginPath(); ctx.moveTo(d.x1, d.y1 + bob); ctx.quadraticCurveTo(d.cx, d.cy + bob, d.x2, d.y2 + bob); ctx.stroke();
      ctx.strokeStyle = d.col;
      ctx.lineWidth = d.w;
      ctx.stroke();
    }

    // Big Expressive Cartoon Eyes + Warm Wide Grin (Mood-Aware!)
    const mood = this.getFaceMood();
    if (mood === 'hurt') {
      this.drawHeroHurtEye(ctx, -4, -84.2 + bob, 3.3, ink, 1);
      this.drawHeroHurtEye(ctx, 5.5, -84.2 + bob, 3.3, ink, -1);
    } else if (this.isBlinking && mood !== 'fierce' && mood !== 'guard') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(-4, -84 + bob, 3.2, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(5.5, -84 + bob, 3.2, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else {
      for (const ex of [-4, 5.5]) {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(ex, -84.5 + bob, 3.6, 4.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#18181b';
        ctx.beginPath();
        ctx.ellipse(ex + 0.8, -84 + bob, 1.8, 2.7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(ex + 1.2, -85.5 + bob, 0.9, 0, Math.PI * 2); ctx.fill();
      }
      if (mood === 'fierce' || mood === 'guard') {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-8.2, -90.5 + bob); ctx.lineTo(-0.5, -88.2 + bob);
        ctx.moveTo(2.0, -88.2 + bob); ctx.lineTo(9.8, -90.5 + bob);
        ctx.stroke();
      }
    }
    if (mood === 'hurt') {
      this.drawHeroHurtMouth(ctx, 1.5, -74.5 + bob, ink, 5.4);
    } else if (mood === 'guard') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(-5.0, -74.5 + bob); ctx.lineTo(7.5, -75.5 + bob); ctx.stroke();
    } else {
      // Wide friendly toothy smile
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-6.5, -75 + bob);
      ctx.quadraticCurveTo(1.5, -75.5 + bob, 9.5, -77.5 + bob);
      ctx.quadraticCurveTo(8, -71 + bob, -4.5, -71.8 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 6. SHAPESHIFTING BLACKSMITH WEAPON ARMS!
    if (isAnvilThrow) {
      const ext = Math.sin(((animP - 0.28) / 0.72) * Math.PI) * 14;
      this.drawArticulatedArm(ctx, 15, -60 + bob, 22 + ext * 0.5, -54 + bob, 29 + ext, -50 + bob, skin, '#f97316', 11.5, 9.8, '#fbbf24', 5.8);
    } else if (isSkillSlam) {
      const slamP = Math.max(0, strike);
      const hy = -42 + bob + slamP * 26;
      const hx = 19 + slamP * 14;
      this.drawArticulatedArm(ctx, 15, -60 + bob, 23, -48 + bob, hx, hy, skin, skinShade, 12, 11);
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(0.45);
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2;
      ctx.fillRect(-6, -12, 24, 24);
      ctx.strokeRect(-6, -12, 24, 24);
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(18, -9); ctx.lineTo(42, 0); ctx.lineTo(18, 9); ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (isPunch) {
      if (combo === 0) {
        const reach = strike * 32;
        const hx = 21 + reach;
        const hy = -50 + bob + Math.max(0, strike) * 4;
        this.drawArticulatedArm(ctx, 15, -60 + bob, 18 + reach * 0.45, -55 + bob, hx, hy, skin, skinShade, 11.5, 9.8);
        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(-0.35 + Math.max(0, strike) * 0.65);
        ctx.fillStyle = skin;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(0, -15, 22, 30, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f59e0b';
        this.drawMiniStar(ctx, 11, 0, 5.5);
        ctx.restore();
      } else if (combo === 1) {
        const reach = strike * 34;
        const hx = 22 + reach;
        const hy = -52 + bob;
        this.drawArticulatedArm(ctx, 15, -60 + bob, 18 + reach * 0.45, -55 + bob, hx, hy, skin, skinShade, 11.5, 9.8);
        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(-0.55 + animP * 1.15);
        ctx.fillStyle = '#94a3b8';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.quadraticCurveTo(18, -26, 28, -18);
        ctx.quadraticCurveTo(34, 0, 28, 18);
        ctx.quadraticCurveTo(18, 26, 0, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f97316';
        this.drawMiniStar(ctx, 14, 0, 5.5);
        ctx.restore();
      } else {
        const reach = Math.max(0, strike) * 34;
        const smashY = animP < 0.34 ? (-88 + bob) : (-88 + bob + Math.min(1, (animP - 0.34) / 0.30) * 64);
        this.drawArticulatedArm(ctx, -14, -62 + bob, 4 + reach * 0.4, smashY - 6, 18 + reach, smashY, skinShade, skinShade, 11, 9.5);
        this.drawArticulatedArm(ctx, 15, -62 + bob, 12 + reach * 0.45, smashY - 4, 22 + reach, smashY, skin, skinShade, 11.5, 10);
        ctx.save();
        ctx.translate(22 + reach, smashY);
        ctx.rotate(animP < 0.34 ? -0.9 : 0.35);
        ctx.fillStyle = '#475569';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-10, -16); ctx.lineTo(24, -16); ctx.lineTo(36, -6); ctx.lineTo(24, 16); ctx.lineTo(-10, 16);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f97316';
        this.drawMiniStar(ctx, 10, 0, 7);
        ctx.restore();
      }
    } else {
      // Idle Ready MASSIVE Buffed Blacksmith Arm & Clenched Forge Fist (Bismuth.png!)
      const swF = motion.armSwingF * 11;
      this.drawArticulatedArm(ctx, 21, -62 + bob, 29 + swF * 0.4, -47 + bob, 28 + swF, -33 + bob + swF * 0.25, skin, skin, 14.5, 12.2, skin, 8.6);
    }
  },

  // --- SHOW-ACCURATE PERIDOT ---
  drawPeridot(ctx, bob, animP = 0, actionType = '') {
    const motion = this.getCharacterMotionState();
    const legs = this.getLegKinematics(animP, actionType);
    const hair = this.getHairSway(animP, actionType);
    const strike = this.getStrikeCurve(animP);
    const combo = this.attackCombo;
    const isPunch = (actionType === 'punch');
    const isChanneling = (actionType === 'throw' || actionType === 'skill');

    // 1. Era 3 Emerald Tapered Leggings, Black Knee Stars & Pale-Yellow Boots
    const drawPeridotLeg = (lx, ly, rot, darken) => {
      ctx.save();
      ctx.translate(lx, -28 + bob + ly);
      ctx.rotate(rot);
      this.drawCelTaperedLimb(ctx, 0, 0, 0, 20, 4.4, 3.3, darken ? '#065f46' : '#16a34a', '#064e3b', 1);
      ctx.fillStyle = '#18181b';
      this.drawMiniStar(ctx, 0.4, 9.5, 3.6);
      this.drawCelBoot(ctx, 0.5, 26.5, 8.8, 5.5, '#fef08a', '#facc15', '#ffffff');
      ctx.restore();
    };
    drawPeridotLeg(-5 + legs.backX, legs.backY, legs.backRot, true);
    drawPeridotLeg(5 + legs.frontX, legs.frontY, legs.frontRot, false);

    // 2. Rear Left Arm (Expressive Ferrokinetic Conductor Pose!)
    if (isChanneling || (isPunch && combo === 2)) {
      this.drawArticulatedArm(ctx, -10, -54 + bob, -19, -62 + bob, -23, -72 + bob, '#14532d', '#a3e635', 6.5, 5.5, '#a3e635', 4);
      ctx.strokeStyle = 'rgba(163, 230, 53, 0.85)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(-23, -72 + bob, 7, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      const armSwing = motion.armSwingB * 12;
      this.drawArticulatedArm(ctx, -10, -54 + bob, -15 - armSwing * 0.5, -45 + bob, -13 - armSwing, -36 + bob, '#14532d', '#a3e635', 6, 5, '#a3e635', 3.8);
    }

    // 3. Dark Forest-Green Top + Black Briefs + Bright Yellow Chest Star (Peridot.jpeg!)
    const ink = '#132a18';
    ctx.fillStyle = '#14532d';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-11.5, -58 + bob, 23, 24, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.roundRect(-11.5, -36 + bob, 23, 10, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    this.drawMiniStar(ctx, 0.5, -46 + bob, 6.8);

    // 4. Crisp Pale-Yellow Dorito Hair (Peridot.jpeg!)
    const hTilt = hair.swayX * 0.012;
    ctx.save();
    ctx.translate(0, -76 + bob);
    ctx.rotate(hTilt);
    ctx.fillStyle = '#eef79c';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(27, 8);
    ctx.quadraticCurveTo(0, 13, -27, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 5. Bright Lime-Chartreuse Sculpted Neck & Cel Face (Peridot.jpeg!)
    this.drawCelTaperedLimb(ctx, 0, -57 + bob, 0.5, -66 + bob, 3.4, 3.0, '#76e065', '#4ade80', 1);
    ctx.fillStyle = '#76e065';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, -73 + bob, 12.2, 13.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 6. Forehead Rounded-Triangle Peridot Gemstone
    ctx.fillStyle = '#4ade80';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, -79 + bob);
    ctx.lineTo(6, -86 + bob);
    ctx.lineTo(-6, -86 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 7. Expressive Big Eyes + ICONIC POINTED YELLOW STAR VISOR (Mood-Aware!)
    const mood = this.getFaceMood();
    if (mood === 'hurt') {
      this.drawHeroHurtEye(ctx, -4.2, -74 + bob, 3.0, ink, 1);
      this.drawHeroHurtEye(ctx, 5.2, -74 + bob, 3.0, ink, -1);
    } else if (this.isBlinking && mood !== 'fierce' && mood !== 'guard') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-7, -74 + bob); ctx.lineTo(-2, -74 + bob);
      ctx.moveTo(3, -74 + bob); ctx.lineTo(8, -74 + bob);
      ctx.stroke();
    } else {
      for (const ex of [-4.2, 5.2]) {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(ex, -74 + bob, 3.5, 4.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#14532d';
        ctx.beginPath();
        ctx.arc(ex + 0.6, -74 + bob, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (mood === 'fierce' || mood === 'guard') {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-8.0, -79.5 + bob); ctx.lineTo(-1.0, -77.5 + bob);
        ctx.moveTo(2.0, -77.5 + bob); ctx.lineTo(8.8, -79.5 + bob);
        ctx.stroke();
      }
    }
    // Iconic sharp winged translucent yellow visor!
    ctx.fillStyle = 'rgba(254, 249, 130, 0.72)';
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -76 + bob);
    ctx.lineTo(24, -90 + bob);
    ctx.lineTo(11, -69 + bob);
    ctx.lineTo(0, -72 + bob);
    ctx.lineTo(-11, -69 + bob);
    ctx.lineTo(-24, -90 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (mood === 'hurt') {
      this.drawHeroHurtMouth(ctx, 0, -64 + bob, ink, 5.2);
    } else if (mood === 'guard') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-5.5, -64.5 + bob); ctx.lineTo(5.5, -65 + bob); ctx.stroke();
    } else {
      // Big cheeky Peridot toothy grin!
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-7.5, -66.5 + bob);
      ctx.quadraticCurveTo(0, -64.5 + bob, 7.5, -66.5 + bob);
      ctx.quadraticCurveTo(6.5, -59.5 + bob, 0, -59.5 + bob);
      ctx.quadraticCurveTo(-6.5, -59.5 + bob, -7.5, -66.5 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    if (this.isPinkOverdrive) {
      ctx.fillStyle = '#86efac';
      this.drawDiamondInsignia(ctx, 0, -82 + bob, 5);
    }

    // 8. Expressive Ferrokinetic Hand Gestures & Levitating Metal Constructs!
    const reach = Math.max(0, strike) * 26;
    const fSw = motion.armSwingF * 9;
    const handX = isChanneling ? 22 : (isPunch ? 20 + reach * 0.45 : 16 + fSw * 0.5);
    const handY = isChanneling ? -58 + bob : (isPunch ? -50 + bob : -46 + bob + fSw * 0.3);
    this.drawArticulatedArm(ctx, 10, -54 + bob, 14 + (isPunch ? reach * 0.2 : fSw * 0.2), -49 + bob, handX, handY, '#14532d', '#a3e635', 6.5, 5.5, '#a3e635', 4.2);

    // Glowing Ferrokinetic Control Ring around Lead Hand
    const ringRadius = (isChanneling || isPunch) ? 11 + Math.sin(Date.now() / 50) * 2.5 : 7.5;
    ctx.strokeStyle = (isChanneling || isPunch) ? 'rgba(163, 230, 53, 0.95)' : 'rgba(132, 204, 22, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(handX + 2, handY, ringRadius, 0, Math.PI * 2);
    ctx.stroke();

    if (isPunch) {
      if (combo === 0) {
        // Hit 1: 3 Gleaming Levitating Steel Claws Slashing Forward!
        for (let cl = -1; cl <= 1; cl++) {
          const cx = 30 + reach * 1.15 + Math.abs(cl) * -4;
          const cy = -48 + bob + cl * 9;
          ctx.fillStyle = '#cbd5e1';
          ctx.strokeStyle = '#84cc16';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(cx - 10, cy - 3);
          ctx.lineTo(cx + 12, cy + cl * 2);
          ctx.lineTo(cx - 8, cy + 3);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else if (combo === 1) {
        // Hit 2: Heavy Riveted Steel I-Beam Girder Whipped Upward!
        ctx.save();
        ctx.translate(36 + reach, -44 + bob - reach * 0.4);
        ctx.rotate(-0.65 + animP * 1.4);
        ctx.fillStyle = '#64748b';
        ctx.strokeStyle = '#a3e635';
        ctx.lineWidth = 1.6;
        ctx.fillRect(-20, -6, 40, 12);
        ctx.strokeRect(-20, -6, 40, 12);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(-20, -3, 40, 6);
        ctx.restore();
      } else {
        // Hit 3: Twin Magnetic Steel Crusher Jaws Clamping Shut!
        const clampGap = Math.max(3, (1 - Math.max(0, strike)) * 22);
        const jx = 40 + reach;
        const jy = -44 + bob;
        ctx.fillStyle = '#475569';
        ctx.strokeStyle = '#a3e635';
        ctx.lineWidth = 1.8;
        // Upper crusher jaw
        ctx.beginPath();
        ctx.moveTo(jx - 14, jy - clampGap - 10);
        ctx.lineTo(jx + 16, jy - clampGap - 8);
        ctx.lineTo(jx + 10, jy - clampGap);
        ctx.lineTo(jx - 8, jy - clampGap);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Lower crusher jaw
        ctx.beginPath();
        ctx.moveTo(jx - 14, jy + clampGap + 10);
        ctx.lineTo(jx + 16, jy + clampGap + 8);
        ctx.lineTo(jx + 10, jy + clampGap);
        ctx.lineTo(jx - 8, jy + clampGap);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else {
      // Ambient Levitating Metal Shards
      const metalBob = Math.sin(Date.now() / 110) * 4.5;
      ctx.fillStyle = '#94a3b8';
      ctx.strokeStyle = '#84cc16';
      ctx.lineWidth = 1;
      ctx.fillRect(24 + (isChanneling ? 8 : 0), -52 + bob + metalBob, 7, 11);
      ctx.strokeRect(24 + (isChanneling ? 8 : 0), -52 + bob + metalBob, 7, 11);
      ctx.fillRect(-22, -46 + bob - metalBob, 6, 9);
    }
  },

  // --- SHOW-ACCURATE LAPIS LAZULI ---
  drawLapis(ctx, bob, animP = 0, actionType = '') {
    const motion = this.getCharacterMotionState();
    const legs = this.getLegKinematics(animP, actionType);
    const hair = this.getHairSway(animP, actionType);
    const strike = this.getStrikeCurve(animP);
    const combo = this.attackCombo;
    const isTidal = (actionType === 'skill');
    const isPunch = (actionType === 'punch');
    const isThrow = (actionType === 'throw');
    const isGlowing = this.isPinkOverdrive || isTidal;
    const ink = '#0f2046';
    const skin = '#38c6f4';
    const skinShade = '#1aa3d6';

    // 0. Iconic Liquid-Aqua Flowing Water Wings (matches Lapis.png!)
    ctx.save();
    const wingFlap = Math.sin(Date.now() / 130) * (isTidal ? 9 : 4.5);
    const wS = isTidal ? 1.45 : (this.isPinkOverdrive ? 1.25 : 1.0);
    const drawLiquidWing = (dir) => {
      ctx.save();
      ctx.scale(dir, 1);
      ctx.fillStyle = 'rgba(186, 250, 255, 0.84)';
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(4, -56 + bob);
      ctx.bezierCurveTo(16 * wS, -92 + bob + wingFlap, 42 * wS, -94 + bob + wingFlap, 49 * wS, -66 + bob + wingFlap);
      ctx.bezierCurveTo(54 * wS, -48 + bob + wingFlap, 46 * wS, -34 + bob + wingFlap, 39 * wS, -40 + bob + wingFlap);
      ctx.bezierCurveTo(35 * wS, -44 + bob + wingFlap, 34 * wS, -54 + bob, 29 * wS, -50 + bob + wingFlap * 0.5);
      ctx.bezierCurveTo(25 * wS, -44 + bob, 23 * wS, -60 + bob, 16 * wS, -52 + bob);
      ctx.quadraticCurveTo(10 * wS, -48 + bob, 4, -48 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glossy white water highlights & trailing droplets
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(16 * wS, -78 + bob + wingFlap * 0.8);
      ctx.quadraticCurveTo(31 * wS, -84 + bob + wingFlap, 40 * wS, -70 + bob + wingFlap);
      ctx.stroke();
      ctx.fillStyle = 'rgba(186, 250, 255, 0.9)';
      ctx.beginPath();
      ctx.ellipse(32 * wS, -38 + bob + wingFlap * 0.8, 2.5, 3.6, 0.2, 0, Math.PI * 2);
      ctx.ellipse(24 * wS, -44 + bob + wingFlap * 0.5, 2.0, 2.8, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    drawLiquidWing(-1);
    drawLiquidWing(1);
    ctx.restore();

    // 1. Graceful Hovering Barefoot Cerulean Legs (Lapis.png!)
    const drawLapisLeg = (lx, ly, rot, darken) => {
      ctx.save();
      ctx.translate(lx, -27 + bob + ly);
      ctx.rotate(rot);
      this.drawCelTaperedLimb(ctx, 0, 0, 0, 24, 3.4, 2.2, darken ? skinShade : skin, '#0d7ba8', 1);
      ctx.fillStyle = darken ? skinShade : skin;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(1.5, 25.5, 4.2, 2.2, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };
    drawLapisLeg(-5 + legs.backX, legs.backY, legs.backRot, true);
    drawLapisLeg(5 + legs.frontX, legs.frontY, legs.frontRot, false);

    // 2. Flowing Asymmetrical High-Low Cobalt Skirt w/ Deep Navy Inner Lining (Lapis.png!)
    const skSway = hair.swayX * 0.7;
    // Deep navy underside arch
    ctx.fillStyle = '#0b256b';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-18 + skSway, -13 + bob);
    ctx.quadraticCurveTo(0 + skSway * 0.5, -5 + bob, 16 + skSway, -14 + bob);
    ctx.lineTo(12, -26 + bob);
    ctx.lineTo(-14, -26 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Outer royal-cobalt skirt flowing cleanly over knees
    ctx.fillStyle = '#1e64c8';
    ctx.beginPath();
    ctx.moveTo(-8.5, -39 + bob);
    ctx.lineTo(8.5, -39 + bob);
    ctx.quadraticCurveTo(14 + skSway * 0.4, -26 + bob, 17 + skSway, -14 + bob);
    ctx.quadraticCurveTo(4 + skSway * 0.4, -22 + bob, -18 + skSway, -13 + bob);
    ctx.quadraticCurveTo(-15 + skSway * 0.4, -26 + bob, -8.5, -39 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Dark navy diamond inverted triangle on skirt waist
    ctx.fillStyle = '#0b1c48';
    ctx.beginPath();
    ctx.moveTo(-7.5, -39 + bob);
    ctx.lineTo(7.5, -39 + bob);
    ctx.lineTo(0, -30 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 3. Exposed Cyan Midriff + Cobalt Halter Top w/ Dark Navy Diamond & Fluttering Ribbons (Lapis.png!)
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.moveTo(-7, -45 + bob);
    ctx.lineTo(7, -45 + bob);
    ctx.lineTo(7.5, -39 + bob);
    ctx.lineTo(-7.5, -39 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fluttering cobalt neck ribbons behind shoulder
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(-5, -59 + bob);
    ctx.quadraticCurveTo(-15 + skSway * 0.5, -58 + bob, -22 + skSway, -51 + bob + hair.swayY * 0.3);
    ctx.stroke();
    ctx.strokeStyle = '#1e64c8';
    ctx.lineWidth = 2.0;
    ctx.stroke();

    // Cobalt halter bodice + dark navy upper diamond
    ctx.fillStyle = '#1e64c8';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-8.5, -60 + bob);
    ctx.lineTo(-2.5, -60 + bob);
    ctx.lineTo(0, -54 + bob);
    ctx.lineTo(2.5, -60 + bob);
    ctx.lineTo(8.5, -60 + bob);
    ctx.lineTo(7.5, -44 + bob);
    ctx.lineTo(-7.5, -44 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0b1c48';
    ctx.beginPath();
    ctx.moveTo(0, -55 + bob);
    ctx.lineTo(6.5, -45 + bob);
    ctx.lineTo(-6.5, -45 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 4. Swept Asymmetrical Royal-Blue Bob Hair (matches Lapis.png!)
    const hSway = hair.swayX * 0.6;
    ctx.fillStyle = '#1d63c6';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -92 + bob);
    ctx.quadraticCurveTo(-14, -93 + bob, -20 + hSway * 0.4, -79 + bob);
    ctx.lineTo(-16 + hSway * 0.5, -75 + bob);
    ctx.quadraticCurveTo(-22 + hSway * 0.7, -69 + bob, -15 + hSway * 0.6, -63 + bob);
    ctx.quadraticCurveTo(-6, -62 + bob, 14 + hSway * 0.3, -64 + bob);
    ctx.quadraticCurveTo(21, -72 + bob, 18, -84 + bob);
    ctx.lineTo(13, -86 + bob);
    ctx.quadraticCurveTo(10, -93 + bob, 0, -92 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 5. Slender Neck & Show-Accurate Cerulean Face + Two Expressive Eyes!
    this.drawCelTaperedLimb(ctx, 0, -59 + bob, 0.5, -67 + bob, 3.0, 2.6, skin, skinShade, 1);
    ctx.fillStyle = skin;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(1, -76 + bob, 10.5, 11.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Sweeping front cobalt bangs across forehead
    ctx.fillStyle = '#1d63c6';
    ctx.beginPath();
    ctx.moveTo(-11, -80 + bob);
    ctx.quadraticCurveTo(-6, -92 + bob, 7, -90 + bob);
    ctx.quadraticCurveTo(14, -87 + bob, 12, -79 + bob);
    ctx.quadraticCurveTo(7, -84 + bob, 2, -81 + bob);
    ctx.quadraticCurveTo(-3, -86 + bob, -11, -80 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Expressive Twin Eyes (Mood-Aware!)
    const mood = this.getFaceMood();
    if (mood === 'hurt') {
      this.drawHeroHurtEye(ctx, -2, -76 + bob, 2.7, ink, 1);
      this.drawHeroHurtEye(ctx, 6, -76 + bob, 2.7, ink, -1);
    } else if (this.isBlinking && mood !== 'fierce' && mood !== 'guard' && !isGlowing) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(-2, -76 + bob, 2.7, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(6, -76 + bob, 2.7, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else {
      for (const [ex, erx] of [[-2, 2.9], [6, 2.8]]) {
        ctx.fillStyle = isGlowing ? '#e0f2fe' : '#ffffff';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(ex, -76 + bob, erx, 4.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isGlowing ? '#38bdf8' : '#0f2046';
        ctx.beginPath();
        ctx.ellipse(ex + 0.7, -75.8 + bob, 1.3, 2.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (mood === 'fierce' || mood === 'guard') {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-4.8, -81.2 + bob); ctx.lineTo(0.8, -79.6 + bob);
        ctx.moveTo(3.2, -79.6 + bob); ctx.lineTo(8.8, -81.2 + bob);
        ctx.stroke();
      }
    }
    // Subtle nose & mood-aware mouth
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(2.5, -75 + bob); ctx.lineTo(4.2, -72.5 + bob); ctx.lineTo(2.2, -72 + bob);
    ctx.stroke();
    if (mood === 'hurt') {
      this.drawHeroHurtMouth(ctx, 2.4, -67.8 + bob, ink, 3.8);
    } else if (mood === 'fierce') {
      ctx.fillStyle = '#0f2046';
      ctx.beginPath(); ctx.ellipse(2.6, -67.8 + bob, 3.0, 1.6, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(0, -68 + bob); ctx.quadraticCurveTo(2.5, -67 + bob, 4.8, -68 + bob);
      ctx.stroke();
    }

    // 6. Graceful Hydrokinetic Arm Choreography & Water Constructs!
    if (isTidal) {
      this.drawArticulatedArm(ctx, -8, -56 + bob, -15, -68 + bob, -11, -82 + bob, skin, skin, 4.8, 4.2, '#bae6fd', 4);
      this.drawArticulatedArm(ctx, 8, -56 + bob, 15, -68 + bob, 11, -82 + bob, skin, skin, 4.8, 4.2, '#bae6fd', 4);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.9)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(-11, -84 + bob, 7.5, 0, Math.PI * 2);
      ctx.arc(11, -84 + bob, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      this.drawMiniStar(ctx, 0, -98 + bob, 8.5);
    } else if (isThrow) {
      // Surging Hydro-Fist Launch Pose with pressurized water vortex sleeve!
      const throwReach = Math.max(0, strike) * 28;
      const hx = 20 + throwReach;
      const hy = -54 + bob;
      this.drawArticulatedArm(ctx, -6, -56 + bob, -14, -48 + bob, -18, -42 + bob, skinShade, skinShade, 4.4, 3.8, skinShade, 3.2);
      this.drawArticulatedArm(ctx, 7, -56 + bob, 13 + throwReach * 0.45, -55 + bob, hx, hy, skin, skin, 4.8, 4.2, '#bae6fd', 4);
      ctx.fillStyle = 'rgba(14, 165, 233, 0.88)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(hx + 10, hy, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(hx + 2, hy, 6, 18, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (isPunch) {
      const reach = Math.max(0, strike) * 30;
      if (combo === 0) {
        const hx = 18 + reach * 0.55;
        const hy = -52 + bob;
        this.drawArticulatedArm(ctx, 7, -56 + bob, 13 + reach * 0.25, -55 + bob, hx, hy, skin, skin, 4.8, 4.2, '#bae6fd', 3.8);
        this.drawCrescentSlash(ctx, hx + 6, hy, 24 + reach * 0.4, -Math.PI * 0.48, Math.PI * 0.48, 'rgba(14, 165, 233, 0.45)', 'rgba(56, 189, 248, 0.92)', '#ffffff', 12);
      } else if (combo === 1) {
        const lift = Math.max(0, strike) * 24;
        this.drawArticulatedArm(ctx, 7, -56 + bob, 14, -58 + bob - lift * 0.4, 18 + reach * 0.35, -62 + bob - lift, skin, skin, 4.8, 4.2, '#bae6fd', 4);
        ctx.fillStyle = 'rgba(2, 132, 199, 0.88)';
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(28 + reach * 0.5, -64 + bob - lift, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (combo === 2) {
        // Hit 3: RISING WATER GEYSER! Twin uplifted hydro-summon arms erupting a vertical spire!
        const surge = Math.max(0, strike);
        this.drawArticulatedArm(ctx, -6, -56 + bob, -12, -68 + bob, -6, -80 + bob - surge * 8, skin, skin, 4.6, 4.0, '#bae6fd', 3.8);
        this.drawArticulatedArm(ctx, 7, -56 + bob, 14, -68 + bob, 12, -80 + bob - surge * 8, skin, skin, 4.8, 4.2, '#bae6fd', 3.8);
        const gh = 34 + surge * 58;
        ctx.fillStyle = 'rgba(14, 165, 233, 0.78)';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(28, 0); ctx.lineTo(38, -gh); ctx.lineTo(52, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        // Hit 4: OCEAN DRAGON LASH! Twin coiled sea-serpent tendrils!
        this.drawArticulatedArm(ctx, -6, -56 + bob, 6, -62 + bob, 18 + reach * 0.4, -58 + bob, skin, skin, 4.6, 4.0);
        this.drawArticulatedArm(ctx, 7, -56 + bob, 14, -48 + bob, 22 + reach * 0.45, -44 + bob, skin, skin, 4.8, 4.2);
        ctx.strokeStyle = 'rgba(14, 165, 233, 0.92)';
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.moveTo(16, -58 + bob);
        ctx.bezierCurveTo(32 + reach * 0.5, -76 + bob, 44 + reach * 0.8, -22 + bob, 62 + reach, -34 + bob);
        ctx.moveTo(18, -44 + bob);
        ctx.bezierCurveTo(34 + reach * 0.5, -18 + bob, 46 + reach * 0.8, -68 + bob, 62 + reach, -52 + bob);
        ctx.stroke();
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
    } else {
      const armSwing = motion.armSwingF * 10;
      this.drawArticulatedArm(ctx, -7, -56 + bob, -12 - armSwing * 0.35, -46 + bob, -15 - armSwing * 0.6, -37 + bob, skinShade, skinShade, 4.4, 3.6, skinShade, 3.0);
      this.drawArticulatedArm(ctx, 7, -56 + bob, 12 + armSwing * 0.4, -46 + bob, 14 + armSwing * 0.7, -37 + bob, skin, skin, 4.5, 3.8, skin, 3.1);
    }
  },

  // --- SHOW-ACCURATE ROSE QUARTZ ---
  drawRose(ctx, bob, animP = 0, actionType = '') {
    const motion = this.getCharacterMotionState();
    const hair = this.getHairSway(animP, actionType);
    const strike = this.getStrikeCurve(animP);
    const combo = this.attackCombo;
    const isPunch = (actionType === 'punch');
    const isThrow = (actionType === 'throw');
    const isHeal = (actionType === 'heal');

    // Helper to draw a sculpted hollow-center Rose Quartz spiral tube curl end!
    const drawSpiralTubeEnd = (cx, cy, r) => {
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      // Hollow dark-rose tube interior!
      ctx.fillStyle = '#be185d';
      ctx.beginPath();
      ctx.ellipse(cx + 1, cy + 1, r * 0.58, r * 0.48, 0.25, 0, Math.PI * 2);
      ctx.fill();
      // Crisp pastel-pink spiral coil line
      ctx.strokeStyle = '#fbcfe8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx + 0.5, cy + 0.5, r * 0.52, 0, Math.PI * 1.65);
      ctx.stroke();
    };

    // 0. MAJESTIC CASCADING PINK SPIRAL ROSE-TUBE RINGLETS (BACK WATERFALL — NO FLOATING BALLS!)
    const swX = hair.swayX * 0.8;
    const swY = hair.swayY * 0.5;
    // Deep rose shadow waterfall
    ctx.fillStyle = '#ec4899';
    ctx.beginPath();
    ctx.moveTo(0, -98 + bob);
    ctx.bezierCurveTo(-24, -98 + bob, -36 + swX * 0.5, -72 + bob, -32 + swX * 0.8, -42 + bob + swY);
    ctx.bezierCurveTo(-36 + swX, -24 + bob + swY, -26 + swX, -8 + bob + swY, -12 + swX * 0.7, -10 + bob + swY);
    ctx.lineTo(18, -32 + bob);
    ctx.bezierCurveTo(28, -58 + bob, 26, -92 + bob, 0, -98 + bob);
    ctx.closePath();
    ctx.fill();

    // Lush sculpted main pink wave cascade with crisp cartoon outline (Rose.jpeg!)
    const inkR = '#331224';
    ctx.fillStyle = '#f59bc0';
    ctx.strokeStyle = inkR;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(2, -102 + bob);
    ctx.bezierCurveTo(-24, -103 + bob, -35 + swX * 0.4, -76 + bob, -30 + swX * 0.7, -50 + bob + swY);
    ctx.bezierCurveTo(-36 + swX, -32 + bob + swY, -30 + swX, -14 + bob + swY, -16 + swX * 0.8, -14 + bob + swY);
    ctx.quadraticCurveTo(0, -18 + bob, 18, -38 + bob);
    ctx.bezierCurveTo(30, -56 + bob, 28, -94 + bob, 2, -102 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 3 Sculpted Hollow-Center Rose-Tube Spiral Curl Tips at bottom of cascade!
    drawSpiralTubeEnd(-25 + swX, -20 + bob + swY, 8.5);
    drawSpiralTubeEnd(-14 + swX * 0.8, -14 + bob + swY, 9);
    drawSpiralTubeEnd(-28 + swX * 0.7, -42 + bob + swY * 0.6, 8);

    // 1. Multi-Tiered Scalloped Ivory-to-Blush Bell Gown with Crisp Ink Outlines (Rose.jpeg!)
    const ink = '#331224';
    const gownSway = swX * 0.45;
    ctx.fillStyle = '#fce7f3';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-17, -42 + bob);
    ctx.lineTo(17, -42 + bob);
    ctx.quadraticCurveTo(25 + gownSway * 0.5, -18 + bob, 29 + gownSway, 1 + bob);
    ctx.quadraticCurveTo(0 + gownSway, 4 + bob, -29 + gownSway, 1 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Scalloped petal tier lines across ballgown (matches Rose.jpeg!)
    ctx.strokeStyle = '#d69eb8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-24 + gownSway * 0.7, -14 + bob);
    ctx.quadraticCurveTo(-8 + gownSway * 0.6, -10 + bob, 0 + gownSway * 0.6, -17 + bob);
    ctx.quadraticCurveTo(10 + gownSway * 0.6, -10 + bob, 24 + gownSway * 0.7, -14 + bob);
    ctx.stroke();

    // Upper scalloped cream-ivory bodice & skirt tier (#fffbeb)
    ctx.fillStyle = '#fffbeb';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-15, -62 + bob);
    ctx.quadraticCurveTo(-6, -65 + bob, 0, -59 + bob);
    ctx.quadraticCurveTo(6, -65 + bob, 15, -62 + bob);
    ctx.lineTo(22 + gownSway * 0.4, -27 + bob);
    ctx.quadraticCurveTo(11 + gownSway * 0.4, -23 + bob, 0 + gownSway * 0.4, -31 + bob);
    ctx.quadraticCurveTo(-11 + gownSway * 0.4, -23 + bob, -22 + gownSway * 0.4, -27 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Iconic 5-point star cutout on stomach displaying Rose Quartz navel gem!
    ctx.fillStyle = '#fce4ec';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.2;
    this.drawMiniStar(ctx, 1, -46 + bob, 8.2);
    ctx.fillStyle = '#f472b6';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(1, -46 + bob, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 3. Sculpted Blush-Ivory Neck & Gentle Motherly Cel Face (Show-Accurate Rose Quartz!)
    this.drawCelTaperedLimb(ctx, 0, -61 + bob, 0, -70 + bob, 4.8, 4.4, '#fce4ec', '#f8bbd0', 1);
    ctx.fillStyle = '#fce4ec';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, -80 + bob, 14.5, 15.2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Soft blush cheek glow + cel jaw shading
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(244, 114, 182, 0.22)';
    ctx.beginPath(); ctx.ellipse(-7, -75 + bob, 3.8, 2.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(8.5, -75 + bob, 3.5, 2.0, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(219, 39, 119, 0.12)';
    ctx.beginPath(); ctx.ellipse(-5, -71 + bob, 12, 9, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(0, -80 + bob, 14.5, 15.2, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Romantic Star-Parted Pink Curtain Bangs & Shoulder Spiral Tube Ringlets!
    ctx.fillStyle = '#f472b6';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, -93 + bob);
    ctx.bezierCurveTo(-11, -99 + bob, -23, -91 + bob, -22, -74 + bob);
    ctx.bezierCurveTo(-23, -62 + bob, -25 + swX * 0.3, -52 + bob, -18 + swX * 0.3, -46 + bob);
    ctx.quadraticCurveTo(-12, -56 + bob, -14, -74 + bob);
    ctx.quadraticCurveTo(-10, -86 + bob, 0, -88 + bob);
    ctx.quadraticCurveTo(10, -86 + bob, 14, -74 + bob);
    ctx.quadraticCurveTo(13, -58 + bob, 18, -48 + bob);
    ctx.bezierCurveTo(24, -54 + bob, 22, -64 + bob, 21, -74 + bob);
    ctx.bezierCurveTo(22, -91 + bob, 11, -99 + bob, 0, -93 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pastel crown highlight sheen
    ctx.strokeStyle = '#fbcfe8';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14, -89 + bob);
    ctx.quadraticCurveTo(-6, -95 + bob, 0, -91 + bob);
    ctx.quadraticCurveTo(6, -95 + bob, 14, -89 + bob);
    ctx.stroke();

    // Sculpted Shoulder Spiral Tube Ringlets framing chest!
    drawSpiralTubeEnd(-19 + swX * 0.3, -48 + bob, 7.6);
    drawSpiralTubeEnd(19, -50 + bob, 7.2);

    // Delicate nose curve
    ctx.strokeStyle = 'rgba(190, 24, 93, 0.45)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(1.8, -77.5 + bob, 1.8, -0.5, 1.4);
    ctx.stroke();

    // 4. Gentle, Warm Motherly Eyes with Mood-Aware Expression (Separate paths — zero bridge artifact!)
    const mood = this.getFaceMood();
    if (mood === 'hurt') {
      this.drawHeroHurtEye(ctx, -4.2, -81.8 + bob, 3.2, '#2d1024', 1);
      this.drawHeroHurtEye(ctx, 5.8, -81.8 + bob, 3.2, '#2d1024', -1);
    } else if (this.isBlinking && mood !== 'fierce' && mood !== 'guard') {
      ctx.strokeStyle = '#2d1024';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(-4.2, -81.5 + bob, 3.6, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.arc(5.8, -81.5 + bob, 3.6, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
    } else {
      for (const [ex, px, lashDir] of [[-4.2, -3.7, -1], [5.8, 6.2, 1]]) {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#2d1024';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.ellipse(ex, -82 + bob, 3.8, 4.7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#2d1024';
        ctx.beginPath(); ctx.ellipse(px, -81.6 + bob, 2.5, 3.6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(px + 0.8, -83 + bob, 1.35, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(px - 0.8, -80.4 + bob, 0.65, 0, Math.PI * 2); ctx.fill();
        // Graceful upturned eyelash flick
        ctx.strokeStyle = '#2d1024';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(ex + lashDir * 2.8, -85.2 + bob);
        ctx.lineTo(ex + lashDir * 5.2, -86.6 + bob);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = '#6b1d45';
    ctx.lineWidth = mood === 'fierce' ? 1.9 : 1.6;
    ctx.beginPath();
    if (mood === 'fierce' || mood === 'guard') {
      ctx.moveTo(-8.5, -88.5 + bob); ctx.lineTo(-0.8, -86.2 + bob);
      ctx.moveTo(2.0, -86.2 + bob); ctx.lineTo(9.8, -88.5 + bob);
    } else if (mood === 'hurt') {
      ctx.moveTo(-8.5, -86.5 + bob); ctx.lineTo(-1.0, -88.8 + bob);
      ctx.moveTo(2.0, -88.8 + bob); ctx.lineTo(9.8, -86.5 + bob);
    } else {
      ctx.moveTo(-8.5, -87.5 + bob); ctx.quadraticCurveTo(-4.2, -89.5 + bob, -0.5, -86.8 + bob);
      ctx.moveTo(1.8, -86.8 + bob); ctx.quadraticCurveTo(5.8, -89.5 + bob, 9.8, -87.5 + bob);
    }
    ctx.stroke();

    // Benevolent Sweet Rose-Pink Lips / Battle Expression
    if (mood === 'hurt') {
      this.drawHeroHurtMouth(ctx, 0.5, -72.2 + bob, '#6b1d45', 4.6);
    } else if (mood === 'fierce') {
      ctx.fillStyle = '#9d174d';
      ctx.beginPath(); ctx.ellipse(0.8, -72 + bob, 3.8, 2.0, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#e11d74';
      ctx.beginPath();
      ctx.moveTo(-4.5, -73 + bob);
      ctx.quadraticCurveTo(0.8, -68.5 + bob, 5.5, -73 + bob);
      ctx.quadraticCurveTo(0.8, -71.5 + bob, -4.5, -73 + bob);
      ctx.fill();
    }

    // 5. ROSE'S MASSIVE PINK BROADSWORD & SHIELD CHOREOGRAPHY (Positioned cleanly so gown & star gem shine!)
    const rSw = motion.armSwingF * 10;
    const rSwB = motion.armSwingB * 10;
    let shieldX = -21 + rSwB * 0.45;
    let shieldY = -39 + bob + rSwB * 0.3;
    let swordX = 21 + rSw * 0.5;
    let swordY = -44 + bob + rSw * 0.3;
    let swordAngle = 0.38 + motion.armSwingF * 0.08;

    if (isPunch) {
      if (combo === 0) {
        // Hit 1: Sweeping Regal Rose Broadsword Cleave!
        const reach = Math.max(0, strike) * 28;
        swordX = 20 + reach;
        swordY = -48 + bob;
        swordAngle = -1.05 + Math.min(1, animP * 1.35) * 1.85;
      } else if (combo === 1) {
        // Hit 2: Valkyrie Thorny Shield Bash Out Front while Sword Chambers Overhead!
        const bash = Math.max(0, strike) * 38;
        shieldX = -6 + bash;
        shieldY = -46 + bob;
        swordX = 8 - Math.max(0, strike) * 10;
        swordY = -64 + bob;
        swordAngle = -1.25;
      } else if (combo === 2) {
        // Hit 3: Valiant Rising Rose-Petal Cut!
        const reach = Math.max(0, strike) * 32;
        swordX = 22 + reach;
        swordY = -52 + bob - Math.max(0, strike) * 10;
        swordAngle = 1.25 - Math.min(1, animP * 1.3) * 2.45;
      } else {
        // Hit 4: ROSE SANCTUARY SWEEP — Radiant Twin Sword & Shield Spiral Flourish!
        const reach = Math.max(0, strike) * 34;
        swordX = 24 + reach;
        swordY = -44 + bob;
        swordAngle = -0.8 + animP * 3.1;
        shieldX = 10 + reach * 0.4;
        shieldY = -42 + bob;
      }
    } else if (isThrow) {
      // Dedicated Rose Shield-Throw Discus Follow-Through Pose!
      const hurl = Math.max(0, strike) * 30;
      shieldX = 10 + hurl;
      shieldY = -54 + bob;
      swordX = -12 - hurl * 0.25;
      swordY = -44 + bob;
      swordAngle = -0.65;
    } else if (isHeal) {
      // Radiant Sanctuary Healing Pose — arms lifted gracefully with petal aura!
      swordX = 22;
      swordY = -70 + bob;
      swordAngle = -0.35;
      shieldX = -22;
      shieldY = -68 + bob;
    }

    // Rear Shield Arm + Rose Quartz's Defensive Shield (drawn cleanly at left hip!)
    this.drawArticulatedArm(ctx, -13, -57 + bob, (-13 + shieldX) * 0.5, -49 + bob, shieldX, shieldY, '#fce4ec', '#fce4ec', 7.2, 6.2, '#fce4ec', 4.2);

    // Articulated Sword Arm + Legendary Broadsword
    this.drawArticulatedArm(ctx, 13, -57 + bob, (13 + swordX) * 0.5, -51 + bob, swordX, swordY, '#fce4ec', '#fce4ec', 7.4, 6.4, '#fce4ec', 4.4);

    ctx.save();
    ctx.translate(swordX, swordY);
    ctx.rotate(swordAngle);
    ctx.strokeStyle = '#9d174d';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(-2, 20);
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(-2, 22, 4.8, 0, Math.PI * 2);
    ctx.fill();

    this.drawMiniStar(ctx, 0, 0, 9.2);
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Sleek Pink Broadsword Blade
    ctx.fillStyle = 'rgba(244, 114, 182, 0.96)';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-6.8, 0);
    ctx.lineTo(-6.8, -42);
    ctx.lineTo(0, -54);
    ctx.lineTo(6.8, -42);
    ctx.lineTo(6.8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-1.1, -46, 2.2, 42);
    ctx.restore();

    // Rose Quartz's Defensive Shield (Hidden briefly during [K] Shield Throw flight!)
    if (!(isThrow && animP > 0.25)) {
      ctx.save();
      ctx.translate(shieldX, shieldY);
      const shieldR = 16.5;
      ctx.fillStyle = 'rgba(255, 96, 151, 0.84)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, shieldR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#be185d';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 3.5; a += 0.25) {
        const sr = (a / (Math.PI * 3.5)) * (shieldR - 3.5);
        const sx = Math.cos(a) * sr;
        const sy = Math.sin(a) * sr;
        if (a === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      this.drawMiniStar(ctx, 0, 0, 6);
      ctx.restore();
    }

    if (isHeal) {
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 207, 232, 0.85)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, -60 + bob, 34 + Math.sin(Date.now() / 80) * 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ff6097';
      ctx.beginPath();
      ctx.arc(4, -72 + bob + ((Date.now() / 25) % 18), 3, 0, Math.PI * 2);
      ctx.arc(-4, -72 + bob + (((Date.now() / 25) + 9) % 18), 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  },

  drawMiniStar(ctx, cx, cy, radius) {
    let rot = (Math.PI / 2) * 3;
    const spikes = 5;
    const step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(cx, cy - radius);
    for (let i = 0; i < spikes; i++) {
      ctx.lineTo(cx + Math.cos(rot) * radius, cy + Math.sin(rot) * radius);
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * (radius * 0.45), cy + Math.sin(rot) * (radius * 0.45));
      rot += step;
    }
    ctx.closePath();
    ctx.fill();
  },

  // --- SHOW-ACCURATE CONNIE MAHESWARAN (SAVE THE LIGHT DESIGN) ---
  drawConnie(ctx, bob, animP = 0, actionType = '') {
    const motion = this.getCharacterMotionState();
    const legs = this.getLegKinematics(animP, actionType);
    const hair = this.getHairSway(animP, actionType);
    const strike = this.getStrikeCurve(animP);
    const combo = this.attackCombo;
    const isPunch = (actionType === 'punch');
    const isSpecial = (actionType === 'throw');
    const isSkill = (actionType === 'skill');

    // Lars/Lion lore: If revived in 2P Arcade Mode, Connie becomes Pink Connie!
    const pinkRev = !!this.isPinkRevived;
    const ink = pinkRev ? '#831843' : '#1c1110';
    const hairMain = pinkRev ? '#f472b6' : '#1e1114';
    const hairSheen = pinkRev ? '#fbcfe8' : '#3f282d';
    const skinMain = pinkRev ? '#f9a8d4' : '#8d4e31';
    const skinShade = pinkRev ? '#ec4899' : '#6c3820';
    const faceDarkShade = pinkRev ? '#db2777' : '#733b22';
    const irisColor = pinkRev ? '#831843' : '#1c1110';

    if (pinkRev) {
      ctx.save();
      const auraGrad = ctx.createRadialGradient(0, -45 + bob, 6, 0, -45 + bob, 42);
      auraGrad.addColorStop(0, 'rgba(244, 114, 182, 0.34)');
      auraGrad.addColorStop(1, 'rgba(244, 114, 182, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(0, -45 + bob, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 0. STEVEN UNIVERSE FUTURE CONNIE: SHORT CHIN-LENGTH WAVY BOB!
    const swX = hair.swayX * 0.45;
    const swY = hair.swayY * 0.3;
    ctx.fillStyle = hairMain;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(2, -91 + bob);
    ctx.bezierCurveTo(-17, -92 + bob, -23 + swX * 0.5, -77 + bob, -19 + swX * 0.7, -63 + bob + swY * 0.4);
    ctx.quadraticCurveTo(-13 + swX * 0.6, -57 + bob + swY * 0.3, -4, -60 + bob);
    ctx.quadraticCurveTo(6, -58 + bob, 15, -61 + bob);
    ctx.bezierCurveTo(21, -67 + bob, 19, -82 + bob, 13, -88 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle short-bob wave sheen
    ctx.strokeStyle = hairSheen;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-10, -83 + bob);
    ctx.quadraticCurveTo(-16 + swX * 0.4, -73 + bob, -14 + swX * 0.6, -64 + bob + swY * 0.3);
    ctx.stroke();

    // 1. SU Future Connie: Cuffed Light-Blue Denim Shorts, Athletic White Crew Socks & Coral-Red Sneakers
    const drawConnieLeg = (lx, ly, rot, darken) => {
      ctx.save();
      ctx.translate(lx, -26 + bob + ly);
      ctx.rotate(rot);
      // Light-blue denim shorts leg
      this.drawCelTaperedLimb(ctx, 0, 0, 0, 10, 5.2, 4.6, darken ? '#3b82f6' : '#60a5fa', '#2563eb', 1);
      // Rolled pale denim cuff
      ctx.fillStyle = '#93c5fd';
      ctx.beginPath(); ctx.ellipse(0, 10.5, 5.0, 2.0, 0, 0, Math.PI * 2); ctx.fill();
      // Bare lower leg
      this.drawCelTaperedLimb(ctx, 0, 11.5, 0, 17.0, 3.8, 3.3, skinMain, skinShade, 1);
      // White athletic crew sock
      this.drawCelTaperedLimb(ctx, 0, 16.5, 0, 20.5, 3.5, 3.2, '#f8fafc', '#cbd5e1', 1);
      // Coral-red & white high-top sneaker
      this.drawCelBoot(ctx, 0.5, 24.5, 9.2, 5.6, '#f43f5e', '#ffffff', '#ffffff');
      ctx.restore();
    };
    drawConnieLeg(-6 + legs.backX, legs.backY, legs.backRot, true);
    drawConnieLeg(6 + legs.frontX, legs.frontY, legs.frontRot, false);

    // 2. Rear Left Arm (SU Future cropped teal jacket sleeve + bare forearm)
    if (isPunch && combo === 0) {
      const poise = Math.max(0, strike) * 6;
      this.drawArticulatedArm(ctx, -10, -54 + bob, -19 - poise * 0.5, -58 + bob, -26 - poise, -65 + bob, '#14b8a6', skinMain, 6.6, 5.4, skinMain, 3.8);
    } else if (!isPunch && !isSpecial && !isSkill) {
      const armSwing = motion.armSwingB * 12;
      this.drawArticulatedArm(ctx, -10, -54 + bob, -15 - armSwing * 0.5, -44 + bob, -13 - armSwing, -34 + bob, '#14b8a6', skinMain, 6.4, 5.2, skinMain, 3.6);
    }

    // 3. Steven Universe Future Connie Outfit: Coral-Pink Collared Top + Open Teal Cropped Jacket + Light-Blue Denim Shorts!
    // Inner coral-pink tee
    ctx.fillStyle = '#fb7185';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10.5, -57 + bob);
    ctx.quadraticCurveTo(0, -59 + bob, 10.5, -57 + bob);
    ctx.quadraticCurveTo(12.0, -43 + bob, 10.2, -29 + bob);
    ctx.lineTo(-10.2, -29 + bob);
    ctx.quadraticCurveTo(-12.0, -43 + bob, -10.5, -57 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Crisp white shirt collar
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-5.8, -57.5 + bob); ctx.lineTo(-2.0, -51.5 + bob); ctx.lineTo(0, -54.5 + bob);
    ctx.lineTo(2.0, -51.5 + bob); ctx.lineTo(5.8, -57.5 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Open cropped turquoise-teal SU Future jacket panels
    ctx.fillStyle = '#2dd4bf';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-10.8, -57 + bob);
    ctx.lineTo(-4.2, -57 + bob);
    ctx.lineTo(-5.2, -33 + bob);
    ctx.lineTo(-11.2, -33 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(10.8, -57 + bob);
    ctx.lineTo(4.2, -57 + bob);
    ctx.lineTo(5.2, -33 + bob);
    ctx.lineTo(11.2, -33 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Jacket lapel trim
    ctx.fillStyle = '#0d9488';
    ctx.fillRect(-5.2, -55 + bob, 1.8, 12);
    ctx.fillRect(3.4, -55 + bob, 1.8, 12);
    // Fitted light-blue denim shorts waistband
    ctx.fillStyle = '#3b82f6';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-10.8, -31 + bob, 21.6, 8, 2.5);
    ctx.fill();
    ctx.stroke();

    // 4. Tapered Neck & Sculpted Cel Face with Warm Shading & Crisp Ink Outline!
    this.drawCelTaperedLimb(ctx, 0, -57 + bob, 0, -66 + bob, 3.6, 3.2, skinMain, skinShade, 1);
    ctx.fillStyle = skinMain;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0.4, -74 + bob, 12.6, 13.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(69, 26, 3, 0.22)';
    ctx.beginPath(); ctx.ellipse(-4.5, -69 + bob, 11, 10, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pinkRev ? 'rgba(255, 255, 255, 0.25)' : 'rgba(244, 114, 182, 0.24)';
    ctx.beginPath(); ctx.ellipse(-5.5, -70 + bob, 2.8, 1.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(7.2, -70 + bob, 2.6, 1.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(0.4, -74 + bob, 12.6, 13.6, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Sculpted Wavy Crown Hairline & Cheek-Framing S-Wave Tendrils!
    ctx.fillStyle = hairMain;
    ctx.beginPath();
    ctx.moveTo(-13.8, -77 + bob);
    ctx.quadraticCurveTo(-13, -91 + bob, 0, -91 + bob);
    ctx.quadraticCurveTo(13, -91 + bob, 13.8, -78 + bob);
    ctx.bezierCurveTo(17.5, -71 + bob, 15.5, -61 + bob, 17.5, -54 + bob);
    ctx.quadraticCurveTo(12.5, -57 + bob, 11.8, -73 + bob);
    ctx.quadraticCurveTo(5, -83.5 + bob, -2, -81.5 + bob);
    ctx.quadraticCurveTo(-8, -83.5 + bob, -11.8, -75 + bob);
    ctx.quadraticCurveTo(-11.8, -62 + bob, -15.8 + swX * 0.25, -52 + bob);
    ctx.bezierCurveTo(-18.5, -60 + bob, -16.8, -70 + bob, -13.8, -77 + bob);
    ctx.closePath();
    ctx.fill();

    // 5. Iconic Connie Turquoise Adventure Headband + Hair Highlight!
    ctx.strokeStyle = pinkRev ? '#f9a8d4' : '#14b8a6';
    ctx.lineWidth = 3.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -76 + bob, 13.2, Math.PI * 1.16, Math.PI * 1.84);
    ctx.stroke();
    ctx.strokeStyle = hairSheen;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -79.5 + bob, 12.2, Math.PI * 1.24, Math.PI * 1.76);
    ctx.stroke();

    // Subtle sculpted nose
    ctx.strokeStyle = faceDarkShade;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(1.8, -71.2 + bob, 1.5, -0.4, 1.3);
    ctx.stroke();

    // 6. Clean Expressive Knight Eyes (Mood-Aware!)
    const mood = this.getFaceMood();
    if (mood === 'hurt') {
      this.drawHeroHurtEye(ctx, -3.6, -74.8 + bob, 3.1, irisColor, 1);
      this.drawHeroHurtEye(ctx, 5.2, -74.8 + bob, 3.1, irisColor, -1);
    } else if (this.isBlinking && mood !== 'fierce' && mood !== 'guard') {
      ctx.strokeStyle = irisColor;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(-3.6, -74.5 + bob, 3.4, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.arc(5.2, -74.5 + bob, 3.4, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
    } else {
      for (const [ex, px, lashDir] of [[-3.6, -3.1, -1], [5.2, 5.6, 1]]) {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.ellipse(ex, -75 + bob, 3.5, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = irisColor;
        ctx.beginPath(); ctx.ellipse(px, -74.6 + bob, 2.3, 3.4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(px + 0.8, -76 + bob, 1.25, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(px - 0.8, -73.4 + bob, 0.6, 0, Math.PI * 2); ctx.fill();
        // Crisp expressive eyelash
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(ex + lashDir * 2.5, -78 + bob);
        ctx.lineTo(ex + lashDir * 4.5, -79.2 + bob);
        ctx.stroke();
      }
    }

    ctx.strokeStyle = irisColor;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    if (mood === 'fierce' || mood === 'guard') {
      ctx.moveTo(-8, -82.5 + bob); ctx.lineTo(-1, -80.2 + bob);
      ctx.moveTo(2.2, -80.2 + bob); ctx.lineTo(9.5, -82.5 + bob);
    } else if (mood === 'hurt') {
      ctx.moveTo(-8, -80.5 + bob); ctx.lineTo(-1, -82.8 + bob);
      ctx.moveTo(2.2, -82.8 + bob); ctx.lineTo(9.5, -80.5 + bob);
    } else {
      ctx.moveTo(-7.5, -81.5 + bob); ctx.quadraticCurveTo(-3.6, -83.8 + bob, -0.5, -81.5 + bob);
      ctx.moveTo(2.2, -81.5 + bob); ctx.quadraticCurveTo(5.6, -83.8 + bob, 9.2, -81.5 + bob);
    }
    ctx.stroke();

    // Confident Open Warrior Smile / Mood Mouth
    if (mood === 'hurt') {
      this.drawHeroHurtMouth(ctx, 0.8, -65.5 + bob, '#451a03', 4.6);
    } else if (mood === 'guard') {
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.7;
      ctx.beginPath(); ctx.moveTo(-3.5, -66 + bob); ctx.lineTo(5.0, -66.5 + bob); ctx.stroke();
    } else {
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.moveTo(-4.5, -67 + bob);
      ctx.quadraticCurveTo(0.8, -65.2 + bob, 5.8, -67 + bob);
      ctx.quadraticCurveTo(0.8, -60.2 + bob, -4.5, -67 + bob);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-4, -66.8 + bob);
      ctx.lineTo(5.2, -66.8 + bob);
      ctx.quadraticCurveTo(0.8, -64.2 + bob, -4, -66.8 + bob);
      ctx.fill();
    }

    if (this.isPinkOverdrive) {
      ctx.fillStyle = '#f472b6';
      this.drawMiniStar(ctx, 0, -85 + bob, 5.5);
    }

    // 7. PEARL'S DISCIPLE SWORDSMANSHIP CHOREOGRAPHY (Distinct 4-Hit Iaido Style!)
    let swordX = 18;
    let swordY = -43 + bob;
    let swordAngle = 0.36;

    if (isPunch) {
      if (combo === 0) {
        // Hit 1: Instant Iaido Quick-Draw Thrust!
        const reach = strike * 36;
        swordX = 18 + reach;
        swordY = -48 + bob;
        swordAngle = Math.PI * 0.48;
        this.drawArticulatedArm(ctx, 9, -54 + bob, 14 + reach * 0.45, -51 + bob, swordX, swordY, '#2dd4bf', skinMain, 6.6, 5.4, skinMain, 4.0);
      } else if (combo === 1) {
        // Hit 2: Rising Two-Handed Diagonal Cross-Cut!
        const reach = Math.max(0, strike) * 28;
        swordX = 18 + reach;
        swordY = -50 + bob - Math.max(0, strike) * 6;
        swordAngle = 2.35 - Math.min(1, animP * 1.35) * 2.15;
        this.drawArticulatedArm(ctx, -6, -54 + bob, 6, -51 + bob, swordX - 3, swordY + 2, '#14b8a6', skinMain, 6.2, 5.0);
        this.drawArticulatedArm(ctx, 9, -54 + bob, 14, -52 + bob, swordX, swordY, '#2dd4bf', skinMain, 6.6, 5.4, skinMain, 4.0);
      } else if (combo === 2) {
        // Hit 3: Spinning Horizontal Iaido Draw-Cut!
        const reach = Math.max(0, strike) * 30;
        swordX = 20 + reach;
        swordY = -46 + bob;
        swordAngle = 1.65 - Math.min(1, animP * 1.4) * 0.45;
        this.drawArticulatedArm(ctx, 9, -54 + bob, 16 + reach * 0.4, -50 + bob, swordX, swordY, '#2dd4bf', skinMain, 6.6, 5.4, skinMain, 4.0);
      } else if (combo === 3) {
        // Hit 4: Acrobatic Vaulting Crescent Slash!
        const reach = Math.max(0, strike) * 32;
        swordX = 19 + reach;
        swordY = -56 + bob - Math.sin(animP * Math.PI) * 16;
        swordAngle = -1.2 + animP * 3.6;
        this.drawArticulatedArm(ctx, 9, -54 + bob, 15, -53 + bob, swordX, swordY, '#2dd4bf', skinMain, 6.6, 5.4, skinMain, 4.0);
      } else {
        // Hit 5 (Finisher): Two-Handed Helm-Splitter Overhead Cleave!
        const reach = Math.max(0, strike) * 36;
        swordX = 20 + reach;
        swordY = animP < 0.34 ? (-68 + bob) : (-40 + bob);
        swordAngle = -0.7 + Math.min(1, animP * 1.35) * 2.95;
        this.drawArticulatedArm(ctx, -6, -54 + bob, 6, swordY - 6, swordX - 2, swordY, '#14b8a6', skinMain, 6.2, 5.0);
        this.drawArticulatedArm(ctx, 9, -54 + bob, 14, swordY - 4, swordX, swordY, '#2dd4bf', skinMain, 6.6, 5.4, skinMain, 4.0);
      }
    } else if (isSpecial) {
      // Sworn Iai-Lunge: Low aerodynamic dash-slash!
      const reach = Math.max(0, strike) * 28;
      swordX = 22 + reach;
      swordY = -46 + bob;
      swordAngle = 1.62;
      this.drawArticulatedArm(ctx, 9, -54 + bob, 16, -49 + bob, swordX, swordY, '#2dd4bf', skinMain, 6.6, 5.4, skinMain, 4.0);
    } else if (isSkill) {
      // Tactical Parry Counter-Guard Pose!
      swordX = 24;
      swordY = -44 + bob;
      swordAngle = 1.85;
      this.drawArticulatedArm(ctx, 9, -54 + bob, 16, -48 + bob, swordX, swordY, '#2dd4bf', skinMain, 6.6, 5.4, skinMain, 4.0);
    } else {
      const cSw = motion.armSwingF * 10;
      swordX = 18 + cSw * 0.45;
      swordY = -43 + bob + cSw * 0.28;
      swordAngle = 0.38 + motion.armSwingF * 0.08;
      this.drawArticulatedArm(ctx, 9, -54 + bob, 14 + cSw * 0.25, -48 + bob, swordX, swordY, '#2dd4bf', skinMain, 6.4, 5.2, skinMain, 3.8);
      // Signature Pink Glow-Bracelet on Connie's wrist!
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(swordX - 1.5, swordY - 1.5, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    this.drawConnieSword(ctx, swordX, swordY, swordAngle, isSkill);
  },

  drawConnieSword(ctx, swordX, swordY, swordAngle = 0.2, isSkill = false) {
    ctx.save();
    ctx.translate(swordX, swordY);
    ctx.rotate(swordAngle);

    // --- FULL-SIZED CANONICAL ROSE'S BROADSWORD (Forged by Bismuth) ---
    ctx.strokeStyle = '#9d174d';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-2, 18);
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(-2, 20, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    for (let pet = 0; pet < 5; pet++) {
      const pa = (Math.PI * 2 / 5) * pet - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(Math.cos(pa) * 6, Math.sin(pa) * 6, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();

    const bladeLen = this.isPinkOverdrive ? 66 : 52;
    const halfW = this.isPinkOverdrive ? 8.5 : 7.5;

    ctx.fillStyle = 'rgba(244, 114, 182, 0.96)';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-halfW, 0);
    ctx.lineTo(-halfW, -bladeLen + 10);
    ctx.lineTo(0, -bladeLen);
    ctx.lineTo(halfW, -bladeLen + 10);
    ctx.lineTo(halfW, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#db2777';
    ctx.fillRect(-1.5, -bladeLen + 14, 3, bladeLen - 16);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-0.8, -bladeLen + 12, 1.6, bladeLen - 18);

    if (isSkill || this.isPinkOverdrive) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    ctx.restore();
  },

  // --- SHOW-ACCURATE JASPER (SUPREME BETA QUARTZ JUGGERNAUT) ---
  drawJasper(ctx, bob, animP = 0, actionType = '') {
    if (this.isSpinDashing) {
      this.drawJasperSpinDash(ctx);
      return;
    }

    const motion = this.getCharacterMotionState();
    const legs = this.getLegKinematics(animP, actionType);
    const hair = this.getHairSway(animP, actionType);
    const strike = this.getStrikeCurve(animP);
    const combo = this.attackCombo;
    const isPunch = (actionType === 'punch');
    const isThrow = (actionType === 'throw');

    // 0. MASSIVE, WILD, FLOWING WAVY PALE PEACH-CREAM LION'S MANE (BACK CASCADE — ZERO CIRCLES!)
    const swX = hair.swayX * 0.9;
    const swY = hair.swayY * 0.55;
    // Warm amber-peach under-mane shadow waves (#fdba74)
    ctx.fillStyle = '#fdba74';
    ctx.beginPath();
    ctx.moveTo(4, -112 + bob);
    ctx.bezierCurveTo(-24, -114 + bob, -40 + swX * 0.5, -90 + bob, -34 + swX * 0.7, -68 + bob + swY * 0.4);
    ctx.bezierCurveTo(-44 + swX, -52 + bob + swY, -40 + swX * 1.15, -30 + bob + swY, -28 + swX * 1.2, -18 + bob + swY);
    ctx.quadraticCurveTo(-18 + swX, -26 + bob + swY, -16 + swX * 0.8, -36 + bob + swY);
    ctx.quadraticCurveTo(-8 + swX * 0.6, -20 + bob + swY, 2 + swX * 0.4, -26 + bob + swY);
    ctx.bezierCurveTo(22, -46 + bob, 28, -82 + bob, 18, -104 + bob);
    ctx.closePath();
    ctx.fill();

    // Main towering spiky cream-blush Beta Quartz mane with crisp ink outline (Jasper.webp!)
    const ink = '#241210';
    ctx.fillStyle = '#fce7dc';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(6, -116 + bob);
    ctx.bezierCurveTo(-18, -122 + bob, -38 + swX * 0.4, -98 + bob, -31 + swX * 0.6, -76 + bob + swY * 0.4);
    ctx.bezierCurveTo(-42 + swX * 0.85, -60 + bob + swY * 0.7, -38 + swX * 1.1, -38 + bob + swY, -25 + swX * 1.15, -22 + bob + swY);
    ctx.quadraticCurveTo(-16 + swX * 0.9, -30 + bob + swY, -14 + swX * 0.8, -40 + bob + swY * 0.7);
    ctx.quadraticCurveTo(-8 + swX * 0.65, -26 + bob + swY, 0 + swX * 0.45, -24 + bob + swY);
    ctx.quadraticCurveTo(8, -36 + bob, 10, -52 + bob);
    ctx.bezierCurveTo(24, -60 + bob, 29, -88 + bob, 19, -106 + bob);
    ctx.quadraticCurveTo(14, -115 + bob, 6, -116 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 1. Future Jasper: Tapered Dark-Espresso Torn-Knee Pants & Heavy Maroon Boots (Jasper.webp!)
    const drawJasperLeg = (lx, ly, rot, darken) => {
      ctx.save();
      ctx.translate(lx, -34 + bob + ly);
      ctx.rotate(rot);
      this.drawCelTaperedLimb(ctx, 0, 0, 0, 23, 7.8, 5.8, darken ? '#1f1212' : '#2b1a19', '#140a0a', 1);
      // Iconic jagged orange torn-knee cutout!
      ctx.fillStyle = '#f59e42';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-4, 10); ctx.lineTo(4.5, 9); ctx.lineTo(3, 13.5); ctx.lineTo(-3, 12.5);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      this.drawCelBoot(ctx, 0.5, 33, 12.5, 9.0, '#7f2424', '#3b1212', '#992b2b');
      ctx.restore();
    };
    drawJasperLeg(-9 + legs.backX, legs.backY, legs.backRot, true);
    drawJasperLeg(8 + legs.frontX, legs.frontY, legs.frontRot, false);

    // 2. Rear Left Muscular Arm w/ Crimson Stripe & Teal Corruption Patch (Jasper.webp!)
    if (!(isPunch && combo === 1)) {
      const chamber = (isPunch && (combo === 0 || combo === 2)) ? Math.max(0, strike) * 8 : motion.armSwingB * 14;
      this.drawArticulatedArm(ctx, -18, -68 + bob, -26 - chamber * 0.5, -56 + bob, -22 - chamber, -44 + bob, '#f59e42', '#dc2626', 12, 10.5, '#f59e42', 7);
      ctx.fillStyle = '#14b8a6';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(-21 - chamber * 0.25, -62 + bob, 4.8, 3.2, -0.3, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }

    // 3. Muscular V-Tapered Homeworld Quartz Warrior Bodysuit + Yellow Diamond Crest (Show-Accurate Jasper!)
    ctx.fillStyle = '#3b1518';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-16, -48 + bob);
    ctx.quadraticCurveTo(0, -45 + bob, 16, -48 + bob);
    ctx.quadraticCurveTo(18.5, -38 + bob, 16.5, -29 + bob);
    ctx.quadraticCurveTo(0, -26 + bob, -16.5, -29 + bob);
    ctx.quadraticCurveTo(-18.5, -38 + bob, -16, -48 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sculpted Broad-Shouldered Crimson/Maroon Homeworld Quartz Tunic!
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.moveTo(-21, -73 + bob);
    ctx.quadraticCurveTo(-12, -77 + bob, -7, -73 + bob);
    ctx.lineTo(0, -64 + bob);
    ctx.lineTo(7, -73 + bob);
    ctx.quadraticCurveTo(12, -77 + bob, 21, -73 + bob);
    ctx.quadraticCurveTo(22, -59 + bob, 16, -47 + bob);
    ctx.lineTo(-16, -47 + bob);
    ctx.quadraticCurveTo(-22, -59 + bob, -21, -73 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Warm terracotta V-armor chevrons & Yellow Diamond Chest Insignia
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.moveTo(-19, -71 + bob); ctx.lineTo(0, -56 + bob); ctx.lineTo(19, -71 + bob);
    ctx.lineTo(17, -58 + bob); ctx.lineTo(0, -49 + bob); ctx.lineTo(-17, -58 + bob);
    ctx.closePath();
    ctx.fill();
    // Glowing Yellow Diamond emblem on chest
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -62 + bob); ctx.lineTo(5.5, -55 + bob); ctx.lineTo(0, -48 + bob); ctx.lineTo(-5.5, -55 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 4. Muscular Neck & Fierce Sculpted Tiger-Striped Quartz Face (No Bug-Eyes!)
    this.drawCelTaperedLimb(ctx, 0, -72 + bob, 0, -82 + bob, 6.4, 5.6, '#f59e42', '#d97706', 1);
    ctx.fillStyle = '#f59e42';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-14.5, -99 + bob);
    ctx.quadraticCurveTo(0, -104 + bob, 14.5, -99 + bob);
    ctx.quadraticCurveTo(16.5, -86 + bob, 11.5, -75 + bob);
    ctx.quadraticCurveTo(0, -71 + bob, -11.5, -75 + bob);
    ctx.quadraticCurveTo(-16.5, -86 + bob, -14.5, -99 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bold Crimson-Red Quartz Tiger-Mask War Stripes across temples & cheeks
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.moveTo(-14.5, -96 + bob); ctx.lineTo(-4, -92.5 + bob); ctx.lineTo(0, -96 + bob); ctx.lineTo(4, -92.5 + bob); ctx.lineTo(14.5, -96 + bob);
    ctx.lineTo(14.2, -88 + bob); ctx.lineTo(6.5, -90 + bob); ctx.lineTo(0, -86 + bob); ctx.lineTo(-6.5, -90 + bob); ctx.lineTo(-14.2, -88 + bob);
    ctx.closePath();
    ctx.fill();
    // Cheek claw war-stripes
    ctx.beginPath();
    ctx.moveTo(-14, -84 + bob); ctx.lineTo(-7, -81.5 + bob); ctx.lineTo(-12.5, -78 + bob); ctx.closePath();
    ctx.moveTo(14, -84 + bob); ctx.lineTo(7, -81.5 + bob); ctx.lineTo(12.5, -78 + bob); ctx.closePath();
    ctx.fill();

    // Swept-Back Wild Lion's Mane Bangs Framing Her Forehead + Widow's Peak
    ctx.fillStyle = '#fce7dc';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -104 + bob);
    ctx.quadraticCurveTo(-11, -108 + bob, -17.5, -99 + bob);
    ctx.quadraticCurveTo(-20, -86 + bob, -15, -75 + bob);
    ctx.lineTo(-12.5, -93 + bob);
    ctx.lineTo(-4, -97 + bob);
    ctx.lineTo(0, -94 + bob);
    ctx.lineTo(4, -97 + bob);
    ctx.lineTo(12.5, -93 + bob);
    ctx.lineTo(15, -75 + bob);
    ctx.quadraticCurveTo(20, -86 + bob, 17.5, -99 + bob);
    ctx.quadraticCurveTo(11, -108 + bob, 0, -104 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle Sleek Future-Jasper Teal Corruption Scar-Horns tucked cleanly along brow crest
    ctx.fillStyle = '#0d9488';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.2;
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sgn * 6, -101 + bob);
      ctx.lineTo(sgn * 10.5, -106 + bob);
      ctx.lineTo(sgn * 11, -99 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // FIERCE NARROWED PREDATOR GOLDEN-AMBER EYES (Mood-Aware!)
    const mood = this.getFaceMood();
    if (mood === 'hurt') {
      this.drawHeroHurtEye(ctx, -6.2, -91.2 + bob, 3.3, '#450a0a', 1);
      this.drawHeroHurtEye(ctx, 6.2, -91.2 + bob, 3.3, '#450a0a', -1);
    } else {
      for (const sgn of [-1, 1]) {
        const ex = sgn * 6.2;
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(ex - sgn * 4.2, -91.5 + bob);
        ctx.lineTo(ex + sgn * 3.8, -94.2 + bob);
        ctx.lineTo(ex + sgn * 3.0, -89.2 + bob);
        ctx.lineTo(ex - sgn * 3.2, -88.8 + bob);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Sharp vertical predator iris & slit pupil
        ctx.fillStyle = '#ea580c';
        ctx.beginPath(); ctx.ellipse(ex + sgn * 0.4, -91.2 + bob, 1.8, 2.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#290707';
        ctx.beginPath(); ctx.ellipse(ex + sgn * 0.4, -91.2 + bob, 0.9, 1.8, 0, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Heavy Aggressive Quartz Brow Ridge
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (mood === 'hurt') {
      ctx.moveTo(-11.5, -94.5 + bob); ctx.lineTo(-2.0, -96.5 + bob);
      ctx.moveTo(2.0, -96.5 + bob); ctx.lineTo(11.5, -94.5 + bob);
    } else {
      ctx.moveTo(-11.5, -96.8 + bob); ctx.lineTo(-2.0, -93.2 + bob);
      ctx.moveTo(2.0, -93.2 + bob); ctx.lineTo(11.5, -96.8 + bob);
    }
    ctx.stroke();

    // Iconic Faceted Amber Diamond Gemstone ON NOSE
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0.2, -90.5 + bob);
    ctx.lineTo(4.6, -85.2 + bob);
    ctx.lineTo(0.2, -80.2 + bob);
    ctx.lineTo(-4.2, -85.2 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Gem top facet glint
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(0.2, -89.5 + bob); ctx.lineTo(2.4, -85.5 + bob); ctx.lineTo(0.2, -84.2 + bob); ctx.lineTo(-2.0, -85.5 + bob);
    ctx.closePath();
    ctx.fill();

    // Fierce Smirking Warrior Grin / Hurt Snarl
    if (mood === 'hurt') {
      this.drawHeroHurtMouth(ctx, 0.5, -76.5 + bob, '#450a0a', 5.4);
    } else {
      ctx.fillStyle = '#450a0a';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-6.2, -77.5 + bob);
      ctx.quadraticCurveTo(0, -76.5 + bob, 7.2, -79.2 + bob);
      ctx.lineTo(5.8, -74.2 + bob);
      ctx.quadraticCurveTo(0, -73 + bob, -5.5, -74.5 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-5.2, -77.2 + bob); ctx.lineTo(6.2, -78.6 + bob); ctx.lineTo(5.2, -75.5 + bob); ctx.lineTo(-4.8, -75.5 + bob);
      ctx.closePath();
      ctx.fill();
    }

    if (this.isPinkOverdrive) {
      ctx.fillStyle = '#ea580c';
      this.drawMiniStar(ctx, 0, -118 + bob, 7);
    }

    // 5. SUPREME BETA QUARTZ BRAWLER ARMS & CRASH HELMET CHOREOGRAPHY (Distinct 4-Hit Juggernaut Style!)
    if (isThrow) {
      // [K] Crash Helmet Bull-Rush: Braced Battering-Ram Arms + Iconic Horned Bronze/Amber Crash Helmet!
      this.drawArticulatedArm(ctx, 16, -66 + bob, 10, -54 + bob, 20, -56 + bob, '#f59e42', '#b91c1c', 12.5, 11, '#ea580c', 8);
      ctx.fillStyle = '#b45309';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(2, -92 + bob, 22, -Math.PI * 0.85, Math.PI * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glowing translucent orange visor Hammer-Horn protruding forward!
      ctx.fillStyle = 'rgba(249, 115, 22, 0.92)';
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(14, -104 + bob);
      ctx.lineTo(44, -92 + bob);
      ctx.lineTo(39, -79 + bob);
      ctx.lineTo(12, -82 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (isPunch) {
      if (combo === 0) {
        // Hit 1: Crushing Beta Haymaker Straight!
        const reach = strike * 36;
        const fx = 24 + reach;
        const fy = -55 + bob;
        this.drawArticulatedArm(ctx, 16, -66 + bob, 19 + reach * 0.45, -60 + bob, fx, fy, '#f59e42', '#b91c1c', 13, 11.5, '#ea580c', 10);
        if (strike > 0.15) {
          ctx.fillStyle = '#fde047';
          this.drawMiniStar(ctx, fx + 10, fy, 7.5);
        }
      } else if (combo === 1) {
        // Hit 2: Brutal Armored Shoulder Ram Tackle!
        const ram = Math.max(0, strike) * 24;
        this.drawArticulatedArm(ctx, 16, -66 + bob, 24 + ram, -62 + bob, 16 + ram, -48 + bob, '#f59e42', '#b91c1c', 14, 11.5, '#ea580c', 9.5);
        ctx.fillStyle = 'rgba(249, 115, 22, 0.45)';
        ctx.beginPath(); ctx.arc(26 + ram, -60 + bob, 16, -Math.PI * 0.5, Math.PI * 0.5); ctx.fill();
      } else {
        // Hit 3 (Finisher): SEISMIC HELMET CRASH — Overhead Meteor Double-Slam + Blazing Crash Helmet Horn!
        const reach = Math.max(0, strike) * 34;
        const sy = animP < 0.32 ? (-104 + bob) : (-104 + bob + Math.min(1, (animP - 0.32) / 0.30) * 72);
        this.drawArticulatedArm(ctx, -14, -68 + bob, 2 + reach * 0.4, sy - 8, 18 + reach, sy, '#f59e42', '#b91c1c', 12.5, 11, '#ea580c', 10);
        this.drawArticulatedArm(ctx, 16, -68 + bob, 12 + reach * 0.45, sy - 6, 26 + reach, sy + 2, '#f59e42', '#b91c1c', 13.5, 12, '#ea580c', 11);
        // Blazing Crash Helmet horn crest during finisher smash!
        ctx.fillStyle = 'rgba(249, 115, 22, 0.9)';
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(8, -104 + bob); ctx.lineTo(36, -110 + bob); ctx.lineTo(26, -90 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fde047';
        this.drawDiamondInsignia(ctx, 28 + reach, sy + 2, 11);
      }
    } else {
      // Idle Muscular Tiger-Striped Right Arm w/ subtle teal scar + continuous sway
      const armSwing = motion.armSwingF * 13;
      this.drawArticulatedArm(ctx, 17, -68 + bob, 23 + armSwing * 0.4, -56 + bob, 21 + armSwing, -44 + bob, '#f59e42', '#b91c1c', 12.2, 10.8, '#ea580c', 7.2);
      ctx.fillStyle = '#0d9488';
      ctx.beginPath();
      ctx.ellipse(20 + armSwing * 0.2, -62 + bob, 3.6, 2.2, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  },

  // Authentic Lore: Jasper's Flaming Spiky Quartz Spin Dash
  drawJasperSpinDash(ctx) {
    ctx.save();
    const rot = (Date.now() / 22) * this.facing;
    const r = 28;

    // 1. Motion blur trails with orange flame
    for (let t = 1; t <= 3; t++) {
      ctx.save();
      ctx.globalAlpha = 0.30 / t;
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.arc(-t * 14, -24, r - t * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. Fiery ground sparks & smoke
    ctx.fillStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.beginPath();
    ctx.arc(-22, -8, 10, 0, Math.PI * 2);
    ctx.arc(-32, -10, 7, 0, Math.PI * 2);
    ctx.fill();

    // 3. Spiked Buzzsaw Outer Perimeter (Heavy Bronze & Amber Spikes)
    ctx.translate(0, -24);
    ctx.rotate(rot);

    const spikes = 10;
    ctx.fillStyle = '#c2410c';
    ctx.beginPath();
    for (let i = 0; i < spikes; i++) {
      const a = (i * Math.PI * 2) / spikes;
      const x1 = Math.cos(a) * (r + 9);
      const y1 = Math.sin(a) * (r + 9);
      const aMid = a + Math.PI / spikes;
      const x2 = Math.cos(aMid) * (r - 2);
      const y2 = Math.sin(aMid) * (r - 2);
      if (i === 0) ctx.moveTo(x1, y1);
      else ctx.lineTo(x1, y1);
      ctx.lineTo(x2, y2);
    }
    ctx.closePath();
    ctx.fill();

    // 4. Inner glowing amber/flame quartz core
    const coreGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
    coreGrad.addColorStop(0, '#fef08a');
    coreGrad.addColorStop(0.4, '#ea580c');
    coreGrad.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r - 3, 0, Math.PI * 2);
    ctx.fill();

    // 5. Faceted crystal star lines
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.5;
    for (let s = 0; s < 4; s++) {
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(14, 0);
      ctx.stroke();
      ctx.rotate(Math.PI / 4);
    }

    ctx.restore();
  },

  drawDiamondInsignia(ctx, cx, cy, radius) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - radius);
    ctx.lineTo(cx + radius * 0.7, cy);
    ctx.lineTo(cx, cy + radius);
    ctx.lineTo(cx - radius * 0.7, cy);
    ctx.closePath();
    ctx.fill();
  },

  drawDodgeVisuals(ctx, bob) {
    const c = this.activeChar;
    const time = Date.now();
    ctx.save();

    if (c === 'steven') {
      // Crystalline Pink Diamond Bubble Barrier & Fluttering Rose Petals
      const pulse = Math.sin(time / 60) * 3;
      ctx.strokeStyle = 'rgba(255, 105, 180, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -36 + bob, 32 + pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 192, 203, 0.35)';
      ctx.fill();
      // Floating Pink Star Facet
      ctx.fillStyle = '#ff6097';
      this.drawMiniStar(ctx, -this.dodgeDirection * 20, -36 + bob, 7);
    } else if (c === 'garnet') {
      // Boxer Dual Weave Trail: Ruby Fire & Sapphire Frost Speed Shadows
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      if (ctx.ellipse) ctx.ellipse(0, -32 + bob, 22, 28, 0, 0, Math.PI * 2);
      else ctx.arc(0, -32 + bob, 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (ctx.ellipse) ctx.ellipse(0, -30 + bob, 18, 24, 0, 0, Math.PI * 2);
      else ctx.arc(0, -30 + bob, 20, 0, Math.PI * 2);
      ctx.stroke();
      // Lightning Sparks
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-this.dodgeDirection * 15, -45 + bob);
      ctx.lineTo(-this.dodgeDirection * 30, -35 + bob);
      ctx.lineTo(-this.dodgeDirection * 22, -25 + bob);
      ctx.lineTo(-this.dodgeDirection * 38, -15 + bob);
      ctx.stroke();
    } else if (c === 'amethyst') {
      // Agile Violet Buzzsaw Spin Ring & Electric Crackles
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, -28 + bob, 30, 0, Math.PI * 1.6);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      this.drawMiniStar(ctx, -this.dodgeDirection * 22, -28 + bob, 6);
      // Electric sparks
      ctx.strokeStyle = '#f3e8ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -28 + bob, 36, Math.PI * 0.2, Math.PI * 0.9);
      ctx.stroke();
    } else if (c === 'pearl') {
      // Graceful Ballet Holographic Leap & Cyan Ribbon Trails
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.9)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      if (ctx.ellipse) ctx.ellipse(0, -45 + bob, 20, 42, 0.25, 0, Math.PI * 2);
      else ctx.arc(0, -45 + bob, 30, 0, Math.PI * 2);
      ctx.stroke();
      // Flowing silk sash ribbons
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-this.dodgeDirection * 12, -45 + bob);
      ctx.quadraticCurveTo(-this.dodgeDirection * 28, -35 + bob, -this.dodgeDirection * 40, -50 + bob);
      ctx.stroke();
      ctx.fillStyle = '#a5f3fc';
      this.drawMiniStar(ctx, -this.dodgeDirection * 24, -45 + bob, 5.5);
    } else if (c === 'bismuth') {
      // Molten Forge Heavy Shoulder Skid & Thermal Sparks
      ctx.fillStyle = 'rgba(249, 115, 22, 0.85)';
      ctx.fillRect(-26, -2, 52, 5);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-18, -4, 36, 3);
      // Glowing anvil shield ghost
      ctx.strokeStyle = '#ea580c';
      ctx.lineWidth = 2.5;
      ctx.fillStyle = 'rgba(234, 88, 12, 0.25)';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-22, -62 + bob, 44, 46, 10);
      else ctx.rect(-22, -62 + bob, 44, 46);
      ctx.fill();
      ctx.stroke();
    } else if (c === 'peridot') {
      // Panicked Magnetic Thruster Glide & Floating Scraps
      ctx.strokeStyle = '#84cc16';
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (ctx.ellipse) ctx.ellipse(0, 2, 28, 8, 0, 0, Math.PI * 2);
      else ctx.arc(0, 2, 18, 0, Math.PI * 2);
      ctx.stroke();
      // Green magnetic pulse wave
      ctx.strokeStyle = '#a3e635';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (ctx.ellipse) ctx.ellipse(0, -32 + bob, 22, 26, 0, 0, Math.PI * 2);
      else ctx.arc(0, -32 + bob, 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      this.drawMiniStar(ctx, -this.dodgeDirection * 24, -30 + bob, 6);
    } else if (c === 'lapis') {
      // Fluid Hydro-Mist Phase Shimmer & Water Crest Droplets
      ctx.fillStyle = 'rgba(56, 189, 248, 0.75)';
      for (let d = -24; d <= 24; d += 8) {
        ctx.beginPath();
        ctx.arc(d, -20 - Math.abs(d) * 0.7 + bob, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -36 + bob, 32, -Math.PI * 0.4, Math.PI * 0.8);
      ctx.stroke();
    } else if (c === 'rose') {
      // Divine Celestial Levitation Glide & Sacred Blooming Petals
      ctx.fillStyle = '#ff6097';
      for (let r = 0; r < 5; r++) {
        const a = (time / 140) + (r * Math.PI * 2 / 5);
        ctx.beginPath();
        if (ctx.ellipse) ctx.ellipse(Math.cos(a) * 32, -42 + Math.sin(a) * 18 + bob, 6, 3.5, a, 0, Math.PI * 2);
        else ctx.arc(Math.cos(a) * 32, -42 + Math.sin(a) * 18 + bob, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255, 228, 230, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -42 + bob, 38, 0, Math.PI * 2);
      ctx.stroke();
    } else if (c === 'connie') {
      // Pearl's Disciple: Acrobatic Fencing Tumble Roll & Rose Blade Glint
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.95)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (ctx.ellipse) ctx.ellipse(0, -36 + bob, 25, 36, 0.25, 0, Math.PI * 2);
      else ctx.arc(0, -36 + bob, 28, 0, Math.PI * 2);
      ctx.stroke();
      // Swift fencing sword gleam
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-this.dodgeDirection * 20, -50 + bob);
      ctx.lineTo(this.dodgeDirection * 35, -25 + bob);
      ctx.stroke();
      ctx.fillStyle = '#fbcfe8';
      this.drawMiniStar(ctx, this.dodgeDirection * 30, -25 + bob, 6.5);
    } else if (c === 'jasper') {
      // Supreme Beta Quartz Ram: Armored Shoulder Tackle & Fiery Shockwave
      ctx.strokeStyle = '#ea580c';
      ctx.lineWidth = 3;
      ctx.fillStyle = 'rgba(234, 88, 12, 0.35)';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-24, -68 + bob, 48, 52, 12);
      else ctx.rect(-24, -68 + bob, 48, 52);
      ctx.fill();
      ctx.stroke();
      // Fiery ground friction sparks
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-30, -3, 60, 5);
      ctx.fillStyle = '#ef4444';
      this.drawDiamondInsignia(ctx, this.dodgeDirection * 26, -50 + bob, 7);
    }

    ctx.restore();
  },

  // ==========================================================================
  // CANONICAL GEM FUSION DRAWING ENGINE (OFFICIAL STEVEN UNIVERSE SHOW LORE)
  // ==========================================================================
  drawFallenHero(ctx) {
    ctx.save();
    const isHumanoid = (this.activeChar === 'steven' || this.activeChar === 'connie');

    if (isHumanoid) {
      // -------------------------------------------------------------
      // HUMAN / HALF-HUMAN KNOCKOUT: LIE DOWN FLAT ON THE FLOOR
      // -------------------------------------------------------------
      const lyingY = this.y - 4;
      const facing = this.facing || 1;

      ctx.save();
      ctx.translate(this.x, lyingY);
      ctx.scale(facing, 1);

      if (this.activeChar === 'steven') {
        // --- STEVEN UNIVERSE LYING DOWN ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.ellipse(0, 0, 36, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Stretched legs (jeans)
        ctx.fillStyle = '#1d4ed8';
        ctx.beginPath();
        ctx.roundRect(-36, -8, 26, 7, 3);
        ctx.fill();

        // Flip-flops
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(-38, -6, 5, 5);

        // Torso / Salmon-pink T-shirt
        ctx.fillStyle = '#ff2a6d';
        ctx.beginPath();
        ctx.roundRect(-14, -13, 26, 12, 4);
        ctx.fill();

        // Golden Star on T-shirt
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('★', -1, -4);

        // Steven's head resting peacefully
        ctx.fillStyle = '#1c1917'; // Curly dark hair back
        ctx.beginPath();
        ctx.arc(20, -11, 13, 0, Math.PI * 2);
        ctx.fill();

        // Head skin
        ctx.fillStyle = '#ffd1b3';
        ctx.beginPath();
        ctx.arc(18, -10, 10, 0, Math.PI * 2);
        ctx.fill();

        // Sleeping closed eyes (⌒ ⌒)
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(15, -10, 2.5, Math.PI, 0, false);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(21, -10, 2.5, Math.PI, 0, false);
        ctx.stroke();

        // Peaceful mouth
        ctx.beginPath();
        ctx.arc(18, -5, 2, 0, Math.PI, false);
        ctx.stroke();

        // Rose Quartz Shield resting flat on the ground beside him
        ctx.save();
        ctx.translate(-8, -4);
        ctx.fillStyle = 'rgba(244, 114, 182, 0.75)';
        ctx.beginPath();
        ctx.ellipse(0, 0, 14, 6, -0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.ellipse(0, 0, 7, 3, -0.15, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

      } else {
        // --- CONNIE MAHESWARAN LYING DOWN ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.ellipse(0, 0, 36, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        // Stretched legs (training pants)
        ctx.fillStyle = '#0284c7';
        ctx.beginPath();
        ctx.roundRect(-34, -7, 24, 6, 2);
        ctx.fill();

        // Boots
        ctx.fillStyle = '#475569';
        ctx.fillRect(-36, -5, 5, 5);

        // Tunic / training shirt
        ctx.fillStyle = '#f472b6';
        ctx.beginPath();
        ctx.roundRect(-13, -12, 24, 11, 4);
        ctx.fill();

        // Connie's long hair resting on ground (pink if revived as Pink Connie!)
        ctx.fillStyle = this.isPinkRevived ? '#f472b6' : '#0f172a';
        ctx.beginPath();
        ctx.ellipse(18, -8, 12, 9, 0, 0, Math.PI * 2);
        ctx.fill();

        // Face
        ctx.fillStyle = this.isPinkRevived ? '#f9a8d4' : '#9a3412';
        ctx.beginPath();
        ctx.arc(17, -9, 8.5, 0, Math.PI * 2);
        ctx.fill();

        // Connie's spectacles / glasses
        ctx.strokeStyle = '#ec4899';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(13, -12, 4, 4);
        ctx.strokeRect(18, -12, 4, 4);
        ctx.beginPath();
        ctx.moveTo(17, -10);
        ctx.lineTo(18, -10);
        ctx.stroke();

        // Sleeping eyes (⌒ ⌒)
        ctx.strokeStyle = '#1e1b4b';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(15, -9, 1.8, Math.PI, 0, false);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(20, -9, 1.8, Math.PI, 0, false);
        ctx.stroke();

        // Rose Sword resting flat on the ground
        ctx.save();
        ctx.translate(-4, -3);
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-18, 0);
        ctx.lineTo(8, 0);
        ctx.stroke();
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(-18, -3, 3, 6);
        ctx.fillStyle = '#fb7185';
        ctx.fillRect(-22, -1.5, 4, 3);
        ctx.restore();
      }

      ctx.restore(); // restore translation

      // Dizzy cartoon stars orbiting overhead
      const dizzyAngle = this.fallenTimer * 3.5;
      const starColors = ['#fde047', '#38bdf8', '#f472b6'];
      for (let s = 0; s < 3; s++) {
        const a = dizzyAngle + (s * Math.PI * 2 / 3);
        const starX = this.x + Math.cos(a) * 16;
        const starY = lyingY - 26 + Math.sin(a) * 5;
        ctx.fillStyle = starColors[s];
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('💫', starX, starY);
      }

      // Overhead Status Badge
      const heroName = (this.activeChar === 'steven') ? 'STEVEN' : 'CONNIE';
      const isArcRev = (this.reviveTimer > 0);
      const isPinkHumanRev = isArcRev && this.activeChar === 'connie';
      if (isArcRev) {
        // Gentle rising aura & final 3-second luminous reformation silhouette (Pink Lion/Lars aura for Connie!)
        const elapsedRev = Math.max(0, (this.reviveTotal || 18) - this.reviveTimer);
        const auraLift = Math.min(1, elapsedRev / 3.5) * 28 + Math.sin(this.fallenTimer * 2.8) * 4;
        const revCol = isPinkHumanRev ? '#f472b6' : '#fda4af';
        const auraR = (this.isReforming ? 42 : 24) + Math.sin(this.fallenTimer * 5) * 4;
        const orbGrad = ctx.createRadialGradient(this.x, lyingY - 12 - auraLift, 4, this.x, lyingY - 12 - auraLift, auraR);
        orbGrad.addColorStop(0, '#ffffff');
        orbGrad.addColorStop(0.45, revCol);
        orbGrad.addColorStop(1, 'rgba(244, 114, 182, 0)');
        ctx.save();
        ctx.globalAlpha = this.isReforming ? 0.85 : 0.45;
        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(this.x, lyingY - 12 - auraLift, auraR, 0, Math.PI * 2);
        ctx.fill();

        if (this.isReforming) {
          const p = Math.max(0, Math.min(1, this.reformProgress || 0));
          // Vertical rising light column + reforming humanoid silhouette
          const beamGrad = ctx.createLinearGradient(0, this.y - 105, 0, this.y);
          beamGrad.addColorStop(0, 'rgba(255,255,255,0)');
          beamGrad.addColorStop(0.5, revCol);
          beamGrad.addColorStop(1, '#ffffff');
          ctx.globalAlpha = 0.35 + p * 0.45;
          ctx.fillStyle = beamGrad;
          ctx.fillRect(this.x - 24, this.y - 105, 48, 105);

          ctx.globalAlpha = 0.4 + p * 0.55;
          ctx.fillStyle = isPinkHumanRev ? '#fbcfe8' : '#ffffff';
          const hScale = 0.55 + p * 0.45;
          ctx.beginPath();
          ctx.ellipse(this.x, this.y - 34 * hScale, 13 * hScale, 28 * hScale, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(this.x, this.y - 68 * hScale, 12 * hScale, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.strokeStyle = isPinkHumanRev ? '#f472b6' : '#f43f5e';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(this.x - 68, lyingY - 50, 136, 19, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isPinkHumanRev ? '#fbcfe8' : '#fecdd3';
      ctx.font = 'bold 9px "Rubik", "Outfit", sans-serif';
      ctx.textAlign = 'center';
      const badgeMsg = this.isReforming
        ? `🌸 ${isPinkHumanRev ? 'PINK CONNIE' : heroName} IN ${this.reviveTimer.toFixed(1)}s`
        : (isArcRev ? `⏳ ${heroName} REVIVES ${Math.ceil(this.reviveTimer)}s` : `💔 ${heroName} DOWN (0 HP)`);
      ctx.fillText(badgeMsg, this.x, lyingY - 37);

    } else {
      // -------------------------------------------------------------
      // FULL GEM POOFED: GEMSTONE FLOATS UP & REFORMS INTO FORM OVER 3S
      // -------------------------------------------------------------
      const isArcRev = (this.reviveTimer > 0);
      const elapsedRev = isArcRev ? Math.max(0, (this.reviveTotal || 18) - this.reviveTimer) : 0;
      const baseFloat = isArcRev ? (Math.min(1, elapsedRev / 3.2) * 38 + Math.sin(this.fallenTimer * 2.8) * 5) : 0;
      const gemY = this.y - 6 - baseFloat;
      const pulse = 0.85 + Math.sin(this.fallenTimer * 4.0) * 0.15;

      const gemInfo = {
        garnet: { name: 'GARNET', color: '#ef4444', aura: 'rgba(239, 68, 68, 0.45)' },
        amethyst: { name: 'AMETHYST', color: '#a855f7', aura: 'rgba(168, 85, 247, 0.45)' },
        pearl: { name: 'PEARL', color: '#38bdf8', aura: 'rgba(56, 189, 248, 0.45)' },
        bismuth: { name: 'BISMUTH', color: '#f97316', aura: 'rgba(249, 115, 22, 0.45)' },
        peridot: { name: 'PERIDOT', color: '#22c55e', aura: 'rgba(34, 197, 94, 0.45)' },
        lapis: { name: 'LAPIS', color: '#0ea5e9', aura: 'rgba(14, 165, 233, 0.45)' },
        rose: { name: 'ROSE QUARTZ', color: '#f43f5e', aura: 'rgba(244, 63, 94, 0.45)' },
        jasper: { name: 'JASPER', color: '#ea580c', aura: 'rgba(234, 88, 12, 0.45)' }
      }[this.activeChar] || { name: 'GEM', color: '#c084fc', aura: 'rgba(192, 132, 252, 0.45)' };

      const auraGrad = ctx.createRadialGradient(this.x, gemY, 4, this.x, gemY, 26 * pulse);
      auraGrad.addColorStop(0, gemInfo.aura);
      auraGrad.addColorStop(0.7, 'rgba(255, 255, 255, 0.15)');
      auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.ellipse(this.x, gemY, 28 * pulse, 10 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(this.x, gemY);

      if (this.activeChar === 'garnet') {
        // Garnet: Twin Gemstones side-by-side (Ruby left, Sapphire right)
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.rect(-13, -7, 10, 10);
        ctx.fill();
        ctx.strokeStyle = '#fca5a5';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-10, -4, 4, 4);

        ctx.fillStyle = '#2563eb';
        ctx.beginPath();
        ctx.moveTo(8, -7);
        ctx.lineTo(13, 3);
        ctx.lineTo(3, 3);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#93c5fd';
        ctx.lineWidth = 1.2;
        ctx.stroke();

      } else if (this.activeChar === 'amethyst') {
        ctx.fillStyle = '#9333ea';
        ctx.beginPath();
        ctx.moveTo(0, -9);
        ctx.lineTo(8, -4);
        ctx.lineTo(8, 4);
        ctx.lineTo(0, 9);
        ctx.lineTo(-8, 4);
        ctx.lineTo(-8, -4);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#e9d5ff';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = '#c084fc';
        ctx.beginPath();
        ctx.moveTo(0, -5);
        ctx.lineTo(4, 0);
        ctx.lineTo(0, 5);
        ctx.lineTo(-4, 0);
        ctx.closePath();
        ctx.fill();

      } else if (this.activeChar === 'pearl') {
        const pearlGrad = ctx.createRadialGradient(-2, -3, 1, 0, 0, 8);
        pearlGrad.addColorStop(0, '#ffffff');
        pearlGrad.addColorStop(0.6, '#e0f2fe');
        pearlGrad.addColorStop(1, '#94a3b8');
        ctx.fillStyle = pearlGrad;
        ctx.beginPath();
        ctx.ellipse(0, 0, 7, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 1.4;
        ctx.stroke();

      } else if (this.activeChar === 'bismuth') {
        const colors = ['#f97316', '#a855f7', '#06b6d4', '#10b981'];
        for (let s = 4; s >= 1; s--) {
          ctx.fillStyle = colors[s - 1];
          ctx.fillRect(-s * 2.5, -s * 2.5, s * 5, s * 5);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 0.8;
          ctx.strokeRect(-s * 2.5, -s * 2.5, s * 5, s * 5);
        }

      } else if (this.activeChar === 'peridot') {
        ctx.fillStyle = '#16a34a';
        ctx.beginPath();
        ctx.moveTo(0, -9);
        ctx.lineTo(8, 6);
        ctx.lineTo(-8, 6);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#bef264';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.lineTo(4, 3);
        ctx.lineTo(-4, 3);
        ctx.closePath();
        ctx.fill();

      } else if (this.activeChar === 'lapis') {
        ctx.fillStyle = '#0284c7';
        ctx.beginPath();
        ctx.moveTo(0, -9);
        ctx.quadraticCurveTo(8, -1, 7, 5);
        ctx.quadraticCurveTo(0, 10, -7, 5);
        ctx.quadraticCurveTo(-8, -1, 0, -9);
        ctx.fill();
        ctx.strokeStyle = '#bae6fd';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(1, 1, 1.5, 0, Math.PI * 2);
        ctx.fill();

      } else if (this.activeChar === 'rose') {
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fecdd3';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = '#fb7185';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('⭐', 0, 4);

      } else if (this.activeChar === 'jasper') {
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.moveTo(0, -9);
        ctx.lineTo(8, 6);
        ctx.lineTo(-8, 6);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fed7aa';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, -9);
        ctx.lineTo(0, 6);
        ctx.stroke();
      }

      ctx.restore();

      // 3-Second Luminous Gem Reformation Silhouette & Zero-Alloc Light Beam
      if (this.reviveTimer > 0 && this.isReforming) {
        const p = Math.max(0, Math.min(1, this.reformProgress || 0));
        ctx.save();
        const beamW = 36 + p * 18;
        ctx.globalAlpha = 0.25 + p * 0.35;
        ctx.fillStyle = gemInfo.color;
        ctx.fillRect(this.x - beamW / 2, gemY - 66, beamW, 100);
        ctx.globalAlpha = 0.45 + p * 0.4;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(this.x - beamW * 0.24, gemY - 66, beamW * 0.48, 100);

        // Glowing hard-light body silhouette materializing around the floating gem (zero shadowBlur!)
        const s = 0.45 + p * 0.55;
        ctx.globalAlpha = 0.35 + p * 0.35;
        ctx.fillStyle = gemInfo.color;
        ctx.beginPath();
        ctx.ellipse(this.x, gemY + 4, 20 * s, 35 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(this.x, gemY - 32 * s, 16.5 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.55 + p * 0.42;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(this.x, gemY + 4, 15 * s, 30 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(this.x, gemY - 32 * s, 12.5 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const sparkY = gemY - 14 - ((this.fallenTimer * 18) % 18);
      ctx.fillStyle = gemInfo.color;
      ctx.beginPath();
      ctx.arc(this.x + Math.sin(this.fallenTimer * 5) * 6, sparkY, 1.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.strokeStyle = gemInfo.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(this.x - 74, gemY - 46, 148, 22, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px "Rubik", "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`💎 ${gemInfo.name} POOFED`, this.x, gemY - 34);
      ctx.fillStyle = this.isReforming ? '#fde047' : '#94a3b8';
      ctx.font = 'bold 7.5px "Rubik", "Outfit", sans-serif';
      const subTxt = this.isReforming
        ? `REFORMING IN ${this.reviveTimer.toFixed(1)}s`
        : (this.reviveTimer > 0 ? `Gem Floating · ${Math.ceil(this.reviveTimer)}s` : '(Revives Next Stage)');
      ctx.fillText(subTxt, this.x, gemY - 26);
    }

    ctx.restore();
  },



  drawAttackVisuals(ctx, bob) {
    if (this.attackPhase === 'startup') return;
    ctx.save();
    const frame = this.attackFrame; // 0 to 3
    const combo = this.attackCombo || 0; // Supports full 3-hit / 4-hit / 5-hit chains!
    const c = this.activeChar;
    const animP = this.actionDuration > 0 ? Math.min(1, Math.max(0, 1 - (this.actionTimer / this.actionDuration))) : 0.5;
    const strike = Math.max(0.2, this.getStrikeCurve(animP));
    const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const smearPal = HERO_SMEAR_PALETTES[c] || HERO_SMEAR_PALETTES.steven;

    // Dedicated Directional & Aerial Cel Weapon Smear Arcs (Up+J, Down+J, Air J, Plunge Dive)
    if (this.attackType === 'J' && this.attackVariant && this.attackVariant !== 'neutral') {
      this.drawActiveWeaponSmear(ctx, bob, smearPal, animP, 1.0);
      ctx.restore();
      return;
    }

    // Crisp multi-band cel smear arc during active frames & finishers
    if (this.attackType === 'J' && (this.attackPhase === 'active' || this.isFinisherSwing)) {
      this.drawActiveWeaponSmear(ctx, bob, smearPal, animP, 1.0);
    }

    if (c === 'connie') {
      if (this.attackType === 'J') {
        if (combo === 0) {
          // Hit 1: Swift Fencing Lunge Thrust — tapered pink-white lance cone + speed streaks!
          const tipX = 58 + strike * 28;
          const tipY = -44 + bob;
          this.drawSpeedLines(ctx, 18, tipY, 40 + strike * 22, 18, 5, 'rgba(244, 114, 182, 0.9)');
          ctx.fillStyle = 'rgba(236, 72, 153, 0.45)';
          ctx.beginPath();
          ctx.moveTo(22, tipY - 8); ctx.lineTo(tipX, tipY); ctx.lineTo(22, tipY + 8);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(28, tipY - 3.5); ctx.lineTo(tipX + 5, tipY); ctx.lineTo(28, tipY + 3.5);
          ctx.closePath(); ctx.fill();
          this.drawCelStarBurst(ctx, tipX + 4, tipY, 10, '#ffffff', '#fde047', 4, animP * 2);
        } else if (combo === 1) {
          // Hit 2: Rising Two-Handed Rose-Crystal Crescent Slash + drifting petals!
          this.drawCrescentSlash(ctx, 24 + strike * 10, -40 + bob, 40 + strike * 8, Math.PI * 0.48, -Math.PI * 0.54, 'rgba(244, 114, 182, 0.42)', '#ec4899', '#ffffff', 14);
          ctx.fillStyle = '#fbcfe8';
          ctx.beginPath();
          ctx.ellipse(48 + strike * 8, -22 + bob, 4.5, 2.2, -0.5, 0, Math.PI * 2);
          ctx.ellipse(54 + strike * 8, -56 + bob, 5.0, 2.4, 0.6, 0, Math.PI * 2);
          ctx.fill();
          this.drawCelStarBurst(ctx, 58 + strike * 8, -42 + bob, 11, '#ffffff', '#fbbf24', 4, animP);
        } else if (combo === 2) {
          // Hit 3: Spinning Horizontal Reverse Flash-Cut!
          this.drawCrescentSlash(ctx, 26 + strike * 12, -38 + bob, 46 + strike * 10, -Math.PI * 0.25, Math.PI * 0.32, 'rgba(56, 189, 248, 0.35)', '#f472b6', '#ffffff', 16);
          this.drawSpeedLines(ctx, 14, -38 + bob, 56 * strike, 22, 5, '#ffffff');
          this.drawCelStarBurst(ctx, 64 + strike * 12, -38 + bob, 12, '#ffffff', '#fde047', 4, animP * 3);
        } else if (combo === 3) {
          // Hit 4: Rapid Twin Cross-Parry Slash!
          this.drawCrescentSlash(ctx, 26 + strike * 10, -42 + bob, 44 + strike * 10, -Math.PI * 0.6, Math.PI * 0.22, 'rgba(244, 63, 94, 0.45)', '#f43f5e', '#ffffff', 14);
          this.drawCrescentSlash(ctx, 26 + strike * 10, -34 + bob, 44 + strike * 10, Math.PI * 0.6, -Math.PI * 0.22, 'rgba(251, 207, 232, 0.42)', '#ec4899', '#fde047', 12);
          this.drawCelStarBurst(ctx, 62 + strike * 10, -38 + bob, 13, '#ffffff', '#fde047', 4, animP * 2);
        } else {
          // Hit 5: Aerial Knight's Helm-Splitter Double Crescent Cleave & Star Eruption!
          this.drawCrescentSlash(ctx, 26 + strike * 12, -34 + bob, 52 + strike * 12, -Math.PI * 0.72, Math.PI * 0.42, 'rgba(219, 39, 119, 0.48)', '#f43f5e', '#ffffff', 18);
          this.drawCrescentSlash(ctx, 22 + strike * 10, -34 + bob, 38 + strike * 8, -Math.PI * 0.58, Math.PI * 0.30, 'rgba(251, 207, 232, 0.40)', '#fbcfe8', '#fde047', 11);
          this.drawCelStarBurst(ctx, 68 + strike * 12, -24 + bob, 16, '#ffffff', '#fde047', 5, animP * 2);
          this.drawCelStarBurst(ctx, 48 + strike * 8, -64 + bob, 10, '#ffffff', '#fbcfe8', 4, 0.5);
        }
      } else if (this.attackType === 'K') {
        // Flying Sword Shockwave Beam Launch + Sonic Rings
        this.drawCrescentSlash(ctx, 28 + strike * 10, -38 + bob, 36 + strike * 8, -Math.PI * 0.56, Math.PI * 0.56, 'rgba(244, 114, 182, 0.45)', '#ec4899', '#ffffff', 14);
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.8)';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.ellipse(42 + strike * 12, -38 + bob, 7, 20, 0, 0, Math.PI * 2); ctx.stroke();
        this.drawSpeedLines(ctx, 20, -38 + bob, 46, 22, 4, '#fbcfe8');
        this.drawCelStarBurst(ctx, 62 + strike * 10, -38 + bob, 12, '#ffffff', '#fbbf24', 4, animP * 2);
      } else if (this.attackType === 'L') {
        // Lion's Shadow-Step Twin X-Cross Tapered Slashes + Prismatic Flash!
        ctx.fillStyle = 'rgba(244, 114, 182, 0.52)';
        ctx.beginPath();
        ctx.moveTo(-32, -68 + bob); ctx.lineTo(68, -10 + bob); ctx.lineTo(60, -4 + bob); ctx.lineTo(-38, -60 + bob); ctx.closePath();
        ctx.moveTo(-32, -10 + bob); ctx.lineTo(68, -68 + bob); ctx.lineTo(60, -74 + bob); ctx.lineTo(-38, -16 + bob); ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(-32, -64 + bob); ctx.lineTo(64, -12 + bob);
        ctx.moveTo(-32, -12 + bob); ctx.lineTo(64, -64 + bob);
        ctx.stroke();
        this.drawCelStarBurst(ctx, 62, -38 + bob, 18, '#ffffff', '#fde047', 5, animP * 2.5);
        this.drawCelStarBurst(ctx, 18, -38 + bob, 12, '#ffffff', '#f472b6', 4, -animP * 2);
      }
    } else if (c === 'jasper') {
      if (this.attackType === 'J') {
        if (combo === 0) {
          const reach = 36 + strike * 24;
          this.drawSpeedLines(ctx, 14, -40 + bob, reach, 22, 5, '#fb923c');
          this.drawCrescentSlash(ctx, 24 + strike * 12, -40 + bob, 34 + strike * 8, -Math.PI * 0.42, Math.PI * 0.42, 'rgba(234, 88, 12, 0.48)', '#ea580c', '#fde047', 14);
          this.drawCelStarBurst(ctx, 56 + strike * 12, -40 + bob, 12, '#ffffff', '#fde047', 4);
        } else if (combo === 1) {
          this.drawCrescentSlash(ctx, 22 + strike * 10, -38 + bob, 46 + strike * 10, -Math.PI * 0.72, Math.PI * 0.28, 'rgba(194, 65, 12, 0.50)', '#ea580c', '#fde047', 17);
          this.drawCelStarBurst(ctx, 58 + strike * 10, -18 + bob, 14, '#ffffff', '#f97316', 4);
        } else {
          this.drawCrescentSlash(ctx, 28 + strike * 14, -36 + bob, 54 + strike * 12, -Math.PI * 0.58, Math.PI * 0.48, 'rgba(234, 88, 12, 0.56)', '#dc2626', '#fde047', 20);
          ctx.strokeStyle = '#fb923c';
          ctx.lineWidth = 3.2;
          ctx.beginPath(); ctx.ellipse(58, -3, 30 + strike * 12, 8, 0, 0, Math.PI * 2); ctx.stroke();
          this.drawCelImpactPuff(ctx, 58, -4 + bob, 22, '#fed7aa');
          this.drawCelStarBurst(ctx, 68 + strike * 12, -36 + bob, 17, '#ffffff', '#fde047', 5, animP);
        }
      } else if (this.attackType === 'K') {
        // Crash Helmet Battering-Ram Blazing Comet Cone + Shock Rings!
        this.drawSpeedLines(ctx, -22, -46 + bob, 64, 28, 6, '#fde047');
        ctx.fillStyle = 'rgba(234, 88, 12, 0.78)';
        ctx.beginPath();
        ctx.moveTo(12, -72 + bob); ctx.lineTo(72, -46 + bob); ctx.lineTo(12, -20 + bob);
        ctx.quadraticCurveTo(30, -46 + bob, 12, -72 + bob);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.ellipse(34, -46 + bob, 8, 26, 0, 0, Math.PI * 2); ctx.stroke();
        this.drawCelStarBurst(ctx, 72, -46 + bob, 16, '#ffffff', '#fde047', 5, animP * 2);
      } else if (this.attackType === 'L') {
        // Fiery Sawblade Spin-Dash Vortex Rings + Sparks!
        const spinPulse = Math.sin(now / 30) * 7;
        this.drawCrescentSlash(ctx, 0, -28 + bob, 48 + spinPulse, 0, Math.PI * 1.45, 'rgba(234, 88, 12, 0.52)', '#f97316', '#fde047', 14);
        this.drawCrescentSlash(ctx, 0, -28 + bob, 48 + spinPulse, Math.PI, Math.PI * 2.45, 'rgba(220, 38, 38, 0.48)', '#ea580c', '#ffffff', 14);
        this.drawCelStarBurst(ctx, 42, -28 + bob, 12, '#ffffff', '#fde047', 4, now / 80);
      }
    } else if (c === 'steven') {
      if (this.attackType === 'J') {
        if (combo === 0) {
          this.drawSpeedLines(ctx, 10, -34 + bob, 36 + strike * 18, 16, 4, '#fda4af');
          this.drawCrescentSlash(ctx, 18 + strike * 10, -34 + bob, 28 + strike * 6, -Math.PI * 0.44, Math.PI * 0.44, 'rgba(255, 96, 151, 0.44)', '#ff6097', '#ffffff', 12);
          this.drawCelStarBurst(ctx, 46 + strike * 10, -34 + bob, 11, '#ffffff', '#ffd166', 5);
        } else if (combo === 1) {
          this.drawCrescentSlash(ctx, 22 + strike * 10, -34 + bob, 38 + strike * 8, -Math.PI * 0.54, Math.PI * 0.46, 'rgba(255, 96, 151, 0.48)', '#ec4899', '#ffffff', 15);
          this.drawCelStarBurst(ctx, 54 + strike * 10, -34 + bob, 13, '#ffffff', '#ff94ba', 5);
        } else {
          this.drawCrescentSlash(ctx, 24 + strike * 12, -40 + bob, 48 + strike * 10, Math.PI * 0.36, -Math.PI * 0.70, 'rgba(225, 29, 72, 0.48)', '#ff6097', '#ffffff', 18);
          this.drawCelStarBurst(ctx, 60 + strike * 12, -48 + bob, 16, '#ffffff', '#ffd166', 5, animP * 2);
          this.drawCelStarBurst(ctx, 40 + strike * 6, -76 + bob, 10, '#ffffff', '#fbcfe8', 4);
        }
      } else if (this.attackType === 'K') {
        this.drawSpeedLines(ctx, 14, -36 + bob, 44, 20, 4, '#ff6097');
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3.0;
        ctx.beginPath(); ctx.ellipse(34 + strike * 12, -36 + bob, 9, 24, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.ellipse(46 + strike * 16, -36 + bob, 6, 16, 0, 0, Math.PI * 2); ctx.stroke();
      } else if (this.attackType === 'L') {
        // Double-Hexagonal Pink Diamond / Rose Bubble Shockwave + 5-Point Starbursts!
        const rad = 46 + strike * 12;
        ctx.fillStyle = 'rgba(255, 96, 151, 0.28)';
        ctx.strokeStyle = '#ff94ba';
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        for (let h = 0; h < 6; h++) {
          const ha = (h * Math.PI) / 3 + animP * 0.4;
          const hx = Math.cos(ha) * rad;
          const hy = -32 + bob + Math.sin(ha) * rad;
          if (h === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
        }
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let h = 0; h < 6; h++) {
          const ha = (h * Math.PI) / 3 - animP * 0.6;
          const hx = Math.cos(ha) * (rad * 0.72);
          const hy = -32 + bob + Math.sin(ha) * (rad * 0.72);
          if (h === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
        }
        ctx.closePath(); ctx.stroke();
        this.drawCelStarBurst(ctx, rad - 2, -32 + bob, 15, '#ffffff', '#ffd166', 5, animP * 2);
        this.drawCelStarBurst(ctx, -(rad - 6), -32 + bob, 11, '#ffffff', '#ff94ba', 5, -animP * 2);
      }
    } else if (c === 'garnet') {
      if (this.attackType === 'J') {
        const punchX = 30 + strike * 28;
        if (combo === 0) {
          // Hit 1: Ruby Fire Jab
          this.drawSpeedLines(ctx, 12, -50 + bob, punchX - 4, 18, 5, '#f87171');
          this.drawCrescentSlash(ctx, punchX - 10, -50 + bob, 24, -Math.PI * 0.42, Math.PI * 0.42, 'rgba(239, 68, 68, 0.48)', '#ef4444', '#fde047', 12);
          this.drawCelStarBurst(ctx, punchX + 14, -50 + bob, 12, '#ffffff', '#fde047', 4);
        } else if (combo === 1) {
          // Hit 2: Sapphire Frost Hook
          this.drawCrescentSlash(ctx, punchX - 8, -46 + bob, 34, Math.PI * 0.44, -Math.PI * 0.50, 'rgba(56, 189, 248, 0.48)', '#0284c7', '#ffffff', 14);
          this.drawCelStarBurst(ctx, punchX + 18, -54 + bob, 13, '#ffffff', '#38bdf8', 4);
        } else if (combo === 2) {
          // Hit 3: Rising Thermal-Shock Uppercut!
          this.drawCrescentSlash(ctx, 26 + strike * 10, -52 + bob, 42 + strike * 8, Math.PI * 0.42, -Math.PI * 0.65, 'rgba(244, 63, 94, 0.48)', '#f97316', '#fde047', 15);
          this.drawCelStarBurst(ctx, 56 + strike * 10, -72 + bob, 14, '#ffffff', '#fde047', 4, animP * 2);
        } else {
          // Hit 4: Twin-Gauntlet Fire + Ice Meteoric Finisher!
          this.drawCrescentSlash(ctx, 28 + strike * 12, -42 + bob, 52 + strike * 10, -Math.PI * 0.68, Math.PI * 0.42, 'rgba(225, 29, 72, 0.52)', '#e11d48', '#fde047', 19);
          this.drawCrescentSlash(ctx, 24 + strike * 10, -42 + bob, 38 + strike * 8, -Math.PI * 0.58, Math.PI * 0.30, 'rgba(56, 189, 248, 0.48)', '#38bdf8', '#ffffff', 12);
          this.drawCelImpactPuff(ctx, punchX + 18, -24 + bob, 19, '#fde047');
          this.drawCelStarBurst(ctx, punchX + 24, -32 + bob, 18, '#ffffff', '#fde047', 5, animP * 2);
        }
      } else if (this.attackType === 'K') {
        // Rocket Gauntlet Launch Sonic Rings & Twin Flame Jet!
        this.drawSpeedLines(ctx, 14, -48 + bob, 50, 20, 5, '#fbbf24');
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.ellipse(34 + strike * 10, -48 + bob, 10, 24, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(48 + strike * 14, -48 + bob, 7, 16, 0, 0, Math.PI * 2); ctx.stroke();
      } else if (this.attackType === 'L') {
        // High-Voltage Electro-Seismic Ground Shock + Dual Lightning Pillars!
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(14, -82 + bob); ctx.lineTo(30, -48 + bob); ctx.lineTo(20, -22 + bob); ctx.lineTo(48, 0);
        ctx.moveTo(-14, -76 + bob); ctx.lineTo(-28, -42 + bob); ctx.lineTo(-18, -20 + bob); ctx.lineTo(-42, 0);
        ctx.stroke();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.ellipse(0, -2, 54 + strike * 14, 12, 0, 0, Math.PI * 2);
        ctx.ellipse(0, -2, 34 + strike * 8, 7, 0, 0, Math.PI * 2);
        ctx.stroke();
        this.drawCelStarBurst(ctx, 48, -6, 13, '#ffffff', '#fde047', 4, animP * 3);
      }
    } else if (c === 'amethyst') {
      if (this.attackType === 'J') {
        if (combo === 0) {
          // Hit 1: S-Curve Whip Crack + Sonic Tip Ring!
          this.drawCrescentSlash(ctx, 24 + strike * 12, -36 + bob, 40 + strike * 10, -Math.PI * 0.48, Math.PI * 0.38, 'rgba(192, 132, 252, 0.45)', '#a855f7', '#ffffff', 14);
          ctx.strokeStyle = '#f3e8ff';
          ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.arc(56 + strike * 12, -26 + bob, 9 + strike * 4, 0, Math.PI * 2); ctx.stroke();
          this.drawCelStarBurst(ctx, 58 + strike * 12, -26 + bob, 10, '#ffffff', '#fde047', 4);
        } else if (combo === 1) {
          // Hit 2: Low-Sweeping Rising Whip Lash!
          this.drawCrescentSlash(ctx, 26 + strike * 12, -24 + bob, 46 + strike * 10, Math.PI * 0.55, -Math.PI * 0.35, 'rgba(168, 85, 247, 0.48)', '#9333ea', '#fde047', 16);
          this.drawCelStarBurst(ctx, 62 + strike * 10, -20 + bob, 11, '#ffffff', '#fde047', 4);
        } else if (combo === 2) {
          // Hit 3: Overhead Whip Slam Arc!
          this.drawCrescentSlash(ctx, 28 + strike * 12, -46 + bob, 44 + strike * 10, -Math.PI * 0.72, Math.PI * 0.25, 'rgba(217, 70, 239, 0.48)', '#d946ef', '#ffffff', 15);
          this.drawCelStarBurst(ctx, 62 + strike * 12, -16 + bob, 12, '#ffffff', '#e879f9', 4);
        } else if (combo === 3) {
          // Hit 4: Whip-Tornado Spin Flurry!
          const rot = now / 30;
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.arc(36 + strike * 10, -34 + bob, 36 + strike * 8, rot, rot + Math.PI * 1.5); ctx.stroke();
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2.0;
          ctx.beginPath(); ctx.arc(36 + strike * 10, -34 + bob, 24 + strike * 6, -rot, -rot + Math.PI * 1.3); ctx.stroke();
          this.drawCelStarBurst(ctx, 64 + strike * 12, -34 + bob, 13, '#ffffff', '#fde047', 5, rot * 0.2);
        } else {
          // Hit 5: Dual-Whip Twin X-Cleave Finisher!
          this.drawCrescentSlash(ctx, 28 + strike * 12, -38 + bob, 54 + strike * 12, -Math.PI * 0.62, Math.PI * 0.38, 'rgba(147, 51, 234, 0.52)', '#a855f7', '#ffffff', 17);
          this.drawCrescentSlash(ctx, 28 + strike * 10, -38 + bob, 48 + strike * 10, Math.PI * 0.62, -Math.PI * 0.38, 'rgba(232, 121, 249, 0.46)', '#d946ef', '#fde047', 14);
          this.drawCelStarBurst(ctx, 68 + strike * 14, -38 + bob, 17, '#ffffff', '#fde047', 5, animP * 2);
        }
      } else if (this.attackType === 'K') {
        // Purple Whirlwind Spin-Dash Buzzsaw Rings!
        this.drawCrescentSlash(ctx, 4, -26 + bob, 40 + strike * 10, -Math.PI * 0.75, Math.PI * 0.85, 'rgba(192, 132, 252, 0.48)', '#a855f7', '#ffffff', 14);
        this.drawCrescentSlash(ctx, 4, -26 + bob, 28 + strike * 6, Math.PI * 0.2, Math.PI * 1.6, 'rgba(232, 121, 249, 0.45)', '#e879f9', '#fde047', 9);
      } else if (this.attackType === 'L') {
        // Violet Whip Geyser Ground Shockwave & Crystal Burst!
        this.drawCrescentSlash(ctx, 36 + strike * 10, -20 + bob, 44 + strike * 10, -Math.PI * 0.52, Math.PI * 0.52, 'rgba(192, 132, 252, 0.52)', '#9333ea', '#fde047', 17);
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 3.0;
        ctx.beginPath(); ctx.ellipse(54 + strike * 8, -4, 34 + strike * 10, 9, 0, 0, Math.PI * 2); ctx.stroke();
        this.drawCelStarBurst(ctx, 66 + strike * 10, -20 + bob, 15, '#ffffff', '#fde047', 5, animP * 2);
      }
    } else if (c === 'pearl') {
      if (this.attackType === 'J') {
        if (combo === 0) {
          // Hit 1: Multi-Jab Holographic Fencing Flurry (3 rapid cyan-white needle cones)!
          const baseReach = 54 + strike * 26;
          const offsets = [
            { dy: 0, dx: 8, w: 6, col: '#ffffff' },
            { dy: -12, dx: -4, w: 4.4, col: '#67e8f9' },
            { dy: 11, dx: -2, w: 4.4, col: '#bae6fd' }
          ];
          this.drawSpeedLines(ctx, 18, -50 + bob, baseReach - 12, 24, 5, '#67e8f9');
          for (let j = 0; j < offsets.length; j++) {
            const o = offsets[j];
            const tx = baseReach + o.dx;
            const ty = -50 + bob + o.dy;
            ctx.fillStyle = 'rgba(56, 189, 248, 0.48)';
            ctx.beginPath(); ctx.moveTo(22, ty - o.w); ctx.lineTo(tx, ty); ctx.lineTo(22, ty + o.w); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = o.col; ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.moveTo(24, ty); ctx.lineTo(tx + 4, ty); ctx.stroke();
          }
          this.drawCelStarBurst(ctx, baseReach + 12, -50 + bob, 11, '#ffffff', '#67e8f9', 4);
        } else if (combo === 1) {
          // Hit 2: Graceful Two-Handed Halberd Crescent Sweep!
          this.drawCrescentSlash(ctx, 26 + strike * 12, -46 + bob, 44 + strike * 10, -Math.PI * 0.55, Math.PI * 0.45, 'rgba(56, 189, 248, 0.45)', '#06b6d4', '#ffffff', 15);
          this.drawCelStarBurst(ctx, 62 + strike * 10, -46 + bob, 12, '#ffffff', '#a5f3fc', 4);
        } else if (combo === 2) {
          // Hit 3: Sweeping Ascending Spear Lance!
          this.drawCrescentSlash(ctx, 24 + strike * 10, -52 + bob, 46 + strike * 10, Math.PI * 0.46, -Math.PI * 0.58, 'rgba(103, 232, 249, 0.46)', '#38bdf8', '#ffffff', 14);
          this.drawCelStarBurst(ctx, 60 + strike * 12, -62 + bob, 13, '#ffffff', '#fde047', 4);
        } else {
          // Hit 4: 360-Degree Ballet Pirouette Dual-Ribbon Halo Finisher!
          this.drawCrescentSlash(ctx, 14 + strike * 10, -48 + bob, 50 + strike * 10, -Math.PI * 0.88, Math.PI * 0.58, 'rgba(56, 189, 248, 0.48)', '#38bdf8', '#ffffff', 16);
          this.drawCrescentSlash(ctx, 14 + strike * 8, -48 + bob, 44 + strike * 8, Math.PI * 0.25, Math.PI * 1.60, 'rgba(253, 186, 116, 0.42)', '#fb923c', '#ffffff', 11);
          this.drawCelStarBurst(ctx, 62 + strike * 12, -48 + bob, 15, '#ffffff', '#67e8f9', 5, animP * 2);
        }
      } else if (this.attackType === 'K') {
        // Spear Plasma Laser Muzzle Burst + Concentric Focus Rings!
        this.drawSpeedLines(ctx, 22, -50 + bob, 50, 18, 4, '#67e8f9');
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.ellipse(42 + strike * 8, -50 + bob, 6, 16, 0, 0, Math.PI * 2); ctx.stroke();
        this.drawCelStarBurst(ctx, 56 + strike * 10, -50 + bob, 14, '#ffffff', '#67e8f9', 4, animP * 3);
      } else if (this.attackType === 'L') {
        // Holo-Pearl Summoning Diamond Projection Grid!
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.arc(38, -42 + bob, 32 + strike * 8, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(38, -42 + bob, 20 + strike * 4, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#bae6fd';
        this.drawDiamondInsignia(ctx, 38, -42 + bob, 13);
      }
    } else if (c === 'bismuth') {
      if (this.attackType === 'J') {
        if (combo === 0) {
          this.drawCrescentSlash(ctx, 24 + strike * 10, -36 + bob, 42 + strike * 8, -Math.PI * 0.58, Math.PI * 0.34, 'rgba(249, 115, 22, 0.50)', '#f97316', '#fde047', 16);
          this.drawCelStarBurst(ctx, 58 + strike * 10, -22 + bob, 12, '#ffffff', '#fde047', 4);
        } else if (combo === 1) {
          this.drawCrescentSlash(ctx, 26 + strike * 12, -38 + bob, 48 + strike * 10, -Math.PI * 0.62, Math.PI * 0.45, 'rgba(234, 88, 12, 0.54)', '#ea580c', '#ffffff', 18);
          this.drawCelStarBurst(ctx, 64 + strike * 12, -34 + bob, 14, '#ffffff', '#fbbf24', 4);
        } else {
          this.drawCrescentSlash(ctx, 26 + strike * 12, -34 + bob, 56 + strike * 12, -Math.PI * 0.74, Math.PI * 0.32, 'rgba(194, 65, 12, 0.58)', '#dc2626', '#fde047', 21);
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 3.6;
          ctx.beginPath(); ctx.ellipse(56 + strike * 10, -3, 30 + strike * 10, 8, 0, 0, Math.PI * 2); ctx.stroke();
          this.drawCelImpactPuff(ctx, 58 + strike * 10, -6, 18, '#fed7aa');
          this.drawCelStarBurst(ctx, 62 + strike * 12, -8 + bob, 17, '#ffffff', '#fde047', 5, animP * 2);
        }
      } else if (this.attackType === 'K') {
        // Molten Hammer Vault Slam Smear + Forge Fire Ring!
        this.drawCrescentSlash(ctx, 26 + strike * 12, -38 + bob, 50 + strike * 12, -Math.PI * 0.72, Math.PI * 0.42, 'rgba(249, 115, 22, 0.56)', '#ea580c', '#fde047', 19);
        this.drawSpeedLines(ctx, 16, -44 + bob, 52, 22, 5, '#fb923c');
        this.drawCelStarBurst(ctx, 56 + strike * 12, -36 + bob, 16, '#ffffff', '#fde047', 5, animP * 2);
      } else if (this.attackType === 'L') {
        // Breaking Point Armor-Piercing Pneumatic Shock-Cone + Pressure Rings!
        this.drawSpeedLines(ctx, 14, -42 + bob, 60, 26, 6, '#ef4444');
        ctx.fillStyle = 'rgba(239, 68, 68, 0.58)';
        ctx.beginPath(); ctx.moveTo(22, -66 + bob); ctx.lineTo(78 + strike * 14, -42 + bob); ctx.lineTo(22, -18 + bob); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.ellipse(42 + strike * 6, -42 + bob, 8, 24, 0, 0, Math.PI * 2); ctx.stroke();
        this.drawCelStarBurst(ctx, 74 + strike * 14, -42 + bob, 16, '#ffffff', '#fde047', 5, animP * 2);
      }
    } else if (c === 'peridot') {
      if (this.attackType === 'J') {
        if (combo === 0) {
          for (let r = -1; r <= 1; r++) {
            this.drawCrescentSlash(ctx, 20 + strike * 10, -38 + bob + r * 9, 32 + strike * 8, -Math.PI * 0.44, Math.PI * 0.36, 'rgba(132, 204, 22, 0.42)', '#84cc16', '#ecfccb', 8);
          }
          this.drawCelStarBurst(ctx, 54 + strike * 10, -38 + bob, 10, '#ffffff', '#bef264', 4);
        } else if (combo === 1) {
          this.drawCrescentSlash(ctx, 24 + strike * 12, -38 + bob, 44 + strike * 10, Math.PI * 0.46, -Math.PI * 0.52, 'rgba(101, 163, 13, 0.48)', '#84cc16', '#ffffff', 16);
          ctx.fillStyle = '#fde047';
          this.drawDiamondInsignia(ctx, 60 + strike * 10, -48 + bob, 9);
        } else {
          this.drawCrescentSlash(ctx, 28 + strike * 12, -38 + bob, 44 + strike * 10, -Math.PI * 0.65, Math.PI * 0.14, 'rgba(132, 204, 22, 0.50)', '#65a30d', '#fde047', 15);
          this.drawCrescentSlash(ctx, 28 + strike * 12, -38 + bob, 44 + strike * 10, Math.PI * 0.65, -Math.PI * 0.14, 'rgba(132, 204, 22, 0.50)', '#84cc16', '#ffffff', 15);
          this.drawCelStarBurst(ctx, 66 + strike * 12, -38 + bob, 15, '#ffffff', '#fde047', 4, animP * 2);
        }
      } else if (this.attackType === 'K') {
        ctx.strokeStyle = '#a3e635';
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.ellipse(32 + strike * 10, -38 + bob, 8, 20, 0, 0, Math.PI * 2);
        ctx.ellipse(48 + strike * 14, -38 + bob, 6, 14, 0, 0, Math.PI * 2);
        ctx.stroke();
        this.drawCelStarBurst(ctx, 56 + strike * 14, -38 + bob, 9, '#ffffff', '#a3e635', 4);
      } else if (this.attackType === 'L') {
        // EMP Magnetic Vortex Concentric Rings + Electric Arcs!
        const rot = now / 90;
        ctx.strokeStyle = '#84cc16';
        ctx.lineWidth = 4.0;
        ctx.beginPath(); ctx.arc(32, -36 + bob, 32 + strike * 10, rot, rot + Math.PI * 1.7); ctx.stroke();
        ctx.strokeStyle = '#ecfccb';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(32, -36 + bob, 20 + strike * 6, -rot, -rot + Math.PI * 1.5); ctx.stroke();
        this.drawCelStarBurst(ctx, 32, -36 + bob, 13, '#ffffff', '#fde047', 4, rot * 0.5);
      }
    } else if (c === 'lapis') {
      if (this.attackType === 'J') {
        if (combo === 0) {
          this.drawCrescentSlash(ctx, 22 + strike * 10, -40 + bob, 38 + strike * 8, -Math.PI * 0.48, Math.PI * 0.45, 'rgba(56, 189, 248, 0.48)', '#0284c7', '#e0f2fe', 15);
          ctx.fillStyle = '#e0f2fe';
          ctx.beginPath();
          ctx.arc(56 + strike * 10, -24 + bob, 3.6, 0, Math.PI * 2);
          ctx.arc(60 + strike * 10, -54 + bob, 3.0, 0, Math.PI * 2);
          ctx.fill();
        } else if (combo === 1) {
          this.drawCrescentSlash(ctx, 26 + strike * 12, -44 + bob, 44 + strike * 10, Math.PI * 0.38, -Math.PI * 0.64, 'rgba(2, 132, 199, 0.52)', '#0ea5e9', '#ffffff', 17);
          this.drawCelStarBurst(ctx, 60 + strike * 10, -58 + bob, 12, '#ffffff', '#67e8f9', 4);
        } else if (combo === 2) {
          // Hit 3: Spinning Hydro-Vortex Whip Lash!
          this.drawCrescentSlash(ctx, 28 + strike * 12, -40 + bob, 46 + strike * 10, -Math.PI * 0.72, Math.PI * 0.52, 'rgba(56, 189, 248, 0.52)', '#38bdf8', '#ffffff', 16);
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.ellipse(54 + strike * 10, -40 + bob, 18, 8, -0.3, 0, Math.PI * 2); ctx.stroke();
        } else {
          // Hit 4: Coiling Dual Ocean Dragon Tendrils Finisher!
          this.drawCrescentSlash(ctx, 30 + strike * 14, -36 + bob, 54 + strike * 12, -Math.PI * 0.60, Math.PI * 0.46, 'rgba(14, 165, 233, 0.56)', '#0369a1', '#e0f2fe', 20);
          this.drawCrescentSlash(ctx, 24 + strike * 10, -36 + bob, 40 + strike * 8, -Math.PI * 0.48, Math.PI * 0.38, 'rgba(125, 211, 252, 0.48)', '#38bdf8', '#ffffff', 13);
          this.drawCelStarBurst(ctx, 72 + strike * 14, -36 + bob, 16, '#ffffff', '#67e8f9', 4, animP * 2);
        }
      } else if (this.attackType === 'K') {
        this.drawSpeedLines(ctx, 18, -42 + bob, 54, 18, 5, '#38bdf8');
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.ellipse(36 + strike * 10, -42 + bob, 8, 20, 0, 0, Math.PI * 2);
        ctx.ellipse(52 + strike * 14, -42 + bob, 5, 14, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (this.attackType === 'L') {
        // Roaring Dual-Crest Tsunami Wave Surge with Whitecap Foam & Spray!
        this.drawCrescentSlash(ctx, 34 + strike * 14, -36 + bob, 56 + strike * 12, -Math.PI * 0.58, Math.PI * 0.68, 'rgba(2, 132, 199, 0.58)', '#0284c7', '#ffffff', 22);
        this.drawCrescentSlash(ctx, 26 + strike * 10, -34 + bob, 40 + strike * 8, -Math.PI * 0.48, Math.PI * 0.55, 'rgba(56, 189, 248, 0.50)', '#38bdf8', '#e0f2fe', 14);
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.ellipse(54 + strike * 12, -4, 42 + strike * 10, 10, 0, 0, Math.PI * 2); ctx.stroke();
        this.drawCelStarBurst(ctx, 72 + strike * 14, -52 + bob, 16, '#ffffff', '#67e8f9', 5, animP * 2);
      }
    } else if (c === 'rose') {
      if (this.attackType === 'J') {
        if (combo === 0) {
          this.drawCrescentSlash(ctx, 22 + strike * 10, -42 + bob, 42 + strike * 8, -Math.PI * 0.54, Math.PI * 0.40, 'rgba(244, 63, 94, 0.45)', '#f43f5e', '#ffffff', 15);
          ctx.fillStyle = '#fbcfe8';
          ctx.beginPath();
          ctx.ellipse(54 + strike * 8, -28 + bob, 4.6, 2.3, 0.5, 0, Math.PI * 2);
          ctx.ellipse(48 + strike * 8, -58 + bob, 4.2, 2.1, -0.4, 0, Math.PI * 2);
          ctx.fill();
          this.drawCelStarBurst(ctx, 56 + strike * 10, -38 + bob, 11, '#ffffff', '#fde047', 4);
        } else if (combo === 1) {
          this.drawCrescentSlash(ctx, 26 + strike * 12, -40 + bob, 48 + strike * 10, -Math.PI * 0.48, Math.PI * 0.48, 'rgba(225, 29, 72, 0.50)', '#ec4899', '#ffffff', 17);
          this.drawCelStarBurst(ctx, 64 + strike * 12, -40 + bob, 13, '#ffffff', '#fbcfe8', 4);
        } else {
          this.drawCrescentSlash(ctx, 28 + strike * 12, -38 + bob, 56 + strike * 12, -Math.PI * 0.70, Math.PI * 0.42, 'rgba(219, 39, 119, 0.54)', '#f43f5e', '#ffffff', 20);
          this.drawCrescentSlash(ctx, 22 + strike * 10, -38 + bob, 40 + strike * 8, Math.PI * 0.44, -Math.PI * 0.58, 'rgba(251, 207, 232, 0.48)', '#f9a8d4', '#fde047', 12);
          this.drawCelStarBurst(ctx, 70 + strike * 12, -32 + bob, 16, '#ffffff', '#fde047', 5, animP * 2);
          this.drawCelStarBurst(ctx, 50 + strike * 8, -70 + bob, 11, '#ffffff', '#fbcfe8', 4);
        }
      } else if (this.attackType === 'K') {
        this.drawCrescentSlash(ctx, 26 + strike * 10, -42 + bob, 38 + strike * 8, -Math.PI * 0.54, Math.PI * 0.54, 'rgba(244, 114, 182, 0.46)', '#f43f5e', '#ffffff', 14);
        this.drawCelStarBurst(ctx, 58 + strike * 10, -42 + bob, 12, '#ffffff', '#fbcfe8', 4);
      } else if (this.attackType === 'L') {
        // Sacred Healing Tears Blooming Rose Mandala!
        const rad = 48 + strike * 10;
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.94)';
        ctx.lineWidth = 4.2;
        ctx.beginPath(); ctx.arc(0, -42 + bob, rad, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#fbcfe8';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(0, -42 + bob, rad * 0.72, 0, Math.PI * 2); ctx.stroke();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3 + animP * 1.4;
          ctx.fillStyle = 'rgba(251, 207, 232, 0.85)';
          ctx.beginPath();
          ctx.ellipse(Math.cos(a) * rad * 0.85, -42 + bob + Math.sin(a) * rad * 0.85, 6, 3, a, 0, Math.PI * 2);
          ctx.fill();
        }
        this.drawCelStarBurst(ctx, 0, -42 + bob, 15, '#ffffff', '#fde047', 5, animP * 2);
      }
    }

    ctx.restore();
  }
});
