// The command bar: what to do now, in words, and the buttons for it.

import type { JSX, ReactNode } from 'react';
import { INDUSTRY_NAMES, incomeLevel } from '../engine/data';
import type { Industry } from '../engine/data';
import type { MainAction } from '../engine/explain';
import { ranking } from '../engine/queries';
import type { Action, GameState } from '../engine/types';
import { Icon } from './art/Icon';
import type { IconId } from './art/Icon';
import { Piece } from './art/Piece';
import { colorOf, signed } from './looks';
import type { Field, Plan } from './plan';
import { nameOf } from './Players';

export const MAIN_ACTIONS: readonly { type: MainAction; label: string; icon: IconId; hint: string }[] = [
  { type: 'build', label: 'Build', icon: 'factory', hint: 'Place an industry' },
  { type: 'network', label: 'Link', icon: 'train', hint: 'Canals and railways' },
  { type: 'sell', label: 'Sell', icon: 'sell', hint: 'Goods for beer' },
  { type: 'develop', label: 'Develop', icon: 'develop', hint: 'Skip weak tiles' },
  { type: 'loan', label: 'Loan', icon: 'loan', hint: '£30, income −3' },
  { type: 'scout', label: 'Scout', icon: 'scout', hint: '3 cards for 2 wild' },
];

export function ActionButtons({
  legal,
  onChoose,
  onRefused,
}: {
  legal: readonly Action[];
  onChoose: (type: MainAction) => void;
  /** Tapped although it is not possible: say why. */
  onRefused: (type: MainAction) => void;
}): JSX.Element {
  const open = new Set(legal.map((a) => a.type));
  return (
    <div className="actions">
      {MAIN_ACTIONS.map(({ type, label, icon, hint }) => {
        const possible = open.has(type);
        return (
          <button
            key={type}
            className={possible ? 'action' : 'action refused'}
            aria-disabled={!possible}
            data-testid={`action-${type}`}
            onClick={() => (possible ? onChoose(type) : onRefused(type))}
          >
            <Icon id={icon} />
            <span>
              <b>{label}</b>
              <small>{hint}</small>
            </span>
          </button>
        );
      })}
    </div>
  );
}

const PAY = 'Choose the card to pay with';

/** The question a plan is asking. */
export function question(state: GameState, plan: Plan, field: Field): string {
  if (field === 'card') return plan.type === 'pass' ? 'Choose the card to throw away' : PAY;
  switch (plan.type) {
    case 'build':
      return field === 'industry' ? 'What will you build here?' : 'Choose where to build';
    case 'network':
      return state.era === 'canal' ? 'Choose a canal to dig' : 'Choose a railway to lay';
    case 'moreNetwork':
      return 'Lay a second railway?';
    case 'develop':
      return 'Which tile will you skip?';
    case 'moreDevelop':
      return 'Skip a second tile?';
    case 'gift':
      return 'Gloucester’s gift: skip a tile for free';
    case 'sell':
      return field === 'merchant' ? 'Choose the merchant to sell to' : 'Choose what to sell';
    case 'moreSell':
      return field === 'merchant' ? 'Choose the merchant to sell to' : 'Sell anything else?';
    case 'take': {
      const kind = state.steps[0]?.kind;
      return `Choose where the ${kind === 'beer' ? 'beer' : kind === 'iron' ? 'iron' : 'coal'} comes from`;
    }
    case 'liquidate':
      return 'You cannot pay what you owe: give up a tile for half its cost';
    default:
      return PAY;
  }
}

/** Buttons for a choice between industries. */
export function IndustryChoice({
  options,
  levels,
  onChoose,
}: {
  options: ReadonlySet<string | number | null>;
  /** The level of the tile each choice is about. */
  levels: (industry: Industry) => number | undefined;
  onChoose: (industry: Industry | null) => void;
}): JSX.Element {
  return (
    <div className="choices">
      {([...options] as (Industry | null)[]).map((industry) => (
        <button
          key={industry ?? 'none'}
          data-testid={`industry-${industry ?? 'none'}`}
          onClick={() => onChoose(industry)}
        >
          {industry ? (
            <>
              <Piece id={industry} /> {INDUSTRY_NAMES[industry]}{' '}
              <span className="level">level {levels(industry)}</span>
            </>
          ) : (
            'None'
          )}
        </button>
      ))}
    </div>
  );
}

export function Prompt({
  title,
  detail,
  aside,
  children,
}: {
  title: ReactNode;
  detail?: ReactNode;
  /** Small buttons beside the title. */
  aside?: ReactNode;
  children?: ReactNode;
}): JSX.Element {
  return (
    <div className="prompt">
      <div className="prompt-head">
        <h2 aria-live="polite" data-testid="prompt">
          {title}
        </h2>
        {aside && <div className="steps">{aside}</div>}
      </div>
      {detail && <p className="muted">{detail}</p>}
      {children}
    </div>
  );
}

const PLACES = ['1st', '2nd', '3rd', '4th'];

export function GameOver({ state, children }: { state: GameState; children: ReactNode }): JSX.Element {
  const groups = ranking(state);
  const winners = groups[0] ?? [];
  const verb = winners.length > 1 ? 'share the win' : winners.some((w) => nameOf(state, w) === 'You') ? 'win' : 'wins';
  let place = 0;
  return (
    <div className="over" data-testid="game-over">
      <h2>
        <Icon id="trophy" className="gold" /> {winners.map((w) => nameOf(state, w)).join(' and ')} {verb}
      </h2>
      <table>
        <thead>
          <tr>
            <th />
            <th>Canal Era</th>
            <th>Rail Era</th>
            <th>Income</th>
            <th>Points</th>
          </tr>
        </thead>
        <tbody>
          {groups.flatMap((group) => {
            const label = PLACES[place];
            place += group.length;
            return group.map((p) => {
              const [canal, rail] = [state.scores.canal?.[p], state.scores.rail?.[p]];
              const me = state.players[p];
              return (
                <tr key={p}>
                  <th style={{ color: colorOf(p) }}>
                    {label} {nameOf(state, p)}
                  </th>
                  <td>{(canal?.links ?? 0) + (canal?.tiles ?? 0)}</td>
                  <td>{(rail?.links ?? 0) + (rail?.tiles ?? 0)}</td>
                  <td>{signed(incomeLevel(me?.income ?? 0))}</td>
                  <td>
                    <b>{me?.vp}</b>
                  </td>
                </tr>
              );
            });
          })}
        </tbody>
      </table>
      <div className="choices">{children}</div>
    </div>
  );
}
