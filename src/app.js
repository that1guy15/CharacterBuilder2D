// Main app: wires UI to Library2D, Layers2D, Render2D, Export2D.
(function () {
  // ---- DOM refs ----
  const fileInput = document.getElementById('fileInput');
  const folderInput = document.getElementById('folderInput');
  const exportFrameBtn = document.getElementById('exportFrameBtn');
  const exportSheetBtn = document.getElementById('exportSheetBtn');
  const savePresetBtn = document.getElementById('savePresetBtn');
  const presetSelect = document.getElementById('presetSelect');
  const deletePresetBtn = document.getElementById('deletePresetBtn');

  const layerList = document.getElementById('layerList');
  const addLayerBtn = document.getElementById('addLayerBtn');

  const stage = document.getElementById('stage');
  const stageCtx = stage.getContext('2d');

  const zoom = document.getElementById('zoom');
  const zoomVal = document.getElementById('zoomVal');
  const bgSelect = document.getElementById('bgSelect');
  const showGrid = document.getElementById('showGrid');

  const playBtn = document.getElementById('playBtn');
  const fpsInput = document.getElementById('fps');
  const frameSlider = document.getElementById('frameSlider');
  const frameVal = document.getElementById('frameVal');
  const directionSel = document.getElementById('direction');

  const cfgFrameW = document.getElementById('cfgFrameW');
  const cfgFrameH = document.getElementById('cfgFrameH');
  const cfgCols = document.getElementById('cfgCols');
  const cfgRows = document.getElementById('cfgRows');
  const layoutPreset = document.getElementById('layoutPreset');

  const libraryEl = document.getElementById('library');
  const layerItemTpl = document.getElementById('layerItemTpl');

  // ---- Global sheet config ----
  const globalCfg = { fw: 64, fh: 64, cols: 0, rows: 0 };

  // ---- Animation state ----
  let isPlaying = true;
  let frameIndex = 0;
  let row = 0;
  let lastTickAt = 0;

  // ---- File loading ----
  async function handleFiles(fileList) {
    const items = await Library2D.loadFiles(fileList);
    // If no layers exist yet, create one per top-level category from loaded files.
    if (Layers2D.getAll().length === 0 && items.length) {
      const seen = new Set();
      for (const it of items) {
        const cat = Library2D.categoryFor(it);
        if (seen.has(cat)) continue;
        seen.add(cat);
        Layers2D.add({ name: cat, spriteId: it.id });
      }
    }
  }

  fileInput.addEventListener('change', e => {
    handleFiles(e.target.files);
    fileInput.value = '';
  });
  folderInput.addEventListener('change', e => {
    handleFiles(e.target.files);
    folderInput.value = '';
  });

  // Drag & drop onto window
  window.addEventListener('dragover', e => { e.preventDefault(); });
  window.addEventListener('drop', e => {
    e.preventDefault();
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
      handleFiles(e.dataTransfer.files);
    }
  });

  // ---- Sheet config wiring ----
  function applyCfgFromInputs() {
    globalCfg.fw = parseInt(cfgFrameW.value, 10) || 0;
    globalCfg.fh = parseInt(cfgFrameH.value, 10) || 0;
    globalCfg.cols = parseInt(cfgCols.value, 10) || 0;
    globalCfg.rows = parseInt(cfgRows.value, 10) || 0;
    refreshFrameRange();
  }
  [cfgFrameW, cfgFrameH, cfgCols, cfgRows].forEach(el => el.addEventListener('input', applyCfgFromInputs));

  layoutPreset.addEventListener('change', () => {
    const p = Sheet2D.PRESETS[layoutPreset.value];
    if (!p) return;
    cfgFrameW.value = p.fw || 0;
    cfgFrameH.value = p.fh || 0;
    cfgCols.value = p.cols || 0;
    cfgRows.value = p.rows || 0;
    applyCfgFromInputs();
  });

  // ---- Layers UI ----
  addLayerBtn.addEventListener('click', () => {
    Layers2D.add({});
  });

  function renderLayerItems(layers) {
    layerList.innerHTML = '';
    for (const layer of layers) {
      const node = layerItemTpl.content.firstElementChild.cloneNode(true);
      node.dataset.id = layer.id;

      const visible = node.querySelector('.layer-visible');
      const name = node.querySelector('.layer-name');
      const sourceSel = node.querySelector('.layer-source');
      const tintInput = node.querySelector('.layer-tint');
      const tintOn = node.querySelector('.layer-tint-on');
      const alphaInput = node.querySelector('.layer-alpha');
      const fwInput = node.querySelector('.layer-fw');
      const fhInput = node.querySelector('.layer-fh');
      const oxInput = node.querySelector('.layer-ox');
      const oyInput = node.querySelector('.layer-oy');
      const upBtn = node.querySelector('.layer-up');
      const downBtn = node.querySelector('.layer-down');
      const removeBtn = node.querySelector('.layer-remove');

      visible.checked = layer.visible;
      name.value = layer.name;
      tintInput.value = layer.tint;
      tintOn.checked = layer.tintEnabled;
      alphaInput.value = Math.round(layer.alpha * 100);
      fwInput.value = layer.fw || 0;
      fhInput.value = layer.fh || 0;
      oxInput.value = layer.offsetX || 0;
      oyInput.value = layer.offsetY || 0;

      // Populate source dropdown.
      populateSourceSelect(sourceSel, layer.spriteId);

      visible.addEventListener('change', () => Layers2D.update(layer.id, { visible: visible.checked }));
      name.addEventListener('input', () => Layers2D.update(layer.id, { name: name.value }));
      sourceSel.addEventListener('change', () => Layers2D.update(layer.id, { spriteId: sourceSel.value || null }));
      tintInput.addEventListener('input', () => Layers2D.update(layer.id, { tint: tintInput.value }));
      tintOn.addEventListener('change', () => Layers2D.update(layer.id, { tintEnabled: tintOn.checked }));
      alphaInput.addEventListener('input', () => Layers2D.update(layer.id, { alpha: parseInt(alphaInput.value, 10) / 100 }));
      fwInput.addEventListener('input', () => Layers2D.update(layer.id, { fw: parseInt(fwInput.value, 10) || 0 }));
      fhInput.addEventListener('input', () => Layers2D.update(layer.id, { fh: parseInt(fhInput.value, 10) || 0 }));
      oxInput.addEventListener('input', () => Layers2D.update(layer.id, { offsetX: parseInt(oxInput.value, 10) || 0 }));
      oyInput.addEventListener('input', () => Layers2D.update(layer.id, { offsetY: parseInt(oyInput.value, 10) || 0 }));
      upBtn.addEventListener('click', () => Layers2D.move(layer.id, -1));
      downBtn.addEventListener('click', () => Layers2D.move(layer.id, 1));
      removeBtn.addEventListener('click', () => Layers2D.remove(layer.id));

      // Drag and drop reordering.
      node.addEventListener('dragstart', (e) => {
        node.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', layer.id);
      });
      node.addEventListener('dragend', () => node.classList.remove('dragging'));
      node.addEventListener('dragover', (e) => {
        e.preventDefault();
        node.classList.add('drop-target');
      });
      node.addEventListener('dragleave', () => node.classList.remove('drop-target'));
      node.addEventListener('drop', (e) => {
        e.preventDefault();
        node.classList.remove('drop-target');
        const draggedId = e.dataTransfer.getData('text/plain');
        if (!draggedId || draggedId === layer.id) return;
        const order = Array.from(layerList.children).map(li => li.dataset.id);
        const fromIndex = order.indexOf(draggedId);
        const toIndex = order.indexOf(layer.id);
        if (fromIndex < 0 || toIndex < 0) return;
        order.splice(fromIndex, 1);
        order.splice(toIndex, 0, draggedId);
        Layers2D.reorder(order);
      });

      layerList.appendChild(node);
    }
    refreshFrameRange();
  }

  function populateSourceSelect(sel, currentId) {
    sel.innerHTML = '';
    const none = document.createElement('option');
    none.value = '';
    none.textContent = '— no sprite —';
    sel.appendChild(none);
    // Group by category for readability.
    const byCat = new Map();
    for (const item of Library2D.list()) {
      const cat = Library2D.categoryFor(item);
      if (!byCat.has(cat)) byCat.set(cat, []);
      byCat.get(cat).push(item);
    }
    for (const [cat, list] of byCat) {
      const grp = document.createElement('optgroup');
      grp.label = cat;
      for (const item of list) {
        const opt = document.createElement('option');
        opt.value = item.id;
        opt.textContent = item.name;
        grp.appendChild(opt);
      }
      sel.appendChild(grp);
    }
    sel.value = currentId || '';
  }

  // When the library changes, refresh every layer's source dropdown.
  function refreshAllSourceSelects() {
    const layers = Layers2D.getAll();
    const items = layerList.querySelectorAll('.layer-item');
    items.forEach((node, i) => {
      const sel = node.querySelector('.layer-source');
      const layer = layers[i];
      if (layer) populateSourceSelect(sel, layer.spriteId);
    });
  }

  // ---- Library UI ----
  function renderLibrary(items) {
    libraryEl.innerHTML = '';
    if (!items.length) {
      const p = document.createElement('p');
      p.className = 'hint';
      p.textContent = 'No sprites loaded yet. Use "Add sprite files" or "Add folder" above, or drop images anywhere.';
      libraryEl.appendChild(p);
      return;
    }
    for (const item of items) {
      const div = document.createElement('div');
      div.className = 'lib-item';

      const thumb = document.createElement('img');
      thumb.src = item.url;
      thumb.alt = item.name;
      div.appendChild(thumb);

      const meta = document.createElement('div');
      meta.className = 'meta';
      const w = item.image.naturalWidth, h = item.image.naturalHeight;
      meta.textContent = w + '×' + h;
      div.appendChild(meta);

      const name = document.createElement('div');
      name.className = 'name';
      name.title = item.path;
      name.textContent = item.name;
      div.appendChild(name);

      const actions = document.createElement('div');
      actions.className = 'actions';
      const useBtn = document.createElement('button');
      useBtn.className = 'btn small';
      useBtn.textContent = 'Use';
      useBtn.addEventListener('click', () => {
        // Assign to selected/topmost layer; create one if none exists.
        let layer = Layers2D.getAll()[0];
        if (!layer) layer = Layers2D.add({ name: Library2D.categoryFor(item), spriteId: item.id });
        else Layers2D.update(layer.id, { spriteId: item.id });
      });
      const newLayerBtn = document.createElement('button');
      newLayerBtn.className = 'btn small';
      newLayerBtn.textContent = '+ Layer';
      newLayerBtn.addEventListener('click', () => {
        Layers2D.add({ name: Library2D.categoryFor(item), spriteId: item.id });
      });
      const remBtn = document.createElement('button');
      remBtn.className = 'btn small';
      remBtn.textContent = '✕';
      remBtn.title = 'Remove from library';
      remBtn.addEventListener('click', () => {
        Library2D.remove(item.id);
        // Clear references in layers
        for (const l of Layers2D.getAll()) {
          if (l.spriteId === item.id) Layers2D.update(l.id, { spriteId: null });
        }
      });
      actions.append(useBtn, newLayerBtn, remBtn);
      div.appendChild(actions);

      libraryEl.appendChild(div);
    }
  }

  // ---- Frame range / direction ----
  function refreshFrameRange() {
    const { cols, rows } = Render2D.maxFrames(Layers2D.getAll(), globalCfg);
    frameSlider.max = Math.max(0, cols - 1);
    if (frameIndex > cols - 1) frameIndex = 0;
    frameSlider.value = frameIndex;
    frameVal.textContent = (frameIndex) + ' / ' + (cols - 1);

    // Update direction options
    const desired = Math.max(1, rows);
    if (directionSel.options.length !== desired) {
      directionSel.innerHTML = '';
      const labels = desired === 4
        ? ['Down', 'Left', 'Right', 'Up']
        : null;
      for (let i = 0; i < desired; i++) {
        const opt = document.createElement('option');
        opt.value = String(i);
        opt.textContent = labels ? `Row ${i} (${labels[i]})` : `Row ${i}`;
        directionSel.appendChild(opt);
      }
    }
    if (row >= desired) row = 0;
    directionSel.value = String(row);
  }

  // ---- Animation loop ----
  function tick(ts) {
    if (!lastTickAt) lastTickAt = ts;
    const fps = Math.max(1, parseInt(fpsInput.value, 10) || 8);
    const elapsed = ts - lastTickAt;
    if (isPlaying && elapsed >= (1000 / fps)) {
      lastTickAt = ts;
      const cols = parseInt(frameSlider.max, 10) + 1;
      if (cols > 1) {
        frameIndex = (frameIndex + 1) % cols;
        frameSlider.value = frameIndex;
        frameVal.textContent = frameIndex + ' / ' + (cols - 1);
      }
    }
    drawNow();
    requestAnimationFrame(tick);
  }

  function drawNow() {
    const layers = Layers2D.getAll();
    const size = Render2D.drawComposition(stageCtx, layers, frameIndex, row, globalCfg);
    const z = parseInt(zoom.value, 10) || 1;
    stage.style.width = (size.w * z) + 'px';
    stage.style.height = (size.h * z) + 'px';
  }

  // ---- Controls ----
  zoom.addEventListener('input', () => { zoomVal.textContent = zoom.value + '×'; drawNow(); });
  bgSelect.addEventListener('change', () => {
    stage.classList.remove('bg-black', 'bg-white', 'bg-transparent');
    if (bgSelect.value !== 'checker') stage.classList.add('bg-' + bgSelect.value);
  });
  showGrid.addEventListener('change', drawNow);
  playBtn.addEventListener('click', () => {
    isPlaying = !isPlaying;
    playBtn.textContent = isPlaying ? 'Pause' : 'Play';
  });
  frameSlider.addEventListener('input', () => {
    frameIndex = parseInt(frameSlider.value, 10) || 0;
    frameVal.textContent = frameIndex + ' / ' + frameSlider.max;
    isPlaying = false;
    playBtn.textContent = 'Play';
  });
  directionSel.addEventListener('change', () => {
    row = parseInt(directionSel.value, 10) || 0;
  });

  // ---- Export ----
  exportFrameBtn.addEventListener('click', () => {
    Export2D.exportFrame(Layers2D.getAll(), frameIndex, row, globalCfg, 'character');
  });
  exportSheetBtn.addEventListener('click', () => {
    Export2D.exportSheet(Layers2D.getAll(), globalCfg, 'character');
  });

  // ---- Presets ----
  function refreshPresetList() {
    const names = Storage2D.list();
    presetSelect.innerHTML = '<option value="">Load preset…</option>';
    for (const n of names) {
      const opt = document.createElement('option');
      opt.value = n; opt.textContent = n;
      presetSelect.appendChild(opt);
    }
  }
  savePresetBtn.addEventListener('click', () => {
    const name = prompt('Preset name?');
    if (!name) return;
    // Save the layer config (sprite IDs reference the in-memory library, so
    // also save a path-based fallback for re-resolving on load).
    const layers = Layers2D.getAll().map(l => {
      const spr = l.spriteId ? Library2D.get(l.spriteId) : null;
      return Object.assign({}, l, { spritePath: spr ? spr.path : null });
    });
    Storage2D.set(name, {
      cfg: Object.assign({}, globalCfg),
      layers,
      frameIndex, row,
    });
    refreshPresetList();
    presetSelect.value = name;
  });
  presetSelect.addEventListener('change', () => {
    const name = presetSelect.value;
    if (!name) return;
    const data = Storage2D.get(name);
    if (!data) return;
    Object.assign(globalCfg, data.cfg);
    cfgFrameW.value = globalCfg.fw || 0;
    cfgFrameH.value = globalCfg.fh || 0;
    cfgCols.value = globalCfg.cols || 0;
    cfgRows.value = globalCfg.rows || 0;
    // Re-resolve sprite IDs by path against the current library.
    const byPath = new Map(Library2D.list().map(it => [it.path, it.id]));
    const restored = data.layers.map(l => {
      const id = l.spritePath && byPath.has(l.spritePath) ? byPath.get(l.spritePath) : null;
      return Object.assign({}, l, { spriteId: id });
    });
    Layers2D.replace(restored);
    frameIndex = data.frameIndex || 0;
    row = data.row || 0;
    refreshFrameRange();
  });
  deletePresetBtn.addEventListener('click', () => {
    const name = presetSelect.value;
    if (!name) return;
    if (!confirm('Delete preset "' + name + '"?')) return;
    Storage2D.remove(name);
    refreshPresetList();
  });

  // ---- Subscriptions ----
  Layers2D.subscribe((layers) => {
    renderLayerItems(layers);
  });
  Library2D.subscribe((items) => {
    renderLibrary(items);
    refreshAllSourceSelects();
    refreshFrameRange();
  });

  // ---- Init ----
  applyCfgFromInputs();
  refreshPresetList();
  zoomVal.textContent = zoom.value + '×';
  requestAnimationFrame(tick);
})();
