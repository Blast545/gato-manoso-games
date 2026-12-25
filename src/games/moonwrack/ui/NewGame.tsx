import type { JSX } from 'react';
import { GameIconsCredit, StartMenu } from 'gato-manoso-template/ui/StartMenu';
import type { StartProps } from 'gato-manoso-template/ui/gameUi';
import { BOT_NAMES } from '../bots/names';
import { info } from '../info';
import { SeatsPreview, StartFrame } from './StartFrame';

export function NewGame(props: StartProps): JSX.Element {
  return (
    <StartMenu
      {...props}
      game={info.id}
      botNames={BOT_NAMES}
      botCounts={[1, 2, 3]}
      defaultBots={2}
      Frame={StartFrame}
      SeatsPreview={SeatsPreview}
      credits={<GameIconsCredit />}
    />
  );
}
