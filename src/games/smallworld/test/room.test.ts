// The shared online rooms with Small World, which uses all they offer, and with
// rooms stored by earlier versions of the site.

import { describe, expect, it } from 'vitest';
import { applyAction, getLegalActions } from '../engine/actions';
import { hashString, nextInt, seedRng } from 'gato-manoso-template/rng';
import type { Action, GameState } from '../engine/types';
import { rules } from '../rules';
import type { SmallWorld } from '../rules';
import { PROTOCOL, parseClientMessage, readCode } from 'gato-manoso-template/online/protocol';
import type { ClientMessage, GameView } from 'gato-manoso-template/online/protocol';
import { Refusal, Room } from 'gato-manoso-template/online/room';
import type { RoomContext, SavedRoom } from 'gato-manoso-template/online/room';

/** A room with fake devices: `ids` are the connected people, in joining order. */
class Party {
  room = new Room('ABCDEF', 'smallworld', rules);
  ids: string[] = [];
  tokens: string[] = [];
  online = new Set<string>();
  private rng;
  private secrets = 0;

  constructor(seed: number, people: number, bots = 0) {
    this.rng = seedRng(seed);
    for (let i = 0; i < people; i++) this.join(`P${i}`);
    for (let i = 0; i < bots; i++) this.say(0, { type: 'addBot' });
  }

  random = (n: number): number => {
    const [value, next] = nextInt(this.rng, n);
    this.rng = next;
    return value;
  };

  get context(): RoomContext {
    return { online: this.online, random: this.random, secret: () => `s${this.secrets++}` };
  }

  join(name: string): void {
    const { id, token } = this.room.handle(null, { type: 'join', name }, this.context);
    this.ids.push(id as string);
    this.tokens.push(token as string);
    this.online.add(id as string);
  }

  say(person: number, message: ClientMessage): void {
    this.room.handle(this.ids[person] as string, message, this.context);
  }

  get position(): GameState | null {
    return this.room.position as GameState | null;
  }

  view(person: number): GameView<SmallWorld> {
    return this.room.gameView(this.ids[person] ?? null, 0) as GameView<SmallWorld>;
  }

  /** Which person has the move, or -1 for a bot. */
  toMove(): number {
    const chooser = (this.position as GameState).chooser;
    return this.ids.findIndex((id) => this.room.seatIndex(id) === chooser);
  }

  names(): string[] {
    return this.room.roomView(null, this.online).seats.map((s) => s.name);
  }

  /** What the server does when it wakes up: everything comes back from JSON. */
  sleep(): void {
    this.room = new Room('ABCDEF', 'smallworld', rules, JSON.parse(JSON.stringify(this.room.save())) as SavedRoom);
  }

  /** One random legal move, chosen from what the player's device was sent. */
  randomMove(): void {
    const person = this.toMove();
    if (person < 0) return this.room.playBot();
    const legal = getLegalActions(this.view(person).state);
    expect(legal).toEqual(getLegalActions(this.position as GameState));
    this.say(person, { type: 'move', action: legal[this.random(legal.length)] as Action });
  }
}

describe('a whole online game', () => {
  it.each([
    [1, 2, 0],
    [2, 3, 0],
    [3, 2, 2],
    [4, 5, 0],
  ])('seed %i: %i people and %i bots play to the end', (seed, people, bots) => {
    const party = new Party(seed, people, bots);
    party.say(0, { type: 'start', shuffle: true });
    for (let step = 0; !party.position?.gameOver; step++) {
      expect(step).toBeLessThan(5_000);
      if (step % 7 === 0) {
        const before = [party.position, party.room.log, party.view(0)];
        party.sleep();
        expect([party.position, party.room.log, party.view(0)]).toEqual(before);
      }
      party.randomMove();
    }
    expect(party.room.botDue()).toBeNull();
    // The final score is open to everyone.
    expect(party.view(0).state.players).toEqual(party.position?.players);

    party.say(people - 1, { type: 'again' });
    expect(party.position).toBeNull();
    party.say(0, { type: 'start', shuffle: false });
    expect(party.position?.turn).toBe(1);
  });
});

describe('what each player is sent', () => {
  it('leaves out coins, the seed, the dice and the hidden stacks', () => {
    const party = new Party(5, 3);
    party.say(0, { type: 'start', shuffle: false });
    for (let i = 0; i < 60; i++) party.randomMove();
    const real = party.position as GameState;
    for (const person of [0, 1, 2, 9]) {
      const { state } = party.view(person);
      expect(state.config.seed).toBe(0);
      expect(state.rng).not.toBe(real.rng);
      expect(state.log).toEqual([]);
      expect(state.badgeStack.slice(1)).toEqual([...real.badgeStack.slice(1)].sort());
      // Independent of the real deck: the same whatever the seed was.
      const deck = [...real.markerDeck];
      real.markerDeck.reverse();
      expect(party.view(person).state.markerDeck).toEqual(state.markerDeck);
      real.markerDeck = deck;
      const estimate = 5 + 3 * (real.turn - 1);
      state.players.forEach((p, i) => {
        expect(p.coins).toBe(i === person ? real.players[i]?.coins : estimate);
      });
      // Even the stand-in dice must not be derived from the seed.
      expect(state.rng).toBe(
        hashString(`visible:${person === 9 ? -1 : person}:${real.actionCount}:0`),
      );
    }
    const secrets = JSON.stringify(party.room.roomView(party.ids[0] as string, party.online));
    for (const token of party.tokens) expect(secrets).not.toContain(`"${token}"`);
  });
});

