// Layer state and DOM rendering.
window.Layers2D = (function () {
  // Layers ordered top-to-bottom (index 0 is drawn on top).
  let layers = [];
  let nextId = 1;
  const listeners = new Set();

  function emit() { listeners.forEach(fn => fn(layers)); }
  function subscribe(fn) { listeners.add(fn); fn(layers); return () => listeners.delete(fn); }
  function getAll() { return layers; }

  function add(partial) {
    const layer = Object.assign({
      id: 'lyr_' + (nextId++),
      name: 'Layer ' + (layers.length + 1),
      spriteId: null,
      visible: true,
      tint: '#ffffff',
      tintEnabled: false,
      alpha: 1,
      // Per-layer overrides (0 = inherit from global config)
      fw: 0,
      fh: 0,
      offsetX: 0,
      offsetY: 0,
    }, partial || {});
    layers.unshift(layer); // new layers go on top
    emit();
    return layer;
  }

  function remove(id) {
    layers = layers.filter(l => l.id !== id);
    emit();
  }

  function update(id, patch) {
    const l = layers.find(x => x.id === id);
    if (!l) return;
    Object.assign(l, patch);
    // Note: no emit -- avoid rebuilding DOM (which would steal focus from
    // inputs the user is editing). The render loop reads layers each frame.
  }

  function move(id, delta) {
    const i = layers.findIndex(l => l.id === id);
    if (i < 0) return;
    const j = Math.max(0, Math.min(layers.length - 1, i + delta));
    if (i === j) return;
    const [item] = layers.splice(i, 1);
    layers.splice(j, 0, item);
    emit();
  }

  function reorder(idsTopFirst) {
    const map = new Map(layers.map(l => [l.id, l]));
    layers = idsTopFirst.map(id => map.get(id)).filter(Boolean);
    emit();
  }

  function clear() { layers = []; emit(); }
  function replace(newLayers) {
    layers = newLayers.map(l => Object.assign({}, l));
    // bump id counter if needed
    for (const l of layers) {
      const n = parseInt(String(l.id).replace(/[^0-9]/g, ''), 10);
      if (!isNaN(n) && n >= nextId) nextId = n + 1;
    }
    emit();
  }

  return { add, remove, update, move, reorder, getAll, subscribe, clear, replace };
})();
