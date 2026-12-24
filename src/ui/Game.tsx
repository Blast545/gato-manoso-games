// The game screen: board, players, command bar, region details and log.
// All legality comes from getLegalActions; taps on the board are matched
// against the legal action list, never validated locally.

import { useEffect, useMemo, useRef, useState } from 'react';
import type { JSX } from 'react';
import { getLegalActions } from '../engine/actions';
import type { GameMap } from '../engine/maps';
import { conquestQuote } from '../engine/queries';
import type { ConquestQuote } from '../engine/queries';
import { getMap } from '../engine/setup';
import type { Action, GameState } from '../engine/types';
import { Icon } from './art/Icon';
import { Board } from './Board';
import type { RegionTag } from './Board';
import { BackButtons, GameOverPanel, HumanControls } from './Controls';
import type { RegionMode } from './Controls';
import { Dialog } from './Dialog';
import { HelpSheet } from './Help';
import type { HelpKind } from './Help';
import { Log, plainLogText } from './Log';
import { PlayerDetails, PlayersBar } from './Players';
import { MapKey, RegionCard } from './RegionCard';
import type { SeatView } from '../online/protocol';
import type { TableStore } from './useGame';
import { useTall, useWide } from './useWide';

/** Region taps that mean something without first pressing a button. */
const DIRECT: Action['type'][] = [
  'conquer',
  'finalConquest',
  'wispConquer',
  'vampirize',
  'orbConquer',
  'placeBalrog',
  'placeVolcano',
  'deploy',
  'defDeploy',
];

type RegionAction = Extract<Action, { region: number }>;
type ConquestAction = Extract<Action, { type: 'conquer' | 'finalConquest' | 'wispConquer' }>;

const isConquest = (a: Action): a is ConquestAction =>
  a.type === 'conquer' || a.type === 'finalConquest' || a.type === 'wispConquer';

type Modal =
  | { kind: 'conquest'; options: Action[] }
  | { kind: 'player'; player: number }
  | { kind: 'decline' }
  | { kind: 'menu' };

/** What an online game adds to the table. */
export interface OnlineTable {
  seats: SeatView[];
  connected: boolean;
  /** Let a bot play for someone who is away. */
  standIn: (seat: number) => void;
  /** Back to the lobby with the same players. */
  again: () => void;
  invite: () => void;
  /** Offered to spectators: play for someone who is away. */
  takeSeat: () => void;
}

export interface GameProps {
  store: TableStore;
  online?: OnlineTable;
  /** Leave the table; the game stays saved. */
  onMenu: () => void;
  /** Throw this game away. */
  onExit: () => void;
  onShowRules: () => void;
}

