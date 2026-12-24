// The game screen. What can be done comes from getLegalActions alone: cards
// with something to do glow, and tapping any card opens it (CardDialog).

import { useMemo, useState } from 'react';
import type { JSX, ReactNode } from 'react';
import { Dialog } from '../../../shared/ui/Dialog';
import type { TableProps } from '../../../shared/ui/gameUi';
import { getLegalActions } from '../engine/actions';
import { GOAL, LAST_ROUND, cardOf } from '../engine/data';
import {
  costFor, inPlay, isPacking, isUncovered, pointsFrom, pointsOf, purseWorth, ranking, stormLoss, winners,
} from '../engine/queries';
import type { Action, GameState, LogEntry } from '../engine/types';
import type { Moonwrack } from '../rules';
import { ArtDefs, CardArt } from './art/CardArt';
import { Icon } from './art/Icon';
import { colorOf } from './art/palette';
import { CardDialog } from './CardDialog';
import { CardTile } from './CardTile';
import { Effects, Pips } from './Effects';
import { Log, LogLine } from './Log';
import { Pack } from './Pack';
import { PlayersBar, PurseRow, nameOf } from './Players';
import { useWide } from './useWide';

type Modal = { kind: 'menu' | 'retire' } | { kind: 'player'; player: number } | { kind: 'card'; id: string };
type Tab = 'shore' | 'mine' | 'log';

const cardIn = (a: Action): string | null => ('card' in a ? a.card : 'lantern' in a ? a.lantern : null);

