import type { JSX } from 'react';
import { StartMenu } from 'gato-manoso-template/ui/StartMenu';
import type { StartProps } from 'gato-manoso-template/ui/gameUi';
import { BOT_NAMES } from '../bots/names';
import type { GameConfig } from '../engine/types';
import { info } from '../info';
import { SeatsPreview, StartFrame } from './StartFrame';

export function NewGame(props: StartProps): JSX.Element {
  const start: StartProps['onStart'] = (table) => {
    const config: GameConfig = { ...table, pieces: 'triangles' };
    props.onStart(config);
  };
  return (
    <StartMenu
      {...props}
      onStart={start}
      game={info.id}
      botNames={BOT_NAMES}
      botCounts={[0, 1, 2, 3]}
      defaultBots={1}
      Frame={StartFrame}
      SeatsPreview={SeatsPreview}
    />
  );
}
