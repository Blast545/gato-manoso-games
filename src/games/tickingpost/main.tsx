import '../../shared/ui/base.css';
import './ui/app.css';
import { GameApp } from '../../shared/ui/GameApp';
import { startApp } from '../../shared/ui/startApp';
import { rules } from './rules';
import { Game } from './ui/Game';
import { NewGame } from './ui/NewGame';
import { Rules } from './ui/Rules';
import { SeatsPreview, StartFrame } from './ui/StartFrame';

startApp(
  <GameApp
    game={{
      id: 'tickingpost',
      rules,
      Frame: StartFrame,
      Start: NewGame,
      SeatsPreview,
      Table: Game,
      RulesBook: Rules,
    }}
  />,
);
