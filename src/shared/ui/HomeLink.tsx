import type { JSX } from 'react';

/** The way back to the main page, for the corner of a game's start screen. */
export function HomeLink(): JSX.Element {
  return (
    <a className="home-link" href="/" data-testid="all-games">
      All games
    </a>
  );
}
