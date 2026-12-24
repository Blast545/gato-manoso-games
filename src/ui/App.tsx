import { useEffect, useState } from 'react';
import type { JSX } from 'react';
import type { GameConfig } from '../engine/types';
import { readCode } from '../online/protocol';
import { Game } from './Game';
import { NewGame } from './NewGame';
import { OnlineRoom } from './online/OnlineRoom';
import { Rules } from './Rules';
import { clearSave, loadSave, useGame } from './useGame';

/** An online game has its own address, `/?room=CODE`: the link friends get. */
const roomInAddress = (): string | null =>
  readCode(new URLSearchParams(window.location.search).get('room'));

export function App(): JSX.Element {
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
    window.history.pushState(null, '', code ? `/?room=${code}` : '/');
    setJoinAs(name);
    setCameFromRoom(true);
    setRoom(code);
  };

  return (
    <>
      {room ? (
        <OnlineRoom
          key={room}
          code={room}
          joinAs={joinAs}
          onLeave={() => openRoom(null, null)}
          onShowRules={() => setShowRules(true)}
        />
      ) : (
        <SoloGame
          startAtMenu={cameFromRoom}
          onOpenRoom={openRoom}
          onShowRules={() => setShowRules(true)}
        />
      )}
      {showRules && <Rules onClose={() => setShowRules(false)} />}
    </>
  );
}

function SoloGame({
  startAtMenu,
  onOpenRoom,
  onShowRules,
}: {
  startAtMenu: boolean;
  onOpenRoom: (code: string, joinAs: string | null) => void;
  onShowRules: () => void;
}): JSX.Element {
  const [initialSave] = useState(() => loadSave());
  const store = useGame(initialSave);
  const [screen, setScreen] = useState<'menu' | 'game'>(
    store.state && !startAtMenu ? 'game' : 'menu',
  );

  const start = (config: GameConfig): void => {
    store.startGame(config);
    setScreen('game');
  };

  const exit = (): void => {
    clearSave();
    store.resign();
    setScreen('menu');
  };

  return screen === 'game' && store.state ? (
    <Game store={store} onMenu={() => setScreen('menu')} onExit={exit} onShowRules={onShowRules} />
  ) : (
    <NewGame
      onStart={start}
      canResume={store.state !== null}
      onResume={() => setScreen('game')}
      onOpenRoom={onOpenRoom}
    />
  );
}
