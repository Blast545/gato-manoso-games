import '../../shared/ui/base.css';
import './ui/app.css';
import { GAMES } from '../../shared/catalog';
import { GameApp } from '../../shared/ui/GameApp';
import { startApp } from '../../shared/ui/startApp';
import type { GameConfig } from './engine/types';
import { rules } from './rules';
import { Game } from './ui/Game';
import { NewGame } from './ui/NewGame';
import { Rules } from './ui/Rules';
import { SeatsPreview, StartFrame } from './ui/StartFrame';

// A game saved when land came in twos goes on with its old pieces. Later games
// say what they use, so a save that doesn't is one of those.
try {
  const { saveKey } = GAMES.sierra;
  const save = JSON.parse(localStorage.getItem(saveKey) ?? 'null') as { config?: GameConfig } | null;
  if (save?.config && save.config.pieces === undefined) {
    save.config.pieces = 2;
    localStorage.setItem(saveKey, JSON.stringify(save));
  }
} catch {
  // Unreadable: the solo store deals with it.
}

startApp(
  <GameApp
    game={{
      id: 'sierra',
      rules,
      Frame: StartFrame,
      Start: NewGame,
      SeatsPreview,
      Table: Game,
      RulesBook: Rules,
    }}
  />,
);
