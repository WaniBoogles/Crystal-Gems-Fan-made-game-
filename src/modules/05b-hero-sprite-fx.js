// PlayerHero — Sprite FX, Lapis Water-Wings, Ultimate & Overdrive Animations
Object.assign(PlayerHero.prototype, {
  // Dedicated Lapis Lazuli Animated Water-Wings (Flight, Glide & Flying Down — crisp #0f172a cel outlines, zero shadowBlur!)
  drawLapisWaterWings(ctx, drawH = 140, layer = 'back', animP = 0) {
    const t = this.animTime || (typeof performance !== 'undefined' ? performance.now() * 0.001 : 0);
    const vy = this.vy || 0;
    const isDiving = !this.isGrounded && (this.isFastFalling || vy > 140);
    const isAscending = !this.isGrounded && vy < -40;
    const isGliding = !this.isGrounded && !isDiving && !isAscending;
    const isSkillActive = (this.isAttacking || this.actionTimer > 0 || (this.ultimateAnimTimer || 0) > 0 || (this.overdriveAnimTimer || 0) > 0);
    const scale = drawH / 140;
    const anchorY = -drawH * 0.57;
    const ink = '#0f172a';

    // Determine wing kinematics for the 3 distinct flight states:
    // 1. Ascending (vy < -40): powerful downward wing-flap stroke
    // 2. Gliding / Hovering (-40 <= vy <= 140): wide outstretched gently undulating wings
    // 3. Flying Down / Diving (vy > 140 or isFastFalling): dramatic upward & back aerodynamic V-dive flare
    let flapAngle = 0;
    let spanScale = 1.0;
    let sweepUp = 0;
    let ripple = 0;
    if (isAscending) {
      const beat = Math.sin(t * 11.5);
      flapAngle = beat * 0.56 - 0.12;
      spanScale = (1.06 + Math.max(0, -beat) * 0.14) * (isSkillActive ? 1.12 : 1.0);
      sweepUp = -6 * beat;
      ripple = Math.sin(t * 14) * 3.5;
    } else if (isDiving) {
      const diveWave = Math.sin(t * 13.5);
      flapAngle = -0.68 + diveWave * 0.14; // swept sharply upward & back in sleek V-dive
      spanScale = 0.94 + Math.abs(diveWave) * 0.08;
      sweepUp = -24 + diveWave * 5.0;
      ripple = Math.sin(t * 18) * 5.0;
    } else {
      // Gliding / Hovering (including vy = 95 glide) or grounded skill flare
      const undulate = Math.sin(t * 7.5);
      flapAngle = undulate * 0.14 - 0.08;
      spanScale = (isGliding ? 1.24 : 1.15) + undulate * 0.05;
      sweepUp = undulate * 4.5 - 4;
      ripple = Math.sin(t * 9.5) * 3.0;
    }

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawSingleWing = (dir, depthAlpha = 1.0) => {
      ctx.save();
      ctx.translate(dir * 5 * scale, anchorY);
      ctx.scale(dir * scale * spanScale, scale);
      ctx.rotate(flapAngle);

      if (layer === 'back') {
        // Primary translucent cyan outer wing silhouette with scalloped water-feather plumes
        ctx.globalAlpha = 0.82 * depthAlpha;
        ctx.fillStyle = '#38bdf8';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, 2);
        ctx.bezierCurveTo(18, -32 + sweepUp * 0.5, 52, -46 + sweepUp, 78, -22 + sweepUp + ripple);
        ctx.bezierCurveTo(86, -12 + sweepUp, 82, 4 + ripple, 68, 8 + ripple * 0.6);
        // Feather notches along trailing edge
        ctx.quadraticCurveTo(60, 12, 56, 4 + ripple * 0.4);
        ctx.quadraticCurveTo(46, 16, 40, 6 - ripple * 0.3);
        ctx.quadraticCurveTo(30, 18, 24, 8 + ripple * 0.2);
        ctx.quadraticCurveTo(12, 14, 0, 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Mid sky-blue inner feather layer
        ctx.globalAlpha = 0.86 * depthAlpha;
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath();
        ctx.moveTo(4, 1);
        ctx.bezierCurveTo(20, -24 + sweepUp * 0.4, 48, -34 + sweepUp * 0.85, 68, -15 + sweepUp + ripple * 0.8);
        ctx.bezierCurveTo(62, -2 + ripple * 0.4, 46, 4, 34, 1);
        ctx.quadraticCurveTo(18, 8, 4, 5);
        ctx.closePath();
        ctx.fill();

        // Bright crystalline ice-white leading-edge crest highlight
        ctx.globalAlpha = 0.92 * depthAlpha;
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(8, -8);
        ctx.bezierCurveTo(26, -26 + sweepUp * 0.45, 50, -32 + sweepUp * 0.8, 70, -16 + sweepUp + ripple * 0.7);
        ctx.stroke();

        // Flowing water-ribbon trails off wingtips when gliding!
        if (isGliding) {
          ctx.globalAlpha = 0.72 * depthAlpha;
          ctx.strokeStyle = '#7dd3fc';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(74, -14 + sweepUp + ripple);
          ctx.quadraticCurveTo(92, -6 + sweepUp - ripple, 108, -14 + sweepUp + Math.sin(t * 11 + dir) * 5);
          ctx.stroke();
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(64, 4 + ripple * 0.5);
          ctx.quadraticCurveTo(80, 10 - ripple * 0.5, 96, 4 + Math.cos(t * 10 + dir) * 4);
          ctx.stroke();
        }
      } else {
        // FRONT layer: subtle translucent feather-tip highlights & active water mist/droplets
        ctx.globalAlpha = 0.55 * depthAlpha;
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(54, -22 + sweepUp * 0.8 + ripple * 0.5);
        ctx.quadraticCurveTo(68, -24 + sweepUp, 77, -18 + sweepUp + ripple);
        ctx.stroke();

        // State-specific water droplets & wind streaks
        ctx.fillStyle = '#e0f2fe';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.0;
        if (isAscending) {
          // Rising/shedding cyan mist droplets from powerful downstroke
          for (let i = 0; i < 3; i++) {
            const pDrop = ((t * 3.8 + i * 0.34 + (dir > 0 ? 0.15 : 0)) % 1);
            const dx = 28 + i * 18 + Math.sin(t * 8 + i) * 3;
            const dy = 10 + pDrop * 28;
            const r = (2.6 - pDrop * 1.4);
            ctx.globalAlpha = (1 - pDrop) * 0.85;
            ctx.beginPath();
            ctx.arc(dx, dy, Math.max(0.8, r), 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        } else if (isDiving) {
          // Rushing upward wind & water-droplet streaks streaming past V-dive wings
          for (let i = 0; i < 3; i++) {
            const pStr = ((t * 6.5 + i * 0.33 + (dir > 0 ? 0.2 : 0)) % 1);
            const sx = 24 + i * 20;
            const sy = 14 - pStr * 46;
            ctx.globalAlpha = Math.sin(pStr * Math.PI) * 0.82;
            ctx.strokeStyle = i === 1 ? '#e0f2fe' : '#7dd3fc';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx + 6, sy - 14);
            ctx.stroke();
          }
        } else {
          // Gentle shimmering water droplets trailing off gliding wingtips
          for (let i = 0; i < 2; i++) {
            const pG = ((t * 2.6 + i * 0.5 + (dir > 0 ? 0.25 : 0)) % 1);
            const gx = 68 + pG * 26;
            const gy = -8 + i * 14 + Math.sin(t * 7 + i) * 3;
            ctx.globalAlpha = (1 - pG) * 0.78;
            ctx.beginPath();
            ctx.ellipse(gx, gy, 3.0 * (1 - pG * 0.4), 1.8 * (1 - pG * 0.4), 0.1, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      ctx.restore();
    };

    // Draw back wing (facing rear) slightly dimmer for 3/4 depth, and front wing crisp
    drawSingleWing(-1, 0.92);
    drawSingleWing(1, 1.0);
    ctx.restore();
  },

  // [V] Distinct Character-Colored Ultimate Animation FX: Phase 1 Spotlight + Levitation + Converging Energy -> Phase 2 Signature Elemental Finisher (zero shadowBlur)
  drawUltimateAnimFX(ctx, charId, drawH, layer = 'back') {
    const dur = Math.max(0.01, this.ultimateAnimDuration || 0.85);
    const p = Math.min(1, Math.max(0, 1 - ((this.ultimateAnimTimer || 0) / dur)));
    const skillProf = getSkillAnimProfile(charId);
    const pal = HERO_SMEAR_PALETTES[charId] || {
      core: skillProf.core || '#fbcfe8',
      mid: skillProf.primary || (this.fusionData && this.fusionData.color) || '#f472b6',
      outer: (this.fusionData && this.fusionData.glowColor) || 'rgba(244, 114, 182, 0.35)'
    };
    const secCol = skillProf.secondary || pal.core || '#ffffff';
    const cy = -drawH * 0.50;
    const baseR = drawH * 0.54;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (p < 0.38) {
      // Phase 1 (Charge 0..0.38): Subtle radial spotlight ring around levitating hero + converging signature energy lines pulling inward!
      const k = p / 0.38;
      const chargeLiftY = -38 * Math.sin(k * Math.PI * 0.5);
      const heroY = cy + chargeLiftY;
      const ringY = -6;
      if (layer === 'back') {
        // Subtle radial spotlight ring framing the levitating hero
        const spotR = baseR * (1.52 - k * 0.24);
        ctx.globalAlpha = 0.22 * k;
        ctx.fillStyle = pal.mid;
        ctx.beginPath();
        ctx.arc(0, heroY, spotR * 0.86, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.68 * k;
        ctx.strokeStyle = secCol;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(0, heroY, spotR, 0, Math.PI * 2);
        ctx.stroke();

        // Rising vertical levitation beam beneath hovering hero
        ctx.globalAlpha = 0.22 * k;
        ctx.fillStyle = pal.mid;
        ctx.beginPath();
        ctx.moveTo(-baseR * 0.50, ringY);
        ctx.lineTo(-baseR * 0.24, heroY - baseR * 0.55);
        ctx.lineTo(baseR * 0.24, heroY - baseR * 0.55);
        ctx.lineTo(baseR * 0.50, ringY);
        ctx.closePath();
        ctx.fill();

        // Concentric orbital crystal rings below feet
        ctx.globalAlpha = 0.82 * k;
        ctx.strokeStyle = pal.mid;
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.ellipse(0, ringY, baseR * (1.15 - k * 0.14), baseR * 0.24, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = 0.78 * k;
        ctx.strokeStyle = pal.core;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(0, ringY - 4 * k, baseR * (0.76 - k * 0.10), baseR * 0.16, 0, 0, Math.PI * 2);
        ctx.stroke();

        // 8 converging signature energy lines pulling inward toward the hero
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2 + k * 0.55;
          const outerD = baseR * (1.85 - k * 0.78);
          const innerD = baseR * (0.95 - k * 0.58);
          ctx.globalAlpha = 0.78 * Math.sin(k * Math.PI * 0.85);
          ctx.strokeStyle = i % 2 === 0 ? pal.mid : '#ffffff';
          ctx.lineWidth = i % 2 === 0 ? 3.2 : 2.0;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * outerD, heroY + Math.sin(ang) * outerD);
          ctx.lineTo(Math.cos(ang) * innerD, heroY + Math.sin(ang) * innerD);
          ctx.stroke();
        }
      } else {
        // Front orbital crystal arc passing in front of lower legs for 3D hover depth
        ctx.globalAlpha = 0.72 * k;
        ctx.strokeStyle = pal.core;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(0, ringY, baseR * (1.15 - k * 0.14), baseR * 0.24, 0, 0.15, Math.PI - 0.15);
        ctx.stroke();
      }
    } else if (p < 0.84) {
      // Phase 2 (Release 0.38..0.84): Massive signature per-character elemental finisher burst!
      const mp = (p - 0.38) / 0.46;
      const pulse = Math.sin(mp * Math.PI);
      const liftY = -38 * (1 - mp * 0.52) - 6 * pulse;
      const emitY = cy + liftY;
      const vStyle = skillProf.vStyle || 'diamondDome';

      // Cinematic release-frame radial speedline burst + crisp hero silhouette pop ring (zero shadowBlur)
      if (mp < 0.38) {
        const popT = mp / 0.38;
        const popFade = Math.sin((1 - popT) * Math.PI * 0.5);
        if (layer === 'back') {
          ctx.save();
          ctx.globalAlpha = popFade * 0.88;
          for (let r = 0; r < 12; r++) {
            const ang = (r / 12) * Math.PI * 2 + 0.12;
            const r0 = baseR * (0.42 + popT * 0.38);
            const r1 = baseR * (1.28 + popT * 1.15 + (r % 2) * 0.28);
            ctx.strokeStyle = r % 3 === 0 ? '#0f172a' : (r % 2 === 0 ? pal.mid : '#ffffff');
            ctx.lineWidth = (r % 3 === 0 ? 5.2 : 3.2) * popFade + 1.0;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang) * r0, emitY + Math.sin(ang) * r0);
            ctx.lineTo(Math.cos(ang) * r1, emitY + Math.sin(ang) * r1);
            ctx.stroke();
          }
          ctx.restore();
        } else {
          const popR = baseR * (0.62 + popT * 0.92);
          ctx.save();
          ctx.globalAlpha = popFade * 0.92;
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 6.2 * popFade + 1.4;
          ctx.beginPath();
          ctx.arc(0, emitY, popR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3.0 * popFade + 0.8;
          ctx.beginPath();
          ctx.arc(0, emitY, popR * 0.96, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      if (vStyle === 'tsunami') {
        // Lapis / Malachite: Colossal ocean tsunami wave arcs with foaming white crests!
        const wLen = baseR * (1.55 + mp * 1.35);
        const wH = baseR * (1.08 + pulse * 0.45);
        if (layer === 'back') {
          for (let w = 0; w < 2; w++) {
            const ox = -18 + w * 26;
            const sc = 1 - w * 0.18;
            ctx.globalAlpha = pulse * (w === 0 ? 0.44 : 0.62);
            ctx.fillStyle = w === 0 ? pal.mid : secCol;
            ctx.strokeStyle = w === 0 ? pal.mid : '#e0f2fe';
            ctx.lineWidth = 4.2 * pulse + 1.2;
            ctx.beginPath();
            ctx.moveTo(ox - 24, emitY + wH * 0.58 * sc);
            ctx.quadraticCurveTo(ox + wLen * 0.62 * sc, emitY + wH * 0.24 * sc, ox + wLen * sc, emitY - wH * 0.28 * sc);
            ctx.quadraticCurveTo(ox + wLen * 0.78 * sc, emitY - wH * 0.82 * sc, ox + 12, emitY - wH * 0.54 * sc);
            ctx.quadraticCurveTo(ox + wLen * 0.36 * sc, emitY - wH * 0.18 * sc, ox - 16, emitY + wH * 0.58 * sc);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        } else {
          // Roaring white seafoam crest curl + ocean spray arcs
          ctx.globalAlpha = pulse * 0.90;
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 4.5 * pulse + 1.4;
          ctx.beginPath();
          ctx.moveTo(wLen * 0.88, emitY - wH * 0.22);
          ctx.quadraticCurveTo(wLen * 0.68, emitY - wH * 0.72, 16, emitY - wH * 0.48);
          ctx.stroke();
          for (let i = 0; i < 4; i++) {
            const sx = 24 + i * (wLen * 0.22);
            const sy = emitY - wH * 0.32 + i * 16;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(sx, sy, 4.5 * pulse + 1.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (vStyle === 'diamondDome') {
        // Steven / Rose / Stevonnie / Rainbow: Giant faceted pink diamond shock-dome + star-rays!
        const dR = baseR * (1.05 + mp * 1.15);
        if (layer === 'back') {
          ctx.globalAlpha = pulse * 0.34;
          ctx.fillStyle = pal.mid;
          ctx.beginPath();
          ctx.arc(0, emitY, dR, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = pulse * 0.86;
          ctx.strokeStyle = pal.mid;
          ctx.lineWidth = 5.4 * pulse + 1.5;
          ctx.beginPath();
          ctx.arc(0, emitY, dR, 0, Math.PI * 2);
          ctx.stroke();
          // Faceted diamond polygon inside the dome
          ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(0, emitY - dR * 1.08);
          ctx.lineTo(dR * 0.82, emitY);
          ctx.lineTo(0, emitY + dR * 0.96);
          ctx.lineTo(-dR * 0.82, emitY);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          // Outer crystal hex-dome rim + 4-point star flare
          ctx.globalAlpha = pulse * 0.88;
          ctx.strokeStyle = secCol;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = (i * Math.PI / 3) + mp * 0.5;
            const px = Math.cos(a) * dR * 0.88;
            const py = emitY + Math.sin(a) * dR * 0.88;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        }
      } else if (vStyle === 'dualMeteor') {
        // Garnet / Bismuth / Sunstone / Sardonyx: Dual blazing meteor shockwaves + jagged lightning arcs!
        const mLen = baseR * (1.45 + mp * 1.25);
        if (layer === 'back') {
          for (let m = -1; m <= 1; m += 2) {
            const my = emitY + m * 22;
            const rM = baseR * (0.64 + pulse * 0.42);
            ctx.globalAlpha = pulse * 0.44;
            ctx.fillStyle = m < 0 ? pal.mid : secCol;
            ctx.beginPath();
            ctx.moveTo(mLen, my);
            ctx.quadraticCurveTo(mLen * 0.45, my - rM * 0.72, -16, my - rM * 0.42);
            ctx.lineTo(-16, my + rM * 0.42);
            ctx.quadraticCurveTo(mLen * 0.45, my + rM * 0.72, mLen, my);
            ctx.closePath();
            ctx.fill();
          }
        } else {
          for (let rIdx = 0; rIdx < 3; rIdx++) {
            const rf = (mp * 0.8 + rIdx * 0.32) % 1;
            const rxPos = 18 + rf * (mLen * 0.82);
            const rH = baseR * (0.34 + rf * 0.62);
            ctx.globalAlpha = pulse * (1 - rf * 0.4) * 0.88;
            ctx.strokeStyle = rIdx === 0 ? pal.mid : (rIdx === 1 ? secCol : '#ffffff');
            ctx.lineWidth = (4.2 - rIdx * 0.8) * pulse + 1;
            ctx.beginPath();
            ctx.ellipse(rxPos, emitY, rH * 0.28, rH, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      } else if (vStyle === 'spearPhalanx') {
        // Pearl / Connie / Opal: Dazzling fanned spear-phalanx beams + prism rings!
        const sLen = baseR * (1.65 + mp * 1.35);
        const angles = [-0.34, -0.17, 0, 0.17, 0.34];
        if (layer === 'back') {
          ctx.globalAlpha = pulse * 0.78;
          for (let i = 0; i < angles.length; i++) {
            ctx.save();
            ctx.translate(8, emitY);
            ctx.rotate(angles[i]);
            const bw = (i === 2 ? 14 : 9) * pulse + 2;
            ctx.fillStyle = i % 2 === 0 ? pal.mid : secCol;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(sLen * 0.22, -bw);
            ctx.lineTo(sLen, 0);
            ctx.lineTo(sLen * 0.22, bw);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(6, 0);
            ctx.lineTo(sLen * 0.94, 0);
            ctx.stroke();
            ctx.restore();
          }
        } else {
          ctx.globalAlpha = pulse * 0.84;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.ellipse(26 + mp * 44, emitY, baseR * 0.22, baseR * (0.72 + pulse * 0.34), 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (vStyle === 'cometVortex') {
        // Amethyst / Jasper / Smoky / Sugilite: Roaring spiral comet-vortex & twin flare trails!
        const vR = baseR * (1.05 + mp * 0.95);
        if (layer === 'back') {
          ctx.globalAlpha = pulse * 0.42;
          ctx.fillStyle = pal.mid;
          ctx.beginPath();
          ctx.ellipse(16, emitY, vR * 1.25, vR * 0.74, -0.18, 0, Math.PI * 2);
          ctx.fill();
          for (let r = 0; r < 2; r++) {
            ctx.globalAlpha = pulse * 0.86;
            ctx.strokeStyle = r === 0 ? pal.mid : secCol;
            ctx.lineWidth = (6.0 - r * 2.2) * pulse + 1.4;
            ctx.beginPath();
            ctx.ellipse(16, emitY, vR * (1.22 - r * 0.24), vR * (0.64 - r * 0.14), -0.18 + mp * 2.4, 0, Math.PI * 1.55);
            ctx.stroke();
          }
        } else {
          ctx.globalAlpha = pulse * 0.90;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.ellipse(20, emitY, vR * 0.98, vR * 0.48, -0.14 + mp * 3.2, -0.4, Math.PI * 0.95);
          ctx.stroke();
        }
      } else {
        // Peridot (ferroStorm) & fallback: Neon-lime ferrokinetic orbital storm + forward emitter!
        const beamLen = baseR * (1.50 + mp * 1.20);
        const beamSpread = baseR * (0.58 + pulse * 0.42);
        if (layer === 'back') {
          ctx.globalAlpha = pulse * 0.36;
          ctx.fillStyle = pal.mid;
          ctx.beginPath();
          ctx.moveTo(4, emitY - 12);
          ctx.lineTo(beamLen, emitY - beamSpread);
          ctx.lineTo(beamLen, emitY + beamSpread);
          ctx.lineTo(4, emitY + 12);
          ctx.closePath();
          ctx.fill();
          ctx.globalAlpha = pulse * 0.64;
          ctx.fillStyle = pal.core;
          ctx.beginPath();
          ctx.moveTo(10, emitY - 6);
          ctx.lineTo(beamLen * 0.94, emitY - beamSpread * 0.45);
          ctx.lineTo(beamLen * 0.94, emitY + beamSpread * 0.45);
          ctx.lineTo(10, emitY + 6);
          ctx.closePath();
          ctx.fill();
        } else {
          for (let rIdx = 0; rIdx < 2; rIdx++) {
            const rf = (mp * 0.85 + rIdx * 0.38) % 1;
            const rxPos = 18 + rf * (beamLen * 0.78);
            const rHeight = baseR * (0.28 + rf * 0.56);
            ctx.globalAlpha = pulse * (1 - rf * 0.45) * 0.85;
            ctx.strokeStyle = rIdx === 0 ? pal.mid : '#ffffff';
            ctx.lineWidth = (rIdx === 0 ? 3.8 : 2.2) * pulse + 0.8;
            ctx.beginPath();
            ctx.ellipse(rxPos, emitY, rHeight * 0.24, rHeight, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }
    } else if (layer === 'back') {
      // Phase 3: Crisp character-tinted landing settle ring
      const sp = (p - 0.84) / 0.16;
      const fade = 1 - sp;
      ctx.globalAlpha = fade * 0.56;
      ctx.strokeStyle = pal.mid;
      ctx.lineWidth = 2.8 * fade + 1;
      ctx.beginPath();
      ctx.ellipse(0, -4, baseR * (0.52 + sp * 0.58), baseR * (0.15 + sp * 0.14), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  },

  // [U] Dedicated Surge / Overdrive Pure Transformation FX: Vertical Rising Diamond Columns + 2 Concentric Transformation Rings + Faceted Gem Star Flare (zero shadowBlur)
  drawOverdriveAnimFX(ctx, charId, drawH, layer = 'back') {
    const dur = Math.max(0.01, this.overdriveAnimDuration || 0.65);
    const p = Math.min(1, Math.max(0, 1 - ((this.overdriveAnimTimer || 0) / dur)));
    const skillProf = getSkillAnimProfile(charId);
    const cy = -drawH * 0.48;
    const gemY = -drawH * (skillProf.gemPosY || 0.52);
    const baseR = drawH * 0.52;
    const themeCol = (typeof OVERDRIVE_THEMES !== 'undefined' && OVERDRIVE_THEMES[charId]?.color)
      || skillProf.primary
      || (this.fusionData && this.fusionData.color)
      || '#ff1493';

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawDiamond = (cx, y0, rx, ry, fill, stroke, lw = 2.4) => {
      ctx.beginPath();
      ctx.moveTo(cx, y0 - ry);
      ctx.lineTo(cx + rx, y0);
      ctx.lineTo(cx, y0 + ry);
      ctx.lineTo(cx - rx, y0);
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    };

    const drawGemStarFlare = (cx, y0, rOuter, rInner, fill, stroke) => {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI / 4) - Math.PI * 0.5;
        const r = (i % 2 === 0) ? rOuter : rInner;
        const px = cx + Math.cos(ang) * r;
        const py = y0 + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    };

    if (p < 0.32) {
      // Rooted wide-stance compression seal + initial gem-star charge glint
      const k = p / 0.32;
      if (layer === 'back') {
        ctx.globalAlpha = 0.72 * k;
        ctx.strokeStyle = '#ff6097';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(0, -4, baseR * (1.20 - k * 0.36), baseR * 0.24, 0, 0, Math.PI * 2);
        ctx.stroke();
        drawDiamond(0, cy, baseR * (0.72 - k * 0.22), baseR * (0.98 - k * 0.26), 'rgba(255, 20, 147, 0.18)', '#fbcfe8', 2.2);
      } else {
        // Gem Star Flare warming up right on the character's torso/gem location
        ctx.globalAlpha = 0.85 * k;
        drawGemStarFlare(0, gemY + 4 * k, 18 * k + 4, 5 * k + 1.5, '#ffffff', themeCol);
      }
    } else {
      // Pure Transformation Power-Up: tall vertical rising diamond light columns + 2 expanding concentric transformation rings + bright faceted Gem Star Flare!
      const bp = (p - 0.32) / 0.68;
      const pulse = Math.sin(bp * Math.PI);
      const hover = Math.sin(Math.min(1, bp / 0.35) * Math.PI * 0.5) * (1 - Math.max(0, (bp - 0.72) / 0.28));
      const liftY = -8 * hover;
      const expandR1 = baseR * (0.64 + bp * 1.05);
      const expandR2 = baseR * (0.42 + bp * 0.78);

      if (layer === 'back') {
        // Tall vertical rising diamond light columns shooting skyward
        const pillarH = drawH * (1.55 + bp * 0.85);
        const pillarW = baseR * (0.32 + pulse * 0.18);
        ctx.globalAlpha = pulse * 0.42;
        ctx.fillStyle = themeCol;
        ctx.fillRect(-pillarW * 1.60, -pillarH, pillarW * 0.76, pillarH);
        ctx.fillRect(pillarW * 0.84, -pillarH, pillarW * 0.76, pillarH);
        ctx.globalAlpha = pulse * 0.68;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-pillarW * 1.32, -pillarH * 0.96, pillarW * 0.26, pillarH * 0.96);
        ctx.fillRect(pillarW * 1.06, -pillarH * 0.96, pillarW * 0.26, pillarH * 0.96);

        // 2 expanding concentric transformation rings pulsing outward
        ctx.globalAlpha = pulse * 0.86;
        ctx.strokeStyle = themeCol;
        ctx.lineWidth = 4.8 * pulse + 1.6;
        ctx.beginPath();
        ctx.arc(0, cy + liftY, expandR1, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = pulse * 0.82;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.6 * pulse + 1.0;
        ctx.beginPath();
        ctx.arc(0, cy + liftY, expandR2, 0, Math.PI * 2);
        ctx.stroke();

        // Faceted Diamond crest behind hovering hero
        drawDiamond(0, cy + liftY, expandR2 * 0.84, expandR2 * 1.24, 'rgba(255, 105, 180, 0.26)', '#ff6097', 3.0);
        drawDiamond(0, cy + liftY, expandR2 * 0.50, expandR2 * 0.78, 'rgba(255, 255, 255, 0.34)', '#ffffff', 2.0);
      } else {
        // Grounded diamond seal ring + bright faceted Gem Star Flare on torso/gem location!
        ctx.globalAlpha = pulse * 0.72;
        ctx.strokeStyle = '#fbcfe8';
        ctx.lineWidth = 3.2 * pulse + 1.0;
        ctx.beginPath();
        ctx.ellipse(0, -4, baseR * (0.85 + bp * 0.62), baseR * (0.18 + bp * 0.14), 0, 0.08, Math.PI - 0.08);
        ctx.stroke();

        // Bright faceted Gem Star Flare flashing on character's gem location
        const flareP = Math.sin(Math.min(1, bp / 0.58) * Math.PI);
        if (flareP > 0.02) {
          ctx.globalAlpha = flareP * 0.95;
          drawGemStarFlare(0, gemY + liftY, 34 * flareP + 8, 9 * flareP + 2, '#ffffff', themeCol);
          ctx.globalAlpha = flareP * 0.70;
          drawDiamond(0, gemY + liftY, 14 * flareP + 3, 18 * flareP + 4, themeCol, '#ffffff', 1.6);
          if (charId === 'garnet') {
            // Twin Ruby & Sapphire gauntlet-palm dual-spark accents flanking gemPosY
            ctx.globalAlpha = flareP * 0.92;
            drawGemStarFlare(-18, gemY + liftY, 18 * flareP + 4, 5 * flareP + 1.2, '#ffffff', '#e11d48');
            drawGemStarFlare(18, gemY + liftY, 18 * flareP + 4, 5 * flareP + 1.2, '#ffffff', '#38bdf8');
          } else if (charId === 'lapis') {
            // Crisp cyan water-crystal teardrop accent at Lapis's upper-back gem height
            ctx.globalAlpha = flareP * 0.90;
            ctx.fillStyle = '#67e8f9';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.6;
            const ty0 = gemY + liftY;
            const tr = 11 * flareP + 3;
            ctx.beginPath();
            ctx.moveTo(0, ty0 - tr * 1.35);
            ctx.quadraticCurveTo(tr * 0.95, ty0 + tr * 0.2, 0, ty0 + tr);
            ctx.quadraticCurveTo(-tr * 0.95, ty0 + tr * 0.2, 0, ty0 - tr * 1.35);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          } else if (charId === 'peridot') {
            // Canon Peridot lime triangular forehead gem flare with #0f172a cel outline
            ctx.globalAlpha = flareP * 0.94;
            const py0 = gemY + liftY;
            const pr = 11 * flareP + 3.2;
            ctx.fillStyle = '#a3e635';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(0, py0 + pr * 0.95);
            ctx.lineTo(pr * 0.95, py0 - pr * 0.72);
            ctx.lineTo(-pr * 0.95, py0 - pr * 0.72);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#ecfccb';
            ctx.beginPath();
            ctx.moveTo(0, py0 + pr * 0.45);
            ctx.lineTo(pr * 0.48, py0 - pr * 0.42);
            ctx.lineTo(-pr * 0.48, py0 - pr * 0.42);
            ctx.closePath();
            ctx.fill();
          } else if (charId === 'bismuth') {
            // Canon Bismuth iridescent square-stepped chest prism with #0f172a cel outline
            ctx.globalAlpha = flareP * 0.94;
            const by0 = gemY + liftY;
            const br = 10.5 * flareP + 3;
            const stepColors = ['#f97316', '#38bdf8', '#facc15'];
            for (let s = 0; s < 3; s++) {
              const sr = br * (1 - s * 0.28);
              ctx.fillStyle = stepColors[s];
              ctx.strokeStyle = '#0f172a';
              ctx.lineWidth = s === 0 ? 1.8 : 1.3;
              ctx.fillRect(-sr, by0 - sr, sr * 2, sr * 2);
              ctx.strokeRect(-sr, by0 - sr, sr * 2, sr * 2);
            }
          } else if (charId === 'rose') {
            // Canon Rose Quartz soft rose-petal 5-point navel star with #0f172a cel outline
            ctx.globalAlpha = flareP * 0.94;
            const ry0 = gemY + liftY;
            const rOuter = 12 * flareP + 3.5;
            const rInner = 5.4 * flareP + 1.6;
            ctx.fillStyle = '#fbcfe8';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.7;
            ctx.beginPath();
            for (let i = 0; i < 10; i++) {
              const ang = (i * Math.PI / 5) - Math.PI * 0.5;
              const rr = (i % 2 === 0) ? rOuter : rInner;
              const px = Math.cos(ang) * rr;
              const py = ry0 + Math.sin(ang) * rr;
              if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#f43f5e';
            ctx.beginPath();
            ctx.arc(0, ry0, rInner * 0.52, 0, Math.PI * 2);
            ctx.fill();
          } else if (charId === 'jasper') {
            // Canon Jasper sharp orange-crimson diamond nose glint with #0f172a cel outline
            ctx.globalAlpha = flareP * 0.94;
            const jy0 = gemY + liftY;
            const jrx = 8.5 * flareP + 2.4;
            const jry = 13.5 * flareP + 3.6;
            ctx.fillStyle = '#ea580c';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(0, jy0 - jry);
            ctx.lineTo(jrx, jy0);
            ctx.lineTo(0, jy0 + jry);
            ctx.lineTo(-jrx, jy0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.moveTo(0, jy0 - jry * 0.65);
            ctx.lineTo(jrx * 0.42, jy0);
            ctx.lineTo(0, jy0 + jry * 0.65);
            ctx.lineTo(-jrx * 0.42, jy0);
            ctx.closePath();
            ctx.fill();
          }
        }
      }
    }
    ctx.restore();
  },

  // Bespoke Lore-Accurate 2D Cel-Shaded Visual Skills & Weapon Effects for ALL 10 Crystal Gems + Fusions
  drawSpriteSkillFX(ctx, charId, animP, isSkill, drawH, layer = 'front') {
    const p = Math.min(1, Math.max(0, animP || 0));
    if (p < 0.10 || p > 0.90) return;
    const fade = Math.sin(((p - 0.10) / 0.80) * Math.PI);
    const skillKey = (this.attackType === 'L' || this.actionType === 'skill')
      ? 'L'
      : (this.attackType !== 'J' && (this.attackType === 'K' || this.actionType === 'special' || this.actionType === 'throw') ? 'K' : 'J');
    const pal = HERO_SMEAR_PALETTES[charId] || {
      core: '#ffffff',
      mid: (this.fusionData && this.fusionData.color) || '#f472b6',
      outer: (this.fusionData && this.fusionData.glowColor) || '#38bdf8',
      spark: '#fde047'
    };
    const cy = -drawH * 0.48;
    const reach = drawH * (skillKey === 'L' ? 0.68 : (skillKey === 'K' ? 0.62 : 0.56));
    const fx = drawH * 0.36;
    const sweepP = Math.min(1, Math.max(0, (p - 0.10) / 0.48));
    const isUp = this.attackVariant === 'up';
    const isDown = this.attackVariant === 'down' || this.attackVariant === 'plunge';
    const alt = ((this.attackCombo || 0) % 2 === 1);

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Helper: draw a crisp 4-point or 5-point star glint
    const drawStar = (cx, y0, rOuter, rInner, pts, fill, stroke, lw = 1.6) => {
      ctx.beginPath();
      for (let i = 0; i < pts * 2; i++) {
        const ang = (i * Math.PI / pts) - Math.PI * 0.5;
        const r = (i % 2 === 0) ? rOuter : rInner;
        const px = cx + Math.cos(ang) * r;
        const py = y0 + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    };

    // Helper: draw a faceted hexagon centered at (cx, y0)
    const drawHex = (cx, y0, rad, rotOff = 0) => {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = rotOff + (i * Math.PI / 3);
        const px = cx + Math.cos(a) * rad;
        const py = y0 + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };

    // Helper: draw a cel-shaded crescent slash between startAng and endAng
    const drawCrescent = (cx, y0, r, a0, a1, outerCol, midCol, coreCol, wOuter = 11) => {
      const lo = Math.min(a0, a1);
      const hi = Math.max(a0, a1);
      ctx.strokeStyle = outerCol;
      ctx.lineWidth = wOuter * fade + 2;
      ctx.beginPath();
      ctx.arc(cx, y0, r, lo, hi);
      ctx.stroke();

      ctx.strokeStyle = midCol;
      ctx.lineWidth = wOuter * 0.58 * fade + 1.4;
      ctx.beginPath();
      ctx.arc(cx + 2, y0, r * 0.96, lo, hi);
      ctx.stroke();

      ctx.strokeStyle = coreCol;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx + 4, y0, r * 1.02, lo, hi);
      ctx.stroke();
    };

    // Power-Type Distinct K vs L Visual Signatures (zero shadowBlur):
    // - K Special: Horizontal speed-lines behind (back) + crisp forward directional weapon/projectile launch ring (front)
    // - L Signature Skill: Archetype-driven ('spin' vortex rings, 'leap' ground shockwave crack-rings, 'dome' crystal barrier / hydro-geyser / holo-spear circle)
    const skillProf = getSkillAnimProfile(charId);
    if (skillKey === 'K') {
      if (layer === 'back') {
        // Crisp horizontal wind/energy streaks trailing behind K dash-lunge
        ctx.save();
        ctx.globalAlpha = fade * 0.80;
        for (let i = 0; i < 4; i++) {
          const sy = cy - 26 + i * 17;
          const sx0 = -16 - (i % 2) * 10 - sweepP * 16;
          const slen = 38 + (i === 1 || i === 2 ? 26 : 10);
          ctx.strokeStyle = i % 2 === 0 ? pal.mid : '#ffffff';
          ctx.lineWidth = (i === 1 || i === 2 ? 3.6 : 2.2) * fade + 0.8;
          ctx.beginPath();
          ctx.moveTo(sx0, sy);
          ctx.lineTo(sx0 - slen, sy);
          ctx.stroke();
        }
        ctx.restore();
      } else {
        // Sleek forward directional spear chevron + launch ring ahead of hero
        const kRingX = fx + reach * (0.30 + sweepP * 0.38);
        const kRingRy = reach * (0.34 + fade * 0.16);
        const kRingRx = kRingRy * 0.34;
        ctx.save();
        ctx.globalAlpha = fade * 0.82;
        ctx.strokeStyle = pal.mid;
        ctx.lineWidth = 4.2 * fade + 1.4;
        ctx.beginPath();
        ctx.ellipse(kRingX, cy, kRingRx, kRingRy, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(kRingX - 10, cy - kRingRy * 0.62);
        ctx.lineTo(kRingX + 18, cy);
        ctx.lineTo(kRingX - 10, cy + kRingRy * 0.62);
        ctx.stroke();
        ctx.restore();
      }
    } else if (skillKey === 'L') {
      if (skillProf.lArchetype === 'spin') {
        // Spin / Vortex archetype (Amethyst, Jasper, Smoky, Sugilite): swirling elemental vortex rings!
        const vR = reach * (0.64 + p * 0.42);
        const spinTilt = p * Math.PI * 3.5;
        ctx.save();
        if (layer === 'back') {
          ctx.globalAlpha = fade * 0.78;
          ctx.strokeStyle = pal.mid;
          ctx.lineWidth = 6.2 * fade + 1.8;
          ctx.beginPath();
          ctx.ellipse(0, cy - 8, vR * 1.12, vR * 0.46, -0.22 + Math.sin(spinTilt) * 0.15, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = skillProf.secondary || '#ffffff';
          ctx.lineWidth = 3.0 * fade + 1.0;
          ctx.beginPath();
          ctx.ellipse(0, cy - 8, vR * 0.86, vR * 0.34, 0.22 - Math.sin(spinTilt) * 0.15, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.globalAlpha = fade * 0.88;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3.2 * fade + 1.0;
          ctx.beginPath();
          ctx.ellipse(0, cy - 8, vR * 1.04, vR * 0.40, -0.18, 0.15, Math.PI - 0.15);
          ctx.stroke();
          ctx.strokeStyle = pal.mid;
          ctx.lineWidth = 4.4 * fade + 1.2;
          ctx.beginPath();
          ctx.arc(0, cy - 8, vR * 0.78, spinTilt, spinTilt + Math.PI * 1.15);
          ctx.stroke();
        }
        ctx.restore();
      } else if (skillProf.lArchetype === 'leap') {
        // Leap / Slam archetype (Garnet, Bismuth, Sunstone, Sardonyx, Stevonnie): expanding ground shockwave crack-rings!
        const gR = reach * (0.72 + p * 0.68);
        ctx.save();
        if (layer === 'back') {
          ctx.globalAlpha = fade * 0.84;
          ctx.strokeStyle = pal.mid;
          ctx.lineWidth = 5.2 * fade + 1.6;
          ctx.beginPath();
          ctx.ellipse(0, -4, gR, gR * 0.24, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = pal.spark || '#fde047';
          ctx.lineWidth = 2.6 * fade + 0.9;
          ctx.beginPath();
          ctx.ellipse(0, -4, gR * 0.68, gR * 0.16, 0, 0, Math.PI * 2);
          ctx.stroke();
          // Radial ground crack-lines radiating out from slam point (synchronized with p >= 0.36 hard slam!)
          if (p >= 0.36) {
            const slamP = Math.min(1, (p - 0.36) / 0.32);
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 4.4 * fade + 1.0;
            for (let c = 0; c < 6; c++) {
              const ca = (c / 6) * Math.PI * 2 + 0.25;
              const r0 = gR * 0.24;
              const r1 = gR * (0.58 + slamP * 0.52);
              ctx.beginPath();
              ctx.moveTo(Math.cos(ca) * r0, -4 + Math.sin(ca) * r0 * 0.24);
              ctx.lineTo(Math.cos(ca) * r1, -4 + Math.sin(ca) * r1 * 0.24);
              ctx.stroke();
            }
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2.2 * fade + 0.6;
            for (let c = 0; c < 6; c++) {
              const ca = (c / 6) * Math.PI * 2 + 0.25;
              const r0 = gR * 0.24;
              const r1 = gR * (0.56 + slamP * 0.50);
              ctx.beginPath();
              ctx.moveTo(Math.cos(ca) * r0, -4 + Math.sin(ca) * r0 * 0.24);
              ctx.lineTo(Math.cos(ca) * r1, -4 + Math.sin(ca) * r1 * 0.24);
              ctx.stroke();
            }
          }
        } else {
          // Dramatic overhead slam crescent arc
          const arcR = reach * (0.78 + sweepP * 0.24);
          ctx.globalAlpha = fade * 0.80;
          drawCrescent(6, cy - 18 * fade, arcR, -Math.PI * 0.82, Math.PI * 0.36, pal.outer, pal.mid, '#ffffff', 10.5);
        }
        ctx.restore();
      } else {
        // Dome / Barrier / Geyser / Holo-Circle archetype (Steven, Rose, Lapis, Peridot, Pearl, Connie, Opal, Rainbow, Malachite)
        const dR = reach * (0.64 + p * 0.44);
        ctx.save();
        if (skillProf.lStyle === 'hydroGeyser') {
          // Clean cel-shaded foaming water ripple rings at feet (zero flat fillRect columns!)
          const gW = reach * (0.62 + p * 0.42);
          if (layer === 'back') {
            ctx.globalAlpha = fade * 0.72;
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 4.6 * fade + 1.2;
            ctx.beginPath();
            ctx.ellipse(0, -5, gW * 0.92, gW * 0.22, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = pal.mid;
            ctx.lineWidth = 2.6 * fade + 0.8;
            ctx.beginPath();
            ctx.ellipse(0, -5, gW * 0.92, gW * 0.22, 0, 0, Math.PI * 2);
            ctx.stroke();
          } else {
            ctx.globalAlpha = fade * 0.88;
            ctx.strokeStyle = '#e0f2fe';
            ctx.lineWidth = 2.8 * fade + 0.9;
            ctx.beginPath();
            ctx.ellipse(0, -6 - p * 12, gW * 0.72, gW * 0.17, 0, 0.12, Math.PI - 0.12);
            ctx.stroke();
          }
        } else if (skillProf.lStyle === 'holoCircle') {
          // Holographic spear/blade ring orbiting upright hero
          if (layer === 'back') {
            ctx.globalAlpha = fade * 0.72;
            ctx.strokeStyle = pal.mid;
            ctx.lineWidth = 3.6 * fade + 1.2;
            ctx.beginPath();
            ctx.ellipse(0, cy, dR * 1.05, dR * 0.34, 0, 0, Math.PI * 2);
            ctx.stroke();
          } else {
            ctx.globalAlpha = fade * 0.88;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.ellipse(0, cy, dR * 1.05, dR * 0.34, 0, 0.10, Math.PI - 0.10);
            ctx.stroke();
            for (let s = 0; s < 4; s++) {
              const sa = (s / 4) * Math.PI * 2 + p * 3.2;
              const sx = Math.cos(sa) * dR * 0.96;
              const sy = cy + Math.sin(sa) * dR * 0.32;
              drawStar(sx, sy, 9 * fade, 3.5 * fade, 4, '#ffffff', pal.mid, 1.3);
            }
          }
        } else {
          // Expanding faceted crystal / ferrokinesis dome around upright hero
          if (layer === 'back') {
            ctx.globalAlpha = fade * 0.30;
            ctx.fillStyle = pal.mid;
            ctx.beginPath();
            ctx.arc(0, cy, dR, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = fade * 0.80;
            ctx.strokeStyle = pal.mid;
            ctx.lineWidth = 4.2 * fade + 1.4;
            drawHex(0, cy, dR, p * 0.6);
            ctx.stroke();
          } else {
            ctx.globalAlpha = fade * 0.82;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.arc(0, cy, dR * 0.92, -Math.PI * 0.75, Math.PI * 0.15);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    }

    // Platform-Fighter Impact Star-Sparks & Launch-Trail Chevrons for ALL 10 Playable Gems (zero shadowBlur)
    const isPlayableGem = (charId === 'garnet' || charId === 'lapis' || charId === 'connie'
      || charId === 'pearl' || charId === 'steven' || charId === 'amethyst'
      || charId === 'bismuth' || charId === 'peridot' || charId === 'rose' || charId === 'jasper');
    if (isPlayableGem && layer === 'front' && (skillKey === 'K' || skillKey === 'L' || (skillKey === 'J' && (this.attackCombo || 0) >= 2))) {
      ctx.save();
      ctx.globalAlpha = fade * 0.92;
      const tipX = fx + reach * (0.48 + sweepP * 0.42);
      // Crisp #0f172a-outlined cel impact star-sparks
      drawStar(tipX, cy - 10, 11 * fade + 2.5, 4.2 * fade + 1.0, 4, '#ffffff', '#0f172a', 2.0);
      drawStar(tipX - 18, cy + 16, 7.5 * fade + 1.5, 3.0 * fade + 0.8, 4, pal.spark || '#fde047', '#0f172a', 1.6);
      // Character-colored launch-trail speed chevrons
      for (let ch = 0; ch < 2; ch++) {
        const cx = fx + reach * (0.24 + ch * 0.22 + sweepP * 0.20);
        const hChev = (16 - ch * 4) * fade + 4;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = (4.2 - ch * 0.8) * fade + 1.4;
        ctx.beginPath();
        ctx.moveTo(cx - 8, cy - hChev);
        ctx.lineTo(cx + 8, cy);
        ctx.lineTo(cx - 8, cy + hChev);
        ctx.stroke();
        ctx.strokeStyle = ch === 0 ? pal.mid : '#ffffff';
        ctx.lineWidth = (2.2 - ch * 0.4) * fade + 0.8;
        ctx.beginPath();
        ctx.moveTo(cx - 8, cy - hChev);
        ctx.lineTo(cx + 8, cy);
        ctx.lineTo(cx - 8, cy + hChev);
        ctx.stroke();
      }
      ctx.restore();
    }

    // =========================================================================
    // 1. STEVEN — Pink Crystalline Hex Star-Shield (J), Spinning Rose Disc (K), Spiky Rose Bubble Pulse (L)
    // =========================================================================
    if (charId === 'steven') {
      if (layer === 'back') {
        if (skillKey === 'L') {
          const br = reach * (0.62 + p * 0.42);
          ctx.globalAlpha = fade * 0.34;
          ctx.fillStyle = 'rgba(244, 114, 182, 0.32)';
          ctx.beginPath();
          ctx.arc(0, cy, br, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = fade * 0.72;
          ctx.strokeStyle = '#ff6097';
          ctx.lineWidth = 4.2 * fade + 1.5;
          ctx.beginPath();
          ctx.arc(0, cy, br, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.globalAlpha = fade * 0.45;
          ctx.strokeStyle = '#ff6097';
          ctx.lineWidth = 3.5;
          drawHex(0, cy, reach * (0.58 + p * 0.32), p * 1.2);
          ctx.stroke();
        }
        ctx.restore();
        return;
      }

      if (skillKey === 'J') {
        // Pink crystalline hexagonal star-shield bash wave
        const bashX = fx + reach * (0.14 + sweepP * 0.42);
        const hexR = reach * (0.34 + sweepP * 0.18);
        ctx.globalAlpha = fade * 0.88;
        ctx.fillStyle = 'rgba(255, 96, 151, 0.24)';
        drawHex(bashX, cy, hexR, Math.PI / 6);
        ctx.fill();
        ctx.strokeStyle = '#ff6097';
        ctx.lineWidth = 4.6 * fade + 1.5;
        ctx.stroke();

        ctx.strokeStyle = '#fbcfe8';
        ctx.lineWidth = 2.2;
        drawHex(bashX + 3, cy, hexR * 0.72, Math.PI / 6);
        ctx.stroke();

        drawStar(bashX + 2, cy, hexR * 0.42, hexR * 0.18, 5, '#fde047', '#0f172a', 1.6);

        // Crystalline forward shock-wave arcs + Rose Shield impact ripple
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 4.6 * fade + 1.4;
        ctx.beginPath();
        ctx.arc(bashX + 8, cy, hexR * 1.18, -0.78, 0.78);
        ctx.stroke();
        ctx.strokeStyle = '#ff6097';
        ctx.lineWidth = 2.8 * fade + 0.8;
        ctx.beginPath();
        ctx.arc(bashX + 8, cy, hexR * 1.18, -0.78, 0.78);
        ctx.stroke();
        ctx.strokeStyle = '#fbcfe8';
        ctx.lineWidth = 2.0 * fade + 0.6;
        ctx.beginPath();
        ctx.arc(bashX + 14, cy, hexR * (1.30 + sweepP * 0.22), -0.62, 0.62);
        ctx.stroke();
      } else if (skillKey === 'K') {
        // Spinning rose-emblem disc trail
        const discX = fx + reach * (0.20 + p * 0.58);
        const rx = reach * 0.44;
        const ry = reach * 0.18;
        ctx.globalAlpha = fade * 0.90;
        // Trailing motion ribbons
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
        ctx.lineWidth = 6 * fade + 2;
        ctx.beginPath();
        ctx.moveTo(fx - 10, cy);
        ctx.lineTo(discX, cy);
        ctx.stroke();
        // Spinning oval rose-shield disc
        ctx.save();
        ctx.translate(discX, cy);
        ctx.rotate(-0.14);
        ctx.fillStyle = 'rgba(255, 96, 151, 0.34)';
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ff6097';
        ctx.lineWidth = 4.2;
        ctx.stroke();
        ctx.strokeStyle = '#fbcfe8';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx * 0.78, ry * 0.68, 0, p * 8, p * 8 + Math.PI * 1.35);
        ctx.stroke();
        drawStar(0, 0, ry * 0.85, ry * 0.38, 5, '#fde047', '#ffffff', 1.2);
        ctx.restore();
      } else {
        // L: Glowing spiky rose bubble pulse
        const br = reach * (0.58 + p * 0.46);
        const spikes = 10;
        ctx.globalAlpha = fade * 0.88;
        ctx.strokeStyle = '#fbcfe8';
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.arc(0, cy, br, -Math.PI * 0.65, Math.PI * 0.65);
        ctx.stroke();

        // Cel-shaded spiky quartz triangles around the bubble rim
        for (let i = 0; i < spikes; i++) {
          const ang = (i / spikes) * Math.PI * 2 + p * 0.6;
          const baseA = ang - 0.14;
          const baseB = ang + 0.14;
          const tipR = br + 12 + 8 * fade;
          ctx.fillStyle = i % 2 === 0 ? '#ff6097' : '#fbcfe8';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(Math.cos(baseA) * br, cy + Math.sin(baseA) * br);
          ctx.lineTo(Math.cos(ang) * tipR, cy + Math.sin(ang) * tipR);
          ctx.lineTo(Math.cos(baseB) * br, cy + Math.sin(baseB) * br);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
      return;
    }

    // =========================================================================
    // 2. GARNET — Dual Crimson-Gold Rocket Gauntlet Shock-Rings + Omnidirectional Seismic Slam (L)
    // =========================================================================
    if (charId === 'garnet') {
      if (layer === 'back') {
        const r = reach * (0.52 + p * 0.48);
        ctx.globalAlpha = fade * 0.56;
        ctx.strokeStyle = '#e11d48';
        ctx.lineWidth = 5 * fade + 1.5;
        ctx.beginPath();
        ctx.arc(0, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, cy, r * 0.82, -1.2 + p * 2, 1.4 + p * 2);
        ctx.stroke();
        ctx.restore();
        return;
      }

      if (skillKey === 'L') {
        // Omnidirectional Seismic Slam: symmetric twin shock-rings & crimson/amber ground lightning bolts left AND right from Garnet's feet!
        const slamP = p >= 0.36 ? Math.min(1, (p - 0.36) / 0.44) : Math.min(0.25, p * 0.65);
        const groundY0 = -4;
        ctx.globalAlpha = fade * 0.94;
        // Symmetric twin seismic shock-rings expanding both left and right from her feet
        for (let i = 0; i < 2; i++) {
          const rx = reach * (0.68 + slamP * 0.95 - i * 0.24);
          const ry = rx * 0.24;
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = (i === 0 ? 7.6 : 5.4) * fade + 1.6;
          ctx.beginPath();
          ctx.ellipse(0, groundY0, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = i === 0 ? '#e11d48' : '#f59e0b';
          ctx.lineWidth = (i === 0 ? 4.8 : 3.2) * fade + 1.0;
          ctx.beginPath();
          ctx.ellipse(0, groundY0, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(0, groundY0, rx * 0.92, ry * 0.88, 0, 0.12, Math.PI - 0.12);
          ctx.stroke();
        }
        // Symmetric crimson/amber radial ground lightning bolts radiating left (-1) AND right (+1) from her feet
        for (const side of [-1, 1]) {
          for (let b = 0; b < 3; b++) {
            const boltLen = reach * (0.72 + slamP * 0.78 + (b === 1 ? 0.20 : 0));
            const ySpread = -6 - b * 14;
            ctx.strokeStyle = b === 0 ? '#e11d48' : (b === 1 ? '#f59e0b' : '#fde047');
            ctx.lineWidth = b === 1 ? 3.4 : 2.4;
            ctx.beginPath();
            ctx.moveTo(side * 10, groundY0);
            for (let s = 1; s <= 4; s++) {
              const frac = s / 4;
              const jag = ((s + b) % 2 === 0 ? 1 : -1) * (8 + 4 * Math.sin(p * 26 + b * 2));
              ctx.lineTo(side * (10 + boltLen * frac), groundY0 + ySpread * frac + jag * (1 - frac * 0.3));
            }
            ctx.stroke();
          }
          if (p >= 0.36) {
            drawStar(side * reach * (0.58 + slamP * 0.42), groundY0 - 10, 12 * fade + 2, 4.5 * fade + 1, 4, '#fde047', '#0f172a', 1.8);
          }
        }
        ctx.restore();
        return;
      }

      const ringX = fx + reach * (0.16 + sweepP * 0.48);
      const ringRy = reach * 0.42 * (0.65 + p * 0.55);
      const ringRx = ringRy * 0.36;

      ctx.globalAlpha = fade * 0.90;
      // Dual crimson-gold concussive gauntlet shock-rings
      for (let i = 0; i < 2; i++) {
        const ox = ringX - i * 16;
        const sc = 1 - i * 0.22;
        ctx.strokeStyle = i === 0 ? '#e11d48' : '#f59e0b';
        ctx.lineWidth = (i === 0 ? 6.5 : 4.2) * fade + 1.5;
        ctx.beginPath();
        ctx.ellipse(ox, cy, ringRx * sc, ringRy * sc, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(ox + 2, cy, ringRx * sc * 0.86, ringRy * sc * 0.86, 0, -Math.PI * 0.55, Math.PI * 0.55);
        ctx.stroke();
      }

      if (skillKey === 'K') {
        // Twin Ruby & Sapphire rocket gauntlet muzzle flash bursts!
        drawStar(fx + 10, cy - 11, 13 * fade + 3, 5 * fade + 1, 4, '#ffffff', '#e11d48', 2.0);
        drawStar(fx + 16, cy + 11, 13 * fade + 3, 5 * fade + 1, 4, '#ffffff', '#38bdf8', 2.0);
      }

      // Jagged electric cyan-gold lightning arcs snapping from gauntlets
      const boltCount = skillKey === 'K' ? 3 : 2;
      for (let b = 0; b < boltCount; b++) {
        const yOff = (b - (boltCount - 1) * 0.5) * 18;
        const len = reach * 0.86;
        ctx.strokeStyle = b % 2 === 0 ? '#38bdf8' : '#fde047';
        ctx.lineWidth = b % 2 === 0 ? 3.2 : 2.2;
        ctx.beginPath();
        ctx.moveTo(fx - 4, cy + yOff * 0.5);
        for (let s = 1; s <= 4; s++) {
          const frac = s / 4;
          const jag = ((s + b) % 2 === 0 ? 1 : -1) * (10 + 5 * Math.sin(p * 24 + b * 2));
          ctx.lineTo(fx + len * frac, cy + yOff + jag * (1 - frac * 0.35));
        }
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // =========================================================================
    // 3. AMETHYST — Whipping Violet Spiked Energy-Lash S-Curves (J/K) + Purple Comet Spin-Ring (L)
    // =========================================================================
    if (charId === 'amethyst') {
      if (layer === 'back') {
        const r = reach * (0.58 + p * 0.42);
        ctx.globalAlpha = fade * 0.58;
        ctx.strokeStyle = '#9333ea';
        ctx.lineWidth = 6 * fade + 2;
        ctx.beginPath();
        ctx.ellipse(0, cy, r * 1.15, r * 0.56, -0.22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        return;
      }

      if (skillKey === 'L') {
        // Purple comet spin-ring
        const rx = reach * (0.72 + p * 0.38);
        const ry = reach * 0.44;
        ctx.globalAlpha = fade * 0.92;
        ctx.save();
        ctx.translate(4, cy);
        ctx.rotate(-0.18 + p * 0.4);
        ctx.strokeStyle = 'rgba(147, 51, 234, 0.65)';
        ctx.lineWidth = 10 * fade + 2.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, -Math.PI * 0.75, Math.PI * 0.85);
        ctx.stroke();

        ctx.strokeStyle = '#e879f9';
        ctx.lineWidth = 4.6 * fade + 1.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx * 0.92, ry * 0.92, 0, -Math.PI * 0.55, Math.PI * 0.95);
        ctx.stroke();

        ctx.strokeStyle = '#f3e8ff';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx * 1.04, ry * 1.04, 0, -0.4, Math.PI * 0.7);
        ctx.stroke();
        // Comet flame-tail streaks + high-velocity spindash vortex trails
        for (let i = -1; i <= 1; i++) {
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = (i === 0 ? 5.2 : 3.6) * fade + 1.0;
          ctx.beginPath();
          ctx.moveTo(-rx * 0.88, i * 16);
          ctx.lineTo(-rx * 1.55, i * 21);
          ctx.stroke();
          ctx.strokeStyle = i === 0 ? '#ffffff' : '#e879f9';
          ctx.lineWidth = i === 0 ? 3.0 : 1.9;
          ctx.beginPath();
          ctx.moveTo(-rx * 0.88, i * 16);
          ctx.lineTo(-rx * 1.52, i * 21);
          ctx.stroke();
        }
        ctx.restore();
      } else {
        // J / K: Whipping violet spiked energy-lash S-curves
        const lashes = skillKey === 'K' ? 2 : 1;
        const lashLen = reach * (skillKey === 'K' ? 1.32 : 1.12) * (0.45 + sweepP * 0.65);
        ctx.globalAlpha = fade * 0.92;
        for (let l = 0; l < lashes; l++) {
          const flip = (l === 1 || alt) ? -1 : 1;
          const yBase = cy + (l === 1 ? 14 : (l === 0 && lashes === 2 ? -12 : 0));
          const x0 = fx - 12;
          const x1 = x0 + lashLen * 0.35;
          const y1 = yBase - 30 * flip;
          const x2 = x0 + lashLen * 0.68;
          const y2 = yBase + 28 * flip;
          const x3 = x0 + lashLen;
          const y3 = yBase - 8 * flip;

          // Outer violet glow stroke
          ctx.strokeStyle = 'rgba(147, 51, 234, 0.55)';
          ctx.lineWidth = 9.5 * fade + 2;
          ctx.beginPath();
          ctx.moveTo(x0, yBase);
          ctx.bezierCurveTo(x1, y1, x2, y2, x3, y3);
          ctx.stroke();

          // Core magenta-white whip lash
          ctx.strokeStyle = '#e879f9';
          ctx.lineWidth = 4.2 * fade + 1.2;
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.8;
          ctx.stroke();

          // Cel-shaded triangular whip spikes along the S-curve
          for (let s = 1; s <= 4; s++) {
            const u = s / 5;
            const iu = 1 - u;
            const sx = iu * iu * iu * x0 + 3 * iu * iu * u * x1 + 3 * iu * u * u * x2 + u * u * u * x3;
            const sy = iu * iu * iu * yBase + 3 * iu * iu * u * y1 + 3 * iu * u * u * y2 + u * u * u * y3;
            const dir = (s % 2 === 0 ? 1 : -1) * flip;
            ctx.fillStyle = '#f3e8ff';
            ctx.strokeStyle = '#9333ea';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(sx - 4, sy);
            ctx.lineTo(sx + 5, sy + dir * 13);
            ctx.lineTo(sx + 7, sy);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
          drawStar(x3, y3, 10 * fade, 4 * fade, 4, '#ffffff', '#e879f9', 1.4);
        }
      }
      ctx.restore();
      return;
    }

    // =========================================================================
    // 4. PEARL — Razor-Sharp Fencing Spear-Thrust Lance (J), Triple Prism Darts (K), Holo-Pearl Ribbons (L)
    // =========================================================================
    if (charId === 'pearl') {
      if (layer === 'back') {
        const r = reach * (0.55 + p * 0.45);
        ctx.globalAlpha = fade * 0.52;
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(0, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, cy, r * 0.80, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        return;
      }

      const drawLance = (ox, oy, len, halfW, angle) => {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(angle);
        ctx.fillStyle = 'rgba(34, 211, 238, 0.34)';
        ctx.beginPath();
        ctx.moveTo(-6, 0);
        ctx.lineTo(len * 0.24, -halfW * 1.45);
        ctx.lineTo(len, 0);
        ctx.lineTo(len * 0.24, halfW * 1.45);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#e0f2fe';
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(len * 0.22, -halfW);
        ctx.lineTo(len, 0);
        ctx.lineTo(len * 0.22, halfW);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(4, 0);
        ctx.lineTo(len * 0.92, 0);
        ctx.stroke();
        ctx.restore();
      };

      ctx.globalAlpha = fade * 0.92;
      if (skillKey === 'J') {
        // Razor-sharp cyan-white tapered fencing spear-thrust lance beam + twin afterimage thrusts
        const ang = isUp ? -0.45 : (isDown ? 0.42 : (alt ? -0.06 : 0.04));
        const lanceLen = reach * (0.82 + sweepP * 0.62);
        ctx.save();
        ctx.globalAlpha = fade * 0.42;
        drawLance(fx - 18, cy - 11, lanceLen * 0.84, 5.2 * fade + 1.4, ang - 0.05);
        drawLance(fx - 14, cy + 11, lanceLen * 0.84, 5.2 * fade + 1.4, ang + 0.05);
        ctx.restore();
        drawLance(fx - 8, cy, lanceLen, 8.5 * fade + 2, ang);
        // Concentric fencing slipstream rings along the thrust axis
        ctx.save();
        ctx.translate(fx + lanceLen * 0.36, cy + Math.sin(ang) * lanceLen * 0.36);
        ctx.rotate(ang);
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(0, 0, 5, 18 * fade + 4, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (skillKey === 'K') {
        // Triple prism spear-darts fanned forward
        const angles = [-0.24, 0, 0.24];
        const dartLen = reach * (0.72 + p * 0.46);
        for (let i = 0; i < angles.length; i++) {
          const a = angles[i];
          const off = (i === 1 ? 10 : 0);
          drawLance(fx + off, cy + i * 2 - 2, dartLen, i === 1 ? 7.5 : 5.5, a);
        }
      } else {
        // L: Shimmering translucent cyan Holo-Pearl ribbon burst
        const ribLen = reach * (0.85 + p * 0.55);
        for (let i = -1; i <= 1; i++) {
          const yOff = i * 20;
          ctx.strokeStyle = i === 0 ? 'rgba(224, 242, 254, 0.85)' : 'rgba(34, 211, 238, 0.68)';
          ctx.lineWidth = (i === 0 ? 5.5 : 3.8) * fade + 1.2;
          ctx.beginPath();
          ctx.moveTo(fx - 18, cy + yOff * 0.4);
          ctx.bezierCurveTo(
            fx + ribLen * 0.35, cy + yOff - 22 * (i || 1),
            fx + ribLen * 0.68, cy + yOff + 22 * (i || 1),
            fx + ribLen, cy + yOff * 0.7
          );
          ctx.stroke();
        }
        drawStar(fx + ribLen * 0.72, cy - 16, 11 * fade, 4 * fade, 4, '#ffffff', '#22d3ee', 1.4);
        drawStar(fx + ribLen * 0.48, cy + 20, 8 * fade, 3 * fade, 4, '#e0f2fe', '#22d3ee', 1.2);
      }
      ctx.restore();
      return;
    }

    // =========================================================================
    // 5. BISMUTH — Molten Forging Hammer Shock-Arc (J), Twin Anvil Wedges (K), Blazing Forge-Blade Slash (L)
    // =========================================================================
    if (charId === 'bismuth') {
      if (layer === 'back') {
        const r = reach * (0.56 + p * 0.44);
        ctx.globalAlpha = fade * 0.55;
        ctx.strokeStyle = '#ea580c';
        ctx.lineWidth = 7 * fade + 2;
        ctx.beginPath();
        ctx.arc(0, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        return;
      }

      ctx.globalAlpha = fade * 0.92;
      if (skillKey === 'J') {
        // Heavy molten-orange/steel forging hammer shock-arc
        const a0 = isUp ? 0.70 : (alt ? 0.92 : -1.22);
        const a1 = isUp ? -1.35 : (alt ? -0.95 : 0.92);
        const curEnd = a0 + (a1 - a0) * sweepP;
        const curStart = a0 + (a1 - a0) * Math.max(0, sweepP - 0.68);
        drawCrescent(fx, cy, reach * 0.76, curStart, curEnd, 'rgba(71, 85, 105, 0.72)', '#f97316', '#fef08a', 15);
        // Flying white-hot forge sparks
        for (let i = 0; i < 4; i++) {
          const sa = curEnd + (i - 1.5) * 0.16;
          const sr = reach * (0.86 + p * 0.25);
          ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#facc15';
          ctx.beginPath();
          ctx.arc(fx + Math.cos(sa) * sr, cy + Math.sin(sa) * sr, 3.2 * fade + 1, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (skillKey === 'K') {
        // Twin anvil impact wedges slamming forward with crisp #0f172a cel outlines
        const wx = fx + reach * (0.18 + p * 0.42);
        for (let dir = -1; dir <= 1; dir += 2) {
          ctx.beginPath();
          ctx.moveTo(wx - 18, cy + dir * 28);
          ctx.lineTo(wx + reach * 0.46, cy + dir * 6);
          ctx.lineTo(wx + reach * 0.28, cy + dir * 32);
          ctx.closePath();
          ctx.fillStyle = 'rgba(249, 115, 22, 0.42)';
          ctx.fill();
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 5.4;
          ctx.stroke();
          ctx.strokeStyle = '#f97316';
          ctx.lineWidth = 2.8;
          ctx.stroke();

          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(wx - 6, cy + dir * 20);
          ctx.lineTo(wx + reach * 0.40, cy + dir * 8);
          ctx.stroke();
        }
        drawStar(wx + reach * 0.38, cy, 14 * fade + 2, 5 * fade + 1, 4, '#ffffff', '#0f172a', 1.8);
      } else {
        // L: Omnidirectional Anvil / Lava Ground Shock-Ring (Left & Right) + Blazing Forge-Hammer Impact!
        const groundY0 = -6;
        const slamP = Math.min(1, Math.max(0, (p - 0.14) / 0.72));
        for (let i = 0; i < 2; i++) {
          const rx = reach * (0.64 + slamP * 0.92 - i * 0.22);
          const ry = rx * 0.26;
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = (i === 0 ? 9.2 : 6.2) * fade + 2.0;
          ctx.beginPath();
          ctx.ellipse(0, groundY0, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = i === 0 ? '#ea580c' : '#facc15';
          ctx.lineWidth = (i === 0 ? 5.8 : 3.4) * fade + 1.2;
          ctx.beginPath();
          ctx.ellipse(0, groundY0, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.ellipse(0, groundY0, rx * 0.90, ry * 0.86, 0, 0.12, Math.PI - 0.12);
          ctx.stroke();
        }
        // Symmetric left (-1) and right (+1) molten lava fissures & anvil ember sparks
        for (const side of [-1, 1]) {
          for (let b = 0; b < 3; b++) {
            const len = reach * (0.68 + slamP * 0.74 + (b === 1 ? 0.18 : 0));
            const yRise = -8 - b * 14;
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = b === 1 ? 5.6 : 4.2;
            ctx.beginPath();
            ctx.moveTo(side * 10, groundY0);
            for (let s = 1; s <= 3; s++) {
              const frac = s / 3;
              const jag = ((s + b) % 2 === 0 ? 1 : -1) * (6 + 3 * Math.sin(p * 24 + b));
              ctx.lineTo(side * (10 + len * frac), groundY0 + yRise * frac + jag * (1 - frac * 0.25));
            }
            ctx.stroke();
            ctx.strokeStyle = b === 0 ? '#dc2626' : (b === 1 ? '#f97316' : '#fef08a');
            ctx.lineWidth = b === 1 ? 3.2 : 2.2;
            ctx.stroke();
          }
          if (p >= 0.30) {
            drawStar(side * reach * (0.56 + slamP * 0.44), groundY0 - 12, 12 * fade + 2, 4.5 * fade + 1, 4, '#fef08a', '#0f172a', 1.8);
          }
        }
        // Overhead molten forge-hammer shock-crest
        drawCrescent(0, cy - 4, reach * (0.62 + p * 0.22), -2.4, -0.74, 'rgba(185, 28, 28, 0.56)', '#f97316', '#fef08a', 14);
      }
      ctx.restore();
      return;
    }

    // =========================================================================
    // 6. PERIDOT — Neon-Lime Ferro-Telekinetic Concentric Rings + Dark-Outlined Emerald Metal Shards (J/K/L)
    // =========================================================================
    if (charId === 'peridot') {
      if (layer === 'back') {
        const r = reach * (0.50 + p * 0.46);
        ctx.globalAlpha = fade * 0.58;
        ctx.strokeStyle = '#84cc16';
        ctx.lineWidth = 3.8 * fade + 1;
        ctx.beginPath();
        ctx.arc(0, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#ecfccb';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(0, cy, r * 0.72, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        return;
      }

      const cx = fx + reach * (0.14 + p * 0.34);
      const ringCount = skillKey === 'L' ? 3 : 2;
      ctx.globalAlpha = fade * 0.90;
      for (let i = 0; i < ringCount; i++) {
        const rr = reach * (0.26 + i * 0.19 + p * 0.22);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = (5.4 - i * 0.8) * fade + 1.6;
        ctx.beginPath();
        ctx.ellipse(cx + i * 8, cy, rr * 0.52, rr * 0.92, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = i === 0 ? '#ecfccb' : '#84cc16';
        ctx.lineWidth = (3.2 - i * 0.6) * fade + 0.9;
        ctx.beginPath();
        ctx.ellipse(cx + i * 8, cy, rr * 0.52, rr * 0.92, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (skillKey === 'L') {
        // Grounded ferro-magnetic emerald shock-ring beneath Peridot
        const groundY0 = -6;
        const grx = reach * (0.68 + p * 0.66);
        const gry = grx * 0.24;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 6.2 * fade + 1.8;
        ctx.beginPath();
        ctx.ellipse(0, groundY0, grx, gry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 3.2 * fade + 1.0;
        ctx.beginPath();
        ctx.ellipse(0, groundY0, grx, gry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Orbiting dark-outlined floating emerald metal shards & notched gears controlled by ferro-telekinesis
      const shardCount = skillKey === 'L' ? 6 : (skillKey === 'K' ? 5 : 3);
      for (let s = 0; s < shardCount; s++) {
        const ang = (s / shardCount) * Math.PI * 2 + p * 5.2;
        const sx = (skillKey === 'L' ? 0 : cx) + Math.cos(ang) * (reach * (skillKey === 'L' ? 0.64 : 0.46));
        const sy = cy + Math.sin(ang) * (reach * 0.56);
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(ang + p * 4);
        if (s % 2 === 0 && skillKey !== 'J') {
          // Notched metallic gear with crisp #0f172a outline & emerald rim
          ctx.beginPath();
          for (let g = 0; g < 8; g++) {
            const ga = (g / 8) * Math.PI * 2;
            const gr = g % 2 === 0 ? 9.5 : 6.0;
            if (g === 0) ctx.moveTo(Math.cos(ga) * gr, Math.sin(ga) * gr);
            else ctx.lineTo(Math.cos(ga) * gr, Math.sin(ga) * gr);
          }
          ctx.closePath();
          ctx.fillStyle = '#94a3b8';
          ctx.fill();
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 3.4;
          ctx.stroke();
          ctx.strokeStyle = '#4ade80';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        } else {
          // Floating emerald-lit ferro-shard polygon with crisp #0f172a cel outline
          ctx.beginPath();
          ctx.moveTo(11, 0);
          ctx.lineTo(-4, -6.5);
          ctx.lineTo(-8, 5.2);
          ctx.closePath();
          ctx.fillStyle = '#cbd5e1';
          ctx.fill();
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 3.4;
          ctx.stroke();
          ctx.strokeStyle = '#84cc16';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.fillStyle = '#ecfccb';
          ctx.beginPath();
          ctx.moveTo(6, 0);
          ctx.lineTo(-1, -2.8);
          ctx.lineTo(-3, 2.2);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
      return;
    }

    // =========================================================================
    // 7. LAPIS — Sweeping Hydro-Blade Crescent (J), Clenched Hydro-Fist Pressure Surge (K), Tidal Wave Crest (L)
    // =========================================================================
    if (charId === 'lapis') {
      if (layer === 'back') {
        if (skillKey === 'L') {
          // Animated drawLapisWaterWings renders Lapis's wings during L — skip duplicate back wing arc!
          ctx.restore();
          return;
        }
        // Swirling hydro-wing aura behind Lapis for J/K
        const r = reach * (0.58 + p * 0.44);
        ctx.globalAlpha = fade * 0.56;
        ctx.strokeStyle = '#0ea5e9';
        ctx.lineWidth = 6 * fade + 1.5;
        ctx.beginPath();
        ctx.arc(-8, cy - 6, r, -Math.PI * 0.85, Math.PI * 0.35);
        ctx.stroke();
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(-8, cy - 6, r * 0.84, -Math.PI * 0.72, Math.PI * 0.20);
        ctx.stroke();
        ctx.restore();
        return;
      }

      ctx.globalAlpha = fade * 0.90;
      if (skillKey === 'J') {
        // Sweeping hydro-blade crescent with water droplets
        const a0 = isUp ? 0.72 : (alt ? 0.92 : -1.12);
        const a1 = isUp ? -1.35 : (alt ? -0.92 : 0.90);
        const curEnd = a0 + (a1 - a0) * sweepP;
        const curStart = a0 + (a1 - a0) * Math.max(0, sweepP - 0.68);
        const r = reach * 0.76;
        drawCrescent(fx, cy, r, curStart, curEnd, 'rgba(2, 132, 199, 0.56)', '#38bdf8', '#e0f2fe', 13);
        // Trailing cel-shaded water droplets
        for (let d = 0; d < 4; d++) {
          const da = curStart + (curEnd - curStart) * (d / 3.2);
          const dr = r * (1.08 + (d % 2) * 0.14);
          const dx = fx + Math.cos(da) * dr;
          const dy = cy + Math.sin(da) * dr;
          ctx.fillStyle = '#e0f2fe';
          ctx.strokeStyle = '#0284c7';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(dx, dy, 3.6 * fade + 1, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else if (skillKey === 'K') {
        // K: Cel-shaded clenched Hydro-Fist pressure surge & concentric water-cannon rings (matches hydroFist projectile!)
        const fistX = fx + reach * (0.34 + sweepP * 0.62);
        const fistR = 16 * fade + 6;
        // High-pressure hydro-cannon stream trailing from wrist to fist
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 13 * fade + 3.5;
        ctx.beginPath();
        ctx.moveTo(fx - 6, cy);
        ctx.lineTo(fistX - fistR * 0.5, cy);
        ctx.stroke();
        ctx.strokeStyle = '#0ea5e9';
        ctx.lineWidth = 9 * fade + 2.2;
        ctx.beginPath();
        ctx.moveTo(fx - 6, cy);
        ctx.lineTo(fistX - fistR * 0.5, cy);
        ctx.stroke();
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 3.2 * fade + 0.8;
        ctx.beginPath();
        ctx.moveTo(fx - 2, cy - 1.5);
        ctx.lineTo(fistX - fistR * 0.5, cy - 1.5);
        ctx.stroke();

        // Concentric water-cannon pressure rings along the surge
        for (let r = 0; r < 2; r++) {
          const rx = fx + (fistX - fx) * (0.28 + r * 0.38);
          const ry = fistR * (1.28 - r * 0.24);
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 4.2 * fade + 1.0;
          ctx.beginPath();
          ctx.ellipse(rx, cy, 5.5, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = r === 0 ? '#67e8f9' : '#e0f2fe';
          ctx.lineWidth = 2.2 * fade + 0.6;
          ctx.beginPath();
          ctx.ellipse(rx, cy, 5.5, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Clenched cel-shaded Hydro-Fist silhouette with knuckle ridges
        ctx.fillStyle = '#38bdf8';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(fistX - fistR * 0.72, cy - fistR * 0.58);
        ctx.lineTo(fistX + fistR * 0.48, cy - fistR * 0.72);
        ctx.quadraticCurveTo(fistX + fistR * 0.96, cy - fistR * 0.35, fistX + fistR * 0.92, cy + fistR * 0.28);
        ctx.quadraticCurveTo(fistX + fistR * 0.62, cy + fistR * 0.76, fistX - fistR * 0.45, cy + fistR * 0.66);
        ctx.quadraticCurveTo(fistX - fistR * 0.88, cy + fistR * 0.32, fistX - fistR * 0.72, cy - fistR * 0.58);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Crisp seafoam knuckle highlights
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2.4;
        for (let k = -1; k <= 1; k++) {
          ctx.beginPath();
          ctx.arc(fistX + fistR * 0.42, cy + k * (fistR * 0.34), fistR * 0.16, -0.8, 0.8);
          ctx.stroke();
        }
      } else {
        // L: Surging giant translucent blue water-wave crest
        const waveScale = 1.18;
        const wx = fx + reach * (0.14 + p * 0.36);
        const wh = reach * 0.82 * waveScale;
        ctx.fillStyle = 'rgba(14, 165, 233, 0.34)';
        ctx.strokeStyle = '#0ea5e9';
        ctx.lineWidth = 4.6 * fade + 1.5;
        ctx.beginPath();
        ctx.moveTo(wx - 24, cy + wh * 0.55);
        ctx.quadraticCurveTo(wx + wh * 0.58, cy + wh * 0.25, wx + wh * 0.62, cy - wh * 0.22);
        ctx.quadraticCurveTo(wx + wh * 0.52, cy - wh * 0.72, wx + 4, cy - wh * 0.54);
        ctx.quadraticCurveTo(wx + wh * 0.26, cy - wh * 0.24, wx - 16, cy + wh * 0.55);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // White cel-shaded seafoam crest curl
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(wx + wh * 0.56, cy - wh * 0.12);
        ctx.quadraticCurveTo(wx + wh * 0.46, cy - wh * 0.62, wx + 6, cy - wh * 0.48);
        ctx.stroke();

        // Leaping water droplets ahead of wave
        for (let d = 0; d < 5; d++) {
          const dx = wx + wh * (0.58 + d * 0.08);
          const dy = cy - wh * 0.35 + d * 14 + Math.sin(p * 12 + d) * 4;
          ctx.fillStyle = '#e0f2fe';
          ctx.strokeStyle = '#0284c7';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(dx, dy, 3.8 * fade + 1, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
      return;
    }

    // =========================================================================
    // 8. ROSE — Wide Blooming Pink Sword Crescent + Cel-Shaded Rose Petals (J/K) + Golden Aura Dome (L)
    // =========================================================================
    if (charId === 'rose') {
      if (layer === 'back') {
        const r = reach * (0.62 + p * 0.42);
        ctx.globalAlpha = fade * 0.44;
        ctx.fillStyle = skillKey === 'L' ? 'rgba(253, 224, 71, 0.20)' : 'rgba(244, 114, 182, 0.18)';
        ctx.beginPath();
        ctx.arc(0, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = fade * 0.72;
        ctx.strokeStyle = skillKey === 'L' ? '#fde047' : '#f43f5e';
        ctx.lineWidth = 4.2 * fade + 1.5;
        ctx.beginPath();
        ctx.arc(0, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        return;
      }

      const drawPetal = (px, py, size, rotA) => {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(rotA);
        ctx.beginPath();
        ctx.moveTo(0, -size);
        ctx.quadraticCurveTo(size * 0.9, -size * 0.2, 0, size);
        ctx.quadraticCurveTo(-size * 0.9, -size * 0.2, 0, -size);
        ctx.closePath();
        ctx.fillStyle = '#fbcfe8';
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.6;
        ctx.stroke();
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.restore();
      };

      ctx.globalAlpha = fade * 0.94;
      if (skillKey === 'L') {
        // Radiant rose-quartz golden aura dome + swirling petal-spiral crescents + grounded seal ring
        const r = reach * (0.68 + p * 0.36);
        const groundY0 = -6;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 6.2 * fade + 1.8;
        ctx.beginPath();
        ctx.ellipse(0, groundY0, r * 1.05, r * 0.24, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 3.2 * fade + 1.0;
        ctx.beginPath();
        ctx.ellipse(0, groundY0, r * 1.05, r * 0.24, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 7.0 * fade + 2.0;
        ctx.beginPath();
        ctx.arc(0, cy + 8, r, -Math.PI * 0.92, -Math.PI * 0.08);
        ctx.stroke();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 4.2 * fade + 1.4;
        ctx.beginPath();
        ctx.arc(0, cy + 8, r, -Math.PI * 0.92, -Math.PI * 0.08);
        ctx.stroke();
        ctx.strokeStyle = '#ffe4e6';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, cy + 8, r * 0.88, -Math.PI * 0.84, -Math.PI * 0.16);
        ctx.stroke();

        // Twin swirling petal-spiral crescents framing the sanctuary dome
        drawCrescent(0, cy + 4, r * 0.82, -2.5 + p * 1.8, -0.6 + p * 1.8, 'rgba(244, 63, 94, 0.44)', '#f43f5e', '#ffe4e6', 10);
        drawCrescent(0, cy + 4, r * 0.66, 0.5 - p * 1.6, 2.3 - p * 1.6, 'rgba(251, 207, 232, 0.40)', '#f472b6', '#ffffff', 8);

        for (let i = 0; i < 7; i++) {
          const ang = -Math.PI * 0.88 + (i / 6) * Math.PI * 0.76;
          drawPetal(Math.cos(ang) * r * 1.04, cy + 8 + Math.sin(ang) * r * 1.04 - p * 12, 6.8, ang + p * 3.5);
        }
      } else {
        // J / K: Wide blooming pink sword crescent + lush rose-shield & petal-spiral crescents
        const a0 = isUp ? 0.75 : (alt ? 0.98 : -1.24);
        const a1 = isUp ? -1.42 : (alt ? -0.98 : 0.96);
        const curEnd = a0 + (a1 - a0) * sweepP;
        const curStart = a0 + (a1 - a0) * Math.max(0, sweepP - 0.72);
        const r = reach * (skillKey === 'K' ? 0.90 : 0.78);
        const loA = Math.min(curStart, curEnd);
        const hiA = Math.max(curStart, curEnd);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 15.0 * fade + 2.6;
        ctx.beginPath();
        ctx.arc(fx, cy, r, loA, hiA);
        ctx.stroke();
        drawCrescent(fx, cy, r, curStart, curEnd, 'rgba(219, 39, 119, 0.52)', '#f43f5e', '#ffe4e6', 14);
        if (skillKey === 'K') {
          // Lush rose-shield & counter-petal spiral crescent
          const shX = fx + reach * (0.28 + p * 0.34);
          ctx.fillStyle = 'rgba(244, 63, 94, 0.24)';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 5.2;
          ctx.beginPath();
          ctx.ellipse(shX, cy, reach * 0.26, reach * 0.44, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = '#f43f5e';
          ctx.lineWidth = 2.8;
          ctx.stroke();
          drawStar(shX, cy, 11 * fade + 2, 4.5 * fade + 1, 5, '#fde047', '#0f172a', 1.6);
          drawCrescent(fx + 4, cy, r * 0.78, -curEnd, -curStart, 'rgba(251, 207, 232, 0.45)', '#fbcfe8', '#ffffff', 9);
        }
        const petalCount = skillKey === 'K' ? 8 : 5;
        for (let i = 0; i < petalCount; i++) {
          const pa = curStart + (curEnd - curStart) * (i / Math.max(1, petalCount - 1));
          const pr = r * (0.98 + (i % 3) * 0.12 + p * 0.14);
          drawPetal(fx + Math.cos(pa) * pr, cy + Math.sin(pa) * pr, 5.8 + (i % 2) * 1.8, pa + p * 4);
        }
      }
      ctx.restore();
      return;
    }

    // =========================================================================
    // 9. CONNIE — Crisp Magenta-Silver Fencing Crescent Slashes (J/K) + Afterimage Dash-Thrust Lance (L)
    // =========================================================================
    if (charId === 'connie') {
      if (layer === 'back') {
        const r = reach * (0.50 + p * 0.44);
        ctx.globalAlpha = fade * 0.52;
        ctx.strokeStyle = '#ec4899';
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.arc(0, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        return;
      }

      ctx.globalAlpha = fade * 0.94;
      if (skillKey === 'L') {
        // Afterimage dash-thrust lance
        const thrustLen = reach * (0.95 + p * 0.58);
        // Layered cyan-magenta afterimage thrust chevrons
        for (let i = 0; i < 3; i++) {
          const cx = fx - 14 + i * (thrustLen * 0.24);
          ctx.strokeStyle = i === 2 ? '#ffffff' : (i === 1 ? '#f472b6' : '#38bdf8');
          ctx.lineWidth = (3.4 - i * 0.4) * fade + 1;
          ctx.beginPath();
          ctx.moveTo(cx - 12, cy - 22 + i * 3);
          ctx.lineTo(cx + 14, cy);
          ctx.lineTo(cx - 12, cy + 22 - i * 3);
          ctx.stroke();
        }
        // Piercing silver-magenta fencing lance beam
        ctx.fillStyle = 'rgba(236, 72, 153, 0.34)';
        ctx.beginPath();
        ctx.moveTo(fx - 10, cy);
        ctx.lineTo(fx + thrustLen * 0.25, cy - 11 * fade);
        ctx.lineTo(fx + thrustLen, cy);
        ctx.lineTo(fx + thrustLen * 0.25, cy + 11 * fade);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.moveTo(fx - 6, cy);
        ctx.lineTo(fx + thrustLen * 0.96, cy);
        ctx.stroke();
        drawStar(fx + thrustLen * 0.96, cy, 11 * fade, 4 * fade, 4, '#ffffff', '#ec4899', 1.4);
      } else {
        // J / K: High-contrast cel-outlined magenta-silver Rose Sword fencing crescents
        const a0 = isUp ? 0.68 : (alt ? 0.90 : -1.16);
        const a1 = isUp ? -1.38 : (alt ? -0.92 : 0.90);
        const curEnd = a0 + (a1 - a0) * sweepP;
        const curStart = a0 + (a1 - a0) * Math.max(0, sweepP - 0.66);
        const loA = Math.min(curStart, curEnd);
        const hiA = Math.max(curStart, curEnd);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 13.5 * fade + 2.4;
        ctx.beginPath();
        ctx.arc(fx, cy, reach * 0.74, loA, hiA);
        ctx.stroke();
        drawCrescent(fx, cy, reach * 0.74, curStart, curEnd, 'rgba(236, 72, 153, 0.70)', '#f472b6', '#ffffff', 10);
        drawStar(fx + Math.cos(curEnd) * reach * 0.76, cy + Math.sin(curEnd) * reach * 0.76, 9 * fade + 1.5, 3.5 * fade + 0.8, 4, '#ffffff', '#0f172a', 1.6);
        if (skillKey === 'K') {
          // Twin X-slash fencing counter-crescent
          drawCrescent(fx + 6, cy, reach * 0.84, -curEnd, -curStart, 'rgba(244, 63, 94, 0.56)', '#38bdf8', '#ffffff', 8.5);
          drawStar(fx + reach * 0.72, cy, 11 * fade + 2, 4.2 * fade + 0.8, 4, '#ffffff', '#0f172a', 1.7);
        }
      }
      ctx.restore();
      return;
    }

    // =========================================================================
    // 10. JASPER — Brutal Orange-Gold Tiger-Stripe Haymaker Shock-Cone (J) + Crash-Helmet Comet-Ram Aura (K/L)
    // =========================================================================
    if (charId === 'jasper') {
      if (layer === 'back') {
        const r = reach * (0.60 + p * 0.46);
        ctx.globalAlpha = fade * 0.62;
        ctx.strokeStyle = '#ea580c';
        ctx.lineWidth = 7 * fade + 2;
        ctx.beginPath();
        ctx.arc(0, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.arc(0, cy, r * 0.80, -1.4, 1.4);
        ctx.stroke();
        ctx.restore();
        return;
      }

      ctx.globalAlpha = fade * 0.94;
      if (skillKey === 'J') {
        // Brutal orange-gold tiger-stripe haymaker shock-cone
        const coneLen = reach * (0.76 + sweepP * 0.48);
        const coneSpread = reach * 0.52;
        ctx.fillStyle = 'rgba(234, 88, 12, 0.34)';
        ctx.strokeStyle = '#ea580c';
        ctx.lineWidth = 4.2 * fade + 1.5;
        ctx.beginPath();
        ctx.moveTo(fx - 6, cy);
        ctx.lineTo(fx + coneLen, cy - coneSpread);
        ctx.lineTo(fx + coneLen * 0.88, cy);
        ctx.lineTo(fx + coneLen, cy + coneSpread);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Bold dark-orange/amber tiger-stripe banding across the shock-cone
        for (let s = 1; s <= 3; s++) {
          const frac = s / 4;
          const bx = fx + coneLen * frac;
          const bh = coneSpread * frac * 0.85;
          ctx.strokeStyle = s === 2 ? '#fde047' : '#9a3412';
          ctx.lineWidth = s === 2 ? 4.2 : 3.4;
          ctx.beginPath();
          ctx.moveTo(bx - 6, cy - bh);
          ctx.lineTo(bx + 6, cy);
          ctx.lineTo(bx - 6, cy + bh);
          ctx.stroke();
        }
      } else {
        // K / L: Blazing golden crash-helmet comet-ram aura + fiery orange-crimson comet vortex rings!
        const prowX = fx + reach * (0.34 + p * 0.44);
        const prowH = reach * (skillKey === 'L' ? 0.64 : 0.48);
        ctx.beginPath();
        ctx.moveTo(prowX + 18, cy);
        ctx.quadraticCurveTo(prowX - 18, cy - prowH, fx - 34, cy - prowH * 0.82);
        ctx.lineTo(fx - 12, cy);
        ctx.lineTo(fx - 34, cy + prowH * 0.82);
        ctx.quadraticCurveTo(prowX - 18, cy + prowH, prowX + 18, cy);
        ctx.closePath();
        ctx.fillStyle = 'rgba(251, 191, 36, 0.34)';
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 8.4 * fade + 2.0;
        ctx.stroke();
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 5.0 * fade + 1.4;
        ctx.stroke();

        // Fiery orange-crimson comet vortex rings spiraling along Jasper's charge axis
        const vortexCount = skillKey === 'L' ? 3 : 2;
        for (let v = 0; v < vortexCount; v++) {
          const vx0 = prowX - 10 - v * (reach * 0.28);
          const vry = prowH * (0.86 - v * 0.14);
          const vrx = vry * 0.34;
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = (5.6 - v * 0.8) * fade + 1.6;
          ctx.beginPath();
          ctx.ellipse(vx0, cy, vrx, vry, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = v === 0 ? '#dc2626' : (v === 1 ? '#ea580c' : '#fbbf24');
          ctx.lineWidth = (3.2 - v * 0.5) * fade + 1.0;
          ctx.beginPath();
          ctx.ellipse(vx0, cy, vrx, vry, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Fiery golden core prow & tiger-stripe speed streaks
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.moveTo(prowX + 16, cy);
        ctx.quadraticCurveTo(prowX - 12, cy - prowH * 0.65, fx - 20, cy - prowH * 0.56);
        ctx.moveTo(prowX + 16, cy);
        ctx.quadraticCurveTo(prowX - 12, cy + prowH * 0.65, fx - 20, cy + prowH * 0.56);
        ctx.stroke();

        for (let i = -1; i <= 1; i++) {
          ctx.strokeStyle = i === 0 ? '#fde047' : '#c2410c';
          ctx.lineWidth = i === 0 ? 4.0 : 2.8;
          ctx.beginPath();
          ctx.moveTo(prowX - 14, cy + i * 20);
          ctx.lineTo(fx - 42, cy + i * 24);
          ctx.stroke();
        }
      }
      ctx.restore();
      return;
    }

    // =========================================================================
    // 11. FUSIONS FALLBACK — Prismatic Twin-Gem Resonance Arcs scaled to Fusion's signature colors
    // =========================================================================
    const fTheme = FUSION_AFTERIMAGE_THEMES[charId];
    const fCol1 = (this.fusionData && this.fusionData.color) || (fTheme && fTheme.stroke) || pal.mid;
    const fCol2 = (this.fusionData && this.fusionData.glowColor) || (fTheme && fTheme.fill) || pal.outer;

    if (layer === 'back') {
      const r1 = reach * (0.56 + p * 0.52);
      ctx.globalAlpha = fade * 0.60;
      ctx.strokeStyle = fCol1;
      ctx.lineWidth = 5.5 * fade + 1.5;
      ctx.beginPath();
      ctx.arc(0, cy, r1, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = fCol2;
      ctx.lineWidth = 3.6 * fade + 1.2;
      ctx.beginPath();
      ctx.arc(0, cy, r1 * 0.78, 0, Math.PI * 2);
      ctx.stroke();

      drawStar(0, cy - r1, 9 * fade, 3.5 * fade, 4, '#ffffff', fCol1, 1.3);
      drawStar(0, cy + r1, 9 * fade, 3.5 * fade, 4, '#ffffff', fCol2, 1.3);
      ctx.restore();
      return;
    }

    ctx.globalAlpha = fade * 0.92;
    const a0 = isUp ? 0.70 : (alt ? 0.94 : -1.16);
    const a1 = isUp ? -1.40 : (alt ? -0.94 : 0.94);
    const curEnd = a0 + (a1 - a0) * sweepP;
    const curStart = a0 + (a1 - a0) * Math.max(0, sweepP - 0.72);
    const r = reach * (isSkill ? 0.88 : 0.76);
    if (skillKey === 'K') {
      // [K] Special: fast horizontal twin-gem forward thrust lance
      const tipX = fx + reach * (0.72 + sweepP * 0.65);
      ctx.strokeStyle = fCol2;
      ctx.lineWidth = 10 * fade;
      ctx.beginPath();
      ctx.moveTo(fx - 12, cy);
      ctx.lineTo(tipX, cy);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4 * fade;
      ctx.beginPath();
      ctx.moveTo(fx - 4, cy);
      ctx.lineTo(tipX + 6, cy);
      ctx.stroke();
      drawStar(tipX + 4, cy, 12 * fade, 4.5 * fade, 4, '#ffffff', fCol1, 1.5);
    } else if (skillKey === 'L') {
      // [L] Signature Skill: grand radiant twin-gem sky crescent + star burst
      drawCrescent(fx, cy - 8, r * 1.04, curStart, curEnd, fCol2, fCol1, '#ffffff', 14);
      drawCrescent(fx + 6, cy - 8, r * 1.18, -0.78, 0.78, fCol1, fCol2, '#ffffff', 9);
      drawStar(fx + r * 1.10, cy - 8, 14 * fade, 5.5 * fade, 4, '#ffffff', fCol1, 1.6);
    } else {
      drawCrescent(fx, cy, r, curStart, curEnd, fCol2, fCol1, '#ffffff', 11);
    }
    ctx.restore();
  }
});
