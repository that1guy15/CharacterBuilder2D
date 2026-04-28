// PNG export: single frame or full sheet.
window.Export2D = (function () {
  function downloadCanvas(canvas, filename) {
    canvas.toBlob((blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }, 'image/png');
  }

  function exportFrame(layers, frameIndex, row, globalCfg, name) {
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d');
    Render2D.drawComposition(ctx, layers, frameIndex, row, globalCfg);
    downloadCanvas(c, (name || 'character') + '_frame.png');
  }

  function exportSheet(layers, globalCfg, name) {
    const { cols, rows } = Render2D.maxFrames(layers, globalCfg);
    // Need a frame size -- use the first composition pass to discover it.
    const probe = document.createElement('canvas');
    const probeCtx = probe.getContext('2d');
    const size = Render2D.drawComposition(probeCtx, layers, 0, 0, globalCfg);
    const fw = size.w, fh = size.h;

    const sheet = document.createElement('canvas');
    sheet.width = fw * cols;
    sheet.height = fh * rows;
    const sctx = sheet.getContext('2d');
    sctx.imageSmoothingEnabled = false;

    const frame = document.createElement('canvas');
    const fctx = frame.getContext('2d');

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        Render2D.drawComposition(fctx, layers, c, r, globalCfg);
        sctx.drawImage(frame, c * fw, r * fh);
      }
    }
    downloadCanvas(sheet, (name || 'character') + '_sheet.png');
  }

  return { exportFrame, exportSheet };
})();
