// The game screen: the land, the goals, the trail and what to do next. What
// can be done comes from the engine alone.

import { useEffect, useMemo, useRef, useState } from 'react';
import type { JSX, ReactNode } from 'react';
import { Dialog } from '../../../shared/ui/Dialog';
import type { TableProps } from '../../../shared/ui/gameUi';
import { cellsOf, crowds, gain, getLegalActions, shoreline } from '../engine/actions';
import type { Place } from '../engine/actions';
import type { Animal, Shape } from '../engine/data';
import { standings } from '../engine/scoring';
import type { Action, GameState, Land } from '../engine/types';
import type { Sierra } from '../rules';
import { Defs, Firefly } from './art/Hexes';
import { Board } from './Board';
import type { Ghost } from './Board';
import { Goals } from './Goals';
import { moved, shifted, turned, waysAt } from './laying';
import type { Way } from './laying';
import { Log, LogLine } from './Log';
import { ANIMAL_NAME, signed } from './looks';
import { PlayersBar, nameOf } from './Players';
import { Results } from './Results';
import { Held, Trail } from './Trail';
import { useWide } from './useWide';

const NOTHING: ReadonlyMap<string, string> = new Map();
const NO_LAND: Land = {};

/** What the player is in the middle of. Forgotten with every move. */
interface Draft {
  /** The piece in hand hangs on this cell, this way. */
  laying?: { cell: string; way: Way };
  /** The animal in hand to settle first. */
  settling?: Animal;
  /** Taking land and animals from different places. */
  mix?: { land: number | null; animal: number | null };
  /** Places on the trail that are to get new animals. */
  renew?: number[];
  /** Moving an animal, in edition 1: null until one is picked. */
  moving?: string | null;
}

