// The game screen: the shore, the goals, the strandline and what to do next.
// What can be done comes from the engine alone.

import { useEffect, useMemo, useRef, useState } from 'react';
import type { JSX, ReactNode } from 'react';
import { Dialog } from '../../../shared/ui/Dialog';
import type { TableProps } from '../../../shared/ui/gameUi';
import { costOf, gain, getLegalActions, withTile } from '../engine/actions';
import type { Place } from '../engine/actions';
import { HOMES } from '../engine/data';
import type { Zone } from '../engine/data';
import { standings } from '../engine/scoring';
import type { Action, GameState, Shore } from '../engine/types';
import type { Strandline } from '../rules';
import { CreatureIcon, Defs, Pearl } from './art/Rocks';
import { Board } from './Board';
import { Goals } from './Goals';
import { Log, LogLine } from './Log';
import { CREATURE_NAME, ZONE_NAME, count, signed } from './looks';
import { PlayersBar, nameOf } from './Players';
import { Results } from './Results';
import { Strand, TileArt } from './Strand';
import type { Pick } from './Strand';
import { useWide } from './useWide';

const NOTHING: ReadonlyMap<string, string> = new Map();
const NO_SHORE: Shore = {};
const NO_ZONES: readonly Zone[] = [];
const NO_PICK: Pick = { tile: null, creature: null };

