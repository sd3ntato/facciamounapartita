import { best } from '../game/best.ts';
import { allied, type Bond } from '../game/pairing.ts';
import { surety } from '../game/surety.ts';
import { ACE, ANGEL, BEGATO, card, discardable, FOOL, holder, IDS, JACK, KING, KNIGHT, ledIn, playable, QUEEN, suitOf, tops, TRUMP, WORLD } from './cards.ts';
import { BURIED, type Play } from './moves.ts';
import { LAST } from './score.ts';
import type { TableView } from './table.ts';

const PRIZES: ReadonlyMap<number, number> = new Map([[ACE, 7], [JACK, 8], [KNIGHT, 9], [QUEEN, 11], [KING, 24]]);
const GREAT: ReadonlyMap<number, number> = new Map([[BEGATO, 28], [WORLD, 14], [ANGEL, 10], [FOOL, 6]]);
const HIGH_TRUMP = 17;
const MOOR = 2;
const SMALL = 1;
const FOOLISH = 9;
const SPENT = 0.35;
const LEAD = 2;
const SHORT = 6;
const GUARDED = 30;
const TREASURED = 1000;

export type Laying = Pick<TableView, 'trick' | 'gone' | 'buried' | 'turn'> & { readonly players: readonly { readonly cards: number }[]; readonly bond: Bond };

export function prize(id: number): number {
  const { suit, rank } = card(id);
  const great = GREAT.get(id);
  if (great !== undefined) return great;
  if (suit !== TRUMP) return PRIZES.get(rank) ?? SMALL;
  return rank === MOOR || rank >= HIGH_TRUMP ? 6 : 2;
}

export function burials(hand: readonly number[]): number[] {
  const mates = (id: number): number => hand.filter(other => suitOf(other) === suitOf(id)).length;
  const guarded = (id: number): boolean => hand.some(other => suitOf(other) === suitOf(id) && card(other).rank === KING);
  const pull = (id: number): number => (suitOf(id) === TRUMP ? -TREASURED - prize(id) - card(id).strength : -SHORT * mates(id) + prize(id) / 2 - (guarded(id) ? GUARDED : 0));
  return hand.filter(discardable).sort((one, other) => pull(other) - pull(one));
}

export function laying(table: Laying, hand: readonly number[], seat: number): number {
  const { trick, players, bond } = table;
  const seats = players.length;
  const held = holder(trick);
  const led = ledIn(trick);
  const lying = trick.reduce((total, { card: id }) => total + (id === FOOL ? 0 : prize(id)), 0) + (hand.length === 1 ? LAST : 0);
  const safe = surety({ ...table, gone: [...table.gone, ...table.buried] }, hand, seat, { bond, deck: IDS, trump: TRUMP, suitOf, tops });
  const weigh = (id: number): number => {
    if (id === FOOL) return (held !== null && held.card !== FOOL && bond(seat, held.seat, seats) ? 1 : -1) * lying * 0.6 - FOOLISH;
    const leads = held === null || tops(id, held.card);
    const winning = leads ? id : held.card;
    const ours = leads || bond(seat, held.seat, seats);
    const chance = ours ? safe(winning, suitOf(led ?? id)) : 0;
    const kept = suitOf(id) === TRUMP ? SPENT * card(id).strength : 0;
    return (2 * chance - 1) * (lying + prize(id)) + chance * LEAD - kept;
  };
  const chosen = best(playable(hand, trick).sort((one, other) => prize(one) - prize(other)), weigh);
  if (chosen === null) throw new Error('a bot cannot play without its hand');
  return chosen;
}

export function decide(table: TableView, seat: number): Play {
  const { hand, phase } = table;
  if (hand === null) throw new Error('a bot cannot play without its hand');
  return phase === 'bury' ? { type: 'bury', cards: burials(hand).slice(0, BURIED) } : { type: 'throw', card: laying({ ...table, bond: allied }, hand, seat) };
}
