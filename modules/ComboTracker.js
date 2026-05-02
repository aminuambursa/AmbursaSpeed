import { EventBus }    from './EventBus.js';
import { GAME_CONFIG } from '../config/game.config.js';

export const ComboTracker = (() => {
  let _streak     = 0;
  let _multiplier = 1;
  let _bestStreak = 0;

  function init() {
    EventBus.on('word:typed',  _onWordTyped);
    EventBus.on('word:missed', _onWordMissed);
    EventBus.on('game:start',  _reset);
  }

  function _calcMultiplier(streak) {
    const { thresholds, multipliers } = GAME_CONFIG.COMBO;
    let mult = 1;
    for (let i = 0; i < thresholds.length; i++) {
      if (streak >= thresholds[i]) mult = multipliers[i];
    }
    return mult;
  }

  function _onWordTyped() {
    _streak++;
    if (_streak > _bestStreak) _bestStreak = _streak;

    const prevMult = _multiplier;
    _multiplier    = _calcMultiplier(_streak);

    EventBus.emit('combo:update', { streak: _streak, multiplier: _multiplier });

    // Check if we just crossed a threshold
    const { thresholds } = GAME_CONFIG.COMBO;
    if (thresholds.includes(_streak)) {
      EventBus.emit('combo:milestone', { streak: _streak, multiplier: _multiplier });
    }
  }

  function _onWordMissed() {
    if (_streak === 0) return;
    const prev = _streak;
    _streak     = 0;
    _multiplier = 1;
    EventBus.emit('combo:break',  { streak: prev });
    EventBus.emit('combo:update', { streak: 0, multiplier: 1 });
  }

  function _reset() {
    _streak     = 0;
    _multiplier = 1;
    _bestStreak = 0;
  }

  function getMultiplier() { return _multiplier; }
  function getStreak()     { return _streak; }
  function getBestStreak() { return _bestStreak; }
  function reset()         { _reset(); }

  return { init, getMultiplier, getStreak, getBestStreak, reset };
})();
