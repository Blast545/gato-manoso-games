// A player's own board: the next tile of each industry and what is behind it.

import type { JSX } from 'react';
import { INDUSTRIES, INDUSTRY_NAMES, TILES, tileSpec } from '../engine/data';
import type { Era, TileSpec } from '../engine/data';
import type { Player } from '../engine/types';
import { Icon } from './art/Icon';
import { INDUSTRY_ICONS } from './looks';

/** What a tile costs, needs and gives, in words for a screen reader too. */
function Facts({ spec }: { spec: TileSpec }): JSX.Element {
  return (
    <span className="facts">
      <span title="Cost">£{spec.cost}</span>
      {spec.coal > 0 && (
        <span title="Coal needed">
          <i className="cube coal" /> {spec.coal}
        </span>
      )}
      {spec.iron > 0 && (
        <span title="Iron needed">
          <i className="cube iron" /> {spec.iron}
        </span>
      )}
      {spec.beer > 0 && (
        <span title="Beer needed to sell">
          <Icon id="beer" /> {spec.beer}
        </span>
      )}
      <span className="gain" title="Points when it scores">
        <Icon id="laurels" /> {spec.vp}
      </span>
      <span className="gain" title="Steps up the income track">
        <Icon id="income" /> +{spec.income}
      </span>
      {spec.stock > 0 && <span className="muted">holds {spec.stock}</span>}
    </span>
  );
}

export function Mat({ player, era }: { player: Player; era: Era }): JSX.Element {
  return (
    <ul className="mat">
      {INDUSTRIES.map((industry) => {
        const left = player.mat[industry];
        const level = left[0];
        const spec = level === undefined ? null : tileSpec(industry, level);
        return (
          <li key={industry}>
            <Icon id={INDUSTRY_ICONS[industry]} className="mat-icon" />
            <div>
              <strong>
                {INDUSTRY_NAMES[industry]}
                {level !== undefined && <span className="level">level {level}</span>}
                {spec?.only === 'canal' && era === 'rail' && <span className="late">too old, develop</span>}
                {spec?.only === 'rail' && era === 'canal' && <span className="late">Rail Era only</span>}
              </strong>
              {spec ? (
                <Facts spec={spec} />
              ) : (
                <span className="muted">All built</span>
              )}
              <span className="stack" aria-label={`${left.length} tiles left`}>
                {TILES[industry].flatMap((t, i) => {
                  const have = left.filter((l) => l === i + 1).length;
                  return Array.from({ length: t.count }, (_, k) => (
                    <i key={`${i}-${k}`} className={k < t.count - have ? 'gone' : ''}>
                      {i + 1}
                    </i>
                  ));
                })}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
