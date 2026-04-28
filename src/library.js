// Sprite library: holds loaded images keyed by an id.
window.Library2D = (function () {
  const items = new Map(); // id -> { id, name, path, image, url }
  const listeners = new Set();
  let nextId = 1;

  function emit() { listeners.forEach(fn => fn(list())); }
  function subscribe(fn) { listeners.add(fn); fn(list()); return () => listeners.delete(fn); }
  function list() { return Array.from(items.values()); }
  function get(id) { return items.get(id); }

  function add(name, image, url, path) {
    const id = 'spr_' + (nextId++);
    const item = { id, name, path: path || name, image, url };
    items.set(id, item);
    emit();
    return item;
  }

  function remove(id) {
    const it = items.get(id);
    if (it && it.url) URL.revokeObjectURL(it.url);
    items.delete(id);
    emit();
  }

  function loadFile(file, relativePath) {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith('image/')) {
        // Allow common pixel-art extensions even when type is empty.
        const ok = /\.(png|gif|webp|bmp|jpg|jpeg)$/i.test(file.name);
        if (!ok) return reject(new Error('not an image'));
      }
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const path = relativePath || file.webkitRelativePath || file.name;
        const item = add(file.name, img, url, path);
        resolve(item);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('failed to decode ' + file.name));
      };
      img.src = url;
    });
  }

  async function loadFiles(fileList) {
    const out = [];
    for (const f of fileList) {
      try {
        const it = await loadFile(f, f.webkitRelativePath || null);
        out.push(it);
      } catch (e) {
        console.warn('skip', f.name, e.message);
      }
    }
    return out;
  }

  // Try to guess a category from a path like "PVCGames/Hair/blonde.png".
  function categoryFor(item) {
    const path = (item.path || '').replace(/\\/g, '/');
    const parts = path.split('/');
    if (parts.length >= 2) return parts[parts.length - 2];
    return 'Uncategorized';
  }

  return { add, remove, list, get, subscribe, loadFile, loadFiles, categoryFor };
})();
