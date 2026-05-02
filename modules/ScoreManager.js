import { EventBus }       from './EventBus.js';
import { GAME_CONFIG }    from '../config/game.config.js';
import { Storage }        from './Storage.js';
import { ComboTracker }   from './ComboTracker.js';
import { PowerUpManager } from './PowerUpManager.js';

export const ScoreManager = (() => {
  let _score       = 0;
  let _wordsTyped  = 0;
  let _totalSeen   = 0;
  let _difficulty  = 'medium';

  function init() {
    EventBus.on('game:start',   ({ difficulty }) => { _difficulty = difficulty; _reset(); });
    EventBus.on('word:spawn',   _onWordSpawn);
    EventBus.on('word:typed',   _onWordTyped);
    EventBus.on('word:cleared', _onWordCleared);
    EventBus.on('game:over',    _onGameOver);
  }

  function _reset() {
    _score      = 0;
    _wordsTyped = 0;
    _totalSeen  = 0;
  }

  function _onWordSpawn() { _totalSeen++; }

  function _onWordTyped({ wordObj }) {
    if (wordObj.isPowerUp) return;

    const typeCfg  = GAME_CONFIG.WORD_TYPES[wordObj.type] || GAME_CONFIG.WORD_TYPES.NORMAL;
    const combo    = ComboTracker.getMultiplier();
    const doublePU = PowerUpManager.isDoubleActive();

    const points = Math.round(
      GAME_CONFIG.SCORE.basePointsPerChar
      * wordObj.text.length
      * typeCfg.scoreMultiplier
      * combo
      * (doublePU ? 2 : 1)
    );

    _score += points;
    _wordsTyped++;

    EventBus.emit('score:update', { score: _score, delta: points, x: wordObj.x, y: wordObj.y });
  }

  function _onWordCleared({ count }) {
    if (!count || count <= 0) return;
    const bonus = count * GAME_CONFIG.POWERUPS.CLEAR_SCREEN.bonusPerWord;
    _score += bonus;
    EventBus.emit('score:update', { score: _score, delta: bonus, x: null, y: null });
  }

  function _onGameOver() {
    const key  = GAME_CONFIG.STORAGE.HISCORES;
    const all  = Storage.get(key, {});
    const list = all[_difficulty] || [];

    list.push({ score: _score, date: new Date().toISOString() });
    list.sort((a, b) => b.score - a.score);
    all[_difficulty] = list.slice(0, 10);
    Storage.set(key, all);

    const rank = all[_difficulty].findIndex(e => e.score === _score) + 1;
    if (rank <= 10) EventBus.emit('highscore:new', { rank, score: _score });
  }

  function getHighScores(diff) {
    const all = Storage.get(GAME_CONFIG.STORAGE.HISCORES, {});
    return (all[diff] || []).slice(0, 10);
  }

  function clearHighScores() { Storage.remove(GAME_CONFIG.STORAGE.HISCORES); }

  function getScore()      { return _score; }
  function getWordsTyped() { return _wordsTyped; }
  function getTotalSeen()  { return _totalSeen; }
  function getAccuracy()   {
    if (_totalSeen === 0) return 100;
    return Math.round((_wordsTyped / _totalSeen) * 100);
  }

  return { init, getScore, getWordsTyped, getTotalSeen, getAccuracy, getHighScores, clearHighScores };
})();
