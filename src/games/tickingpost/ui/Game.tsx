// The game screen: the clock, everyone's boxes and the command bar. What can be
// done comes from getLegalActions alone; taps only narrow it down.

import { useEffect, useMemo, useState } from 'react';
import type { JSX, ReactNode } from 'react';
import { Dialog } from '../../../shared/ui/Dialog';
import type { TableProps } from '../../../shared/ui/gameUi';
import { getLegalActions, ordinal, runningOf, sealOn, someOf, whose } from '../engine/actions';
import { COST, CREW, PARCELS, TOOLS, parcelOf } from '../engine/data';
import type { ToolId } from '../engine/data';
import { deduce } from '../engine/deduce';
import type { Action, GameState, ToolSource } from '../engine/types';
import { getVisibleState } from '../engine/visibility';
import type { TickingPost } from '../rules';
import { Album } from './Album';
import { Portrait } from './art/Crew';
import { Icon } from './art/Icon';
import { Stamp } from './art/Stamp';
import { BoxRow, noted, spot } from './Cogs';
import type { CogsView, Spot } from './Cogs';
import { Log, LogLine } from './Log';
import { listed, nameOf, numberColor, playerColor, plural } from './looks';
import { addToAlbum, pencilOn, setPencil } from './memory';
import { Clock, Numbers } from './Status';
import { useWide } from './useWide';

interface Place {
  box: number;
  at: number;
}
/** What the player is in the middle of. */
type Doing =
  | { kind: 'look'; cog: Place | null; number: number | null }
  | { kind: 'tie' }
  | { kind: 'tool'; tool: ToolId; from: ToolSource; cog: Place | null };

const LOOK: Doing = { kind: 'look', cog: null, number: null };

type Of<T extends Action['type']> = Extract<Action, { type: T }>;
const only = <T extends Action['type']>(actions: Action[], type: T): Of<T>[] =>
  actions.filter((a): a is Of<T> => a.type === type);

