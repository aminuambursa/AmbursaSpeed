// AmbursaSpeed — Bootstrap
// type="module" scripts are deferred by default, so the DOM is ready by the time this runs.
// Initialize all modules in dependency order. UIManager last (kicks off loading screen).

import { DifficultyManager }   from './modules/DifficultyManager.js';
import { ComboTracker }        from './modules/ComboTracker.js';
import { PowerUpManager }      from './modules/PowerUpManager.js';
import { ScoreManager }        from './modules/ScoreManager.js';
import { GameEngine }          from './modules/GameEngine.js';
import { WordManager }         from './modules/WordManager.js';
import { FallingWordRenderer } from './modules/FallingWordRenderer.js';
import { AnimationManager }    from './modules/AnimationManager.js';
import { InputHandler }        from './modules/InputHandler.js';
import { SoundManager }        from './modules/SoundManager.js';
import { UIManager }           from './modules/UIManager.js';

// Pure logic — no DOM access
DifficultyManager.init();
ComboTracker.init();
PowerUpManager.init();
ScoreManager.init();
GameEngine.init();
WordManager.init();

// DOM-dependent — safe because ES modules are deferred (DOM is parsed before this runs)
FallingWordRenderer.init();
AnimationManager.init();
InputHandler.init();
SoundManager.init();
UIManager.init();   // starts the 5-second loading screen
