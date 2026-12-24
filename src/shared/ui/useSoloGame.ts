// Game store: holds the authoritative position, replays saves, drives bot
// turns, and auto-saves (config + action log) to localStorage after every
// action. The UI contains no rules logic — it only dispatches actions.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GameInfo } from '../catalog';
import type { BotSpeed, GameRules, GameTypes, Table, TableConfig } from '../rules';
import type { TableStore } from '../store';

function loadSpeed(speedKey: string): BotSpeed {
  try {
    return localStorage.getItem(speedKey) === 'fast' ? 'fast' : 'normal';
  } catch {
    return 'normal';
  }
}

export interface SaveData<G extends GameTypes> {
  config: TableConfig;
  actions: G['Action'][];
  reasons: (string | null)[];
}

export interface SoloStore<G extends GameTypes> extends TableStore<G> {
  startGame: (config: TableConfig) => void;
  /** Throw the game away. */
  resign: () => void;
}

function loadSave<G extends GameTypes>(saveKey: string): SaveData<G> | null {
  try {
    const raw = localStorage.getItem(saveKey);
    if (!raw) return null;
    const data = JSON.parse(raw) as SaveData<G>;
    if (!data.config || !Array.isArray(data.actions)) return null;
    return data;
  } catch {
    return null;
  }
}

function replay<G extends GameTypes>(rules: GameRules<G>, save: SaveData<G>): Table<G> {
  return save.actions.reduce<Table<G>>(
    (table, action, i) => rules.play(table, action, save.reasons[i] ?? null),
    rules.newTable(save.config),
  );
}

export function useSoloGame<G extends GameTypes>(
  rules: GameRules<G>,
  { saveKey, speedKey }: GameInfo,
): SoloStore<G> {
  const [initial] = useState(() => {
    const save = loadSave<G>(saveKey);
    if (!save) return null;
    try {
      return { save, table: replay(rules, save) };
    } catch {
      localStorage.removeItem(saveKey);
      return null;
    }
  });
  const saveRef = useRef(initial?.save ?? null);
  const [table, setTable] = useState(initial?.table ?? null);
  // The latest table, so two moves in one frame build on each other.
  const tableRef = useRef(table);
  const [speed, setSpeedState] = useState<BotSpeed>(() => loadSpeed(speedKey));

  const humanSeat = saveRef.current?.config.players.findIndex((p) => p.controller === 'human') ?? 0;

  /** Show a table and save the game that led to it. */
  const commit = useCallback((next: Table<G> | null, save: SaveData<G> | null) => {
    tableRef.current = next;
    saveRef.current = save;
    setTable(next);
    if (!save) return;
    try {
      localStorage.setItem(saveKey, JSON.stringify(save));
    } catch {
      // Storage full or unavailable: the game continues unsaved.
    }
  }, [saveKey]);

  const startGame = useCallback(
    (config: TableConfig) => commit(rules.newTable(config), { config, actions: [], reasons: [] }),
    [commit, rules],
  );

  const dispatchInternal = useCallback(
    (action: G['Action'], reason: string | null) => {
      const current = tableRef.current;
      const save = saveRef.current;
      if (!current || !save || rules.toMove(current.state) === null) return;
      commit(rules.play(current, action, reason), {
        config: save.config,
        actions: [...save.actions, action],
        reasons: [...save.reasons, reason],
      });
    },
    [commit, rules],
  );

  const dispatch = useCallback(
    (action: G['Action']) => dispatchInternal(action, null),
    [dispatchInternal],
  );

  const goBack = useCallback(
    (index: number) => {
      const current = tableRef.current;
      const save = saveRef.current;
      const target = current && rules.rewind(current, index);
      if (!current || !save || !target) return;
      const kept = save.actions.length - (current.trail.states.length - index);
      commit(target, {
        config: save.config,
        actions: save.actions.slice(0, kept),
        reasons: save.reasons.slice(0, kept),
      });
    },
    [commit, rules],
  );

  const resign = useCallback(() => {
    localStorage.removeItem(saveKey);
    commit(null, null);
  }, [commit, saveKey]);

  const setSpeed = useCallback((next: BotSpeed) => {
    setSpeedState(next);
    try {
      localStorage.setItem(speedKey, next);
    } catch {
      // Storage unavailable: the choice lasts until the page closes.
    }
  }, [speedKey]);

  // Bot driver: whenever it's a bot's turn to choose, decide after a short
  // delay so the log is followable.
  useEffect(() => {
    if (!table) return;
    const seat = rules.toMove(table.state) ?? -1;
    if (saveRef.current?.config.players[seat]?.controller !== 'bot') return;
    const timer = window.setTimeout(() => {
      const decision = rules.decide(table.state);
      if (decision) dispatchInternal(decision.action, decision.reason);
    }, rules.botDelay(speed, table.state));
    return () => window.clearTimeout(timer);
  }, [table, speed, rules, dispatchInternal]);

  const trail = useMemo(
    () => ({
      states: table?.trail.states.map((s) => rules.step(s)) ?? [],
      sealed: table?.trail.sealed ?? false,
    }),
    [table, rules],
  );

  return {
    state: table?.state ?? null,
    uiLog: table?.log ?? [],
    humanSeat,
    startGame,
    dispatch,
    trail,
    goBack,
    resign,
    speed,
    setSpeed,
  };
}