export function Game({ store, online, onMenu, onExit, onShowRules }: TableProps<Moonwrack>): JSX.Element {
  const state = store.state as GameState;
  const human = store.humanSeat;
  const over = state.phase === 'over';
  const myMove = state.chooser === human && !over;
  const wide = useWide();
  const legal = useMemo(() => (myMove ? getLegalActions(state) : []), [state, myMove]);
  const [modals, setModals] = useState<Modal[]>([]);
  const [tab, setTab] = useState<Tab>('shore');
  const me = state.players[human];
  const modal = modals.at(-1);

  const open = (next: Modal): void => setModals((all) => [...all, next]);
  const close = (): void => setModals((all) => all.slice(0, -1));
  const openCard = (id: string): void => open({ kind: 'card', id });
  const act = (action: Action): void => {
    setModals([]);
    store.dispatch(action);
  };

  // Scrapping and retiring are always possible, so they make nothing glow.
  const glows: Action['type'][] = ['play', 'claim', 'use', 'lantern', 'shelter', 'overboard'];
  const ready = new Set(
    legal.filter((a) => glows.includes(a.type)).map(cardIn),
  );

  const seat = online?.seats[state.chooser];
  const stalled = !over && seat !== undefined && !seat.online && !seat.standIn;
  const waitingFor = nameOf(state, state.chooser);
  const news = useNews(store.uiLog, human);

  const table = (i: number): JSX.Element => {
    const p = state.players[i];
    if (!p) return <></>;
    return (
      <div className="tiles">
        {inPlay(p).map((id) => (
          <CardTile
            key={id}
            id={id}
            points={pointsFrom(state, p, id)}
            lamps={state.lamps[id] ?? 0}
            stowed={state.stowed[id]}
            tired={state.tired.includes(id)}
            ready={i === human && ready.has(id)}
            onOpen={openCard}
          />
        ))}
      </div>
    );
  };

  const forSale = (id: string): JSX.Element => {
    const card = cardOf(id);
    const uncovered = isUncovered(state, id);
    return (
      <CardTile
        key={id}
        id={id}
        cost={me ? costFor(me, card) : card.cost}
        points={card.points ?? 0}
        ready={ready.has(id)}
        note={uncovered ? undefined : `Hour ${card.depth ?? 0}`}
        onOpen={openCard}
      />
    );
  };

  const lanterns = (
    <Row title="Lanterns on the jetty" hint="Take one when you retire">
      {state.jetty.map((id) => (
        <CardTile key={id} id={id} points={cardOf(id).points ?? 0} ready={ready.has(id)} onOpen={openCard} />
      ))}
    </Row>
  );
  const shore = (
    <>
      {state.phase === 'lantern' && lanterns}
      <Row title="The drowned city" hint={state.shore.every((id) => isUncovered(state, id)) ? '' : 'The tide will uncover more'}>
        {state.shore.map(forSale)}
        {state.shore.length === 0 && <p className="muted">Every landmark is taken.</p>}
      </Row>
      <Row title="Figureheads" hint="Bought with pearls">
        {state.figureheads.map(forSale)}
      </Row>
      {state.phase !== 'lantern' && lanterns}
    </>
  );
  const mine = me && me.wrecker && (
    <section className="row-of my-table">
      <header>
        <h3>Your table</h3>
        <span className="muted">
          {me.satchel.length} in your satchel, {me.scrap.length} scrapped
        </span>
      </header>
      {table(human)}
    </section>
  );
  const log = <Log entries={store.uiLog} state={state} />;

  const menu = modal?.kind === 'menu' && (
    <Dialog title={online ? 'Menu' : 'Paused'} onClose={close}>
      <button className="big primary" onClick={close}>
        <b>Back to the game</b>
      </button>
      <button className="big" onClick={() => store.setSpeed(store.speed === 'fast' ? 'normal' : 'fast')}>
        <b>Bots play {store.speed === 'fast' ? 'fast' : 'at normal speed'}</b>
        <span>Tap to switch to {store.speed === 'fast' ? 'normal speed' : 'fast'}</span>
      </button>
      {online ? (
        <>
          {human < 0 && (
            <button className="big" onClick={online.takeSeat}>
              <b>Take a seat</b>
              <span>Play for someone who is away</span>
            </button>
          )}
          <button className="big" onClick={online.invite}>
            <b>Share the link</b>
            <span>To come back from another device, or to watch</span>
          </button>
          <button className="big" onClick={onMenu}>
            <b>Leave the table</b>
            <span>Your seat stays yours; the start screen brings you back</span>
          </button>
        </>
      ) : (
        <>
          <button className="big" onClick={onMenu}>
            <b>Save and leave</b>
          </button>
          <button className="big warn" onClick={onExit}>
            <b>Abandon this game</b>
            <span>It cannot be resumed</span>
          </button>
        </>
      )}
    </Dialog>
  );

  const prompt = ((): JSX.Element => {
    if (over) {
      return (
        <Result state={state}>
          {online && human >= 0 && (
            <button className="primary" data-testid="play-again" onClick={online.again}>
              Play again together
            </button>
          )}
          <button className={online ? '' : 'primary'} onClick={onExit}>
            {online ? 'Leave' : 'New game'}
          </button>
        </Result>
      );
    }
    if (!myMove) {
      return (
        <div className="prompt" data-testid="waiting">
          <div>
            <h2>
              {waitingFor} {stalled ? 'is away' : isPacking(state) ? 'is packing…' : state.storm ? 'faces a storm…' : 'is playing…'}
            </h2>
            <News entries={store.uiLog.slice(-1)} state={state} />
          </div>
          {stalled && human >= 0 && (
            <button data-testid="stand-in" onClick={() => online?.standIn(state.chooser)}>
              Let a bot play until {waitingFor} is back
            </button>
          )}
        </div>
      );
    }
    if (state.phase === 'lantern') {
      return (
        <div className="prompt" data-testid="prompt">
          <div>
            <h2>Take your first lantern</h2>
            <p className="muted">It works for one hour, then you swap it.</p>
          </div>
        </div>
      );
    }
    if (state.storm && me) {
      return (
        <div className="prompt" data-testid="prompt">
          <div>
            <h2>A storm of {state.storm.strength} from {nameOf(state, state.storm.from)}</h2>
            <p className="muted">
              Take it, or tap a glowing card: a shelter to hide in, or a curio to throw overboard.
            </p>
          </div>
          <button className="primary do" onClick={() => act({ type: 'brace' })} data-testid="brace">
            Take it: lose <Pips of={stormLoss(me.purse, state.storm.strength)} />
          </button>
        </div>
      );
    }
    return (
      <div className="prompt" data-testid="prompt">
        <div>
          <h2>Your turn: do one thing</h2>
          <News entries={news} state={state} />
        </div>
        <button className={ready.size === 0 ? 'primary' : ''} onClick={() => open({ kind: 'retire' })} data-testid="retire">
          Retire
        </button>
      </div>
    );
  })();

  return (
    <div className="game">
      <ArtDefs />
      <header className="topbar">
        <button className="ghost" onClick={() => open({ kind: 'menu' })}>
          Menu
        </button>
        <Hours round={state.round} />
        <button className="ghost" onClick={onShowRules}>
          Rules
        </button>
      </header>

      <PlayersBar state={state} human={human} seats={online?.seats} onOpen={(player) => open({ kind: 'player', player })} />

      {online && !online.connected && (
        <p className="connection" role="status" data-testid="reconnecting">
          Connection lost. Reconnecting…
        </p>
      )}

      {me && !me.wrecker ? (
        <Pack key={me.hand.length} player={me} legal={legal} waiting={myMove ? null : prompt} onAct={act} />
      ) : (
        <>
          <main className="stage" data-testid="board">
            {(wide || tab === 'shore') && <div className="column">{shore}</div>}
            {(wide || tab === 'mine') && mine && <div className="column">{mine}</div>}
            {!wide && tab === 'log' && log}
          </main>
          {!wide && (
            <nav className="tabs" aria-label="View">
              {(
                [
                  ['shore', 'shore', 'City', [...state.shore, ...state.figureheads]],
                  ['mine', 'hand', 'Table', me ? inPlay(me) : []],
                  ['log', 'log', 'Log', []],
                ] as const
              ).map(([id, icon, label, cards]) => {
                const count = cards.filter((card) => ready.has(card)).length;
                return (
                  <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)} data-testid={`tab-${id}`}>
                    <Icon id={icon} /> {label}
                    {count > 0 && <span className="count">{count}</span>}
                  </button>
                );
              })}
            </nav>
          )}
          <footer className="controls">
            {prompt}
            {me && !over && me.wrecker && (
              <div className="holding">
                <PurseRow purse={me.purse} />
                <div className="hand" data-testid="hand">
                  {me.hand.map((id) => (
                    <CardTile
                      key={id}
                      id={id}
                      cost={costFor(me, cardOf(id))}
                      points={cardOf(id).points ?? 0}
                      ready={ready.has(id)}
                      onOpen={openCard}
                    />
                  ))}
                  {me.hand.length === 0 && <p className="muted">No curios in hand. You draw one when you retire.</p>}
                </div>
              </div>
            )}
          </footer>
        </>
      )}

      {wide && (
        <aside className="side">
          <h3>What happened</h3>
          {log}
        </aside>
      )}

      {menu}
      {modal?.kind === 'card' && (
        <CardDialog key={modal.id} id={modal.id} state={state} human={human} legal={legal} onAct={act} onClose={close} />
      )}
      {modal?.kind === 'retire' && (
        <Dialog title="Retire with which lantern?" onClose={close}>
          <p className="muted">
            You are done for hour {state.round}, storms miss you, and you draw a curio.
            {state.nextLead === null && ' You are the first to retire: that is worth a point until the next hour, which you begin.'}
          </p>
          <div className="lantern-list">
            {legal.map(
              (a) =>
                a.type === 'retire' && (
                  <button key={a.lantern} className="lantern-pick do" onClick={() => act(a)} data-testid={`retire-${a.lantern}`}>
                    <LanternChoice id={a.lantern} />
                  </button>
                ),
            )}
          </div>
          <button className="big ghost" onClick={close}>
            Not yet
          </button>
        </Dialog>
      )}
      {modal?.kind === 'player' && (
        <Dialog title={nameOf(state, modal.player)} onClose={close}>
          <PlayerSheet state={state} player={modal.player} own={modal.player === human}>
            {!isPacking(state) && table(modal.player)}
          </PlayerSheet>
          <button className="big" onClick={close}>
            Close
          </button>
        </Dialog>
      )}
    </div>
  );
}

