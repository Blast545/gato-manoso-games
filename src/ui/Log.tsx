import { useEffect, useRef } from 'react';
import type { JSX } from 'react';
import { TERRAIN_NAMES } from '../engine/data';
import type { GameMap } from '../engine/maps';
import type { LogEntry } from '../engine/types';
import { PLAYER_COLORS, regionLabel } from './glyphs';

const REGION_RE = /region (\d+)/;

/** Engine log lines, reworded for reading: named regions, "you" grammar. */
export function plainLogText(text: string, map: GameMap): string {
  return text
    .replace(REGION_RE, (whole, id: string) => {
      const terrain = map.regions[Number(id)]?.terrain;
      return terrain ? `${TERRAIN_NAMES[terrain]} ${regionLabel(Number(id))}` : whole;
    })
    .replace(/(\d+) (token|victory coin)\(s\)/, (_, n: string, noun: string) =>
      n === '1' ? `1 ${noun}` : `${n} ${noun}s`,
    )
    .replace(/ on map \S+ \((\d+ turns)\)/, ', $1')
    .replace(/\bYou's /, 'Your ')
    .replace(/\bYou (\w+)s\b(.*? and win)s\b/, 'You $1$2')
    .replace(/\bYou (\w+)s\b/, 'You $1');
}

/** Bot reasons name regions by engine id; the filler reason says nothing. */
function plainReason(reason: string | undefined): string | null {
  if (!reason || reason === 'only reasonable option' || reason === 'fallback') return null;
  return reason
    .replace(/#(\d+)/g, (_, id: string) => regionLabel(Number(id)))
    .replace('token(s)', 'troops');
}

export function Log({
  entries,
  map,
  onPoint,
  onOpen,
}: {
  entries: LogEntry[];
  map: GameMap;
  onPoint: (region: number | null) => void;
  onOpen: (region: number) => void;
}): JSX.Element {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [entries.length]);
  return (
    <div className="log" ref={ref} data-testid="game-log" onPointerLeave={() => onPoint(null)}>
      {entries.map((e, i) => {
        const id = REGION_RE.exec(e.text)?.[1];
        const region = id === undefined ? null : Number(id);
        const reason = plainReason(e.reason);
        const heading = e.player === null && e.text.startsWith('—');
        return (
          <div
            key={i}
            className={heading ? 'logline heading' : region === null ? 'logline' : 'logline pointing'}
            style={e.player !== null ? { borderLeftColor: PLAYER_COLORS[e.player] } : undefined}
            onPointerEnter={(ev) => {
              if (ev.pointerType === 'mouse') onPoint(region);
            }}
            onClick={() => {
              if (region !== null) onOpen(region);
            }}
          >
            {heading ? e.text.replaceAll('—', '').trim() : plainLogText(e.text, map)}
            {reason && <em className="logreason">{reason}</em>}
          </div>
        );
      })}
      {entries.length === 0 && <div className="logline">Nothing has happened yet.</div>}
      <span data-testid="log-count" hidden>
        {entries.length}
      </span>
    </div>
  );
}
