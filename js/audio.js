(function (global) {
  'use strict';

  const YuhaApp = global.YuhaApp = global.YuhaApp || {};

  let audioCtx = null;
  let noiseBuffer = null;
  let enabled = true;
  let lastStrokeSoundAt = 0;
  let melodyIdx = 0;

  /* Cute pentatonic scale for magical xylophone/glockenspiel drawing feedback */
  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

  function setEnabled(val) {
    enabled = Boolean(val);
  }

  function ensureAudio() {
    if (!enabled) return null;
    try {
      if (!audioCtx) {
        const Ctx = global.AudioContext || global.webkitAudioContext;
        if (Ctx) audioCtx = new Ctx();
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
      return audioCtx;
    } catch (e) {
      return null;
    }
  }

  function getNoiseBuffer(ctx) {
    if (noiseBuffer) return noiseBuffer;
    const len = Math.floor(ctx.sampleRate * 0.25);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    noiseBuffer = buf;
    return buf;
  }

  function playTone(freq, duration, type, gainVal, delaySec) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const t = ctx.currentTime + (delaySec || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(gainVal || 0.07, t);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duration);
  }

  function playFilteredNoise(duration, filterType, freq, qVal, gainVal) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, t);
    filter.Q.setValueAtTime(qVal || 1.2, t);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(gainVal, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(t);
    src.stop(t + duration);
  }

  function playEffect(kind, indexHint) {
    if (!enabled) return;
    if (kind === 'tool') {
      playTone(520, 0.085, 'triangle', 0.07, 0);
    } else if (kind === 'color') {
      const base = 392 + ((indexHint || 0) % 12) * 32;
      playTone(base, 0.11, 'sine', 0.065, 0);
    } else if (kind === 'rainbow') {
      playTone(523.25, 0.08, 'sine', 0.06, 0);
      playTone(659.25, 0.08, 'sine', 0.06, 0.045);
      playTone(783.99, 0.08, 'sine', 0.06, 0.09);
      playTone(1046.5, 0.14, 'sine', 0.065, 0.135);
    } else if (kind === 'stamp') {
      playTone(620, 0.08, 'sine', 0.075, 0);
      playTone(880, 0.11, 'sine', 0.065, 0.05);
    } else if (kind === 'fill') {
      playTone(523, 0.09, 'sine', 0.065, 0);
      playTone(659, 0.09, 'sine', 0.065, 0.05);
      playTone(784, 0.13, 'sine', 0.065, 0.1);
    } else if (kind === 'undo') {
      playTone(480, 0.08, 'triangle', 0.065, 0);
      playTone(360, 0.1, 'triangle', 0.055, 0.05);
    } else if (kind === 'redo') {
      playTone(392, 0.08, 'triangle', 0.06, 0);
      playTone(523, 0.1, 'triangle', 0.065, 0.05);
    } else if (kind === 'clear') {
      playTone(587, 0.09, 'sine', 0.065, 0);
      playTone(784, 0.15, 'sine', 0.075, 0.07);
    } else if (kind === 'save') {
      playTone(523.25, 0.09, 'sine', 0.075, 0);
      playTone(659.25, 0.09, 'sine', 0.075, 0.07);
      playTone(783.99, 0.09, 'sine', 0.075, 0.14);
      playTone(1046.5, 0.22, 'sine', 0.085, 0.21);
    }
  }

  /* Live playful tactile audio feedback while drawing with non-fill tools */
  function playStrokeFeedback(tool, isPearl, isRainbow) {
    if (!enabled) return;
    const now = performance.now();

    if (tool === 'crayon') {
      if (now - lastStrokeSoundAt < 72) return;
      lastStrokeSoundAt = now;
      playFilteredNoise(0.08, 'bandpass', 1450 + Math.random() * 550, 1.8, 0.032);
      if (isRainbow || isPearl) {
        const freq = PENTATONIC[melodyIdx % PENTATONIC.length];
        melodyIdx++;
        playTone(freq, 0.07, 'sine', 0.022, 0);
      }
      return;
    }

    if (tool === 'spray') {
      if (now - lastStrokeSoundAt < 95) return;
      lastStrokeSoundAt = now;
      playFilteredNoise(0.1, 'highpass', 3200 + Math.random() * 900, 0.9, 0.024);
      if (isPearl || isRainbow) {
        const freq = PENTATONIC[(melodyIdx + 2) % PENTATONIC.length] * 1.5;
        melodyIdx++;
        playTone(freq, 0.09, 'sine', 0.024, 0);
      }
      return;
    }

    if (tool === 'brush') {
      if (isPearl || isRainbow) {
        if (now - lastStrokeSoundAt < 115) return;
        lastStrokeSoundAt = now;
        const freq = PENTATONIC[melodyIdx % PENTATONIC.length];
        melodyIdx++;
        playTone(freq, 0.12, 'sine', 0.036, 0);
      } else {
        if (now - lastStrokeSoundAt < 155) return;
        lastStrokeSoundAt = now;
        const freq = PENTATONIC[melodyIdx % 5] * 0.75;
        melodyIdx++;
        playTone(freq, 0.07, 'triangle', 0.018, 0);
      }
      return;
    }

    if (tool === 'eraser') {
      if (now - lastStrokeSoundAt < 130) return;
      lastStrokeSoundAt = now;
      playFilteredNoise(0.08, 'lowpass', 650, 0.8, 0.025);
    }
  }

  function resetMelody() {
    melodyIdx = 0;
  }

  YuhaApp.Audio = {
    setEnabled,
    ensureAudio,
    playEffect,
    playStrokeFeedback,
    resetMelody
  };
})(window);