describe('moves', () => {
  it('are accepted only from the player to move, and only when legal', () => {
    const party = new Party(6, 2);
    party.say(0, { type: 'start', shuffle: false });
    const before = party.position;
    const pick: ClientMessage = { type: 'move', action: { type: 'pickCombo', combo: 0 } };
    expect(() => party.say(1, pick)).toThrow(Refusal);
    expect(() => party.say(0, { type: 'move', action: { type: 'endTurn' } })).toThrow(Refusal);
    expect(() => party.room.handle(null, pick, party.context)).toThrow(Refusal);
    const forged = { type: 'pickCombo', combo: 0, extra: 1 } as Action;
    expect(() => party.say(0, { type: 'move', action: forged })).toThrow(Refusal);
    expect(party.position).toBe(before);
    party.say(0, { type: 'move', action: { combo: 0, type: 'pickCombo' } });
    expect(party.position).toEqual(
      applyAction(before as GameState, { type: 'pickCombo', combo: 0 }),
    );
  });

  it('can be taken back by the player who made them, also after the server slept', () => {
    const party = new Party(13, 2);
    party.say(0, { type: 'start', shuffle: false });
    const start = party.view(0);
    party.say(0, { type: 'move', action: { type: 'pickCombo', combo: 0 } });
    party.say(0, { type: 'move', action: { type: 'beginConquest' } });
    party.sleep();
    expect(party.view(0).trail.states.map((s) => s.phase)).toEqual(['pickCombo', 'startTurn']);
    expect(party.view(1).trail.states).toEqual([]);
    expect(() => party.say(1, { type: 'back', index: 0 })).toThrow(Refusal);
    party.say(0, { type: 'back', index: 0 });
    party.say(0, { type: 'back', index: 0 }); // a double tap
    party.sleep();
    expect(party.view(0)).toEqual(start);
  });
});

describe('seats', () => {
  it('are set up by the host, and only before the game', () => {
    const party = new Party(8, 2);
    expect(() => party.say(1, { type: 'addBot' })).toThrow(Refusal);
    expect(() => party.say(1, { type: 'start', shuffle: false })).toThrow(Refusal);
    expect(() => party.say(1, { type: 'remove', seat: 0 })).toThrow(Refusal);
    party.say(0, { type: 'addBot' });
    party.say(0, { type: 'remove', seat: 2 });
    expect(party.names()).toEqual(['P0', 'P1']);
    // The host is away: the next person can go ahead.
    party.online.delete(party.ids[0] as string);
    party.say(1, { type: 'addBot' });
    party.say(1, { type: 'start', shuffle: false });
    expect(() => party.join('Late')).toThrow(Refusal);
    expect(() => party.say(1, { type: 'remove', seat: 0 })).toThrow(Refusal);
  });

  it('fit five, one per device, with distinct tidy names', () => {
    const party = new Party(9, 0);
    for (const name of ['  Ana \n', 'Ana', 'You', '', 'A name that is far too long'])
      party.join(name);
    expect(party.names()).toEqual(['Ana', 'Ana 2', 'Player', 'Player 2', 'A name that']);
    expect(party.names()).toHaveLength(rules.maxSeats);
    expect(() => party.join('Six')).toThrow(Refusal);
    party.say(0, { type: 'join', name: 'Twice' });
    expect(party.names()).toHaveLength(rules.maxSeats);
  });

  it('are played by a bot while someone is away, and given back on return', () => {
    const party = new Party(10, 2);
    party.say(0, { type: 'start', shuffle: false });
    expect(() => party.say(1, { type: 'standIn', seat: 0 })).toThrow(Refusal);
    party.online.delete(party.ids[0] as string);
    expect(party.room.botDue()).toBeNull();
    party.say(1, { type: 'standIn', seat: 0 });
    expect(party.room.botDue()).not.toBeNull();
    party.room.playBot();
    expect(party.position?.actionCount).toBe(1);
    const hello = { type: 'hello', protocol: PROTOCOL, token: party.tokens[0] as string } as const;
    expect(party.room.handle(null, hello, party.context).id).toBe(party.ids[0]);
    expect(party.room.botDue()).toBeNull();
  });

  it('can be taken over from another device only while their player is away', () => {
    const party = new Party(11, 2);
    party.say(0, { type: 'start', shuffle: false });
    const claim = { type: 'claim', seat: 0 } as const;
    expect(() => party.room.handle(null, claim, party.context)).toThrow(Refusal);
    party.online.delete(party.ids[0] as string);
    const { id, token } = party.room.handle(null, claim, party.context);
    expect(id).toBe(party.ids[0]);
    const greet = (t: string): string | null =>
      party.room.handle(null, { type: 'hello', protocol: PROTOCOL, token: t }, party.context).id;
    expect(greet(token as string)).toBe(id);
    expect(greet(party.tokens[0] as string)).toBeNull();
  });
});

describe('rooms from before there were several games', () => {
  it('are still understood', () => {
    const party = new Party(12, 2);
    party.say(0, { type: 'start', shuffle: false });
    party.randomMove();
    const { gameId, ...old } = party.room.save();
    expect(gameId).toBe('smallworld');
    const before = party.position;
    party.room = new Room('ABCDEF', 'smallworld', rules, old);
    expect(party.position).toEqual(before);
    expect(party.room.roomView(null, party.online).game).toBe('smallworld');
  });
});

describe('messages', () => {
  it('that make no sense are ignored', () => {
    for (const raw of [
      '',
      'null',
      '[]',
      '{"type":"move"}',
      '{"type":"claim","seat":-1}',
      '{"type":"x"}',
    ]) {
      expect(parseClientMessage(raw)).toBeNull();
    }
    expect(parseClientMessage('{"type":"standIn","seat":1,"x":2}')).toEqual({
      type: 'standIn',
      seat: 1,
    });
    expect(readCode(' abcdef ')).toBe('ABCDEF');
    expect(readCode('ABC0EF')).toBeNull();
  });
});
