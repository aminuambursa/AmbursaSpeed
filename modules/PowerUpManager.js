import { EventBus }   from './EventBus.js';
import { GAME_CONFIG } from '../config/game.config.js';
import { WordManager } from './WordManager.js';

export const PowerUpManager = (() => {
  let _active        = {};   // puType → { timerId }
  let _shieldCharges = 0;
  let _doubleActive  = false;

  function init() {
    EventBus.on('word:typed', _onWordTyped);
    EventBus.on('game:start', _reset);
    EventBus.on('game:over',  _reset);
    EventBus.on('game:quit',  _reset);
  }

  function _reset() {
    // Clear all active timers
    Object.values(_active).forEach(v => clearTimeout(v.timerId));
    _active        = {};
    _shieldCharges = 0;
    _doubleActive  = false;
  }

  function _onWordTyped({ wordObj }) {
    if (!wordObj.isPowerUp) return;
    activate(wordObj.puType);
  }

  function activate(puType) {
    const cfg = GAME_CONFIG.POWERUPS[puType];
    if (!cfg) return;

    // Clear any existing timer for this type
    if (_active[puType]) clearTimeout(_active[puType].timerId);

    switch (puType) {
      case 'SLOW_TIME':
        _active.SLOW_TIME = { timerId: setTimeout(() => deactivate('SLOW_TIME'), cfg.duration) };
        break;

      case 'SHIELD':
        _shieldCharges = cfg.uses;
        _active.SHIELD  = { timerId: null };
        break;

      case 'DOUBLE_POINTS':
        _doubleActive          = true;
        _active.DOUBLE_POINTS  = { timerId: setTimeout(() => deactivate('DOUBLE_POINTS'), cfg.duration) };
        break;

      case 'CLEAR_SCREEN':
        // Immediate effect — clear all words
        WordManager.clearAll();
        // No persistent state — emit and done
        EventBus.emit('powerup:activate', { type: puType });
        return;  // return early, no deactivation needed
    }

    EventBus.emit('powerup:activate', { type: puType });
  }

  function deactivate(puType) {
    if (_active[puType]) {
      clearTimeout(_active[puType].timerId);
      delete _active[puType];
    }
    if (puType === 'DOUBLE_POINTS') _doubleActive  = false;
    if (puType === 'SHIELD')        _shieldCharges = 0;
    EventBus.emit('powerup:expire', { type: puType });
  }

  function hasShield()     { return _shieldCharges > 0; }
  function consumeShield() {
    if (_shieldCharges > 0) {
      _shieldCharges--;
      if (_shieldCharges <= 0) deactivate('SHIELD');
      return true;
    }
    return false;
  }
  function isDoubleActive() { return _doubleActive; }
  function getActive()      { return Object.keys(_active); }

  return { init, activate, deactivate, hasShield, consumeShield, isDoubleActive, getActive };
})();
