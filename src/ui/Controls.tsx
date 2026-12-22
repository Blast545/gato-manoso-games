// The command bar: one clear instruction, then the buttons that apply now.

import type { JSX, ReactNode } from 'react';
import { TERRAIN_NAMES } from '../engine/data';
import type { GameMap } from '../engine/maps';
import { getMap } from '../engine/setup';
import { computeTurnScore, getScores, totalScore } from '../engine/scoring';
import type { Action, GameState, Phase } from '../engine/types';
import { previousPhase } from '../engine/undo';
import type { Trail } from '../engine/undo';
import { Icon } from './art/Icon';
import { ComboPicker, MimePicker } from './Draft';
import { PLAYER_COLORS, regionLabel } from './glyphs';
import type { HelpKind } from './Help';
import { Abilities, RaceBadge, comboName } from './Players';
import { TerrainSwatch } from './RegionCard';

export type RegionMode =
  | { kind: 'none' }
  | { kind: 'action'; type: Action['type']; label: string };

const STEPS = ['Prepare', 'Conquer', 'Redeploy', 'Score'] as const;

const STEP_OF: Record<Phase, number> = {
  pickCombo: 0,
  mimeSwap: 0,
  volcanoPlace: 0,
  startTurn: 0,
  conquest: 1,
  balrogPlace: 1,
  redeploy: 2,
  declineRedeploy: 2,
  defenderRedeploy: 2,
  endOfTurn: 3,
  gameOver: 3,
};

function Steps({ phase }: { phase: Phase }): JSX.Element {
  return (
    <ol className="steps" aria-label="turn steps">
      {STEPS.map((s, i) => (
        <li key={s} className={i === STEP_OF[phase] ? 'now' : i < STEP_OF[phase] ? 'done' : ''}>
          {s}
        </li>
      ))}
    </ol>
  );
}

function Prompt({ title, children }: { title: string; children?: ReactNode }): JSX.Element {
  return (
    <div className="prompt">
      <strong>{title}</strong>
      {children && <span>{children}</span>}
    </div>
  );
}

const BACK_LABEL: Partial<Record<Phase, string>> = {
  pickCombo: 'Back to races',
  mimeSwap: 'Back to power swap',
  volcanoPlace: 'Move the Volcano',
  startTurn: 'Back to Prepare',
  conquest: 'Back to Conquer',
  balrogPlace: 'Move the Balrog',
  redeploy: 'Back to Redeploy',
  declineRedeploy: 'Back to Redeploy',
};

/** Take back the last move, or everything since the previous phase. */
export function BackButtons({
  state,
  trail,
  goBack,
}: {
  state: GameState;
  trail: Trail;
  goBack: (index: number) => void;
}): JSX.Element | null {
  const last = trail.states.length - 1;
  if (last < 0) {
    return trail.sealed ? (
      <span className="sealed" data-testid="sealed">
        A die roll or discovery can’t be undone.
      </span>
    ) : null;
  }
  const phase = previousPhase(trail, state);
  return (
    <>
      {phase && (
        <button data-testid="back-phase" onClick={() => goBack(phase.index)}>
          {BACK_LABEL[phase.phase] ?? 'Go back'}
        </button>
      )}
      {phase?.index !== last && (
        <button data-testid="undo" onClick={() => goBack(last)}>
          Undo
        </button>
      )}
    </>
  );
}

const plural = (n: number, one: string): string => `${n} ${one}${n === 1 ? '' : 's'}`;

