// Sheet helpers: layout presets, grid math.
window.Sheet2D = (function () {
  const PRESETS = {
    custom:      null,
    lpc:         { fw: 64, fh: 64, cols: 0, rows: 0 },
    rpgmaker:    { fw: 48, fh: 48, cols: 3, rows: 4 },
    rpgmaker32:  { fw: 32, fh: 32, cols: 3, rows: 4 },
    single:      { fw: 0,  fh: 0,  cols: 1, rows: 1 },
  };

  function gridFor(image, cfg) {
    // Returns {fw, fh, cols, rows} resolving auto values.
    const W = image.naturalWidth || image.width;
    const H = image.naturalHeight || image.height;
    let { fw, fh, cols, rows } = cfg;

    if (!fw && cols) fw = Math.floor(W / cols);
    if (!fh && rows) fh = Math.floor(H / rows);
    if (!fw) fw = W;
    if (!fh) fh = H;
    if (!cols) cols = Math.max(1, Math.floor(W / fw));
    if (!rows) rows = Math.max(1, Math.floor(H / fh));
    return { fw, fh, cols, rows };
  }

  function frameRect(grid, frameIndex, row) {
    const col = frameIndex % grid.cols;
    return {
      sx: col * grid.fw,
      sy: row * grid.fh,
      sw: grid.fw,
      sh: grid.fh,
    };
  }

  return { PRESETS, gridFor, frameRect };
})();
