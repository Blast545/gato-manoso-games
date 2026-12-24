// The rules: which moves there are, and what they do. `applyAction` never
// changes the position it is given. Rulings [T#]: docs/tickingpost/RULES.md.

import { KEY_TICKS, COST, PARCELS, TOOLS, parcelOf } from './data';
import type { ToolId } from './data';
import { captain, openParcel } from './setup';
import type { Action, Box, Cog, GameState, Happening, ToolAction, ToolSource } from './types';

export const cloneState = (state: GameState): GameState => structuredClone(state);

// -------------------------------------------------------------- questions

/** Everyone can read this cog's number. */
export const isOpen = (cog: Cog): boolean => cog.stopped || cog.inked;

/** The seal that still keeps a number shut. */
export const sealOn = (state: GameState, n: number): number | null => {
  const seal = state.seals.find((s) => s.n === n);
  return seal && state.finished.length < seal.after ? seal.after : null;
};

/** Running cogs of a player, by number. Only meaningful for the player themselves. */
export function runningOf(state: GameState, player: number): number[] {
  const counts = state.copies.map(() => 0);
  for (const box of state.boxes) {
    if (box.owner !== player) continue;
    for (const cog of box.cogs) if (!cog.stopped) counts[cog.n] = (counts[cog.n] ?? 0) + 1;
  }
  return counts;
}

export const stoppedOf = (state: GameState, n: number): number =>
  state.boxes.reduce((sum, b) => sum + b.cogs.filter((c) => c.stopped && c.n === n).length, 0);

const isRunning = (state: GameState, player: number): boolean =>
  state.boxes.some((b) => b.owner === player && b.cogs.some((c) => !c.stopped));

/** What the notes and stamps on a cog leave possible, without any thinking. */
const mayBe = (cog: Cog, n: number): boolean =>
  cog.inked ? cog.n === n : n >= cog.lo && n <= cog.hi && !cog.not.includes(n);

/** Pairs of neighbours that a string would say something new about. */
function tiesIn(box: Box): number[] {
  return box.ties.flatMap((tie, at) => {
    const a = box.cogs[at] as Cog;
    const b = box.cogs[at + 1] as Cog;
    return tie || a.stopped || b.stopped || (a.inked && b.inked) ? [] : [at];
  });
}

function toolActions(state: GameState, tool: ToolId, from: ToolSource, canCall: boolean): ToolAction[] {
  const me = state.chooser;
  const { boxes } = state;
  switch (tool) {
    case 'key':
      return state.clock < state.clockMax ? [{ type: 'key', from }] : [];
    case 'oil':
      return canCall && !state.oiled ? [{ type: 'oil', from }] : [];
    case 'stamp':
      return boxes.flatMap((b, box) =>
        b.owner !== me ? [] : b.cogs.flatMap((c, at) => (isOpen(c) ? [] : [{ type: 'stamp' as const, from, box, at }])),
      );
    case 'twine':
      return boxes.flatMap((b, box) =>
        b.owner === me && tiesIn(b).length > 0 ? [{ type: 'twine' as const, from, box }] : [],
      );
    case 'fork':
      return boxes.flatMap((b, box) =>
        b.owner === me || b.cogs.every(isOpen)
          ? []
          : state.copies.flatMap((_, n) =>
              n === 0 || state.finished.includes(n) || b.counted[n] !== null
                ? []
                : [{ type: 'fork' as const, from, box, n }],
            ),
      );
    case 'scale': {
      const cogs = boxes.flatMap((b, box) =>
        b.cogs.flatMap((c, at) => (c.stopped ? [] : [{ box, at, inked: c.inked }])),
      );
      return cogs.flatMap((a, i) =>
        cogs.slice(i + 1).flatMap((b) =>
          a.inked && b.inked
            ? []
            : [{ type: 'scale' as const, from, box: a.box, at: a.at, box2: b.box, at2: b.at }],
        ),
      );
    }
  }
}