export function Game({ store, online, onMenu, onExit, onShowRules }: GameProps): JSX.Element {
  const state = store.state as GameState;
  const map = getMap(state);
  const human = store.humanSeat;
  const isHumanTurn = state.chooser === human && !state.gameOver;
  const wide = useWide();
  const tall = useTall();
  const legal = useMemo(() => (isHumanTurn ? getLegalActions(state) : []), [state, isHumanTurn]);
  const [mode, setMode] = useState<RegionMode>({ kind: 'none' });
  const [modal, setModal] = useState<Modal | null>(null);
  const [tab, setTab] = useState<'board' | 'log'>('board');
  const [help, setHelp] = useState<HelpKind | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [inspecting, setInspecting] = useState(false);
  const recent = useRecentChanges(state);

  const doAction = (action: Action): void => {
    setMode({ kind: 'none' });
    setModal(null);
    setSelected(null);
    store.dispatch(action);
  };

  const goBack = (index: number): void => {
    setMode({ kind: 'none' });
    setModal(null);
    setSelected(null);
    store.goBack(index);
  };

  /** What tapping each region would do right now. */
  const options = useMemo(() => {
    const wanted = mode.kind === 'action' ? [mode.type] : DIRECT;
    const out = new Map<number, RegionAction[]>();
    for (const a of legal) {
      if ('region' in a && wanted.includes(a.type)) {
        out.set(a.region, [...(out.get(a.region) ?? []), a]);
      }
    }
    return out;
  }, [legal, mode]);
  const highlights = useMemo(() => new Set(options.keys()), [options]);

  const tags = useMemo(() => {
    const out = new Map<number, RegionTag>();
    for (const [region, actions] of options) {
      if (state.phase === 'redeploy' || state.phase === 'declineRedeploy') {
        out.set(region, { kind: 'number', value: region });
      } else if (state.phase === 'conquest') {
        out.set(region, conquestTag(state, human, actions));
      }
    }
    return out;
  }, [options, state, human]);

  const verdict = (rid: number): string | null => {
    const actions = options.get(rid);
    if (state.phase !== 'conquest' || !isHumanTurn) return null;
    if (!actions) return explainRegion(state, map, human, rid);
    const tag = conquestTag(state, human, actions);
    if (tag.kind === 'cost') return `You can conquer this with ${tag.value} of your troops.`;
    if (tag.kind === 'roll') return `You are short of troops: roll ${tag.value} or more to win it.`;
    return 'You can convert the lone defender here.';
  };

  const onTapRegion = (rid: number): void => {
    const actions = options.get(rid);
    if (inspecting || !actions) {
      setSelected(rid === selected ? null : rid);
      setInspecting(false);
      return;
    }
    // Deploy-style: one tap = one token.
    const single = actions.find(
      (a) => (a.type === 'deploy' || a.type === 'defDeploy') && a.count === 1,
    );
    const only = actions.length === 1 ? actions[0] : undefined;
    if (single) doAction(single);
    // A die roll ends the conquests, so it is always confirmed first.
    else if (only && only.type !== 'finalConquest' && only.type !== 'wispConquer') doAction(only);
    else setModal({ kind: 'conquest', options: actions });
  };

  const showRegion = (rid: number): void => {
    setTab('board');
    setSelected(rid);
  };

  const shown = hovered ?? selected;
  const drafting = isHumanTurn && (state.phase === 'pickCombo' || state.phase === 'mimeSwap');
  const waitingFor = state.config.players[state.chooser]?.name;
  const chooserSeat = online?.seats[state.chooser];
  const stalled = chooserSeat !== undefined && !chooserSeat.online && !chooserSeat.standIn;
  const lastLine = store.uiLog[store.uiLog.length - 1];
  const log = <Log entries={store.uiLog} map={map} onPoint={setHovered} onOpen={showRegion} />;

  return (
    <div className={drafting ? 'game drafting' : 'game'}>
      <header className="topbar">
        <button className="ghost" onClick={() => setModal({ kind: 'menu' })}>
          Menu
        </button>
        <div className="turns">
          <strong>
            Turn {state.turn} <span className="muted">of {state.maxTurns}</span>
          </strong>
          <span className="pips" aria-hidden="true">
            {Array.from({ length: state.maxTurns }, (_, i) => (
              <i
                key={i}
                className={i + 1 < state.turn ? 'past' : i + 1 === state.turn ? 'now' : ''}
              />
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
        {wide || tab === 'board' ? (
          <Board
            map={map}
            state={state}
            tall={tall}
            highlights={highlights}
            tags={tags}
            recent={recent}
            focus={shown}
            onTapRegion={onTapRegion}
            onHoverRegion={setHovered}
          />
        ) : (
          log
        )}
        {!wide && tab === 'board' && selected !== null && (
          <RegionCard
            state={state}
            map={map}
            region={selected}
            verdict={verdict(selected)}
            onClose={() => setSelected(null)}
          />
        )}
      </main>

      {wide ? (
        <aside className="side">
          {shown !== null ? (
            <RegionCard state={state} map={map} region={shown} verdict={verdict(shown)} />
          ) : (
            <MapKey />
          )}
          <div className="side-log">
            <h4>What happened</h4>
            {log}
          </div>
          <button data-testid="open-legend" onClick={() => setHelp('legend')}>
            Every piece explained
          </button>
        </aside>
      ) : (
        <nav className="tabs" aria-label="view">
          <button className={tab === 'board' ? 'active' : ''} onClick={() => setTab('board')}>
            <Icon id="map" /> Map
          </button>
          <button
            className={tab === 'log' ? 'active' : ''}
            onClick={() => setTab('log')}
            data-testid="tab-log"
          >
            <Icon id="log" /> Log
          </button>
          <button
            className={inspecting ? 'active' : ''}
            aria-pressed={inspecting}
            onClick={() => {
              setTab('board');
              setInspecting(!inspecting);
            }}
          >
            <Icon id="inspect" /> Look
          </button>
          <button data-testid="open-legend" onClick={() => setHelp('legend')}>
            <Icon id="book" /> Key
          </button>
        </nav>
      )}

      <footer className="controls">
        {state.gameOver ? (
          <GameOverPanel state={state}>
            {online && human >= 0 && (
              <button className="primary" data-testid="play-again" onClick={online.again}>
                Play again together
              </button>
            )}
            <button className={online ? '' : 'primary'} onClick={onExit}>
              {online ? 'Leave' : 'New game'}
            </button>
          </GameOverPanel>
        ) : !isHumanTurn ? (
          <div className="waiting" data-testid="waiting">
            <strong>
              {waitingFor} {stalled ? 'is away' : 'is playing…'}
            </strong>
            {lastLine && <span>{plainLogText(lastLine.text, map)}</span>}
            {stalled && human >= 0 && (
              <button data-testid="stand-in" onClick={() => online?.standIn(state.chooser)}>
                Let a bot play until {waitingFor} is back
              </button>
            )}
          </div>
        ) : inspecting ? (
          <div className="waiting">
            <strong>Tap any region to read about it</strong>
            <button onClick={() => setInspecting(false)}>Cancel</button>
          </div>
        ) : (
          <HumanControls
            state={state}
            legal={legal}
            mode={mode}
            human={human}
            setMode={setMode}
            doAction={doAction}
            back={<BackButtons state={state} trail={store.trail} goBack={goBack} />}
            askDecline={() => setModal({ kind: 'decline' })}
            showHelp={setHelp}
            onPoint={setHovered}
          />
        )}
      </footer>

      {help && <HelpSheet kind={help} onClose={() => setHelp(null)} />}

      {modal?.kind === 'conquest' && (
        <Dialog title="How will you take this region?" onClose={() => setModal(null)}>
          {modal.options.map((a, i) => (
            <button key={i} className="big" onClick={() => doAction(a)}>
              <b>{conquestLabel(a)}</b>
              {isConquest(a) && <span>{quoteText(a, conquestQuote(state, human, a))}</span>}
            </button>
          ))}
          <button className="big ghost" onClick={() => setModal(null)}>
            Cancel
          </button>
        </Dialog>
      )}
      {modal?.kind === 'decline' && (
        <Dialog title="Put your race in decline?" onClose={() => setModal(null)}>
          <p>
            Your turn ends after scoring. They stop attacking but keep earning coins where they
            stand, and you choose a new race next turn.
          </p>
          <button className="big warn" onClick={() => doAction({ type: 'decline' })}>
            <b>Go in decline</b>
          </button>
          <button className="big ghost" onClick={() => setModal(null)}>
            Keep fighting
          </button>
        </Dialog>
      )}
      {modal?.kind === 'player' && (
        <Dialog
          title={state.config.players[modal.player]?.name ?? 'Player'}
          onClose={() => setModal(null)}
        >
          <PlayerDetails state={state} player={modal.player} />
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
          <button
            className="big"
            onClick={() => store.setSpeed(store.speed === 'fast' ? 'normal' : 'fast')}
          >
            <b>
              {online ? 'Bots' : 'Opponents'} play{' '}
              {store.speed === 'fast' ? 'fast' : 'at normal speed'}
            </b>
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

/** Regions whose occupants differ from the previous position. */
function useRecentChanges(state: GameState): Set<number> {
  const before = useRef(state);
  const [recent, setRecent] = useState<Set<number>>(() => new Set());
  useEffect(() => {
    const old = before.current;
    before.current = state;
    const changed = state.regions.flatMap((r, i) => {
      const o = old.regions[i];
      return o && (o.owner !== r.owner || o.tokens !== r.tokens || o.inDecline !== r.inDecline)
        ? [i]
        : [];
    });
    if (changed.length > 0) setRecent(new Set(changed));
  }, [state]);
  return recent;
}

/** The cheapest sure conquest if there is one, otherwise the easiest roll. */
function conquestTag(state: GameState, human: number, actions: Action[]): RegionTag {
  const quotes = actions.filter(isConquest).map((a) => conquestQuote(state, human, a));
  const sure = quotes.filter((q) => q.roll === 0).map((q) => q.cost);
  if (sure.length > 0) return { kind: 'cost', value: Math.min(...sure) };
  if (quotes.length > 0) return { kind: 'roll', value: Math.min(...quotes.map((q) => q.roll)) };
  return { kind: 'swap' };
}

function explainRegion(state: GameState, map: GameMap, human: number, rid: number): string {
  const rs = state.regions[rid];
  if (map.regions[rid]?.terrain === 'chasm') return 'Nobody can enter an Abysmal Chasm.';
  if (rs?.owner === human && !rs.inDecline) return 'This region is already yours.';
  if (rs?.figures.some((f) => f.kind !== 'volcano')) return 'This region is immune to attack.';
  return 'You cannot reach this, or do not have enough troops for it.';
}

function quoteText(a: ConquestAction, q: ConquestQuote): string {
  const troops = `${q.cost} ${q.cost === 1 ? 'troop' : 'troops'}`;
  if (a.type === 'wispConquer' && q.roll === 0) return `Costs ${troops}, less whatever you roll`;
  if (q.roll === 0) return `Needs ${troops}, which you have`;
  return `Needs ${troops}: roll ${q.roll} or more (${Math.round(q.chance * 100)}% chance)`;
}

function conquestLabel(a: Action): string {
  if (a.type === 'wispConquer') return 'Roll the Will-o’-Wisps’ die';
  if (a.type === 'vampirize') return 'Turn the lone defender with Vampire';
  if (a.type === 'orbConquer')
    return `Turn the lone defender with the Shiny Orb${a.viaBag ? ' (from the Bag)' : ''}`;
  if (a.type !== 'finalConquest' && a.type !== 'conquer') return a.type;
  const extras: string[] = [];
  if (a.useSword) extras.push('the Killer Rabbit’s Sword');
  if (a.useSocks) extras.push('the Stinky Socks');
  if (a.useDoormat) extras.push('the Flying Doormat');
  if (a.bagAs === 'swordOfKillerRabbit') extras.push('the Bag as Sword');
  if (a.bagAs === 'stinkyTrollsSocks') extras.push('the Bag as Socks');
  if (a.bagAs === 'flyingDoormat') extras.push('the Bag as Doormat');
  const verb = a.type === 'finalConquest' ? 'Final attack: roll the die' : 'Conquer';
  return extras.length > 0 ? `${verb}, using ${extras.join(' and ')}` : verb;
}
