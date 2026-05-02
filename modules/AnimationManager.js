import { EventBus }    from './EventBus.js';
import { GAME_CONFIG } from '../config/game.config.js';

export const AnimationManager = (() => {
  let _gameArea    = null;
  let _puBanner    = null;
  let _bannerTimer = null;

  function init() {
    _gameArea = document.getElementById('game-area');
    _puBanner = document.getElementById('pu-banner');

    EventBus.on('word:typed',          _onWordTyped);
    EventBus.on('word:missed',         _onWordMissed);
    EventBus.on('combo:milestone',     _onComboMilestone);
    EventBus.on('powerup:activate',    _onPowerUpActivate);
    EventBus.on('powerup:shield-used', _onShieldUsed);
    EventBus.on('word:cleared',        _onClearScreen);
    EventBus.on('score:update',        _onScoreUpdate);
  }

  // ── Word typed — particle burst ───────────────────────────────────
  function _onWordTyped({ wordObj }) {
    if (!_gameArea) return;
    const x     = _pctToPx(wordObj.x);
    const y     = Math.max(0, wordObj.y);
    const color = _colorForWord(wordObj);
    _spawnParticles(x, y, color);
  }

  // ── Word missed — screen shake ────────────────────────────────────
  function _onWordMissed() { _shakeGameArea(); }

  // ── Combo milestone — floating popup ─────────────────────────────
  function _onComboMilestone({ multiplier }) {
    if (!_gameArea) return;
    const el       = document.createElement('div');
    el.className   = 'combo-popup';
    el.textContent = `×${multiplier} COMBO!`;
    el.style.left  = '50%';
    el.style.top   = '38%';
    _gameArea.appendChild(el);
    el.addEventListener('animationend', () => el.remove(), { once: true });
    setTimeout(() => { el.parentNode && el.remove(); }, 900);
  }

  // ── Power-up banner ───────────────────────────────────────────────
  function _onPowerUpActivate({ type }) {
    if (!_puBanner) return;
    const cfg = GAME_CONFIG.POWERUPS[type];
    if (!cfg) return;

    if (_bannerTimer) clearTimeout(_bannerTimer);
    _puBanner.innerHTML = `<div class="pu-banner-inner ${cfg.cssClass} pu-banner-visible">${cfg.icon} ${cfg.label}</div>`;

    _bannerTimer = setTimeout(() => {
      const inner = _puBanner.querySelector('.pu-banner-inner');
      if (!inner) return;
      inner.classList.replace('pu-banner-visible', 'pu-banner-hidden');
      inner.addEventListener('animationend', () => { _puBanner.innerHTML = ''; }, { once: true });
    }, 1800);
  }

  // ── Shield absorbed — flash HUD lives blue ────────────────────────
  function _onShieldUsed() {
    const lives = document.getElementById('hud-lives');
    if (!lives) return;
    lives.style.transition = 'none';
    lives.style.filter = 'drop-shadow(0 0 8px #60a5fa)';
    setTimeout(() => { lives.style.filter = ''; lives.style.transition = ''; }, 500);
  }

  // ── Clear screen — white flash ────────────────────────────────────
  function _onClearScreen({ count }) {
    if (!count || count <= 0) return;
    const flash = document.getElementById('clear-flash');
    if (!flash) return;
    flash.classList.add('active');
    flash.addEventListener('animationend', () => flash.classList.remove('active'), { once: true });
    setTimeout(() => flash.classList.remove('active'), 500);
  }

  // ── Score delta float ─────────────────────────────────────────────
  function _onScoreUpdate({ delta, x, y }) {
    if (!delta || delta <= 0 || x === null || !_gameArea) return;
    const el       = document.createElement('div');
    el.className   = 'score-delta';
    el.textContent = `+${delta}`;
    el.style.left  = `${_pctToPx(x)}px`;
    el.style.top   = `${Math.max(10, y - 12)}px`;
    _gameArea.appendChild(el);
    el.addEventListener('animationend', () => el.remove(), { once: true });
    setTimeout(() => { el.parentNode && el.remove(); }, 1000);
  }

  // ── Helpers ───────────────────────────────────────────────────────
  function _shakeGameArea() {
    if (!_gameArea) return;
    _gameArea.classList.remove('shake');
    void _gameArea.offsetWidth;  // force reflow to restart animation
    _gameArea.classList.add('shake');
    _gameArea.addEventListener('animationend', () => _gameArea.classList.remove('shake'), { once: true });
  }

  function _spawnParticles(x, y, color) {
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const dist  = 28 + Math.random() * 28;
      const dx    = Math.cos(angle) * dist;
      const dy    = Math.sin(angle) * dist;
      const p     = document.createElement('div');
      p.className = 'particle';
      p.style.cssText = `background:${color};left:${x - 3}px;top:${y - 3}px`;
      p.style.setProperty('--dx', `${dx}px`);
      p.style.setProperty('--dy', `${dy}px`);
      _gameArea.appendChild(p);
      p.addEventListener('animationend', () => p.remove(), { once: true });
      setTimeout(() => { p.parentNode && p.remove(); }, 700);
    }
  }

  function _pctToPx(xPct) {
    return (_gameArea ? _gameArea.clientWidth : 400) * (xPct / 100);
  }

  function _colorForWord({ type, isPowerUp, puType }) {
    if (isPowerUp && puType) {
      return { SLOW_TIME: '#a855f7', SHIELD: '#60a5fa', DOUBLE_POINTS: '#fbbf24', CLEAR_SCREEN: '#f87171' }[puType] || '#fff';
    }
    return { NORMAL: '#d0c8ff', BONUS: '#00ff88', GOLDEN: '#ffd700', FAST: '#00f5ff' }[type] || '#fff';
  }

  return { init };
})();
