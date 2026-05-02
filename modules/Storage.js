const _available = (() => {
  try { localStorage.setItem('__test', '1'); localStorage.removeItem('__test'); return true; }
  catch { return false; }
})();

export const Storage = {
  set(key, value) {
    if (!_available) return;
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* quota exceeded */ }
  },
  get(key, defaultValue = null) {
    if (!_available) return defaultValue;
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? defaultValue : JSON.parse(raw);
    } catch { return defaultValue; }
  },
  remove(key) {
    if (!_available) return;
    try { localStorage.removeItem(key); } catch { /* ignore */ }
  },
  clearAll(prefix) {
    if (!_available) return;
    try {
      Object.keys(localStorage)
        .filter(k => k.startsWith(prefix))
        .forEach(k => localStorage.removeItem(k));
    } catch { /* ignore */ }
  }
};
