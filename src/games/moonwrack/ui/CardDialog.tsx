// One card up close, with a button for everything the player may do with it.
// The buttons come from the legal actions; nothing is judged here.

import { useState } from 'react';
import type { JSX } from 'react';
import { Dialog } from 'gato-manoso-template/ui/Dialog';
import { cardOf } from '../engine/data';
import { COMMON } from '../engine/data';
import type { Common } from '../engine/data';
import { costFor, isUncovered, payment, pointsFrom, shortage } from '../engine/queries';
import type { Action, GameState } from '../engine/types';
import { inWords } from '../engine/words';
import { CardArt } from './art/CardArt';
import { EssenceIcon } from './art/Essence';
import { kindOf } from './CardTile';
import { Effects, Pips } from './Effects';

type Use = Extract<Action, { type: 'use' }>;
type Scrap = Extract<Action, { type: 'scrap' }>;

export function CardDialog({
  id,
  state,
  human,
  legal,
  onAct,
  onClose,
}: {
  id: string;
  state: GameState;
  human: number;
  legal: Action[];
  onAct: (action: Action) => void;
  onClose: () => void;
}): JSX.Element {
  const card = cardOf(id);
  const me = state.players[human];
  const owner = state.players.findIndex((p) => p.table.includes(id) || p.wrecker === id || p.lantern === id);
  const holder = state.players[owner];
  const points = holder ? pointsFrom(state, holder, id) : (card.points ?? 0);
  const lamps = state.lamps[id] ?? 0;
  const mine = legal.filter((a) => ('card' in a ? a.card === id : 'lantern' in a && a.lantern === id));
  const scraps = mine.filter((a) => a.type === 'scrap');
  const answer = mine.find((a) => a.type === 'shelter' || a.type === 'overboard');
  const uses = mine.filter((a) => a.type === 'use');
  const buyable = !holder && (card.group === 'curio' ? me?.hand.includes(id) : card.group === 'landmark' || card.group === 'figurehead');
  const cost = me && buyable ? costFor(me, card) : card.cost;
  const buy = mine.find((a) => a.type === 'play' || a.type === 'claim');
  const paid = me && buyable ? payment(me.purse, cost) : null;

  return (
    <Dialog title={card.name} onClose={onClose}>
      <div className="closeup">
        <div className="closeup-art">
          <CardArt id={id} lamps={lamps} />
        </div>
        <p className="closeup-facts">
          <span className="muted">{kindOf(id)}</span>
          {points > 0 && <b className="gold">{points} {points === 1 ? 'point' : 'points'}</b>}
          {buyable && <span>Costs <Pips of={cost} /></span>}
          {state.stowed[id] && <span>For the next hour <Pips of={state.stowed[id]} /></span>}
        </p>
        <Effects card={card} />
      </div>

      {buy && paid && (
        <button className="big primary do" onClick={() => onAct(buy)}>
          <b>{buy.type === 'play' ? 'Play it' : 'Claim it'}</b>
          <span>pays <Pips of={paid} zero="nothing" /></span>
        </button>
      )}
      {answer && (
        <button className="big primary do" onClick={() => onAct(answer)}>
          <b>{answer.type === 'shelter' ? 'Shelter here' : 'Throw it overboard'}</b>
          <span>{answer.type === 'shelter' ? 'The card is tired, and the storm' : 'You get nothing for it, but the storm'} misses you</span>
        </button>
      )}
      {!buy && !answer && buyable && me && (
        <p className="closeup-why muted">
          {!isUncovered(state, id)
            ? `Under water until hour ${card.depth ?? 0}.`
            : paid
              ? 'You can afford it on your turn.'
              : `You still need ${inWords(shortage(me.purse, cost))}.`}
        </p>
      )}
      {(card.powers ?? []).map((_, power) => {
        const options = uses.filter((a) => a.power === power);
        return options.length > 0 && <UseIt key={power} options={options} onAct={onAct} />;
      })}
      {scraps.length > 0 && <ScrapIt options={scraps} onAct={onAct} />}
      {mine.map(
        (a) =>
          (a.type === 'retire' || a.type === 'lantern') && (
            <button key={a.type} className="big primary do" onClick={() => onAct(a)}>
              <b>{a.type === 'lantern' ? 'Take this lantern' : 'Retire with this lantern'}</b>
              {a.type === 'retire' && <span>You are done for this hour and draw a curio</span>}
            </button>
          ),
      )}
      <button className="big ghost" onClick={onClose}>
        Close
      </button>
    </Dialog>
  );
}