export function Game({ store, online, onMenu, onExit, onShowRules }: TableProps<TickingPost>): JSX.Element {
  const human = store.humanSeat;
  // The solo game keeps the whole truth on this device; the screen must not.
  const state = useMemo(() => getVisibleState(store.state as GameState, human), [store.state, human]);
  const { phase } = state;
  const myMove = state.chooser === human && phase !== 'over';
  const wide = useWide();
  const legal = useMemo(() => (myMove ? getLegalActions(state) : []), [state, myMove]);
  const [doing, setDoing] = useState<Doing>(LOOK);
  const [modal, setModal] = useState<'menu' | 'log' | null>(null);
  const [pencil, setPencilState] = useState(pencilOn);
  const marks = usePencilMarks(state, human, pencil);
  const parcel = parcelOf(state.parcel);
  const top = state.copies.length - 1;

  // A new turn, or an answer from the server, starts with a clean slate.
  useEffect(() => setDoing(LOOK), [state]);
  useEffect(() => {
    if (state.phase === 'over' && state.won && human >= 0 && state.parcel) addToAlbum(state.parcel);
  }, [state, human]);

  const act = (action: Action): void => {
    setDoing(LOOK);
    store.dispatch(action);
  };

  const calls = only(legal, 'call');
  const ties = only(legal, 'tie');
  const finishes = only(legal, 'finish');
  const looking = doing.kind === 'look' ? doing : null;
  const tying = myMove && (phase === 'tie' || doing.kind === 'tie');
  const using = doing.kind === 'tool' ? doing : null;
  const toolMoves = using
    ? legal.filter((a) => 'from' in a && a.type === using.tool && a.from === using.from)
    : [];

  const targets = ((): Set<Spot> => {
    if (!myMove || tying) return new Set();
    if (looking) {
      const fitting = looking.number === null ? calls : calls.filter((c) => c.n === looking.number);
      return new Set(fitting.map((c) => spot(c.box, c.at)));
    }
    const out = new Set<Spot>();
    for (const a of toolMoves) {
      if (a.type === 'stamp') out.add(spot(a.box, a.at));
      if (a.type === 'fork') state.boxes[a.box]?.cogs.forEach((_, at) => out.add(spot(a.box, at)));
      if (a.type === 'scale') {
        const first = using?.cog;
        const [x, y] = [spot(a.box, a.at), spot(a.box2, a.at2)];
        if (!first) out.add(x).add(y);
        else if (x === spot(first.box, first.at)) out.add(y);
        else if (y === spot(first.box, first.at)) out.add(x);
      }
    }
    return out;
  })();

  const picked = new Set<Spot>();
  const cog = looking?.cog ?? using?.cog ?? null;
  if (cog && using?.tool !== 'fork') picked.add(spot(cog.box, cog.at));
  if (cog && using?.tool === 'fork') state.boxes[cog.box]?.cogs.forEach((_, at) => picked.add(spot(cog.box, at)));
  if (looking?.number != null) {
    state.boxes.forEach((b, box) => {
      if (b.owner === human) b.cogs.forEach((c, at) => c.n === looking.number && !c.stopped && picked.add(spot(box, at)));
    });
  }

  const tapCog = (box: number, at: number): void => {
    const id = spot(box, at);
    if (using) {
      if (using.cog && spot(using.cog.box, using.cog.at) === id) return setDoing({ ...using, cog: null });
      if (!targets.has(id)) return;
      if (using.tool === 'stamp') return act({ type: 'stamp', from: using.from, box, at });
      if (using.tool === 'scale' && using.cog) {
        const { cog: first } = using;
        const move = only(toolMoves, 'scale').find((a) => {
          const pair = [spot(a.box, a.at), spot(a.box2, a.at2)];
          return pair.includes(id) && pair.includes(spot(first.box, first.at));
        });
        return move && act(move);
      }
      return setDoing({ ...using, cog: { box, at } });
    }
    if (tying) return;
    if (looking?.number != null && targets.has(id)) return act({ type: 'call', box, at, n: looking.number });
    if (looking?.cog && spot(looking.cog.box, looking.cog.at) === id) return setDoing(LOOK);
    const mine = state.boxes[box]?.owner === human ? state.boxes[box]?.cogs[at] : undefined;
    if (mine && !mine.stopped && calls.some((c) => c.n === mine.n)) {
      return setDoing(looking?.number === mine.n ? LOOK : { kind: 'look', cog: null, number: mine.n });
    }
    setDoing({ kind: 'look', cog: { box, at }, number: null });
  };

  const view: CogsView = {
    top,
    mine: (box) => box.owner === human,
    targets,
    picked,
    recent: new Set(state.last?.cogs.map((c) => spot(c.box, c.at))),
    recentKind: state.last?.kind ?? '',
    options: (box, at) => {
      const c = state.boxes[box]?.cogs[at];
      return marks?.[box]?.[at] ?? (c ? noted(c, top) : null);
    },
    onCog: tapCog,
    onTie: tying ? (box, at) => act({ type: 'tie', box, at }) : null,
    canTie: (box, at) => ties.some((t) => t.box === box && t.at === at),
  };

  // --------------------------------------------------------------- people

  const twoEach = state.boxes.length > state.config.players.length;
  const label = (index: number): ReactNode => {
    const box = state.boxes[index];
    if (!box) return null;
    const { owner } = box;
    const crew = state.crew[owner];
    const seat = online?.seats[owner];
    const away = seat && !seat.online ? (seat.standIn ? 'bot plays' : 'away') : null;
    const name = nameOf(state, owner);
    const second = twoEach && index >= state.config.players.length;
    return (
      <header className={state.chooser === owner && phase !== 'over' ? 'label acting' : 'label'} data-testid={second ? undefined : `player-${owner}`}>
        {crew && !second && <Portrait tool={crew.tool} className="face-stamp" />}
        <b style={{ color: playerColor(owner) }}>
          {name}
          {owner === human && name !== 'You' ? ' (you)' : ''}
        </b>
        {twoEach && <span className="muted">{second ? 'bottom box' : 'top box'}</span>}
        {away && <span className="muted">{away}</span>}
        {box.counted.map((count, n) =>
          count === null || state.finished.includes(n) ? null : (
            <span key={n} className="counted" title={`This box was dealt ${count} of number ${n}`}>
              {count}× <b style={{ color: numberColor(n) }}>{n}</b>
            </span>
          ),
        )}
        {crew && !second && (
          <span className={crew.used ? 'brings used' : 'brings'} title={`${TOOLS[crew.tool].name}${crew.used ? ', used' : ''}`}>
            <Icon id={crew.tool} />
          </span>
        )}
      </header>
    );
  };

  const boxes = (own: boolean): JSX.Element[] => {
    const n = state.config.players.length;
    // Teammates in the order in which they play after you.
    const from = Math.max(human, 0);
    return state.boxes
      .map((box, index) => ({ box, index }))
      .filter(({ box }) => (box.owner === human) === own)
      .sort((a, b) => ((a.box.owner - from + n) % n) - ((b.box.owner - from + n) % n) || a.index - b.index)
      .map(({ box, index }) => <BoxRow key={index} box={box} index={index} view={view} label={label(index)} />);
  };

  // --------------------------------------------------------------- controls

  const lastLine = store.uiLog.at(-1);
  const seat = online?.seats[state.chooser];
  const stalled = phase !== 'over' && seat !== undefined && !seat.online && !seat.standIn;
  const waitingFor = nameOf(state, state.chooser);

  const about = (place: Place): string => {
    const box = state.boxes[place.box];
    const c = box?.cogs[place.at];
    if (!box || !c) return '';
    if (c.stopped) return 'It has stopped.';
    if (c.inked) return 'It is stamped, so everyone can read it.';
    const weighed = state.weighings.flatMap((w) => {
      const first = w.box === place.box && w.at === place.at;
      if (!first && !(w.box2 === place.box && w.at2 === place.at)) return [];
      const [b, a] = first ? [w.box2, w.at2] : [w.box, w.at];
      const word = w.result === 'equal' ? 'The same as' : (w.result === 'lighter') === first ? 'Lower than' : 'Higher than';
      return [`${word} ${whose(state, state.boxes[b]?.owner ?? 0)} ${ordinal(a)} cog.`];
    });
    const notes = noted(c, top);
    if (box.owner === human) {
      return [
        notes.length < top ? `The others know it is ${listed(notes)}.` : 'The others have no note on this one.',
        ...weighed,
      ].join(' ');
    }
    const can = view.options(place.box, place.at) ?? [];
    return [can.length === 1 ? `It must be a ${can[0]}.` : `It can be ${listed(can)}.`, ...weighed].join(' ');
  };

  const cancel = (
    <button className="cancel" onClick={() => setDoing(LOOK)} data-testid="cancel">
      Cancel
    </button>
  );
  const mine = human >= 0 && parcel ? runningOf(state, human) : [];

  const controls = ((): JSX.Element => {
    if (phase === 'over') {
      return (
        <div className={state.won ? 'over won' : 'over'} data-testid="game-over">
          {state.won && parcel ? <Stamp parcel={parcel} value={1 + PARCELS.indexOf(parcel)} done /> : <Burst />}
          <div>
            <h2>{state.won ? 'All quiet' : 'Bang!'}</h2>
            <p>
              {state.won
                ? `You did it with ${plural(state.clock, 'minute')} to spare and ${plural(state.misses, 'wrong call')}.${human >= 0 ? ' The stamp goes in your album.' : ''}`
                : `Midnight. Soot and feathers everywhere, but nobody is hurt. ${plural(state.finished.length, 'number')} of ${top} were quiet.`}
            </p>
            <div className="steps">
              {online && human >= 0 && (
                <button className="primary" data-testid="play-again" onClick={online.again}>
                  Play again together
                </button>
              )}
              <button className={online ? '' : 'primary'} onClick={onExit} data-testid="exit">
                {online ? 'Leave' : state.won ? 'Next parcel' : 'Try again'}
              </button>
            </div>
          </div>
        </div>
      );
    }
    if (!myMove) {
      return (
        <Prompt
          testId="waiting"
          title={stalled ? `${waitingFor} is away` : `${waitingFor} is thinking…`}
          detail={looking?.cog ? `${cogTitle(state, looking.cog)}: ${about(looking.cog)}` : 'Tap any cog to see what is known about it.'}
        >
          {stalled && human >= 0 && (
            <button data-testid="stand-in" onClick={() => online?.standIn(state.chooser)}>
              Let a bot play until {waitingFor} is back
            </button>
          )}
        </Prompt>
      );
    }
    if (tying) {
      const free = phase === 'tie';
      return (
        <Prompt
          title={ties.length === 0 ? 'Nothing left to tie' : free ? 'Tie one string for your team' : 'Tie which two cogs?'}
          detail={`Everyone will see whether the two numbers are the same or different. ${free ? 'This one is free.' : `It costs ${COST.tie} minute and your turn.`}`}
        >
          {!free && cancel}
          {free && ties.length === 0 && <Wait onWait={() => act({ type: 'wait' })} />}
        </Prompt>
      );
    }
    if (using) {
      const { tool, from } = using;
      const forks = tool === 'fork' && using.cog ? only(toolMoves, 'fork').filter((a) => a.box === using.cog?.box) : [];
      const steps: Record<ToolId, string> = {
        coffee: TOOLS.coffee.help,
        oil: TOOLS.oil.help,
        stamp: 'Tap one of your own cogs.',
        twine: TOOLS.twine.help,
        fork: using.cog ? 'Listen for which number?' : 'Tap a teammate’s box.',
        scale: using.cog ? 'Now tap the cog to compare it with.' : 'Tap the first of two cogs, anyone’s.',
      };
      const twines = only(toolMoves, 'twine');
      return (
        <Prompt title={TOOLS[tool].name} detail={steps[tool]}>
          {forks.length > 0 && <NumberButtons numbers={forks.map((a) => a.n)} onPick={(n) => using.cog && act({ type: 'fork', from, box: using.cog.box, n })} />}
          {(tool === 'coffee' || tool === 'oil') && (
            <button className="primary" onClick={() => act({ type: tool, from })} data-testid="use-tool">
              {tool === 'coffee' ? 'Drink it' : 'Oil it'}
            </button>
          )}
          {twines.map((a) => (
            <button key={a.box} className="primary" onClick={() => act(a)} data-testid="use-tool">
              {twines.length === 1 ? 'Tie them all' : a.box < state.config.players.length ? 'Top box' : 'Bottom box'}
            </button>
          ))}
          {cancel}
        </Prompt>
      );
    }
    if (looking?.number != null) {
      const n = looking.number;
      return (
        <Prompt title={`Call ${n} on whose cog?`} detail="Tap a cog of a teammate that you think has this number.">
          {cancel}
        </Prompt>
      );
    }
    if (looking?.cog) {
      const place = looking.cog;
      const here = calls.filter((c) => c.box === place.box && c.at === place.at);
      const known = marks?.[place.box]?.[place.at];
      const theirs = state.boxes[place.box]?.owner !== human;
      return (
        <Prompt
          title={here.length > 0 ? `${cogTitle(state, place)}: which number?` : cogTitle(state, place)}
          detail={`${about(place)}${theirs && here.length === 0 && !state.boxes[place.box]?.cogs[place.at]?.stopped ? ' You have no number to call here.' : ''}`}
        >
          {here.length > 0 && (
            <NumberButtons
              numbers={here.map((c) => c.n)}
              unlikely={known ? here.flatMap((c) => (known.includes(c.n) ? [] : [c.n])) : []}
              onPick={(n) => act({ type: 'call', ...place, n })}
            />
          )}
          {cancel}
        </Prompt>
      );
    }
    const stuck = calls.length === 0 && finishes.length === 0;
    const sealedOnly = stuck && mine.some((count, n) => count > 0 && sealOn(state, n) !== null);
    return (
      <Prompt
        title={state.oiled ? 'Your turn, well oiled' : 'Your turn'}
        detail={
          stuck
            ? sealedOnly ? 'All your numbers are sealed for now.' : 'There is nothing you can call.'
            : 'Tap a teammate’s cog, or one of your own.'
        }
      >
        {finishes.map((a) => (
          <button key={a.n} className="primary" onClick={() => act(a)} data-testid={`finish-${a.n}`}>
            Stop the last {someOf(mine[a.n] ?? 0, a.n)}
          </button>
        ))}
        {ties.length > 0 && (
          <button onClick={() => setDoing({ kind: 'tie' })} data-testid="start-tie">
            <Icon id="knot" /> Tie a string
          </button>
        )}
        {stuck && <Wait onWait={() => act({ type: 'wait' })} />}
      </Prompt>
    );
  })();

  const own = state.crew[human];
  const tools: { tool: ToolId; from: ToolSource }[] = [
    ...(own && !own.used ? [{ tool: own.tool, from: 'own' as const }] : []),
    ...state.shelf.map((tool) => ({ tool, from: 'shelf' as const })),
  ];

  const menu = modal === 'menu' && (
    <Dialog title={online ? 'Menu' : 'Paused'} onClose={() => setModal(null)}>
      <button className="big primary" onClick={() => setModal(null)}>
        <b>Back to the game</b>
      </button>
      <button
        className="big"
        onClick={() => {
          setPencil(!pencil);
          setPencilState(!pencil);
        }}
        data-testid="pencil"
      >
        <b>Pencil marks are {pencil ? 'on' : 'off'}</b>
        <span>{pencil ? 'Tap to work out by yourself what each cog can be' : 'Tap to see which numbers each cog can still be'}</span>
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
            <b>Abandon this parcel</b>
            <span>It cannot be resumed</span>
          </button>
        </>
      )}
    </Dialog>
  );

  return (
    <div className={`game phase-${state.phase}${state.clock <= 2 && phase === 'turn' ? ' hurry' : ''}`}>
      <header className="topbar">
        <button className="ghost" onClick={() => setModal('menu')}>
          Menu
        </button>
        {parcel ? <Clock minutes={state.clock} /> : <strong>The night shift</strong>}
        <button className="ghost" onClick={onShowRules}>
          Rules
        </button>
      </header>
      {online && !online.connected && (
        <p className="connection" role="status" data-testid="reconnecting">
          Connection lost. Reconnecting…
        </p>
      )}
      {!parcel ? (
        <main className="choosing">
          <Album players={state.config.players.length} waitingFor={myMove ? null : waitingFor} onOpen={(id) => act({ type: 'open', parcel: id })} />
          {stalled && human >= 0 && (
            <button data-testid="stand-in" onClick={() => online?.standIn(state.chooser)}>
              Let a bot play until {waitingFor} is back
            </button>
          )}
        </main>
      ) : (
        <>
          <Numbers state={state} />
          <main className="table" data-testid="board">
            <div className={`mates of-${boxes(false).length}`}>{boxes(false)}</div>
          </main>
          {wide && (
            <aside className="side">
              <h3>{parcel.title}</h3>
              <h4>What happened</h4>
              <Log entries={store.uiLog} state={state} />
            </aside>
          )}
          <footer className="controls">
            {boxes(true)}
            {!wide && phase !== 'over' && lastLine && (
              <button className="ticker" onClick={() => setModal('log')} data-testid="ticker">
                <Icon id="log" />
                <span><LogLine entry={lastLine} state={state} /></span>
              </button>
            )}
            {phase === 'turn' && human >= 0 && (tools.length > 0 || state.coming.length > 0) && (
              <div className="tools" role="group" aria-label="Tools">
                {tools.map(({ tool, from }, i) => {
                  const active = using?.tool === tool && using.from === from;
                  return (
                    <button
                      key={i}
                      className={active ? 'tool active' : 'tool'}
                      aria-pressed={active}
                      disabled={!legal.some((a) => 'from' in a && a.type === tool && a.from === from)}
                      title={`${TOOLS[tool].name}: ${TOOLS[tool].help}`}
                      onClick={() => setDoing(active ? LOOK : { kind: 'tool', tool, from, cog: null })}
                      data-testid={`tool-${tool}`}
                    >
                      <Icon id={tool} />
                      <span>{TOOLS[tool].name}<small>{from === 'own' ? `${CREW[tool].name}’s, yours` : 'on the shelf'}</small></span>
                    </button>
                  );
                })}
                {state.coming.length > 0 && <span className="coming muted">+{state.coming.length} to come</span>}
              </div>
            )}
            {controls}
          </footer>
        </>
      )}
      {menu}
      {modal === 'log' && (
        <Dialog title="What happened" onClose={() => setModal(null)}>
          <Log entries={store.uiLog} state={state} />
          <button className="big" onClick={() => setModal(null)}>
            Close
          </button>
        </Dialog>
      )}
    </div>
  );
}

