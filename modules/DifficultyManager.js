import { EventBus }    from './EventBus.js';
import { GAME_CONFIG } from '../config/game.config.js';

export const DifficultyManager = (() => {
  let _difficulty = 'medium';
  let _level      = 0;
  let _settings   = null;
  let _elapsed    = 0;
  let _nextScale  = 0;

  function init() {
    EventBus.on('game:start',  ({ difficulty }) => _reset(difficulty));
    EventBus.on('game:tick',   ({ elapsed })     => _checkScale(elapsed));
  }

  function _reset(difficulty) {
    _difficulty = difficulty || 'medium';
    _level      = 0;
    _elapsed    = 0;
    _nextScale  = GAME_CONFIG.SCALING.interval;
    _settings   = { ...GAME_CONFIG.DIFFICULTY[_difficulty] };
  }

  function _checkScale(elapsed) {
    if (!_settings) return;
    if (_level >= GAME_CONFIG.SCALING.maxLevel) return;
    if (elapsed < _nextScale) return;

    _level++;
    _nextScale += GAME_CONFIG.SCALING.interval;

    const { spawnReduction, speedIncrease } = GAME_CONFIG.SCALING;
    _settings.spawnInterval = Math.max(500, _settings.spawnInterval - spawnReduction);
    _settings.speedBase     = _settings.speedBase + speedIncrease;

    EventBus.emit('difficulty:scale', { level: _level, settings: { ..._settings } });
  }

  function getSettings() { return _settings ? { ..._settings } : { ...GAME_CONFIG.DIFFICULTY.medium }; }
  function getDifficulty() { return _difficulty; }
  function reset() { _settings = null; }

  return { init, getSettings, getDifficulty, reset };
})();