export function HumanControls({
  state,
  legal,
  mode,
  human,
  setMode,
  doAction,
  back,
  askDecline,
  showHelp,
  onPoint,
}: {
  state: GameState;
  legal: Action[];
  mode: RegionMode;
  human: number;
  setMode: (m: RegionMode) => void;
  doAction: (a: Action) => void;
  /** The buttons that take moves back. */
  back: JSX.Element;
  askDecline: () => void;
  showHelp: (h: HelpKind) => void;
  onPoint: (region: number | null) => void;
}): JSX.Element {
  const has = (t: Action['type']): boolean => legal.some((a) => a.type === t);
  const me = state.players[human];
  const color = PLAYER_COLORS[human] ?? '#999';

  if (state.phase === 'pickCombo') {
    return (
      <ComboPicker
        state={state}
        legal={legal}
        doAction={doAction}
        coins={me?.coins ?? 0}
        color={color}
        showHelp={showHelp}
      />
    );
  }
  if (state.phase === 'mimeSwap') {
    return <MimePicker state={state} legal={legal} doAction={doAction} back={back} color={color} />;
  }

  const active = me?.active;
  const hand = active?.hand ?? 0;
  const modeButton = (type: Action['type'], label: string, hint: string): JSX.Element | null =>
    has(type) ? (
      <button key={type} onClick={() => setMode({ kind: 'action', type, label: hint })}>
        {label}
      </button>
    ) : null;

  let prompt: JSX.Element;
  let buttons: ReactNode = null;
  let below: ReactNode = null;

  if (mode.kind === 'action') {
    prompt = <Prompt title={mode.label}>Choose one of the lit regions.</Prompt>;
    buttons = <button onClick={() => setMode({ kind: 'none' })}>Cancel</button>;
  } else {
    switch (state.phase) {
      case 'volcanoPlace':
        prompt = <Prompt title="Place your Volcano">Your Flames enter the map from there.</Prompt>;
        break;
      case 'startTurn':
        prompt = (
          <Prompt title="Attack, or let your people decline?">
            Going in decline ends this turn, and you pick a new race on the next one.
          </Prompt>
        );
        buttons = (
          <>
            {has('decline') && (
              <button className="warn" onClick={askDecline}>
                <Icon id="moon" /> Go in decline
              </button>
            )}
            {modeButton('abandon', 'Abandon a region', 'Which region will you abandon?')}
            {modeButton('moveGreatAncient', 'Move the Ancient', 'Where should the Great Ancient go?')}
            {modeButton('rebornReplace', 'Revive a region', 'Which declined region comes back?')}
            <button
              className="primary"
              data-testid="begin-conquest"
              onClick={() => doAction({ type: 'beginConquest' })}
            >
              <Icon id="conquer" /> Ready troops
            </button>
          </>
        );
        break;
      case 'conquest': {
        const hammers = active?.hammerPool ?? 0;
        const targets = legal.some((a) => 'region' in a);
        prompt = (
          <Prompt
            title={`${plural(hand, 'troop')} ready${hammers > 0 ? ` and ${plural(hammers, 'hammer')}` : ''}`}
          >
            {targets
              ? 'Lit regions can be conquered. The tag shows the troops needed; a die means you must roll.'
              : 'Nothing more is within reach.'}
          </Prompt>
        );
        buttons = (
          <button
            className="primary"
            data-testid="end-conquest"
            onClick={() => doAction({ type: 'endConquest' })}
          >
            Stop conquering
          </button>
        );
        break;
      }
      case 'balrogPlace':
        prompt = <Prompt title="You woke the Balrog!">Send it to a neighboring region.</Prompt>;
        break;
      case 'redeploy':
      case 'declineRedeploy': {
        const left = state.phase === 'redeploy' ? hand : state.declineTombPool;
        const armor = me?.armorHand ?? 0;
        prompt = (
          <Prompt title={left > 0 ? `Place ${plural(left, 'more troop')}` : 'Arrange your defenses'}>
            {left > 0
              ? 'Tap your regions on the map, or use the + buttons.'
              : 'Move troops with − and +, then end your turn. Every region keeps at least one.'}
            {armor > 0 ? ` You also have ${plural(armor, 'armor')} to place.` : ''}
          </Prompt>
        );
        buttons = (
          <>
            {has('deployArmor') && modeButton('deployArmor', 'Place armor', 'Which region gets the armor?')}
            {has('endTurn') && (
              <button className="primary" data-testid="end-turn" onClick={() => doAction({ type: 'endTurn' })}>
                End turn
              </button>
            )}
          </>
        );
        below = <GarrisonEditor state={state} legal={legal} doAction={doAction} onPoint={onPoint} />;
        break;
      }
      case 'endOfTurn':
        prompt = (
          <Prompt title={`This turn earns ${plural(totalScore(computeTurnScore(state, human)), 'coin')}`}>
            Use any end-of-turn powers first, then collect.
          </Prompt>
        );
        buttons = (
          <>
            {modeButton('placeQueen', 'Place the Queen', 'Which region does the Queen protect?')}
            {modeButton('placeGhost', 'Place the Ghost', 'Which region does the Ghost protect?')}
            {modeButton('placeScepter', 'Use the Scepter', 'Which region earns double?')}
            {modeButton('placeRing', "Use Froggy's Ring", 'Where should the Ring go?')}
            {modeButton('altarDiscard', 'Offer at the Altar', 'Which declined region gives a token for 3 coins?')}
            <button
              className="primary"
              data-testid="finish-turn"
              onClick={() => doAction({ type: 'finishTurn' })}
            >
              <Icon id="coins" /> Collect coins
            </button>
          </>
        );
        break;
      case 'defenderRedeploy':
        prompt = (
          <Prompt title={`Your troops retreat: place ${state.pendingDefenders[0]?.tokens ?? 0}`}>
            Tap regions you still hold.
          </Prompt>
        );
        break;
      default:
        prompt = <Prompt title="…" />;
    }
  }

  return (
    <div className="command">
      {active && (
        <div className="own-race">
          <RaceBadge race={active.race} color={color} />
          <div>
            <strong>{comboName(active.race, active.power)}</strong>
            <span className="hand" aria-label={plural(hand, 'troop') + ' in hand'}>
              {Array.from({ length: Math.min(hand, 14) }, (_, i) => (
                <Icon key={i} id="troops" />
              ))}
              {hand === 0 && <span className="muted">No troops in hand</span>}
            </span>
          </div>
          <div className="own-abilities">
            <Abilities race={active.race} power={active.power} />
          </div>
        </div>
      )}
      <div className="order">
        <Steps phase={state.phase} />
        {prompt}
      </div>
      <div className="buttons">
        {mode.kind === 'none' && back}
        {buttons}
      </div>
      {below}
    </div>
  );
}

