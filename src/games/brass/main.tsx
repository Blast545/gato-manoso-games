import 'gato-manoso-template/ui/base.css';
import './ui/app.css';
import { GameApp } from 'gato-manoso-template/ui/GameApp';
import { startApp } from 'gato-manoso-template/ui/startApp';
import { info } from './info';
import { rules } from './rules';
import { Game } from './ui/Game';
import { NewGame } from './ui/NewGame';
import { Rules } from './ui/Rules';
import { SeatsPreview, StartFrame } from './ui/StartFrame';

startApp(
  <GameApp
    game={{
      info,
      rules,
      Frame: StartFrame,
      Start: NewGame,
      SeatsPreview,
      Table: Game,
      RulesBook: Rules,
    }}
  />,
);
