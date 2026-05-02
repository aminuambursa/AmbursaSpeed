import { EventBus }      from './EventBus.js';
import { GAME_CONFIG }   from '../config/game.config.js';
import { ScoreManager }  from './ScoreManager.js';
import { ComboTracker }  from './ComboTracker.js';
import { Storage }       from './Storage.js';

export const UIManager = (() => {
  let _selectedDiff    = 'medium';
  let _hiscoreTab      = 'easy';
  let _lastDifficulty  = 'medium';
  let _pendingHiRank   = null;   // set by highscore:new before game-over screen appears

  const _els = {};

  function init() {
    _cacheEls();
    _bindButtons();
    _syncDifficulty();
    _runLoadingScreen();
    _buildMenuBgWords();

    EventBus.on('game:start',          _onGameStart);
    EventBus.on('game:over',           _onGameOver);
    EventBus.on('game:pause',          () => _showModal('modal-pause'));
    EventBus.on('game:resume',         () => _hideModal('modal-pause'));
    EventBus.on('game:quit',           () => { _hideModal('modal-pause'); _showScreen('menu'); });
    EventBus.on('score:update',        ({ score }) => _updateScore(score));
    EventBus.on('lives:update',        ({ lives }) => _updateLives(lives));
    EventBus.on('combo:update',        _onComboUpdate);
    EventBus.on('powerup:activate',    ({ type }) => _addPowerUpPill(type));
    EventBus.on('powerup:expire',      ({ type }) => _removePowerUpPill(type));
    EventBus.on('powerup:shield-used', () => _removePowerUpPill('SHIELD'));
    EventBus.on('highscore:new',       ({ rank }) => { _pendingHiRank = rank; });
    EventBus.on('input:changed',       ({ buffer }) => {
      if (_els.inputBuffer) _els.inputBuffer.textContent = buffer;
    });
  }

  // ── DOM cache ─────────────────────────────────────────────────────
  function _cacheEls() {
    const ids = {
      loadingBar:     'loading-bar',
      loadingTip:     'loading-tip',
      hudScore:       'hud-score',
      hudCombo:       'hud-combo',
      hudLives:       'hud-lives',
      hudPowerups:    'hud-powerups',
      inputBuffer:    'input-buffer',
      gameoverScore:  'gameover-score',
      gameoverBadge:  'gameover-hiscore-badge',
      gameoverRank:   'gameover-rank',
      statWords:      'stat-words',
      statCombo:      'stat-combo',
      statAccuracy:   'stat-accuracy',
      hiscoreList:    'hiscore-list',
    };
    Object.entries(ids).forEach(([k, id]) => { _els[k] = document.getElementById(id); });
  }

  // ── Button wiring ─────────────────────────────────────────────────
  function _bindButtons() {
    document.querySelectorAll('.btn-diff').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.btn-diff').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        _selectedDiff = btn.dataset.diff;
        Storage.set(GAME_CONFIG.STORAGE.SETTINGS, { difficulty: _selectedDiff });
      });
    });

    _click('btn-start',           () => { _lastDifficulty = _selectedDiff; EventBus.emit('input:start-game', { difficulty: _selectedDiff }); });
    _click('btn-how-to-play',     () => _showModal('modal-howtoplay'));
    _click('btn-howtoplay-close', () => _hideModal('modal-howtoplay'));
    _click('btn-hiscores',        () => { _renderHiscores(_hiscoreTab); _showScreen('hiscores'); });
    _click('btn-pause',           () => EventBus.emit('input:pause', {}));
    _click('btn-resume',          () => EventBus.emit('input:resume', {}));
    _click('btn-quit-to-menu',    () => EventBus.emit('input:quit', {}));
    _click('btn-play-again',      () => EventBus.emit('input:start-game', { difficulty: _lastDifficulty }));
    _click('btn-go-menu',         () => _showScreen('menu'));
    _click('btn-go-hiscores',     () => { _renderHiscores(_hiscoreTab); _showScreen('hiscores'); });
    _click('btn-back-to-menu',    () => _showScreen('menu'));
    _click('btn-clear-scores',    () => { ScoreManager.clearHighScores(); _renderHiscores(_hiscoreTab); });

    document.querySelectorAll('.hiscore-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.hiscore-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        _hiscoreTab = tab.dataset.tab;
        _renderHiscores(_hiscoreTab);
      });
    });
  }

  function _click(id, fn) {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', fn);
  }

  // ── Sync difficulty to saved pref ─────────────────────────────────
  function _syncDifficulty() {
    const saved = Storage.get(GAME_CONFIG.STORAGE.SETTINGS, {});
    if (saved.difficulty) {
      _selectedDiff = saved.difficulty;
      document.querySelectorAll('.btn-diff').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.diff === _selectedDiff);
      });
    }
  }

  // ── 5-second loading screen ───────────────────────────────────────
  function _runLoadingScreen() {
    const duration = GAME_CONFIG.LOADING.DURATION;
    const bar      = _els.loadingBar;
    const tipEl    = _els.loadingTip;
    const tips     = GAME_CONFIG.LOADING_TIPS;
    let   tipIdx   = 0;
    let   startTs  = null;

    if (tipEl) {
      tipEl.textContent = tips[0];
      const iv = setInterval(() => {
        tipEl.style.opacity = '0';
        setTimeout(() => {
          tipIdx = (tipIdx + 1) % tips.length;
          tipEl.textContent  = tips[tipIdx];
          tipEl.style.opacity = '1';
        }, 300);
      }, 1400);
      setTimeout(() => clearInterval(iv), duration);
    }

    function tick(ts) {
      if (!startTs) startTs = ts;
      const pct = Math.min((ts - startTs) / duration * 100, 100);
      if (bar) bar.style.width = pct + '%';
      if (pct < 100) {
        requestAnimationFrame(tick);
      } else {
        setTimeout(() => _showScreen('menu'), 120);
      }
    }
    requestAnimationFrame(tick);
  }

  // ── Screen / modal helpers ────────────────────────────────────────
  function _showScreen(name) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    const t = document.getElementById(`screen-${name}`);
    if (t) t.classList.add('active');
  }

  function _showModal(id) { document.getElementById(id)?.classList.remove('hidden'); }
  function _hideModal(id) { document.getElementById(id)?.classList.add('hidden'); }

  // ── Game lifecycle handlers ───────────────────────────────────────
  function _onGameStart({ lives }) {
    _pendingHiRank = null;
    _showScreen('game');
    _hideModal('modal-pause');
    _updateScore(0);
    _updateLives(lives);
    if (_els.hudCombo)    _els.hudCombo.textContent    = '×1';
    if (_els.hudPowerups) _els.hudPowerups.innerHTML   = '';
    if (_els.inputBuffer) _els.inputBuffer.textContent = '';
  }

  function _onGameOver() {
    // Wait a beat so the last animation plays before switching screens
    setTimeout(() => {
      _showScreen('gameover');

      if (_els.gameoverScore) _els.gameoverScore.textContent = ScoreManager.getScore().toLocaleString();
      if (_els.statWords)     _els.statWords.textContent     = ScoreManager.getWordsTyped();
      if (_els.statAccuracy)  _els.statAccuracy.textContent  = ScoreManager.getAccuracy() + '%';
      if (_els.statCombo)     _els.statCombo.textContent     = '×' + ComboTracker.getBestStreak();

      // Show high-score badge if earned (set by highscore:new event handler above)
      if (_els.gameoverBadge) {
        if (_pendingHiRank !== null) {
          _els.gameoverBadge.style.display = 'flex';
          if (_els.gameoverRank) _els.gameoverRank.textContent = _pendingHiRank;
        } else {
          _els.gameoverBadge.style.display = 'none';
        }
      }
    }, 600);
  }

  // ── HUD updaters ──────────────────────────────────────────────────
  function _updateScore(score) {
    if (_els.hudScore) _els.hudScore.textContent = score.toLocaleString();
  }

  function _updateLives(lives) {
    if (!_els.hudLives) return;
    const max = GAME_CONFIG.LIVES.initial;
    _els.hudLives.innerHTML = '';
    for (let i = 0; i < max; i++) {
      const s = document.createElement('span');
      s.className   = 'life-icon' + (i >= lives ? ' lost' : '');
      s.textContent = i < lives ? '♥' : '♡';
      _els.hudLives.appendChild(s);
    }
  }

  function _onComboUpdate({ multiplier, streak }) {
    if (!_els.hudCombo) return;
    _els.hudCombo.textContent = streak > 1 ? `×${multiplier} (${streak})` : '×1';
    _els.hudCombo.classList.remove('combo-beat');
    void _els.hudCombo.offsetWidth;
    _els.hudCombo.classList.add('combo-beat');
  }

  function _addPowerUpPill(puType) {
    if (!_els.hudPowerups) return;
    if (puType === 'CLEAR_SCREEN') return;  // instant effect — banner only, no persistent pill
    _removePowerUpPill(puType);
    const cfg = GAME_CONFIG.POWERUPS[puType];
    if (!cfg) return;
    const pill = document.createElement('span');
    pill.className       = `pu-pill ${cfg.cssClass}`;
    pill.dataset.putype  = puType;
    pill.textContent     = `${cfg.icon} ${cfg.label.replace(/!$/, '').trim()}`;
    _els.hudPowerups.appendChild(pill);
  }

  function _removePowerUpPill(puType) {
    _els.hudPowerups?.querySelector(`[data-putype="${puType}"]`)?.remove();
  }

  // ── High Scores ───────────────────────────────────────────────────
  function _renderHiscores(diff) {
    if (!_els.hiscoreList) return;
    const scores = ScoreManager.getHighScores(diff);
    _els.hiscoreList.innerHTML = '';

    if (scores.length === 0) {
      _els.hiscoreList.innerHTML = `<li class="hiscore-empty">No scores yet — start playing!</li>`;
      return;
    }
    scores.forEach((entry, i) => {
      const rank   = i + 1;
      const li     = document.createElement('li');
      li.className = 'hiscore-item';
      li.innerHTML = `
        <span class="hiscore-rank${rank <= 3 ? ' rank-' + rank : ''}">#${rank}</span>
        <span class="hiscore-score">${Number(entry.score).toLocaleString()}</span>
        <span class="hiscore-date">${new Date(entry.date).toLocaleDateString()}</span>`;
      _els.hiscoreList.appendChild(li);
    });
  }

  // ── Decorative menu background ────────────────────────────────────
  function _buildMenuBgWords() {
    const container = document.getElementById('menu-bg-words');
    if (!container) return;
    const words = ['type','speed','fast','word','combo','score','neon','arcade',
                   'retro','play','boost','nova','safe','slow','drift','surge',
                   'keys','streak','rapid','glitch'];
    words.forEach((w, i) => {
      const el       = document.createElement('span');
      el.className   = 'menu-bg-word';
      el.textContent = w;
      el.style.left                 = `${4 + (i / words.length) * 90}%`;
      el.style.animationDuration    = `${6 + Math.random() * 9}s`;
      el.style.animationDelay       = `${-Math.random() * 12}s`;
      el.style.fontSize             = `${0.65 + Math.random() * 0.55}rem`;
      container.appendChild(el);
    });
  }

  return { init };
})();
