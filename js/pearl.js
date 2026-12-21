(function (global) {
  'use strict';

  const YuhaApp = global.YuhaApp = global.YuhaApp || {};

  const micaTileCache = new Map();
  const pearlBrushTileCache = new Map();
  const crayonDabCache = new Map();
  const sprayPuffCache = new Map();
  let glintSpriteCanvas = null;

  function getGlintSprite() {
    if (glintSpriteCanvas) return glintSpriteCanvas;
    const S = 32;
    const c = document.createElement('canvas');
    c.width = S;
    c.height = S;
    const ctx = c.getContext('2d');
    const cx = S / 2;
    const cy = S / 2;
    const r = 10;

    const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 1.5);
    halo.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    halo.addColorStop(0.42, 'rgba(255, 255, 255, 0.34)');
    halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.quadraticCurveTo(cx, cy, cx + r, cy);
    ctx.quadraticCurveTo(cx, cy, cx, cy + r);
    ctx.quadraticCurveTo(cx, cy, cx - r, cy);
    ctx.quadraticCurveTo(cx, cy, cx, cy - r);
    ctx.closePath();
    ctx.fill();

    glintSpriteCanvas = c;
    return c;
  }

  function drawFastGlint(ctx, cx, cy, r, alpha) {
    const sprite = getGlintSprite();
    const span = r * 3.1;
    const prevAlpha = ctx.globalAlpha;
    if (alpha !== undefined && alpha < 1) ctx.globalAlpha = prevAlpha * alpha;
    ctx.drawImage(sprite, cx - span * 0.5, cy - span * 0.5, span, span);
    ctx.globalAlpha = prevAlpha;
  }

  function getSprayPuffSprite(colorHex, isPearl) {
    const key = `${colorHex}_${isPearl ? 1 : 0}`;
    let c = sprayPuffCache.get(key);
    if (c) return c;

    const S = 64;
    c = document.createElement('canvas');
    c.width = S;
    c.height = S;
    const ctx = c.getContext('2d');
    const rgb = hexToRgb(colorHex);
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, rgbToRgba(rgb, isPearl ? 0.17 : 0.14));
    g.addColorStop(0.55, rgbToRgba(rgb, 0.06));
    g.addColorStop(1, rgbToRgba(rgb, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);

    if (sprayPuffCache.size > 60) sprayPuffCache.clear();
    sprayPuffCache.set(key, c);
    return c;
  }

  /**
   * Pre-rendered set of 4 organic oil-pastel / pearl crayon dab sprites.
   * Blitting these via drawImage is ~50x faster than filling hundreds of pattern ellipses per pointermove.
   */
  function getCrayonDabSet(colorObj, width, isPearl) {
    const quantizedW = Math.max(12, Math.round(width / 2) * 2);
    const key = `${colorObj.hex}_${quantizedW}_${isPearl ? 1 : 0}`;
    let set = crayonDabCache.get(key);
    if (set) return set;

    const size = Math.ceil(quantizedW * 1.45);
    const half = size / 2;
    const rad = quantizedW * 0.54;
    const baseRgb = hexToRgb(colorObj.hex);
    const shimmerRgb = hexToRgb(colorObj.shimmer || '#ffffff');
    const tintRgb = hexToRgb(colorObj.tint || colorObj.shimmer || '#ffffff');
    const luminousHex = rgbToRgba(mixRgb(baseRgb, shimmerRgb, 0.42), 1);
    const rand = makePrng(key);

    set = [];
    for (let v = 0; v < 4; v++) {
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');

      const grains = Math.max(26, Math.round(quantizedW * 2.1));
      for (let i = 0; i < grains; i++) {
        const ang = rand() * Math.PI * 2;
        const r = rad * Math.sqrt(rand());
        const gx = half + Math.cos(ang) * r;
        const gy = half + Math.sin(ang) * r;
        const gr = 1.3 + rand() * Math.max(2.0, quantizedW * 0.14);

        if (isPearl && rand() < 0.34) {
          ctx.fillStyle = luminousHex;
        } else {
          ctx.fillStyle = colorObj.hex;
        }
        ctx.globalAlpha = 0.24 + rand() * 0.52;
        ctx.beginPath();
        ctx.ellipse(gx, gy, gr * 1.25, gr * 0.85, ang, 0, Math.PI * 2);
        ctx.fill();
      }

      /* Baked silky pearl sheen + ultra-fine mica dust for Pearl Crayon */
      if (isPearl) {
        const sheen = ctx.createRadialGradient(
          half - rad * 0.22, half - rad * 0.22, 0,
          half, half, rad * 1.05
        );
        sheen.addColorStop(0, rgbToRgba(shimmerRgb, 0.34));
        sheen.addColorStop(0.55, rgbToRgba(tintRgb, 0.14));
        sheen.addColorStop(1, rgbToRgba(shimmerRgb, 0));
        ctx.globalCompositeOperation = 'source-atop';
        ctx.globalAlpha = 1;
        ctx.fillStyle = sheen;
        ctx.fillRect(0, 0, size, size);

        const specks = Math.max(10, Math.round(quantizedW * 0.55));
        for (let i = 0; i < specks; i++) {
          const sx = half + (rand() - 0.5) * rad * 1.7;
          const sy = half + (rand() - 0.5) * rad * 1.7;
          const d = 1.0 + rand() * 1.2;
          ctx.fillStyle = i % 2 === 0 ? (colorObj.shimmer || '#ffffff') : '#ffffff';
          ctx.globalAlpha = 0.38 + rand() * 0.45;
          ctx.fillRect(sx, sy, d, d);
        }

        if (v % 2 === 0) {
          ctx.globalAlpha = 0.72;
          drawFastGlint(ctx, half + (rand() - 0.5) * rad, half + (rand() - 0.5) * rad, 2.2, 0.78);
        }
        ctx.globalCompositeOperation = 'source-over';
      }

      ctx.globalAlpha = 1;
      set.push(c);
    }

    if (crayonDabCache.size > 48) crayonDabCache.clear();
    crayonDabCache.set(key, set);
    return set;
  }

  function hexToRgb(hex) {
    const clean = (hex || '#ff5c9e').replace('#', '');
    const num = parseInt(clean, 16);
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255
    };
  }

  function rgbToRgba(rgb, alpha) {
    return `rgba(${Math.round(rgb.r)}, ${Math.round(rgb.g)}, ${Math.round(rgb.b)}, ${alpha})`;
  }

  function mixRgb(c1, c2, t) {
    return {
      r: c1.r + (c2.r - c1.r) * t,
      g: c1.g + (c2.g - c1.g) * t,
      b: c1.b + (c2.b - c1.b) * t
    };
  }

  function hslToHex(h, s, l) {
    const hh = ((h % 360) + 360) % 360;
    const ss = s / 100;
    const ll = l / 100;
    const c = (1 - Math.abs(2 * ll - 1)) * ss;
    const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
    const m = ll - c / 2;
    let r = 0, g = 0, b = 0;
    if (hh < 60) { r = c; g = x; }
    else if (hh < 120) { r = x; g = c; }
    else if (hh < 180) { g = c; b = x; }
    else if (hh < 240) { g = x; b = c; }
    else if (hh < 300) { r = x; b = c; }
    else { r = c; b = x; }
    const toHex = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }

  function getRainbowColorObj(hueDeg, isPearl) {
    const hex = hslToHex(hueDeg, isPearl ? 78 : 88, isPearl ? 68 : 60);
    const shimmer = hslToHex(hueDeg + 22, 85, 93);
    const tint = hslToHex(hueDeg - 30, 82, 84);
    return {
      name: isPearl ? '오팔 무지개 펄' : '무지개 마법',
      hex,
      shimmer,
      tint,
      isRainbow: true
    };
  }

  function makePrng(keyStr) {
    let seed = 2166136261;
    for (let i = 0; i < keyStr.length; i++) {
      seed ^= keyStr.charCodeAt(i);
      seed = Math.imul(seed, 16777619) >>> 0;
    }
    return function rand() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function drawSoftDiamondGlint(ctx, cx, cy, r, alpha) {
    ctx.save();
    /* Soft outer radial halo */
    const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 1.45);
    halo.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
    halo.addColorStop(0.45, `rgba(255, 255, 255, ${alpha * 0.35})`);
    halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.45, 0, Math.PI * 2);
    ctx.fill();

    /* Delicate thin 4-point specular glint */
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, alpha * 1.1)})`;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.quadraticCurveTo(cx, cy, cx + r, cy);
    ctx.quadraticCurveTo(cx, cy, cx, cy + r);
    ctx.quadraticCurveTo(cx, cy, cx - r, cy);
    ctx.quadraticCurveTo(cx, cy, cx, cy - r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /* Helper to draw wrapped across tile boundaries so tiling is 100% seamless */
  function drawWrapped(ts, x, y, pad, fn) {
    const offsetsX = [0];
    const offsetsY = [0];
    if (x < pad) offsetsX.push(ts);
    else if (x > ts - pad) offsetsX.push(-ts);
    if (y < pad) offsetsY.push(ts);
    else if (y > ts - pad) offsetsY.push(-ts);
    for (let i = 0; i < offsetsX.length; i++) {
      for (let j = 0; j < offsetsY.length; j++) {
        fn(x + offsetsX[i], y + offsetsY[j]);
      }
    }
  }

  /**
   * Transparent 256x256 seamless fine mica shimmer texture (NO dark speckles, NO hard seams).
   * Layered over a region-sized satin pearl gradient for realistic pearlescent gouache sheen.
   */
  function getMicaOverlayPattern(ctx, colorObj) {
    const key = colorObj.isRainbow ? 'rainbow_mica' : `${colorObj.hex}_${colorObj.shimmer}`;
    let tile = micaTileCache.get(key);
    if (tile) {
      return ctx.createPattern(tile, 'repeat');
    }

    const TS = 256;
    tile = document.createElement('canvas');
    tile.width = TS;
    tile.height = TS;
    const tctx = tile.getContext('2d');

    const baseRgb = hexToRgb(colorObj.hex);
    const shimmerRgb = hexToRgb(colorObj.shimmer || '#ffffff');
    const tintRgb = hexToRgb(colorObj.tint || colorObj.shimmer || '#ffffff');
    const richToneRgb = mixRgb(baseRgb, { r: 70, g: 35, b: 85 }, 0.22);
    const rand = makePrng(key);

    /* 1. Soft translucent satin clouds (seamless wrapped) for organic pearl depth */
    for (let i = 0; i < 16; i++) {
      const x = rand() * TS;
      const y = rand() * TS;
      const rad = 26 + rand() * 38;
      const isHighlight = i % 2 === 0;
      const cRgb = isHighlight ? mixRgb(shimmerRgb, tintRgb, rand()) : richToneRgb;
      const maxA = isHighlight ? 0.085 : 0.045;
      drawWrapped(TS, x, y, rad, (wx, wy) => {
        const g = tctx.createRadialGradient(wx, wy, 0, wx, wy, rad);
        g.addColorStop(0, rgbToRgba(cRgb, maxA));
        g.addColorStop(1, rgbToRgba(cRgb, 0));
        tctx.fillStyle = g;
        tctx.beginPath();
        tctx.arc(wx, wy, rad, 0, Math.PI * 2);
        tctx.fill();
      });
    }

    /* 2. Ultra-fine silky mica powder (high density, tiny, soft alpha) */
    for (let i = 0; i < 650; i++) {
      const x = rand() * TS;
      const y = rand() * TS;
      const r = 0.45 + rand() * 0.72;
      const pick = rand();
      const rgb = pick < 0.48 ? shimmerRgb : (pick < 0.82 ? tintRgb : { r: 255, g: 255, b: 255 });
      const a = 0.14 + rand() * 0.34;
      tctx.fillStyle = rgbToRgba(rgb, a);
      drawWrapped(TS, x, y, r + 1, (wx, wy) => {
        tctx.beginPath();
        tctx.arc(wx, wy, r, 0, Math.PI * 2);
        tctx.fill();
      });
    }

    /* 3. Delicate medium pearl micro-glints */
    for (let i = 0; i < 75; i++) {
      const x = rand() * TS;
      const y = rand() * TS;
      const r = 1.0 + rand() * 1.1;
      const a = 0.32 + rand() * 0.38;
      const rgb = i % 3 === 0 ? { r: 255, g: 255, b: 255 } : shimmerRgb;
      drawWrapped(TS, x, y, r * 2, (wx, wy) => {
        const g = tctx.createRadialGradient(wx, wy, 0, wx, wy, r * 1.6);
        g.addColorStop(0, rgbToRgba(rgb, a));
        g.addColorStop(1, rgbToRgba(rgb, 0));
        tctx.fillStyle = g;
        tctx.beginPath();
        tctx.arc(wx, wy, r * 1.6, 0, Math.PI * 2);
        tctx.fill();
      });
    }

    /* 4. Very sparse, refined specular diamond light-glints (only 8 per 256x256) */
    for (let i = 0; i < 8; i++) {
      const x = rand() * TS;
      const y = rand() * TS;
      const r = 2.6 + rand() * 2.1;
      const a = 0.55 + rand() * 0.32;
      drawWrapped(TS, x, y, r * 2, (wx, wy) => {
        drawSoftDiamondGlint(tctx, wx, wy, r, a);
      });
    }

    micaTileCache.set(key, tile);
    return ctx.createPattern(tile, 'repeat');
  }

  /**
   * Seamless 256x256 opaque pearl base pattern for continuous brush/crayon strokes.
   */
  function getPearlBrushPattern(ctx, colorObj) {
    const key = colorObj.hex;
    let tile = pearlBrushTileCache.get(key);
    if (tile) {
      return ctx.createPattern(tile, 'repeat');
    }

    const TS = 256;
    tile = document.createElement('canvas');
    tile.width = TS;
    tile.height = TS;
    const tctx = tile.getContext('2d');

    /* Seamless uniform pearl base + wrapped satin clouds & mica powder (zero tile seams) */
    const baseRgb = hexToRgb(colorObj.hex);
    const shimmerRgb = hexToRgb(colorObj.shimmer || '#ffffff');
    tctx.fillStyle = rgbToRgba(mixRgb(baseRgb, shimmerRgb, 0.14), 1);
    tctx.fillRect(0, 0, TS, TS);

    const mica = getMicaOverlayPattern(tctx, colorObj);
    if (mica) {
      tctx.fillStyle = mica;
      tctx.fillRect(0, 0, TS, TS);
    }

    pearlBrushTileCache.set(key, tile);
    return ctx.createPattern(tile, 'repeat');
  }

  /**
   * Region-aware natural satin pearl fill (Flood Fill & Stamps).
   * Spans a continuous luminous pearl sheen across the exact bounding box so there are ZERO grid seams!
   */
  function fillPearlRect(ctx, x, y, w, h, colorObj) {
    const rw = Math.max(24, w);
    const rh = Math.max(24, h);

    if (colorObj.isRainbow) {
      const rg = ctx.createLinearGradient(x, y, x + rw, y + rh);
      rg.addColorStop(0.0, '#ff85b3');
      rg.addColorStop(0.2, '#ffb570');
      rg.addColorStop(0.4, '#fff08a');
      rg.addColorStop(0.6, '#7ce8b5');
      rg.addColorStop(0.8, '#7cc8ff');
      rg.addColorStop(1.0, '#c69cff');
      ctx.fillStyle = rg;
      ctx.fillRect(x, y, rw, rh);

      /* Silky pearlescent highlight band over rainbow */
      const sheen = ctx.createRadialGradient(
        x + rw * 0.34, y + rh * 0.3, rw * 0.04,
        x + rw * 0.45, y + rh * 0.45, Math.max(rw, rh) * 0.78
      );
      sheen.addColorStop(0, 'rgba(255, 255, 255, 0.44)');
      sheen.addColorStop(0.45, 'rgba(255, 255, 255, 0.12)');
      sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = sheen;
      ctx.fillRect(x, y, rw, rh);
    } else {
      const baseRgb = hexToRgb(colorObj.hex);
      const shimmerRgb = hexToRgb(colorObj.shimmer || '#ffffff');
      const tintRgb = hexToRgb(colorObj.tint || colorObj.shimmer || '#ffffff');
      const deeperRgb = mixRgb(baseRgb, { r: 45, g: 20, b: 60 }, 0.14);
      const luminousRgb = mixRgb(baseRgb, shimmerRgb, 0.46);
      const opalRgb = mixRgb(baseRgb, tintRgb, 0.3);

      /* Diagonal silky satin pearl sheen across the whole filled region */
      const lg = ctx.createLinearGradient(x, y, x + rw, y + rh);
      lg.addColorStop(0.0, rgbToRgba(deeperRgb, 1));
      lg.addColorStop(0.22, rgbToRgba(baseRgb, 1));
      lg.addColorStop(0.46, rgbToRgba(luminousRgb, 1));
      lg.addColorStop(0.66, rgbToRgba(opalRgb, 1));
      lg.addColorStop(0.86, rgbToRgba(baseRgb, 1));
      lg.addColorStop(1.0, rgbToRgba(mixRgb(baseRgb, shimmerRgb, 0.25), 1));
      ctx.fillStyle = lg;
      ctx.fillRect(x, y, rw, rh);

      /* Soft domed specular highlight (pearl curvature feel) */
      const dome = ctx.createRadialGradient(
        x + rw * 0.32, y + rh * 0.28, 0,
        x + rw * 0.38, y + rh * 0.35, Math.max(rw, rh) * 0.65
      );
      dome.addColorStop(0, rgbToRgba(shimmerRgb, 0.34));
      dome.addColorStop(0.45, rgbToRgba(tintRgb, 0.1));
      dome.addColorStop(1, rgbToRgba(shimmerRgb, 0));
      ctx.fillStyle = dome;
      ctx.fillRect(x, y, rw, rh);
    }

    /* Seamless fine mica shimmer overlay */
    const mica = getMicaOverlayPattern(ctx, colorObj);
    if (mica) {
      ctx.fillStyle = mica;
      ctx.fillRect(x, y, rw, rh);
    }
  }

  /**
   * Region-aware soft rainbow gradient for Normal-tab Rainbow Fill.
   */
  function fillNormalRainbowRect(ctx, x, y, w, h) {
    const rw = Math.max(24, w);
    const rh = Math.max(24, h);
    const rg = ctx.createLinearGradient(x, y, x + rw, y + rh);
    rg.addColorStop(0.0, '#ff5983');
    rg.addColorStop(0.2, '#ff9838');
    rg.addColorStop(0.4, '#ffe047');
    rg.addColorStop(0.6, '#4ad67c');
    rg.addColorStop(0.8, '#4ac2ff');
    rg.addColorStop(1.0, '#a67aff');
    ctx.fillStyle = rg;
    ctx.fillRect(x, y, rw, rh);
  }

  /**
   * Fast, delicate mica shimmer scattered along pearl brush strokes.
   * Uses tiny fillRect + pre-rendered glint sprite (zero radial gradients or path tessellation per speck).
   */
  function drawNaturalStrokeShimmer(ctx, cx, cy, radius, count, colorObj) {
    const shimmerHex = colorObj.shimmer || '#ffffff';
    const tintHex = colorObj.tint || '#ffffff';
    const prevAlpha = ctx.globalAlpha;

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.sqrt(Math.random()) * radius * 0.88;
      const sx = cx + Math.cos(angle) * dist;
      const sy = cy + Math.sin(angle) * dist;

      if (Math.random() < 0.08) {
        drawFastGlint(ctx, sx, sy, 2.0 + Math.random() * 1.3, 0.65);
      } else {
        const d = 1.1 + Math.random() * 1.3;
        ctx.fillStyle = (i & 1) === 0 ? shimmerHex : tintHex;
        ctx.globalAlpha = 0.32 + Math.random() * 0.42;
        ctx.fillRect(sx - d * 0.5, sy - d * 0.5, d, d);
      }
    }
    ctx.globalAlpha = prevAlpha;
  }

  YuhaApp.Pearl = {
    hexToRgb,
    rgbToRgba,
    mixRgb,
    hslToHex,
    getRainbowColorObj,
    drawSoftDiamondGlint,
    drawFastGlint,
    getSprayPuffSprite,
    getCrayonDabSet,
    getMicaOverlayPattern,
    getPearlBrushPattern,
    fillPearlRect,
    fillNormalRainbowRect,
    drawNaturalStrokeShimmer
  };
})(window);
