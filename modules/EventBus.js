export const EventBus = (() => {
  const _listeners = {};

  function on(event, handler) {
    if (!_listeners[event]) _listeners[event] = [];
    _listeners[event].push(handler);
  }

  function off(event, handler) {
    if (!_listeners[event]) return;
    _listeners[event] = _listeners[event].filter(h => h !== handler);
  }

  function emit(event, data) {
    if (!_listeners[event]) return;
    for (const handler of [..._listeners[event]]) {
      try { handler(data); } catch (e) { console.error(`EventBus error in "${event}":`, e); }
    }
  }

  function clear() {
    for (const key in _listeners) delete _listeners[key];
  }

  return { on, off, emit, clear };
})();