/** Every move the chooser may make. Needs no more than what that player sees. */
export function getLegalActions(state: GameState): Action[] {
  const me = state.chooser;
  if (state.phase === 'over') return [];
  if (state.phase === 'choose') return PARCELS.map(({ id }) => ({ type: 'open', parcel: id }));

  const noTies = parcelOf(state.parcel)?.noTies === true;
  const ties = state.boxes.flatMap((b, box): Action[] =>
    b.owner === me && !noTies ? tiesIn(b).map((at) => ({ type: 'tie', box, at })) : [],
  );
  if (state.phase === 'tie') return ties.length > 0 ? ties : [{ type: 'wait' }];

  const mine = runningOf(state, me);
  const numbers = mine.flatMap((count, n) => (count > 0 && sealOn(state, n) === null ? [n] : []));
  const finishes = numbers
    .filter((n) => mine[n] === (state.copies[n] ?? 0) - stoppedOf(state, n))
    .map((n): Action => ({ type: 'finish', n }));
  const calls = state.boxes.flatMap((b, box) =>
    b.owner === me
      ? []
      : b.cogs.flatMap((cog, at) =>
          cog.stopped
            ? []
            : numbers
                .filter((n) => mayBe(cog, n) && !finishes.some((f) => f.type === 'finish' && f.n === n))
                .map((n): Action => ({ type: 'call', box, at, n })),
        ),
  );
  const canCall = calls.length > 0;
  const own = state.crew[me];
  const tools = [
    ...(own && !own.used ? toolActions(state, own.tool, 'own', canCall) : []),
    ...[...new Set(state.shelf)].flatMap((tool) => toolActions(state, tool, 'shelf', canCall)),
  ];
  // [T4] Waiting is free, but only for those who cannot stop anything.
  const wait: Action[] = canCall || finishes.length > 0 ? [] : [{ type: 'wait' }];
  return [...finishes, ...calls, ...ties, ...wait, ...tools];
}

const actionKey = (action: Action): string =>
  JSON.stringify(Object.entries(action).sort(([a], [b]) => (a < b ? -1 : 1)));

// ----------------------------------------------------------------- moves

const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
export const ordinal = (at: number): string => ORDINALS[at] ?? `${at + 1}th`;

/** "two 4s": in words, so that two figures never meet. */
export const someOf = (count: number, n: number): string =>
  `${['no', 'one', 'two', 'three', 'four', 'five', 'six'][count] ?? count} ${n}s`;

/** "Ana’s", or "your" for the solo player's default name. */
export function whose(state: GameState, player: number): string {
  const name = state.config.players[player]?.name ?? 'Player';
  return name === 'You' ? 'your' : `${name}’s`;
}

/** " in the top box", when the owner has two. */
function inBox(state: GameState, box: number): string {
  const players = state.config.players.length;
  return state.boxes.length > players ? ` in the ${box < players ? 'top' : 'bottom'} box` : '';
}

/** "Ana’s third cog", naming the box when its owner has two. */
function cogName(state: GameState, box: number, at: number): string {
  const owner = state.boxes[box]?.owner ?? 0;
  return `${whose(state, owner)} ${ordinal(at)} cog${inBox(state, box)}`;
}

const minutes = (n: number): string => (n === 1 ? '1 minute' : `${n} minutes`);

function mustCog(state: GameState, box: number, at: number): Cog {
  const cog = state.boxes[box]?.cogs[at];
  if (!cog) throw new Error(`no cog ${at} in box ${box}`);
  return cog;
}

function tie(box: Box, at: number): void {
  box.ties[at] = box.cogs[at]?.n === box.cogs[at + 1]?.n ? 'same' : 'different';
}

function lose(s: GameState, ticks: number): void {
  s.clock = Math.max(0, s.clock - ticks);
}

/** Notes numbers that have just been finished, and what that brings. */
function checkFinished(s: GameState, n: number): void {
  if (stoppedOf(s, n) < (s.copies[n] ?? 0)) return;
  s.finished.push(n);
  s.log.push({ player: null, text: `All the ${n}s are quiet` });
  for (const seal of s.seals) {
    if (seal.after === s.finished.length) s.log.push({ player: null, text: `The seal on the ${seal.n}s breaks` });
  }
  const tool = s.coming.shift();
  if (tool) {
    s.shelf.push(tool);
    s.log.push({ player: null, text: `New on the shelf: ${TOOLS[tool].name.toLowerCase()}` });
  }
}