function cogTitle(state: GameState, { box, at }: Place): string {
  const owner = state.boxes[box]?.owner ?? 0;
  const text = `${whose(state, owner)} ${ordinal(at)} cog`;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function Prompt({ title, detail, testId = 'prompt', children }: { title: string; detail: string; testId?: string; children?: ReactNode }): JSX.Element {
  return (
    <div className="prompt" data-testid={testId}>
      <div aria-live="polite">
        <h2>{title}</h2>
        <p className="muted">{detail}</p>
      </div>
      <div className="steps">{children}</div>
    </div>
  );
}

const Wait = ({ onWait }: { onWait: () => void }): JSX.Element => (
  <button className="primary" onClick={onWait} data-testid="wait">
    Wait
  </button>
);

function NumberButtons({ numbers, unlikely = [], onPick }: { numbers: number[]; unlikely?: number[]; onPick: (n: number) => void }): JSX.Element {
  return (
    <>
      {numbers.map((n) => (
        <button
          key={n}
          className={unlikely.includes(n) ? 'number ruled-out' : 'number'}
          style={{ background: numberColor(n) }}
          onClick={() => onPick(n)}
          data-testid={`number-${n}`}
        >
          {n}
        </button>
      ))}
    </>
  );
}

function Burst(): JSX.Element {
  return (
    <svg viewBox="-60 -60 120 120" className="burst" aria-hidden="true">
      <path d="M0-58 12-30 38-46 31-17 58-12 34 5 50 34 21 28 14 56-4 33-30 50-28 21-57 17-36-3-52-28-23-25-18-52-4-30Z" fill="#c43c30" />
      <path d="M0-36 8-18 25-28 20-10 38-6 22 4 30 22 13 18 8 36-3 21-20 31-18 13-37 10-23-2-32-18-14-16-11-33-3-19Z" fill="#ffca45" />
      <path d="M-14-6 4-14 1-3 14 1-2 12 0 3Z" fill="#fff4d6" />
    </svg>
  );
}

/** What each hidden cog can still be. Counting takes a moment in some parcels,
 *  so the marks follow the move instead of holding it up. */
function usePencilMarks(state: GameState, viewer: number, on: boolean): number[][][] | null {
  const [marks, setMarks] = useState<number[][][] | null>(null);
  const active = on && viewer >= 0 && (state.phase === 'turn' || state.phase === 'tie');
  useEffect(() => {
    if (!active) return setMarks(null);
    const timer = window.setTimeout(() => {
      const { odds } = deduce(state, viewer);
      setMarks(odds.map((b) => b.map((c) => c.flatMap((p, n) => (p > 0 ? [n] : [])))));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [state, viewer, active]);
  return active ? marks : null;
}
