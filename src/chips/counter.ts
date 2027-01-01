import { below, list } from '../fields.ts';
import { entry, invalid, refuse } from '../game/errors.ts';
import type { Rules } from '../party/party.ts';

export const VALUES = [1, 5, 10, 25, 100] as const;
export const MOST_OF_A_KIND = 99;
const MOST_PLAYERS = 20;

export type Purse = readonly number[];

export interface Counter {
  readonly start: Purse | null;
  readonly purses: readonly Purse[];
  readonly stakes: readonly Purse[];
  readonly unclaimed: Purse;
}

export type Act =
  | { readonly type: 'start'; readonly start: Purse }
  | { readonly type: 'put'; readonly kind: number }
  | { readonly type: 'back'; readonly kind: number }
  | { readonly type: 'take' };

export interface Shown {
  readonly started: boolean;
  readonly mine: Purse;
  readonly stakes: readonly Purse[];
  readonly unclaimed: Purse;
}

const EMPTY: Purse = VALUES.map(() => 0);

function moved(purse: Purse, change: Purse, sign: 1 | -1): Purse {
  return purse.map((many, kind) => many + sign * entry(change, kind, 'chip'));
}

function one(kind: number): Purse {
  return VALUES.map((_, index) => Number(index === kind));
}

function changed(purses: readonly Purse[], seat: number, chips: Purse, sign: 1 | -1): Purse[] {
  return purses.map((purse, index) => (index === seat ? moved(purse, chips, sign) : purse));
}

export function potOf({ stakes, unclaimed }: Pick<Counter, 'stakes' | 'unclaimed'>): Purse {
  return stakes.reduce((pot, stake) => moved(pot, stake, 1), unclaimed);
}

function staked(counter: Counter, seat: number, kind: number, sign: 1 | -1): Counter {
  const from = sign === 1 ? counter.purses : counter.stakes;
  refuse(entry(entry(from, seat, 'purse'), kind, 'chip') === 0, 'di queste non ce ne sono più');
  return { ...counter, stakes: changed(counter.stakes, seat, one(kind), sign), purses: changed(counter.purses, seat, one(kind), sign === 1 ? -1 : 1) };
}

function act(counter: Counter, seat: number, order: Act): Counter {
  if (order.type === 'start') {
    if (counter.start !== null) return counter;
    return { ...counter, start: order.start, purses: counter.purses.map(() => order.start) };
  }
  if (order.type === 'take') return { ...counter, purses: changed(counter.purses, seat, potOf(counter), 1), stakes: counter.stakes.map(() => EMPTY), unclaimed: EMPTY };
  return staked(counter, seat, order.kind, order.type === 'put' ? 1 : -1);
}

function parse(body: Record<string, unknown>): Act {
  switch (body.type) {
    case 'start': {
      const start = list(body.start, VALUES.length, many => below(many, MOST_OF_A_KIND + 1));
      if (start.length !== VALUES.length || start.every(many => many === 0)) throw invalid();
      return { type: 'start', start };
    }
    case 'put':
    case 'back': return { type: body.type, kind: below(body.kind, VALUES.length) };
    case 'take': return { type: 'take' };
    default: throw invalid();
  }
}

export function worthOf(purse: Purse): number {
  return VALUES.reduce((total, value, kind) => total + value * entry(purse, kind, 'chip'), 0);
}

export const COUNTER: Rules<Counter, Act, Shown> = {
  most: MOST_PLAYERS,
  begin: () => ({ start: null, purses: [], stakes: [], unclaimed: EMPTY }),
  seated: counter => ({ ...counter, purses: [...counter.purses, counter.start ?? EMPTY], stakes: [...counter.stakes, EMPTY] }),
  left: (counter, seat) => ({
    ...counter,
    purses: counter.purses.filter((_, index) => index !== seat),
    stakes: counter.stakes.filter((_, index) => index !== seat),
    unclaimed: moved(counter.unclaimed, entry(counter.stakes, seat, 'stake'), 1),
  }),
  act,
  leads: () => false,
  parse,
  show: ({ start, purses, stakes, unclaimed }, seat) => ({ started: start !== null, mine: seat === null ? EMPTY : entry(purses, seat, 'purse'), stakes, unclaimed }),
};
