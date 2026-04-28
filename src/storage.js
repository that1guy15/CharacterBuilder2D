// Tiny localStorage helpers for presets.
window.Storage2D = (function () {
  const KEY = 'characterbuilder2d.presets.v1';

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }
  function save(map) {
    localStorage.setItem(KEY, JSON.stringify(map));
  }
  function list() {
    return Object.keys(load()).sort();
  }
  function get(name) {
    return load()[name] || null;
  }
  function set(name, data) {
    const map = load();
    map[name] = data;
    save(map);
  }
  function remove(name) {
    const map = load();
    delete map[name];
    save(map);
  }
  return { list, get, set, remove };
})();
