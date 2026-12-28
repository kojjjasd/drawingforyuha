(function (global) {
  'use strict';

  const YuhaApp = global.YuhaApp;
  if (!YuhaApp || !YuhaApp.CONFIG) return;

  const { NORMAL_COLORS, GLITTER_COLORS } = YuhaApp.CONFIG;
  const Audio = YuhaApp.Audio;

  const homeHub = document.getElementById('home-hub');
  const sketchShell = document.getElementById('app-shell');
  const nailShell = document.getElementById('nail-shell');

  let nailSalon = null;

  function showMode(mode) {
    [homeHub, sketchShell, nailShell].forEach((el) => {
      if (el) el.classList.remove('active');
    });

    if (mode === 'sketchbook' && sketchShell) {
      sketchShell.classList.add('active');
    } else if (mode === 'nail' && nailShell) {
      nailShell.classList.add('active');
      ensureNailInit();
    } else if (homeHub) {
      homeHub.classList.add('active');
    }
  }

  function makeToastFn(el) {
    let timer = null;
    return function show(msg) {
      if (!el) return;
      el.textContent = msg;
      el.classList.add('visible');
      clearTimeout(timer);
      timer = setTimeout(() => el.classList.remove('visible'), 2300);
    };
  }

  function ensureNailInit() {
    if (nailSalon) {
      nailSalon.render();
      return;
    }

    const nailCanvas = document.getElementById('nail-canvas');
    const nailToast = makeToastFn(document.getElementById('nail-toast'));
    const btnNailUndo = document.getElementById('btn-nail-undo');
    const btnNailZoom = document.getElementById('btn-nail-zoom');
    const btnNailClear = document.getElementById('btn-nail-clear');
    const btnNailSave = document.getElementById('btn-nail-save');
    const nailToolList = document.getElementById('nail-tool-list');
    const nailTray = document.getElementById('nail-palette-tray');
    const nailHintPill = document.getElementById('nail-hint-pill');
    const nailColorTabsWrap = document.getElementById('nail-dock-tabs');
    const nailColorTabs = document.querySelectorAll('#nail-dock-tabs .dock-tab');
    const nailDockContext = document.getElementById('nail-dock-context');
    const zoomBar = document.getElementById('nail-zoom-bar');
    const dragGhost = document.getElementById('nail-drag-ghost');
    const dragGhostImg = document.getElementById('nail-drag-ghost-img');

    /* Active drag state for rings & bracelets */
    let activeDrag = null;

    function syncZoomUI(zoomIdx) {
      if (zoomBar) {
        zoomBar.classList.toggle('visible', zoomIdx >= 0);
        zoomBar.querySelectorAll('.zoom-finger-btn').forEach((b) => {
          b.classList.toggle('active', parseInt(b.dataset.finger, 10) === zoomIdx);
        });
      }
      if (btnNailZoom) {
        btnNailZoom.textContent = zoomIdx >= 0 ? '🖐️ 전체 손 보기' : '🔍 손톱 확대';
      }
    }

    nailSalon = YuhaApp.createNailSalon({
      canvas: nailCanvas,
      onToast: nailToast,
      onUndoState: (canUndo) => {
        if (btnNailUndo) btnNailUndo.disabled = !canUndo;
      },
      onZoomChange: syncZoomUI,
      onStateSync: () => {
        renderNailTray();
      }
    });

    function syncDockHeader() {
      const t = nailSalon.state.tool;
      const isColorTool = (t === 'polish');

      if (nailColorTabsWrap) nailColorTabsWrap.style.display = isColorTool ? 'inline-flex' : 'none';
      if (nailDockContext) {
        nailDockContext.style.display = isColorTool ? 'none' : 'inline-flex';
        if (t === 'charm') nailDockContext.textContent = '💎 보석 파츠 (골라서 손톱 위를 톡!)';
        else if (t === 'ring') nailDockContext.textContent = '💍 공주 반지 (손가락으로 끌어다 끼워보세요!)';
        else if (t === 'bracelet') nailDockContext.textContent = '📿 공주 팔찌 (손목으로 끌어다 착용해 보세요!)';
        else if (t === 'remover') nailDockContext.textContent = '🧼 리무버 (손톱 위를 문질러 지워요)';
      }

      if (nailHintPill) {
        if (t === 'bracelet') nailHintPill.textContent = '✨ 손목 근처에 놓으면 자석처럼 착! 착용돼요';
        else if (t === 'ring') nailHintPill.textContent = '✨ 손가락 근처에 놓으면 자석처럼 착! 끼워져요';
        else if (t === 'charm') nailHintPill.textContent = '✨ 파츠를 고르고 손톱 위를 톡 눌러 붙여보세요';
        else if (t === 'remover') nailHintPill.textContent = '🧼 손톱 위를 문질러 매니큐어를 지워요';
        else nailHintPill.textContent = '🖌️ 손톱 위를 쓱쓱 문질러 반짝이는 매니큐어를 발라요';
      }
    }

    function syncNailTools() {
      if (nailToolList) {
        nailToolList.querySelectorAll('.studio-tool-btn').forEach((b) => {
          b.classList.toggle('active', b.dataset.tool === nailSalon.state.tool);
        });
      }
      syncDockHeader();
    }

    function syncColorTabs() {
      nailColorTabs.forEach((t) => {
        t.classList.toggle('active', t.dataset.colorTab === nailSalon.state.colorTab);
      });
    }

    /* Attach Drag & Magnetic Snap to a ring or bracelet preview button */
    function attachJewelryDrag(btn, kind, itemObj, previewUrl) {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        Audio.ensureAudio();
        if (nailSalon.state.zoomFinger >= 0) {
          nailSalon.setZoomFinger(-1);
        }

        activeDrag = {
          kind,
          itemObj,
          previewUrl,
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          moved: false
        };
      });
    }

    global.addEventListener('pointermove', (e) => {
      if (!activeDrag || e.pointerId !== activeDrag.pointerId) return;
      const dist = Math.hypot(e.clientX - activeDrag.startX, e.clientY - activeDrag.startY);
      if (!activeDrag.moved && dist > 10) {
        activeDrag.moved = true;
        if (dragGhost && dragGhostImg) {
          dragGhostImg.src = activeDrag.previewUrl;
          dragGhost.classList.toggle('is-bracelet', activeDrag.kind === 'bracelet');
          dragGhost.classList.add('visible');
        }
      }
      if (activeDrag.moved) {
        e.preventDefault();
        if (dragGhost) {
          dragGhost.style.left = `${e.clientX}px`;
          dragGhost.style.top = `${e.clientY}px`;
        }
        nailSalon.updateDragHover(activeDrag.kind, e.clientX, e.clientY);
      }
    });

    function finishActiveDrag(e) {
      if (!activeDrag || e.pointerId !== activeDrag.pointerId) return;
      const drag = activeDrag;
      activeDrag = null;
      if (dragGhost) dragGhost.classList.remove('visible');

      if (drag.moved) {
        const snapped = nailSalon.commitDragDrop(drag.kind, drag.itemObj, e.clientX, e.clientY);
        if (!snapped) {
          nailToast(drag.kind === 'ring'
            ? '손가락 아랫부분 가까이 놓으면 자석처럼 착! 끼워져요'
            : '손목 가까이 놓으면 자석처럼 착! 착용돼요');
        }
        renderNailTray();
      } else {
        /* Tap fallback for 5-year-olds who tap instead of dragging */
        if (drag.kind === 'ring') {
          nailSalon.state.ringId = drag.itemObj.id;
          Audio.playEffect('stamp');
          renderNailTray();
          nailToast(`💍 ${drag.itemObj.name} 반지를 손가락으로 끌어다 놓거나 톡 눌러 끼워보세요!`);
        } else if (drag.kind === 'bracelet') {
          nailSalon.setBracelet(drag.itemObj.id);
          renderNailTray();
          nailToast(`✨ ${drag.itemObj.name} 팔찌를 손목에 착용했어요!`);
        }
      }
    }

    global.addEventListener('pointerup', finishActiveDrag);
    global.addEventListener('pointercancel', finishActiveDrag);

    function renderNailTray() {
      if (!nailTray) return;
      nailTray.innerHTML = '';
      const st = nailSalon.state;

      if (st.tool === 'charm') {
        nailSalon.NAIL_CHARMS.forEach((ch) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'preview-item-btn' + (st.charmId === ch.id ? ' active' : '');
          const img = document.createElement('img');
          img.src = nailSalon.getCharmPreviewUrl(ch);
          img.alt = ch.name;
          const span = document.createElement('span');
          span.textContent = ch.name;
          btn.appendChild(img);
          btn.appendChild(span);
          btn.addEventListener('click', () => {
            st.charmId = ch.id;
            renderNailTray();
            Audio.playEffect('stamp');
          });
          nailTray.appendChild(btn);
        });
        return;
      }

      if (st.tool === 'ring') {
        const clearBtn = document.createElement('button');
        clearBtn.type = 'button';
        clearBtn.className = 'preview-item-btn';
        clearBtn.innerHTML = '<span>🚫 반지 다 빼기</span>';
        clearBtn.addEventListener('click', () => {
          nailSalon.clearRings();
          nailToast('반지를 모두 뺐어요!');
        });
        nailTray.appendChild(clearBtn);

        nailSalon.RING_STYLES.forEach((rg) => {
          const url = nailSalon.getRingPreviewUrl(rg);
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'preview-item-btn' + (st.ringId === rg.id ? ' active' : '');
          btn.dataset.ringId = rg.id;
          const img = document.createElement('img');
          img.src = url;
          img.alt = rg.name;
          const span = document.createElement('span');
          span.textContent = rg.name;
          btn.appendChild(img);
          btn.appendChild(span);
          attachJewelryDrag(btn, 'ring', rg, url);
          nailTray.appendChild(btn);
        });
        return;
      }

      if (st.tool === 'bracelet') {
        const noneBtn = document.createElement('button');
        noneBtn.type = 'button';
        noneBtn.className = 'preview-item-btn' + (st.braceletId === 'none' ? ' active' : '');
        noneBtn.innerHTML = '<span>🚫 팔찌 빼기</span>';
        noneBtn.addEventListener('click', () => {
          nailSalon.setBracelet('none');
          renderNailTray();
          nailToast('손목 팔찌를 뺐어요!');
        });
        nailTray.appendChild(noneBtn);

        nailSalon.BRACELET_STYLES.forEach((br) => {
          const url = nailSalon.getBraceletPreviewUrl(br);
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'preview-item-btn is-bracelet' + (st.braceletId === br.id ? ' active' : '');
          btn.dataset.braceletId = br.id;
          const img = document.createElement('img');
          img.src = url;
          img.alt = br.name;
          const span = document.createElement('span');
          span.textContent = br.name;
          btn.appendChild(img);
          btn.appendChild(span);
          attachJewelryDrag(btn, 'bracelet', br, url);
          nailTray.appendChild(btn);
        });
        return;
      }

      if (st.tool === 'remover') {
        const info = document.createElement('div');
        info.className = 'dock-context-title';
        info.textContent = '🧼 손톱 위를 문지르면 매니큐어와 파츠가 깨끗하게 지워져요!';
        nailTray.appendChild(info);
        return;
      }

      /* Polish & Fill color swatches */
      const list = st.colorTab === 'glitter' ? GLITTER_COLORS : NORMAL_COLORS;
      const selIdx = st.colorTab === 'glitter' ? st.glitterColorIdx : st.normalColorIdx;
      list.forEach((c, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        const classes = ['swatch-btn'];
        if (c.isRainbow) classes.push('is-rainbow');
        else if (st.colorTab === 'glitter') classes.push('is-glitter');
        if (idx === selIdx) classes.push('active');
        btn.className = classes.join(' ');
        if (!c.isRainbow) {
          btn.style.background = st.colorTab === 'glitter'
            ? `linear-gradient(135deg, ${c.hex} 12%, ${c.shimmer} 48%, ${c.tint || c.hex} 72%, ${c.hex} 100%)`
            : c.hex;
        }
        btn.title = c.name;
        btn.addEventListener('click', () => {
          if (st.colorTab === 'glitter') st.glitterColorIdx = idx;
          else st.normalColorIdx = idx;
          renderNailTray();
          Audio.playEffect(c.isRainbow ? 'rainbow' : 'color', idx);
        });
        nailTray.appendChild(btn);
      });
    }

    if (nailToolList) {
      nailToolList.addEventListener('click', (e) => {
        const btn = e.target.closest('.studio-tool-btn');
        if (!btn) return;
        nailSalon.state.tool = btn.dataset.tool;
        if ((btn.dataset.tool === 'ring' || btn.dataset.tool === 'bracelet') && nailSalon.state.zoomFinger >= 0) {
          nailSalon.setZoomFinger(-1);
        }
        syncNailTools();
        syncColorTabs();
        renderNailTray();
        Audio.playEffect('tool');
      });
    }

    nailColorTabs.forEach((tabEl) => {
      tabEl.addEventListener('click', () => {
        nailSalon.state.colorTab = tabEl.dataset.colorTab;
        syncColorTabs();
        renderNailTray();
        Audio.playEffect('tool');
      });
    });

    if (btnNailZoom) {
      btnNailZoom.addEventListener('click', () => {
        Audio.playEffect('tool');
        if (nailSalon.state.zoomFinger >= 0) {
          nailSalon.setZoomFinger(-1);
        } else {
          nailSalon.setZoomFinger(2);
          nailToast('위 버튼에서 꾸미고 싶은 손가락을 바로 골라보세요!');
        }
      });
    }

    if (zoomBar) {
      zoomBar.addEventListener('click', (e) => {
        const btn = e.target.closest('.zoom-finger-btn');
        if (!btn) return;
        const fIdx = parseInt(btn.dataset.finger, 10);
        Audio.playEffect('tool');
        nailSalon.setZoomFinger(fIdx);
      });
    }

    if (btnNailUndo) btnNailUndo.addEventListener('click', () => nailSalon.undo());
    if (btnNailClear) btnNailClear.addEventListener('click', () => {
      nailSalon.clearAll();
      nailToast('손톱과 주얼리를 깨끗하게 정리했어요!');
    });

    if (btnNailSave) {
      btnNailSave.addEventListener('click', () => {
        const url = nailSalon.exportDataUrl();
        if (YuhaApp.openExternalSaveModal) {
          YuhaApp.openExternalSaveModal({
            title: '유하의 네일 & 주얼리',
            modeLabel: '💅 네일살롱',
            praiseText: '💅 우와! 반짝반짝 최고의 공주 네일 & 주얼리 완성!',
            rawDataUrl: url
          });
        }
      });
    }

    syncNailTools();
    syncColorTabs();
    renderNailTray();
  }

  /* ---------- Hub & Home Buttons Wiring ---------- */
  const btnGoSketch = document.getElementById('hub-go-sketch');
  const btnGoNail = document.getElementById('hub-go-nail');
  const btnGoGallery = document.getElementById('hub-go-gallery');

  if (btnGoSketch) btnGoSketch.addEventListener('click', () => { Audio.playEffect('tool'); showMode('sketchbook'); });
  if (btnGoNail) btnGoNail.addEventListener('click', () => { Audio.playEffect('rainbow'); showMode('nail'); });
  if (btnGoGallery) btnGoGallery.addEventListener('click', () => {
    Audio.playEffect('tool');
    if (YuhaApp.openGalleryModal) YuhaApp.openGalleryModal();
  });

  document.querySelectorAll('[data-go-home]').forEach((btn) => {
    btn.addEventListener('click', () => {
      Audio.playEffect('tool');
      showMode('home');
    });
  });

  showMode('home');
  YuhaApp.showMode = showMode;
})(window);