/** Per-region −/+ troop editor used during the redeployment phases. */
function GarrisonEditor({
  state,
  legal,
  doAction,
  onPoint,
}: {
  state: GameState;
  legal: Action[];
  doAction: (a: Action) => void;
  onPoint: (region: number | null) => void;
}): JSX.Element | null {
  const map = getMap(state);
  const step = (type: 'deploy' | 'withdraw', region: number): Action | undefined =>
    legal.find((a) => a.type === type && a.region === region && a.count === 1);
  const regions = [
    ...new Set(legal.flatMap((a) => (a.type === 'deploy' || a.type === 'withdraw' ? [a.region] : []))),
  ].sort((a, b) => a - b);
  if (regions.length === 0) return null;
  return (
    <div className="garrison" data-testid="garrison-editor" onPointerLeave={() => onPoint(null)}>
      {regions.map((region) => {
        const plus = step('deploy', region);
        const minus = step('withdraw', region);
        const terrain = (map.regions[region] as GameMap['regions'][number]).terrain;
        return (
          <div className="garrison-row" key={region} onPointerEnter={() => onPoint(region)}>
            <span className="garrison-name">
              <b>{regionLabel(region)}</b>
              <TerrainSwatch terrain={terrain} />
              <span>{TERRAIN_NAMES[terrain]}</span>
            </span>
            <button
              className="step"
              aria-label={`remove a token from region ${region}`}
              disabled={!minus}
              data-testid={`minus-${region}`}
              onClick={() => minus && doAction(minus)}
            >
              −
            </button>
            <span className="garrison-count">{state.regions[region]?.tokens ?? 0}</span>
            <button
              className="step"
              aria-label={`add a token to region ${region}`}
              disabled={!plus}
              data-testid={`plus-${region}`}
              onClick={() => plus && doAction(plus)}
            >
              +
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function GameOverPanel({
  state,
  onExit,
}: {
  state: GameState;
  onExit: () => void;
}): JSX.Element {
  const scores = getScores(state);
  const ranking = state.players
    .map((p, i) => ({ i, coins: p.coins, tokens: scores.tokensOnBoard[i] ?? 0 }))
    .sort((a, b) => b.coins - a.coins || b.tokens - a.tokens);
  const most = Math.max(1, ...ranking.map((r) => r.coins));
  const names = scores.winners.map((w) => state.config.players[w]?.name);
  const you = names.length === 1 && names[0] === 'You';
  return (
    <div className="gameover" data-testid="gameover">
      <div className="gameover-title">
        <Icon id="trophy" className="gold" />
        <h2>
          {names.join(' & ')} win{names.length > 1 || you ? '' : 's'}!
        </h2>
      </div>
      <ol className="scores">
        {ranking.map((row) => (
          <li key={row.i}>
            <span className="score-name">{state.config.players[row.i]?.name}</span>
            <span className="score-bar">
              <span style={{ width: `${(100 * row.coins) / most}%`, background: PLAYER_COLORS[row.i] }} />
            </span>
            <b>{plural(row.coins, 'coin')}</b>
          </li>
        ))}
      </ol>
      <button className="primary" onClick={onExit}>
        New game
      </button>
    </div>
  );
}
