// Game store: holds the authoritative GameState, replays saves, drives bot
// turns, and auto-saves (config + action log) to localStorage after every
// action. The UI contains no rules logic — it only dispatches engine actions.

import { useCallback, useEffect, useRef, useState } from 'react';
import { applyAction, getLegalActions } from '../engine/actions';
import { createInitialState } from '../engine/setup';
import { EMPTY_TRAIL, extendTrail } from '../engine/undo';
import type { Trail } from '../engine/undo';
import { getVisibleState } from '../engine/visibility';
import { chooseAction } from '../bots/heuristic';
import type { Action, GameConfig, GameState, LogEntry } from '../engine/types';

const SAVE_KEY = 'swu-save-v1';
const SPEED_KEY = 'swu-speed';

export type BotSpeed = 'normal' | 'fast';

/** Pause before a bot acts: long enough on conquests to follow the attack. */
function botDelay(speed: BotSpeed, phase: GameState['phase']): number {
  if (speed === 'fast') return 120;
  if (phase === 'conquest') return 850;
  if (phase === 'pickCombo' || phase === 'startTurn') return 600;
  return 220;
}

function loadSpeed(): BotSpeed {
  try {
    return localStorage.getItem(SPEED_KEY) === 'fast' ? 'fast' : 'normal';
  } catch {
    return 'normal';
  }
}

export interface SaveData {
  config: GameConfig;
  actions: Action[];
  reasons: (string | null)[];
}

export interface GameStore {
  state: GameState | null;
  uiLog: LogEntry[];
  humanSeat: number;
  startGame: (config: GameConfig) => void;
  dispatch: (action: Action) => void;
  /** The human's moves that can still be taken back. */
  trail: Trail;
  /** Return to a position on the trail. */
  goBack: (index: number) => void;
  resign: () => void;
  speed: BotSpeed;
  setSpeed: (speed: BotSpeed) => void;
}

export function loadSave(): SaveData | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as SaveData;
    if (!data.config || !Array.isArray(data.actions)) return null;
    return data;
  } catch {
    return null;
  }
}

export function clearSave(): void {
  localStorage.removeItem(SAVE_KEY);
}

/** Everything that changes when a move is made or taken back. */
interface Table {
  state: GameState;
  log: LogEntry[];
  trail: Trail;
}

function newTable(config: GameConfig): Table {
  const state = createInitialState(config, config.seed);
  return { state, log: [...state.log], trail: EMPTY_TRAIL };
}

function play(table: Table, action: Action, reason: string | null): Table {
  const before = table.state;
  const state = applyAction(before, action);
  const added = state.log
    .slice(before.log.length)
    .map((entry, i) => (reason && i === 0 ? { ...entry, reason } : entry));
  return {
    state,
    log: [...table.log, ...added],
    trail: extendTrail(table.trail, before, action, state),
  };
}

function replay(save: SaveData): Table {
  return save.actions.reduce(
    (table, action, i) => play(table, action, save.reasons[i] ?? null),
    newTable(save.config),
  );
}

export function useGame(initialSave: SaveData | null): GameStore {
  const saveRef = useRef<SaveData | null>(initialSave);
  const [table, setTable] = useState<Table | null>(() => {
    if (!initialSave) return null;
    try {
      return replay(initialSave);
    } catch {
      clearSave();
      saveRef.current = null;
      return null;
    }
  });
  // The latest table, so two moves in one frame build on each other.
  const tableRef = useRef(table);
  const [speed, setSpeedState] = useState<BotSpeed>(loadSpeed);
  const state = table?.state ?? null;

  const humanSeat = saveRef.current?.config.players.findIndex((p) => p.controller === 'human') ?? 0;

  /** Show a table and save the game that led to it. */
  const commit = useCallback((next: Table | null, save: SaveData | null) => {
    tableRef.current = next;
    saveRef.current = save;
    setTable(next);
    if (!save) return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch {
      // Storage full or unavailable: the game continues unsaved.
    }
  }, []);

  const startGame = useCallback(
    (config: GameConfig) => commit(newTable(config), { config, actions: [], reasons: [] }),
    [commit],
  );

  const dispatchInternal = useCallback(
    (action: Action, reason: string | null) => {
      const current = tableRef.current;
      const save = saveRef.current;
      if (!current || !save || current.state.gameOver) return;
      commit(play(current, action, reason), {
        config: save.config,
        actions: [...save.actions, action],
        reasons: [...save.reasons, reason],
      });
    },
    [commit],
  );

  const dispatch = useCallback(
    (action: Action) => dispatchInternal(action, null),
    [dispatchInternal],
  );

  const goBack = useCallback(
    (index: number) => {
      const current = tableRef.current;
      const save = saveRef.current;
      const target = current?.trail.states[index];
      if (!current || !save || !target) return;
      const kept = save.actions.length - (current.trail.states.length - index);
      commit(
        {
          state: target,
          log: current.log.slice(0, target.log.length),
          trail: { ...current.trail, states: current.trail.states.slice(0, index) },
        },
        {
          config: save.config,
          actions: save.actions.slice(0, kept),
          reasons: save.reasons.slice(0, kept),
        },
      );
    },
    [commit],
  );

  const resign = useCallback(() => {
    clearSave();
    commit(null, null);
  }, [commit]);

  const setSpeed = useCallback((next: BotSpeed) => {
    setSpeedState(next);
    try {
      localStorage.setItem(SPEED_KEY, next);
    } catch {
      // Storage unavailable: the choice lasts until the page closes.
    }
  }, []);

  // Bot driver: whenever it's a bot's turn to choose, decide after a short
  // delay so the log is followable.
  useEffect(() => {
    if (!state || state.gameOver) return;
    const chooser = state.chooser;
    const controller = state.config.players[chooser]?.controller;
    if (controller !== 'bot') return;
    const timer = window.setTimeout(() => {
      const visible = getVisibleState(state, chooser);
      let decision;
      try {
        decision = chooseAction(visible, chooser);
      } catch {
        // Absolute fallback: the bot must never stall the game.
        const legal = getLegalActions(state);
        if (legal.length === 0) return;
        decision = { action: legal[0] as Action, reason: 'fallback' };
      }
      dispatchInternal(decision.action, decision.reason);
    }, botDelay(speed, state.phase));
    return () => window.clearTimeout(timer);
  }, [state, speed, dispatchInternal]);

  return {
    state,
    uiLog: table?.log ?? [],
    humanSeat,
    startGame,
    dispatch,
    trail: table?.trail ?? EMPTY_TRAIL,
    goBack,
    resign,
    speed,
    setSpeed,
  };
}
