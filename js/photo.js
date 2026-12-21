(function (global) {
  'use strict';

  const YuhaApp = global.YuhaApp = global.YuhaApp || {};

  function initPhotoModal(opts) {
    const modal = opts.modal;
    const btnOpen = opts.btnOpen;
    const btnClose = opts.btnClose;
    const btnChoose = opts.btnChoose;
    const fileInput = opts.fileInput;
    const previewCanvas = opts.previewCanvas;
    const emptyHint = opts.emptyHint;
    const modeClean = opts.modeClean;
    const modeSketch = opts.modeSketch;
    const thresholdSlider = opts.thresholdSlider;
    const thresholdVal = opts.thresholdVal;
    const btnApply = opts.btnApply;
    const onApply = opts.onApply;
    const openModal = opts.openModal;
    const closeModal = opts.closeModal;

    let loadedPhotoImg = null;
    let photoMode = 'clean';
    let photoThreshold = 55;

    function runPhotoEdgeFilter() {
      if (!loadedPhotoImg || !previewCanvas) return;
      const pw = 800;
      const ph = 600;
      const pctx = previewCanvas.getContext('2d', { willReadFrequently: true });

      const tmp = document.createElement('canvas');
      tmp.width = pw;
      tmp.height = ph;
      const tctx = tmp.getContext('2d', { willReadFrequently: true });
      tctx.fillStyle = '#ffffff';
      tctx.fillRect(0, 0, pw, ph);

      const iw = loadedPhotoImg.naturalWidth || loadedPhotoImg.width;
      const ih = loadedPhotoImg.naturalHeight || loadedPhotoImg.height;
      const scale = Math.min(pw / iw, ph / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      tctx.drawImage(loadedPhotoImg, (pw - dw) / 2, (ph - dh) / 2, dw, dh);

      const src = tctx.getImageData(0, 0, pw, ph).data;
      const gray = new Float32Array(pw * ph);
      for (let i = 0; i < pw * ph; i++) {
        const p = i * 4;
        gray[i] = 0.299 * src[p] + 0.587 * src[p + 1] + 0.114 * src[p + 2];
      }

      const passes = photoMode === 'clean' ? 2 : 1;
      let cur = gray;
      for (let pass = 0; pass < passes; pass++) {
        const next = new Float32Array(pw * ph);
        for (let y = 1; y < ph - 1; y++) {
          for (let x = 1; x < pw - 1; x++) {
            const i = y * pw + x;
            next[i] = (
              cur[i - pw - 1] + 2 * cur[i - pw] + cur[i - pw + 1] +
              2 * cur[i - 1] + 4 * cur[i] + 2 * cur[i + 1] +
              cur[i + pw - 1] + 2 * cur[i + pw] + cur[i + pw + 1]
            ) / 16;
          }
        }
        cur = next;
      }

      const thresh = (105 - photoThreshold) * (photoMode === 'clean' ? 1.55 : 1.0);
      const binary = new Uint8Array(pw * ph);
      for (let y = 1; y < ph - 1; y++) {
        for (let x = 1; x < pw - 1; x++) {
          const i = y * pw + x;
          const gx = -cur[i - pw - 1] + cur[i - pw + 1] - 2 * cur[i - 1] + 2 * cur[i + 1] - cur[i + pw - 1] + cur[i + pw + 1];
          const gy = -cur[i - pw - 1] - 2 * cur[i - pw] - cur[i - pw + 1] + cur[i + pw - 1] + 2 * cur[i + pw] + cur[i + pw + 1];
          const mag = Math.sqrt(gx * gx + gy * gy);
          if (mag > thresh) binary[i] = 1;
        }
      }

      const outMask = new Uint8Array(pw * ph);
      for (let y = 1; y < ph - 1; y++) {
        for (let x = 1; x < pw - 1; x++) {
          const i = y * pw + x;
          if (binary[i]) {
            outMask[i] = 1;
            if (photoMode === 'clean') {
              outMask[i + 1] = 1;
              outMask[i + pw] = 1;
            }
          }
        }
      }

      const outImg = pctx.createImageData(pw, ph);
      const od = outImg.data;
      for (let i = 0; i < pw * ph; i++) {
        const p = i * 4;
        if (outMask[i]) {
          od[p] = 0; od[p + 1] = 0; od[p + 2] = 0; od[p + 3] = 255;
        } else {
          od[p] = 255; od[p + 1] = 255; od[p + 2] = 255; od[p + 3] = 255;
        }
      }
      pctx.putImageData(outImg, 0, 0);
    }

    if (btnOpen) {
      btnOpen.addEventListener('click', () => {
        YuhaApp.Audio.playEffect('tool');
        openModal(modal);
      });
    }
    if (btnClose) {
      btnClose.addEventListener('click', () => closeModal(modal));
    }
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal(modal);
      });
    }
    if (btnChoose && fileInput) {
      btnChoose.addEventListener('click', () => {
        fileInput.value = '';
        fileInput.click();
      });
    }
    if (fileInput) {
      fileInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
          const img = new Image();
          img.onload = () => {
            loadedPhotoImg = img;
            if (emptyHint) emptyHint.style.display = 'none';
            if (btnApply) btnApply.disabled = false;
            runPhotoEdgeFilter();
          };
          img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
      });
    }
    if (modeClean && modeSketch) {
      modeClean.addEventListener('click', () => {
        photoMode = 'clean';
        modeClean.classList.add('active');
        modeSketch.classList.remove('active');
        runPhotoEdgeFilter();
      });
      modeSketch.addEventListener('click', () => {
        photoMode = 'sketch';
        modeSketch.classList.add('active');
        modeClean.classList.remove('active');
        runPhotoEdgeFilter();
      });
    }
    if (thresholdSlider && thresholdVal) {
      thresholdSlider.addEventListener('input', () => {
        photoThreshold = parseInt(thresholdSlider.value, 10);
        thresholdVal.textContent = String(photoThreshold);
        runPhotoEdgeFilter();
      });
    }
    if (btnApply && previewCanvas) {
      btnApply.addEventListener('click', () => {
        if (!loadedPhotoImg) return;
        onApply(previewCanvas);
        closeModal(modal);
      });
    }
  }

  YuhaApp.initPhotoModal = initPhotoModal;
})(window);
