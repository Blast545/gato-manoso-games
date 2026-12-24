// One game's page: its start screen, the solo game on this device, and its
// online rooms.

import { useEffect, useState } from 'react';
import type { JSX } from 'react';
import { GAMES, gamePath } from '../catalog';
import { readCode } from '../online/protocol';
import type { GameTypes, TableConfig } from '../rules';
import type { GameUi, StartProps } from './gameUi';
import { OnlineRoom } from './online/OnlineRoom';
import { useSoloGame } from './useSoloGame';

/** An online game has its own address, `?room=CODE`: the link friends get. */
const roomInAddress = (): string | null =>
  readCode(new URLSearchParams(window.location.search).get('room'));

export function GameApp<G extends GameTypes>({ game }: { game: GameUi<G> }): JSX.Element {
  const [room, setRoom] = useState(roomInAddress);
  const [joinAs, setJoinAs] = useState<string | null>(null);
  // Leaving an online game leads to the start screen, not into a saved solo game.
  const [cameFromRoom, setCameFromRoom] = useState(room !== null);
  const [showRules, setShowRules] = useState(false);

  useEffect(() => {
    const onPopState = (): void => {
      setJoinAs(null);
      setCameFromRoom(true);
      setRoom(roomInAddress());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const openRoom = (code: string | null, name: string | null): void => {
    window.history.pushState(null, '', gamePath(game.id, code));
    setJoinAs(name);
    setCameFromRoom(true);
    setRoom(code);
  };

  return (
    <>
      {room ? (
        <OnlineRoom
          key={room}
          game={game}
          code={room}
          joinAs={joinAs}
          onLeave={() => openRoom(null, null)}
          onShowRules={() => setShowRules(true)}
        />
      ) : (
        <SoloGame
          game={game}
          startAtMenu={cameFromRoom}
          onOpenRoom={openRoom}
          onShowRules={() => setShowRules(true)}
        />
      )}
      {showRules && <game.RulesBook onClose={() => setShowRules(false)} />}
    </>
  );
}

function SoloGame<G extends GameTypes>({
  game,
  startAtMenu,
  onOpenRoom,
  onShowRules,
}: {
  game: GameUi<G>;
  startAtMenu: boolean;
  onOpenRoom: StartProps['onOpenRoom'];
  onShowRules: () => void;
}): JSX.Element {
  const store = useSoloGame(game.rules, GAMES[game.id]);
  const [screen, setScreen] = useState<'menu' | 'game'>(
    store.state && !startAtMenu ? 'game' : 'menu',
  );

  const start = (config: TableConfig): void => {
    store.startGame(config);
    setScreen('game');
  };

  const exit = (): void => {
    store.resign();
    setScreen('menu');
  };

  return screen === 'game' && store.state ? (
    <game.Table
      store={store}
      onMenu={() => setScreen('menu')}
      onExit={exit}
      onShowRules={onShowRules}
    />
  ) : (
    <game.Start
      onStart={start}
      canResume={store.state !== null}
      onResume={() => setScreen('game')}
      onOpenRoom={onOpenRoom}
    />
  );
}
