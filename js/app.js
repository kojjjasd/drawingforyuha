(function (global) {
  'use strict';

  const YuhaApp = global.YuhaApp;
  if (!YuhaApp || !YuhaApp.CONFIG) return;

  const {
    APP_VERSION,
    CANVAS_W,
    CANVAS_H,
    MAX_UNDO,
    NORMAL_COLORS,
    GLITTER_COLORS,
    STAMPS,
    TOOL_LABELS,
    TOOL_HINTS
  } = YuhaApp.CONFIG;

  const Storage = YuhaApp.Storage;
  const Audio = YuhaApp.Audio;
  const Effects = YuhaApp.Effects;
  const TEMPLATES = YuhaApp.TEMPLATES;
  const TEMPLATE_CATEGORIES = YuhaApp.TEMPLATE_CATEGORIES;

  /* ---------- DOM Elements ---------- */
  const paintCanvas = document.getElementById('paint-canvas');
  const lineartCanvas = document.getElementById('lineart-canvas');
  const fxCanvas = document.getElementById('fx-canvas');
  const confettiCanvas = document.getElementById('confetti-canvas');
  if (!paintCanvas || !lineartCanvas) return;

  const appShell = document.getElementById('app-shell');
  const btnOpenTemplates = document.getElementById('btn-open-templates');
  const btnOpenPhoto = document.getElementById('btn-open-photo');
  const photoFileInput = document.getElementById('photo-file-input');
  const btnProtectToggle = document.getElementById('btn-protect-toggle');
  const protectLabel = document.getElementById('protect-label');
  const btnSoundToggle = document.getElementById('btn-sound-toggle');
  const soundLabel = document.getElementById('sound-label');
  const iconSoundOn = document.getElementById('icon-sound-on');
  const iconSoundOff = document.getElementById('icon-sound-off');
  const btnUndo = document.getElementById('btn-undo');
  const btnRedo = document.getElementById('btn-redo');
  const btnSavePng = document.getElementById('btn-save-png');
  const btnHoldClear = document.getElementById('btn-hold-clear');
  const holdProgress = document.getElementById('hold-progress');
  const stageToast = document.getElementById('stage-toast');

  const toolList = document.getElementById('tool-list');
  const sizeList = document.getElementById('size-list');
  const tabNormal = document.getElementById('tab-normal');
  const tabGlitter = document.getElementById('tab-glitter');
  const tabStamp = document.getElementById('tab-stamp');
  const paletteTray = document.getElementById('palette-tray');
  const toolHintPill = document.getElementById('tool-hint-pill');
  const statusSwatchPreview = document.getElementById('status-swatch-preview');
  const statusText = document.getElementById('status-text');
  const versionTag = document.getElementById('version-tag');

  /* Template & Gallery Modal */
  const templateModal = document.getElementById('template-modal');
  const modalTabTemplates = document.getElementById('modal-tab-templates');
  const modalTabGallery = document.getElementById('modal-tab-gallery');
  const galleryCountBadge = document.getElementById('gallery-count-badge');
  const viewTemplates = document.getElementById('view-templates');
  const viewGallery = document.getElementById('view-gallery');
  const templateCategoryRow = document.getElementById('template-category-row');
  const templateGrid = document.getElementById('template-grid');
  const galleryContainer = document.getElementById('gallery-container');
  const btnCloseTemplates = document.getElementById('btn-close-templates');

  /* Save & Celebration Modal */
  const saveModal = document.getElementById('save-modal');
  const btnCloseSave = document.getElementById('btn-close-save');
  const saveBadgeBanner = document.getElementById('save-badge-banner');
  const savePreviewImg = document.getElementById('save-preview-img');
  const saveFrameCheckbox = document.getElementById('save-frame-checkbox');
  const btnShareArtwork = document.getElementById('btn-share-artwork');
  const btnDownloadArtwork = document.getElementById('btn-download-artwork');

  /* Initialize Effects & Drawing Engine */
  Effects.init(fxCanvas, confettiCanvas);
  const engine = YuhaApp.createDrawingEngine({ paintCanvas, lineartCanvas });
  const { paintCtx, lineartCtx } = engine;

  /* ---------- App State ---------- */
  const state = {
    tool: 'brush',
    size: 'medium',
    tab: 'normal',
    normalColorIdx: 1,   /* 0 = Rainbow Magic, 1 = Strawberry Red */
    glitterColorIdx: 1,  /* 0 = Opal Rainbow Pearl, 1 = Pearl Ruby */
    stampId: 'heart',
    soundEnabled: true,
    boundaryProtect: true,
    templateId: 'fairy_mushroom'
  };

  let undoStack = [];
  let redoStack = [];
  let isDrawing = false;
  let activePointerId = null;
  let lastPoint = null;
  let sprayTimer = null;

  /* Per-template drafts cache & gallery cache */
  const draftsMap = new Map();
  let galleryItems = [];
  let activeModalView = 'templates';
  let activeCategory = 'princess';
  let draftSaveTimer = null;

  /* Playful multi-tool encouragement tracking */
  const toolsUsedOnCurrent = new Set();
  let consecutiveFillCount = 0;
  let hasNudgedThisTemplate = false;

  /* Current export preview dataUrl */
  let currentExportDataUrl = '';
  let currentExportFilename = '';
  let externalSaveContext = null;

  /* ---------- Helpers ---------- */
  let toastTimer = null;
  function showToast(msg, durationMs) {
    if (!stageToast) return;
    stageToast.textContent = msg;
    stageToast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      stageToast.classList.remove('visible');
    }, durationMs || 2200);
  }

  function openModal(modal) {
    if (modal) modal.classList.add('open');
  }

  function closeModal(modal) {
    if (modal) modal.classList.remove('open');
  }

  function isGlitterMode() {
    return state.tab === 'glitter' || (state.tab === 'stamp' && state.lastColorTab === 'glitter');
  }

  function getActiveColorObj() {
    if (isGlitterMode()) {
      return GLITTER_COLORS[state.glitterColorIdx] || GLITTER_COLORS[1];
    }
    return NORMAL_COLORS[state.normalColorIdx] || NORMAL_COLORS[1];
  }

  function persistSettings() {
    Storage.saveSettings({
      tool: state.tool,
      size: state.size,
      tab: state.tab,
      normalColorIdx: state.normalColorIdx,
      glitterColorIdx: state.glitterColorIdx,
      stampId: state.stampId,
      soundEnabled: state.soundEnabled,
      boundaryProtect: state.boundaryProtect,
      templateId: state.templateId === 'custom_photo' ? 'fairy_mushroom' : state.templateId
    });
  }

  function getTemplateTitle(id) {
    if (id === 'custom_photo') return '내 사진 도안';
    const found = TEMPLATES.find((t) => t.id === id);
    return found ? found.name : '유하의 그림';
  }

  /* ---------- Undo & Redo (GPU-to-GPU Canvas Snapshots — zero getImageData stall!) ---------- */
  function captureCanvasSnapshot() {
    const snap = document.createElement('canvas');
    snap.width = CANVAS_W;
    snap.height = CANVAS_H;
    snap.getContext('2d').drawImage(paintCanvas, 0, 0);
    return snap;
  }

  function restoreCanvasSnapshot(snapCanvas) {
    paintCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    paintCtx.drawImage(snapCanvas, 0, 0);
  }

  function updateUndoRedoUI() {
    if (btnUndo) btnUndo.disabled = undoStack.length === 0;
    if (btnRedo) btnRedo.disabled = redoStack.length === 0;
  }

  function pushUndoSnapshot() {
    undoStack.push(captureCanvasSnapshot());
    if (undoStack.length > MAX_UNDO) {
      undoStack.shift();
    }
    redoStack = [];
    updateUndoRedoUI();
  }

  function clearHistory() {
    undoStack = [];
    redoStack = [];
    updateUndoRedoUI();
  }

  function handleUndo() {
    if (undoStack.length === 0) return;
    redoStack.push(captureCanvasSnapshot());
    if (redoStack.length > MAX_UNDO) redoStack.shift();

    const prev = undoStack.pop();
    restoreCanvasSnapshot(prev);
    updateUndoRedoUI();
    Audio.playEffect('undo');
    scheduleDraftSave();
  }

  function handleRedo() {
    if (redoStack.length === 0) return;
    undoStack.push(captureCanvasSnapshot());
    if (undoStack.length > MAX_UNDO) undoStack.shift();

    const next = redoStack.pop();
    restoreCanvasSnapshot(next);
    updateUndoRedoUI();
    Audio.playEffect('redo');
    scheduleDraftSave();
  }

  /* ---------- Composite Thumbnail & Export Renderer ---------- */
  function renderCompositeCanvas(withFrame) {
    const out = document.createElement('canvas');
    if (!withFrame) {
      out.width = CANVAS_W;
      out.height = CANVAS_H;
      const ctx = out.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.drawImage(paintCanvas, 0, 0);
      ctx.drawImage(lineartCanvas, 0, 0);
      return out;
    }

    /* Cute pastel sticker frame + Yuha signature & date */
    const pad = 42;
    const bottomBar = 96;
    out.width = CANVAS_W + pad * 2;
    out.height = CANVAS_H + pad + bottomBar;
    const ctx = out.getContext('2d');

    const bgGrad = ctx.createLinearGradient(0, 0, out.width, out.height);
    bgGrad.addColorStop(0, '#ffe8f5');
    bgGrad.addColorStop(0.5, '#f4eaff');
    bgGrad.addColorStop(1, '#e6f7ff');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, out.width, out.height);

    /* Rounded white paper mat */
    ctx.save();
    ctx.shadowColor = 'rgba(194, 32, 127, 0.16)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#ffffff';
    roundRectPath(ctx, pad, pad, CANVAS_W, CANVAS_H, 24);
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRectPath(ctx, pad, pad, CANVAS_W, CANVAS_H, 24);
    ctx.clip();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(pad, pad, CANVAS_W, CANVAS_H);
    ctx.drawImage(paintCanvas, pad, pad);
    ctx.drawImage(lineartCanvas, pad, pad);
    ctx.restore();

    /* Subtle frame inner border */
    ctx.strokeStyle = 'rgba(194, 32, 127, 0.22)';
    ctx.lineWidth = 4;
    roundRectPath(ctx, pad, pad, CANVAS_W, CANVAS_H, 24);
    ctx.stroke();

    /* Bottom signature text */
    const now = new Date();
    const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
    const titleStr = getTemplateTitle(state.templateId);

    ctx.fillStyle = '#c2207f';
    ctx.font = '900 32px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`✨ 유하의 작품 · ${titleStr}`, pad + 8, CANVAS_H + pad + bottomBar / 2);

    ctx.fillStyle = '#604868';
    ctx.font = '700 24px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(dateStr, out.width - pad - 8, CANVAS_H + pad + bottomBar / 2);

    return out;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function makeCompositeThumbnailUrl() {
    const thumb = document.createElement('canvas');
    thumb.width = 360;
    thumb.height = 270;
    const tctx = thumb.getContext('2d');
    tctx.fillStyle = '#ffffff';
    tctx.fillRect(0, 0, 360, 270);
    tctx.drawImage(paintCanvas, 0, 0, 360, 270);
    tctx.drawImage(lineartCanvas, 0, 0, 360, 270);
    return thumb.toDataURL('image/jpeg', 0.82);
  }

  /* ---------- Per-Template Auto-Save (Option A) ---------- */
  function scheduleDraftSave() {
    clearTimeout(draftSaveTimer);
    draftSaveTimer = setTimeout(() => {
      saveCurrentDraftImmediate();
    }, 900);
  }

  async function saveCurrentDraftImmediate() {
    clearTimeout(draftSaveTimer);
    const tplId = state.templateId;
    if (!tplId || tplId === 'custom_photo') return;

    if (!engine.hasAnyPaint()) {
      if (draftsMap.has(tplId)) {
        draftsMap.delete(tplId);
        await Storage.deleteDraft(tplId);
      }
      return;
    }

    const record = {
      templateId: tplId,
      dataUrl: paintCanvas.toDataURL('image/png'),
      thumbUrl: makeCompositeThumbnailUrl(),
      toolsUsed: Array.from(toolsUsedOnCurrent),
      updatedAt: Date.now()
    };
    draftsMap.set(tplId, record);
    await Storage.saveDraft(record);
  }

  function drawDataUrlToPaintCanvas(dataUrl) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        paintCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
        paintCtx.drawImage(img, 0, 0, CANVAS_W, CANVAS_H);
        resolve(true);
      };
      img.onerror = () => resolve(false);
      img.src = dataUrl;
    });
  }

  /* ---------- Template Loading & Switching ---------- */
  function renderSvgMarkupToLineart(svgMarkup) {
    return new Promise((resolve) => {
      const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        engine.processImageToLineartCanvas(img, lineartCtx, CANVAS_W, CANVAS_H);
        URL.revokeObjectURL(url);
        engine.refreshLineartCache();
        resolve();
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        lineartCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
        engine.refreshLineartCache();
        resolve();
      };
      img.src = url;
    });
  }

  async function loadLineartForTemplate(tpl) {
    if (!tpl || !tpl.file) {
      lineartCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      engine.refreshLineartCache();
      return;
    }
    await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        engine.processImageToLineartCanvas(img, lineartCtx, CANVAS_W, CANVAS_H);
        engine.refreshLineartCache();
        resolve();
      };
      img.onerror = async () => {
        const svg = YuhaApp.getFallbackSvgMarkup(tpl.id);
        await renderSvgMarkupToLineart(svg);
        resolve();
      };
      img.src = tpl.file;
    });
  }

  async function switchTemplate(newTemplateId, opts) {
    const options = opts || {};
    const tpl = TEMPLATES.find((t) => t.id === newTemplateId) || TEMPLATES[0];

    /* 1. Save outgoing template's draft first (unless resetting the same template) */
    if (!options.skipSaveOutgoing) {
      await saveCurrentDraftImmediate();
    }

    /* 2. Reset canvas, undo/redo, and tool-nudge counters cleanly */
    state.templateId = tpl.id;
    persistSettings();
    paintCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    clearHistory();
    toolsUsedOnCurrent.clear();
    consecutiveFillCount = 0;
    hasNudgedThisTemplate = false;

    /* 3. Load new lineart */
    await loadLineartForTemplate(tpl);

    /* 4. Restore draft OR start fresh */
    if (options.forceFresh) {
      draftsMap.delete(tpl.id);
      await Storage.deleteDraft(tpl.id);
      if (!options.silent) {
        showToast(`${tpl.name} 새 도화지를 열었어요!`);
      }
    } else {
      const draft = draftsMap.get(tpl.id) || await Storage.getDraft(tpl.id);
      if (draft && draft.dataUrl) {
        draftsMap.set(tpl.id, draft);
        if (Array.isArray(draft.toolsUsed)) {
          draft.toolsUsed.forEach((t) => toolsUsedOnCurrent.add(t));
        }
        await drawDataUrlToPaintCanvas(draft.dataUrl);
        if (!options.silent) {
          showToast(`${tpl.name} 칠하던 그림을 이어서 그려요!`);
        }
      } else if (!options.silent) {
        showToast(`${tpl.name} 새 도화지를 열었어요!`);
      }
    }

    renderTemplateModalGrid();
  }

  /* ---------- Multi-Tool Gentle Encouragement ---------- */
  function recordToolUsage(toolName) {
    if (toolName === 'eraser') return;
    toolsUsedOnCurrent.add(toolName);

    if (toolName === 'fill') {
      consecutiveFillCount++;
      if (consecutiveFillCount === 6 && !hasNudgedThisTemplate && toolsUsedOnCurrent.size === 1) {
        hasNudgedThisTemplate = true;
        const suggestBtn = toolList && toolList.querySelector('[data-tool="spray"]');
        if (suggestBtn) {
          suggestBtn.classList.remove('nudge-sparkle');
          void suggestBtn.offsetWidth;
          suggestBtn.classList.add('nudge-sparkle');
        }
        showToast('🌟 채우기 위에 스프레이나 도장으로 반짝반짝 꾸며볼까요?', 3200);
      }
    } else {
      consecutiveFillCount = 0;
    }
  }

  function buildPraiseBannerText() {
    const count = toolsUsedOnCurrent.size;
    if (count >= 3) {
      return '👑 우와! 여러 도구를 다 쓴 최고의 유하 마법 화가!';
    }
    if (count === 2) {
      return '🌟 멋져요! 색칠하고 예쁘게 꾸며주었네요!';
    }
    if (count === 1 && toolsUsedOnCurrent.has('fill')) {
      return '💖 알록달록 완성! 다음엔 별가루 스프레이나 도장도 찍어볼까요?';
    }
    return '🎨 유하의 멋진 그림이 완성됐어요!';
  }

  /* ---------- UI Sync ---------- */
  function updateStatusPill() {
    if (!statusText || !statusSwatchPreview) return;
    if (toolHintPill) {
      toolHintPill.textContent = TOOL_HINTS[state.tool] || TOOL_HINTS.brush;
    }

    const c = getActiveColorObj();
    if (state.tool === 'eraser') {
      statusSwatchPreview.style.background = '#ffffff';
      statusText.textContent = '지우개';
    } else if (state.tool === 'stamp') {
      const st = STAMPS.find((s) => s.id === state.stampId) || STAMPS[0];
      statusSwatchPreview.style.background = c.isRainbow
        ? 'conic-gradient(#ff5983, #ffe44d, #56d879, #4ec6ff, #a378ff, #ff5983)'
        : c.hex;
      statusText.textContent = `도장 · ${st.name}`;
    } else {
      statusSwatchPreview.style.background = c.isRainbow
        ? 'conic-gradient(#ff5983, #ffe44d, #56d879, #4ec6ff, #a378ff, #ff5983)'
        : c.hex;
      statusText.textContent = `${TOOL_LABELS[state.tool] || '브러시'} · ${c.name}`;
    }
  }

  function syncToolButtons() {
    if (!toolList) return;
    toolList.querySelectorAll('.tool-btn').forEach((b) => {
      const isMatch = b.dataset.tool === state.tool;
      b.classList.toggle('active', isMatch);
      b.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
    });
  }

  function syncSizeButtons() {
    if (!sizeList) return;
    sizeList.querySelectorAll('.size-btn').forEach((b) => {
      const isMatch = b.dataset.size === state.size;
      b.classList.toggle('active', isMatch);
      b.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
    });
  }

  function syncProtectButton() {
    if (!btnProtectToggle || !protectLabel) return;
    btnProtectToggle.classList.toggle('btn-protect-on', state.boundaryProtect);
    btnProtectToggle.classList.toggle('btn-protect-off', !state.boundaryProtect);
    btnProtectToggle.setAttribute('aria-pressed', state.boundaryProtect ? 'true' : 'false');
    protectLabel.textContent = state.boundaryProtect ? '선 밖 보호 켜짐' : '선 밖 보호 꺼짐';
  }

  function syncSoundButton() {
    if (!btnSoundToggle || !soundLabel || !iconSoundOn || !iconSoundOff) return;
    Audio.setEnabled(state.soundEnabled);
    btnSoundToggle.setAttribute('aria-pressed', state.soundEnabled ? 'true' : 'false');
    soundLabel.textContent = state.soundEnabled ? '소리 켜짐' : '소리 꺼짐';
    iconSoundOn.style.display = state.soundEnabled ? 'block' : 'none';
    iconSoundOff.style.display = state.soundEnabled ? 'none' : 'block';
  }

  function syncDockTabs() {
    [tabNormal, tabGlitter, tabStamp].forEach((t) => {
      if (!t) return;
      const active = t.dataset.tab === state.tab;
      t.classList.toggle('active', active);
      t.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  }

  function renderPaletteTray() {
    if (!paletteTray) return;
    paletteTray.innerHTML = '';

    if (state.tab === 'stamp') {
      /* Preserve last color preference (normal or pearl) for stamps */
      const colorObj = GLITTER_COLORS[state.glitterColorIdx] && state.lastColorTab === 'glitter'
        ? GLITTER_COLORS[state.glitterColorIdx]
        : NORMAL_COLORS[state.normalColorIdx] || NORMAL_COLORS[1];
      const usePearl = state.lastColorTab === 'glitter';

      STAMPS.forEach((st) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'stamp-btn' + (state.tool === 'stamp' && state.stampId === st.id ? ' active' : '');

        const img = document.createElement('img');
        img.width = 28;
        img.height = 28;
        img.alt = '';
        img.src = engine.renderStampPreviewDataUrl(st.id, colorObj, usePearl);

        const txt = document.createElement('span');
        txt.textContent = st.name;

        btn.appendChild(img);
        btn.appendChild(txt);
        btn.addEventListener('click', () => {
          state.stampId = st.id;
          state.tool = 'stamp';
          syncToolButtons();
          renderPaletteTray();
          updateStatusPill();
          Audio.playEffect('stamp');
          persistSettings();
        });
        paletteTray.appendChild(btn);
      });
      return;
    }

    const list = state.tab === 'glitter' ? GLITTER_COLORS : NORMAL_COLORS;
    const selectedIdx = state.tab === 'glitter' ? state.glitterColorIdx : state.normalColorIdx;

    list.forEach((c, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const classes = ['swatch-btn'];
      if (c.isRainbow) classes.push('is-rainbow');
      else if (state.tab === 'glitter') classes.push('is-glitter');
      if (idx === selectedIdx) classes.push('active');
      btn.className = classes.join(' ');

      if (!c.isRainbow) {
        btn.style.background = state.tab === 'glitter'
          ? `linear-gradient(135deg, ${c.hex} 12%, ${c.shimmer} 48%, ${c.tint || c.hex} 72%, ${c.hex} 100%)`
          : c.hex;
      }
      btn.setAttribute('aria-label', c.name);
      btn.title = c.name;

      btn.addEventListener('click', () => {
        if (state.tab === 'glitter') state.glitterColorIdx = idx;
        else state.normalColorIdx = idx;
        state.lastColorTab = state.tab;

        if (state.tool === 'eraser' || state.tool === 'stamp') {
          state.tool = 'brush';
          syncToolButtons();
        }
        renderPaletteTray();
        updateStatusPill();
        Audio.playEffect(c.isRainbow ? 'rainbow' : 'color', idx);
        if (c.isRainbow) {
          showToast('🌈 무지개 마법색! 브러시나 스프레이로 문질러 보세요!');
        }
        persistSettings();
      });
      paletteTray.appendChild(btn);
    });
  }

  /* ---------- Template & Gallery Modal Rendering ---------- */
  function setModalView(view) {
    activeModalView = view;
    if (modalTabTemplates) {
      modalTabTemplates.classList.toggle('active', view === 'templates');
      modalTabTemplates.setAttribute('aria-selected', view === 'templates' ? 'true' : 'false');
    }
    if (modalTabGallery) {
      modalTabGallery.classList.toggle('active', view === 'gallery');
      modalTabGallery.setAttribute('aria-selected', view === 'gallery' ? 'true' : 'false');
    }
    if (viewTemplates) viewTemplates.style.display = view === 'templates' ? 'block' : 'none';
    if (viewGallery) viewGallery.style.display = view === 'gallery' ? 'block' : 'none';

    if (view === 'gallery') {
      renderGalleryGrid();
    } else {
      renderTemplateCategoryRow();
      renderTemplateModalGrid();
    }
  }

  function renderTemplateCategoryRow() {
    if (!templateCategoryRow) return;
    templateCategoryRow.innerHTML = '';
    TEMPLATE_CATEGORIES.forEach((cat) => {
      const count = cat.id === 'all'
        ? TEMPLATES.length
        : TEMPLATES.filter((t) => t.category === cat.id).length;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'category-chip' + (activeCategory === cat.id ? ' active' : '');
      btn.innerHTML = `<span>${cat.label}</span><span class="cat-count">${count}</span>`;
      btn.addEventListener('click', () => {
        activeCategory = cat.id;
        Audio.playEffect('tool');
        renderTemplateCategoryRow();
        renderTemplateModalGrid();
      });
      templateCategoryRow.appendChild(btn);
    });
  }

  function renderTemplateModalGrid() {
    if (!templateGrid) return;
    templateGrid.innerHTML = '';

    const filtered = activeCategory === 'all'
      ? TEMPLATES
      : TEMPLATES.filter((t) => t.category === activeCategory);

    filtered.forEach((tpl) => {
      const draft = draftsMap.get(tpl.id);
      const card = document.createElement('div');
      card.className = 'template-card' + (state.templateId === tpl.id ? ' selected' : '');

      const mainBtn = document.createElement('button');
      mainBtn.type = 'button';
      mainBtn.className = 'template-card-main';

      const thumb = document.createElement('div');
      thumb.className = 'template-thumb';

      if (draft && draft.thumbUrl) {
        const img = document.createElement('img');
        img.alt = tpl.name;
        img.src = draft.thumbUrl;
        thumb.appendChild(img);

        const badge = document.createElement('span');
        badge.className = 'draft-badge';
        badge.textContent = '칠하는 중';
        thumb.appendChild(badge);
      } else if (!tpl.file) {
        thumb.innerHTML = '<span style="font-weight:800; color:var(--on-surface-variant);">✨ 자유롭게 그리기</span>';
      } else {
        const img = document.createElement('img');
        img.alt = tpl.name;
        img.src = tpl.file;
        img.onerror = function () {
          thumb.innerHTML = YuhaApp.getFallbackSvgMarkup(tpl.id);
        };
        thumb.appendChild(img);
      }

      mainBtn.appendChild(thumb);
      mainBtn.addEventListener('click', async () => {
        Audio.playEffect('tool');
        closeModal(templateModal);
        if (state.templateId === tpl.id) {
          showToast(`${tpl.name} 계속 색칠해 보세요!`);
          return;
        }
        await switchTemplate(tpl.id, { forceFresh: false });
      });

      const footerRow = document.createElement('div');
      footerRow.className = 'template-footer-row';

      const label = document.createElement('span');
      label.className = 'template-name' + (draft ? '' : ' centered');
      label.textContent = tpl.name;
      footerRow.appendChild(label);

      if (draft) {
        const resetBtn = document.createElement('button');
        resetBtn.type = 'button';
        resetBtn.className = 'btn-reset-draft';
        resetBtn.textContent = '새로 칠하기';
        resetBtn.addEventListener('click', async (e) => {
          e.stopPropagation();
          Audio.playEffect('clear');
          closeModal(templateModal);
          await switchTemplate(tpl.id, {
            forceFresh: true,
            skipSaveOutgoing: state.templateId === tpl.id
          });
        });
        footerRow.appendChild(resetBtn);
      }

      card.appendChild(mainBtn);
      card.appendChild(footerRow);
      templateGrid.appendChild(card);
    });
  }

  function updateGalleryCountBadge() {
    if (galleryCountBadge) {
      galleryCountBadge.textContent = String(galleryItems.length);
    }
  }

  function renderGalleryGrid() {
    if (!galleryContainer) return;
    galleryContainer.innerHTML = '';

    if (galleryItems.length === 0) {
      galleryContainer.innerHTML = `
        <div class="gallery-empty">
          <div class="gallery-empty-emoji">🖼️</div>
          <div>아직 저장한 작품이 없어요.<br>예쁘게 색칠한 뒤 위쪽 <strong>저장</strong> 버튼을 눌러보세요!</div>
        </div>`;
      return;
    }

    const grid = document.createElement('div');
    grid.className = 'gallery-grid';

    galleryItems.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'gallery-card';

      const thumb = document.createElement('div');
      thumb.className = 'gallery-thumb';
      const img = document.createElement('img');
      img.src = item.thumbUrl || item.dataUrl;
      img.alt = item.title || '유하의 작품';
      thumb.appendChild(img);

      const meta = document.createElement('div');
      meta.className = 'gallery-meta';
      const title = document.createElement('span');
      title.className = 'gallery-title';
      title.textContent = item.title || '유하의 그림';
      if (item.modeLabel) {
        const tag = document.createElement('span');
        tag.className = 'gallery-mode-tag';
        tag.textContent = item.modeLabel;
        meta.appendChild(tag);
      }
      const dateEl = document.createElement('span');
      dateEl.className = 'gallery-date';
      const dt = new Date(item.createdAt || Date.now());
      dateEl.textContent = `${dt.getMonth() + 1}/${dt.getDate()}`;
      meta.appendChild(title);
      meta.appendChild(dateEl);

      const actions = document.createElement('div');
      actions.className = 'gallery-actions';

      const shareBtn = document.createElement('button');
      shareBtn.type = 'button';
      shareBtn.className = 'pill-btn btn-primary';
      shareBtn.textContent = '저장·공유';
      shareBtn.addEventListener('click', () => {
        shareOrDownloadDataUrl(item.dataUrl, `yuha-${item.id}.png`, true);
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'pill-btn btn-danger-soft';
      delBtn.textContent = '삭제';
      delBtn.addEventListener('click', async () => {
        await Storage.deleteGalleryItem(item.id);
        galleryItems = galleryItems.filter((g) => g.id !== item.id);
        updateGalleryCountBadge();
        renderGalleryGrid();
        Audio.playEffect('undo');
      });

      actions.appendChild(shareBtn);
      actions.appendChild(delBtn);

      card.appendChild(thumb);
      card.appendChild(meta);
      card.appendChild(actions);
      grid.appendChild(card);
    });

    galleryContainer.appendChild(grid);
  }

  /* ---------- Save, Celebration & iPad Share ---------- */
  function dataUrlToBlob(dataUrl) {
    const parts = dataUrl.split(',');
    const mime = parts[0].match(/:(.*?);/)[1];
    const bin = atob(parts[1]);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }

  async function shareOrDownloadDataUrl(dataUrl, filename, preferShare) {
    if (preferShare && navigator.share && navigator.canShare) {
      try {
        const blob = dataUrlToBlob(dataUrl);
        const file = new File([blob], filename, { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: '유하의 스케치북 작품'
          });
          showToast('예쁘게 공유·저장했어요!');
          return;
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }

    const link = document.createElement('a');
    link.download = filename;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('유하의 그림을 파일로 저장했어요!');
  }

  function renderExternalFramedCanvas(imgEl, titleStr, withFrame) {
    const out = document.createElement('canvas');
    if (!withFrame) {
      out.width = CANVAS_W;
      out.height = CANVAS_H;
      out.getContext('2d').drawImage(imgEl, 0, 0, CANVAS_W, CANVAS_H);
      return out;
    }
    const pad = 42;
    const bottomBar = 96;
    out.width = CANVAS_W + pad * 2;
    out.height = CANVAS_H + pad + bottomBar;
    const ctx = out.getContext('2d');
    const bgGrad = ctx.createLinearGradient(0, 0, out.width, out.height);
    bgGrad.addColorStop(0, '#ffe8f5');
    bgGrad.addColorStop(0.5, '#f4eaff');
    bgGrad.addColorStop(1, '#e6f7ff');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, out.width, out.height);

    ctx.save();
    roundRectPath(ctx, pad, pad, CANVAS_W, CANVAS_H, 24);
    ctx.clip();
    ctx.drawImage(imgEl, pad, pad, CANVAS_W, CANVAS_H);
    ctx.restore();

    ctx.strokeStyle = 'rgba(194, 32, 127, 0.22)';
    ctx.lineWidth = 4;
    roundRectPath(ctx, pad, pad, CANVAS_W, CANVAS_H, 24);
    ctx.stroke();

    const now = new Date();
    const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
    ctx.fillStyle = '#c2207f';
    ctx.font = '900 32px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`✨ ${titleStr}`, pad + 8, CANVAS_H + pad + bottomBar / 2);

    ctx.fillStyle = '#604868';
    ctx.font = '700 24px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(dateStr, out.width - pad - 8, CANVAS_H + pad + bottomBar / 2);
    return out;
  }

  function refreshSavePreview() {
    const withFrame = saveFrameCheckbox ? saveFrameCheckbox.checked : true;
    if (externalSaveContext && externalSaveContext.imgEl) {
      const outCanvas = renderExternalFramedCanvas(externalSaveContext.imgEl, externalSaveContext.title, withFrame);
      currentExportDataUrl = outCanvas.toDataURL('image/png');
      currentExportFilename = `yuha-studio-${Date.now()}.png`;
      if (savePreviewImg) savePreviewImg.src = currentExportDataUrl;
      return;
    }
    const outCanvas = renderCompositeCanvas(withFrame);
    currentExportDataUrl = outCanvas.toDataURL('image/png');
    currentExportFilename = `yuha-sketchbook-${Date.now()}.png`;
    if (savePreviewImg) {
      savePreviewImg.src = currentExportDataUrl;
    }
  }

  async function openSaveCelebration() {
    externalSaveContext = null;
    Audio.playEffect('save');
    Effects.launchConfetti();

    if (saveBadgeBanner) {
      saveBadgeBanner.textContent = buildPraiseBannerText();
    }

    refreshSavePreview();
    openModal(saveModal);

    /* Automatically archive into 유하의 그림첩 (Gallery) */
    const item = {
      id: `art_${Date.now()}`,
      title: getTemplateTitle(state.templateId),
      modeLabel: '🎨 스케치북',
      templateId: state.templateId,
      dataUrl: currentExportDataUrl,
      thumbUrl: makeCompositeThumbnailUrl(),
      createdAt: Date.now()
    };
    await Storage.saveGalleryItem(item);
    galleryItems.unshift(item);
    updateGalleryCountBadge();
  }

  function openExternalSaveModal(cfg) {
    const img = new Image();
    img.onload = async () => {
      externalSaveContext = { imgEl: img, title: cfg.title || '유하의 작품' };
      Audio.playEffect('save');
      Effects.launchConfetti();
      if (saveBadgeBanner) saveBadgeBanner.textContent = cfg.praiseText || '🎉 멋지게 완성했어요!';
      refreshSavePreview();
      openModal(saveModal);

      const thumb = document.createElement('canvas');
      thumb.width = 360;
      thumb.height = 270;
      thumb.getContext('2d').drawImage(img, 0, 0, 360, 270);

      const item = {
        id: `art_${Date.now()}`,
        title: cfg.title || '유하의 작품',
        modeLabel: cfg.modeLabel || '✨ 꾸미기',
        templateId: 'studio',
        dataUrl: currentExportDataUrl,
        thumbUrl: thumb.toDataURL('image/jpeg', 0.84),
        createdAt: Date.now()
      };
      await Storage.saveGalleryItem(item);
      galleryItems.unshift(item);
      updateGalleryCountBadge();
    };
    img.src = cfg.rawDataUrl;
  }

  function openGalleryModal() {
    setModalView('gallery');
    openModal(templateModal);
  }

  YuhaApp.openExternalSaveModal = openExternalSaveModal;
  YuhaApp.openGalleryModal = openGalleryModal;

  /* ---------- Pointer Events (iPad Touch & Apple Pencil) ---------- */
  function getCanvasPoint(e) {
    const rect = paintCanvas.getBoundingClientRect();
    const scaleX = CANVAS_W / rect.width;
    const scaleY = CANVAS_H / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
      pressure: e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 0.5
    };
  }

  paintCanvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (activePointerId !== null) return;
    activePointerId = e.pointerId;
    try { paintCanvas.setPointerCapture(e.pointerId); } catch (err) {}

    Audio.ensureAudio();
    const pt = getCanvasPoint(e);

    if (state.tool === 'fill') {
      const colorObj = getActiveColorObj();
      const res = engine.performFloodFill(pt, colorObj, isGlitterMode(), pushUndoSnapshot);
      if (res.ok) {
        Audio.playEffect('fill');
        recordToolUsage('fill');
        scheduleDraftSave();
      } else if (res.reason === 'on_line') {
        showToast('선 안쪽 빈 곳을 톡 눌러주세요!');
      }
      activePointerId = null;
      return;
    }

    if (state.tool === 'stamp') {
      pushUndoSnapshot();
      const usePearl = state.lastColorTab === 'glitter';
      const colorObj = usePearl
        ? (GLITTER_COLORS[state.glitterColorIdx] || GLITTER_COLORS[1])
        : (NORMAL_COLORS[state.normalColorIdx] || NORMAL_COLORS[1]);
      engine.placeStampAt(pt, state.stampId, state.size, colorObj, usePearl);
      Audio.playEffect('stamp');
      recordToolUsage('stamp');
      scheduleDraftSave();
      activePointerId = null;
      return;
    }

    isDrawing = true;
    lastPoint = pt;
    pushUndoSnapshot();

    const colorObj = getActiveColorObj();
    const pearl = isGlitterMode();
    engine.beginStroke(pt, state.tool, state.boundaryProtect, colorObj, pearl);
    engine.drawSegment(pt, pt, state.tool, state.size, colorObj, pearl);
    recordToolUsage(state.tool);

    if (state.tool === 'spray') {
      clearInterval(sprayTimer);
      sprayTimer = setInterval(() => {
        if (isDrawing && lastPoint) {
          engine.drawSegment(lastPoint, lastPoint, state.tool, state.size, getActiveColorObj(), isGlitterMode());
        }
      }, 55);
    }
  });

  paintCanvas.addEventListener('pointermove', (e) => {
    if (!isDrawing || e.pointerId !== activePointerId) return;
    e.preventDefault();
    const pt = getCanvasPoint(e);
    if (lastPoint) {
      engine.drawSegment(lastPoint, pt, state.tool, state.size, getActiveColorObj(), isGlitterMode());
    }
    lastPoint = pt;
  });

  function endPointerStroke(e) {
    if (e.pointerId !== activePointerId) return;
    isDrawing = false;
    activePointerId = null;
    lastPoint = null;
    engine.endStroke();
    clearInterval(sprayTimer);
    sprayTimer = null;
    try { paintCanvas.releasePointerCapture(e.pointerId); } catch (err) {}
    scheduleDraftSave();
  }

  paintCanvas.addEventListener('pointerup', endPointerStroke);
  paintCanvas.addEventListener('pointercancel', endPointerStroke);

  /* ---------- Prevent iPad Safari Pinch / Double-Tap / Scroll ---------- */
  document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
  document.addEventListener('gesturechange', (e) => e.preventDefault(), { passive: false });
  document.addEventListener('gestureend', (e) => e.preventDefault(), { passive: false });

  let lastTouchEndTime = 0;
  document.addEventListener('touchend', (e) => {
    const now = Date.now();
    if (now - lastTouchEndTime <= 300) {
      e.preventDefault();
    }
    lastTouchEndTime = now;
  }, { passive: false });

  if (appShell) {
    appShell.addEventListener('touchmove', (e) => {
      const target = e.target;
      if (target && target.closest && (
        target.closest('.palette-tray') ||
        target.closest('.top-bar') ||
        target.closest('.modal-body') ||
        target.closest('.category-row')
      )) {
        return;
      }
      e.preventDefault();
    }, { passive: false });
  }

  /* Save draft cleanly if user switches apps or closes tab on iPad */
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      saveCurrentDraftImmediate();
    }
  });
  global.addEventListener('pagehide', () => {
    saveCurrentDraftImmediate();
  });

  /* ---------- Hold-to-Clear Button ---------- */
  let holdAnimFrame = null;
  let holdStartTs = 0;
  const HOLD_DURATION = 950;
  let holdCompleted = false;

  function resetHoldVisual() {
    cancelAnimationFrame(holdAnimFrame);
    holdAnimFrame = null;
    if (holdProgress) holdProgress.style.width = '0%';
  }

  function stepHold() {
    const elapsed = performance.now() - holdStartTs;
    const pct = Math.min(100, (elapsed / HOLD_DURATION) * 100);
    if (holdProgress) holdProgress.style.width = pct + '%';

    if (elapsed >= HOLD_DURATION) {
      holdCompleted = true;
      resetHoldVisual();
      pushUndoSnapshot();
      paintCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      Audio.playEffect('clear');
      showToast('도화지를 깨끗하게 지웠어요!');
      scheduleDraftSave();
      return;
    }
    holdAnimFrame = requestAnimationFrame(stepHold);
  }

  if (btnHoldClear) {
    btnHoldClear.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      Audio.ensureAudio();
      holdCompleted = false;
      holdStartTs = performance.now();
      holdAnimFrame = requestAnimationFrame(stepHold);
    });
    const cancelHold = () => {
      if (holdAnimFrame !== null && !holdCompleted) {
        resetHoldVisual();
        showToast('실수 방지! 1초 동안 꾹 누르면 지워져요');
      }
    };
    btnHoldClear.addEventListener('pointerup', cancelHold);
    btnHoldClear.addEventListener('pointerleave', cancelHold);
    btnHoldClear.addEventListener('pointercancel', cancelHold);
  }

  /* ---------- Event Wiring ---------- */
  if (toolList) {
    toolList.addEventListener('click', (e) => {
      const btn = e.target.closest('.tool-btn');
      if (!btn || !btn.dataset.tool) return;
      state.tool = btn.dataset.tool;
      btn.classList.remove('nudge-sparkle');
      if (state.tab === 'stamp') {
        state.tab = state.lastColorTab || 'normal';
        syncDockTabs();
        renderPaletteTray();
      }
      syncToolButtons();
      updateStatusPill();
      Audio.playEffect('tool');
      persistSettings();
    });
  }

  if (sizeList) {
    sizeList.addEventListener('click', (e) => {
      const btn = e.target.closest('.size-btn');
      if (!btn || !btn.dataset.size) return;
      state.size = btn.dataset.size;
      syncSizeButtons();
      Audio.playEffect('tool');
      persistSettings();
    });
  }

  [tabNormal, tabGlitter, tabStamp].forEach((tabEl) => {
    if (!tabEl) return;
    tabEl.addEventListener('click', () => {
      state.tab = tabEl.dataset.tab;
      if (state.tab === 'stamp') {
        state.tool = 'stamp';
      } else {
        state.lastColorTab = state.tab;
        if (state.tool === 'stamp' || state.tool === 'eraser') {
          state.tool = 'brush';
        }
      }
      syncDockTabs();
      syncToolButtons();
      renderPaletteTray();
      updateStatusPill();
      Audio.playEffect('tool');
      persistSettings();
    });
  });

  if (btnProtectToggle) {
    btnProtectToggle.addEventListener('click', () => {
      state.boundaryProtect = !state.boundaryProtect;
      syncProtectButton();
      Audio.playEffect('tool');
      showToast(state.boundaryProtect ? '선 밖 보호가 켜졌어요!' : '자유롭게 선 밖까지 칠할 수 있어요!');
      persistSettings();
    });
  }

  if (btnSoundToggle) {
    btnSoundToggle.addEventListener('click', () => {
      state.soundEnabled = !state.soundEnabled;
      syncSoundButton();
      if (state.soundEnabled) Audio.playEffect('tool');
      persistSettings();
    });
  }

  if (btnUndo) btnUndo.addEventListener('click', handleUndo);
  if (btnRedo) btnRedo.addEventListener('click', handleRedo);
  if (btnSavePng) btnSavePng.addEventListener('click', openSaveCelebration);

  /* Template & Gallery Modal Controls */
  if (btnOpenTemplates) {
    btnOpenTemplates.addEventListener('click', async () => {
      Audio.playEffect('tool');
      await saveCurrentDraftImmediate();
      const curTpl = TEMPLATES.find((t) => t.id === state.templateId);
      if (curTpl && curTpl.category) {
        activeCategory = curTpl.category;
      }
      setModalView('templates');
      openModal(templateModal);
    });
  }
  if (btnCloseTemplates) {
    btnCloseTemplates.addEventListener('click', () => closeModal(templateModal));
  }
  if (templateModal) {
    templateModal.addEventListener('click', (e) => {
      if (e.target === templateModal) closeModal(templateModal);
    });
  }
  if (modalTabTemplates) {
    modalTabTemplates.addEventListener('click', () => {
      Audio.playEffect('tool');
      setModalView('templates');
    });
  }
  if (modalTabGallery) {
    modalTabGallery.addEventListener('click', () => {
      Audio.playEffect('tool');
      setModalView('gallery');
    });
  }

  /* Save Modal Controls */
  if (btnCloseSave) btnCloseSave.addEventListener('click', () => closeModal(saveModal));
  if (saveModal) {
    saveModal.addEventListener('click', (e) => {
      if (e.target === saveModal) closeModal(saveModal);
    });
  }
  if (saveFrameCheckbox) {
    saveFrameCheckbox.addEventListener('change', () => {
      Audio.playEffect('tool');
      refreshSavePreview();
    });
  }
  if (btnShareArtwork) {
    btnShareArtwork.addEventListener('click', () => {
      shareOrDownloadDataUrl(currentExportDataUrl, currentExportFilename, true);
    });
  }
  if (btnDownloadArtwork) {
    btnDownloadArtwork.addEventListener('click', () => {
      shareOrDownloadDataUrl(currentExportDataUrl, currentExportFilename, false);
    });
  }

  /* Photo Modal Setup */
  YuhaApp.initPhotoModal({
    modal: document.getElementById('photo-modal'),
    btnOpen: btnOpenPhoto,
    btnClose: document.getElementById('btn-close-photo'),
    btnChoose: document.getElementById('btn-choose-photo-file'),
    fileInput: photoFileInput,
    previewCanvas: document.getElementById('photo-preview-canvas'),
    emptyHint: document.getElementById('photo-empty-hint'),
    modeClean: document.getElementById('photo-mode-clean'),
    modeSketch: document.getElementById('photo-mode-sketch'),
    thresholdSlider: document.getElementById('photo-threshold-slider'),
    thresholdVal: document.getElementById('photo-threshold-val'),
    btnApply: document.getElementById('btn-apply-photo-lineart'),
    openModal,
    closeModal,
    onApply: async (previewCanvasEl) => {
      await saveCurrentDraftImmediate();
      paintCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      clearHistory();
      toolsUsedOnCurrent.clear();
      consecutiveFillCount = 0;
      hasNudgedThisTemplate = false;

      engine.processImageToLineartCanvas(previewCanvasEl, lineartCtx, CANVAS_W, CANVAS_H);
      engine.refreshLineartCache();
      state.templateId = 'custom_photo';
      Audio.playEffect('fill');
      showToast('사진 도안을 불러왔어요! 예쁘게 색칠해 보세요');
    }
  });

  /* ---------- Service Worker Registration (Offline PWA) ---------- */
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('./sw.js').catch(() => { /* ignore */ });
  }

  /* ---------- Initialization ---------- */
  async function init() {
    if (versionTag) versionTag.textContent = APP_VERSION;

    const saved = Storage.loadSettings();
    if (saved && typeof saved === 'object') {
      if (typeof saved.tool === 'string' && TOOL_LABELS[saved.tool]) state.tool = saved.tool;
      if (typeof saved.size === 'string' && YuhaApp.CONFIG.BRUSH_SIZES[saved.size]) state.size = saved.size;
      if (typeof saved.tab === 'string' && ['normal', 'glitter', 'stamp'].includes(saved.tab)) state.tab = saved.tab;
      if (typeof saved.normalColorIdx === 'number') state.normalColorIdx = Math.max(0, Math.min(NORMAL_COLORS.length - 1, saved.normalColorIdx));
      if (typeof saved.glitterColorIdx === 'number') state.glitterColorIdx = Math.max(0, Math.min(GLITTER_COLORS.length - 1, saved.glitterColorIdx));
      if (typeof saved.stampId === 'string') state.stampId = saved.stampId;
      if (typeof saved.soundEnabled === 'boolean') state.soundEnabled = saved.soundEnabled;
      if (typeof saved.boundaryProtect === 'boolean') state.boundaryProtect = saved.boundaryProtect;
      if (typeof saved.templateId === 'string' && TEMPLATES.some((t) => t.id === saved.templateId)) state.templateId = saved.templateId;
    }
    state.lastColorTab = state.tab === 'glitter' ? 'glitter' : 'normal';

    /* Load persisted drafts & gallery from IndexedDB */
    const [allDrafts, allGallery] = await Promise.all([
      Storage.getAllDrafts(),
      Storage.getAllGalleryItems()
    ]);
    allDrafts.forEach((d) => {
      if (d && d.templateId) draftsMap.set(d.templateId, d);
    });
    galleryItems = allGallery || [];
    updateGalleryCountBadge();

    syncToolButtons();
    syncSizeButtons();
    syncProtectButton();
    syncSoundButton();
    syncDockTabs();
    renderPaletteTray();
    updateStatusPill();
    updateUndoRedoUI();

    await switchTemplate(state.templateId, { skipSaveOutgoing: true, silent: true });
  }

  init();
})(window);
