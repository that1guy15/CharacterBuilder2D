// Canvas rendering: composes layers for the current frame.
window.Render2D = (function () {
  const tintCache = new Map(); // key: spriteId|color -> tinted canvas
  let scratch = null;

  function getScratch(w, h) {
    if (!scratch) scratch = document.createElement('canvas');
    if (scratch.width !== w) scratch.width = w;
    if (scratch.height !== h) scratch.height = h;
    return scratch;
  }

  // Returns a canvas of the source image multiplied by a color (preserves alpha).
  function tintedImage(sprite, color) {
    const key = sprite.id + '|' + color;
    const cached = tintCache.get(key);
    if (cached && cached.image === sprite.image) return cached.canvas;

    const w = sprite.image.naturalWidth || sprite.image.width;
    const h = sprite.image.naturalHeight || sprite.image.height;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    // Multiply blend: fill with color, then keep only the source alpha.
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(sprite.image, 0, 0);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(sprite.image, 0, 0);
    tintCache.set(key, { canvas: c, image: sprite.image });
    return c;
  }

  function clearTintCache() { tintCache.clear(); }

  // Compute the resolved frame size for the composition. Uses global cfg
  // unless every visible layer has its own override (rare); easier to just
  // use global cfg and let layers offset/scale into it.
  function compositionSize(globalCfg, layers) {
    let w = globalCfg.fw, h = globalCfg.fh;
    if (!w || !h) {
      // fall back to first layer with a sprite
      for (const l of layers) {
        if (!l.spriteId) continue;
        const spr = Library2D.get(l.spriteId);
        if (!spr) continue;
        const grid = Sheet2D.gridFor(spr.image, {
          fw: l.fw || globalCfg.fw,
          fh: l.fh || globalCfg.fh,
          cols: globalCfg.cols,
          rows: globalCfg.rows,
        });
        if (!w) w = grid.fw;
        if (!h) h = grid.fh;
        if (w && h) break;
      }
    }
    return { w: w || 64, h: h || 64 };
  }

  function drawComposition(ctx, layers, frameIndex, row, globalCfg) {
    const { w, h } = compositionSize(globalCfg, layers);
    if (ctx.canvas.width !== w) ctx.canvas.width = w;
    if (ctx.canvas.height !== h) ctx.canvas.height = h;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w, h);

    // Layers are top-first; draw bottom-first so top layers paint last.
    for (let i = layers.length - 1; i >= 0; i--) {
      const layer = layers[i];
      if (!layer.visible) continue;
      if (!layer.spriteId) continue;
      const spr = Library2D.get(layer.spriteId);
      if (!spr) continue;

      const cfg = {
        fw: layer.fw || globalCfg.fw,
        fh: layer.fh || globalCfg.fh,
        cols: globalCfg.cols,
        rows: globalCfg.rows,
      };
      const grid = Sheet2D.gridFor(spr.image, cfg);
      const safeRow = Math.min(row, grid.rows - 1);
      const safeFrame = Math.min(frameIndex, grid.cols - 1);
      const rect = Sheet2D.frameRect(grid, safeFrame, safeRow);

      const source = (layer.tintEnabled && layer.tint && layer.tint !== '#ffffff')
        ? tintedImage(spr, layer.tint)
        : spr.image;

      ctx.globalAlpha = (layer.alpha == null ? 1 : layer.alpha);
      // Center the layer's frame onto the composition with offsets.
      const dx = Math.round((w - grid.fw) / 2 + (layer.offsetX || 0));
      const dy = Math.round((h - grid.fh) / 2 + (layer.offsetY || 0));
      ctx.drawImage(source, rect.sx, rect.sy, rect.sw, rect.sh, dx, dy, grid.fw, grid.fh);
    }
    ctx.globalAlpha = 1;
    return { w, h };
  }

  // Compute max cols across visible layers for the slider.
  function maxFrames(layers, globalCfg) {
    let maxCols = 1;
    let maxRows = 1;
    for (const l of layers) {
      if (!l.visible || !l.spriteId) continue;
      const spr = Library2D.get(l.spriteId);
      if (!spr) continue;
      const grid = Sheet2D.gridFor(spr.image, {
        fw: l.fw || globalCfg.fw,
        fh: l.fh || globalCfg.fh,
        cols: globalCfg.cols,
        rows: globalCfg.rows,
      });
      maxCols = Math.max(maxCols, grid.cols);
      maxRows = Math.max(maxRows, grid.rows);
    }
    return { cols: maxCols, rows: maxRows };
  }

  return { drawComposition, maxFrames, clearTintCache };
})();
