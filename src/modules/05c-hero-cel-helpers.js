// PlayerHero — Cel-Shaded Drawing Primitives, Faces, Limbs & Silhouettes
Object.assign(PlayerHero.prototype, {
  drawArticulatedArm(ctx, sx, sy, ex, ey, hx, hy, upperColor, lowerColor, upperW = 8, lowerW = 7, handColor = null, handR = 0) {
    // Tapered cel-shaded upper arm (shoulder -> elbow)
    this.drawCelTaperedLimb(ctx, sx, sy, ex, ey, upperW * 0.56, Math.max(upperW * 0.44, lowerW * 0.48), upperColor, 'rgba(0, 0, 0, 0.14)', 1);
    // Tapered cel-shaded forearm (elbow -> wrist/hand)
    this.drawCelTaperedLimb(ctx, ex, ey, hx, hy, Math.max(lowerW * 0.52, 2.2), lowerW * 0.40, lowerColor, 'rgba(0, 0, 0, 0.12)', 1);

    // Expressive comic mitten/fist hand (Character style.mp4 lineless vector style)
    if (handColor && handR > 0) {
      this.drawCelHandMitten(ctx, hx, hy, handR, handColor, Math.atan2(hy - ey, hx - ex));
    }
  },

  // Unleash the Light rhythmic squash-and-stretch factor (volume-preserving)
  getUnleashIdleSquash() {
    const t = (typeof performance !== 'undefined' && performance.now) ? performance.now() / 1000 : Date.now() / 1000;
    const isMoving = Math.abs(this.vx || 0) > 25;
    if (!this.isGrounded) {
      const airS = (this.isFastFalling || (this.vy || 0) > 260) ? 1.035 : ((this.vy || 0) < -80 ? 1.04 : 0.985);
      return { sx: 1 / Math.sqrt(airS), sy: airS };
    }
    const freq = isMoving ? 14.0 : 4.6;
    const amp = isMoving ? 0.035 : 0.032;
    const phase = (this.activeChar ? this.activeChar.charCodeAt(0) : 0) * 0.35;
    const sy = 1 + Math.sin(t * freq + phase) * amp;
    return { sx: 1 / Math.sqrt(sy), sy };
  },

  // Crisp lineless 4- or 5-point Starburst Flare (Character style.mp4 / Unleash the Light VFX)
  drawCelStarBurst(ctx, cx, cy, outerR, primaryCol = '#ffffff', accentCol = '#fde047', points = 4, rot = 0) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    const drawStarPoly = (rOut, rIn, fill) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      const total = points * 2;
      for (let i = 0; i < total; i++) {
        const a = (i * Math.PI) / points - Math.PI / 2;
        const r = (i % 2 === 0) ? rOut : rIn;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
    };
    drawStarPoly(outerR * 1.25, outerR * 0.30, accentCol);
    drawStarPoly(outerR * 0.85, outerR * 0.22, primaryCol);
    ctx.restore();
  },

  // Clean geometric cloud-puff ring for impacts & landings (Character style.mp4)
  drawCelImpactPuff(ctx, cx, cy, radius, col = '#ffffff') {
    ctx.save();
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.72;
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * radius * 0.45, cy + Math.sin(a) * radius * 0.35, radius * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },

  drawCrescentSlash(ctx, cx, cy, radius, startA, endA, outerGlow, bladeColor, edgeColor = '#ffffff', thickness = 14) {
    ctx.save();
    const midA = (startA + endA) * 0.5;
    const innerShiftX = -Math.cos(midA) * (thickness * 0.55);
    const innerShiftY = -Math.sin(midA) * (thickness * 0.55);
    const innerR = Math.max(6, radius - thickness * 0.45);

    // 1. Soft Outer Elemental Smear Ribbon
    ctx.fillStyle = outerGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + thickness * 0.32, startA, endA, false);
    ctx.arc(cx + innerShiftX * 1.15, cy + innerShiftY * 1.15, Math.max(4, innerR - 3), endA, startA, true);
    ctx.closePath();
    ctx.fill();

    // 2. Vibrant Saturated Core Crescent
    ctx.fillStyle = bladeColor;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, startA, endA, false);
    ctx.arc(cx + innerShiftX, cy + innerShiftY, innerR, endA, startA, true);
    ctx.closePath();
    ctx.fill();

    // 3. Razor-Sharp Specular Leading Edge
    ctx.strokeStyle = edgeColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 0.5, startA + (endA - startA) * 0.08, endA - (endA - startA) * 0.05, false);
    ctx.stroke();
    ctx.restore();
  },

  // Multi-band cartoon-studio cel-shaded weapon smear arc (zero shadowBlur, pure flat cel bands)
  drawCelSmearArc(ctx, cx, cy, radius, startA, endA, palette, thickness = 16, ccw = false) {
    const pal = palette || HERO_SMEAR_PALETTES.steven;
    const span = endA - startA;
    const midA = (startA + endA) * 0.5;
    const innerShiftX = -Math.cos(midA) * (thickness * 0.52);
    const innerShiftY = -Math.sin(midA) * (thickness * 0.52);
    const innerR = Math.max(6, radius - thickness * 0.46);

    ctx.save();
    // Band 1: Wide outer tinted motion smear
    ctx.fillStyle = pal.outer;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + thickness * 0.36, startA, endA, ccw);
    ctx.arc(cx + innerShiftX * 1.18, cy + innerShiftY * 1.18, Math.max(4, innerR - 4), endA, startA, !ccw);
    ctx.closePath();
    ctx.fill();

    // Band 2: Saturated mid weapon color smear
    ctx.fillStyle = pal.mid;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + thickness * 0.08, startA + span * 0.05, endA, ccw);
    ctx.arc(cx + innerShiftX, cy + innerShiftY, innerR, endA, startA + span * 0.05, !ccw);
    ctx.closePath();
    ctx.fill();

    // Band 3: Crisp bright cel core band near leading edge
    ctx.fillStyle = pal.core;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, startA + span * 0.22, endA, ccw);
    ctx.arc(cx + innerShiftX * 0.35, cy + innerShiftY * 0.35, Math.max(5, radius - thickness * 0.28), endA, startA + span * 0.22, !ccw);
    ctx.closePath();
    ctx.fill();

    // Band 4: Sharp white specular leading edge + trailing streak notches
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 0.8, startA + span * 0.14, endA - span * 0.04, ccw);
    ctx.stroke();

    // Trailing speed-taper streaks inside the arc wake
    ctx.strokeStyle = pal.spark || '#ffffff';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 2; i++) {
      const a0 = startA + span * (0.10 + i * 0.16);
      const a1 = startA + span * (0.42 + i * 0.14);
      const rTrail = radius - thickness * (0.28 + i * 0.22);
      if (rTrail > 8) {
        ctx.beginPath();
        ctx.arc(cx, cy, rTrail, a0, a1, ccw);
        ctx.stroke();
      }
    }

    // Starburst glint at leading weapon tip
    const tipX = cx + Math.cos(endA) * (radius - thickness * 0.06);
    const tipY = cy + Math.sin(endA) * (radius - thickness * 0.06);
    this.drawCelStarBurst(ctx, tipX, tipY, Math.max(9, thickness * 0.68), '#ffffff', pal.spark || pal.mid, 4, endA);
    ctx.restore();
  },

  // Draws tailored multi-band cel smear arcs during active frames, finishers, and directional attacks
  drawActiveWeaponSmear(ctx, bob, palette, animP = 0.5, scaleBoost = 1.0) {
    const pal = palette || HERO_SMEAR_PALETTES.steven;
    const variant = (this.attackType === 'J' && this.attackVariant) ? this.attackVariant : 'neutral';
    const isFinisher = !!this.isFinisherSwing;
    const combo = this.attackCombo || 0;
    const strike = Math.max(0.25, this.getStrikeCurve(animP));
    const sb = scaleBoost;

    if (variant === 'up') {
      // Rising vertical crescent sweeping skyward
      this.drawCelSmearArc(ctx, 20 * sb, (-48 + bob) * sb, (50 + strike * 12) * sb, Math.PI * 0.44, -Math.PI * 0.86, pal, 18 * sb, true);
      this.drawSpeedLines(ctx, 24 * sb, (-74 + bob) * sb, 36 * sb, 16 * sb, 4, pal.spark || '#ffffff');
    } else if (variant === 'down') {
      // Low ground-skimming sweep arc
      this.drawCelSmearArc(ctx, 28 * sb, (-12 + bob) * sb, (48 + strike * 12) * sb, -Math.PI * 0.16, Math.PI * 0.42, pal, 16 * sb, false);
      this.drawSpeedLines(ctx, 18 * sb, (-10 + bob) * sb, 48 * strike * sb, 12 * sb, 4, pal.spark || pal.core);
    } else if (variant === 'air') {
      // Diagonal aerial slash
      this.drawCelSmearArc(ctx, 22 * sb, (-40 + bob) * sb, (48 + strike * 10) * sb, -Math.PI * 0.72, Math.PI * 0.52, pal, 17 * sb, false);
    } else if (variant === 'plunge') {
      // Downward spear / comet cone
      ctx.save();
      ctx.fillStyle = pal.outer;
      ctx.beginPath();
      ctx.moveTo(-22 * sb, -38 * sb); ctx.lineTo(0, 30 * sb); ctx.lineTo(22 * sb, -38 * sb);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = pal.mid;
      ctx.beginPath();
      ctx.moveTo(-14 * sb, -34 * sb); ctx.lineTo(0, 26 * sb); ctx.lineTo(14 * sb, -34 * sb);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-6 * sb, -28 * sb); ctx.lineTo(0, 22 * sb); ctx.lineTo(6 * sb, -28 * sb);
      ctx.closePath(); ctx.fill();
      this.drawCelStarBurst(ctx, 0, 22 * sb, 14 * sb, '#ffffff', pal.spark || pal.mid, 4, animP * 4);
      ctx.restore();
    } else {
      // Neutral combo smear (alternating swing arc + wide double-band finisher!)
      const reverse = (combo % 2 === 1);
      const radius = ((isFinisher ? 56 : 42 + (combo % 3) * 4) + strike * 11) * sb;
      const startA = reverse ? Math.PI * 0.48 : -Math.PI * 0.56;
      const endA = reverse ? -Math.PI * 0.54 : Math.PI * 0.44;
      this.drawCelSmearArc(ctx, (24 + strike * 10) * sb, (-42 + bob) * sb, radius, startA, endA, pal, (isFinisher ? 20 : 15) * sb, reverse);
      if (isFinisher) {
        this.drawCelSmearArc(ctx, (18 + strike * 8) * sb, (-42 + bob) * sb, radius * 0.76, -endA * 0.85, -startA * 0.85, pal, 11 * sb, !reverse);
      }
    }
  },

  // Crisp 2-tone cel rim highlight along lit front silhouette edge (zero shadowBlur)
  drawCelRimHighlight(ctx, cy = -44, rx = 20, ry = 34, rimColor = 'rgba(255,255,255,0.28)') {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.ellipse(0, cy, rx, ry, 0, -Math.PI * 0.44, Math.PI * 0.34);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, cy, rx - 1.5, ry - 1.5, 0, -Math.PI * 0.36, Math.PI * 0.24);
    ctx.stroke();
    ctx.restore();
  },

  // Perfect Parry Counter Window Golden-Cyan Flash Aura (zero shadowBlur)
  drawParryAura(ctx, bob = 0, radius = 36) {
    if (!(this.parryCounterTimer > 0)) return;
    const t = this.animTime || 0;
    const pulse = 0.5 + 0.5 * Math.sin(t * 22);
    ctx.save();
    ctx.fillStyle = `rgba(250, 204, 21, ${0.14 + pulse * 0.12})`;
    ctx.beginPath();
    ctx.arc(0, -40 + bob, radius + pulse * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, -40 + bob, radius + pulse * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, -40 + bob, radius * 0.82, t * 4, t * 4 + Math.PI * 1.4);
    ctx.stroke();
    this.drawCelStarBurst(ctx, radius * 0.72, -62 + bob, 8 + pulse * 3, '#ffffff', '#fde047', 4, t * 5);
    ctx.restore();
  },

  // Downward meteor dive energy streak behind plunging characters
  drawPlungeStreak(ctx, bob = 0, color = '#f59e0b') {
    if (!(this.isAttacking && (this.attackVariant === 'plunge' || this.isPlunging))) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.0;
    ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      const sx = i * 9;
      ctx.beginPath();
      ctx.moveTo(sx, -20 + bob);
      ctx.lineTo(sx * 0.7, -86 - (Math.abs(i) % 2) * 14 + bob);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -14 + bob);
    ctx.lineTo(0, -92 + bob);
    ctx.stroke();
    ctx.restore();
  },

  // Subtle vertical downward wind-streak lines flanking the hero during fast-fall / rapid descent (zero shadowBlur)
  drawFastFallStreaks(ctx, drawH = 120, color = '#bae6fd') {
    const vy = this.vy || 0;
    const intensity = this.isFastFalling ? 1 : Math.min(1, Math.max(0, (vy - 260) / 360));
    if (intensity <= 0.05) return;
    const t = this.animTime || 0;
    const sideX = drawH * 0.28;
    const topY = -drawH * 0.96;
    const botY = -drawH * 0.14;
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const side = (i % 2 === 0) ? -1 : 1;
      const lane = Math.floor(i / 2);
      const x = side * (sideX + lane * 11);
      const phase = ((t * (this.isFastFalling ? 11 : 7.5) + i * 0.37) % 1);
      const yStart = botY - phase * (botY - topY) * 0.55;
      const len = (24 + lane * 10) * (0.65 + 0.35 * intensity);
      ctx.globalAlpha = (0.34 + 0.28 * intensity) * (1 - Math.abs(phase - 0.5));
      ctx.strokeStyle = (lane === 0) ? '#ffffff' : color;
      ctx.lineWidth = (lane === 0) ? 1.8 : 2.2;
      ctx.beginPath();
      ctx.moveTo(x, yStart);
      ctx.lineTo(x, yStart - len);
      ctx.stroke();
    }
    ctx.restore();
  },

  drawSpeedLines(ctx, xStart, yCenter, length, spreadY, count, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const frac = count > 1 ? (i / (count - 1)) - 0.5 : 0;
      const ly = yCenter + frac * spreadY;
      const offset = (i % 2 === 0) ? 0 : 8;
      ctx.moveTo(xStart + offset, ly);
      ctx.lineTo(xStart + length + offset * 0.5, ly);
    }
    ctx.stroke();
    ctx.restore();
  },

  // Organic tapered cel-shaded cartoon limb (smooth outward rounded caps, zero bow-tie joint glitches!)
  drawCelTaperedLimb(ctx, x1, y1, x2, y2, r1, r2, fillCol, shadowCol = null, shadowSide = 1) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 0.01) return;
    const nx = -dy / len;
    const ny = dx / len;
    const aPlus = Math.atan2(ny, nx);
    const aMinus = Math.atan2(-ny, -nx);

    ctx.save();
    const traceLimb = () => {
      ctx.beginPath();
      ctx.moveTo(x1 + nx * r1, y1 + ny * r1);
      ctx.quadraticCurveTo((x1 + x2) * 0.5 + nx * (r1 + r2) * 0.52, (y1 + y2) * 0.5 + ny * (r1 + r2) * 0.52, x2 + nx * r2, y2 + ny * r2);
      ctx.arc(x2, y2, r2, aPlus, aMinus, true);
      ctx.quadraticCurveTo((x1 + x2) * 0.5 - nx * (r1 + r2) * 0.52, (y1 + y2) * 0.5 - ny * (r1 + r2) * 0.52, x1 - nx * r1, y1 - ny * r1);
      ctx.arc(x1, y1, r1, aMinus, aPlus, true);
      ctx.closePath();
    };

    traceLimb();
    ctx.fillStyle = fillCol;
    ctx.fill();

    // Crisp cel-shaded shadow band clipped cleanly inside the limb
    if (shadowCol) {
      ctx.save();
      traceLimb();
      ctx.clip();
      const s = shadowSide >= 0 ? -1 : 1;
      ctx.fillStyle = shadowCol;
      ctx.beginPath();
      ctx.moveTo(x1 + nx * s * r1 * 0.2, y1 + ny * s * r1 * 0.2);
      ctx.lineTo(x2 + nx * s * r2 * 0.2, y2 + ny * s * r2 * 0.2);
      ctx.lineTo(x2 + nx * s * (r2 + 4), y2 + ny * s * (r2 + 4));
      ctx.lineTo(x1 + nx * s * (r1 + 4), y1 + ny * s * (r1 + 4));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Lit specular highlight sliver + clean warm cartoon ink outline
    const lit = shadowSide >= 0 ? 1 : -1;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 1.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1 + nx * lit * r1 * 0.58, y1 + ny * lit * r1 * 0.58);
    ctx.lineTo(x2 + nx * lit * r2 * 0.58, y2 + ny * lit * r2 * 0.58);
    ctx.stroke();

    traceLimb();
    ctx.strokeStyle = 'rgba(26, 14, 44, 0.72)';
    ctx.lineWidth = 1.35;
    ctx.stroke();
    ctx.restore();
  },

  // Stylized cel-inked comic mitten/fist hand
  drawCelHandMitten(ctx, x, y, r, fillCol, angle = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = fillCol;
    ctx.strokeStyle = 'rgba(22, 12, 40, 0.75)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(r * 0.12, 0, r * 1.15, r * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Stylized tucked thumb silhouette
    ctx.beginPath();
    ctx.ellipse(-r * 0.1, -r * 0.65, r * 0.58, r * 0.42, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.beginPath();
    ctx.ellipse(r * 0.25, -r * 0.35, r * 0.45, r * 0.25, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },

  // Stylish cel-inked vector boot / sneaker / flat with arched toe, cuff & specular gleam
  drawCelBoot(ctx, footX, footY, toeLen = 11, ankleH = 9, bootCol = '#27272a', soleCol = '#f8fafc', cuffCol = null) {
    ctx.save();
    ctx.translate(footX, footY);
    // Optional upper cuff band
    if (cuffCol) {
      ctx.fillStyle = cuffCol;
      ctx.beginPath();
      ctx.roundRect(-toeLen * 0.46, -ankleH - 3.5, toeLen * 0.86, 5.2, 2.6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(22, 12, 40, 0.72)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    // Arched upper boot silhouette
    ctx.fillStyle = bootCol;
    ctx.beginPath();
    ctx.moveTo(-toeLen * 0.42, -ankleH);
    ctx.lineTo(toeLen * 0.32, -ankleH * 0.92);
    ctx.quadraticCurveTo(toeLen * 0.65, -ankleH * 0.45, toeLen * 0.98, -2.5);
    ctx.quadraticCurveTo(toeLen * 1.04, 1.5, toeLen * 0.72, 2.2);
    ctx.lineTo(-toeLen * 0.46, 2.2);
    ctx.quadraticCurveTo(-toeLen * 0.55, -ankleH * 0.4, -toeLen * 0.42, -ankleH);
    ctx.closePath();
    ctx.fill();

    // Hard-edged heel shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    ctx.moveTo(-toeLen * 0.42, -ankleH);
    ctx.lineTo(-toeLen * 0.08, -ankleH * 0.85);
    ctx.lineTo(-toeLen * 0.12, 2.2);
    ctx.lineTo(-toeLen * 0.46, 2.2);
    ctx.closePath();
    ctx.fill();

    // Toe specular highlight + crisp ink outline
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.beginPath();
    ctx.ellipse(toeLen * 0.42, -ankleH * 0.32, toeLen * 0.26, 1.6, 0.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(22, 12, 40, 0.78)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-toeLen * 0.42, -ankleH);
    ctx.lineTo(toeLen * 0.32, -ankleH * 0.92);
    ctx.quadraticCurveTo(toeLen * 0.65, -ankleH * 0.45, toeLen * 0.98, -2.5);
    ctx.quadraticCurveTo(toeLen * 1.04, 1.5, toeLen * 0.72, 2.2);
    ctx.lineTo(-toeLen * 0.46, 2.2);
    ctx.quadraticCurveTo(-toeLen * 0.55, -ankleH * 0.4, -toeLen * 0.42, -ankleH);
    ctx.closePath();
    ctx.stroke();

    // Sole / toe rubber wedge
    if (soleCol) {
      ctx.fillStyle = soleCol;
      ctx.beginPath();
      ctx.moveTo(-toeLen * 0.46, 0.2);
      ctx.lineTo(toeLen * 0.92, 0.0);
      ctx.quadraticCurveTo(toeLen * 0.98, 2.4, toeLen * 0.70, 2.6);
      ctx.lineTo(-toeLen * 0.44, 2.6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  },

  // Sculpted lineless cel-shaded face with chin shadow, geometric nose, expressive sclera+iris+catchlight eyes, and dynamic mouth
  drawCelFace(ctx, cfg) {
    const {
      cx = 0, cy = -58, rx = 12, ry = 13,
      skin = '#f5cbb7', shadow = '#dfb099',
      eyeY = -59, eyeXBack = -1.5, eyeXFront = 6.2, eyeW = 2.6, eyeH = 3.2,
      irisCol = '#18181b', scleraCol = '#ffffff', browCol = '#18181b',
      noseStyle = 'button', noseX = 3.8, noseY = -56,
      mouthY = -51.5, mouthStyle = 'auto',
      extraEyes = null, hideDefaultEyes = false,
      gemForehead = null
    } = cfg;

    const nowT = (typeof performance !== 'undefined' && performance.now) ? performance.now() / 1000 : Date.now() / 1000;
    const isBlinking = Math.sin(nowT * 2.3 + rx * 1.7) > 0.97;
    const mood = this.getFaceMood();
    const combatExpr = (mood === 'fierce' || mood === 'hurt' || mood === 'guard');

    ctx.save();
    // 1. Sculpted head silhouette (rounded cranium + tapered jaw/chin toward facing)
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.88, cy - ry * 0.35);
    ctx.bezierCurveTo(-rx * 1.02, cy - ry * 1.15, rx * 0.95, cy - ry * 1.15, rx * 0.96, cy - ry * 0.25);
    ctx.bezierCurveTo(rx * 1.05, cy + ry * 0.48, rx * 0.62, cy + ry * 0.98, rx * 0.14, cy + ry);
    ctx.bezierCurveTo(-rx * 0.48, cy + ry * 0.98, -rx * 0.96, cy + ry * 0.48, -rx * 0.88, cy - ry * 0.35);
    ctx.closePath();
    ctx.fill();

    // 2. Hard-edged cel shadow along back cheek & under jaw
    ctx.fillStyle = shadow;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.84, cy - ry * 0.15);
    ctx.quadraticCurveTo(-rx * 0.46, cy + ry * 0.68, rx * 0.34, cy + ry * 0.92);
    ctx.quadraticCurveTo(-rx * 0.48, cy + ry * 1.04, -rx * 0.90, cy + ry * 0.38);
    ctx.closePath();
    ctx.fill();

    // 2b. Crisp cel-shaded specular rim highlight along front temple/cheek + soft anime blush + ink outline
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(rx * 0.58, cy - ry * 0.72);
    ctx.quadraticCurveTo(rx * 0.94, cy - ry * 0.18, rx * 0.76, cy + ry * 0.42);
    ctx.stroke();

    ctx.fillStyle = 'rgba(244, 114, 182, 0.20)';
    ctx.beginPath();
    ctx.ellipse(eyeXFront + 0.6, eyeY + eyeH * 1.45, Math.max(1.8, eyeW * 0.9), Math.max(1.1, eyeH * 0.42), 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(24, 14, 42, 0.78)';
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.88, cy - ry * 0.35);
    ctx.bezierCurveTo(-rx * 1.02, cy - ry * 1.15, rx * 0.95, cy - ry * 1.15, rx * 0.96, cy - ry * 0.25);
    ctx.bezierCurveTo(rx * 1.05, cy + ry * 0.48, rx * 0.62, cy + ry * 0.98, rx * 0.14, cy + ry);
    ctx.bezierCurveTo(-rx * 0.48, cy + ry * 0.98, -rx * 0.96, cy + ry * 0.48, -rx * 0.88, cy - ry * 0.35);
    ctx.closePath();
    ctx.stroke();

    // 3. Forehead Gem if any (Pearl / Peridot / Opal / Rainbow 2.0 / Sardonyx / White)
    if (gemForehead) {
      ctx.fillStyle = gemForehead.col || '#f8fafc';
      ctx.beginPath();
      if (gemForehead.shape === 'oval') {
        ctx.ellipse(gemForehead.x || 1.5, gemForehead.y || (cy - ry * 0.62), gemForehead.w || 3.4, gemForehead.h || 4.2, 0.08, 0, Math.PI * 2);
      } else {
        const gx = gemForehead.x || 1.5;
        const gy = gemForehead.y || (cy - ry * 0.6);
        const r = gemForehead.r || 4.2;
        ctx.moveTo(gx, gy - r * 1.1);
        ctx.lineTo(gx + r * 0.95, gy + r * 0.65);
        ctx.lineTo(gx - r * 0.95, gy + r * 0.65);
        ctx.closePath();
      }
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.beginPath();
      ctx.arc((gemForehead.x || 1.5) - 0.8, (gemForehead.y || (cy - ry * 0.6)) - 1.2, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Helper for drawing a single expressive cel eye
    const drawSingleEye = (ex, ey, ew, eh, iris, browTilt = 0) => {
      if (mood === 'hurt') {
        // Wincing squeezed-shut >< cartoon eye + tense brow
        ctx.strokeStyle = browCol;
        ctx.lineWidth = 1.75;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ex - ew * 0.85, ey - eh * 0.45);
        ctx.lineTo(ex + ew * 0.45, ey);
        ctx.lineTo(ex - ew * 0.85, ey + eh * 0.45);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(ex - ew * 0.95, ey - eh * 1.15);
        ctx.lineTo(ex + ew * 0.95, ey - eh * 1.45);
        ctx.stroke();
        return;
      }
      if (isBlinking && !combatExpr) {
        ctx.strokeStyle = browCol;
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ex - ew * 0.85, ey);
        ctx.quadraticCurveTo(ex, ey + 1.4, ex + ew * 0.85, ey);
        ctx.stroke();
        return;
      }
      // White sclera + crisp upper lash line
      ctx.fillStyle = scleraCol;
      ctx.beginPath();
      ctx.ellipse(ex, ey, ew * 1.20, eh * 1.08, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(24, 14, 42, 0.72)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(ex, ey, ew * 1.12, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();

      // Expressive iris/pupil shifted slightly toward facing (+x)
      const isStarPupil = !!(this.isPinkOverdrive || this.isFusion);
      ctx.fillStyle = isStarPupil ? '#f472b6' : iris;
      ctx.beginPath();
      ctx.ellipse(ex + ew * 0.24, ey + 0.1, ew * 0.68, eh * 0.76, 0, 0, Math.PI * 2);
      ctx.fill();
      // Deep inner pupil core
      ctx.fillStyle = '#0f071c';
      ctx.beginPath();
      ctx.ellipse(ex + ew * 0.28, ey + 0.15, ew * 0.36, eh * 0.44, 0, 0, Math.PI * 2);
      ctx.fill();
      // Dual specular catchlights (separate paths — zero white connector line!)
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex + ew * 0.44, ey - eh * 0.32, Math.max(0.9, ew * 0.34), 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex - ew * 0.05, ey + eh * 0.28, Math.max(0.45, ew * 0.16), 0, Math.PI * 2);
      ctx.fill();
      // Expressive cel eyebrow driven by getFaceMood()
      ctx.strokeStyle = browCol;
      ctx.lineWidth = mood === 'fierce' ? 1.8 : 1.55;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const moodTilt = mood === 'fierce' ? 0.32 : (mood === 'guard' ? 0.18 : (mood === 'happy' ? -0.18 : -0.06));
      const ang = moodTilt + browTilt;
      ctx.moveTo(ex - ew * 0.95, ey - eh * 1.25 - Math.sin(ang) * 1.6);
      ctx.lineTo(ex + ew * 0.95, ey - eh * 1.25 + Math.sin(ang) * 1.6);
      ctx.stroke();
    };

    if (!hideDefaultEyes) {
      drawSingleEye(eyeXBack, eyeY, eyeW * 0.92, eyeH, irisCol, -0.05);
      drawSingleEye(eyeXFront, eyeY, eyeW, eyeH, irisCol, 0.05);
    }
    if (extraEyes && Array.isArray(extraEyes)) {
      for (const ee of extraEyes) {
        drawSingleEye(ee.x, ee.y, ee.w || eyeW * 0.85, ee.h || eyeH * 0.85, ee.iris || irisCol, ee.browTilt || 0);
      }
    }

    // 5. Stylized Geometric Nose
    if (noseStyle === 'pointed') {
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.moveTo(rx * 0.72, noseY - 2.6);
      ctx.lineTo(rx * 1.38, noseY + 0.2);
      ctx.lineTo(rx * 0.76, noseY + 2.2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = shadow;
      ctx.beginPath();
      ctx.moveTo(rx * 0.76, noseY + 0.2);
      ctx.lineTo(rx * 1.34, noseY + 0.2);
      ctx.lineTo(rx * 0.76, noseY + 2.2);
      ctx.closePath();
      ctx.fill();
    } else if (noseStyle === 'bridge') {
      ctx.fillStyle = shadow;
      ctx.beginPath();
      ctx.moveTo(noseX - 0.5, noseY - 2.4);
      ctx.lineTo(noseX + 2.6, noseY + 0.8);
      ctx.lineTo(noseX - 0.4, noseY + 2.0);
      ctx.closePath();
      ctx.fill();
    } else if (noseStyle === 'broad') {
      ctx.fillStyle = shadow;
      ctx.beginPath();
      ctx.ellipse(noseX + 0.4, noseY + 0.4, 2.5, 1.8, 0.1, 0, Math.PI * 2);
      ctx.fill();
    } else if (noseStyle !== 'none') {
      // Classic SU rounded button nose
      ctx.fillStyle = shadow;
      ctx.beginPath();
      ctx.ellipse(noseX, noseY + 0.5, 1.85, 1.35, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.ellipse(noseX - 0.3, noseY, 1.5, 1.1, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Expressive Mouth (hurt grimace, battle grit, guard line, open D-grin, or smirk)
    let mMode = mouthStyle === 'auto' ? (mood === 'fierce' ? 'battle' : 'grin') : mouthStyle;
    if (mood === 'hurt') mMode = 'hurt';
    else if (mood === 'fierce' && mouthStyle !== 'smirk') mMode = 'battle';
    else if (mood === 'guard') mMode = 'guard';
    const mx = Math.max(0.5, noseX - 0.8);
    if (mMode === 'hurt') {
      ctx.strokeStyle = '#6b2737';
      ctx.lineWidth = 1.65;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mx - 3.4, mouthY + 1.0);
      ctx.quadraticCurveTo(mx - 1.2, mouthY - 1.2, mx + 0.6, mouthY + 0.6);
      ctx.quadraticCurveTo(mx + 2.2, mouthY - 1.0, mx + 3.6, mouthY + 1.0);
      ctx.stroke();
    } else if (mMode === 'guard') {
      ctx.strokeStyle = '#4c1d24';
      ctx.lineWidth = 1.65;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mx - 3.0, mouthY + 0.3);
      ctx.lineTo(mx + 3.2, mouthY - 0.2);
      ctx.stroke();
    } else if (mMode === 'battle') {
      // Wide determined shout/grin showing teeth
      ctx.fillStyle = '#881337';
      ctx.beginPath();
      ctx.roundRect(mx - 3.6, mouthY - 1.4, 7.2, 4.0, 1.8);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(mx - 3.0, mouthY - 1.1, 6.0, 1.4, 0.6);
      ctx.fill();
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.ellipse(mx + 0.4, mouthY + 1.5, 2.0, 1.0, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (mMode === 'grin') {
      // Happy SU open D-grin with tongue
      ctx.fillStyle = '#881337';
      ctx.beginPath();
      ctx.arc(mx, mouthY - 0.6, 3.8, 0, Math.PI, false);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(mx - 3.1, mouthY - 0.6, 6.2, 1.1);
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.ellipse(mx, mouthY + 1.8, 2.0, 1.0, 0, 0, Math.PI);
      ctx.fill();
    } else {
      // Confident curved smirk
      ctx.strokeStyle = '#6b2737';
      ctx.lineWidth = 1.55;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(mx, mouthY - 0.8, 3.3, 0.15, Math.PI * 0.72);
      ctx.stroke();
    }
    ctx.restore();
  },

  // Shared mood reaction overlay helpers for custom-drawn hero faces
  drawHeroHurtMouth(ctx, mx, my, col = '#3b0714', w = 5.5) {
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mx - w, my + 1.2);
    ctx.quadraticCurveTo(mx - w * 0.35, my - 1.8, mx, my + 0.6);
    ctx.quadraticCurveTo(mx + w * 0.35, my - 1.6, mx + w, my + 1.2);
    ctx.stroke();
    ctx.restore();
  },

  drawHeroHurtEye(ctx, ex, ey, r = 3.2, col = '#18181b', dir = 1) {
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ex - dir * r, ey - r * 0.7);
    ctx.lineTo(ex + dir * r * 0.6, ey);
    ctx.lineTo(ex - dir * r, ey + r * 0.7);
    ctx.stroke();
    ctx.restore();
  },

  drawHeroSilhouette(ctx, charId, fill, stroke) {
    ctx.save();
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.6;

    if (charId === 'steven') {
      ctx.beginPath();
      ctx.ellipse(0, -32, 18, 22, 0, 0, Math.PI * 2);
      ctx.ellipse(0, -56, 14, 13, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      for (let a = 0; a < 6; a++) {
        const ang = -Math.PI * 0.9 + a * 0.36;
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * 14, -58 + Math.sin(ang) * 12, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath(); ctx.ellipse(-14, -34, 6, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (charId === 'garnet') {
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-14, -84, 28, 22, 5); else ctx.rect(-14, -84, 28, 22);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, -44, 16, 26, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.rect(12, -52, 16, 16); ctx.rect(-28, -48, 16, 16); ctx.fill(); ctx.stroke();
    } else if (charId === 'amethyst') {
      ctx.beginPath();
      ctx.ellipse(0, -32, 16, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(2, -52, 13, 13, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-4, -64); ctx.quadraticCurveTo(-28, -44, -24, -18); ctx.lineTo(-12, -24);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (charId === 'pearl') {
      ctx.beginPath();
      ctx.ellipse(0, -38, 11, 24, 0, 0, Math.PI * 2);
      ctx.ellipse(2, -66, 9, 11, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(2, -74); ctx.lineTo(-22, -66); ctx.lineTo(-4, -56); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(8, -38); ctx.lineTo(44, -38); ctx.stroke();
    } else if (charId === 'bismuth') {
      ctx.beginPath();
      ctx.ellipse(0, -42, 22, 26, 0, 0, Math.PI * 2);
      ctx.ellipse(0, -74, 15, 13, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-15, -62, 6, 14, 0.2, 0, Math.PI * 2);
      ctx.ellipse(15, -62, 6, 14, -0.2, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else if (charId === 'peridot') {
      ctx.beginPath();
      ctx.ellipse(0, -34, 12, 21, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -96); ctx.lineTo(25, -58); ctx.lineTo(-25, -58); ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (charId === 'lapis') {
      ctx.beginPath();
      ctx.moveTo(-8, -46); ctx.lineTo(8, -46); ctx.lineTo(16, -12); ctx.lineTo(-16, -12); ctx.closePath();
      ctx.ellipse(0, -68, 11, 12, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-6, -54); ctx.quadraticCurveTo(-36, -84, -40, -44); ctx.quadraticCurveTo(-24, -40, -6, -46);
      ctx.moveTo(6, -54); ctx.quadraticCurveTo(36, -84, 40, -44); ctx.quadraticCurveTo(24, -40, 6, -46);
      ctx.fill(); ctx.stroke();
    } else if (charId === 'rose') {
      ctx.beginPath();
      ctx.moveTo(-14, -48); ctx.lineTo(14, -48); ctx.lineTo(28, 0); ctx.lineTo(-28, 0); ctx.closePath();
      ctx.ellipse(0, -70, 14, 15, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-20, -46, 12, 28, 0.15, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else if (charId === 'connie') {
      ctx.beginPath();
      ctx.ellipse(0, -32, 13, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(2, -56, 11, 12, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -64); ctx.quadraticCurveTo(-20, -52, -16, -38); ctx.lineTo(-8, -42);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10, -34); ctx.lineTo(42, -34); ctx.stroke();
    } else if (charId === 'jasper') {
      ctx.beginPath();
      ctx.ellipse(0, -44, 22, 30, 0, 0, Math.PI * 2);
      ctx.ellipse(2, -78, 14, 15, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(4, -92); ctx.quadraticCurveTo(-36, -64, -28, -22); ctx.lineTo(-14, -36);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.ellipse(0, -34, 15, 24, 0, 0, Math.PI * 2);
      ctx.ellipse(0, -56, 12, 12, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  },

  drawFusionSilhouette(ctx, fid, fill, stroke) {
    ctx.save();
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.6;
    if (fid === 'sunstone') {
      ctx.beginPath();
      ctx.ellipse(0, -44, 20, 25, 0, 0, Math.PI * 2);
      ctx.arc(0, -80, 20, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else if (fid === 'sugilite' || fid === 'malachite') {
      ctx.beginPath();
      ctx.ellipse(0, -48, 25, 34, 0, 0, Math.PI * 2);
      ctx.ellipse(0, -86, 16, 15, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      if (fid === 'malachite') {
        ctx.beginPath();
        ctx.moveTo(-10, -58); ctx.quadraticCurveTo(-48, -94, -48, -46); ctx.closePath();
        ctx.moveTo(10, -58); ctx.quadraticCurveTo(48, -94, 48, -46); ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
    } else if (fid === 'opal' || fid === 'sardonyx') {
      ctx.beginPath();
      ctx.ellipse(0, -48, 15, 32, 0, 0, Math.PI * 2);
      ctx.ellipse(0, -84, 12, 13, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.ellipse(0, -46, 18, 28, 0, 0, Math.PI * 2);
      ctx.ellipse(0, -76, 13, 13, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

});
