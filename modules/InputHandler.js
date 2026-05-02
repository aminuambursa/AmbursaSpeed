import { EventBus }   from './EventBus.js';
import { WordManager } from './WordManager.js';

export const InputHandler = (() => {
  let _buffer  = '';
  let _enabled = false;

  // Hidden input that keeps focus so mobile keyboards fire events
  const _input = document.createElement('input');
  _input.type       = 'text';
  _input.inputMode  = 'text';
  _input.setAttribute('autocomplete',   'off');
  _input.setAttribute('autocorrect',    'off');
  _input.setAttribute('autocapitalize', 'off');
  _input.setAttribute('spellcheck',     'false');
  Object.assign(_input.style, {
    position: 'fixed', opacity: '0', pointerEvents: 'none',
    width: '1px', height: '1px', top: '0', left: '0',
  });

  function init() {
    document.body.appendChild(_input);

    EventBus.on('game:start',  _enable);
    EventBus.on('game:resume', _enable);
    EventBus.on('game:pause',  _disable);
    EventBus.on('game:over',   _disable);
    EventBus.on('game:quit',   _disable);

    document.addEventListener('keydown',   _onKeyDown);
    _input.addEventListener('beforeinput', _onBeforeInput);
    _input.addEventListener('input',       _onInput);

    // Re-focus after any blur that happens during gameplay
    _input.addEventListener('blur', () => { if (_enabled) setTimeout(() => _input.focus(), 50); });

    // Tap anywhere on game screen to (re)open keyboard on mobile
    document.getElementById('screen-game').addEventListener('click', () => {
      if (_enabled) _input.focus();
    });
  }

  function _enable() {
    _enabled     = true;
    _buffer      = '';
    _input.value = '';
    _emitBuffer();
    setTimeout(() => _input.focus(), 100); // delay needed on iOS
  }

  function _disable() {
    _enabled = false;
    _buffer  = '';
    _emitBuffer();
    _input.blur();
  }

  function _onKeyDown(e) {
    if (!_enabled) return;
    if (e.ctrlKey || e.altKey || e.metaKey) return;

    if (e.key === 'Escape') {
      EventBus.emit('input:pause', {});
      return;
    }

    if (e.key === 'Backspace') {
      // preventDefault stops browser back-nav and also suppresses beforeinput/input for Backspace
      e.preventDefault();
      _buffer      = _buffer.slice(0, -1);
      _input.value = '';
      _checkPartial();
      _emitBuffer();
    }
    // Printable characters: do nothing here — let them land in _input, handled by _onInput
  }

  // Catches Backspace on mobile (keydown is unreliable there)
  function _onBeforeInput(e) {
    if (!_enabled) return;
    if (e.inputType === 'deleteContentBackward') {
      e.preventDefault();
      _buffer      = _buffer.slice(0, -1);
      _input.value = '';
      _checkPartial();
      _emitBuffer();
    }
  }

  // Fires after any character lands in _input (both desktop and mobile)
  function _onInput() {
    if (!_enabled) return;
    const val    = _input.value;
    _input.value = '';
    if (!val) return;

    for (const char of val) {
      if (/^[a-zA-Z']$/.test(char)) _processChar(char.toLowerCase());
    }
  }

  function _processChar(char) {
    _buffer += char;

    const words      = WordManager.getActiveWords();
    const exactMatch = words.find(w => w.text === _buffer);
    if (exactMatch) {
      EventBus.emit('word:typed', { wordObj: { ...exactMatch } });
      WordManager.removeWord(exactMatch.id);
      _buffer = '';
      _emitBuffer();
      _clearAllHighlights(words);
      return;
    }

    const partials = words.filter(w => w.text.startsWith(_buffer));
    if (partials.length > 0) {
      _emitPartials(words, partials);
      _emitBuffer();
      return;
    }

    // No match — try starting fresh with just this character
    const freshPartials = words.filter(w => w.text.startsWith(char));
    if (freshPartials.length > 0) {
      _buffer = char;
      _emitPartials(words, freshPartials);
    } else {
      _buffer = '';
      _clearAllHighlights(words);
    }
    _emitBuffer();
  }

  function _checkPartial() {
    const words = WordManager.getActiveWords();
    if (!_buffer) { _clearAllHighlights(words); return; }
    const partials = words.filter(w => w.text.startsWith(_buffer));
    if (partials.length > 0) _emitPartials(words, partials);
    else _clearAllHighlights(words);
  }

  function _emitPartials(allWords, matchingWords) {
    for (const w of allWords) {
      if (!matchingWords.find(m => m.id === w.id)) {
        EventBus.emit('word:partial-match', { wordId: w.id, typedLen: 0 });
      }
    }
    for (const w of matchingWords) {
      EventBus.emit('word:partial-match', { wordId: w.id, typedLen: _buffer.length });
    }
  }

  function _clearAllHighlights(words) {
    for (const w of words) {
      EventBus.emit('word:partial-match', { wordId: w.id, typedLen: 0 });
    }
  }

  function _emitBuffer() {
    EventBus.emit('input:changed', { buffer: _buffer });
  }

  function reset() { _buffer = ''; _emitBuffer(); }

  return { init, reset };
})();
