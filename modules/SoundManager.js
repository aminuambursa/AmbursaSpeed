// Sound scaffold — Web Audio API, muted by default. Ready for future audio implementation.
export const SoundManager = (() => {
  let _ctx   = null;
  let _muted = true;

  function init() {
    // AudioContext created lazily on first user interaction
    document.addEventListener('keydown', _ensureContext, { once: true });
  }

  function _ensureContext() {
    if (_ctx) return;
    try {
      _ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (_muted) _ctx.suspend();
    } catch { /* no audio support */ }
  }

  function play(/* soundName */) {
    // Stub: add AudioBuffer loading and playback here when sounds are added
  }

  function toggleMute() {
    _muted = !_muted;
    if (!_ctx) return;
    _muted ? _ctx.suspend() : _ctx.resume();
    return _muted;
  }

  function isMuted() { return _muted; }

  return { init, play, toggleMute, isMuted };
})();