export function Game({ store, online, onMenu, onExit, onShowRules }: TableProps<Strandline>): JSX.Element {
  const state = store.state as GameState;
  const human = store.humanSeat;
  const over = state.phase === 'over';
  const myMove = state.chooser === human && !over;
  const wide = useWide();
  const home = Math.max(0, human);
  const [viewed, setViewed] = useState(home);
  const [page, setPage] = useState<'shore' | 'goals'>('shore');
  const [menu, setMenu] = useState(false);
  // What the player is in the middle of. Forgotten with every move.
  const [pick, setPick] = useState<Pick>(NO_PICK);
  const [laying, setLaying] = useState<Place | null>(null);
  const [waving, setWaving] = useState(false);
  const legal = useMemo(() => (myMove ? getLegalActions(state) : []), [state, myMove]);
  const scores = useMemo(() => standings(state), [state]);

  // Whoever has to act needs to see their own shore.
  const acting = myMove && state.phase !== 'take';
  useEffect(() => {
    if (!acting) return;
    setViewed(home);
    setPage('shore');
  }, [acting, home]);

  const reset = (): void => {
    setPick(NO_PICK);
    setLaying(null);
    setWaving(false);
  };
  const act = (action: Action): void => {
    reset();
    store.dispatch(action);
  };

  const mine = viewed === human;
  const places = useMemo(() => legal.filter((a): a is Place => a.type === 'place'), [legal]);
  const own = state.players[viewed]?.shore ?? NO_SHORE;
  const ghost = mine && laying && state.tile ? laying : null;
  const shore = ghost && state.tile ? withTile(own, state.tile, ghost).shore : own;
  const recent = useRecent(own, viewed);

  const targets = useMemo((): ReadonlyMap<string, string> => {
    if (!mine) return NOTHING;
    if (state.phase === 'settle') {
      return new Map(legal.flatMap((a) => (a.type === 'settle' ? [[a.at, signed(gain(state, a))]] : [])));
    }
    return new Map(places.filter((a) => a.at !== laying?.at).map((a) => [a.at, '']));
  }, [mine, state, legal, places, laying]);

  const turn = (): void => {
    if (!laying) return;
    const here = places.filter((a) => a.at === laying.at);
    setLaying(here.find((a) => a.turn > laying.turn) ?? here[0] ?? laying);
  };

  const tapPlace = (at: string): void => {
    if (state.phase === 'settle') {
      act({ type: 'settle', at });
    } else if (laying?.at === at) {
      turn();
    } else {
      // Start with the way that is worth the most.
      const [best] = places
        .filter((a) => a.at === at)
        .map((a) => ({ a, value: gain(state, a) }))
        .sort((x, y) => y.value - x.value);
      if (best) setLaying(best.a);
    }
  };

  const priceOf = (tile: number, creature: number): number | null =>
    legal.some((a) => a.type === 'take' && a.tile === tile && a.creature === creature) ? costOf(tile, creature) : null;
  const choose = (part: Partial<Pick>): void => {
    const next = { ...pick, ...part };
    if (next.tile !== null && next.creature !== null) {
      act({ type: 'take', tile: next.tile, creature: next.creature });
    } else setPick(next);
  };

  const seat = online?.seats[state.chooser];
  const stalled = !over && seat !== undefined && !seat.online && !seat.standIn;
  const waitingFor = nameOf(state, state.chooser);
  const lastLine = store.uiLog.at(-1);

  const undo = myMove && store.trail.states.length > 0 && (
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
      case 'take': {
        const cost = (
          <span className="cost">
            1<Pearl n={1} />
          </span>
        );
        if (waving) {
          return (
            <Prompt title="Call a wave?" detail="It replaces all nine. No undo.">
              <button onClick={reset} data-testid="cancel">
                Cancel
              </button>
              <button className="primary" onClick={() => act({ type: 'wave' })} data-testid="wave-now">
                Call it {cost}
              </button>
            </Prompt>
          );
        }
        const picked = pick.tile !== null || pick.creature !== null;
        return (
          <Prompt
            title={picked ? `Now choose a ${pick.tile === null ? 'tile' : 'creature'}` : 'Take a tile and a creature'}
            detail={picked ? 'Free if they touch.' : 'Two that touch are free.'}
          >
            {picked ? (
              <button onClick={reset} data-testid="cancel">
                Cancel
              </button>
            ) : (
              <button
                disabled={!legal.some((a) => a.type === 'wave')}
                onClick={() => setWaving(true)}
                aria-label="Wave: replace the whole strandline for a pearl"
                data-testid="wave"
              >
                Wave {cost}
              </button>
            )}
          </Prompt>
        );
      }
      case 'place': {
        const points = laying ? gain(state, laying) : 0;
        return (
          <Prompt
            title={!laying ? 'Lay your tile' : points === 0 ? 'No points here yet' : `${signed(points)} ${Math.abs(points) === 1 ? 'point' : 'points'} here`}
            detail={laying ? 'Tap it to turn it.' : 'Tap a place beside your tiles.'}
            held={
              <>
                {!laying && state.tile && <TileArt tile={state.tile} />}
                {state.creature && <CreatureIcon creature={state.creature} />}
              </>
            }
          >
            {undo}
            {laying && (
              <>
                {places.filter((a) => a.at === laying.at).length > 1 && (
                  <button onClick={turn} data-testid="turn">
                    Turn
                  </button>
                )}
                <button className="primary" onClick={() => act(laying)} data-testid="lay">
                  Lay it
                </button>
              </>
            )}
          </Prompt>
        );
      }
      case 'settle': {
        const c = state.creature ?? 'crab';
        const name = CREATURE_NAME[c].toLowerCase();
        return (
          <Prompt
            title={targets.size > 0 ? `Settle the ${name}` : `No pool for the ${name}`}
            detail={targets.size > 0 ? 'See what each pool brings.' : `It lives in ${HOMES[c].map((z) => ZONE_NAME[z].toLowerCase()).join(' and ')}.`}
            held={<CreatureIcon creature={c} />}
          >
            {undo}
            <button
              className={targets.size > 0 ? '' : 'primary'}
              onClick={() => act({ type: 'release' })}
              data-testid="release"
            >
              Let it go
            </button>
          </Prompt>
        );
      }
      default:
        return (
          <Prompt title="Your turn is done" detail={`You have ${count(scores[human]?.total ?? 0, 'point')}.`}>
            {undo}
            <button className="primary" onClick={() => act({ type: 'endTurn' })} data-testid="end-turn">
              {state.players.length === 1 && state.round === state.rounds ? 'Finish' : 'End turn'}
            </button>
          </Prompt>
        );
    }
  })();

  const log = <Log entries={store.uiLog} state={state} />;
  const score = scores[viewed];
  const goals = score && <Goals tides={state.tides} score={score} />;

  return (
    <div className="game">
      <Defs />
      <header className="topbar">
        <button className="ghost" onClick={() => setMenu(true)}>
          Menu
        </button>
        <strong className="rounds">
          {over ? 'The end' : `Round ${state.round}`}
          {!over && <span> of {state.rounds}</span>}
        </strong>
        <div>
          {!wide && (
            <button
              className={page === 'goals' ? 'ghost on' : 'ghost'}
              aria-pressed={page === 'goals'}
              onClick={() => setPage(page === 'goals' ? 'shore' : 'goals')}
              data-testid="show-goals"
            >
              Goals
            </button>
          )}
          <button className="ghost" onClick={onShowRules}>
            Rules
          </button>
        </div>
      </header>

      <PlayersBar
        state={state}
        scores={scores}
        human={human}
        viewed={viewed}
        seats={online?.seats}
        onView={setViewed}
      />

      {online && !online.connected && (
        <p className="connection" role="status" data-testid="reconnecting">
          Connection lost. Reconnecting…
        </p>
      )}

      <main className="stage">
        <Board
          shore={shore}
          targets={targets}
          ghost={ghost?.at ?? null}
          recent={recent}
          zones={mine && acting && state.creature ? HOMES[state.creature] : NO_ZONES}
          onTap={tapPlace}
        />
        {viewed !== home && (
          <p className="visiting">
            {nameOf(state, viewed)}’s shore
            <button onClick={() => setViewed(home)} data-testid="back-home">
              {human >= 0 ? 'Back to mine' : 'Back'}
            </button>
          </p>
        )}
        {!wide && page === 'goals' && (
          <div className="page">
            <button onClick={() => setPage('shore')} data-testid="hide-goals">
              Back to the shore
            </button>
            {goals}
            <h3>What happened</h3>
            {log}
          </div>
        )}
      </main>

      {wide && (
        <aside className="side">
          {goals}
          <section className="side-log">
            <h3>What happened</h3>
            {log}
          </section>
        </aside>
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
            <Strand state={state} open={myMove && state.phase === 'take' && !waving} pick={pick} priceOf={priceOf} onPick={choose} />
          </>
        )}
      </footer>

      {menu && (
        <Dialog title={online ? 'Menu' : 'Paused'} onClose={() => setMenu(false)}>
          <button className="big primary" onClick={() => setMenu(false)}>
            <b>Back to the game</b>
          </button>
          {state.config.players.some((p) => p.controller === 'bot') && (
            <button className="big" onClick={() => store.setSpeed(store.speed === 'fast' ? 'normal' : 'fast')}>
              <b>Bots play {store.speed === 'fast' ? 'fast' : 'at normal speed'}</b>
              <span>Tap to switch to {store.speed === 'fast' ? 'normal speed' : 'fast'}</span>
            </button>
          )}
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
      {held && <span className="held">{held}</span>}
      <div className="prompt-text">
        <h2>{title}</h2>
        {detail && <p className="muted">{detail}</p>}
      </div>
      <div className="steps">{children}</div>
    </div>
  );
}

/** The places of the shore in view that changed last. */
function useRecent(shore: Shore, viewed: number): ReadonlySet<string> {
  const before = useRef({ shore, viewed });
  const [recent, setRecent] = useState<ReadonlySet<string>>(new Set<string>());
  useEffect(() => {
    const last = before.current;
    before.current = { shore, viewed };
    // Turning to another shore is not a change to it.
    if (last.viewed !== viewed) {
      setRecent(new Set());
      return;
    }
    const changed = Object.keys(shore).filter((k) => shore[k]?.creature !== last.shore[k]?.creature || !last.shore[k]);
    if (changed.length > 0) setRecent(new Set(changed));
  }, [shore, viewed]);
  return recent;
}
