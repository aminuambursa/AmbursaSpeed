import { EventBus }    from './EventBus.js';
import { GAME_CONFIG } from '../config/game.config.js';
import { WordManager } from './WordManager.js';

export const FallingWordRenderer = (() => {
  let _elements   = new Map();   // id → DOM element
  let _gameArea   = null;

  function init() {
    _gameArea = document.getElementById('game-area');

    EventBus.on('word:spawn',         _onSpawn);
    EventBus.on('word:typed',         ({ wordObj }) => _destroy(wordObj.id, true));
    EventBus.on('word:missed',        ({ wordObj }) => _destroy(wordObj.id, false));
    EventBus.on('word:cleared',       ({ words })   => words && words.forEach(w => _destroy(w.id, true)));
    EventBus.on('word:partial-match', _onPartialMatch);
    EventBus.on('game:tick',          _onTick);
    EventBus.on('game:start',         _clearAll);
    EventBus.on('game:over',          _clearAll);
    EventBus.on('game:quit',          _clearAll);
  }

  function _onTick() {
    const words = WordManager.getActiveWords();
    for (const w of words) {
      const el = _elements.get(w.id);
      if (el) el.style.transform = `translateY(${w.y}px)`;
    }
  }

  function _onSpawn({ wordObj }) {
    const el = document.createElement('div');
    el.classList.add('falling-word');

    if (wordObj.isPowerUp) {
      const puCfg = GAME_CONFIG.POWERUPS[wordObj.puType];
      el.classList.add('word-powerup', puCfg.cssClass);
      el.dataset.icon = puCfg.icon;
      // Show icon prefix
      el.innerHTML = `<span style="margin-right:4px">${puCfg.icon}</span>${_wrapText(wordObj.text)}`;
    } else {
      const typeCfg = GAME_CONFIG.WORD_TYPES[wordObj.type] || GAME_CONFIG.WORD_TYPES.NORMAL;
      el.classList.add(typeCfg.cssClass);
      el.innerHTML = _wrapText(wordObj.text);
    }

    el.style.left      = `${wordObj.x}%`;
    el.style.transform = `translateY(${wordObj.y}px)`;
    el.dataset.wordId  = wordObj.id;

    _gameArea.appendChild(el);
    _elements.set(wordObj.id, el);
  }

  // Wrap word text in spans for per-character highlighting
  function _wrapText(text) {
    return text.split('').map(ch => `<span class="wchar">${ch}</span>`).join('');
  }

  function _onPartialMatch({ wordId, typedLen }) {
    const el = _elements.get(wordId);
    if (!el) return;
    const chars = el.querySelectorAll('.wchar');
    chars.forEach((ch, i) => {
      if (i < typedLen) {
        ch.classList.add('word-matched-prefix');
      } else {
        ch.classList.remove('word-matched-prefix');
      }
    });
  }

  function _destroy(id, wasTyped) {
    const el = _elements.get(id);
    if (!el) return;
    _elements.delete(id);

    if (wasTyped) {
      el.classList.add('burst');
      el.addEventListener('animationend', () => el.remove(), { once: true });
      // Safety fallback
      setTimeout(() => { if (el.parentNode) el.remove(); }, 500);
    } else {
      el.classList.add('missed-anim');
      el.addEventListener('animationend', () => el.remove(), { once: true });
      setTimeout(() => { if (el.parentNode) el.remove(); }, 600);
    }
  }

  function _clearAll() {
    _elements.forEach(el => el.remove());
    _elements.clear();
  }

  return { init };
})();
