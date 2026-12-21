(function (global) {
  'use strict';

  const YuhaApp = global.YuhaApp = global.YuhaApp || {};

  let fxCanvas = null;
  let fxCtx = null;
  let fxParticles = [];
  let fxRaf = null;

  let confettiCanvas = null;
  let confettiCtx = null;
  let confettiPieces = [];
  let confettiRaf = null;

  function init(stageFxCanvas, fullConfettiCanvas) {
    fxCanvas = stageFxCanvas;
    fxCtx = fxCanvas ? fxCanvas.getContext('2d') : null;
    confettiCanvas = fullConfettiCanvas;
    confettiCtx = confettiCanvas ? confettiCanvas.getContext('2d') : null;
  }

  function spawnTrailSparkles(x, y, colorHex, count, mode) {
    if (!fxCtx) return;
    const n = Math.min(count || 2, 6);
    for (let i = 0; i < n; i++) {
      if (fxParticles.length > 75) fxParticles.shift();
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.5 + Math.random() * 2.0;
      const shape = mode === 'heart'
        ? 'heart'
        : (Math.random() < 0.55 ? 'star' : 'dot');
      fxParticles.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 18,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.6,
        size: 4 + Math.random() * 6,
        color: Math.random() < 0.35 ? '#ffffff' : (colorHex || '#ff80c0'),
        life: 1,
        decay: 0.032 + Math.random() * 0.025,
        shape
      });
    }
    if (!fxRaf) {
      fxRaf = requestAnimationFrame(stepFx);
    }
  }

  function spawnStampBurst(x, y, colorHex) {
    spawnTrailSparkles(x, y, colorHex, 6, 'star');
  }

  function drawMiniStar(ctx, x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y);
    ctx.quadraticCurveTo(x, y, x, y - r);
    ctx.closePath();
    ctx.fill();
  }

  function drawMiniHeart(ctx, x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.55);
    ctx.bezierCurveTo(x - s, y - s * 0.1, x - s * 0.8, y - s * 0.85, x, y - s * 0.35);
    ctx.bezierCurveTo(x + s * 0.8, y - s * 0.85, x + s, y - s * 0.1, x, y + s * 0.55);
    ctx.closePath();
    ctx.fill();
  }

  function stepFx() {
    if (!fxCtx || !fxCanvas) {
      fxRaf = null;
      return;
    }
    fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);

    for (let i = fxParticles.length - 1; i >= 0; i--) {
      const p = fxParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= p.decay;
      if (p.life <= 0) {
        fxParticles.splice(i, 1);
        continue;
      }
      fxCtx.save();
      fxCtx.globalAlpha = Math.max(0, p.life);
      fxCtx.fillStyle = p.color;
      const sz = p.size * (0.4 + p.life * 0.6);
      if (p.shape === 'star') {
        drawMiniStar(fxCtx, p.x, p.y, sz);
      } else if (p.shape === 'heart') {
        drawMiniHeart(fxCtx, p.x, p.y, sz);
      } else {
        fxCtx.beginPath();
        fxCtx.arc(p.x, p.y, sz * 0.45, 0, Math.PI * 2);
        fxCtx.fill();
      }
      fxCtx.restore();
    }

    if (fxParticles.length > 0) {
      fxRaf = requestAnimationFrame(stepFx);
    } else {
      fxRaf = null;
    }
  }

  /* Celebration Confetti burst on artwork save */
  function launchConfetti() {
    if (!confettiCanvas || !confettiCtx) return;
    const dpr = Math.min(2, global.devicePixelRatio || 1);
    const vw = global.innerWidth;
    const vh = global.innerHeight;
    confettiCanvas.width = Math.floor(vw * dpr);
    confettiCanvas.height = Math.floor(vh * dpr);
    confettiCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const colors = ['#ff5c9e', '#ffd426', '#4cc9f0', '#8be04e', '#b892ff', '#ff9ebb', '#ff7b25'];
    confettiPieces = [];
    for (let i = 0; i < 85; i++) {
      const fromLeft = i % 2 === 0;
      confettiPieces.push({
        x: fromLeft ? vw * (0.15 + Math.random() * 0.25) : vw * (0.6 + Math.random() * 0.25),
        y: vh * 0.35 + (Math.random() - 0.5) * 80,
        vx: (Math.random() - 0.5) * 11,
        vy: -7 - Math.random() * 8,
        gravity: 0.28,
        w: 7 + Math.random() * 7,
        h: 5 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.24,
        color: colors[i % colors.length],
        life: 1,
        shape: i % 4 === 0 ? 'star' : 'rect'
      });
    }

    if (confettiRaf) cancelAnimationFrame(confettiRaf);
    confettiRaf = requestAnimationFrame(stepConfetti);
  }

  function clearConfettiCanvas() {
    if (!confettiCtx || !confettiCanvas) return;
    confettiCtx.save();
    confettiCtx.setTransform(1, 0, 0, 1, 0, 0);
    confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    confettiCtx.restore();
  }

  function stepConfetti() {
    if (!confettiCtx || !confettiCanvas) {
      confettiRaf = null;
      return;
    }
    const vh = global.innerHeight;
    clearConfettiCanvas();

    for (let i = confettiPieces.length - 1; i >= 0; i--) {
      const c = confettiPieces[i];
      c.x += c.vx;
      c.y += c.vy;
      c.vy += c.gravity;
      c.vx *= 0.99;
      c.rot += c.vrot;
      c.life -= 0.011;
      if (c.life <= 0 || c.y > vh + 40) {
        confettiPieces.splice(i, 1);
        continue;
      }
      confettiCtx.save();
      confettiCtx.translate(c.x, c.y);
      confettiCtx.rotate(c.rot);
      confettiCtx.globalAlpha = Math.min(1, c.life * 1.4);
      confettiCtx.fillStyle = c.color;
      if (c.shape === 'star') {
        drawMiniStar(confettiCtx, 0, 0, c.w * 0.75);
      } else {
        confettiCtx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      }
      confettiCtx.restore();
    }

    if (confettiPieces.length > 0) {
      confettiRaf = requestAnimationFrame(stepConfetti);
    } else {
      clearConfettiCanvas();
      confettiRaf = null;
    }
  }

  YuhaApp.Effects = {
    init,
    spawnTrailSparkles,
    spawnStampBurst,
    launchConfetti
  };
})(window);
