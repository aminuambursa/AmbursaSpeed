export const GAME_CONFIG = {

  LOADING: { DURATION: 5000 },

  // Difficulty presets — speed in px/s, spawnInterval in ms
  DIFFICULTY: {
    easy:   { spawnInterval: 3000, maxWords: 4,  speedBase: 60,  speedVariance: 15 },
    medium: { spawnInterval: 1800, maxWords: 6,  speedBase: 100, speedVariance: 25 },
    hard:   { spawnInterval: 1100, maxWords: 9,  speedBase: 155, speedVariance: 40 },
  },

  // Automatic difficulty scaling every N ms
  SCALING: { interval: 30000, spawnReduction: 120, speedIncrease: 8, maxLevel: 8 },

  LIVES: { initial: 3 },

  // Weighted random word types (weights are relative, not percent)
  WORD_TYPES: {
    NORMAL: { weight: 55, scoreMultiplier: 1,   speedMult: 1,   cssClass: 'word-normal' },
    BONUS:  { weight: 20, scoreMultiplier: 2,   speedMult: 1,   cssClass: 'word-bonus'  },
    GOLDEN: { weight: 15, scoreMultiplier: 3,   speedMult: 1,   cssClass: 'word-golden' },
    FAST:   { weight: 10, scoreMultiplier: 1.5, speedMult: 2,   cssClass: 'word-fast'   },
  },

  // Power-up definitions — powerup words that fall and must be typed to activate
  POWERUPS: {
    SLOW_TIME:     { weight: 5, text: 'slow',  duration: 6000,  speedFactor: 0.3, cssClass: 'pu-slow',   icon: '⏱', label: 'SLOW TIME!' },
    SHIELD:        { weight: 5, text: 'safe',  duration: null,  uses: 1,          cssClass: 'pu-shield', icon: '🛡', label: 'SHIELD ON!'  },
    DOUBLE_POINTS: { weight: 4, text: 'boost', duration: 10000, multiplier: 2,    cssClass: 'pu-double', icon: '⚡', label: 'DOUBLE XP!'  },
    CLEAR_SCREEN:  { weight: 3, text: 'nova',  duration: null,  bonusPerWord: 5,  cssClass: 'pu-clear',  icon: '💥', label: 'NOVA CLEAR!'  },
  },

  // Combo multiplier tiers — streak must reach threshold to activate that tier
  COMBO: {
    thresholds:  [3,   6,   10,  20 ],
    multipliers: [1.5, 2.0, 3.0, 5.0],
  },

  SCORE: { basePointsPerChar: 10 },

  // Word spawn X range as percentage of game area width
  GAME_AREA: { minXPct: 3, maxXPct: 82 },

  STORAGE: {
    HISCORES: 'ambursa_hiscores_v1',
    SETTINGS: 'ambursa_settings_v1',
  },

  ANIM_DURATION: 300,

  LOADING_TIPS: [
    'Type any visible word to score points!',
    'Build combos for massive score multipliers.',
    'Golden words are worth 3x points — grab them!',
    'Type "slow" to slow all words down.',
    'Type "safe" to activate your shield.',
    'Type "boost" for double points!',
    'Type "nova" to clear the entire screen.',
    'Fast (cyan) words fall twice as quickly!',
    'Accuracy matters — combos reset on a miss.',
    'Dynamic difficulty increases every 30 seconds.',
  ],
};