/** Ends the game if it is decided, otherwise passes the turn on. */
function endTurn(s: GameState): void {
  const players = s.config.players.length;
  s.oiled = false;
  const done = s.finished.length === s.copies.length - 1;
  if (!done && s.phase === 'turn') {
    s.turns += 1;
    // The clock runs: a minute for every time round the table.
    if (s.turns % players === 0) lose(s, parcelOf(s.parcel)?.fast ? 2 : 1);
  }
  if (done || s.clock === 0) {
    s.phase = 'over';
    s.won = done;
    s.log.push({ player: null, text: done ? 'The parcel is silent' : 'The clock strikes midnight. Bang!' });
    return;
  }
  const next = (s.chooser + 1) % players;
  if (s.phase === 'tie' && next === captain(s.config)) s.phase = 'turn';
  s.chooser = next;
  // Whoever has no running cogs left is skipped.
  while (!isRunning(s, s.chooser)) s.chooser = (s.chooser + 1) % players;
}

function call(s: GameState, me: number, action: Extract<Action, { type: 'call' }>): void {
  const { box, at, n } = action;
  const cog = mustCog(s, box, at);
  const name = cogName(s, box, at);
  if (cog.n === n) {
    // [T2] The caller's own cog: a stamped one if there is one, else the leftmost.
    const own = s.boxes.flatMap((b, i) =>
      b.owner === me ? b.cogs.flatMap((c, j) => (c.n === n && !c.stopped ? [{ c, box: i, at: j }] : [])) : [],
    );
    const mine = own.find((o) => o.c.inked) ?? own[0];
    if (!mine) throw new Error('caller holds no such cog');
    cog.stopped = true;
    mine.c.stopped = true;
    s.last = { kind: 'hit', player: me, cogs: [{ box, at }, { box: mine.box, at: mine.at }] };
    s.log.push({ player: me, text: `called ${n} on ${name}. Right!` });
    checkFinished(s, n);
    return;
  }
  // Calling a number shows that you hold it.
  const row = s.held[me] as number[];
  const stopped = s.boxes.reduce(
    (sum, b) => sum + (b.owner === me ? b.cogs.filter((c) => c.stopped && c.n === n).length : 0),
    0,
  );
  row[n] = Math.max(row[n] ?? 0, stopped + 1);
  let answer = 'No';
  if (parcelOf(s.parcel)?.noHints) {
    cog.not.push(n);
  } else if (cog.n > n) {
    cog.lo = Math.max(cog.lo, n + 1);
    answer = 'Higher';
  } else {
    cog.hi = Math.min(cog.hi, n - 1);
    answer = 'Lower';
  }
  const touchy = s.touchy.includes(cog.n);
  const cost = touchy ? COST.touchy : COST.miss;
  // [T3] The time lost shows everyone whether this is one of the touchy numbers.
  if (s.touchy.length > 0) {
    const ruledOut = s.copies.flatMap((_, k) => (k > 0 && s.touchy.includes(k) !== touchy ? [k] : []));
    cog.not = [...new Set([...cog.not, ...ruledOut])].sort((a, b) => a - b);
  }
  lose(s, cost);
  s.misses += 1;
  s.last = { kind: 'miss', player: me, cogs: [{ box, at }] };
  s.log.push({
    player: me,
    text: `called ${n} on ${name}. ${answer}, and ${minutes(cost)} gone`,
  });
}