const distinct = <T,>(items: (T | undefined)[]): T[] => [
  ...new Set(items.filter((x): x is T => x !== undefined)),
];

/** Break a curio up, for a pearl or for any two other essences. */
function ScrapIt({ options, onAct }: { options: Scrap[]; onAct: (action: Action) => void }): JSX.Element {
  const [one, setOne] = useState<Common | undefined>(undefined);
  const [two, setTwo] = useState<Common | undefined>(undefined);
  const pearl = options.find((a) => a.into === 'pearl');
  const pair = options.find(
    ({ into }) => into !== 'pearl' && ((into[0] === one && into[1] === two) || (into[0] === two && into[1] === one)),
  );
  return (
    <div className="use">
      <Choice label="Scrap for" options={COMMON} value={one} onChange={setOne} />
      <Choice label="and" options={COMMON} value={two} onChange={setTwo} />
      <div className="closeup-row">
        <button className="big do" disabled={!pair} onClick={() => pair && onAct(pair)}>
          <b>Scrap it</b>
          <span>for those two</span>
        </button>
        {pearl && (
          <button className="big do" onClick={() => onAct(pearl)}>
            <b>Scrap it</b>
            <span>for <Pips of={{ pearl: 1 }} /></span>
          </button>
        )}
      </div>
    </div>
  );
}

/** One power, with its choices to make first. */
function UseIt({ options, onAct }: { options: Use[]; onAct: (action: Action) => void }): JSX.Element {
  const [first] = options;
  const pays = distinct(options.map((a) => a.pay));
  const takes = distinct(options.map((a) => a.take));
  const wakes = distinct(options.map((a) => a.wake));
  const [pay, setPay] = useState<Common | undefined>(pays.length === 1 ? pays[0] : undefined);
  const [take, setTake] = useState<Common | undefined>(undefined);
  const [wake, setWake] = useState<string | undefined>(wakes.length === 1 ? wakes[0] : undefined);
  const chosen = options.find((a) => a.pay === pay && a.take === take && a.wake === wake);
  const power = cardOf(first?.card ?? '').powers?.[first?.power ?? 0];
  return (
    <div className="use">
      {pays.length > 0 && <Choice label={`Pay ${power?.payOne ?? ''}`} options={pays} value={pay} onChange={setPay} />}
      {takes.length > 1 && <Choice label={`Gain ${power?.gainOne ?? ''}`} options={takes} value={take} onChange={setTake} />}
      {wakes.length > 0 && (
        <div className="choice" role="group" aria-label="Wake">
          <span>Wake</span>
          {wakes.map((id) => (
            <button key={id} className={wake === id ? 'active' : ''} aria-pressed={wake === id} onClick={() => setWake(id)}>
              {cardOf(id).name}
            </button>
          ))}
        </div>
      )}
      <button className="big primary do" disabled={!chosen} onClick={() => chosen && onAct(chosen)}>
        <b>Use it</b>
        {power && <span className="use-what"><Effects card={{ ...cardOf(first?.card ?? ''), harvest: [], passives: [], powers: [power] }} /></span>}
      </button>
    </div>
  );
}

function Choice({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly Common[];
  value: Common | undefined;
  onChange: (essence: Common) => void;
}): JSX.Element {
  return (
    <div className="choice" role="group" aria-label={label}>
      <span>{label}</span>
      {options.map((e) => (
        <button key={e} className={value === e ? 'active' : ''} aria-pressed={value === e} aria-label={e} onClick={() => onChange(e)}>
          <EssenceIcon id={e} />
        </button>
      ))}
    </div>
  );
}
