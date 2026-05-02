import { EventBus }       from './EventBus.js';
import { GAME_CONFIG }    from '../config/game.config.js';
import { PowerUpManager } from './PowerUpManager.js';

export const GameEngine = (() => {
  let _state      = 'idle';  // idle | playing | paused | gameover
  let _lives      = 0;
  let _elapsed    = 0;
  let _lastTick   = 0;
  let _animFrame  = null;
  let _difficulty = 'medium';

  function init() {
    EventBus.on('word:missed',      _onWordMissed);
    EventBus.on('input:start-game', ({ difficulty }) => startGame(difficulty));
    EventBus.on('input:pause',      pauseGame);
    EventBus.on('input:resume',     resumeGame);
    EventBus.on('input:quit',       _quitToMenu);
  }

  function startGame(difficulty) {
    _difficulty = difficulty || 'medium';
    _state      = 'playing';
    _lives      = GAME_CONFIG.LIVES.initial;
    _elapsed    = 0;
    _lastTick   = performance.now();

    EventBus.emit('game:start', { difficulty: _difficulty, lives: _lives });

    // Let renderers measure the game area after DOM updates
    requestAnimationFrame(() => {
      const el = document.getElementById('game-area');
      if (el) EventBus.emit('game:area-ready', { height: el.clientHeight });
      _animFrame = requestAnimationFrame(_loop);
    });
  }

  function pauseGame() {
    if (_state !== 'playing') return;
    _state = 'paused';
    cancelAnimationFrame(_animFrame);
    EventBus.emit('game:pause', {});
  }

  function resumeGame() {
    if (_state !== 'paused') return;
    _state    = 'playing';
    _lastTick = performance.now();
    EventBus.emit('game:resume', {});
    _animFrame = requestAnimationFrame(_loop);
  }

  function endGame() {
    if (_state === 'gameover') return;
    _state = 'gameover';
    cancelAnimationFrame(_animFrame);
    EventBus.emit('game:over', { elapsed: _elapsed, difficulty: _difficulty });
  }

  function _quitToMenu() {
    _state = 'idle';
    cancelAnimationFrame(_animFrame);
    EventBus.emit('game:quit', {});
  }

  function _loop(timestamp) {
    if (_state !== 'playing') return;
    const delta = Math.min(timestamp - _lastTick, 100);  // cap at 100ms to avoid position jumps
    _lastTick   = timestamp;
    _elapsed   += delta;

    EventBus.emit('game:tick', { delta, elapsed: _elapsed });
    _animFrame  = requestAnimationFrame(_loop);
  }

  function _onWordMissed() {
    // Check if shield is active — absorbs one miss
    if (PowerUpManager.hasShield()) {
      PowerUpManager.consumeShield();
      EventBus.emit('powerup:shield-used', {});
      return;
    }
    _lives = Math.max(0, _lives - 1);
    EventBus.emit('lives:update', { lives: _lives });
    if (_lives <= 0) endGame();
  }

  function getLives()     { return _lives; }
  function getState()     { return _state; }
  function getDifficulty(){ return _difficulty; }

  return { init, startGame, pauseGame, resumeGame, endGame, getLives, getState, getDifficulty };
})();
