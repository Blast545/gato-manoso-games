import { useEffect, useRef } from 'react';
import type { JSX } from 'react';
import type { GameState, LogEntry } from '../engine/types';
import { colorOf } from './art/palette';
import { nameOf } from './Players';

export function LogLine({ entry, state }: { entry: LogEntry; state: GameState }): JSX.Element {
  if (entry.player === null) return <>{entry.text}</>;
  return (
    <>
      <b style={{ color: colorOf(entry.player) }}>{nameOf(state, entry.player)}</b> {entry.text}
      {entry.reason && <span className="muted"> {entry.reason}</span>}
    </>
  );
}

export function Log({ entries, state }: { entries: LogEntry[]; state: GameState }): JSX.Element {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [entries.length]);
  return (
    <div className="log" ref={ref} data-testid="game-log">
      {entries.map((entry, i) => (
        <p key={i} className={entry.player === null ? 'heading' : undefined}>
          <LogLine entry={entry} state={state} />
        </p>
      ))}
    </div>
  );
}
