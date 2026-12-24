// The clock, and how far along each number is.

import type { JSX } from 'react';
import { sealOn, stoppedOf } from '../engine/actions';
import type { GameState } from '../engine/types';
import { Icon } from './art/Icon';
import { numberColor, plural } from './looks';

export function Clock({ minutes }: { minutes: number }): JSX.Element {
  return (
    <div className={minutes <= 2 ? 'clock late' : 'clock'} role="img" aria-label={`${plural(minutes, 'minute')} to midnight`} data-testid="clock" data-minutes={minutes}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="47" className="rim" />
        <circle cx="50" cy="50" r="40" className="dial" />
        {/* the time that is left, back from twelve */}
        {minutes > 0 && (
          <path className="left" d={`M50 50V12A38 38 0 0 0 ${50 - 38 * Math.sin((minutes * Math.PI) / 30)} ${50 - 38 * Math.cos((minutes * Math.PI) / 30)}Z`} />
        )}
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d="M50 13v6" className="tick" transform={`rotate(${i * 30} 50 50)`} />
        ))}
        <path d="M50 50V29" className="hour" transform={`rotate(${-minutes / 2} 50 50)`} />
        <path d="M50 52V15" className="minute" style={{ transform: `rotate(${-minutes * 6}deg)` }} />
        <circle cx="50" cy="50" r="4" />
      </svg>
      <span><b>{minutes}</b> min</span>
    </div>
  );
}

export function Numbers({ state }: { state: GameState }): JSX.Element {
  return (
    <ul className="numbers" data-testid="numbers">
      {state.copies.map((copies, n) => {
        if (n === 0) return null;
        const stopped = stoppedOf(state, n);
        const seal = sealOn(state, n);
        const touchy = state.touchy.includes(n);
        const done = stopped === copies;
        const note = done
          ? 'finished'
          : `${copies - stopped} of ${copies} running${seal ? `, sealed until ${seal} numbers are finished` : ''}${touchy ? ', touchy' : ''}`;
        return (
          <li key={n} className={done ? 'done' : seal ? 'sealed' : ''} title={`${n}: ${note}`} aria-label={`${n}: ${note}`}>
            <b style={{ color: done ? undefined : numberColor(n) }}>{n}</b>
            <span className="pips">
              {Array.from({ length: copies / 2 }, (_, i) => (
                <i key={i} className={i < stopped / 2 ? 'off' : ''} style={{ background: numberColor(n) }} />
              ))}
            </span>
            {!done && seal !== null && <span className="mark seal">{seal}</span>}
            {!done && touchy && <span className="mark touchy"><Icon id="touchy" /></span>}
          </li>
        );
      })}
    </ul>
  );
}
