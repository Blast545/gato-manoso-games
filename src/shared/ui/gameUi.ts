// What a game brings to the shared screens: its rules, its look and its table.

import type { ComponentType, ReactNode } from 'react';
import type { GameId } from '../catalog';
import type { SeatView } from '../online/protocol';
import type { GameRules, GameTypes, TableConfig } from '../rules';
import type { TableStore } from '../store';

/** What an online game adds to the table. */
export interface OnlineTable {
  seats: SeatView[];
  connected: boolean;
  /** Let a bot play for someone who is away. */
  standIn: (seat: number) => void;
  /** Back to the lobby with the same players. */
  again: () => void;
  invite: () => void;
  /** Offered to spectators: play for someone who is away. */
  takeSeat: () => void;
}

export interface TableProps<G extends GameTypes> {
  /** Only shown while `store.state` is a position. */
  store: TableStore<G>;
  online?: OnlineTable;
  /** Leave the table; the game stays saved. */
  onMenu: () => void;
  /** Throw this game away. */
  onExit: () => void;
  onShowRules: () => void;
}

export interface StartProps {
  onStart: (config: TableConfig) => void;
  canResume: boolean;
  onResume: () => void;
  /** Go to an online game, taking a seat under this name if given. */
  onOpenRoom: (code: string, joinAs: string | null) => void;
}

export interface GameUi<G extends GameTypes> {
  id: GameId;
  rules: GameRules<G>;
  /** The screens before a game: the title and art around a panel. */
  Frame: ComponentType<{ children: ReactNode }>;
  /** The start screen: a new solo game, or `OnlineStart`. */
  Start: ComponentType<StartProps>;
  /** The lobby's picture of the table for this many players. */
  SeatsPreview: ComponentType<{ seats: number }>;
  Table: ComponentType<TableProps<G>>;
  RulesBook: ComponentType<{ onClose: () => void }>;
}
