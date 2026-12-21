(function (global) {
  'use strict';

  const YuhaApp = global.YuhaApp = global.YuhaApp || {};

  function createEngine(opts) {
    const CANVAS_W = YuhaApp.CONFIG.CANVAS_W;
    const CANVAS_H = YuhaApp.CONFIG.CANVAS_H;
    const BRUSH_SIZES = YuhaApp.CONFIG.BRUSH_SIZES;
    const Pearl = YuhaApp.Pearl;
    const Effects = YuhaApp.Effects;
    const Audio = YuhaApp.Audio;

    const paintCanvas = opts.paintCanvas;
    const lineartCanvas = opts.lineartCanvas;
    /* Keep paintCtx GPU-accelerated (no willReadFrequently) so strokes & compositing stay silky 60-120fps */
    const paintCtx = paintCanvas.getContext('2d');
    const lineartCtx = lineartCanvas.getContext('2d', { willReadFrequently: true });

    /* Tiny 60x45 probe canvas for instant non-stalling hasAnyPaint() check */
    const paintProbeCanvas = document.createElement('canvas');
    paintProbeCanvas.width = 60;
    paintProbeCanvas.height = 45;
    const paintProbeCtx = paintProbeCanvas.getContext('2d', { willReadFrequently: true });

    /* Offscreen buffers for fast GPU-accelerated Dirty-Rect boundary protection
       (Do NOT set willReadFrequently here — these buffers never call getImageData!) */
    const strokeBackupCanvas = document.createElement('canvas');
    strokeBackupCanvas.width = CANVAS_W;
    strokeBackupCanvas.height = CANVAS_H;
    const strokeBackupCtx = strokeBackupCanvas.getContext('2d');

    const strokeScratchCanvas = document.createElement('canvas');
    strokeScratchCanvas.width = CANVAS_W;
    strokeScratchCanvas.height = CANVAS_H;
    const strokeScratchCtx = strokeScratchCanvas.getContext('2d');

    const maskedScratchCanvas = document.createElement('canvas');
    maskedScratchCanvas.width = CANVAS_W;
    maskedScratchCanvas.height = CANVAS_H;
    const maskedScratchCtx = maskedScratchCanvas.getContext('2d');

    const regionMaskCanvas = document.createElement('canvas');
    regionMaskCanvas.width = CANVAS_W;
    regionMaskCanvas.height = CANVAS_H;
    const regionMaskCtx = regionMaskCanvas.getContext('2d');
    const reusableMaskImgData = regionMaskCtx.createImageData(CANVAS_W, CANVAS_H);

    let lineartImageData = null;
    let hasLineart = false;
    let regionMaskReady = false;
    let currentBrushPattern = null;
    let currentBrushPatternTarget = null;
    let currentCrayonDabs = null;
    let crayonDabIndex = 0;
    let rainbowHue = 335;

    /* Coalesced rAF dirty-rect compositing (prevents lag on 120-240Hz pointer streams) */
    let pendingDirty = null;
    let flushRafId = null;

    function refreshLineartCache() {
      lineartImageData = lineartCtx.getImageData(0, 0, CANVAS_W, CANVAS_H);
      const data = lineartImageData.data;
      let found = false;
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] > 90) {
          found = true;
          break;
        }
      }
      hasLineart = found;
    }

    function isLinePixelIndex(pixelIdx, data) {
      return data[pixelIdx * 4 + 3] > 90;
    }

    function isAnyLineFringeIndex(pixelIdx, data) {
      return data[pixelIdx * 4 + 3] > 15;
    }

    /* Search radius 1..9px for nearest open non-line pixel */
    function findSeedPixel(sx, sy, lineData) {
      const ix = Math.max(0, Math.min(CANVAS_W - 1, Math.round(sx)));
      const iy = Math.max(0, Math.min(CANVAS_H - 1, Math.round(sy)));
      if (!isLinePixelIndex(iy * CANVAS_W + ix, lineData)) {
        return [ix, iy];
      }
      let bestDist = Infinity;
      let bestPt = null;
      for (let r = 1; r <= 9; r++) {
        for (let dy = -r; dy <= r; dy++) {
          for (let dx = -r; dx <= r; dx++) {
            if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
            const nx = ix + dx;
            const ny = iy + dy;
            if (nx < 0 || nx >= CANVAS_W || ny < 0 || ny >= CANVAS_H) continue;
            const d2 = dx * dx + dy * dy;
            if (d2 < bestDist && !isLinePixelIndex(ny * CANVAS_W + nx, lineData)) {
              bestDist = d2;
              bestPt = [nx, ny];
            }
          }
        }
        if (bestPt) return bestPt;
      }
      return null;
    }

    /* Fast scanline flood fill returning mask + exact bounding box */
    function buildRegionMask(seedX, seedY, lineData, paintData, matchPaintColor) {
      const total = CANVAS_W * CANVAS_H;
      const mask = new Uint8Array(total);
      const startIdx = seedY * CANVAS_W + seedX;
      if (isLinePixelIndex(startIdx, lineData)) {
        return { mask, minX: 0, minY: 0, maxX: 0, maxY: 0, count: 0 };
      }

      let sr = 0, sg = 0, sb = 0, sa = 0;
      if (matchPaintColor && paintData) {
        const p4 = startIdx * 4;
        sr = paintData[p4];
        sg = paintData[p4 + 1];
        sb = paintData[p4 + 2];
        sa = paintData[p4 + 3];
      }

      const TOL = 36;
      function matches(idx) {
        if (mask[idx] !== 0) return false;
        if (isLinePixelIndex(idx, lineData)) return false;
        if (!matchPaintColor || !paintData) return true;
        const p4 = idx * 4;
        const dr = Math.abs(paintData[p4] - sr);
        const dg = Math.abs(paintData[p4 + 1] - sg);
        const db = Math.abs(paintData[p4 + 2] - sb);
        const da = Math.abs(paintData[p4 + 3] - sa);
        return dr <= TOL && dg <= TOL && db <= TOL && da <= TOL;
      }

      const stack = [seedX, seedY];
      const edgeOutlineCandidates = [];
      let minX = seedX, maxX = seedX, minY = seedY, maxY = seedY;
      let count = 0;

      while (stack.length > 0) {
        const y = stack.pop();
        const x = stack.pop();
        let lx = x;
        const rowOffset = y * CANVAS_W;

        while (lx >= 0 && matches(rowOffset + lx)) {
          lx--;
        }
        if (lx >= 0 && isAnyLineFringeIndex(rowOffset + lx, lineData)) {
          edgeOutlineCandidates.push(rowOffset + lx);
        }
        lx++;

        let spanAbove = false;
        let spanBelow = false;

        while (lx < CANVAS_W && matches(rowOffset + lx)) {
          const curIdx = rowOffset + lx;
          mask[curIdx] = 1;
          count++;
          if (lx < minX) minX = lx;
          if (lx > maxX) maxX = lx;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;

          if (y > 0) {
            const upIdx = curIdx - CANVAS_W;
            if (!spanAbove && matches(upIdx)) {
              stack.push(lx, y - 1);
              spanAbove = true;
            } else if (spanAbove && !matches(upIdx)) {
              spanAbove = false;
            }
            if (isAnyLineFringeIndex(upIdx, lineData)) {
              edgeOutlineCandidates.push(upIdx);
            }
          }

          if (y < CANVAS_H - 1) {
            const downIdx = curIdx + CANVAS_W;
            if (!spanBelow && matches(downIdx)) {
              stack.push(lx, y + 1);
              spanBelow = true;
            } else if (spanBelow && !matches(downIdx)) {
              spanBelow = false;
            }
            if (isAnyLineFringeIndex(downIdx, lineData)) {
              edgeOutlineCandidates.push(downIdx);
            }
          }
          lx++;
        }

        if (lx < CANVAS_W && isAnyLineFringeIndex(rowOffset + lx, lineData)) {
          edgeOutlineCandidates.push(rowOffset + lx);
        }
      }

      /* 1px dilation strictly onto outline fringe pixels to prevent white halos */
      for (let i = 0; i < edgeOutlineCandidates.length; i++) {
        const cIdx = edgeOutlineCandidates[i];
        if (isAnyLineFringeIndex(cIdx, lineData)) {
          mask[cIdx] = 1;
        }
      }

      return {
        mask,
        minX: Math.max(0, minX - 2),
        minY: Math.max(0, minY - 2),
        maxX: Math.min(CANVAS_W - 1, maxX + 2),
        maxY: Math.min(CANVAS_H - 1, maxY + 2),
        count
      };
    }

    function uploadMaskToCanvas(mask) {
      const d = reusableMaskImgData.data;
      for (let i = 0; i < mask.length; i++) {
        const p = i * 4;
        if (mask[i]) {
          d[p] = 255;
          d[p + 1] = 255;
          d[p + 2] = 255;
          d[p + 3] = 255;
        } else {
          d[p + 3] = 0;
        }
      }
      regionMaskCtx.putImageData(reusableMaskImgData, 0, 0);
    }

    function flushProtectedDirtyRect(rx, ry, rw, rh) {
      const x = Math.max(0, Math.floor(rx));
      const y = Math.max(0, Math.floor(ry));
      const x2 = Math.min(CANVAS_W, Math.ceil(rx + rw));
      const y2 = Math.min(CANVAS_H, Math.ceil(ry + rh));
      const w = x2 - x;
      const h = y2 - y;
      if (w <= 0 || h <= 0) return;

      maskedScratchCtx.globalCompositeOperation = 'source-over';
      maskedScratchCtx.clearRect(x, y, w, h);
      maskedScratchCtx.drawImage(strokeScratchCanvas, x, y, w, h, x, y, w, h);
      maskedScratchCtx.globalCompositeOperation = 'destination-in';
      maskedScratchCtx.drawImage(regionMaskCanvas, x, y, w, h, x, y, w, h);
      maskedScratchCtx.globalCompositeOperation = 'source-over';

      paintCtx.globalCompositeOperation = 'source-over';
      paintCtx.clearRect(x, y, w, h);
      paintCtx.drawImage(strokeBackupCanvas, x, y, w, h, x, y, w, h);
      paintCtx.drawImage(maskedScratchCanvas, x, y, w, h, x, y, w, h);
    }

    function flushPendingDirtyRectNow() {
      if (flushRafId !== null) {
        cancelAnimationFrame(flushRafId);
        flushRafId = null;
      }
      if (!pendingDirty) return;
      const d = pendingDirty;
      pendingDirty = null;
      flushProtectedDirtyRect(d.minX, d.minY, d.maxX - d.minX, d.maxY - d.minY);
    }

    function queueProtectedDirtyRect(minX, minY, maxX, maxY) {
      if (!pendingDirty) {
        pendingDirty = { minX, minY, maxX, maxY };
      } else {
        if (minX < pendingDirty.minX) pendingDirty.minX = minX;
        if (minY < pendingDirty.minY) pendingDirty.minY = minY;
        if (maxX > pendingDirty.maxX) pendingDirty.maxX = maxX;
        if (maxY > pendingDirty.maxY) pendingDirty.maxY = maxY;
      }
      if (flushRafId === null) {
        flushRafId = requestAnimationFrame(flushPendingDirtyRectNow);
      }
    }

    /* Resolve live color (supports Rainbow Magic color cycling!) */
    function resolveStrokeColor(baseColorObj, isPearl, distStep) {
      if (baseColorObj.isRainbow) {
        rainbowHue = (rainbowHue + Math.max(2.2, (distStep || 0) * 0.42)) % 360;
        return Pearl.getRainbowColorObj(rainbowHue, isPearl);
      }
      return baseColorObj;
    }

    /* Fast rainbow crayon dab (used only when color changes continuously per step) */
    function drawRainbowCrayonDab(ctx, x, y, width, colorObj, isPearl) {
      const rad = width * 0.52;
      const grains = Math.max(12, Math.round(width * 0.55));
      ctx.fillStyle = colorObj.hex;
      for (let i = 0; i < grains; i++) {
        const ang = Math.random() * Math.PI * 2;
        const r = rad * Math.sqrt(Math.random());
        const gx = x + Math.cos(ang) * r;
        const gy = y + Math.sin(ang) * r;
        const gr = 2.0 + Math.random() * Math.max(2.0, width * 0.14);
        ctx.globalAlpha = 0.28 + Math.random() * 0.48;
        ctx.fillRect(gx - gr * 0.5, gy - gr * 0.5, gr * 1.3, gr);
      }
      ctx.globalAlpha = 1;
      if (isPearl) {
        Pearl.drawNaturalStrokeShimmer(ctx, x, y, rad, Math.max(2, Math.round(width * 0.1)), colorObj);
      }
    }

    /* Fast Spray: Cached soft puff sprite + crisp fillRect mist + pre-rendered fairy sparkles */
    function drawSprayBurst(ctx, x, y, radius, colorObj, isPearl, isRainbow) {
      const spread = radius * 0.95;

      /* Soft dreamy airbrush glow core via cached sprite (zero createRadialGradient per burst) */
      const puffSprite = Pearl.getSprayPuffSprite(colorObj.hex, isPearl);
      const puffSpan = spread * 1.7;
      ctx.drawImage(puffSprite, x - puffSpan * 0.5, y - puffSpan * 0.5, puffSpan, puffSpan);

      /* Fine airbrush mist droplets via fast fillRect */
      const particles = Math.max(16, Math.round(radius * 0.95));
      ctx.fillStyle = colorObj.hex;
      for (let i = 0; i < particles; i++) {
        const ang = Math.random() * Math.PI * 2;
        const gDist = ((Math.random() + Math.random()) * 0.5) * spread;
        const px = x + Math.cos(ang) * gDist;
        const py = y + Math.sin(ang) * gDist;
        const pd = 1.4 + Math.random() * 2.2;
        ctx.globalAlpha = 0.18 + Math.random() * 0.34;
        ctx.fillRect(px - pd * 0.5, py - pd * 0.5, pd, pd);
      }
      ctx.globalAlpha = 1;

      /* Fairy dust: tiny stars & hearts when spraying with Pearl or Rainbow! */
      if (isPearl || isRainbow) {
        const magicCount = Math.max(2, Math.round(radius * 0.08));
        for (let i = 0; i < magicCount; i++) {
          const ang = Math.random() * Math.PI * 2;
          const dist = Math.random() * spread * 0.95;
          const mx = x + Math.cos(ang) * dist;
          const my = y + Math.sin(ang) * dist;
          const sr = 2.6 + Math.random() * 3.2;

          if (Math.random() < 0.7) {
            Pearl.drawFastGlint(ctx, mx, my, sr, 0.85);
          } else {
            ctx.save();
            ctx.fillStyle = isRainbow ? Pearl.hslToHex(Math.random() * 360, 88, 72) : (colorObj.shimmer || '#ffffff');
            ctx.globalAlpha = 0.78;
            ctx.beginPath();
            ctx.moveTo(mx, my + sr * 0.6);
            ctx.bezierCurveTo(mx - sr, my, mx - sr * 0.85, my - sr * 0.85, mx, my - sr * 0.3);
            ctx.bezierCurveTo(mx + sr * 0.85, my - sr * 0.85, mx + sr, my, mx, my + sr * 0.6);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        }
        Pearl.drawNaturalStrokeShimmer(ctx, x, y, spread * 0.9, Math.max(2, Math.round(radius * 0.14)), colorObj);
      }
    }

    function beginStroke(pt, tool, boundaryProtect, activeColorObj, isPearl) {
      Audio.resetMelody();
      pendingDirty = null;
      if (flushRafId !== null) {
        cancelAnimationFrame(flushRafId);
        flushRafId = null;
      }

      regionMaskReady = false;
      if (boundaryProtect && tool !== 'eraser' && tool !== 'fill' && tool !== 'stamp' && hasLineart) {
        if (!lineartImageData) refreshLineartCache();
        const seed = findSeedPixel(pt.x, pt.y, lineartImageData.data);
        if (seed) {
          const res = buildRegionMask(seed[0], seed[1], lineartImageData.data, null, false);
          uploadMaskToCanvas(res.mask);
          strokeBackupCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
          strokeBackupCtx.drawImage(paintCanvas, 0, 0);
          strokeScratchCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
          regionMaskReady = true;
        }
      }

      const targetCtx = (regionMaskReady && tool !== 'eraser') ? strokeScratchCtx : paintCtx;
      if (isPearl && !activeColorObj.isRainbow && tool === 'brush') {
        currentBrushPattern = Pearl.getPearlBrushPattern(targetCtx, activeColorObj);
        currentBrushPatternTarget = targetCtx;
      } else {
        currentBrushPattern = null;
        currentBrushPatternTarget = null;
      }
      currentCrayonDabs = null;
      crayonDabIndex = 0;
    }

    function endStroke() {
      flushPendingDirtyRectNow();
      regionMaskReady = false;
      currentCrayonDabs = null;
    }

    function drawSegment(p1, p2, tool, sizeKey, baseColorObj, isPearl) {
      const useMask = regionMaskReady && tool !== 'eraser' && tool !== 'fill' && tool !== 'stamp';
      const targetCtx = useMask ? strokeScratchCtx : paintCtx;
      const sizeConf = BRUSH_SIZES[sizeKey] || BRUSH_SIZES.medium;

      let width = sizeConf[tool] || sizeConf.brush;
      if (tool === 'brush' && p2.pressure !== undefined) {
        width = width * (0.72 + p2.pressure * 0.56);
      }

      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const colorObj = resolveStrokeColor(baseColorObj, isPearl, dist);
      const isRainbow = Boolean(baseColorObj.isRainbow);

      Audio.playStrokeFeedback(tool, isPearl, isRainbow);

      if (tool === 'eraser') {
        targetCtx.save();
        targetCtx.globalCompositeOperation = 'destination-out';
        targetCtx.lineCap = 'round';
        targetCtx.lineJoin = 'round';
        targetCtx.lineWidth = sizeConf.brush * 1.35;
        targetCtx.beginPath();
        targetCtx.moveTo(p1.x, p1.y);
        targetCtx.lineTo(p2.x, p2.y);
        targetCtx.stroke();
        targetCtx.restore();
        return;
      }

      if (tool === 'brush') {
        const strokeStyleVal = (isPearl && !isRainbow && currentBrushPattern && currentBrushPatternTarget === targetCtx)
          ? currentBrushPattern
          : colorObj.hex;

        targetCtx.save();
        targetCtx.lineCap = 'round';
        targetCtx.lineJoin = 'round';
        targetCtx.strokeStyle = strokeStyleVal;
        targetCtx.lineWidth = width;
        targetCtx.beginPath();
        targetCtx.moveTo(p1.x, p1.y);
        targetCtx.lineTo(p2.x, p2.y);
        targetCtx.stroke();

        /* Silky pearl sheen ribbon & ultra-fast micro-mica shimmer along brush path */
        if (isPearl) {
          if (dist > 0.5) {
            targetCtx.globalAlpha = 0.16;
            targetCtx.lineCap = 'butt';
            targetCtx.strokeStyle = colorObj.shimmer || '#ffffff';
            targetCtx.lineWidth = Math.max(2, width * 0.34);
            targetCtx.beginPath();
            targetCtx.moveTo(p1.x - width * 0.1, p1.y - width * 0.1);
            targetCtx.lineTo(p2.x - width * 0.1, p2.y - width * 0.1);
            targetCtx.stroke();
            targetCtx.globalAlpha = 1;
          }

          const stepLen = Math.max(10, width * 0.45);
          const steps = Math.max(1, Math.ceil(dist / stepLen));
          const speckCount = Math.max(2, Math.round(width * 0.12));
          for (let s = 0; s <= steps; s++) {
            const t = s / steps;
            const ix = p1.x + (p2.x - p1.x) * t;
            const iy = p1.y + (p2.y - p1.y) * t;
            Pearl.drawNaturalStrokeShimmer(targetCtx, ix, iy, width * 0.48, speckCount, colorObj);
          }
        }
        targetCtx.restore();

        if (isPearl || isRainbow || Math.random() < 0.35) {
          Effects.spawnTrailSparkles(p2.x, p2.y, colorObj.hex, isRainbow ? 2 : 1, isRainbow ? 'star' : 'dot');
        }
      } else if (tool === 'crayon') {
        if (!isRainbow) {
          /* Ultra-fast pre-rendered organic crayon dab blitting (~50x faster than vector ellipses) */
          if (!currentCrayonDabs) {
            currentCrayonDabs = Pearl.getCrayonDabSet(colorObj, width, isPearl);
          }
          const stepLen = Math.max(4, width * 0.24);
          const steps = Math.max(1, Math.ceil(dist / stepLen));
          const dabSize = currentCrayonDabs[0].width;
          const half = dabSize * 0.5;
          for (let s = 0; s <= steps; s++) {
            const t = s / steps;
            const ix = p1.x + (p2.x - p1.x) * t;
            const iy = p1.y + (p2.y - p1.y) * t;
            const dab = currentCrayonDabs[crayonDabIndex & 3];
            crayonDabIndex++;
            targetCtx.drawImage(dab, ix - half, iy - half);
          }
        } else {
          const stepLen = Math.max(5, width * 0.28);
          const steps = Math.max(1, Math.ceil(dist / stepLen));
          for (let s = 0; s <= steps; s++) {
            const t = s / steps;
            const ix = p1.x + (p2.x - p1.x) * t;
            const iy = p1.y + (p2.y - p1.y) * t;
            const stepColor = resolveStrokeColor(baseColorObj, isPearl, stepLen);
            drawRainbowCrayonDab(targetCtx, ix, iy, width, stepColor, isPearl);
          }
        }

        if (isRainbow || isPearl || Math.random() < 0.25) {
          Effects.spawnTrailSparkles(p2.x, p2.y, colorObj.hex, 1, 'dot');
        }
      } else if (tool === 'spray') {
        const steps = Math.max(1, Math.ceil(dist / 16));
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const ix = p1.x + (p2.x - p1.x) * t;
          const iy = p1.y + (p2.y - p1.y) * t;
          const stepColor = isRainbow ? resolveStrokeColor(baseColorObj, isPearl, 6) : colorObj;
          drawSprayBurst(targetCtx, ix, iy, width, stepColor, isPearl, isRainbow);
        }

        Effects.spawnTrailSparkles(p2.x, p2.y, colorObj.hex, (isPearl || isRainbow) ? 2 : 1, (isPearl || isRainbow) ? 'star' : 'dot');
      }

      if (useMask) {
        const pad = width + 22;
        const minX = Math.min(p1.x, p2.x) - pad;
        const minY = Math.min(p1.y, p2.y) - pad;
        const maxX = Math.max(p1.x, p2.x) + pad;
        const maxY = Math.max(p1.y, p2.y) + pad;
        queueProtectedDirtyRect(minX, minY, maxX, maxY);
      }
    }

    /**
     * Lineart-aware Flood Fill:
     * - When a coloring template (lineart) is active, ignores speckled paint (pearl/crayon/spray)
     *   so re-filling a region ALWAYS replaces cleanly without leaving confetti holes!
     * - On Blank Canvas (no lineart), respects painted shapes via color tolerance.
     */
    function performFloodFill(pt, colorObj, isPearl, onBeforeMutate) {
      if (!lineartImageData) refreshLineartCache();
      const seed = findSeedPixel(pt.x, pt.y, lineartImageData.data);
      if (!seed) {
        return { ok: false, reason: 'on_line' };
      }

      const matchPaintColor = !hasLineart;
      const paintImg = matchPaintColor ? paintCtx.getImageData(0, 0, CANVAS_W, CANVAS_H) : null;
      const res = buildRegionMask(seed[0], seed[1], lineartImageData.data, paintImg ? paintImg.data : null, matchPaintColor);
      if (res.count === 0) {
        return { ok: false, reason: 'empty' };
      }

      if (typeof onBeforeMutate === 'function') {
        onBeforeMutate();
      }

      const rw = Math.max(1, res.maxX - res.minX + 1);
      const rh = Math.max(1, res.maxY - res.minY + 1);

      /* Pure GPU masked fill (no putImageData stall on paintCanvas!) */
      uploadMaskToCanvas(res.mask);
      strokeScratchCtx.clearRect(res.minX, res.minY, rw, rh);
      if (isPearl) {
        Pearl.fillPearlRect(strokeScratchCtx, res.minX, res.minY, rw, rh, colorObj);
      } else if (colorObj.isRainbow) {
        Pearl.fillNormalRainbowRect(strokeScratchCtx, res.minX, res.minY, rw, rh);
      } else {
        strokeScratchCtx.fillStyle = colorObj.hex;
        strokeScratchCtx.fillRect(res.minX, res.minY, rw, rh);
      }

      maskedScratchCtx.globalCompositeOperation = 'source-over';
      maskedScratchCtx.clearRect(res.minX, res.minY, rw, rh);
      maskedScratchCtx.drawImage(strokeScratchCanvas, res.minX, res.minY, rw, rh, res.minX, res.minY, rw, rh);
      maskedScratchCtx.globalCompositeOperation = 'destination-in';
      maskedScratchCtx.drawImage(regionMaskCanvas, res.minX, res.minY, rw, rh, res.minX, res.minY, rw, rh);
      maskedScratchCtx.globalCompositeOperation = 'source-over';

      paintCtx.globalCompositeOperation = 'source-over';
      paintCtx.drawImage(maskedScratchCanvas, res.minX, res.minY, rw, rh, res.minX, res.minY, rw, rh);

      Effects.spawnStampBurst(pt.x, pt.y, colorObj.hex);
      return { ok: true };
    }

    /* ---------- 12 Vector Stamps (with Pearl Satin & Rainbow Support!) ---------- */
    function makeStampFill(ctx, colorObj, isPearl) {
      if (!isPearl) return colorObj.hex;
      const g = ctx.createLinearGradient(-46, -46, 46, 46);
      if (colorObj.isRainbow) {
        g.addColorStop(0, '#ff85b3');
        g.addColorStop(0.35, '#ffe87c');
        g.addColorStop(0.7, '#7ce8c8');
        g.addColorStop(1, '#b892ff');
      } else {
        const base = Pearl.hexToRgb(colorObj.hex);
        const shim = Pearl.hexToRgb(colorObj.shimmer || '#ffffff');
        const tint = Pearl.hexToRgb(colorObj.tint || '#ffffff');
        g.addColorStop(0, Pearl.rgbToRgba(base, 1));
        g.addColorStop(0.45, Pearl.rgbToRgba(Pearl.mixRgb(base, shim, 0.55), 1));
        g.addColorStop(0.72, Pearl.rgbToRgba(Pearl.mixRgb(base, tint, 0.35), 1));
        g.addColorStop(1, Pearl.rgbToRgba(base, 1));
      }
      return g;
    }

    function drawStampVector(ctx, stampId, x, y, size, colorObjOrHex, isPearl) {
      const colorObj = typeof colorObjOrHex === 'string'
        ? { hex: colorObjOrHex, shimmer: '#ffffff', tint: '#ffffff' }
        : colorObjOrHex;

      ctx.save();
      ctx.translate(x, y);
      const s = size / 100;
      ctx.scale(s, s);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#2e1a28';

      const mainFill = makeStampFill(ctx, colorObj, isPearl);

      switch (stampId) {
        case 'heart':
          ctx.fillStyle = mainFill;
          ctx.beginPath();
          ctx.moveTo(0, 34);
          ctx.bezierCurveTo(-55, -2, -46, -44, -18, -44);
          ctx.bezierCurveTo(-4, -44, 0, -28, 0, -24);
          ctx.bezierCurveTo(0, -28, 4, -44, 18, -44);
          ctx.bezierCurveTo(46, -44, 55, -2, 0, 34);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.58)';
          ctx.beginPath();
          ctx.ellipse(-18, -22, 8, 5, -0.5, 0, Math.PI * 2);
          ctx.fill();
          break;

        case 'star':
          ctx.fillStyle = mainFill;
          ctx.beginPath();
          for (let i = 0; i < 10; i++) {
            const r = i % 2 === 0 ? 46 : 21;
            const a = (i * Math.PI) / 5 - Math.PI / 2;
            if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
            else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          break;

        case 'flower':
          ctx.fillStyle = mainFill;
          for (let i = 0; i < 5; i++) {
            const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
            ctx.beginPath();
            ctx.arc(Math.cos(a) * 25, Math.sin(a) * 25, 18, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
          ctx.fillStyle = '#ffd426';
          ctx.beginPath();
          ctx.arc(0, 0, 17, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          break;

        case 'sparkle':
          ctx.fillStyle = '#ffd426';
          ctx.beginPath();
          ctx.moveTo(-6, -46); ctx.quadraticCurveTo(-6, -4, 36, -4);
          ctx.quadraticCurveTo(-6, -4, -6, 38); ctx.quadraticCurveTo(-6, -4, -48, -4);
          ctx.quadraticCurveTo(-6, -4, -6, -46); ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = mainFill;
          ctx.beginPath();
          ctx.moveTo(26, 8); ctx.quadraticCurveTo(26, 26, 44, 26);
          ctx.quadraticCurveTo(26, 26, 26, 44); ctx.quadraticCurveTo(26, 26, 8, 26);
          ctx.quadraticCurveTo(26, 26, 26, 8); ctx.closePath();
          ctx.fill(); ctx.stroke();
          break;

        case 'crown':
          ctx.fillStyle = '#ffd426';
          ctx.beginPath();
          ctx.moveTo(-40, 26);
          ctx.lineTo(-44, -22);
          ctx.lineTo(-18, 2);
          ctx.lineTo(0, -34);
          ctx.lineTo(18, 2);
          ctx.lineTo(44, -22);
          ctx.lineTo(40, 26);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = mainFill;
          ctx.beginPath();
          ctx.arc(0, 10, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          break;

        case 'butterfly':
          ctx.fillStyle = mainFill;
          ctx.beginPath();
          ctx.ellipse(-24, -12, 22, 18, -0.4, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(24, -12, 22, 18, 0.4, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(-19, 18, 16, 13, 0.3, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(19, 18, 16, 13, -0.3, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#2e1a28';
          ctx.beginPath();
          ctx.ellipse(0, 4, 6, 28, 0, 0, Math.PI * 2);
          ctx.fill();
          break;

        case 'rainbow': {
          const bands = ['#ef3352', '#ff8c24', '#ffd426', '#25b864', '#4cc9f0'];
          for (let i = 0; i < bands.length; i++) {
            ctx.strokeStyle = bands[i];
            ctx.lineWidth = 8;
            ctx.beginPath();
            ctx.arc(0, 24, 42 - i * 7, Math.PI, 0);
            ctx.stroke();
          }
          ctx.strokeStyle = '#2e1a28';
          ctx.lineWidth = 4;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(-34, 24, 13, 0, Math.PI * 2);
          ctx.arc(-20, 24, 15, 0, Math.PI * 2);
          ctx.arc(20, 24, 15, 0, Math.PI * 2);
          ctx.arc(34, 24, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          break;
        }

        case 'ribbon':
          ctx.fillStyle = mainFill;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.bezierCurveTo(-48, -36, -48, 36, 0, 0);
          ctx.bezierCurveTo(48, -36, 48, 36, 0, 0);
          ctx.fill(); ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-4, 6); ctx.lineTo(-28, 38); ctx.lineTo(-10, 34); ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(4, 6); ctx.lineTo(28, 38); ctx.lineTo(10, 34); ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, 9, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          break;

        case 'crescent':
          ctx.fillStyle = '#ffd426';
          ctx.beginPath();
          ctx.arc(4, 0, 38, 0.55 * Math.PI, 1.45 * Math.PI, false);
          ctx.arc(20, -4, 30, 1.35 * Math.PI, 0.65 * Math.PI, true);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          break;

        case 'note':
          ctx.fillStyle = mainFill;
          ctx.beginPath();
          ctx.ellipse(-18, 24, 14, 11, -0.3, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(20, 18, 14, 11, -0.3, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-6, 22); ctx.lineTo(-6, -26); ctx.lineTo(32, -32); ctx.lineTo(32, 16);
          ctx.stroke();
          break;

        case 'strawberry':
          ctx.fillStyle = '#ef3352';
          ctx.beginPath();
          ctx.moveTo(0, 40);
          ctx.bezierCurveTo(-36, 24, -36, -20, 0, -20);
          ctx.bezierCurveTo(36, -20, 36, 24, 0, 40);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#25b864';
          ctx.beginPath();
          ctx.moveTo(-22, -16); ctx.lineTo(-8, -32); ctx.lineTo(0, -18);
          ctx.lineTo(8, -32); ctx.lineTo(22, -16); ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fff08a';
          [[-12, -2], [12, -2], [0, 8], [-10, 18], [10, 18]].forEach((pt) => {
            ctx.beginPath();
            ctx.arc(pt[0], pt[1], 2.6, 0, Math.PI * 2);
            ctx.fill();
          });
          break;

        case 'paw':
          ctx.fillStyle = mainFill;
          ctx.beginPath();
          ctx.ellipse(0, 14, 24, 19, 0, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          [[-26, -10], [-10, -26], [10, -26], [26, -10]].forEach((pt) => {
            ctx.beginPath();
            ctx.arc(pt[0], pt[1], 9, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
          });
          break;
      }

      if (isPearl) {
        Pearl.drawSoftDiamondGlint(ctx, -12, -14, 7, 0.8);
        Pearl.drawSoftDiamondGlint(ctx, 16, 8, 5, 0.7);
      }

      ctx.restore();
    }

    function placeStampAt(pt, stampId, sizeKey, baseColorObj, isPearl) {
      const sizeConf = BRUSH_SIZES[sizeKey] || BRUSH_SIZES.medium;
      const resolved = baseColorObj.isRainbow
        ? resolveStrokeColor(baseColorObj, isPearl, 95)
        : baseColorObj;
      drawStampVector(paintCtx, stampId, pt.x, pt.y, sizeConf.stamp, resolved, isPearl);
      Effects.spawnStampBurst(pt.x, pt.y, resolved.hex);
    }

    function renderStampPreviewDataUrl(stampId, colorObj, isPearl) {
      const c = document.createElement('canvas');
      c.width = 72;
      c.height = 72;
      const ctx = c.getContext('2d');
      drawStampVector(ctx, stampId, 36, 36, 62, colorObj, isPearl);
      return c.toDataURL();
    }

    function processImageToLineartCanvas(imgSource, targetCtx, targetW, targetH) {
      const off = document.createElement('canvas');
      off.width = targetW;
      off.height = targetH;
      const octx = off.getContext('2d', { willReadFrequently: true });
      octx.clearRect(0, 0, targetW, targetH);

      const iw = imgSource.naturalWidth || imgSource.width || targetW;
      const ih = imgSource.naturalHeight || imgSource.height || targetH;
      const scale = Math.min(targetW / iw, targetH / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (targetW - dw) / 2;
      const dy = (targetH - dh) / 2;

      octx.drawImage(imgSource, dx, dy, dw, dh);
      const imgData = octx.getImageData(0, 0, targetW, targetH);
      const d = imgData.data;

      for (let i = 0; i < d.length; i += 4) {
        const a = d[i + 3];
        if (a < 25) {
          d[i + 3] = 0;
          continue;
        }
        const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        if (lum > 205) {
          d[i + 3] = 0;
        } else {
          d[i] = 0;
          d[i + 1] = 0;
          d[i + 2] = 0;
          const edgeAlpha = Math.min(255, Math.round((215 - lum) * 2.2));
          d[i + 3] = Math.min(a, edgeAlpha);
        }
      }
      targetCtx.clearRect(0, 0, targetW, targetH);
      targetCtx.putImageData(imgData, 0, 0);
    }

    function hasAnyPaint() {
      paintProbeCtx.clearRect(0, 0, 60, 45);
      paintProbeCtx.drawImage(paintCanvas, 0, 0, 60, 45);
      const data = paintProbeCtx.getImageData(0, 0, 60, 45).data;
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] > 2) return true;
      }
      return false;
    }

    return {
      paintCtx,
      lineartCtx,
      refreshLineartCache,
      processImageToLineartCanvas,
      beginStroke,
      endStroke,
      drawSegment,
      performFloodFill,
      placeStampAt,
      renderStampPreviewDataUrl,
      hasAnyPaint
    };
  }

  YuhaApp.createDrawingEngine = createEngine;
})(window);
