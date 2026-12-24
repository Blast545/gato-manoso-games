// Choosing a race and power, and the Shadow Mimes' power swap.

import type { JSX } from 'react';
import { visibleCombos } from '../engine/actions';
import { POWERS, RACES } from '../engine/data';
import type { Action, GameState } from '../engine/types';
import { Creature } from './art/creatures';
import { Icon } from './art/Icon';
import type { HelpKind } from './Help';
import { Abilities, comboName } from './Players';

export function ComboPicker({
  state,
  legal,
  doAction,
  coins,
  color,
  showHelp,
}: {
  state: GameState;
  legal: Action[];
  doAction: (a: Action) => void;
  coins: number;
  color: string;
  showHelp: (h: HelpKind) => void;
}): JSX.Element {
  return (
    <div className="draft" data-testid="combo-picker">
      <div className="draft-head">
        <div>
          <h2>Choose your people</h2>
          <p>
            You have <b>{coins} coins</b>. The first is free; each one after it costs 1 more.
          </p>
        </div>
        <div className="draft-help">
          <button data-testid="help-races" onClick={() => showHelp('races')}>
            All races
          </button>
          <button data-testid="help-powers" onClick={() => showHelp('powers')}>
            All powers
          </button>
        </div>
      </div>
      <div className="cards">
        {visibleCombos(state).map((c) => {
          const action = legal.find((a) => a.type === 'pickCombo' && a.combo === c.index);
          const troops = RACES[c.banner].banner + (c.power ? POWERS[c.power].value : 0);
          return (
            <button
              key={c.index}
              className="card"
              disabled={!action}
              data-testid={`combo-${c.index}`}
              onClick={() => action && doAction(action)}
            >
              <span className="card-art" style={{ background: color }}>
                <Creature id={`race-${c.banner}`} />
                {c.power && (
                  <span className="card-power">
                    <Icon id={c.power} />
                  </span>
                )}
              </span>
              <span className="card-name">{comboName(c.banner, c.power)}</span>
              <span className="card-facts">
                <span>
                  <Icon id="troops" /> {troops} troops
                </span>
                <span className={c.cost === 0 ? 'price free' : 'price'}>
                  {c.cost === 0 ? 'Free' : `Costs ${c.cost}`}
                </span>
                {c.coins > 0 && <span className="bonus">+{c.coins} coins</span>}
              </span>
              <span className="card-text">
                <Abilities race={c.banner} power={c.power} />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function MimePicker({
  state,
  legal,
  doAction,
  back,
  color,
}: {
  state: GameState;
  legal: Action[];
  doAction: (a: Action) => void;
  back: JSX.Element;
  color: string;
}): JSX.Element {
  const combos = visibleCombos(state);
  const own = state.players[state.activePlayer]?.active?.power;
  return (
    <div className="draft">
      <div className="draft-head">
        <div>
          <h2>Mimic another power?</h2>
          <p>Your Shadow Mimes may swap {own ? POWERS[own].name : 'their power'} for one of these.</p>
        </div>
        <div className="draft-help">
          {back}
          <button className="primary" onClick={() => doAction({ type: 'mimeSkip' })}>
            Keep my power
          </button>
        </div>
      </div>
      <div className="cards">
        {legal.map((a) => {
          const c = a.type === 'mimeSwap' ? combos.find((x) => x.index === a.combo) : undefined;
          if (!c?.power) return null;
          return (
            <button key={c.index} className="card" onClick={() => doAction(a)}>
              <span className="card-art" style={{ background: color }}>
                <Icon id={c.power} className="card-icon" />
              </span>
              <span className="card-name">{POWERS[c.power].name}</span>
              <span className="card-facts">
                <span>from the {RACES[c.banner].name}</span>
              </span>
              <span className="card-text">
                <Abilities race={null} power={c.power} />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