function Row({ title, hint, children }: { title: string; hint: string; children: ReactNode }): JSX.Element {
  return (
    <section className="row-of">
      <header>
        <h3>{title}</h3>
        <span className="muted">{hint}</span>
      </header>
      <div className="tiles">{children}</div>
    </section>
  );
}

function Hours({ round }: { round: number }): JSX.Element {
  return (
    <div className="hours">
      <strong>{round === 0 ? 'Low tide' : round === LAST_ROUND ? 'Last hour' : `Hour ${round}`}</strong>
      <span className="hour-dots" role="img" aria-label={`Hour ${round} of ${LAST_ROUND}`}>
        {Array.from({ length: LAST_ROUND }, (_, i) => (
          <i key={i} className={i + 1 < round ? 'past' : i + 1 === round ? 'now' : ''} />
        ))}
      </span>
    </div>
  );
}

function LanternChoice({ id }: { id: string }): JSX.Element {
  const card = cardOf(id);
  return (
    <>
      <CardArt id={id} />
      <span>
        <b>{card.name}</b>
        {card.points && <span className="gold"> {card.points} point</span>}
        <Effects card={card} />
      </span>
    </>
  );
}

function PlayerSheet({
  state,
  player,
  own,
  children,
}: {
  state: GameState;
  player: number;
  own: boolean;
  children: ReactNode;
}): JSX.Element {
  const p = state.players[player];
  if (!p) return <></>;
  return (
    <>
      <PurseRow purse={p.purse} />
      <p className="muted">
        {pointsOf(state, player)} of {GOAL} points, {p.hand.length} curios in hand, {p.satchel.length} in the satchel
        {p.retired ? '. Retired for this hour.' : '.'}
      </p>
      {own && p.satchel.length > 0 && !isPacking(state) && (
        <p>
          <b>Still in your satchel:</b> {p.satchel.map((id) => cardOf(id).name).sort().join(', ')}
        </p>
      )}
      {children}
    </>
  );
}

