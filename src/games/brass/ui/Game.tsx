// The game screen: map, players, hand, command bar and log. What can be done
// comes from getLegalActions alone; a plan (plan.ts) collects the taps.

import { useEffect, useMemo, useRef, useState } from 'react';
import type { JSX } from 'react';
import { Dialog } from '../../../shared/ui/Dialog';
import type { TableProps } from '../../../shared/ui/gameUi';
import { buildOptions, getLegalActions, linkOptions } from '../engine/actions';
import { ROUNDS } from '../engine/data';
import type { CardId, Industry } from '../engine/data';
import { whyNot } from '../engine/explain';
import type { MainAction } from '../engine/explain';
import type { Place } from '../engine/map';
import type { Action, GameState } from '../engine/types';
import type { Brass } from '../rules';
import { Icon } from './art/Icon';
import { Board } from './Board';
import type { Recent, Targets } from './Board';
import { Hand } from './Cards';
import { ActionButtons, GameOver, IndustryChoice, Prompt, question } from './Controls';
import { Log, LogLine } from './Log';
import { Mat } from './Mat';
import { PlaceCard } from './PlaceCard';
import { fitting, follow, scoutWith } from './plan';
import type { Field, Plan } from './plan';
import { PlayersBar, nameOf } from './Players';
import { useWide } from './useWide';

type Modal = { kind: 'menu' } | { kind: 'player'; player: number } | { kind: 'place'; place: Place };

const NOTHING: Targets = { spaces: new Map(), routes: new Map(), merchants: new Map() };