function applyTool(s: GameState, me: number, action: ToolAction): void {
  const own = s.crew[me];
  if (action.from === 'own' && own) own.used = true;
  else s.shelf.splice(s.shelf.indexOf(action.type), 1);
  const say = (text: string): void => {
    s.log.push({ player: me, text });
  };
  const show = (cogs: Happening['cogs']): void => {
    s.last = { kind: 'tool', player: me, cogs };
  };
  switch (action.type) {
    case 'key': {
      const gained = Math.min(KEY_TICKS, s.clockMax - s.clock);
      s.clock += gained;
      show([]);
      return say(`wound the clock back by ${minutes(gained)}`);
    }
    case 'oil':
      s.oiled = true;
      show([]);
      return say('oiled the mechanism, to go again after a right call');
    case 'stamp': {
      const cog = mustCog(s, action.box, action.at);
      cog.inked = true;
      show([{ box: action.box, at: action.at }]);
      return say(`stamped the ${ordinal(action.at)} cog${inBox(s, action.box)}: it is a ${cog.n}`);
    }
    case 'twine': {
      const box = s.boxes[action.box] as Box;
      const pairs = tiesIn(box);
      for (const at of pairs) tie(box, at);
      show([...new Set(pairs.flatMap((at) => [at, at + 1]))].map((at) => ({ box: action.box, at })));
      return say('tied up a whole box');
    }
    case 'fork': {
      const box = s.boxes[action.box] as Box;
      const count = box.cogs.filter((c) => c.n === action.n).length;
      box.counted[action.n] = count;
      show([]);
      const { length } = s.config.players;
      const which = s.boxes.length > length ? (action.box < length ? 'top ' : 'bottom ') : '';
      return say(`listened for ${action.n}s in ${whose(s, box.owner)} ${which}box: ${count === 0 ? 'none' : count}`);
    }
    case 'scale': {
      const { box, at, box2, at2 } = action;
      const [a, b] = [mustCog(s, box, at), mustCog(s, box2, at2)];
      const result = a.n === b.n ? 'equal' : a.n < b.n ? 'lighter' : 'heavier';
      s.weighings.push({ box, at, box2, at2, result });
      show([{ box, at }, { box: box2, at: at2 }]);
      const word = { equal: 'the same as', lighter: 'lower than', heavier: 'higher than' }[result];
      return say(`weighed two cogs: ${cogName(s, box, at)} is ${word} ${cogName(s, box2, at2)}`);
    }
  }
}

export function applyAction(state: GameState, action: Action): GameState {
  const key = actionKey(action);
  if (!getLegalActions(state).some((a) => actionKey(a) === key)) {
    throw new Error(`illegal action ${JSON.stringify(action)}`);
  }
  const s = cloneState(state);
  const me = s.chooser;
  switch (action.type) {
    case 'open': {
      const parcel = parcelOf(action.parcel);
      if (parcel) openParcel(s, parcel);
      return s;
    }
    case 'tie': {
      const box = s.boxes[action.box] as Box;
      tie(box, action.at);
      const result = box.ties[action.at];
      s.last = { kind: 'tie', player: me, cogs: [0, 1].map((d) => ({ box: action.box, at: action.at + d })) };
      s.log.push({
        player: me,
        text: `tied the ${ordinal(action.at)} and ${ordinal(action.at + 1)} cog${inBox(s, action.box)}: ${result === 'same' ? 'the same number' : 'different numbers'}`,
      });
      // The strings before the first turn are free.
      if (s.phase === 'turn') lose(s, COST.tie);
      break;
    }
    case 'call':
      call(s, me, action);
      // [T7] The oil gives another turn after a right call.
      if (s.oiled && s.last?.kind === 'hit' && isRunning(s, me)) {
        s.oiled = false;
        return s;
      }
      break;
    case 'finish': {
      const cogs: Happening['cogs'] = [];
      s.boxes.forEach((b, box) =>
        b.cogs.forEach((c, at) => {
          if (c.n !== action.n || c.stopped) return;
          c.stopped = true;
          cogs.push({ box, at });
        }),
      );
      s.last = { kind: 'finish', player: me, cogs };
      s.log.push({ player: me, text: `stopped the last ${someOf(cogs.length, action.n)} alone` });
      checkFinished(s, action.n);
      break;
    }
    case 'wait':
      s.log.push({ player: me, text: 'had nothing to do' });
      break;
    default:
      applyTool(s, me, action);
      return s;
  }
  endTurn(s);
  return s;
}
