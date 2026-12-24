// What a card does, in short lines of words and essence icons, written from
// the same data that the engine carries out.

import type { JSX, ReactNode } from 'react';
import { ESSENCES } from '../engine/data';
import type { Bundle, Card, Counted, Essence, Harvest, Passive, Power } from '../engine/data';
import { amount, sizeOf } from '../engine/queries';
import { inWords } from '../engine/words';
import { EssenceIcon } from './art/Essence';

const ONE: Record<Counted, string> = {
  creature: 'creature',
  device: 'device',
  keepsake: 'keepsake',
  landmark: 'landmark',
  figurehead: 'figurehead',
};
const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** Up to three icons, or a number and one. */
export function Pips({ of, zero = 'free' }: { of: Bundle; zero?: string }): JSX.Element {
  if (sizeOf(of) === 0) return <span className="pips">{zero}</span>;
  return (
    <span className="pips" role="img" aria-label={inWords(of)}>
      {ESSENCES.map((e) => {
        const n = amount(of, e);
        if (n === 0) return null;
        return (
          <span key={e} className="pip">
            {n > 3 ? (
              <>
                {n}
                <EssenceIcon id={e} />
              </>
            ) : (
              Array.from({ length: n }, (_, i) => <EssenceIcon key={i} id={e} />)
            )}
          </span>
        );
      })}
    </span>
  );
}

const PLURAL: Record<Essence, string> = {
  ember: 'embers', brine: 'brine', moss: 'moss', gloam: 'gloam', pearl: 'pearls',
};

function HarvestLine({ gain, per }: Harvest): JSX.Element {
  return (
    <p>
      <b>Hourly</b> <Pips of={gain} />
      {per &&
        ` for every ${per.each === 1 ? per.essence : `${per.each} ${PLURAL[per.essence]}`} you hold, up to ${per.max} times`}
    </p>
  );
}

function PowerLine({ power }: { power: Power }): JSX.Element {
  const costs: ReactNode[] = [];
  if (power.pay) costs.push(<Pips key="pay" of={power.pay} />);
  if (power.payOne) costs.push(<span key="one">{power.payOne} of one kind</span>);
  const gives: ReactNode[] = [];
  if (power.gain) gives.push(<span key="gain">gain <Pips of={power.gain} /></span>);
  if (power.gainOne) gives.push(<span key="gainOne">gain {power.gainOne} of any one kind</span>);
  if (power.lamps) gives.push(<span key="lamps">light {power.lamps === 1 ? 'a lamp' : `${power.lamps} lamps`} here</span>);
  if (power.stow) gives.push(<span key="stow">put <Pips of={power.stow} /> on this for the next hour</span>);
  if (power.draw) gives.push(<span key="draw">draw {power.draw === 1 ? 'a curio' : `${power.draw} curios`}</span>);
  if (power.wake) gives.push(<span key="wake">wake a tired {power.wake === 'any' ? 'card' : ONE[power.wake]}</span>);
  if (power.storm) gives.push(<span key="storm">storm {power.storm}</span>);
  return (
    <p>
      <b>{power.tires === false ? 'Any time' : 'Use'}</b>{' '}
      {costs.length > 0 && <>pay {costs}: </>}
      {gives.map((give, i) => (
        <span key={i}>
          {i > 0 && ', '}
          {give}
        </span>
      ))}
    </p>
  );
}

function PassiveLine({ passive }: { passive: Passive }): JSX.Element {
  switch (passive.type) {
    case 'ward':
      return <p><b>Shelter</b> tire this to escape a storm</p>;
    case 'less':
      return <p><b>{capital(ONE[passive.what])}s</b> cost you <Pips of={passive.off} /> less</p>;
    case 'onPlay':
      return <p><b>Playing a {ONE[passive.what]}</b> gain <Pips of={passive.gain} /></p>;
    case 'onScrap':
      return <p><b>Scrapping</b> gain <Pips of={passive.gain} /> more</p>;
  }
}

export function Effects({ card }: { card: Card }): JSX.Element {
  const { harvest = [], powers = [], passives = [], pointsPer } = card;
  const none = harvest.length + powers.length + passives.length === 0 && !pointsPer;
  return (
    <div className="effects">
      {pointsPer && (
        <p>
          <b>{pointsPer.points} point</b> for each {ONE[pointsPer.what]} you have
        </p>
      )}
      {harvest.map((h, i) => <HarvestLine key={`h${i}`} {...h} />)}
      {powers.map((power, i) => (
        <div key={`p${i}`}>
          {i > 0 && powers[i]?.tires !== false && powers[i - 1]?.tires !== false && <span className="or">or</span>}
          <PowerLine power={power} />
        </div>
      ))}
      {passives.map((passive, i) => <PassiveLine key={`x${i}`} passive={passive} />)}
      {none && <p className="muted">Worth its points</p>}
    </div>
  );
}