/** What the others did since this player last acted; a storm that hit them first. */
function useNews(log: LogEntry[], human: number): LogEntry[] {
  return useMemo(() => {
    const isHit = (entry: LogEntry): boolean => entry.player === human && entry.text.endsWith('to the storm');
    const since = log.map((entry) => !isHit(entry) && entry.player === human).lastIndexOf(true) + 1;
    const recent = log.slice(since).filter((entry) => entry.player !== null);
    const storms = recent.filter(isHit);
    return (storms.length > 0 ? storms : recent).slice(-1);
  }, [log, human]);
}

function News({ entries, state }: { entries: LogEntry[]; state: GameState }): JSX.Element | null {
  if (entries.length === 0) return null;
  return (
    <p className="news">
      {entries.map((entry, i) => (
        <span key={i}>
          <LogLine entry={entry} state={state} />
        </span>
      ))}
    </p>
  );
}

function Result({ state, children }: { state: GameState; children: ReactNode }): JSX.Element {
  const best = winners(state);
  const names = best.map((i) => nameOf(state, i));
  const verb = best.length > 1 || names[0] === 'You' ? 'win' : 'wins';
  return (
    <div className="over" data-testid="game-over">
      <h2>
        {names.join(' and ')} {verb}
      </h2>
      <table>
        <thead>
          <tr>
            <th scope="col">Wrecker</th>
            <th scope="col">Points</th>
            <th scope="col">Essences</th>
          </tr>
        </thead>
        <tbody>
          {ranking(state).map((i) => {
            const p = state.players[i];
            return (
              <tr key={i}>
                <th scope="row" style={{ color: colorOf(i) }}>{nameOf(state, i)}</th>
                <td>{pointsOf(state, i)}</td>
                <td>{p ? purseWorth(p) : 0}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="steps">{children}</div>
    </div>
  );
}
