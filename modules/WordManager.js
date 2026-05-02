import { EventBus }          from './EventBus.js';
import { GAME_CONFIG }       from '../config/game.config.js';
import { WORD_LISTS }        from '../data/words.js';
import { DifficultyManager } from './DifficultyManager.js';

export const WordManager = (() => {
  let _activeWords    = [];   // { id, text, type, x, y, speed, isPowerUp, puType }
  let _pool           = [];
  let _poolIndex      = 0;
  let _difficulty     = 'medium';
  let _spawnTimer     = 0;
  let _slowFactor     = 1;
  let _gameAreaHeight = 600;
  let _nextId         = 0;
  let _active         = false;

  // Weighted random type picker — build cumulative weight table once
  const _typeKeys    = Object.keys(GAME_CONFIG.WORD_TYPES);
  const _typeWeights = (() => {
    let cum = 0;
    return _typeKeys.map(k => ({ key: k, cum: (cum += GAME_CONFIG.WORD_TYPES[k].weight) }));
  })();
  const _totalTypeWeight = _typeWeights[_typeWeights.length - 1].cum;

  const _puKeys    = Object.keys(GAME_CONFIG.POWERUPS);
  const _puWeights = (() => {
    let cum = 0;
    return _puKeys.map(k => ({ key: k, cum: (cum += GAME_CONFIG.POWERUPS[k].weight) }));
  })();
  const _totalPUWeight = _puWeights[_puWeights.length - 1].cum;

  function init() {
    EventBus.on('game:start',         _onGameStart);
    EventBus.on('game:tick',          _onTick);
    EventBus.on('game:over',          () => { _active = false; _activeWords = []; });
    EventBus.on('game:pause',         () => { _active = false; });
    EventBus.on('game:resume',        () => { _active = true; });
    EventBus.on('difficulty:scale',   ({ settings }) => { /* settings read live via getSettings() */ });
    EventBus.on('powerup:activate',   _onPowerUpActivate);
    EventBus.on('powerup:expire',     _onPowerUpExpire);
    EventBus.on('game:area-ready',    ({ height }) => { _gameAreaHeight = height; });
  }

  function _onGameStart({ difficulty }) {
    _difficulty  = difficulty || 'medium';
    _active      = true;
    _activeWords = [];
    _spawnTimer  = 0;
    _slowFactor  = 1;
    _nextId      = 0;

    // Shuffle word pool for this difficulty
    const raw  = [...(WORD_LISTS[_difficulty] || WORD_LISTS.medium)];
    _pool      = _shuffle(raw);
    _poolIndex = 0;
  }

  function _onTick({ delta }) {
    if (!_active) return;
    _updatePositions(delta);
    _checkMisses();
    _spawnTimer += delta;
    _trySpawn();
  }

  function _updatePositions(delta) {
    for (const w of _activeWords) {
      w.y += w.speed * _slowFactor * (delta / 1000);
    }
  }

  function _checkMisses() {
    const missed = _activeWords.filter(w => w.y > _gameAreaHeight + 20);
    for (const w of missed) {
      _activeWords = _activeWords.filter(a => a.id !== w.id);
      EventBus.emit('word:missed', { wordObj: w });
    }
  }

  function _trySpawn() {
    const settings = DifficultyManager.getSettings();
    if (_activeWords.length >= settings.maxWords) return;
    if (_spawnTimer < settings.spawnInterval) return;

    _spawnTimer -= settings.spawnInterval;

    // 12% chance to spawn a power-up word instead of a regular word
    if (Math.random() < 0.12) {
      _spawnPowerUpWord(settings);
    } else {
      _spawnRegularWord(settings);
    }
  }

  function _spawnRegularWord(settings) {
    const text     = _nextWord();
    const type     = _randomType();
    const typeCfg  = GAME_CONFIG.WORD_TYPES[type];
    const speed    = (settings.speedBase + (Math.random() * settings.speedVariance - settings.speedVariance / 2)) * typeCfg.speedMult;
    const x        = _randomX();

    const word = { id: _nextId++, text, type, x, y: -50, speed, isPowerUp: false, puType: null };
    _activeWords.push(word);
    EventBus.emit('word:spawn', { wordObj: { ...word } });
  }

  function _spawnPowerUpWord(settings) {
    const puType  = _randomPUType();
    const puCfg   = GAME_CONFIG.POWERUPS[puType];
    const speed   = settings.speedBase * 0.75;  // slightly slower so player can catch them
    const x       = _randomX();

    const word = { id: _nextId++, text: puCfg.text, type: 'POWERUP', x, y: -50, speed, isPowerUp: true, puType };
    _activeWords.push(word);
    EventBus.emit('word:spawn', { wordObj: { ...word } });
  }

  function _randomType() {
    const r = Math.random() * _totalTypeWeight;
    return (_typeWeights.find(t => r <= t.cum) || _typeWeights[0]).key;
  }

  function _randomPUType() {
    const r = Math.random() * _totalPUWeight;
    return (_puWeights.find(t => r <= t.cum) || _puWeights[0]).key;
  }

  function _randomX() {
    const { minXPct, maxXPct } = GAME_CONFIG.GAME_AREA;
    return minXPct + Math.random() * (maxXPct - minXPct);
  }

  function _nextWord() {
    if (_poolIndex >= _pool.length) {
      _pool      = _shuffle([...(WORD_LISTS[_difficulty] || WORD_LISTS.medium)]);
      _poolIndex = 0;
    }
    return _pool[_poolIndex++];
  }

  function _shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function _onPowerUpActivate({ type }) {
    if (type === 'SLOW_TIME') {
      _slowFactor = GAME_CONFIG.POWERUPS.SLOW_TIME.speedFactor;
    }
  }
  function _onPowerUpExpire({ type }) {
    if (type === 'SLOW_TIME') {
      _slowFactor = 1;
    }
  }

  function removeWord(id) {
    _activeWords = _activeWords.filter(w => w.id !== id);
  }

  function clearAll() {
    const count = _activeWords.length;
    const words = [..._activeWords];
    _activeWords = [];
    EventBus.emit('word:cleared', { count, words });
  }

  function getActiveWords() { return _activeWords; }

  return { init, removeWord, clearAll, getActiveWords };
})();
