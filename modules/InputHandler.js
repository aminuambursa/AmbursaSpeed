import { EventBus }   from './EventBus.js';
import { WordManager } from './WordManager.js';

export const InputHandler = (() => {
  let _buffer  = '';
  let _enabled = false;

  function init() {
    EventBus.on('game:start',  _enable);
    EventBus.on('game:resume', _enable);
    EventBus.on('game:pause',  _disable);
    EventBus.on('game:over',   _disable);
    EventBus.on('game:quit',   _disable);
    document.addEventListener('keydown', _onKeyDown);
  }

  function _enable()  { _enabled = true;  _buffer = ''; _emitBuffer(); }
  function _disable() { _enabled = false; _buffer = ''; _emitBuffer(); }

  function _onKeyDown(e) {
    if (!_enabled) return;

    // Ignore modifier-key combos
    if (e.ctrlKey || e.altKey || e.metaKey) return;

    if (e.key === 'Escape') {
      EventBus.emit('input:pause', {});
      return;
    }

    if (e.key === 'Backspace') {
      _buffer = _buffer.slice(0, -1);
      _checkPartial();
      _emitBuffer();
      return;
    }

    // Only accept letters and apostrophe
    if (!/^[a-zA-Z']$/.test(e.key)) return;

    _buffer += e.key.toLowerCase();

    // Try to find exact match first
    const words       = WordManager.getActiveWords();
    const exactMatch  = words.find(w => w.text === _buffer);
    if (exactMatch) {
      EventBus.emit('word:typed', { wordObj: { ...exactMatch } });
      WordManager.removeWord(exactMatch.id);
      _buffer = '';
      _emitBuffer();
      _clearAllHighlights(words);
      return;
    }

    // Try partial match — at least one word starts with buffer
    const partials = words.filter(w => w.text.startsWith(_buffer));
    if (partials.length > 0) {
      _emitPartials(words, partials);
      _emitBuffer();
      return;
    }

    // No match — try starting fresh with just this character
    const singleChar   = e.key.toLowerCase();
    const freshPartials = words.filter(w => w.text.startsWith(singleChar));
    if (freshPartials.length > 0) {
      _buffer = singleChar;
      _emitPartials(words, freshPartials);
    } else {
      _buffer = '';
      _clearAllHighlights(words);
    }
    _emitBuffer();
  }

  function _checkPartial() {
    const words    = WordManager.getActiveWords();
    const partials = words.filter(w => w.text.startsWith(_buffer));
    if (partials.length > 0) {
      _emitPartials(words, partials);
    } else {
      _clearAllHighlights(words);
    }
  }

  function _emitPartials(allWords, matchingWords) {
    // Clear highlights on non-matching words
    for (const w of allWords) {
      if (!matchingWords.find(m => m.id === w.id)) {
        EventBus.emit('word:partial-match', { wordId: w.id, typedLen: 0 });
      }
    }
    // Highlight matching words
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
