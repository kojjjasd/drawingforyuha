(function (global) {
  'use strict';

  const YuhaApp = global.YuhaApp = global.YuhaApp || {};

  function createNailSalon(opts) {
    const CONFIG = YuhaApp.CONFIG;
    const Pearl = YuhaApp.Pearl;
    const Audio = YuhaApp.Audio;
    const Storage = YuhaApp.Storage;

    const canvas = opts.canvas;
    const ctx = canvas.getContext('2d');
    const W = CONFIG.CANVAS_W;
    const H = CONFIG.CANVAS_H;

    const DRAFT_ID = 'nail_salon_draft_v4';

    /* Load the Nano Banana illustrated princess hand & quilted cushion */
    const handImg = new Image();
    let handLoaded = false;
    handImg.onload = () => {
      handLoaded = true;
      render();
    };
    handImg.src = 'nail_hand_base.png?v=41';

    const NAIL_CHARMS = [
      { id: 'heart_gem', name: '하트 보석', hex: '#ef3b78' },
      { id: 'diamond', name: '다이아', hex: '#4cc9f0' },
      { id: 'pearl_dot', name: '진주알', hex: '#fff0f7' },
      { id: 'ribbon', name: '리본', hex: '#ff6ca8' },
      { id: 'star', name: '별', hex: '#ffd426' },
      { id: 'flower', name: '꽃', hex: '#ff85b3' },
      { id: 'butterfly', name: '나비', hex: '#b884ff' },
      { id: 'crown', name: '왕관', hex: '#ffd426' },
      { id: 'strawberry', name: '딸기', hex: '#ef3352' },
      { id: 'sparkle', name: '반짝이', hex: '#ffe066' }
    ];

    /* Signature ready-made princess rings (tray preview matches worn ring 100%) */
    const RING_STYLES = [
      { id: 'heart', name: '루비 하트', hex: '#ef3b78' },
      { id: 'crown', name: '골드 왕관', hex: '#ff4d94' },
      { id: 'diamond', name: '아쿠아 다이아', hex: '#4cc9f0' },
      { id: 'flower', name: '핑크 꽃', hex: '#ff6ca8' },
      { id: 'ribbon', name: '라벤더 리본', hex: '#b884ff' },
      { id: 'pearl', name: '진주 반지', hex: '#fff0f7' }
    ];

    const BRACELET_STYLES = [
      { id: 'pearl_heart', name: '진주 하트' },
      { id: 'rainbow_gem', name: '무지개 보석' },
      { id: 'yuha_name', name: 'YUHA 이름' },
      { id: 'gold_crown', name: '골드 왕관' },
      { id: 'butterfly_flower', name: '나비 꽃' },
      { id: 'diamond_ribbon', name: '다이아 리본' }
    ];

    /* Exact pixel-aligned coordinates mapped to nail_hand_base.png (1200x900) */
    const FINGERS = [
      { id: 0, name: '엄지', cx: 340, cy: 438, nailW: 36, nailH: 70, angle: -0.56, ringX: 400, ringY: 535, ringW: 68, ringAngle: -0.52 },
      { id: 1, name: '검지', cx: 472, cy: 162, nailW: 41, nailH: 68, angle: -0.11, ringX: 497, ringY: 385, ringW: 64, ringAngle: -0.11 },
      { id: 2, name: '중지', cx: 603, cy: 114, nailW: 42, nailH: 72, angle: 0.0,   ringX: 598, ringY: 370, ringW: 66, ringAngle: 0.0 },
      { id: 3, name: '약지', cx: 714, cy: 165, nailW: 40, nailH: 70, angle: 0.09,  ringX: 684, ringY: 385, ringW: 62, ringAngle: 0.10 },
      { id: 4, name: '새끼', cx: 819, cy: 290, nailW: 34, nailH: 59, angle: 0.28,  ringX: 766, ringY: 448, ringW: 54, ringAngle: 0.28 }
    ];

    const WRIST = { cx: 632, cy: 816, halfW: 112, dip: 26 };

    const LOCAL_W = 200;
    const LOCAL_H = 260;
    const nailLayers = FINGERS.map(() => {
      const c = document.createElement('canvas');
      c.width = LOCAL_W;
      c.height = LOCAL_H;
      return c;
    });

    const nailState = {
      tool: 'polish',       /* 'polish' | 'fill' | 'charm' | 'ring' | 'bracelet' | 'remover' */
      colorTab: 'glitter',  /* 'glitter' | 'normal' */
      normalColorIdx: 1,
      glitterColorIdx: 2,   /* Pearl Rose Pink */
      charmId: 'heart_gem',
      ringId: 'heart',
      braceletId: 'none',
      zoomFinger: -1,       /* -1 = full hand, 0..4 = zoomed finger */
      rings: [null, null, null, null, null]
    };

    /* Magnetic snap highlight & sparkle particle state */
    let snapHighlight = null; /* { kind: 'ring', fingerIdx } | { kind: 'bracelet' } | null */
    let sparkles = [];
    let sparkleRaf = null;

    let undoStack = [];
    let isPointerDown = false;
    let activeFingerIdx = -1;
    let lastLocalPt = null;
    let rainbowHue = 330;
    let draftSaveTimer = null;

    function isPearlMode() {
      return nailState.colorTab === 'glitter';
    }

    function getActiveColorObj() {
      if (isPearlMode()) {
        return CONFIG.GLITTER_COLORS[nailState.glitterColorIdx] || CONFIG.GLITTER_COLORS[1];
      }
      return CONFIG.NORMAL_COLORS[nailState.normalColorIdx] || CONFIG.NORMAL_COLORS[1];
    }

    function traceNailPath(targetCtx) {
      targetCtx.beginPath();
      targetCtx.moveTo(100, 246);
      targetCtx.bezierCurveTo(32, 246, 18, 196, 18, 126);
      targetCtx.bezierCurveTo(18, 46, 48, 14, 100, 14);
      targetCtx.bezierCurveTo(152, 14, 182, 46, 182, 126);
      targetCtx.bezierCurveTo(182, 196, 168, 246, 100, 246);
      targetCtx.closePath();
    }

    /* ---------- Sparkle Burst Feedback ---------- */
    function spawnSparkles(cx, cy, count, spread) {
      const n = count || 12;
      const sp = spread || 36;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const speed = 1.2 + Math.random() * 2.8;
        sparkles.push({
          x: cx + (Math.random() - 0.5) * sp,
          y: cy + (Math.random() - 0.5) * sp,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed - 0.8,
          r: 6 + Math.random() * 7,
          life: 1
        });
      }
      if (!sparkleRaf) {
        sparkleRaf = requestAnimationFrame(stepSparkles);
      }
    }

    function stepSparkles() {
      for (let i = sparkles.length - 1; i >= 0; i--) {
        const s = sparkles[i];
        s.x += s.vx;
        s.y += s.vy;
        s.life -= 0.042;
        if (s.life <= 0) sparkles.splice(i, 1);
      }
      render();
      if (sparkles.length > 0) {
        sparkleRaf = requestAnimationFrame(stepSparkles);
      } else {
        sparkleRaf = null;
      }
    }

    /* ---------- Auto-Save Draft to IndexedDB ---------- */
    function scheduleDraftSave() {
      clearTimeout(draftSaveTimer);
      draftSaveTimer = setTimeout(saveDraftNow, 700);
    }

    async function saveDraftNow() {
      clearTimeout(draftSaveTimer);
      if (!Storage || !Storage.saveDraft) return;
      await Storage.saveDraft({
        templateId: DRAFT_ID,
        layers: nailLayers.map((c) => c.toDataURL('image/png')),
        rings: nailState.rings,
        braceletId: nailState.braceletId,
        updatedAt: Date.now()
      });
    }

    async function loadDraftIfAny() {
      if (!Storage || !Storage.getDraft) return;
      const draft = await Storage.getDraft(DRAFT_ID);
      if (!draft) return;
      if (Array.isArray(draft.rings) && draft.rings.length === 5) {
        nailState.rings = draft.rings;
      }
      if (typeof draft.braceletId === 'string') {
        nailState.braceletId = draft.braceletId;
      }
      if (Array.isArray(draft.layers)) {
        await Promise.all(draft.layers.map((url, idx) => new Promise((resolve) => {
          if (!url || !nailLayers[idx]) { resolve(); return; }
          const img = new Image();
          img.onload = () => {
            const lctx = nailLayers[idx].getContext('2d');
            lctx.clearRect(0, 0, LOCAL_W, LOCAL_H);
            lctx.drawImage(img, 0, 0, LOCAL_W, LOCAL_H);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = url;
        })));
      }
      if (opts.onStateSync) opts.onStateSync();
      render();
    }

    function pushUndo() {
      const snaps = nailLayers.map((c) => {
        const copy = document.createElement('canvas');
        copy.width = LOCAL_W;
        copy.height = LOCAL_H;
        copy.getContext('2d').drawImage(c, 0, 0);
        return copy;
      });
      undoStack.push({
        layers: snaps,
        rings: nailState.rings.slice(),
        braceletId: nailState.braceletId
      });
      if (undoStack.length > 14) undoStack.shift();
      if (opts.onUndoState) opts.onUndoState(undoStack.length > 0);
    }

    function undo() {
      if (undoStack.length === 0) return;
      const prev = undoStack.pop();
      prev.layers.forEach((snap, idx) => {
        const lctx = nailLayers[idx].getContext('2d');
        lctx.clearRect(0, 0, LOCAL_W, LOCAL_H);
        lctx.drawImage(snap, 0, 0);
      });
      nailState.rings = prev.rings;
      nailState.braceletId = prev.braceletId;
      Audio.playEffect('undo');
      if (opts.onUndoState) opts.onUndoState(undoStack.length > 0);
      if (opts.onStateSync) opts.onStateSync();
      scheduleDraftSave();
      render();
    }

    function clearAll() {
      pushUndo();
      nailLayers.forEach((c) => c.getContext('2d').clearRect(0, 0, LOCAL_W, LOCAL_H));
      nailState.rings = [null, null, null, null, null];
      nailState.braceletId = 'none';
      Audio.playEffect('clear');
      if (opts.onStateSync) opts.onStateSync();
      scheduleDraftSave();
      render();
    }

    function clearRings() {
      pushUndo();
      nailState.rings = [null, null, null, null, null];
      Audio.playEffect('undo');
      scheduleDraftSave();
      render();
    }

    /* ---------- 1.4x Larger, Crisper Nail Charms ---------- */
    function drawCharmGraphic(lctx, charmId, x, y, hex, scaleMul) {
      const sc = scaleMul || 1.38;
      lctx.save();
      lctx.translate(x, y);
      lctx.scale(sc, sc);
      lctx.shadowColor = 'rgba(46, 26, 40, 0.28)';
      lctx.shadowBlur = 6;
      lctx.shadowOffsetY = 2;
      lctx.lineCap = 'round';
      lctx.lineJoin = 'round';

      switch (charmId) {
        case 'heart_gem':
          lctx.fillStyle = hex || '#ef3b78';
          lctx.strokeStyle = '#ffffff';
          lctx.lineWidth = 4;
          lctx.beginPath();
          lctx.moveTo(0, 26);
          lctx.bezierCurveTo(-34, 2, -30, -26, -12, -26);
          lctx.bezierCurveTo(-3, -26, 0, -16, 0, -13);
          lctx.bezierCurveTo(0, -16, 3, -26, 12, -26);
          lctx.bezierCurveTo(30, -26, 34, 2, 0, 26);
          lctx.closePath();
          lctx.fill(); lctx.stroke();
          Pearl.drawFastGlint(lctx, -9, -11, 7, 0.95);
          break;

        case 'diamond':
          lctx.fillStyle = '#dff8ff';
          lctx.strokeStyle = '#38bdf8';
          lctx.lineWidth = 3.5;
          lctx.beginPath();
          lctx.moveTo(0, -28); lctx.lineTo(24, -5); lctx.lineTo(0, 28); lctx.lineTo(-24, -5);
          lctx.closePath();
          lctx.fill(); lctx.stroke();
          lctx.fillStyle = '#7dd3fc';
          lctx.globalAlpha = 0.55;
          lctx.beginPath();
          lctx.moveTo(0, -16); lctx.lineTo(13, -5); lctx.lineTo(0, 16); lctx.lineTo(-13, -5);
          lctx.closePath();
          lctx.fill();
          lctx.globalAlpha = 1;
          Pearl.drawFastGlint(lctx, -5, -8, 8, 0.95);
          break;

        case 'pearl_dot': {
          const g = lctx.createRadialGradient(-6, -6, 2, 0, 0, 20);
          g.addColorStop(0, '#ffffff');
          g.addColorStop(0.55, '#fff0f7');
          g.addColorStop(1, '#d4bfd9');
          lctx.fillStyle = g;
          lctx.beginPath(); lctx.arc(0, 0, 20, 0, Math.PI * 2); lctx.fill();
          Pearl.drawFastGlint(lctx, -7, -7, 6, 0.9);
          break;
        }

        case 'ribbon':
          lctx.fillStyle = hex || '#ff6ca8';
          lctx.strokeStyle = '#ffffff';
          lctx.lineWidth = 3.5;
          lctx.beginPath();
          lctx.moveTo(0, 0); lctx.bezierCurveTo(-32, -24, -32, 24, 0, 0);
          lctx.bezierCurveTo(32, -24, 32, 24, 0, 0);
          lctx.fill(); lctx.stroke();
          lctx.beginPath(); lctx.arc(0, 0, 7.5, 0, Math.PI * 2); lctx.fill(); lctx.stroke();
          break;

        case 'star':
          lctx.fillStyle = '#ffd426';
          lctx.strokeStyle = '#ffffff';
          lctx.lineWidth = 3.5;
          lctx.beginPath();
          for (let i = 0; i < 10; i++) {
            const r = i % 2 === 0 ? 28 : 13;
            const a = (i * Math.PI) / 5 - Math.PI / 2;
            if (i === 0) lctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
            else lctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          lctx.closePath();
          lctx.fill(); lctx.stroke();
          break;

        case 'flower':
          lctx.fillStyle = hex || '#ff85b3';
          lctx.strokeStyle = '#ffffff';
          lctx.lineWidth = 3;
          for (let i = 0; i < 5; i++) {
            const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
            lctx.beginPath();
            lctx.arc(Math.cos(a) * 15, Math.sin(a) * 15, 11.5, 0, Math.PI * 2);
            lctx.fill(); lctx.stroke();
          }
          lctx.fillStyle = '#ffd426';
          lctx.beginPath(); lctx.arc(0, 0, 9.5, 0, Math.PI * 2); lctx.fill();
          break;

        case 'butterfly':
          lctx.fillStyle = hex || '#b884ff';
          lctx.strokeStyle = '#ffffff';
          lctx.lineWidth = 3;
          lctx.beginPath(); lctx.ellipse(-15, -8, 14, 11, -0.4, 0, Math.PI * 2); lctx.fill(); lctx.stroke();
          lctx.beginPath(); lctx.ellipse(15, -8, 14, 11, 0.4, 0, Math.PI * 2); lctx.fill(); lctx.stroke();
          lctx.beginPath(); lctx.ellipse(-11, 10, 10, 8, 0.3, 0, Math.PI * 2); lctx.fill(); lctx.stroke();
          lctx.beginPath(); lctx.ellipse(11, 10, 10, 8, -0.3, 0, Math.PI * 2); lctx.fill(); lctx.stroke();
          break;

        case 'crown':
          lctx.fillStyle = '#ffd426';
          lctx.strokeStyle = '#ffffff';
          lctx.lineWidth = 3.5;
          lctx.beginPath();
          lctx.moveTo(-25, 16); lctx.lineTo(-28, -14); lctx.lineTo(-11, 0);
          lctx.lineTo(0, -23); lctx.lineTo(11, 0); lctx.lineTo(28, -14); lctx.lineTo(25, 16);
          lctx.closePath();
          lctx.fill(); lctx.stroke();
          lctx.fillStyle = '#ff4d94';
          lctx.beginPath(); lctx.arc(0, 5, 6.5, 0, Math.PI * 2); lctx.fill();
          break;

        case 'strawberry':
          lctx.fillStyle = '#ef3352';
          lctx.strokeStyle = '#ffffff';
          lctx.lineWidth = 3;
          lctx.beginPath();
          lctx.moveTo(0, 24); lctx.bezierCurveTo(-22, 14, -22, -12, 0, -12); lctx.bezierCurveTo(22, -12, 22, 14, 0, 24);
          lctx.closePath();
          lctx.fill(); lctx.stroke();
          lctx.fillStyle = '#25b864';
          lctx.beginPath(); lctx.moveTo(-14, -9); lctx.lineTo(0, -20); lctx.lineTo(14, -9); lctx.closePath(); lctx.fill();
          break;

        case 'sparkle':
        default:
          Pearl.drawFastGlint(lctx, 0, 0, 20, 1);
          Pearl.drawFastGlint(lctx, 18, -16, 9, 0.92);
          break;
      }

      lctx.restore();
    }

    /* ---------- 6 Signature Princess Rings ---------- */
    function drawRingGraphic(targetCtx, x, y, width, angle, ringType, hex) {
      targetCtx.save();
      targetCtx.translate(x, y);
      targetCtx.rotate(angle);

      const bw = width * 0.54;
      const bandGrad = targetCtx.createLinearGradient(-bw, 0, bw, 0);
      bandGrad.addColorStop(0, '#c78c18');
      bandGrad.addColorStop(0.35, '#fff2b2');
      bandGrad.addColorStop(0.68, '#f4b924');
      bandGrad.addColorStop(1, '#b87a0f');

      targetCtx.shadowColor = 'rgba(70, 35, 50, 0.28)';
      targetCtx.shadowBlur = 7;
      targetCtx.shadowOffsetY = 3;
      targetCtx.strokeStyle = bandGrad;
      targetCtx.lineWidth = Math.max(9, width * 0.17);
      targetCtx.lineCap = 'round';
      targetCtx.beginPath();
      targetCtx.moveTo(-bw, -2);
      targetCtx.quadraticCurveTo(0, width * 0.18, bw, -2);
      targetCtx.stroke();

      targetCtx.strokeStyle = '#ffffff';
      targetCtx.lineWidth = 2.5;
      const sc = width / 64;
      targetCtx.scale(sc, sc);

      if (ringType === 'crown') {
        targetCtx.fillStyle = '#ffd426';
        targetCtx.beginPath();
        targetCtx.moveTo(-18, 6); targetCtx.lineTo(-20, -14); targetCtx.lineTo(-8, -4);
        targetCtx.lineTo(0, -20); targetCtx.lineTo(8, -4); targetCtx.lineTo(20, -14); targetCtx.lineTo(18, 6);
        targetCtx.closePath();
        targetCtx.fill(); targetCtx.stroke();
        targetCtx.fillStyle = hex || '#ff4d94';
        targetCtx.beginPath(); targetCtx.arc(0, -2, 5, 0, Math.PI * 2); targetCtx.fill();
      } else if (ringType === 'diamond') {
        targetCtx.fillStyle = '#dff8ff';
        targetCtx.strokeStyle = '#38bdf8';
        targetCtx.beginPath();
        targetCtx.moveTo(0, -20); targetCtx.lineTo(17, -4); targetCtx.lineTo(0, 14); targetCtx.lineTo(-17, -4);
        targetCtx.closePath();
        targetCtx.fill(); targetCtx.stroke();
        Pearl.drawFastGlint(targetCtx, -4, -7, 8, 0.95);
      } else if (ringType === 'flower') {
        targetCtx.fillStyle = hex || '#ff6ca8';
        for (let i = 0; i < 5; i++) {
          const a = (i * Math.PI * 2) / 5;
          targetCtx.beginPath();
          targetCtx.arc(Math.cos(a) * 11, Math.sin(a) * 11 - 2, 8, 0, Math.PI * 2);
          targetCtx.fill(); targetCtx.stroke();
        }
        targetCtx.fillStyle = '#ffd426';
        targetCtx.beginPath(); targetCtx.arc(0, -2, 6.5, 0, Math.PI * 2); targetCtx.fill();
      } else if (ringType === 'ribbon') {
        targetCtx.fillStyle = hex || '#b884ff';
        targetCtx.beginPath();
        targetCtx.moveTo(0, -2); targetCtx.bezierCurveTo(-24, -19, -24, 15, 0, -2);
        targetCtx.bezierCurveTo(24, -19, 24, 15, 0, -2);
        targetCtx.fill(); targetCtx.stroke();
        targetCtx.beginPath(); targetCtx.arc(0, -2, 5.5, 0, Math.PI * 2); targetCtx.fill(); targetCtx.stroke();
      } else if (ringType === 'pearl') {
        const g = targetCtx.createRadialGradient(-4, -9, 1, 0, -3, 14);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.55, '#fff0f7');
        g.addColorStop(1, '#d3bdd9');
        targetCtx.fillStyle = g;
        targetCtx.beginPath(); targetCtx.arc(0, -3, 14, 0, Math.PI * 2); targetCtx.fill();
        Pearl.drawFastGlint(targetCtx, -5, -8, 6, 0.95);
      } else {
        targetCtx.fillStyle = hex || '#ef3b78';
        targetCtx.beginPath();
        targetCtx.moveTo(0, 15);
        targetCtx.bezierCurveTo(-24, -2, -20, -22, -8, -22);
        targetCtx.bezierCurveTo(-2, -22, 0, -14, 0, -12);
        targetCtx.bezierCurveTo(0, -14, 2, -22, 8, -22);
        targetCtx.bezierCurveTo(20, -22, 24, -2, 0, 15);
        targetCtx.closePath();
        targetCtx.fill(); targetCtx.stroke();
        Pearl.drawFastGlint(targetCtx, -6, -10, 7, 0.95);
      }
      targetCtx.restore();
    }

    /* ---------- 6 Signature Wearable Wrist Bracelets ---------- */
    function drawPearlSphere(targetCtx, x, y, r, hex) {
      const rgb = Pearl.hexToRgb(hex);
      const light = Pearl.mixRgb(rgb, { r: 255, g: 255, b: 255 }, 0.65);
      const deep = Pearl.mixRgb(rgb, { r: 50, g: 20, b: 65 }, 0.22);
      const g = targetCtx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.35, Pearl.rgbToRgba(light, 1));
      g.addColorStop(0.78, hex);
      g.addColorStop(1, Pearl.rgbToRgba(deep, 1));
      targetCtx.fillStyle = g;
      targetCtx.beginPath();
      targetCtx.arc(x, y, r, 0, Math.PI * 2);
      targetCtx.fill();
    }

    function drawBraceletGraphic(targetCtx, styleId, cx, cy, halfW, dip) {
      if (!styleId || styleId === 'none') return;
      function pt(t) {
        return {
          x: (cx - halfW) + t * (halfW * 2),
          y: cy + Math.sin(t * Math.PI) * dip
        };
      }
      const sc = halfW / 112;

      targetCtx.save();
      targetCtx.shadowColor = 'rgba(70, 30, 55, 0.26)';
      targetCtx.shadowBlur = 10 * sc;
      targetCtx.shadowOffsetY = 5 * sc;

      const p0 = pt(0);
      const pMid = pt(0.5);
      const p1 = pt(1);
      targetCtx.strokeStyle = styleId === 'diamond_ribbon' ? '#a5c8e8' : '#e8b323';
      targetCtx.lineWidth = (styleId === 'gold_crown' ? 7 : 5) * sc;
      targetCtx.lineCap = 'round';
      targetCtx.beginPath();
      targetCtx.moveTo(p0.x, p0.y);
      targetCtx.quadraticCurveTo(pMid.x, pMid.y + 18 * sc, p1.x, p1.y);
      targetCtx.stroke();

      if (styleId === 'pearl_heart') {
        const count = 11;
        for (let i = 0; i < count; i++) {
          const p = pt(i / (count - 1));
          drawPearlSphere(targetCtx, p.x, p.y, (i === 5 ? 14 : 12.5) * sc, i % 2 === 0 ? '#f7eaf5' : '#ffc2de');
        }
        const c = pt(0.5);
        targetCtx.fillStyle = '#ef3b78';
        targetCtx.strokeStyle = '#ffffff';
        targetCtx.lineWidth = 3 * sc;
        targetCtx.beginPath();
        targetCtx.moveTo(c.x, c.y + 42 * sc);
        targetCtx.bezierCurveTo(c.x - 28 * sc, c.y + 22 * sc, c.x - 24 * sc, c.y + 2 * sc, c.x - 9 * sc, c.y + 2 * sc);
        targetCtx.bezierCurveTo(c.x - 2 * sc, c.y + 2 * sc, c.x, c.y + 11 * sc, c.x, c.y + 14 * sc);
        targetCtx.bezierCurveTo(c.x, c.y + 11 * sc, c.x + 2 * sc, c.y + 2 * sc, c.x + 9 * sc, c.y + 2 * sc);
        targetCtx.bezierCurveTo(c.x + 24 * sc, c.y + 2 * sc, c.x + 28 * sc, c.y + 22 * sc, c.x, c.y + 42 * sc);
        targetCtx.closePath();
        targetCtx.fill(); targetCtx.stroke();
        Pearl.drawFastGlint(targetCtx, c.x - 6 * sc, c.y + 16 * sc, 7 * sc, 0.95);
      } else if (styleId === 'rainbow_gem') {
        const colors = ['#ff6b9d', '#ffa64d', '#ffe052', '#6ce08c', '#54d0ff', '#a884ff', '#ff75c3', '#ffd44d', '#54e0c8', '#7aa8ff', '#d48cff'];
        for (let i = 0; i < colors.length; i++) {
          const p = pt(i / (colors.length - 1));
          drawPearlSphere(targetCtx, p.x, p.y, 13.5 * sc, colors[i]);
          if (i % 3 === 1) Pearl.drawFastGlint(targetCtx, p.x - 4 * sc, p.y - 4 * sc, 6 * sc, 0.9);
        }
      } else if (styleId === 'yuha_name') {
        const slots = ['🫧', '🫧', 'Y', 'U', 'H', 'A', '♥', '🫧', '🫧'];
        for (let i = 0; i < slots.length; i++) {
          const p = pt(i / (slots.length - 1));
          const ch = slots[i];
          if (ch === '🫧') {
            drawPearlSphere(targetCtx, p.x, p.y, 13 * sc, i % 2 === 0 ? '#ffc4e1' : '#f5e8ff');
          } else {
            drawPearlSphere(targetCtx, p.x, p.y, 17 * sc, '#ffffff');
            targetCtx.strokeStyle = '#e04896';
            targetCtx.lineWidth = 2.5 * sc;
            targetCtx.beginPath(); targetCtx.arc(p.x, p.y, 16.5 * sc, 0, Math.PI * 2); targetCtx.stroke();
            targetCtx.shadowBlur = 0;
            targetCtx.fillStyle = ch === '♥' ? '#ef3352' : '#c2207f';
            targetCtx.font = `900 ${Math.round(18 * sc)}px "Noto Sans KR", sans-serif`;
            targetCtx.textAlign = 'center';
            targetCtx.textBaseline = 'middle';
            targetCtx.fillText(ch, p.x, p.y + 1 * sc);
          }
        }
      } else if (styleId === 'gold_crown') {
        for (let i = 0; i < 9; i++) {
          const p = pt(i / 8);
          drawPearlSphere(targetCtx, p.x, p.y, (i === 4 ? 10 : 8.5) * sc, '#ffd44d');
        }
        const c = pt(0.5);
        targetCtx.fillStyle = '#ffd426';
        targetCtx.strokeStyle = '#ffffff';
        targetCtx.lineWidth = 3 * sc;
        targetCtx.beginPath();
        targetCtx.moveTo(c.x - 24 * sc, c.y + 24 * sc); targetCtx.lineTo(c.x - 26 * sc, c.y - 6 * sc); targetCtx.lineTo(c.x - 10 * sc, c.y + 6 * sc);
        targetCtx.lineTo(c.x, c.y - 14 * sc); targetCtx.lineTo(c.x + 10 * sc, c.y + 6 * sc); targetCtx.lineTo(c.x + 26 * sc, c.y - 6 * sc); targetCtx.lineTo(c.x + 24 * sc, c.y + 24 * sc);
        targetCtx.closePath();
        targetCtx.fill(); targetCtx.stroke();
        targetCtx.fillStyle = '#ff4d94';
        targetCtx.beginPath(); targetCtx.arc(c.x, c.y + 12 * sc, 5.5 * sc, 0, Math.PI * 2); targetCtx.fill();
        Pearl.drawFastGlint(targetCtx, c.x, c.y - 12 * sc, 8 * sc, 0.95);
      } else if (styleId === 'butterfly_flower') {
        const count = 9;
        for (let i = 0; i < count; i++) {
          const p = pt(i / (count - 1));
          if (i === 4) {
            targetCtx.fillStyle = '#c084fc';
            targetCtx.strokeStyle = '#ffffff';
            targetCtx.lineWidth = 2.5 * sc;
            targetCtx.beginPath(); targetCtx.ellipse(p.x - 16 * sc, p.y - 6 * sc, 15 * sc, 11 * sc, -0.4, 0, Math.PI * 2); targetCtx.fill(); targetCtx.stroke();
            targetCtx.beginPath(); targetCtx.ellipse(p.x + 16 * sc, p.y - 6 * sc, 15 * sc, 11 * sc, 0.4, 0, Math.PI * 2); targetCtx.fill(); targetCtx.stroke();
            targetCtx.beginPath(); targetCtx.ellipse(p.x - 12 * sc, p.y + 10 * sc, 11 * sc, 9 * sc, 0.3, 0, Math.PI * 2); targetCtx.fill(); targetCtx.stroke();
            targetCtx.beginPath(); targetCtx.ellipse(p.x + 12 * sc, p.y + 10 * sc, 11 * sc, 9 * sc, -0.3, 0, Math.PI * 2); targetCtx.fill(); targetCtx.stroke();
            Pearl.drawFastGlint(targetCtx, p.x, p.y - 4 * sc, 7 * sc, 0.9);
          } else {
            drawPearlSphere(targetCtx, p.x, p.y, 12.5 * sc, i % 2 === 0 ? '#e4c4ff' : '#ffb8dc');
          }
        }
      } else if (styleId === 'diamond_ribbon') {
        const count = 9;
        for (let i = 0; i < count; i++) {
          const p = pt(i / (count - 1));
          if (i !== 4) {
            targetCtx.fillStyle = '#dff8ff';
            targetCtx.strokeStyle = '#4cc9f0';
            targetCtx.lineWidth = 2.5 * sc;
            targetCtx.beginPath();
            targetCtx.moveTo(p.x, p.y - 13 * sc); targetCtx.lineTo(p.x + 11 * sc, p.y); targetCtx.lineTo(p.x, p.y + 13 * sc); targetCtx.lineTo(p.x - 11 * sc, p.y);
            targetCtx.closePath();
            targetCtx.fill(); targetCtx.stroke();
          }
        }
        const c = pt(0.5);
        targetCtx.fillStyle = '#ff6ca8';
        targetCtx.strokeStyle = '#ffffff';
        targetCtx.lineWidth = 3 * sc;
        targetCtx.beginPath();
        targetCtx.moveTo(c.x, c.y); targetCtx.bezierCurveTo(c.x - 36 * sc, c.y - 26 * sc, c.x - 36 * sc, c.y + 26 * sc, c.x, c.y);
        targetCtx.bezierCurveTo(c.x + 36 * sc, c.y - 26 * sc, c.x + 36 * sc, c.y + 26 * sc, c.x, c.y);
        targetCtx.fill(); targetCtx.stroke();
        targetCtx.beginPath(); targetCtx.arc(c.x, c.y, 8 * sc, 0, Math.PI * 2); targetCtx.fill(); targetCtx.stroke();
        Pearl.drawFastGlint(targetCtx, c.x - 14 * sc, c.y - 8 * sc, 7 * sc, 0.95);
      }

      targetCtx.restore();
    }

    /* ---------- Actual Preview DataURL Generators for Tray & Drag Ghost ---------- */
    const previewCache = new Map();

    function getCharmPreviewUrl(charmObj) {
      const key = `charm_${charmObj.id}`;
      if (previewCache.has(key)) return previewCache.get(key);
      const c = document.createElement('canvas');
      c.width = 96; c.height = 96;
      drawCharmGraphic(c.getContext('2d'), charmObj.id, 48, 48, charmObj.hex, 1.15);
      const url = c.toDataURL();
      previewCache.set(key, url);
      return url;
    }

    function getRingPreviewUrl(ringObj) {
      const key = `ring_${ringObj.id}`;
      if (previewCache.has(key)) return previewCache.get(key);
      const c = document.createElement('canvas');
      c.width = 110; c.height = 96;
      drawRingGraphic(c.getContext('2d'), 55, 56, 78, 0, ringObj.id, ringObj.hex);
      const url = c.toDataURL();
      previewCache.set(key, url);
      return url;
    }

    function getBraceletPreviewUrl(brObj) {
      const key = `br_${brObj.id}`;
      if (previewCache.has(key)) return previewCache.get(key);
      const c = document.createElement('canvas');
      c.width = 220; c.height = 116;
      drawBraceletGraphic(c.getContext('2d'), brObj.id, 110, 44, 86, 20);
      const url = c.toDataURL();
      previewCache.set(key, url);
      return url;
    }

    /* ---------- Magnetic Snap Guide Rendering ---------- */
    function drawSnapGuide() {
      if (!snapHighlight) return;
      ctx.save();
      if (snapHighlight.kind === 'ring') {
        const f = FINGERS[snapHighlight.fingerIdx];
        if (f) {
          ctx.translate(f.ringX, f.ringY);
          ctx.rotate(f.ringAngle);
          ctx.strokeStyle = 'rgba(255, 77, 148, 0.85)';
          ctx.fillStyle = 'rgba(255, 182, 222, 0.35)';
          ctx.lineWidth = 5;
          ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.ellipse(0, 0, f.ringW * 0.68, 26, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          Pearl.drawFastGlint(ctx, -f.ringW * 0.5, -14, 10, 0.95);
          Pearl.drawFastGlint(ctx, f.ringW * 0.5, 10, 8, 0.95);
        }
      } else if (snapHighlight.kind === 'bracelet') {
        ctx.strokeStyle = 'rgba(245, 183, 0, 0.92)';
        ctx.fillStyle = 'rgba(255, 236, 150, 0.28)';
        ctx.lineWidth = 6;
        ctx.setLineDash([12, 8]);
        ctx.beginPath();
        ctx.ellipse(WRIST.cx, WRIST.cy + 14, WRIST.halfW + 18, 42, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        Pearl.drawFastGlint(ctx, WRIST.cx - 80, WRIST.cy - 10, 11, 0.95);
        Pearl.drawFastGlint(ctx, WRIST.cx + 80, WRIST.cy - 10, 11, 0.95);
      }
      ctx.restore();
    }

    /* ---------- Main Canvas Renderer ---------- */
    function getNailTransform(idx) {
      const f = FINGERS[idx];
      return {
        cx: f.cx,
        cy: f.cy,
        scaleX: f.nailW / (LOCAL_W * 0.82),
        scaleY: f.nailH / (LOCAL_H * 0.90),
        angle: f.angle
      };
    }

    function drawSingleNailOverlay(idx) {
      const tr = getNailTransform(idx);
      ctx.save();
      ctx.translate(tr.cx, tr.cy);
      ctx.rotate(tr.angle);
      ctx.scale(tr.scaleX, tr.scaleY);
      ctx.translate(-LOCAL_W * 0.5, -LOCAL_H * 0.5);

      ctx.save();
      traceNailPath(ctx);
      ctx.clip();
      ctx.drawImage(nailLayers[idx], 0, 0);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
      ctx.beginPath();
      ctx.ellipse(66, 98, 16, 60, -0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.ellipse(62, 54, 7, 14, -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.restore();
    }

    function render() {
      ctx.clearRect(0, 0, W, H);
      if (!handLoaded) {
        ctx.fillStyle = '#ffeef7';
        ctx.fillRect(0, 0, W, H);
        return;
      }

      if (nailState.zoomFinger >= 0) {
        const f = FINGERS[nailState.zoomFinger];
        const zoomFactor = 3.2;
        ctx.save();
        ctx.translate(W * 0.5, H * 0.48);
        ctx.rotate(-f.angle);
        ctx.scale(zoomFactor, zoomFactor);
        ctx.drawImage(handImg, -f.cx, -f.cy, W, H);
        ctx.restore();

        ctx.save();
        ctx.translate(W * 0.5, H * 0.48);
        const sX = (f.nailW * zoomFactor) / (LOCAL_W * 0.82);
        const sY = (f.nailH * zoomFactor) / (LOCAL_H * 0.90);
        ctx.scale(sX, sY);
        ctx.translate(-LOCAL_W * 0.5, -LOCAL_H * 0.5);
        ctx.save();
        traceNailPath(ctx);
        ctx.clip();
        ctx.drawImage(nailLayers[nailState.zoomFinger], 0, 0);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
        ctx.beginPath();
        ctx.ellipse(66, 98, 16, 60, -0.14, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.restore();
      } else {
        ctx.drawImage(handImg, 0, 0, W, H);

        FINGERS.forEach((f, idx) => {
          drawSingleNailOverlay(idx);
          const rg = nailState.rings[idx];
          if (rg) drawRingGraphic(ctx, f.ringX, f.ringY, f.ringW, f.ringAngle, rg.type, rg.hex);
        });

        drawBraceletGraphic(ctx, nailState.braceletId, WRIST.cx, WRIST.cy, WRIST.halfW, WRIST.dip);
        drawSnapGuide();
      }

      for (let i = 0; i < sparkles.length; i++) {
        const s = sparkles[i];
        Pearl.drawFastGlint(ctx, s.x, s.y, s.r * s.life, s.life);
      }
    }

    /* ---------- Coordinate & Magnetic Hit Testing ---------- */
    function clientToCanvasPt(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (clientX - rect.left) * (W / rect.width),
        y: (clientY - rect.top) * (H / rect.height)
      };
    }

    function toLocalNail(pt, idx) {
      const f = FINGERS[idx];
      if (nailState.zoomFinger === idx) {
        const zoomFactor = 3.2;
        const sX = (f.nailW * zoomFactor) / (LOCAL_W * 0.82);
        const sY = (f.nailH * zoomFactor) / (LOCAL_H * 0.90);
        return {
          x: (pt.x - W * 0.5) / sX + LOCAL_W * 0.5,
          y: (pt.y - H * 0.48) / sY + LOCAL_H * 0.5
        };
      }
      const tr = getNailTransform(idx);
      const dx = pt.x - tr.cx;
      const dy = pt.y - tr.cy;
      const cos = Math.cos(-tr.angle);
      const sin = Math.sin(-tr.angle);
      return {
        x: (dx * cos - dy * sin) / tr.scaleX + LOCAL_W * 0.5,
        y: (dx * sin + dy * cos) / tr.scaleY + LOCAL_H * 0.5
      };
    }

    function hitTestNail(pt) {
      const indices = nailState.zoomFinger >= 0 ? [nailState.zoomFinger] : [0, 1, 2, 3, 4];
      for (let k = 0; k < indices.length; k++) {
        const idx = indices[k];
        const loc = toLocalNail(pt, idx);
        if (loc.x >= -22 && loc.x <= LOCAL_W + 22 && loc.y >= -22 && loc.y <= LOCAL_H + 22) {
          return { fingerIdx: idx, x: loc.x, y: loc.y };
        }
      }
      return null;
    }

    /* Generous magnetic snap radius (~95px) for 5yo finger dragging */
    function findMagneticRingFinger(pt) {
      if (nailState.zoomFinger >= 0) return -1;
      let best = -1;
      let bestDist = 96;
      FINGERS.forEach((f, idx) => {
        const d = Math.hypot(pt.x - f.ringX, pt.y - f.ringY);
        if (d < bestDist) {
          bestDist = d;
          best = idx;
        }
      });
      return best;
    }

    function isInMagneticWristZone(pt) {
      if (nailState.zoomFinger >= 0) return false;
      return pt.y >= 620 && pt.y <= 920 && Math.abs(pt.x - WRIST.cx) <= 270;
    }

    /* External Drag-and-Snap API called by hub.js */
    function updateDragHover(kind, clientX, clientY) {
      const pt = clientToCanvasPt(clientX, clientY);
      if (kind === 'ring') {
        const fIdx = findMagneticRingFinger(pt);
        snapHighlight = fIdx >= 0 ? { kind: 'ring', fingerIdx: fIdx } : null;
      } else if (kind === 'bracelet') {
        snapHighlight = isInMagneticWristZone(pt) ? { kind: 'bracelet' } : null;
      } else {
        snapHighlight = null;
      }
      render();
      return snapHighlight;
    }

    function commitDragDrop(kind, itemObj, clientX, clientY) {
      const pt = clientToCanvasPt(clientX, clientY);
      snapHighlight = null;

      if (kind === 'ring') {
        const fIdx = findMagneticRingFinger(pt);
        if (fIdx >= 0) {
          pushUndo();
          nailState.rings[fIdx] = { type: itemObj.id, hex: itemObj.hex };
          Audio.playEffect('stamp');
          spawnSparkles(FINGERS[fIdx].ringX, FINGERS[fIdx].ringY, 14, 34);
          scheduleDraftSave();
          render();
          if (opts.onToast) opts.onToast(`💍 ${FINGERS[fIdx].name}에 ${itemObj.name} 반지를 착! 끼웠어요`);
          return true;
        }
      } else if (kind === 'bracelet') {
        if (isInMagneticWristZone(pt)) {
          setBracelet(itemObj.id);
          return true;
        }
      }

      render();
      return false;
    }

    function setBracelet(styleId) {
      pushUndo();
      nailState.braceletId = styleId;
      if (nailState.zoomFinger >= 0) {
        nailState.zoomFinger = -1;
        if (opts.onZoomChange) opts.onZoomChange(-1);
      }
      Audio.playEffect(styleId === 'none' ? 'undo' : 'rainbow');
      if (styleId !== 'none') {
        spawnSparkles(WRIST.cx, WRIST.cy + 12, 18, 160);
      }
      scheduleDraftSave();
      render();
    }

    function setZoomFinger(idx) {
      nailState.zoomFinger = idx;
      snapHighlight = null;
      if (opts.onZoomChange) opts.onZoomChange(idx);
      render();
    }

    /* ---------- Nail Painting ---------- */
    function paintLocalSegment(fingerIdx, p1, p2) {
      const lctx = nailLayers[fingerIdx].getContext('2d');
      const baseColor = getActiveColorObj();
      const pearl = isPearlMode();
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);

      if (nailState.tool === 'remover') {
        lctx.save();
        lctx.globalCompositeOperation = 'destination-out';
        lctx.lineCap = 'round';
        lctx.lineWidth = 48;
        lctx.beginPath();
        lctx.moveTo(p1.x, p1.y);
        lctx.lineTo(p2.x, p2.y);
        lctx.stroke();
        lctx.restore();
        Audio.playStrokeFeedback('eraser', false, false);
        return;
      }

      let colorObj = baseColor;
      if (baseColor.isRainbow) {
        rainbowHue = (rainbowHue + Math.max(4, dist * 0.7)) % 360;
        colorObj = Pearl.getRainbowColorObj(rainbowHue, pearl);
      }

      lctx.save();
      lctx.lineCap = 'round';
      lctx.lineJoin = 'round';
      lctx.strokeStyle = (pearl && !baseColor.isRainbow)
        ? Pearl.getPearlBrushPattern(lctx, colorObj)
        : colorObj.hex;
      lctx.lineWidth = 42;
      lctx.beginPath();
      lctx.moveTo(p1.x, p1.y);
      lctx.lineTo(p2.x, p2.y);
      lctx.stroke();

      if (pearl) {
        Pearl.drawNaturalStrokeShimmer(lctx, p2.x, p2.y, 20, 4, colorObj);
      }
      lctx.restore();
      Audio.playStrokeFeedback('brush', pearl, Boolean(baseColor.isRainbow));
    }

    function fillWholeNail(fingerIdx) {
      const lctx = nailLayers[fingerIdx].getContext('2d');
      const colorObj = getActiveColorObj();
      const pearl = isPearlMode();

      lctx.clearRect(0, 0, LOCAL_W, LOCAL_H);
      if (pearl) {
        Pearl.fillPearlRect(lctx, 0, 0, LOCAL_W, LOCAL_H, colorObj);
      } else if (colorObj.isRainbow) {
        Pearl.fillNormalRainbowRect(lctx, 0, 0, LOCAL_W, LOCAL_H);
      } else {
        lctx.fillStyle = colorObj.hex;
        lctx.fillRect(0, 0, LOCAL_W, LOCAL_H);
      }
      Audio.playEffect('fill');
      const f = FINGERS[fingerIdx];
      spawnSparkles(nailState.zoomFinger >= 0 ? W * 0.5 : f.cx, nailState.zoomFinger >= 0 ? H * 0.48 : f.cy, 10, 30);
      scheduleDraftSave();
      render();
    }

    /* Direct Canvas Pointer Interaction */
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      Audio.ensureAudio();
      const pt = clientToCanvasPt(e.clientX, e.clientY);

      if (nailState.tool === 'ring') {
        const fIdx = findMagneticRingFinger(pt);
        if (fIdx >= 0) {
          pushUndo();
          const rObj = RING_STYLES.find((r) => r.id === nailState.ringId) || RING_STYLES[0];
          const existing = nailState.rings[fIdx];
          if (existing && existing.type === rObj.id) {
            nailState.rings[fIdx] = null;
            Audio.playEffect('undo');
          } else {
            nailState.rings[fIdx] = { type: rObj.id, hex: rObj.hex };
            Audio.playEffect('stamp');
            spawnSparkles(FINGERS[fIdx].ringX, FINGERS[fIdx].ringY, 12, 32);
          }
          scheduleDraftSave();
          render();
        } else if (opts.onToast) {
          opts.onToast('아래 반지를 손가락으로 끌어다 놓거나, 손가락을 톡 눌러보세요!');
        }
        return;
      }

      if (nailState.tool === 'bracelet') {
        if (isInMagneticWristZone(pt) && nailState.braceletId !== 'none') {
          setBracelet('none');
          if (opts.onToast) opts.onToast('손목 팔찌를 뺐어요!');
        } else if (opts.onToast) {
          opts.onToast('아래 팔찌를 손목으로 끌어다 놓거나 톡 눌러 착용해 보세요!');
        }
        return;
      }

      const hit = hitTestNail(pt);
      if (!hit) {
        if (opts.onToast) opts.onToast('손톱 위를 톡 누르거나 쓱쓱 칠해보세요!');
        return;
      }

      if (nailState.tool === 'charm') {
        pushUndo();
        const chObj = NAIL_CHARMS.find((c) => c.id === nailState.charmId) || NAIL_CHARMS[0];
        const lctx = nailLayers[hit.fingerIdx].getContext('2d');
        drawCharmGraphic(lctx, chObj.id, hit.x, hit.y, chObj.hex, 1.42);
        Audio.playEffect('stamp');
        spawnSparkles(pt.x, pt.y, 8, 20);
        scheduleDraftSave();
        render();
        return;
      }

      pushUndo();
      isPointerDown = true;
      activeFingerIdx = hit.fingerIdx;
      lastLocalPt = { x: hit.x, y: hit.y };
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      paintLocalSegment(activeFingerIdx, lastLocalPt, lastLocalPt);
      render();
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!isPointerDown || activeFingerIdx < 0) return;
      e.preventDefault();
      const pt = clientToCanvasPt(e.clientX, e.clientY);
      const loc = toLocalNail(pt, activeFingerIdx);
      paintLocalSegment(activeFingerIdx, lastLocalPt, loc);
      lastLocalPt = loc;
      render();
    });

    function endPointer(e) {
      if (!isPointerDown) return;
      isPointerDown = false;
      activeFingerIdx = -1;
      lastLocalPt = null;
      try { canvas.releasePointerCapture(e.pointerId); } catch (err) {}
      scheduleDraftSave();
    }

    canvas.addEventListener('pointerup', endPointer);
    canvas.addEventListener('pointercancel', endPointer);

    function exportDataUrl() {
      const prevZoom = nailState.zoomFinger;
      const prevSnap = snapHighlight;
      snapHighlight = null;
      sparkles = [];
      if (prevZoom >= 0) nailState.zoomFinger = -1;
      render();
      const url = canvas.toDataURL('image/png');
      nailState.zoomFinger = prevZoom;
      snapHighlight = prevSnap;
      render();
      return url;
    }

    /* Load persisted draft automatically */
    loadDraftIfAny();

    return {
      state: nailState,
      NAIL_CHARMS,
      RING_STYLES,
      BRACELET_STYLES,
      FINGERS,
      getCharmPreviewUrl,
      getRingPreviewUrl,
      getBraceletPreviewUrl,
      updateDragHover,
      commitDragDrop,
      setBracelet,
      setZoomFinger,
      clearRings,
      render,
      undo,
      clearAll,
      exportDataUrl
    };
  }

  YuhaApp.createNailSalon = createNailSalon;
})(window);
