// StevenUniverseGame — Cel-Anime Projectile Helpers & drawProjectile Renderer
Object.assign(StevenUniverseGame.prototype, {
  // Zero-alloc Cel-Anime Projectile Helpers (no per-frame gradients or shadowBlur)
  _addCelStarSubpath(ctx, x, y, pts, outerR, innerR) {
    if (pts === 4) {
      const d = innerR * 0.70710678;
      ctx.moveTo(x, y - outerR);
      ctx.lineTo(x + d, y - d);
      ctx.lineTo(x + outerR, y);
      ctx.lineTo(x + d, y + d);
      ctx.lineTo(x, y + outerR);
      ctx.lineTo(x - d, y + d);
      ctx.lineTo(x - outerR, y);
      ctx.lineTo(x - d, y - d);
      ctx.closePath();
      return;
    }
    const total = pts * 2;
    for (let i = 0; i < total; i++) {
      const a = (i * Math.PI) / pts - Math.PI / 2;
      const r = (i % 2 === 0) ? outerR : innerR;
      if (i === 0) ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      else ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.closePath();
  },

  _drawCelStar(ctx, x, y, pts, outerR, innerR) {
    ctx.beginPath();
    this._addCelStarSubpath(ctx, x, y, pts, outerR, innerR);
    ctx.fill();
  },

  _drawCelCrescent(ctx, rad, outerCol, midCol, coreCol = '#ffffff') {
    const glow = !this.fastPerfMode;
    if (glow) {
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = outerCol;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 1.15, -Math.PI * 0.48, Math.PI * 0.48);
      ctx.arc(-rad * 0.34, 0, rad * 0.86, Math.PI * 0.42, -Math.PI * 0.42, true);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = midCol;
    ctx.strokeStyle = '#151026';
    ctx.lineWidth = Math.max(2.6, rad * 0.07);
    ctx.beginPath();
    ctx.arc(0, 0, rad, -Math.PI * 0.46, Math.PI * 0.46);
    ctx.arc(-rad * 0.36, 0, rad * 0.78, Math.PI * 0.40, -Math.PI * 0.40, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = coreCol;
    ctx.beginPath();
    ctx.arc(rad * 0.08, 0, rad * 0.86, -Math.PI * 0.34, Math.PI * 0.34);
    ctx.arc(-rad * 0.16, 0, rad * 0.74, Math.PI * 0.30, -Math.PI * 0.30, true);
    ctx.closePath();
    ctx.fill();
  },

  drawProjectile(p) {
    // Viewport-cull off-screen projectiles cleanly BEFORE ctx.save()
    const z = Math.max(0.84, Math.min(1.25, this.cameraZoom || 1.0));
    const cw = this.logicalWidth || (this.canvas ? this.canvas.width : 1280);
    const visW = cw / z;
    const focusX = (typeof this.camFocusX === 'number' && !isNaN(this.camFocusX))
      ? this.camFocusX
      : ((this.cameraX || 0) + cw * 0.5);
    const camLeft = Math.max(0, Math.min(Math.max(0, (this.stageWidth || 2600) - visW), focusX - visW * 0.5));
    const cullPad = Math.max(240, (p.width || 0) * 0.65, (p.radius || 0) * 2.5);
    if (p.x < camLeft - cullPad || p.x > camLeft + visW + cullPad) return;

    const ctx = this.ctx;
    const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    const glow = !this.fastPerfMode;
    ctx.save();
    if (p.type === 'fusionRoseSwordWave' || p.type === 'hyperRoseSwordWave') {
      // Stevonnie: Colossal Layered Rose-Gold Crescent Sword Wave + Petals & Star Core!
      const isHyper = (p.type === 'hyperRoseSwordWave');
      const rad = isHyper ? Math.max(95, (p.height || 180) * 0.56) : Math.max(76, (p.height || 150) * 0.52);
      ctx.translate(p.x, p.y);
      ctx.scale((p.vx < 0 || p.facing < 0) ? -1 : 1, 1);
      this._drawCelCrescent(ctx, rad, '#f43f5e', '#ec4899', '#ffffff');
      // Secondary trailing rose-gold echo arc
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = isHyper ? 4 : 2.6;
      ctx.beginPath();
      ctx.arc(-rad * 0.24, 0, rad * 0.72, -Math.PI * 0.36, Math.PI * 0.36);
      ctx.stroke();
      // Trailing fluttering rose petals (batched into 1 path!)
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      for (let k = -2; k <= 2; k++) {
        const px = -rad * 0.32 - Math.abs(k) * 10;
        const py = k * (rad * 0.26);
        const rotK = k * 0.45;
        ctx.moveTo(px + Math.cos(rotK) * 7, py + Math.sin(rotK) * 7);
        ctx.ellipse(px, py, 7, 3.2, rotK, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      this._drawCelStar(ctx, rad * 0.72, 0, 4, isHyper ? 20 : 13, isHyper ? 6 : 4);
    } else if (p.type === 'fusionHoverDropkick') {
      // Stevonnie: Spinning Rose-Shield Hover Dropkick Disc + Slipstream Cone!
      const r = p.radius || 32;
      ctx.translate(p.x, p.y);
      const dir = (p.vx < 0 ? -1 : 1);
      ctx.scale(dir, 1);
      // Aerodynamic dropkick wake
      ctx.fillStyle = 'rgba(244, 114, 182, 0.34)';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.85);
      ctx.lineTo(-r * 2.3, 0);
      ctx.lineTo(0, r * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.rotate(now / 36);
      ctx.fillStyle = 'rgba(244, 114, 182, 0.92)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.64, 0, Math.PI * 1.45);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      this._drawCelStar(ctx, 0, 0, 5, r * 0.44, r * 0.2);
    } else if (p.type === 'fusionYoYo' || p.type === 'comboYoYoStar') {
      // Smoky Quartz: String-Tethered Spinning Star Yo-Yos with Motion Speed Rings!
      if (typeof p.originX === 'number' && typeof p.originY === 'number') {
        ctx.strokeStyle = 'rgba(233, 213, 255, 0.88)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(p.originX, p.originY);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
      const r = p.radius || 30;
      ctx.translate(p.x, p.y);
      const rot = now / 36;
      if (glow) {
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.55)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.24, rot, rot + Math.PI * 1.35);
        ctx.stroke();
      }
      ctx.rotate(rot);
      ctx.fillStyle = '#9333ea';
      ctx.strokeStyle = '#f3e8ff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#a855f7';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      this._drawCelStar(ctx, 0, 0, 5, r * 0.56, r * 0.25);
    } else if (p.type === 'fusionCyclone' || p.type === 'hyperYoYoCyclone' || p.type === 'comboWhipCyclone') {
      // Smoky Quartz / Amethyst: Towering Cel Funnel Cyclone + Swirling Wind Ribbons & Orbiting Yo-Yos!
      const isHyper = (p.type === 'hyperYoYoCyclone');
      const w = p.width || (isHyper ? 260 : 170);
      const h = p.height || (isHyper ? 190 : 140);
      ctx.translate(p.x, p.y);
      const t = now / 42;
      // Layered tapered tornado body (no gradients)
      ctx.fillStyle = 'rgba(126, 34, 206, 0.34)';
      ctx.beginPath();
      ctx.moveTo(-w * 0.48, -h * 0.45);
      ctx.lineTo(w * 0.48, -h * 0.45);
      ctx.lineTo(w * 0.16, h * 0.48);
      ctx.lineTo(-w * 0.16, h * 0.48);
      ctx.closePath();
      ctx.fill();
      // Spiraling wind bands from base to top (batched by color: 2 strokes instead of 5!)
      ctx.lineWidth = isHyper ? 4.5 : 3.4;
      for (let pass = 0; pass < 2; pass++) {
        ctx.strokeStyle = (pass === 0) ? '#e9d5ff' : '#c084fc';
        ctx.beginPath();
        for (let i = pass; i < 5; i += 2) {
          const frac = i / 4;
          const ry = (h * 0.42) - frac * (h * 0.84);
          const rx = w * (0.16 + frac * 0.36);
          const wobble = Math.sin(t + i * 1.4) * 9;
          ctx.moveTo(wobble + rx, ry);
          ctx.ellipse(wobble, ry, rx, rx * 0.26, 0, 0, Math.PI * 2);
        }
        ctx.stroke();
      }
      // Twin orbiting star yo-yos spinning around the funnel (batched!)
      const yr = isHyper ? 15 : 10;
      const ox0 = Math.cos(t * 1.2) * w * 0.42, oy0 = Math.sin(t * 1.2) * h * 0.22;
      const ox1 = -ox0, oy1 = -oy0;
      ctx.fillStyle = '#a855f7';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ox0, oy0, yr, 0, Math.PI * 2);
      ctx.moveTo(ox1 + yr, oy1);
      ctx.arc(ox1, oy1, yr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      this._addCelStarSubpath(ctx, ox0, oy0, 5, isHyper ? 9 : 6, isHyper ? 4 : 2.5);
      this._addCelStarSubpath(ctx, ox1, oy1, 5, isHyper ? 9 : 6, isHyper ? 4 : 2.5);
      ctx.fill();
    } else if (p.type === 'fusionParasolRocket') {
      // Rainbow Quartz 2.0: Stylized Umbrella Rocket + Pastel Booster Flame & Star Dust!
      const r = p.radius || 30;
      ctx.translate(p.x, p.y);
      ctx.scale(p.vx < 0 ? -1 : 1, 1);
      // Rainbow rocket exhaust cone
      ctx.fillStyle = 'rgba(244, 114, 182, 0.55)';
      ctx.beginPath();
      ctx.moveTo(-r * 0.3, -r * 0.55);
      ctx.lineTo(-r * 2.4, 0);
      ctx.lineTo(-r * 0.3, r * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(-r * 0.3, -r * 0.28);
      ctx.lineTo(-r * 1.6, 0);
      ctx.lineTo(-r * 0.3, r * 0.28);
      ctx.closePath();
      ctx.fill();
      // Umbrella handle & tip spear
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.9, 0);
      ctx.lineTo(r * 1.25, 0);
      ctx.stroke();
      // Multi-ribbed sky-blue & pastel-pink parasol dome
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, r, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.94, -Math.PI * 0.22, Math.PI * 0.22);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fde047';
      this._drawCelStar(ctx, r * 1.25, 0, 4, 9, 3.5);
    } else if (p.type === 'ultStevenDome') {
      // Steven: SU Future Hexagonal Pink Diamond Barrier Dome (Multi-layered Cel Crystal + Starlight Glints)
      const prog = 1 - Math.max(0, Math.min(1, (p.life || 0.5) / (p.maxLife || 0.95)));
      const rad = (p.radius || 175) * (0.42 + prog * 0.68);
      const rot = prog * 0.35;
      const pulse = 0.8 + Math.sin(now / 55) * 0.2;
      ctx.translate(p.x, p.y);
      ctx.globalAlpha = Math.max(0.28, 1 - prog * 0.52);
      if (glow) {
        ctx.fillStyle = 'rgba(255, 77, 158, 0.16)';
        ctx.beginPath();
        ctx.arc(0, 0, rad * 1.12, 0, Math.PI * 2);
        ctx.fill();
      }
      // Outer Pink Diamond hexagon with crisp dark-ink cel border
      ctx.fillStyle = 'rgba(255, 77, 158, 0.24)';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 5;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + rot;
        const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#ff7ab8';
      ctx.lineWidth = 2.8;
      ctx.stroke();
      // Counter-rotated inner geometric crystal facet hexagon & diamond spokes
      ctx.strokeStyle = '#fbcfe8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - rot * 1.2 + Math.PI / 6;
        const px = Math.cos(a) * rad * 0.74, py = Math.sin(a) * rad * 0.74;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 240, 247, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + rot;
        ctx.moveTo(Math.cos(a) * rad * 0.44, Math.sin(a) * rad * 0.44);
        ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.stroke();
      // Inner Rose-Diamond ring & bright energy core
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.strokeStyle = '#fff0f7';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.44, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      this._drawCelStar(ctx, 0, 0, 5, rad * 0.24, rad * 0.10);
      // Inner white star + animated starlight glints on alternating hexagon vertices (batched into 1 path!)
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      this._addCelStarSubpath(ctx, 0, 0, 5, rad * 0.13, rad * 0.05);
      for (let i = 0; i < 6; i += 2) {
        const a = (i * Math.PI) / 3 + rot;
        const gx = Math.cos(a) * rad, gy = Math.sin(a) * rad;
        this._addCelStarSubpath(ctx, gx, gy, 4, (8 + (i % 4)) * pulse, 2.8 * pulse);
      }
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (p.type === 'ultGarnetRocket') {
      // Garnet: Giant Flaming Crimson Rocket Gauntlet (Cel-Inked Armor, Ruby/Sapphire Plates & Thruster Cone)
      const r = p.radius || 38;
      const flicker = Math.sin(now / 28) * 5;
      ctx.translate(p.x, p.y);
      ctx.scale(p.vx < 0 ? -1 : 1, 1);
      // Speed-lines trailing behind thruster
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.72)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-r * 0.8, -r * 0.78); ctx.lineTo(-r * 2.5 - flicker, -r * 0.78);
      ctx.moveTo(-r * 0.9, r * 0.78); ctx.lineTo(-r * 2.35 + flicker, r * 0.78);
      ctx.stroke();
      // Multi-layered thruster flame cone
      ctx.fillStyle = '#ea580c';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, -r * 0.62);
      ctx.lineTo(-r * 2.45 - flicker, 0);
      ctx.lineTo(-r * 0.55, r * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, -r * 0.36);
      ctx.lineTo(-r * 1.75 - flicker * 0.6, 0);
      ctx.lineTo(-r * 0.55, r * 0.36);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, -r * 0.16);
      ctx.lineTo(-r * 1.15, 0);
      ctx.lineTo(-r * 0.55, r * 0.16);
      ctx.closePath();
      ctx.fill();
      // Articulated Gauntlet Fist Chassis with Ruby/Sapphire two-tone cel shade
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-r * 0.68, -r * 0.70, r * 1.50, r * 1.40, 10);
      else ctx.rect(-r * 0.68, -r * 0.70, r * 1.50, r * 1.40);
      ctx.fill();
      // Lower shadow armor facet
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(-r * 0.62, r * 0.08, r * 1.38, r * 0.58);
      ctx.strokeRect(-r * 0.62, r * 0.08, r * 1.38, r * 0.58);
      // Armored Knuckle Crest
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 2.4;
      ctx.fillRect(r * 0.52, -r * 0.62, r * 0.36, r * 1.24);
      ctx.strokeRect(r * 0.52, -r * 0.62, r * 0.36, r * 1.24);
      // Ruby+Sapphire Star Emblem & Leading Glint
      ctx.fillStyle = '#fde047';
      this._drawCelStar(ctx, -r * 0.02, 0, 4, r * 0.40, r * 0.16);
      ctx.fillStyle = '#ffffff';
      this._drawCelStar(ctx, r * 0.88, -r * 0.34, 4, 10 + Math.sin(now / 40) * 2.5, 3.2);
    } else if (p.type === 'ultAmethystCyclone') {
      // Amethyst: Blazing Violet Quartz Spin-Dash Meteor (Whip Ribbons, Serrated Wheel & Glints)
      const r = p.radius || 46;
      const rot = now / 32;
      ctx.translate(p.x, p.y);
      ctx.rotate(rot);
      if (glow) {
        ctx.fillStyle = 'rgba(168, 85, 247, 0.30)';
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2);
        ctx.fill();
      }
      // 3 Sweeping Whip Spiral Ribbons with dark-ink backing (batched!)
      const ribR = r * 1.06;
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 7;
      ctx.beginPath();
      for (let k = 0; k < 3; k++) {
        const a0 = k * ((Math.PI * 2) / 3);
        ctx.moveTo(Math.cos(a0) * ribR, Math.sin(a0) * ribR);
        ctx.arc(0, 0, ribR, a0, a0 + 1.28);
      }
      ctx.stroke();
      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      for (let k = 0; k < 3; k += 2) {
        const a0 = k * ((Math.PI * 2) / 3);
        ctx.moveTo(Math.cos(a0) * ribR, Math.sin(a0) * ribR);
        ctx.arc(0, 0, ribR, a0, a0 + 1.22);
      }
      ctx.stroke();
      ctx.strokeStyle = '#f5d0fe';
      ctx.beginPath();
      ctx.arc(0, 0, ribR, (Math.PI * 2) / 3, (Math.PI * 2) / 3 + 1.22);
      ctx.stroke();
      // Serrated Quartz Buzzsaw Core
      ctx.fillStyle = '#7e22ce';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 3.2;
      this._drawCelStar(ctx, 0, 0, 8, r * 0.94, r * 0.66);
      ctx.stroke();
      // Inner luminous amethyst core
      ctx.fillStyle = '#c084fc';
      ctx.strokeStyle = '#fae8ff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.54, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Center star + 3 orbiting starlight glints (batched into 1 path!)
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      this._addCelStarSubpath(ctx, 0, 0, 4, r * 0.42, r * 0.14);
      for (let g = 0; g < 3; g++) {
        const ga = g * ((Math.PI * 2) / 3) + 0.5;
        this._addCelStarSubpath(ctx, Math.cos(ga) * r * 1.08, Math.sin(ga) * r * 1.08, 4, 8.5, 2.8);
      }
      ctx.fill();
    } else if (p.type === 'ultPearlSpear') {
      // Pearl: Radiant Cyan-White Holo-Spear Lance (Faceted Blade, Ribbon Wake & Mach Rings)
      const r = p.radius || 28;
      const glint = 1 + Math.sin(now / 42) * 0.2;
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.atan2(p.vy || 0, p.vx || 1));
      // Speed-lines & wide luminous beam wake
      ctx.fillStyle = 'rgba(56, 189, 248, 0.30)';
      ctx.beginPath();
      ctx.moveTo(-r * 2.7, -9); ctx.lineTo(r * 0.6, -5); ctx.lineTo(r * 0.6, 5); ctx.lineTo(-r * 2.7, 9);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 2.2;
      ctx.fillRect(-r * 2.2, -5, r * 2.5, 10);
      ctx.strokeRect(-r * 2.2, -5, r * 2.5, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-r * 1.95, -2.2, r * 2.25, 4.4);
      // Dual Concentric Mach Shock Rings
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(-r * 0.9, 0, 4.5, 14, 0, 0, Math.PI * 2);
      ctx.ellipse(-r * 0.1, 0, 4, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Sculpted Cel-Inked Spearhead with two-tone bevels
      ctx.fillStyle = '#0284c7';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(r * 1.50, 0);
      ctx.lineTo(r * 0.05, -14);
      ctx.lineTo(r * 0.34, 0);
      ctx.lineTo(r * 0.05, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Upper pastel-cyan highlight facet
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.moveTo(r * 1.44, 0);
      ctx.lineTo(r * 0.12, -12);
      ctx.lineTo(r * 0.34, 0);
      ctx.closePath();
      ctx.fill();
      // White razor spine & apex starlight glint
      ctx.fillStyle = '#ffffff';
      this._drawCelStar(ctx, r * 1.46, 0, 4, 11 * glint, 3.4 * glint);
    } else if (p.type === 'ultBismuthAnvil') {
      // Bismuth: Molten Magma Forge Pillar & Anvil Slam (Stepped Lava Column, Shards & Iron Anvil)
      const w = p.width || 78, h = p.height || 126;
      const prog = 1 - Math.max(0, Math.min(1, (p.life || 0.5) / (p.maxLife || 0.95)));
      const pulse = Math.sin(now / 36) * 3;
      ctx.translate(p.x, p.y);
      ctx.globalAlpha = Math.max(0.32, 1 - prog * 0.44);
      // Ground eruption ring
      ctx.fillStyle = 'rgba(234, 88, 12, 0.42)';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, h * 0.48, w * 0.68, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Stepped Magma Pillar with crisp dark-ink cel border
      ctx.fillStyle = '#ea580c';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 3;
      ctx.fillRect(-w * 0.46, -h * 0.46, w * 0.92, h * 0.94);
      ctx.strokeRect(-w * 0.46, -h * 0.46, w * 0.92, h * 0.94);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-w * 0.28, -h * 0.44, w * 0.56, h * 0.90);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-w * 0.11, -h * 0.42, w * 0.22, h * 0.86);
      // Rising molten shard facets along column sides (batched into 1 path!)
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let s = -1; s <= 1; s += 2) {
        ctx.moveTo(s * w * 0.44, h * 0.25);
        ctx.lineTo(s * w * 0.68, h * 0.02 + pulse);
        ctx.lineTo(s * w * 0.44, -h * 0.12);
        ctx.closePath();
      }
      ctx.fill();
      ctx.stroke();
      // Forged Iron Anvil Crest with cel-ink border & glowing forge lip
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-w * 0.56, -h * 0.45);
      ctx.lineTo(w * 0.58, -h * 0.45);
      ctx.lineTo(w * 0.42, -h * 0.26);
      ctx.lineTo(w * 0.30, -h * 0.16);
      ctx.lineTo(-w * 0.30, -h * 0.16);
      ctx.lineTo(-w * 0.42, -h * 0.28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // White-hot anvil forge top highlight & spark glint
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-w * 0.48, -h * 0.45, w * 0.96, 6);
      ctx.fillStyle = '#ffffff';
      this._drawCelStar(ctx, 0, -h * 0.45, 4, 14, 4.5);
      ctx.globalAlpha = 1;
    } else if (p.type === 'ultPeridotScrap') {
      // Peridot: Emerald Ferrokinetic Levitated Metal Blades & Homeworld Plasma Ring
      const r = p.radius || 30;
      const rot = now / 40;
      ctx.translate(p.x, p.y);
      ctx.rotate(rot);
      // Outer Emerald Ferrokinetic Ring with dark-ink border
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 5.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.06, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2.8;
      ctx.stroke();
      // Spinning Speed-Lines (batched into 1 path!)
      const spR = r * 1.24;
      ctx.strokeStyle = '#bbf7d0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, spR, 0.2, 1.35);
      ctx.moveTo(Math.cos(Math.PI + 0.2) * spR, Math.sin(Math.PI + 0.2) * spR);
      ctx.arc(0, 0, spR, Math.PI + 0.2, Math.PI + 1.35);
      ctx.stroke();
      // 4 Faceted Ferrokinetic Scrap Blades with dark-ink outlines
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI * 0.5);
        ctx.fillStyle = '#475569';
        ctx.strokeStyle = '#151026';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(6, -7);
        ctx.lineTo(r * 1.20, -3);
        ctx.lineTo(r * 0.88, 9);
        ctx.lineTo(6, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Specular steel bevel edge
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.moveTo(8, -5);
        ctx.lineTo(r * 1.12, -2.5);
        ctx.lineTo(r * 0.96, 1);
        ctx.lineTo(8, -1);
        ctx.closePath();
        ctx.fill();
      }
      // Homeworld Emerald Diamond Core & Starlight Glint
      ctx.fillStyle = '#22c55e';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.40, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ecfdf5';
      this._drawCelStar(ctx, 0, 0, 4, r * 0.28, r * 0.10);
    } else if (p.type === 'ultLapisTsunami') {
      // Lapis Lazuli: Towering Cerulean Ocean Monarch Tsunami Wave
      const w = p.width || 195, h = p.height || 170;
      const curl = Math.sin(now / 65) * 7;
      ctx.translate(p.x, p.y);
      ctx.scale(p.vx < 0 ? -1 : 1, 1);
      // Deep Ocean Base Silhouette with Dark-Ink Cel Outline
      ctx.fillStyle = '#0284c7';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(-w * 0.5, h * 0.5);
      ctx.quadraticCurveTo(-w * 0.15, -h * 0.55, w * 0.45 + curl, -h * 0.36);
      ctx.quadraticCurveTo(w * 0.22, -h * 0.05, w * 0.5, h * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Mid-layer luminous cerulean current
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(-w * 0.38, h * 0.48);
      ctx.quadraticCurveTo(-w * 0.08, -h * 0.42, w * 0.38 + curl, -h * 0.30);
      ctx.quadraticCurveTo(w * 0.16, -h * 0.02, w * 0.34, h * 0.48);
      ctx.closePath();
      ctx.fill();
      // Speed-lines / water current ribbons
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-w * 0.34, h * 0.30);
      ctx.quadraticCurveTo(-w * 0.05, -h * 0.45, w * 0.42 + curl, -h * 0.34);
      ctx.stroke();
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-w * 0.24, h * 0.40);
      ctx.quadraticCurveTo(0, -h * 0.20, w * 0.30 + curl, -h * 0.14);
      ctx.stroke();
      // Cel-outlined Whitewater Foam Crest & Sea Spray (batched into 1 path!)
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(w * 0.42 + curl, -h * 0.32, 16, 0, Math.PI * 2);
      ctx.moveTo(w * 0.25 + curl * 0.6 + 13, -h * 0.37);
      ctx.arc(w * 0.25 + curl * 0.6, -h * 0.37, 13, 0, Math.PI * 2);
      ctx.moveTo(w * 0.50 + curl + 12, -h * 0.20);
      ctx.arc(w * 0.50 + curl, -h * 0.20, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Surging ground foam & crest starlight glint
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(-w * 0.52, h * 0.44, w * 1.04, 8);
      ctx.fillStyle = '#ffffff';
      this._drawCelStar(ctx, w * 0.42 + curl, -h * 0.32, 4, 12, 3.6);
    } else if (p.type === 'ultRoseSanctuary') {
      // Rose Quartz: Radiant Swirling Rose Petal & Starlight Sanctuary Vortex
      const prog = 1 - Math.max(0, Math.min(1, (p.life || 0.5) / (p.maxLife || 1.05)));
      const rad = (p.radius || 195) * (0.45 + prog * 0.65);
      const rot = now / 120;
      ctx.translate(p.x, p.y);
      ctx.globalAlpha = Math.max(0.28, 1 - prog * 0.52);
      // Outer Rose Sanctuary Ring with Dark-Ink Cel Outline
      ctx.fillStyle = 'rgba(244, 63, 94, 0.20)';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#fda4af';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      // Counter-rotating sacred geometric rose star ring (no nested save/restore!)
      ctx.rotate(-rot * 0.8);
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const rr = (i % 2 === 0) ? rad * 0.84 : rad * 0.56;
        const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      // 8 Orbiting Cel-Inked Rose Petals (batched by color into 2 passes + 1 gleam pass!)
      ctx.rotate(rot * 1.8);
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 2;
      const petDist = rad * 0.72;
      for (let pass = 0; pass < 2; pass++) {
        ctx.fillStyle = (pass === 0) ? '#fb7185' : '#fde68a';
        ctx.beginPath();
        for (let i = pass; i < 8; i += 2) {
          const a = (i + 1) * Math.PI * 0.25;
          const px = Math.cos(a) * petDist, py = Math.sin(a) * petDist;
          const erot = a + 0.4;
          ctx.moveTo(px + Math.cos(erot) * 17, py + Math.sin(erot) * 17);
          ctx.ellipse(px, py, 17, 8.5, erot, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.stroke();
      }
      // Inner petal gleams (batched into 1 path!)
      ctx.fillStyle = '#fff1f2';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i + 1) * Math.PI * 0.25;
        const px = Math.cos(a) * (rad * 0.74), py = Math.sin(a) * (rad * 0.74);
        const erot = a + 0.4;
        ctx.moveTo(px + Math.cos(erot) * 8, py + Math.sin(erot) * 8);
        ctx.ellipse(px, py, 8, 3, erot, 0, Math.PI * 2);
      }
      ctx.fill();
      // Radiant Rose Star Core & Glints
      ctx.rotate(-rot);
      ctx.fillStyle = '#fff1f2';
      this._drawCelStar(ctx, 0, 0, 5, rad * 0.28, rad * 0.12);
      ctx.fillStyle = '#fde047';
      this._drawCelStar(ctx, 0, 0, 5, rad * 0.16, rad * 0.06);
      ctx.globalAlpha = 1;
    } else if (p.type === 'ultConnieCrescent') {
      // Connie: Razor-Sharp Pink-Gold Rose Sword Crescent Slash Wave
      const r = p.radius || 36;
      const glint = 1 + Math.sin(now / 36) * 0.2;
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.atan2(p.vy || 0, p.vx || 1));
      // Speed-lines trailing behind slash
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.78)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.2, -r * 0.85); ctx.lineTo(-r * 1.45, -r * 0.85);
      ctx.moveTo(-r * 0.2, r * 0.85); ctx.lineTo(-r * 1.45, r * 0.85);
      ctx.stroke();
      // Secondary trailing golden echo crescent
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(-r * 0.35, 0, r * 0.92, -Math.PI * 0.34, Math.PI * 0.34);
      ctx.stroke();
      // Main Rose Crescent Blade with crisp dark-ink cel outline
      ctx.fillStyle = '#ec4899';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.18, -Math.PI * 0.44, Math.PI * 0.44);
      ctx.quadraticCurveTo(r * 0.36, 0, Math.cos(-Math.PI * 0.44) * r * 1.18, Math.sin(-Math.PI * 0.44) * r * 1.18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Razor white inner blade edge
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(r * 0.10, 0, r * 1.02, -Math.PI * 0.34, Math.PI * 0.34);
      ctx.quadraticCurveTo(r * 0.54, 0, r * 0.10 + Math.cos(-Math.PI * 0.34) * r * 1.02, Math.sin(-Math.PI * 0.34) * r * 1.02);
      ctx.closePath();
      ctx.fill();
      // Starlight glint at crescent apex
      ctx.fillStyle = '#fef08a';
      this._drawCelStar(ctx, r * 0.95, 0, 4, 13 * glint, 4.2 * glint);
    } else if (p.type === 'ultJasperComet') {
      // Jasper: Blazing Golden-Orange Apex Quartz Helmet Comet Drill
      const w = p.width || 210, h = p.height || 112;
      const pulse = Math.sin(now / 30) * 6;
      ctx.translate(p.x, p.y);
      ctx.scale(p.vx < 0 ? -1 : 1, 1);
      // Outer supersonic comet shock cone
      ctx.fillStyle = 'rgba(245, 158, 11, 0.44)';
      ctx.beginPath();
      ctx.moveTo(w * 0.52, 0);
      ctx.lineTo(-w * 0.54 - pulse, -h * 0.54);
      ctx.lineTo(-w * 0.32, 0);
      ctx.lineTo(-w * 0.54 - pulse, h * 0.54);
      ctx.closePath();
      ctx.fill();
      // Speed-lines framing drill cone
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(w * 0.1, -h * 0.48); ctx.lineTo(-w * 0.62, -h * 0.48);
      ctx.moveTo(w * 0.1, h * 0.48); ctx.lineTo(-w * 0.62, h * 0.48);
      ctx.stroke();
      // Sculpted Apex Quartz Helmet Drill Head with Dark-Ink Cel Outline
      ctx.fillStyle = '#ea580c';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(w * 0.52, 0);
      ctx.lineTo(-w * 0.28, -h * 0.38);
      ctx.lineTo(-w * 0.14, 0);
      ctx.lineTo(-w * 0.28, h * 0.38);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Inner molten gold drill core bevel
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(w * 0.46, 0);
      ctx.lineTo(-w * 0.10, -h * 0.20);
      ctx.lineTo(0, 0);
      ctx.lineTo(-w * 0.10, h * 0.20);
      ctx.closePath();
      ctx.fill();
      // Twin Mach Shock Rings around drill shaft
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(-w * 0.04, 0, 10, h * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(w * 0.18, 0, 7, h * 0.30, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Apex diamond starlight glint
      ctx.fillStyle = '#ffffff';
      this._drawCelStar(ctx, w * 0.50, 0, 4, 15, 4.8);
    } else if (p.type === 'fusionPrismCannon' || p.type === 'hyperPrismaticLaser' || p.type === 'comboPrismBeam') {
      // Rainbow Quartz 2.0: Zero-Alloc 5-Band Cel Rainbow Prism Beam OR Spinning Star Bolt!
      ctx.translate(p.x, p.y);
      const isBeam = (p.width && p.height) || p.type === 'hyperPrismaticLaser';
      if (isBeam) {
        const w = p.width || 240, h = p.height || 58;
        ctx.rotate(Math.atan2(p.vy || 0, p.vx || 1));
        const halfW = w * 0.5;
        // 5 stacked pastel rainbow cel bands (zero createLinearGradient!)
        ctx.fillStyle = '#f43f5e'; ctx.fillRect(-halfW, -h * 0.50, w, h * 0.22);
        ctx.fillStyle = '#fb923c'; ctx.fillRect(-halfW, -h * 0.32, w, h * 0.20);
        ctx.fillStyle = '#fde047'; ctx.fillRect(-halfW, -h * 0.16, w, h * 0.32);
        ctx.fillStyle = '#38bdf8'; ctx.fillRect(-halfW, h * 0.12, w, h * 0.20);
        ctx.fillStyle = '#a855f7'; ctx.fillRect(-halfW, h * 0.28, w, h * 0.22);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-halfW + 6, -h * 0.14, w - 12, h * 0.28);
        // Mach shock rings along prism lance
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(-halfW * 0.45, 0, 8, h * 0.58, 0, 0, Math.PI * 2);
        ctx.ellipse(halfW * 0.35, 0, 9, h * 0.52, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        this._drawCelStar(ctx, halfW, 0, 4, h * 0.46, h * 0.16);
      } else {
        const r = p.radius || 20;
        ctx.rotate(now / 55);
        if (glow) {
          ctx.globalAlpha = 0.35;
          ctx.fillStyle = '#38bdf8';
          this._drawCelStar(ctx, 0, 0, 5, r * 1.45, r * 0.65);
          ctx.globalAlpha = 1;
        }
        ctx.fillStyle = p.color || '#f472b6';
        this._drawCelStar(ctx, 0, 0, 5, r * 1.15, r * 0.5);
        ctx.fillStyle = '#ffffff';
        this._drawCelStar(ctx, 0, 0, 5, r * 0.56, r * 0.24);
      }
    } else if (p.type === 'fusionSunGauntlet' || p.type === 'hyperSunGauntlet' || p.type === 'comboSolarWave') {
      // Sunstone: Blazing Solar Comet Fist + Flame Corona & Knuckle Ridges!
      const isHyper = (p.type === 'hyperSunGauntlet');
      const r = isHyper ? Math.max(44, (p.height || 100) * 0.45) : (p.radius || 32);
      ctx.translate(p.x, p.y);
      ctx.scale((p.vx < 0 || p.facing < 0) ? -1 : 1, 1);
      // Blazing comet wake
      ctx.fillStyle = 'rgba(234, 88, 12, 0.58)';
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.05);
      ctx.lineTo(-r * 2.6, -r * 0.25);
      ctx.lineTo(-r * 2.1, 0);
      ctx.lineTo(-r * 2.6, r * 0.25);
      ctx.lineTo(0, r * 1.05);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.55);
      ctx.lineTo(-r * 1.75, 0);
      ctx.lineTo(0, r * 0.55);
      ctx.closePath();
      ctx.fill();
      // Fiery Gauntlet Fist Body
      ctx.fillStyle = '#ea580c';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Suction-Cup Knuckle Crest
      ctx.fillStyle = '#f97316';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(r * 0.25, -r * 0.65, r * 0.55, r * 1.3, 6);
      else ctx.rect(r * 0.25, -r * 0.65, r * 0.55, r * 1.3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      this._drawCelStar(ctx, -r * 0.15, 0, 8, r * 0.48, r * 0.22);
    } else if (p.type === 'fusionSupernova') {
      // Sunstone: Zero-Alloc Supernova Jagged Cel Fire Crown Crater Burst!
      ctx.translate(p.x, p.y);
      const w = p.width || 340, h = p.height || 180;
      if (glow) {
        ctx.globalAlpha = 0.26;
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.ellipse(0, 0, w * 0.52, h * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = 'rgba(253, 224, 71, 0.52)';
      ctx.beginPath();
      ctx.ellipse(0, 0, w * 0.38, h * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
      // Jagged cel comic fire-crown ring
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      for (let i = 0; i <= 14; i++) {
        const fx = -w * 0.44 + (i / 14) * w * 0.88;
        const fy = (i % 2 === 0) ? (h * 0.10) : (h * 0.36);
        if (i === 0) ctx.moveTo(fx, fy);
        else ctx.lineTo(fx, fy);
      }
      ctx.lineTo(w * 0.44, h * 0.44);
      ctx.lineTo(-w * 0.44, h * 0.44);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, h * 0.25, w * 0.44, 24, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      this._drawCelStar(ctx, 0, 0, 8, w * 0.34, w * 0.12);
    } else if (p.type === 'fusionHammerDrill' || p.type === 'hyperWarHammerDrill') {
      // Sardonyx: High-Speed Rotating Conical Showbiz Hammer Drill + Spiral Flutes & Golden Star Halo!
      const isHyper = (p.type === 'hyperWarHammerDrill');
      const r = isHyper ? Math.max(46, (p.height || 100) * 0.48) : (p.radius || 30);
      ctx.translate(p.x, p.y);
      ctx.scale((p.vx < 0 || p.facing < 0) ? -1 : 1, 1);
      const spin = Math.sin(now / 28);
      if (glow) {
        ctx.fillStyle = 'rgba(253, 224, 71, 0.32)';
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.45, r * 0.92, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Conical rotating crimson/gold drill cone
      ctx.fillStyle = '#e11d48';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-r * 0.95, -r * 0.68);
      ctx.lineTo(r * 1.55, 0);
      ctx.lineTo(-r * 0.95, r * 0.68);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Animated spiral drill flutes (batched into 1 path!)
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let f = 0; f < 3; f++) {
        const fx = -r * 0.55 + f * (r * 0.58) + spin * 5;
        const fh = r * (0.56 - f * 0.16);
        ctx.moveTo(fx - 4, -fh);
        ctx.lineTo(fx + 8, fh);
      }
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      this._drawCelStar(ctx, r * 1.55, 0, 4, isHyper ? 18 : 11, isHyper ? 6 : 4);
    } else if (p.type === 'fusionShowstopper' || p.type === 'comboShowtimeWave') {
      // Sardonyx: Zero-Alloc Grand Theatrical Showstopper Spotlight + Twinkling Stage Stars!
      ctx.translate(p.x, p.y);
      const span = (p.type === 'comboShowtimeWave') ? 68 : 96;
      // Stacked flat-alpha spotlight beams (replaces per-frame createLinearGradient)
      ctx.fillStyle = 'rgba(253, 224, 71, 0.24)';
      ctx.beginPath();
      ctx.moveTo(-18, -120); ctx.lineTo(-span, 76); ctx.lineTo(span, 76); ctx.lineTo(18, -120);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
      ctx.beginPath();
      ctx.moveTo(-9, -120); ctx.lineTo(-span * 0.55, 76); ctx.lineTo(span * 0.55, 76); ctx.lineTo(9, -120);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(0, 72, span, 16, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      this._addCelStarSubpath(ctx, -span * 0.48, -12, 4, 10, 3.5);
      this._addCelStarSubpath(ctx, span * 0.5, -26, 4, 11, 3.8);
      this._addCelStarSubpath(ctx, 0, 28, 4, 14, 4.8);
      ctx.fill();
    } else if (p.type === 'fusionOpalArrow' || p.type === 'fusionCelestialRain' || p.type === 'hyperOpalLightArrow') {
      // Opal: Luminous Starlight Energy Arrow with Twin Ribbon Wake, Sonic Ring & Crystal Spear Tip!
      const isHyper = (p.type === 'hyperOpalLightArrow');
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.atan2(p.vy || 0, p.vx || 1));
      const len = isHyper ? 34 : (p.radius || 22);
      // Outer starlight ribbon wake
      ctx.fillStyle = 'rgba(103, 232, 249, 0.36)';
      ctx.beginPath();
      ctx.moveTo(len, 0);
      ctx.lineTo(-len * 1.9, -7);
      ctx.lineTo(-len * 1.2, 0);
      ctx.lineTo(-len * 1.9, 7);
      ctx.closePath();
      ctx.fill();
      // Shaft & razor white core
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = isHyper ? 6.5 : 4.2;
      ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(len, 0); ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = isHyper ? 2.6 : 1.8;
      ctx.beginPath(); ctx.moveTo(-len * 0.85, 0); ctx.lineTo(len, 0); ctx.stroke();
      // Sonic collar ring
      ctx.strokeStyle = '#e9d5ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(len * 0.25, 0, 4, isHyper ? 13 : 8.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Golden diamond arrowhead
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(len + 10, 0);
      ctx.lineTo(len - 5, -6.5);
      ctx.lineTo(len - 1, 0);
      ctx.lineTo(len - 5, 6.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Lavender fletching
      ctx.fillStyle = '#c084fc';
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.lineTo(-len - 8, -6);
      ctx.lineTo(-len + 2, 0);
      ctx.lineTo(-len - 8, 6);
      ctx.closePath();
      ctx.fill();
    } else if (p.type === 'fusionGlacialFist' || p.type === 'hyperGlacialFist' || p.type === 'comboGlacialClaw') {
      // Malachite: Zero-Alloc Colossal Hydro-Ice Titan Fist + Crystalline Spires!
      const isHyper = (p.type === 'hyperGlacialFist');
      ctx.translate(p.x, p.y);
      ctx.scale((p.vx < 0 || p.facing < 0) ? -1 : 1, 1);
      // Giant surging glacial fist silhouette behind crystal spires
      const sc = isHyper ? 1.32 : (p.type === 'comboGlacialClaw' ? 0.85 : 1.0);
      ctx.scale(sc, sc);
      ctx.fillStyle = 'rgba(13, 148, 136, 0.72)';
      ctx.strokeStyle = '#ccfbf1';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-48, 12); ctx.lineTo(-34, -56); ctx.lineTo(-10, -76);
      ctx.lineTo(18, -74); ctx.lineTo(44, -46); ctx.lineTo(48, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 5 Faceted Cel Ice Spires (batched by color layer: 4 paths instead of 20!)
      const xs = [-36, -18, 0, 20, 38];
      const hs = [78, 108, 126, 104, 74];
      ctx.fillStyle = '#0f766e';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let s = 0; s < 5; s++) {
        const sx = xs[s], sh = hs[s];
        ctx.moveTo(sx - 12, 10); ctx.lineTo(sx, -sh); ctx.lineTo(sx + 12, 10);
        ctx.closePath();
      }
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2dd4bf';
      ctx.beginPath();
      for (let s = 0; s < 5; s++) {
        const sx = xs[s], sh = hs[s];
        ctx.moveTo(sx - 9, 6); ctx.lineTo(sx, -sh); ctx.lineTo(sx + 5, -sh * 0.25);
        ctx.closePath();
      }
      ctx.fill();
      ctx.fillStyle = '#ecfeff';
      ctx.beginPath();
      for (let s = 0; s < 5; s++) {
        const sx = xs[s], sh = hs[s];
        ctx.moveTo(sx - 3, -sh * 0.45); ctx.lineTo(sx, -sh); ctx.lineTo(sx + 3, -sh * 0.45);
        ctx.closePath();
      }
      ctx.fill();
    } else if (p.type === 'fusionTsunamiCage') {
      // Malachite: Zero-Alloc Abyssal Surging Tsunami Cage!
      ctx.translate(p.x, p.y);
      const w = p.width || 320, h = p.height || 170;
      const t = now / 60;
      for (let idx = 0; idx < 2; idx++) {
        const dir = idx === 0 ? 1 : -1;
        const wx = idx === 0 ? (-w * 0.5 + 25) : (w * 0.5 - 25);
        const sway = Math.sin(t + idx) * 8;
        ctx.fillStyle = '#0f766e';
        ctx.beginPath();
        ctx.moveTo(wx - 30 * dir, h * 0.5);
        ctx.quadraticCurveTo(wx + 22 * dir, 0, wx + 12 * dir + sway, -h * 0.5);
        ctx.quadraticCurveTo(wx - 10 * dir, -h * 0.5 + 30, wx - 18 * dir, h * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(wx - 18 * dir, h * 0.45);
        ctx.quadraticCurveTo(wx + 14 * dir, 4, wx + 10 * dir + sway, -h * 0.46);
        ctx.quadraticCurveTo(wx - 4 * dir, -h * 0.35, wx - 10 * dir, h * 0.45);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(wx + 12 * dir + sway, -h * 0.5 + 8, 14, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(56, 189, 248, 0.48)';
      ctx.beginPath();
      ctx.ellipse(0, h * 0.5 - 12, w * 0.5, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.type === 'fusionFlailCataclysm' || p.type === 'hyperSeismicFlail' || p.type === 'comboFlailQuake') {
      // Sugilite: Wrecking-Ball Flail Slam + Jagged Tectonic Crater & Spiked Meteor Chain!
      const isHyper = (p.type === 'hyperSeismicFlail');
      ctx.translate(p.x, p.y);
      const w = p.width || (isHyper ? 280 : 240);
      const h = p.height || (isHyper ? 160 : 140);
      const rot = now / 45;
      // Outer quake rings
      ctx.fillStyle = 'rgba(126, 34, 206, 0.38)';
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 12, w * 0.48, h * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Jagged tectonic cracks (batched into 1 path!)
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      for (let a = 0; a < 6; a++) {
        const ang = (Math.PI * 2 / 6) * a + 0.2;
        const mx = Math.cos(ang) * w * 0.24, my = Math.sin(ang) * h * 0.16;
        ctx.moveTo(0, 12);
        ctx.lineTo(mx + 6, my + 8);
        ctx.lineTo(Math.cos(ang) * w * 0.46, 12 + Math.sin(ang) * h * 0.34);
      }
      ctx.stroke();
      // Spinning Spiked Amethyst Meteor Flail Core! (outer drawProjectile already restores transform)
      ctx.rotate(rot);
      ctx.fillStyle = '#581c87';
      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 3;
      const fr = isHyper ? 38 : 26;
      this._drawCelStar(ctx, 0, 0, 8, fr * 1.38, fr * 0.85);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      this._drawCelStar(ctx, 0, 0, 4, fr * 0.5, fr * 0.2);
    } else if (p.type === 'fusionPrismRose' || p.type === 'hyperRoseMandala' || p.type === 'comboRainbowVeil') {
      // Rainbow Quartz Classic: Zero-Alloc 80s Neon-Prism Rose Mandala Vortex!
      const isHyper = (p.type === 'hyperRoseMandala');
      const r = isHyper ? Math.max(96, (p.width || 220) * 0.45) : (p.type === 'comboRainbowVeil' ? 62 : 82);
      ctx.translate(p.x, p.y);
      const rot = now / 45;
      ctx.rotate(rot);
      if (glow) {
        ctx.fillStyle = 'rgba(168, 85, 247, 0.22)';
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(244, 114, 182, 0.36)';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2); ctx.fill();
      // 4 Prism Ribbon Arcs
      const cols = ['#f472b6', '#fde047', '#38bdf8', '#c084fc'];
      for (let i = 0; i < 4; i++) {
        ctx.strokeStyle = cols[i];
        ctx.lineWidth = isHyper ? 4.2 : 3.2;
        ctx.beginPath();
        ctx.arc(0, 0, r * (0.34 + i * 0.17), i * 1.1, i * 1.1 + Math.PI * 1.35);
        ctx.stroke();
      }
      // 6 Dancing Rose Petals around perimeter (batched into 1 path!)
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        const px = Math.cos(a) * r * 0.62, py = Math.sin(a) * r * 0.62;
        ctx.moveTo(px + Math.cos(a) * 10, py + Math.sin(a) * 10);
        ctx.ellipse(px, py, 10, 4.5, a, 0, Math.PI * 2);
      }
      ctx.fill();
    } else if (p.type === 'connieSwordBeam' || p.type === 'comboCrescentSlash' || p.type === 'comboSwordStarWave') {
      // Connie / Stevonnie: Razor Iaido Rose-Gold Crescent Slash + Echo Arc, Speed-Lines & Star Flare!
      const rad = (p.type === 'comboSwordStarWave') ? 48 : (p.radius || 30);
      ctx.translate(p.x, p.y);
      ctx.scale((p.vx < 0 || p.facing < 0) ? -1 : 1, 1);
      // Motion-smear speed-lines behind slash
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-rad * 0.25, -rad * 0.76); ctx.lineTo(-rad * 1.35, -rad * 0.76);
      ctx.moveTo(-rad * 0.25, rad * 0.76); ctx.lineTo(-rad * 1.35, rad * 0.76);
      ctx.stroke();
      // Trailing golden rose echo arc
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(-rad * 0.28, 0, rad * 0.82, -Math.PI * 0.34, Math.PI * 0.34);
      ctx.stroke();
      this._drawCelCrescent(ctx, rad, '#f43f5e', '#f472b6', '#ffffff');
      ctx.fillStyle = '#fde047';
      this._drawCelStar(ctx, rad * 0.80, 0, 4, 12, 3.8);
    } else if (p.type === 'connieShadowSlash') {
      // Connie: Twin Tapered Iaido X-Clash Blades + Dark-Ink Cel Outline & Star Flare! (zero nested save/restore!)
      ctx.translate(p.x, p.y);
      ctx.rotate(0.62);
      for (let b = 0; b < 2; b++) {
        if (b === 1) ctx.rotate(-1.24);
        ctx.fillStyle = '#f472b6';
        ctx.strokeStyle = '#151026';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-48, 0); ctx.lineTo(0, -7); ctx.lineTo(48, 0); ctx.lineTo(0, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(-34, 0); ctx.lineTo(0, -2.8); ctx.lineTo(34, 0); ctx.lineTo(0, 2.8);
        ctx.closePath();
        ctx.fill();
      }
      ctx.rotate(0.62);
      ctx.fillStyle = '#fde047';
      this._drawCelStar(ctx, 0, 0, 4, 14, 4.5);
    } else if (p.type === 'jasperCrashHelmet') {
      // Jasper: Cel-Inked Horned Crash Helmet + Two-Tone Flame Smear & Gold Visor Ridge!
      const r = p.radius || 26;
      const flicker = Math.sin(now / 30) * 4;
      ctx.translate(p.x, p.y);
      ctx.scale(p.vx < 0 ? -1 : 1, 1);
      // Two-layer blazing comet smear trail
      ctx.fillStyle = 'rgba(234, 88, 12, 0.72)';
      ctx.beginPath();
      ctx.moveTo(-r * 0.4, -r * 0.65);
      ctx.lineTo(-r * 2.15 - flicker, 0);
      ctx.lineTo(-r * 0.4, r * 0.65);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(-r * 0.35, -r * 0.32);
      ctx.lineTo(-r * 1.45, 0);
      ctx.lineTo(-r * 0.35, r * 0.32);
      ctx.closePath();
      ctx.fill();
      // Bronze/Amber Helmet Dome with crisp dark-ink cel outline
      ctx.fillStyle = '#b45309';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Top gold specular highlight bevel
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.84, -Math.PI * 0.44, -Math.PI * 0.04);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      // Heavy Horn Spikes with dark-ink outline
      ctx.fillStyle = '#ea580c';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(r * 0.45, -r * 0.72);
      ctx.lineTo(r * 1.38, -r * 0.42);
      ctx.lineTo(r * 0.72, 0);
      ctx.lineTo(r * 1.38, r * 0.42);
      ctx.lineTo(r * 0.45, r * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      this._drawCelStar(ctx, r * 0.92, 0, 4, 8, 2.6);
    } else if (p.type === 'jasperSpinDashHit' || p.type === 'amethystSpinDashHit') {
      // Jasper / Amethyst: High-Speed Spinning Serrated Quartz Buzzsaw Wheel!
      const isJasper = (p.type === 'jasperSpinDashHit');
      const r = p.radius || 32;
      const rot = now / 24;
      ctx.translate(p.x, p.y);
      ctx.rotate(rot);
      ctx.fillStyle = isJasper ? 'rgba(234, 88, 12, 0.45)' : 'rgba(168, 85, 247, 0.42)';
      this._drawCelStar(ctx, 0, 0, 8, r * 1.24, r * 0.84);
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, 0, Math.PI * 1.4);
      ctx.stroke();
      ctx.strokeStyle = isJasper ? '#fbbf24' : '#f0abfc';
      ctx.lineWidth = 2.8;
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.56, Math.PI, Math.PI * 2.2);
      ctx.stroke();
    } else if (p.type === 'stevenShield' || p.type === 'roseShield') {
      // Steven / Rose: Show-Accurate Faceted Rose-Emblem Shield + Cel Outline & Spin Motion Smear!
      const isRose = (p.type === 'roseShield');
      const r = p.radius || (isRose ? 22 : 19);
      ctx.translate(p.x, p.y);
      ctx.rotate(now / 36);
      // Spinning motion-smear crescent arc
      ctx.strokeStyle = isRose ? 'rgba(244, 63, 94, 0.62)' : 'rgba(255, 96, 151, 0.62)';
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.26, 0, Math.PI * 1.25);
      ctx.stroke();
      ctx.fillStyle = isRose ? '#f43f5e' : '#ff6097';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Inner specular white rim & concentric rose filigree
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.84, -Math.PI * 0.75, Math.PI * 0.15);
      ctx.stroke();
      ctx.strokeStyle = '#fbcfe8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.64, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      if (isRose) {
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2;
          const px = Math.cos(a) * r * 0.3, py = Math.sin(a) * r * 0.3;
          ctx.moveTo(px + Math.cos(a) * r * 0.28, py + Math.sin(a) * r * 0.28);
          ctx.ellipse(px, py, r * 0.28, r * 0.14, a, 0, Math.PI * 2);
        }
        ctx.fill();
      } else {
        this._drawCelStar(ctx, 0, 0, 5, r * 0.48, r * 0.22);
      }
    } else if (p.type === 'garnetGauntlet') {
      // Garnet: Articulated Crimson/Ruby Rocket Gauntlet + Speed-Smear Jet & Cel Outline!
      const r = p.radius || 20;
      const flicker = Math.sin(now / 26) * 3.5;
      ctx.translate(p.x, p.y);
      ctx.scale(p.vx < 0 ? -1 : 1, 1);
      // Multi-layer rocket jet flame + speed-lines
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.7)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-r * 0.9, -r * 0.72); ctx.lineTo(-r * 2.2 - flicker, -r * 0.72);
      ctx.moveTo(-r * 0.9, r * 0.72); ctx.lineTo(-r * 2.2 + flicker, r * 0.72);
      ctx.stroke();
      ctx.fillStyle = '#f97316';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, -r * 0.56); ctx.lineTo(-r * 2.4 - flicker, 0); ctx.lineTo(-r * 0.85, r * 0.56);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, -r * 0.30); ctx.lineTo(-r * 1.65, 0); ctx.lineTo(-r * 0.85, r * 0.30);
      ctx.closePath();
      ctx.fill();
      // Gauntlet chassis with dark-ink cel outline & two-tone ruby shade
      ctx.fillStyle = p.color || '#dc2626';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-r * 0.85, -r * 0.72, r * 1.68, r * 1.44, 6);
      else ctx.rect(-r * 0.85, -r * 0.72, r * 1.68, r * 1.44);
      ctx.fill();
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(-r * 0.78, r * 0.12, r * 1.48, r * 0.54);
      ctx.stroke();
      // Knuckle ridge & gold star crest
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 2;
      ctx.fillRect(r * 0.52, -r * 0.62, r * 0.36, r * 1.24);
      ctx.strokeRect(r * 0.52, -r * 0.62, r * 0.36, r * 1.24);
      ctx.fillStyle = '#ffffff';
      this._drawCelStar(ctx, -r * 0.05, 0, 4, r * 0.44, r * 0.17);
    } else if (p.type === 'bismuthAnvil' || p.type === 'comboAnvilEcho') {
      // Bismuth: Iconic Horned Blacksmith Anvil + Dark-Ink Outline & Molten Forge Glow!
      ctx.translate(p.x, p.y);
      ctx.rotate(p.type === 'comboAnvilEcho' ? 0 : now / 75);
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-22, -10); ctx.lineTo(14, -10); ctx.lineTo(26, -4);
      ctx.lineTo(14, 2); ctx.lineTo(12, 11); ctx.lineTo(-16, 11);
      ctx.lineTo(-14, 2); ctx.lineTo(-22, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glowing molten forge edge
      ctx.fillStyle = '#f97316';
      ctx.fillRect(-20, -10, 34, 5);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-17, -9, 28, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-12, -8, 18, 1.8);
    } else if (p.type === 'metalGirder') {
      // Peridot: Ferrokinetic Steel I-Beam Girder with Dark-Ink Cel Outline & Lime Aura!
      ctx.translate(p.x, p.y);
      ctx.rotate(now / 85);
      ctx.strokeStyle = 'rgba(163, 230, 53, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 1.3); ctx.stroke();
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 2.4;
      ctx.fillRect(-22, -10, 44, 5);
      ctx.fillRect(-22, 5, 44, 5);
      ctx.fillRect(-18, -5, 36, 10);
      ctx.strokeRect(-22, -10, 44, 20);
      ctx.fillStyle = '#a3e635';
      ctx.fillRect(-20, -9, 40, 2);
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      for (let rx = -14; rx <= 14; rx += 7) {
        ctx.moveTo(rx + 2, 0);
        ctx.arc(rx, 0, 2, 0, Math.PI * 2);
      }
      ctx.fill();
    } else if (p.type === 'scrapGear') {
      // Peridot: Levitated Iron Cog / Gear with Dark-Ink Cel Outline & Ferrokinetic Ring!
      ctx.translate(p.x, p.y);
      ctx.rotate(now / 55);
      const r = p.radius || 18;
      ctx.strokeStyle = 'rgba(163, 230, 53, 0.65)';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(0, 0, r * 1.24, 0, Math.PI * 1.35); ctx.stroke();
      ctx.fillStyle = '#64748b';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 2.2;
      for (let t = 0; t < 6; t++) {
        const ga = (Math.PI / 3) * t;
        const tx = Math.cos(ga) * (r * 0.86) - 4, ty = Math.sin(ga) * (r * 0.86) - 4;
        ctx.fillRect(tx, ty, 8, 8);
        ctx.strokeRect(tx, ty, 8, 8);
      }
      ctx.fillStyle = '#475569';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#a3e635';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#151026';
      ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, Math.PI * 2); ctx.fill();
    } else if (p.type === 'trashLid') {
      // Peridot: Corrugated Metal Trash Can Lid with Dark-Ink Cel Outline & Telekinetic Rim!
      ctx.translate(p.x, p.y);
      ctx.rotate(now / 48);
      const r = p.radius || 20;
      ctx.strokeStyle = 'rgba(163, 230, 53, 0.68)';
      ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.arc(0, 0, r * 1.2, 0, Math.PI * 1.3); ctx.stroke();
      ctx.fillStyle = '#94a3b8';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 1.6;
      ctx.fillRect(-8, -3.5, 16, 7);
      ctx.strokeRect(-8, -3.5, 16, 7);
    } else if (p.type === 'flaskRobonoid') {
      // Peridot: Show-Accurate Homeworld Flask Robonoid with Cel Outline, Tripod Legs & Scanner Visor!
      const r = p.radius || 18;
      const bobR = Math.sin(now / 80) * 3;
      ctx.translate(p.x, p.y - 12 + bobR);
      // 3 articulated tripod legs (batched into 1 path!)
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-5.5, r * 0.5); ctx.lineTo(-12.65, r * 1.15);
      ctx.moveTo(0, r * 0.5); ctx.lineTo(0, r * 1.15);
      ctx.moveTo(5.5, r * 0.5); ctx.lineTo(12.65, r * 1.15);
      ctx.stroke();
      // Spherical green chassis + dark-ink cel outline + meridian seam
      ctx.fillStyle = '#65a30d';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#a3e635';
      ctx.beginPath(); ctx.arc(-r * 0.2, -r * 0.25, r * 0.48, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#365314';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-r + 2, 0); ctx.lineTo(r - 2, 0); ctx.stroke();
      // Glowing Homeworld cyan scanner eye
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(5, -3, 6.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(6.5, -4.5, 2.5, 0, Math.PI * 2); ctx.fill();
    } else if (p.type === 'hydroFist') {
      const dir = (p.vx >= 0 ? 1 : -1);
      ctx.translate(p.x, p.y);
      ctx.scale(dir, 1);
      // Swirling Water Smear Trail & Sea-Spray Droplets
      ctx.fillStyle = 'rgba(56, 189, 248, 0.52)';
      ctx.beginPath();
      ctx.moveTo(-22, -14);
      ctx.lineTo(-56, 0);
      ctx.lineTo(-22, 14);
      ctx.closePath();
      ctx.fill();
      // Giant Surging Hydro Fist with Dark-Ink Cel Outline
      ctx.fillStyle = 'rgba(14, 165, 233, 0.90)';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 2.8;
      // Palm / Wrist
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-24, -16, 26, 32, 6);
      else ctx.rect(-24, -16, 26, 32);
      ctx.fill();
      ctx.stroke();
      // Clenched Knuckles
      ctx.beginPath();
      ctx.arc(10, -10, 10, 0, Math.PI * 2);
      ctx.arc(14, 0, 11, 0, Math.PI * 2);
      ctx.arc(10, 10, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Crisp cyan-white foam highlight along leading edge
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(14, 0, 8, -Math.PI * 0.4, Math.PI * 0.4);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-34, -8, 3, 0, Math.PI * 2);
      ctx.moveTo(-27.5, 10);
      ctx.arc(-30, 10, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.type === 'tidalWave') {
      const dir = (p.facing || (p.vx >= 0 ? 1 : -1));
      const waveHeight = p.height || 145;
      const waveWidth = p.width || 95;
      const groundLevel = (typeof p.y === 'number') ? (p.y + 65) : (this.groundY || 520);

      ctx.translate(p.x, groundLevel);
      ctx.scale(dir, 1);

      // 1. Deep Ocean Base Surge with Crisp Dark-Ink Cel Outline
      const curl = Math.sin(now / 70) * 8;
      ctx.fillStyle = 'rgba(2, 132, 199, 0.92)';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-waveWidth * 0.5, 0);
      ctx.quadraticCurveTo(-waveWidth * 0.2, -waveHeight * 0.55, waveWidth * 0.3 + curl, -waveHeight);
      ctx.quadraticCurveTo(waveWidth * 0.6 + curl, -waveHeight * 0.8, waveWidth * 0.5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 2. Luminous Cerulean Inner Wave & Current Ribbon
      ctx.fillStyle = 'rgba(56, 189, 248, 0.82)';
      ctx.beginPath();
      ctx.moveTo(-waveWidth * 0.4, 0);
      ctx.quadraticCurveTo(-waveWidth * 0.1, -waveHeight * 0.5, waveWidth * 0.22 + curl, -waveHeight * 0.92);
      ctx.quadraticCurveTo(waveWidth * 0.45 + curl, -waveHeight * 0.75, waveWidth * 0.35, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-waveWidth * 0.25, -14);
      ctx.quadraticCurveTo(0, -waveHeight * 0.45, waveWidth * 0.26 + curl, -waveHeight * 0.74);
      ctx.stroke();

      // 3. Cel-Outlined Frothing White Wave Lip & Curling Crest
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(waveWidth * 0.32 + curl, -waveHeight + 8, 16, 0, Math.PI * 2);
      ctx.arc(waveWidth * 0.18 + curl, -waveHeight + 14, 13, 0, Math.PI * 2);
      ctx.arc(waveWidth * 0.46 + curl, -waveHeight + 20, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 4. Flying Sea Spray & Water Beads (batched into 1 path!)
      ctx.fillStyle = '#bae6fd';
      ctx.beginPath();
      for (let s = 0; s < 6; s++) {
        const sa = (now / 90) + s * 1.1;
        const sx = waveWidth * 0.35 + Math.cos(sa) * (20 + s * 3);
        const sy = -waveHeight + 12 + Math.sin(sa) * (14 + s * 2);
        ctx.moveTo(sx + 3.5, sy);
        ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
      }
      ctx.fill();

      // 5. Surging Foam Tide on Ground
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.fillRect(-waveWidth * 0.6, -8, waveWidth * 1.2, 8);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-waveWidth * 0.4, -14, waveWidth * 0.9, 5);
    } else if (p.type === 'pearlLaser' || p.type === 'comboSpearFlurry') {
      // Pearl: Tapered Cyan Ribbon-Spear Lance Beam + Dark-Ink Spearhead Tip & Mach Shock Rings!
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.atan2(p.vy || 0, p.vx || 1));
      if (glow) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.36)';
        ctx.beginPath();
        ctx.moveTo(-40, -10); ctx.lineTo(44, 0); ctx.lineTo(-40, 10);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-34, -6); ctx.lineTo(20, -4.5); ctx.lineTo(48, 0); ctx.lineTo(20, 4.5); ctx.lineTo(-34, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-26, -2.5); ctx.lineTo(42, 0); ctx.lineTo(-26, 2.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(-10, 0, 4, 11.5, 0, 0, Math.PI * 2);
      ctx.ellipse(14, 0, 3.5, 9.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      this._drawCelStar(ctx, 38, 0, 4, 10.5, 3.2);
    } else if (p.type === 'holoPearl') {
      const dir = (p.facing || (p.vx >= 0 ? 1 : -1));
      ctx.translate(p.x, p.y);
      ctx.scale(dir, 1);
      // --- SHOW-ACCURATE HOLO-PEARL TRAINING CLONE ("Steven the Sword Fighter") ---
      // Full-sized sky-blue translucent sparring clone of Pearl in a classic fencing lunge!
      const holoAlpha = 0.78 + Math.sin(now / 45) * 0.12;
      const holoBody = p.isOverdrive ? `rgba(244, 114, 182, ${holoAlpha})` : `rgba(56, 189, 248, ${holoAlpha})`;
      const holoOutline = p.isOverdrive ? '#f472b6' : '#67e8f9';
      const holoStar = p.isOverdrive ? '#ffffff' : '#e0f2fe';

      this.ctx.fillStyle = holoBody;
      this.ctx.strokeStyle = holoOutline;
      this.ctx.lineWidth = 1.8;

      // 1. Deep Fencing Lunge Stance: Legs & Ballet Flats
      // Back leg extended straight behind (-X)
      this.ctx.beginPath();
      this.ctx.moveTo(-4, -12);
      this.ctx.lineTo(-24, 24);
      this.ctx.lineTo(-20, 24);
      this.ctx.lineTo(-1, -12);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();
      // Back ballet slipper
      this.ctx.fillRect(-28, 22, 9, 4);

      // Front leg bent forward in dynamic lunge (+X)
      this.ctx.beginPath();
      this.ctx.moveTo(4, -12);
      this.ctx.lineTo(14, 8);
      this.ctx.lineTo(12, 24);
      this.ctx.lineTo(7, 24);
      this.ctx.lineTo(9, 8);
      this.ctx.lineTo(0, -12);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();
      // Front ballet slipper
      this.ctx.fillRect(7, 22, 11, 4);

      // 2. Slender Fencing Tunic & Sash
      this.ctx.beginPath();
      this.ctx.moveTo(-8, -44);
      this.ctx.lineTo(10, -44);
      this.ctx.lineTo(12, -14);
      this.ctx.lineTo(-10, -14);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      // Bold 5-Pointed Star on tunic
      this.ctx.fillStyle = holoStar;
      this.ctx.beginPath();
      const stX = 1, stY = -30, stR = 5.5;
      for (let s = 0; s < 5; s++) {
        const a = (Math.PI * 2 / 5) * s - Math.PI / 2;
        const x1 = stX + Math.cos(a) * stR;
        const y1 = stY + Math.sin(a) * stR;
        if (s === 0) this.ctx.moveTo(x1, y1); else this.ctx.lineTo(x1, y1);
        const aMid = a + Math.PI / 5;
        this.ctx.lineTo(stX + Math.cos(aMid) * (stR * 0.45), stY + Math.sin(aMid) * (stR * 0.45));
      }
      this.ctx.closePath();
      this.ctx.fill();

      // Floating Chiffon Sash trailing behind (-X)
      this.ctx.strokeStyle = holoOutline;
      this.ctx.lineWidth = 2.2;
      this.ctx.beginPath();
      this.ctx.moveTo(-10, -18);
      this.ctx.quadraticCurveTo(-22, -12, -26, 0);
      this.ctx.stroke();

      // 3. Slender Neck & Head with Conical Hair Point pointing BACK (-X)
      this.ctx.fillStyle = holoBody;
      this.ctx.strokeStyle = holoOutline;
      this.ctx.lineWidth = 1.8;
      // Neck
      this.ctx.fillRect(-2, -52, 5, 8);
      // Head
      this.ctx.beginPath();
      this.ctx.ellipse(0, -60, 11, 12, 0, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.stroke();

      // Conical Pixie Hair Point sweeping cleanly BACKWARD (-X)
      this.ctx.beginPath();
      this.ctx.moveTo(2, -70);
      this.ctx.quadraticCurveTo(-8, -72, -22, -62);
      this.ctx.quadraticCurveTo(-11, -54, -4, -53);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      // Sharp Pointed Nose pointing cleanly FORWARD (+X)
      this.ctx.beginPath();
      this.ctx.moveTo(6, -60);
      this.ctx.lineTo(15, -57);
      this.ctx.lineTo(6, -55);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      // Forehead Luminous Pearl Gem with glowing lens flare!
      this.ctx.fillStyle = '#ffffff';
      this.ctx.strokeStyle = '#e0f2fe';
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      this.ctx.ellipse(2, -67, 3.5, 5.5, 0.15, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.stroke();

      // Robotic / Fencing Hologram Anime Eye
      this.ctx.fillStyle = '#ffffff';
      this.ctx.beginPath();
      this.ctx.ellipse(4, -59, 3.2, 4.2, 0, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.fillStyle = holoOutline;
      this.ctx.beginPath();
      this.ctx.arc(4.5, -59, 1.8, 0, Math.PI * 2);
      this.ctx.fill();

      // 4. Horizontal Holographic Scanline Interference Stripes (batched into 1 path!)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let y = -68; y <= 22; y += 6) {
        ctx.moveTo(-22, y);
        ctx.lineTo(24, y);
      }
      ctx.stroke();

      // 5. GLOWING SILVER-CYAN FENCING RAPIER (Real weapon size: Bell Guard + Long Blade! Outer restore resets transform)
      ctx.translate(12, -26); // Extended fencing hand

      // Cup / Bell Guard
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = holoOutline;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Long, piercing rapier blade thrusting straight forward (+X)
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(52, 0); // 46px long rapier blade!
      ctx.stroke();

      // Piercing needle tip & energy sparks
      ctx.fillStyle = '#67e8f9';
      ctx.beginPath();
      ctx.moveTo(52, 0);
      ctx.lineTo(46, -2);
      ctx.lineTo(46, 2);
      ctx.closePath();
      ctx.fill();
    } else if (p.type === 'purpleGeyser') {
      // Amethyst Violet Crystalline Energy Geyser (Spectacular Rising Volcanic Pillar!)
      const progress = 1 - Math.max(0, p.life / (p.maxLife || 0.60));
      // Rapid upward explosion (0-0.3), peak vibration (0.3-0.7), dissipating fade (0.7-1.0)
      let surgeH;
      if (progress < 0.28) {
        surgeH = (progress / 0.28) * 135;
      } else if (progress < 0.72) {
        surgeH = 135 + Math.sin(now / 30) * 8;
      } else {
        surgeH = Math.max(0, ((1 - progress) / 0.28) * 135);
      }

      const surgeW = 60;
      const gx = p.x;
      const gy = (typeof p.y === 'number' ? p.y : (this.groundY - 60)) + (p.height || 120) * 0.5; // Bottom flush with slam elevation

      // 1. Violet Ground Rupture Glow & Fissure Cracks
      this.ctx.fillStyle = 'rgba(168, 85, 247, 0.55)';
      this.ctx.beginPath();
      if (this.ctx.ellipse) this.ctx.ellipse(gx, gy, 46, 14, 0, 0, Math.PI * 2);
      else this.ctx.arc(gx, gy, 36, 0, Math.PI * 2);
      this.ctx.fill();

      // Ground crack lines
      this.ctx.strokeStyle = '#fde047';
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      this.ctx.moveTo(gx - 32, gy);
      this.ctx.lineTo(gx - 12, gy + 4);
      this.ctx.lineTo(gx + 14, gy - 2);
      this.ctx.lineTo(gx + 34, gy + 3);
      this.ctx.stroke();

      // 2. Zero-Alloc Layered Crystalline Energy Column (replaces createLinearGradient)
      ctx.fillStyle = '#7e22ce';
      ctx.beginPath();
      ctx.moveTo(gx - surgeW * 0.5, gy);
      ctx.lineTo(gx - surgeW * 0.38, gy - surgeH * 0.5);
      ctx.lineTo(gx - surgeW * 0.48, gy - surgeH * 0.72);
      ctx.lineTo(gx, gy - surgeH);
      ctx.lineTo(gx + surgeW * 0.48, gy - surgeH * 0.72);
      ctx.lineTo(gx + surgeW * 0.38, gy - surgeH * 0.5);
      ctx.lineTo(gx + surgeW * 0.5, gy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#c084fc';
      ctx.beginPath();
      ctx.moveTo(gx - surgeW * 0.28, gy);
      ctx.lineTo(gx - surgeW * 0.22, gy - surgeH * 0.65);
      ctx.lineTo(gx, gy - surgeH);
      ctx.lineTo(gx + surgeW * 0.22, gy - surgeH * 0.65);
      ctx.lineTo(gx + surgeW * 0.28, gy);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Inner Core Glow
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.moveTo(gx - 10, gy);
      ctx.lineTo(gx, gy - surgeH * 0.85);
      ctx.lineTo(gx + 10, gy);
      ctx.closePath();
      ctx.fill();

      // 3. Twin Crackling Lightning Zig-Zags
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(gx - 8, gy - 12);
      ctx.lineTo(gx + 14, gy - surgeH * 0.35);
      ctx.lineTo(gx - 12, gy - surgeH * 0.65);
      ctx.lineTo(gx + 6, gy - surgeH * 0.95);
      ctx.stroke();

      ctx.strokeStyle = '#e9d5ff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(gx + 8, gy - 8);
      ctx.lineTo(gx - 10, gy - surgeH * 0.4);
      ctx.lineTo(gx + 12, gy - surgeH * 0.7);
      ctx.stroke();

      // 4. Glowing Quartz Star at peak
      ctx.fillStyle = '#ffffff';
      this._drawCelStar(ctx, gx, gy - surgeH, 4, 12, 4.5);
    } else if (p.type === 'moltenShockwave') {
      const fissureW = p.width || 220;
      ctx.translate(p.x, p.y);
      ctx.fillStyle = 'rgba(234, 88, 12, 0.58)';
      ctx.beginPath();
      ctx.ellipse(0, 4, fissureW * 0.52, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-fissureW * 0.46, -4, fissureW * 0.92, 8);
      // Batched magma spikes (2 passes instead of 18!)
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      for (let s = -fissureW * 0.44; s <= fissureW * 0.44; s += 24) {
        const spikeHeight = 20 + Math.sin(s * 0.2 + now * 0.015) * 12;
        ctx.moveTo(s - 11, 5); ctx.lineTo(s, -spikeHeight); ctx.lineTo(s + 11, 5);
        ctx.closePath();
      }
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      for (let s = -fissureW * 0.44; s <= fissureW * 0.44; s += 24) {
        const spikeHeight = 20 + Math.sin(s * 0.2 + now * 0.015) * 12;
        ctx.moveTo(s - 4, 3); ctx.lineTo(s, -spikeHeight * 0.72); ctx.lineTo(s + 4, 3);
        ctx.closePath();
      }
      ctx.fill();
    } else if (p.type === 'roseShockwave' || p.type === 'comboRosePulse' || p.type === 'comboRoseThorn') {
      // Steven / Rose: Rotating Rose-Petal Shockwave Mandala + Cel-Inked Petals & Star Core!
      const mandalaR = (p.width || (p.radius ? p.radius * 2.2 : 170)) * 0.5;
      ctx.translate(p.x, p.y);
      ctx.rotate(now / 190);
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.arc(0, 0, mandalaR * 0.9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.92)';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, mandalaR * 0.68, 0, Math.PI * 2);
      ctx.stroke();
      // 8 Cel-Inked Rose Petals batched into 2 color passes (zero nested save/restore!)
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 1.8;
      const petR = mandalaR * 0.5, petRx = mandalaR * 0.38, petRy = mandalaR * 0.18;
      for (let pass = 0; pass < 2; pass++) {
        ctx.fillStyle = (pass === 0) ? 'rgba(251, 207, 232, 0.84)' : 'rgba(253, 164, 175, 0.84)';
        ctx.beginPath();
        for (let i = pass; i < 8; i += 2) {
          const angle = (i * Math.PI * 2) / 8;
          const px = Math.cos(angle) * petR, py = Math.sin(angle) * petR;
          ctx.moveTo(px + Math.cos(angle) * petRx, py + Math.sin(angle) * petRx);
          ctx.ellipse(px, py, petRx, petRy, angle, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#fde047';
      this._drawCelStar(ctx, 0, 0, 5, mandalaR * 0.30, mandalaR * 0.13);
      ctx.fillStyle = '#ffffff';
      this._drawCelStar(ctx, 0, 0, 5, mandalaR * 0.18, mandalaR * 0.08);
    } else if (p.type === 'magneticVortex' || p.type === 'comboMagneticBurst') {
      // Peridot: Zero-Alloc Homeworld Hexagonal EMP Vortex + Counter-Rotating Arcs!
      const radius = (p.width || (p.radius ? p.radius * 2.4 : 200)) * 0.5;
      ctx.translate(p.x, p.y);
      const rot = now / 90;
      if (glow) {
        ctx.fillStyle = 'rgba(132, 204, 22, 0.20)';
        ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(217, 249, 157, 0.26)';
      ctx.beginPath(); ctx.arc(0, 0, radius * 0.58, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#84cc16';
      ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.arc(0, 0, radius * 0.86, rot, rot + Math.PI * 1.55); ctx.stroke();
      ctx.strokeStyle = '#ecfccb';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 0, radius * 0.52, -rot * 1.4, -rot * 1.4 + Math.PI * 1.45); ctx.stroke();
      // Rotating Homeworld diamond-hex reticle
      ctx.rotate(rot * 0.4);
      ctx.strokeStyle = '#a3e635';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let h = 0; h < 6; h++) {
        const a = (h * Math.PI) / 3;
        if (h === 0) ctx.moveTo(Math.cos(a) * radius * 0.7, Math.sin(a) * radius * 0.7);
        else ctx.lineTo(Math.cos(a) * radius * 0.7, Math.sin(a) * radius * 0.7);
      }
      ctx.closePath();
      ctx.stroke();
    } else if (p.type === 'seismicShockwave' || p.type === 'giantGauntletSlam' || p.type === 'comboGauntletQuake' || p.type === 'comboSeismicSlam') {
      // Garnet / Jasper: Tectonic Seismic Quake Crest + Rising Shards!
      const w = p.width || 220;
      ctx.translate(p.x, p.y + 8);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
      ctx.beginPath(); ctx.ellipse(0, 0, w * 0.52, 24, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(0, 0, w * 0.5, 22, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(0, 0, w * 0.34, 14, 0, 0, Math.PI * 2); ctx.stroke();
      // Batched rising seismic shards (2 passes instead of 18!)
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      for (let s = -w * 0.4; s <= w * 0.4; s += 22) {
        const sh = 18 + Math.abs(Math.sin(s * 0.1 + now * 0.01)) * 16;
        ctx.moveTo(s - 6, 0); ctx.lineTo(s, -sh); ctx.lineTo(s + 6, 0); ctx.closePath();
      }
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      for (let s = -w * 0.4; s <= w * 0.4; s += 22) {
        const sh = 18 + Math.abs(Math.sin(s * 0.1 + now * 0.01)) * 16;
        ctx.moveTo(s - 2.5, 0); ctx.lineTo(s, -sh * 0.72); ctx.lineTo(s + 2.5, 0); ctx.closePath();
      }
      ctx.fill();
    } else if (p.type === 'comboTidalLash') {
      // Lapis Lazuli: Curling Hydro-Dragon Crescent Wave!
      const rad = p.radius || 38;
      ctx.translate(p.x, p.y);
      ctx.scale((p.vx < 0 || p.facing < 0) ? -1 : 1, 1);
      this._drawCelCrescent(ctx, rad, '#0284c7', '#38bdf8', '#e0f2fe');
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-rad * 0.45, -rad * 0.5, 5, 0, Math.PI * 2);
      ctx.arc(-rad * 0.65, rad * 0.35, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.type === 'bubbleShockwave') {
      // Steven: Zero-Alloc Rose-Bubble Force Dome Pulse!
      const w = p.width || 140;
      ctx.translate(p.x, p.y);
      ctx.fillStyle = 'rgba(255, 96, 151, 0.30)';
      ctx.beginPath(); ctx.ellipse(0, 0, w * 0.5, 34, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.beginPath(); ctx.ellipse(0, 0, w * 0.28, 18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ff94ba';
      ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.ellipse(0, 0, w * 0.5, 34, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(0, 0, w * 0.34, 22, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (p.type === 'enemyAcid') {
      // Zero-Alloc Corrupted Acid Glob: Glowing Toxic Comet + Bubbling Neon Core!
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.atan2(p.vy || 0, p.vx || 1));
      const r = p.radius || 10;
      ctx.fillStyle = 'rgba(34, 197, 94, 0.42)';
      ctx.beginPath(); ctx.moveTo(0, -r * 0.85); ctx.lineTo(-r * 2.8, 0); ctx.lineTo(0, r * 0.85); ctx.closePath(); ctx.fill();
      ctx.fillStyle = p.color || '#16a34a';
      ctx.strokeStyle = '#bbf7d0';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(0, 0, r * 1.15, r * 0.9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#4ade80';
      ctx.beginPath(); ctx.ellipse(r * 0.15, -r * 0.1, r * 0.72, r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#dcfce7';
      ctx.beginPath();
      ctx.arc(r * 0.3, -r * 0.2, r * 0.28, 0, Math.PI * 2);
      ctx.arc(-r * 1.5, -r * 0.35, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.type === 'enemyIce') {
      // Zero-Alloc Faceted Glacial Icicle Spear!
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.atan2(p.vy || 0, p.vx || 1));
      const r = p.radius || 11;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.34)';
      ctx.beginPath();
      ctx.moveTo(r * 1.6, 0); ctx.lineTo(-r * 2.2, -r * 0.75); ctx.lineTo(-r * 1.6, 0); ctx.lineTo(-r * 2.2, r * 0.75);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#0284c7';
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(r * 1.9, 0); ctx.lineTo(0, -r * 0.72); ctx.lineTo(-r * 1.4, 0); ctx.lineTo(0, r * 0.72);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#bae6fd';
      ctx.beginPath();
      ctx.moveTo(r * 1.9, 0); ctx.lineTo(0, -r * 0.72); ctx.lineTo(0, 0);
      ctx.closePath(); ctx.fill();
    } else if (p.type === 'enemyShard') {
      // Upgraded Razor Crystal / Feather / Molten Cinder Shard with Spinning Facets & Motion Trail!
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.atan2(p.vy || 0, p.vx || 1));
      const r = p.radius || 11;
      const col = p.color || '#f43f5e';
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.38;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.7); ctx.lineTo(-r * 2.8, 0); ctx.lineTo(0, r * 0.7);
      ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = col;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(r * 1.65, 0); ctx.lineTo(r * 0.15, -r * 0.8); ctx.lineTo(-r * 1.1, 0); ctx.lineTo(r * 0.15, r * 0.8);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(r * 1.2, 0); ctx.lineTo(0, -r * 0.3); ctx.lineTo(-r * 0.4, 0); ctx.lineTo(0, r * 0.3);
      ctx.closePath(); ctx.fill();
    } else if (p.type === 'enemyLaser') {
      // Upgraded Homeworld / White Diamond High-Intensity Plasma Judgement Beam!
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.atan2(p.vy || 0, p.vx || 1));
      const r = p.radius || 12;
      const col = p.color || '#38bdf8';
      const isWhite = (col === '#ffffff' || col === '#f8fafc');
      const len = r * 3.4;
      ctx.fillStyle = isWhite ? 'rgba(226, 232, 240, 0.55)' : col;
      ctx.globalAlpha = isWhite ? 0.8 : 0.45;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-len * 0.6, -r * 0.9, len * 1.2, r * 1.8, r * 0.9);
      else ctx.rect(-len * 0.6, -r * 0.9, len * 1.2, r * 1.8);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-len * 0.48, -r * 0.42, len * 1.04, r * 0.84, r * 0.42);
      else ctx.rect(-len * 0.48, -r * 0.42, len * 1.04, r * 0.84);
      ctx.fill();
      ctx.strokeStyle = isWhite ? '#ffffff' : col;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(len * 0.25, 0, r * 0.38, r * 1.15, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.type === 'enemyMeleeHit') {
      // Crisp enemy melee slash arc (crimson if unblockable, gold/enemy-colored if parryable/blockable)
      ctx.translate(p.x, p.y);
      const dir = (p.facing || (p.followEnemy ? p.followEnemy.facing : 1) || 1);
      ctx.scale(dir, 1);
      const r = Math.max(24, (p.width || 56) * 0.48);
      const col = p.unblockable ? '#ef4444' : (p.color || '#facc15');
      ctx.strokeStyle = col;
      ctx.lineWidth = p.unblockable ? 7 : 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-r * 0.25, 0, r, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(-r * 0.25, 0, r * 0.88, -Math.PI * 0.38, Math.PI * 0.38);
      ctx.stroke();
    } else if (p.type === 'assistStrike') {
      // Tag-Team Partner Assist: Cel-Inked Starlight Comet Slash + Speed-Smear Ribbon Tail!
      const r = p.radius || 22;
      const col = p.color || '#38bdf8';
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.atan2(p.vy || 0, p.vx || 1));
      // Speed-smear tail cone & streaks
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.42;
      ctx.beginPath();
      ctx.moveTo(r * 0.4, -r * 0.72);
      ctx.lineTo(-r * 2.5, 0);
      ctx.lineTo(r * 0.4, r * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      // Cel-inked diamond spear-star head
      ctx.fillStyle = col;
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(r * 1.35, 0);
      ctx.lineTo(0, -r * 0.78);
      ctx.lineTo(-r * 0.85, 0);
      ctx.lineTo(0, r * 0.78);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // White-hot star core & glint
      ctx.fillStyle = '#ffffff';
      this._drawCelStar(ctx, r * 0.1, 0, 4, r * 0.62, r * 0.22);
      ctx.fillStyle = '#fde047';
      this._drawCelStar(ctx, r * 1.25, 0, 4, 8, 2.5);
    } else if (p.type === 'plungeShockwave') {
      // Aerial Meteor Plunge / Tag-In Entry Shockwave: Cel-Inked Impact Ring + Radial Spikes!
      const w = p.width || (p.radius ? p.radius * 3.2 : 160);
      const col = p.color || '#fde047';
      ctx.translate(p.x, p.y);
      ctx.fillStyle = 'rgba(253, 224, 71, 0.24)';
      ctx.beginPath(); ctx.ellipse(0, 0, w * 0.52, 22, 0, 0, Math.PI * 2); ctx.fill();
      // Outer dark-ink cel border + colored shockwave ring
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 5.2;
      ctx.beginPath(); ctx.ellipse(0, 0, w * 0.5, 18, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.stroke();
      // Inner white core ring & upward kinetic spikes
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(0, 0, w * 0.30, 10, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = col;
      ctx.strokeStyle = '#151026';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (const sx of [-w * 0.34, -w * 0.14, w * 0.14, w * 0.34]) {
        const sh = 16 + Math.abs(sx) * 0.12;
        ctx.moveTo(sx - 6, 0); ctx.lineTo(sx, -sh); ctx.lineTo(sx + 6, 0);
        ctx.closePath();
      }
      ctx.fill();
      ctx.stroke();
    } else if (p.type === 'enemyShockwave') {
      // Upgraded Boss Seismic / Elemental Ground Shockwave Surge!
      ctx.translate(p.x, p.y);
      const dir = (p.vx < 0 ? -1 : 1);
      ctx.scale(dir, 1);
      const col = p.color || '#f97316';
      const w = p.width || ((p.radius || 28) * 2.8);
      const h = p.height || ((p.radius || 28) * 1.4);
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.42;
      ctx.beginPath();
      ctx.ellipse(0, h * 0.25, w * 0.52, h * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = col;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-w * 0.48, h * 0.35); ctx.lineTo(-w * 0.22, -h * 0.35);
      ctx.lineTo(-w * 0.04, h * 0.02); ctx.lineTo(w * 0.16, -h * 0.65);
      ctx.lineTo(w * 0.32, -h * 0.18); ctx.lineTo(w * 0.48, h * 0.35);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else {
      // Zero-Alloc Cel Energy Star-Orb Fallback
      const r = p.radius || 14;
      ctx.translate(p.x, p.y);
      if (glow) {
        ctx.globalAlpha = 0.32;
        ctx.fillStyle = p.color || '#ffcf33';
        ctx.beginPath(); ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = p.color || '#ffcf33';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      this._drawCelStar(ctx, 0, 0, 4, r * 0.68, r * 0.24);
    }
    ctx.restore();
  }
});