export function Game({ store, online, onMenu, onExit, onShowRules }: TableProps<Brass>): JSX.Element {
  const state = store.state as GameState;
  const human = store.humanSeat;
  const over = state.phase === 'over';
  const myMove = state.chooser === human && !over;
  const wide = useWide();
  const legal = useMemo(() => (myMove ? getLegalActions(state) : []), [state, myMove]);
  const [started, setStarted] = useState<Plan | null>(null);
  /** Positions in the hand: the card to pay with, or those to scout with. */
  const [picked, setPicked] = useState<number[]>([]);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [modal, setModal] = useState<Modal | null>(null);
  const [tab, setTab] = useState<'map' | 'tiles' | 'log'>('map');
  const recent = useRecent(state);

  const me = state.players[human];
  const hand = me?.hand ?? [];
  const card = picked.length === 1 ? hand[picked[0] ?? -1] : undefined;

  const reset = (): void => {
    setStarted(null);
    setPicked([]);
    setRefusal(null);
  };
  const act = (action: Action): void => {
    reset();
    store.dispatch(action);
  };

  // Outside the action phase there is only one kind of move to make.
  const forced = legal.find((a) => a.type !== 'enough' && a.type !== 'endTurn');
  const plan: Plan | null =
    state.phase === 'action' ? started : forced ? { ...started, type: forced.type, chosen: started?.chosen ?? {} } : null;
  const next = plan && plan.type !== 'scout' ? follow(legal, plan) : null;
  const asking = next?.kind === 'ask' ? next : null;

  /** Go on with a plan; carries out the move once nothing is left to ask. */
  const proceed = (to: Plan): void => {
    const step = follow(legal, to);
    if (step?.kind === 'ready') return act(step.action);
    setRefusal(null);
    setStarted(step ? step.plan : null);
  };
  const choose = (field: Field, value: string | number): void => {
    if (asking) proceed({ ...asking.plan, chosen: { ...asking.plan.chosen, [field]: value } });
  };

  const begin = (type: MainAction): void => {
    setTab('map');
    if (type === 'scout') {
      setRefusal(null);
      return setStarted({ type, chosen: {} });
    }
    proceed({ type, chosen: card ? { card } : {} });
  };

  const pickCard = (index: number): void => {
    const value = hand[index];
    if (!value) return;
    if (plan?.type === 'scout') {
      const rest = picked.filter((i) => i !== index);
      setPicked(rest.length < picked.length ? rest : [...picked, index].slice(-3));
    } else if (asking?.field === 'card') {
      choose('card', value);
    } else {
      setPicked(picked[0] === index ? [] : [index]);
      setRefusal(null);
    }
  };

  const targets = useMemo((): Targets => {
    if (!asking) return NOTHING;
    const { field, plan: at } = asking;
    const options = [...asking.options];
    if (field === 'route') {
      const costs = new Map(
        linkOptions(state, human, at.type === 'moreNetwork').map((o) => [o.route, `£${o.cost}`]),
      );
      return { ...NOTHING, routes: new Map(options.map((o) => [String(o), costs.get(String(o)) ?? ''])) };
    }
    if (field === 'space') {
      const costs = new Map<string, number[]>();
      if (at.type === 'build') {
        const allowed = new Set(
          fitting(legal, at).map((a) => (a.type === 'build' ? `${a.space} ${a.industry}` : '')),
        );
        for (const o of buildOptions(state, human)) {
          if (allowed.has(`${o.space} ${o.industry}`)) costs.set(o.space, [...(costs.get(o.space) ?? []), o.cost]);
        }
      }
      const label = (id: string): string => {
        const all = costs.get(id);
        return all ? `£${Math.min(...all)}${new Set(all).size > 1 ? '+' : ''}` : '';
      };
      return { ...NOTHING, spaces: new Map(options.map((o) => [String(o), label(String(o))])) };
    }
    if (field === 'from') {
      const step = state.steps[0];
      const barrel = step?.kind === 'beer' && options.includes('merchant') ? step.merchant : null;
      return {
        ...NOTHING,
        spaces: new Map(options.filter((o) => o !== 'merchant').map((o) => [String(o), ''])),
        merchants: barrel === null ? new Map() : new Map([[barrel, 'Beer']]),
      };
    }
    if (field === 'merchant') {
      return { ...NOTHING, merchants: new Map(options.map((o) => [Number(o), ''])) };
    }
    return NOTHING;
  }, [asking, state, human, legal]);

  const usable = ((): ReadonlySet<CardId> | null => {
    if (!myMove || state.phase !== 'action') return new Set();
    if (asking?.field === 'card') return asking.options as Set<CardId>;
    return asking ? new Set() : null;
  })();

  const seat = online?.seats[state.chooser];
  const stalled = !over && seat !== undefined && !seat.online && !seat.standIn;
  const waitingFor = nameOf(state, state.chooser);
  const lastLine = store.uiLog.at(-1);
  const rounds = ROUNDS[state.players.length] ?? 0;
  const undoable = myMove && store.trail.states.length > 0;
  const canStop = legal.some((a) => a.type === 'enough');

  const undo = undoable && (
    <button
      onClick={() => {
        reset();
        store.goBack(store.trail.states.length - 1);
      }}
      data-testid="undo"
    >
      Undo
    </button>
  );
  const cancel = (
    <button onClick={reset} data-testid="cancel">
      Cancel
    </button>
  );

  const levels = (industry: Industry): number | undefined => me?.mat[industry][0];

  const controls = ((): JSX.Element => {
    if (over) {
      return (
        <GameOver state={state}>
          {online && human >= 0 && (
            <button className="primary" data-testid="play-again" onClick={online.again}>
              Play again together
            </button>
          )}
          <button className={online ? '' : 'primary'} onClick={onExit}>
            {online ? 'Leave' : 'New game'}
          </button>
        </GameOver>
      );
    }
    if (!myMove) {
      return (
        <div className="prompt" data-testid="waiting">
          <h2>
            {waitingFor} {stalled ? 'is away' : 'is playing…'}
          </h2>
          {lastLine && (
            <p className="muted">
              <LogLine entry={lastLine} state={state} />
            </p>
          )}
          {stalled && human >= 0 && (
            <button data-testid="stand-in" onClick={() => online?.standIn(state.chooser)}>
              Let a bot play until {waitingFor} is back
            </button>
          )}
        </div>
      );
    }
    if (state.phase === 'endTurn') {
      return (
        <Prompt title="Your turn is done" detail={state.deck.length > 0 ? 'You draw back up to eight cards.' : 'The deck is empty, so no new cards.'}>
          <div className="steps">
            {undo}
            <button className="primary" onClick={() => act({ type: 'endTurn' })} data-testid="end-turn">
              End turn
            </button>
          </div>
        </Prompt>
      );
    }
    if (plan?.type === 'scout') {
      const scout = scoutWith(legal, picked.flatMap((i) => hand[i] ?? []));
      return (
        <Prompt title="Choose three cards to give up" detail="You take a wild town card and a wild industry card.">
          <div className="steps">
            {cancel}
            <button className="primary" disabled={!scout} onClick={() => scout && act(scout)} data-testid="confirm-scout">
              Scout with {picked.length} of 3
            </button>
          </div>
        </Prompt>
      );
    }
    if (asking) {
      const { field, options } = asking;
      return (
        <Prompt
          title={question(state, asking.plan, field)}
          aside={
            <>
              {started ? cancel : undo}
              {canStop && (
                <button className="primary" onClick={() => act({ type: 'enough' })} data-testid="enough">
                  That’s all
                </button>
              )}
            </>
          }
        >
          {field === 'industry' && (
            <IndustryChoice
              options={options}
              levels={levels}
              onChoose={(industry) =>
                industry === null ? act({ type: 'gift', industry }) : choose('industry', industry)
              }
            />
          )}
        </Prompt>
      );
    }
    const count = state.actionsLeft;
    return (
      <Prompt
        title={count === 1 ? 'One action left' : `${count} actions this turn`}
        detail={
          refusal ?? (wide && 'Pick an action. Each one costs a card, which you can also pick first.')
        }
        aside={
          <>
            {undo}
            <button className="ghost" onClick={() => begin('pass')} data-testid="action-pass">
              Pass
            </button>
          </>
        }
      >
        <ActionButtons
          legal={card ? legal.filter((a) => a.type === 'scout' || !('card' in a) || a.card === card) : legal}
          onChoose={begin}
          onRefused={(type) =>
            setRefusal(
              card && legal.some((a) => a.type === type)
                ? 'Not with this card. Try another one, or tap it again to put it back.'
                : whyNot(state, type),
            )
          }
        />
      </Prompt>
    );
  })();

  const log = <Log entries={store.uiLog} state={state} />;
  const mat = me && (
    <>
      <h4>Your next tiles</h4>
      <Mat player={me} seat={human} era={state.era} />
    </>
  );

  return (
    <div className="game">
      <header className="topbar">
        <button className="ghost" onClick={() => setModal({ kind: 'menu' })}>
          Menu
        </button>
        <div className="rounds">
          <strong>{state.era === 'canal' ? 'Canal Era' : 'Rail Era'}</strong>
          <span className="muted">
            Round {state.round} of {rounds}
          </span>
          <span className="pips" aria-hidden="true">
            {Array.from({ length: rounds }, (_, i) => (
              <i key={i} className={i + 1 < state.round ? 'past' : i + 1 === state.round ? 'now' : ''} />
            ))}
          </span>
        </div>
        <button className="ghost" onClick={onShowRules}>
          Rules
        </button>
      </header>

      <PlayersBar
        state={state}
        human={human}
        seats={online?.seats}
        onOpen={(player) => setModal({ kind: 'player', player })}
      />

      {online && !online.connected && (
        <p className="connection" role="status" data-testid="reconnecting">
          Connection lost. Reconnecting…
        </p>
      )}

      <main className="stage">
        {wide || tab === 'map' ? (
          <Board
            state={state}
            targets={targets}
            recent={recent}
            zoomable={!wide}
            onSpace={(id) => choose(asking?.field === 'from' ? 'from' : 'space', id)}
            onRoute={(id) => choose('route', id)}
            onMerchant={(index) =>
              asking?.field === 'from' ? choose('from', 'merchant') : choose('merchant', index)
            }
            onPlace={(place) => setModal({ kind: 'place', place })}
          />
        ) : (
          <div className="page">{tab === 'log' ? log : mat}</div>
        )}
      </main>

      {wide ? (
        <aside className="side">
          {mat && <section className="side-mat">{mat}</section>}
          <section className="side-log">
            <h4>What happened</h4>
            {log}
          </section>
        </aside>
      ) : (
        <nav className="tabs" aria-label="View">
          {(
            [
              ['map', 'map', 'Map'],
              ['tiles', 'factory', 'My tiles'],
              ['log', 'log', 'Log'],
            ] as const
          ).map(([id, icon, label]) => (
            <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)} data-testid={`tab-${id}`}>
              <Icon id={icon} /> {label}
            </button>
          ))}
        </nav>
      )}

      <footer className="controls">
        {!over && hand.length > 0 && (wide || !asking || asking.field === 'card') && (
          <Hand cards={hand} usable={usable} picked={picked} onPick={pickCard} />
        )}
        {controls}
      </footer>

      {modal?.kind === 'place' && (
        <PlaceCard state={state} place={modal.place} onClose={() => setModal(null)} />
      )}
      {modal?.kind === 'player' && (
        <Dialog title={`${nameOf(state, modal.player)}’s tiles`} onClose={() => setModal(null)}>
          <PlayerSheet state={state} player={modal.player} />
          <button className="big" onClick={() => setModal(null)}>
            Close
          </button>
        </Dialog>
      )}
      {modal?.kind === 'menu' && (
        <Dialog title={online ? 'Menu' : 'Paused'} onClose={() => setModal(null)}>
          <button className="big primary" onClick={() => setModal(null)}>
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
      )}
    </div>
  );
}

function PlayerSheet({ state, player }: { state: GameState; player: number }): JSX.Element {
  const p = state.players[player];
  if (!p) return <></>;
  return (
    <>
      <p className="muted">
        {p.hand.length} cards in hand, {p.links} {state.era === 'canal' ? 'canals' : 'railways'} left to place.
      </p>
      <Mat player={p} seat={player} era={state.era} />
    </>
  );
}

/** What changed on the map with the last move. */
function useRecent(state: GameState): Recent {
  const before = useRef(state);
  const [recent, setRecent] = useState<Recent>({ spaces: new Set(), routes: new Set() });
  useEffect(() => {
    const old = before.current;
    before.current = state;
    const spaces = Object.keys(state.tiles).filter((id) => {
      const [a, b] = [old.tiles[id], state.tiles[id]];
      return a?.level !== b?.level || a?.owner !== b?.owner || a?.flipped !== b?.flipped;
    });
    const routes = Object.keys(state.links).filter((id) => old.links[id] === undefined);
    if (spaces.length + routes.length > 0) {
      setRecent({ spaces: new Set(spaces), routes: new Set(routes) });
    }
  }, [state]);
  return recent;
}