export function Game({ store, online, onMenu, onExit, onShowRules }: TableProps<Sierra>): JSX.Element {
  const state = store.state as GameState;
  const human = store.humanSeat;
  const over = state.phase === 'over';
  const myMove = state.chooser === human && !over;
  const wide = useWide();
  const home = Math.max(0, human);
  const [viewed, setViewed] = useState(home);
  const [tab, setTab] = useState<'land' | 'goals' | 'log'>('land');
  const [menu, setMenu] = useState(false);
  const [draft, setDraft] = useState<Draft>({});
  const legal = useMemo(() => (myMove ? getLegalActions(state) : []), [state, myMove]);
  const scores = useMemo(() => standings(state), [state]);
  const recent = useRecent(state, viewed);

  // Whoever has to act needs to see their own land.
  const acting = myMove && state.phase !== 'take';
  useEffect(() => {
    if (acting) setViewed(home);
  }, [acting, home]);

  const act = (action: Action): void => {
    setDraft({});
    store.dispatch(action);
  };

  const land = state.players[viewed]?.land ?? NO_LAND;
  const mine = viewed === human;
  const places = useMemo(() => legal.filter((a): a is Place => a.type === 'place'), [legal]);
  const animal = state.animals.find((a) => a === draft.settling) ?? state.animals[0];
  const gains = useMemo(() => {
    const all = new Map<string, string>();
    for (const a of legal) {
      if (a.type === 'settle' && a.animal === animal) all.set(a.at, signed(gain(state, a)));
      if (a.type === 'move' && a.from === draft.moving) all.set(a.to, signed(gain(state, a)));
    }
    return all;
  }, [legal, state, animal, draft.moving]);

  const targets = useMemo((): ReadonlyMap<string, string> => {
    if (!mine || !myMove) return NOTHING;
    if (state.phase === 'place') {
      const reached = new Set(state.piece && places.flatMap((a) => cellsOf(shapeOf(state), a)));
      return new Map(shoreline(land).flatMap((k) => (reached.has(k) ? [[k, '']] : [])));
    }
    if (state.phase === 'settle' || draft.moving) return gains;
    if (draft.moving === null) return new Map(legal.flatMap((a) => (a.type === 'move' ? [[a.from, '']] : [])));
    return NOTHING;
  }, [mine, myMove, state, places, land, draft.moving, gains, legal]);

  const { laying, mix, renew, moving } = draft;
  const ghost: Ghost | null =
    laying && state.piece && mine ? { cells: cellsOf(state.piece.shape, laying.way.place), tiles: state.piece.tiles } : null;

  const ways = laying ? waysAt(places, shapeOf(state), laying.cell) : [];
  const hang = (cell: string, way: Way): void => setDraft({ laying: { cell, way } });

  const tapCell = (key: string): void => {
    if (state.phase === 'place') {
      if (laying && ghost?.cells.includes(key)) {
        hang(laying.cell, turned(ways, laying.way));
        return;
      }
      const there = waysAt(places, shapeOf(state), key);
      const same = laying && moved(there, laying.way);
      if (same) {
        hang(key, same);
        return;
      }
      // Start with the way that is worth the most.
      const [best] = there
        .map((way) => ({ way, value: gain(state, way.place) }))
        .sort((a, b) => b.value - a.value);
      if (best) hang(key, best.way);
    } else if (state.phase === 'settle') {
      if (animal) act({ type: 'settle', at: key, animal });
    } else if (moving === null) {
      setDraft({ moving: key });
    } else if (moving) {
      act({ type: 'move', from: moving, to: key });
    }
  };

  const pickMix = (part: Partial<NonNullable<Draft['mix']>>): void => {
    const next = { land: null, animal: null, ...mix, ...part };
    if (next.land !== null && next.animal !== null) {
      act({ type: 'take', piece: next.land, animal: next.animal });
    } else setDraft({ mix: next });
  };

  const seat = online?.seats[state.chooser];
  const stalled = !over && seat !== undefined && !seat.online && !seat.standIn;
  const waitingFor = nameOf(state, state.chooser);
  const lastLine = store.uiLog.at(-1);

  const undo = myMove && store.trail.states.length > 0 && (
    <button
      onClick={() => {
        setDraft({});
        store.goBack(store.trail.states.length - 1);
      }}
      data-testid="undo"
    >
      Undo
    </button>
  );
  const cancel = (
    <button onClick={() => setDraft({})} data-testid="cancel">
      Cancel
    </button>
  );

  const prompt = ((): JSX.Element => {
    if (!myMove) {
      return (
        <Prompt
          testId="waiting"
          title={`${waitingFor} ${stalled ? 'is away' : 'is playing…'}`}
          detail={lastLine && <LogLine entry={lastLine} state={state} />}
        >
          {stalled && human >= 0 && (
            <button data-testid="stand-in" onClick={() => online?.standIn(state.chooser)}>
              Let a bot play until {waitingFor} is back
            </button>
          )}
        </Prompt>
      );
    }
    switch (state.phase) {
      case 'take':
        if (renew) {
          const chosen = renew.length > 0;
          return (
            <Prompt title="Who should go?" detail="You can’t undo this.">
              {cancel}
              <button
                className="primary"
                disabled={!chosen}
                onClick={() => act({ type: 'renew', lots: [...renew].sort() })}
                data-testid="renew-now"
              >
                Exchange <Cost />
              </button>
            </Prompt>
          );
        }
        return mix ? (
          <Prompt title="Choose any land and any animals" detail="Mixing costs a firefly.">
            {cancel}
          </Prompt>
        ) : (
          <Prompt title="Take some land" detail="Its animals come along.">
            <button
              disabled={!legal.some((a) => a.type === 'take' && a.piece !== a.animal)}
              onClick={() => setDraft({ mix: { land: null, animal: null } })}
              data-testid="mix"
            >
              Mix <Cost />
            </button>
            {state.edition === 2 && (
              <button
                disabled={!legal.some((a) => a.type === 'renew')}
                onClick={() => setDraft({ renew: [] })}
                data-testid="renew"
              >
                New animals <Cost />
              </button>
            )}
            {crowds(state).map(
              (a) =>
                legal.some((b) => b.type === 'disperse' && b.animal === a) && (
                  <button key={a} onClick={() => act({ type: 'disperse', animal: a })} data-testid="disperse">
                    Exchange all {ANIMAL_NAME[a].toLowerCase()}s for free
                  </button>
                ),
            )}
          </Prompt>
        );
      case 'place':
        return (
          <Prompt
            title={laying ? layingTitle(gain(state, laying.way.place)) : 'Lay your land'}
            detail={laying ? 'Tap the land to turn it, or another place to move it.' : 'Tap a place beside it.'}
            held={<Held piece={laying ? null : state.piece} animals={state.animals} />}
          >
            {laying ? (
              <>
                <button
                  onClick={() => hang(laying.cell, turned(ways, laying.way))}
                  data-testid="turn"
                >
                  Turn
                </button>
                <button
                  onClick={() => hang(laying.cell, shifted(ways, laying.way))}
                  data-testid="shift"
                >
                  Shift
                </button>
                <button className="primary" onClick={() => act(laying.way.place)} data-testid="lay">
                  Lay it here
                </button>
              </>
            ) : (
              undo
            )}
          </Prompt>
        );
      case 'settle': {
        const name = ANIMAL_NAME[animal ?? 'puma'].toLowerCase();
        return (
          <Prompt
            title={gains.size > 0 ? `Find the ${name} a home` : `No room for the ${name}`}
            detail={gains.size > 0 ? 'The numbers are the points you gain.' : 'Its picture must be on a free hex.'}
            held={
              <Held
                piece={null}
                animals={state.animals}
                chosen={animal}
                onChoose={(settling) => setDraft({ settling })}
              />
            }
          >
            {undo}
            <button
              className={gains.size > 0 ? '' : 'primary'}
              onClick={() => animal && act({ type: 'release', animal })}
              data-testid="release"
            >
              Let it go
            </button>
          </Prompt>
        );
      }
      default:
        if (moving !== undefined) {
          return (
            <Prompt title={moving ? 'Choose its new home' : 'Choose an animal to move'} detail="This costs a firefly.">
              {cancel}
            </Prompt>
          );
        }
        return (
          <Prompt title="Your turn is done" detail={`You have ${scores[human]?.total ?? 0} points.`}>
            {undo}
            {legal.some((a) => a.type === 'move') && (
              <button onClick={() => setDraft({ moving: null })} data-testid="move">
                Move an animal <Cost />
              </button>
            )}
            <button className="primary" onClick={() => act({ type: 'endTurn' })} data-testid="end-turn">
              End turn
            </button>
          </Prompt>
        );
    }
  })();

  const showTrail = !over && (!myMove || state.phase === 'take');
  const log = <Log entries={store.uiLog} state={state} />;
  const score = scores[viewed];
  const goals = score && <Goals goals={state.goals} score={score} alone={state.players.length === 1} />;

  return (
    <div className="game">
      <Defs />
      <header className="topbar">
        <button className="ghost" onClick={() => setMenu(true)}>
          Menu
        </button>
        <div className="rounds">
          <strong>
            {over ? 'The end' : `Round ${state.round}`}
            {!over && <span> of {state.rounds}</span>}
          </strong>
        </div>
        <button className="ghost" onClick={onShowRules}>
          Rules
        </button>
      </header>

      <PlayersBar
        state={state}
        scores={scores}
        human={human}
        viewed={viewed}
        seats={online?.seats}
        onView={(player) => {
          setViewed(player);
          setTab('land');
        }}
      />

      {online && !online.connected && (
        <p className="connection" role="status" data-testid="reconnecting">
          Connection lost. Reconnecting…
        </p>
      )}

      <main className="stage">
        {wide || tab === 'land' ? (
          <>
            <Board
              key={viewed}
              land={land}
              targets={targets}
              ghost={ghost}
              recent={recent}
              selected={moving ?? null}
              zoomable={!wide}
              onTap={tapCell}
            />
            {viewed !== home && (
              <p className="visiting">
                {nameOf(state, viewed)}’s land
                <button onClick={() => setViewed(home)} data-testid="back-home">
                  {human >= 0 ? 'Back to mine' : 'Back'}
                </button>
              </p>
            )}
          </>
        ) : (
          <div className="page">{tab === 'log' ? log : goals}</div>
        )}
      </main>

      {wide ? (
        <aside className="side">
          {goals}
          <section className="side-log">
            <h4>What happened</h4>
            {log}
          </section>
        </aside>
      ) : (
        <nav className="tabs" aria-label="View">
          {(
            [
              ['land', 'Land'],
              ['goals', 'Goals'],
              ['log', 'Log'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              className={tab === id ? 'active' : ''}
              aria-pressed={tab === id}
              onClick={() => setTab(id)}
              data-testid={`tab-${id}`}
            >
              {label}
            </button>
          ))}
        </nav>
      )}

      <footer className="controls">
        {over ? (
          <Results state={state} human={human}>
            {online && human >= 0 && (
              <button className="primary" data-testid="play-again" onClick={online.again}>
                Play again together
              </button>
            )}
            <button className={online ? '' : 'primary'} onClick={onExit}>
              {online ? 'Leave' : 'New game'}
            </button>
          </Results>
        ) : (
          <>
            {prompt}
            {showTrail && (
              <Trail
                state={state}
                open={myMove}
                mixing={mix !== undefined}
                land={mix?.land ?? null}
                animal={mix?.animal ?? null}
                leaving={renew ?? null}
                onLeave={(i) =>
                  setDraft({ renew: renew?.includes(i) ? renew.filter((j) => j !== i) : [...(renew ?? []), i] })
                }
                onPair={(i) => act({ type: 'take', piece: i, animal: i })}
                onLand={(i) => pickMix({ land: i })}
                onAnimal={(i) => pickMix({ animal: i })}
              />
            )}
          </>
        )}
      </footer>

      {menu && (
        <Dialog title={online ? 'Menu' : 'Paused'} onClose={() => setMenu(false)}>
          <button className="big primary" onClick={() => setMenu(false)}>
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

const shapeOf = (state: GameState): Shape => state.piece?.shape ?? 'row';

const layingTitle = (points: number): string =>
  points === 0 ? 'No points here yet' : `${signed(points)} ${points === 1 ? 'point' : 'points'} here`;

const Cost = (): JSX.Element => (
  <span className="cost" aria-label="for a firefly">
    <Firefly />1
  </span>
);

function Prompt({
  title,
  detail,
  held,
  testId = 'prompt',
  children,
}: {
  title: string;
  detail?: ReactNode;
  held?: ReactNode;
  testId?: string;
  children?: ReactNode;
}): JSX.Element {
  return (
    <div className="prompt" data-testid={testId}>
      {held}
      <div className="prompt-text">
        <h2>{title}</h2>
        {detail && <p className="muted">{detail}</p>}
      </div>
      <div className="steps">{children}</div>
    </div>
  );
}

/** The cells of the land in view that changed with the last move made there. */
function useRecent(state: GameState, viewed: number): ReadonlySet<string> {
  const before = useRef({ state, viewed });
  const [recent, setRecent] = useState<ReadonlySet<string>>(new Set<string>());
  useEffect(() => {
    const last = before.current;
    before.current = { state, viewed };
    // Turning to another land is not a change to it.
    if (last.viewed !== viewed) {
      setRecent(new Set());
      return;
    }
    const old = last.state.players[viewed]?.land ?? {};
    const now = state.players[viewed]?.land ?? {};
    const changed = Object.keys(now).filter((k) => now[k]?.animal !== old[k]?.animal || !old[k]);
    if (changed.length > 0) setRecent(new Set(changed));
  }, [state, viewed]);
  return recent;
}

