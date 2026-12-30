import { entry } from '../game/errors.ts';
import { DECK } from '../game/neapolitan.ts';
import { RAISES } from '../stoppa/moves.ts';
import type { Play } from './moves.ts';
import { beatsBank, halvesOf, isBust, isRoyal } from './points.ts';
import { DOUBLE, mostFor } from './stakes.ts';
import type { TableView } from './table.ts';

const BOLD = 0.45;
const LOW = 9;
const RARELY = 0.2;
const STAKES = [5, 10, 5, 1] as const;

interface Rival {
  readonly open: readonly number[];
  readonly covered: number;
  readonly stake: number;
}

function average(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
}

function gain(hand: readonly number[], bank: readonly number[], stake: number): number {
  return beatsBank(hand, bank) ? -stake * (isRoyal(hand) ? DOUBLE : 1) : stake;
}

function expected({ open, covered, stake }: Rival, bank: readonly number[], unseen: readonly number[]): number {
  if (covered === 0) return gain(open, bank, stake);
  const hands = unseen.map(id => [id, ...open]).filter(hand => !isBust(hand)).map(hand => ({ hand, weight: halvesOf(hand) < LOW ? RARELY : 1 }));
  const total = hands.reduce((sum, { weight }) => sum + weight, 0);
  return hands.reduce((sum, { hand, weight }) => sum + weight * gain(hand, bank, stake), 0) / Math.max(1, total);
}

function banking(hand: readonly number[], rivals: readonly Rival[], unseen: readonly number[]): Play {
  const worth = (bank: readonly number[]): number => rivals.reduce((sum, rival) => sum + expected(rival, bank, unseen), 0);
  const [held, drawn] = [worth(hand), average(unseen.map(id => worth([...hand, id])))];
  return { type: drawn > held || (drawn === held && held < 0) ? 'more' : 'stay' };
}

function staking({ players, dealer, deal, round }: TableView, seat: number): Play {
  const most = mostFor(players, dealer, seat);
  const wanted = Math.min(most, entry(STAKES, (deal + round + seat) % STAKES.length, 'stake'));
  return { type: 'stake', chips: RAISES.filter(chips => chips <= wanted).at(-1) ?? RAISES[0] };
}

export function decide(table: TableView, seat: number): Play {
  const { phase, hand, players, gone } = table;
  if (phase === 'stake') return staking(table, seat);
  if (hand === null) throw new Error('a bot cannot play without its hand');
  const seen = [...hand, ...gone, ...players.flatMap(({ open }) => open)];
  const unseen = DECK.map(({ id }) => id).filter(id => !seen.includes(id));
  if (phase === 'bank') return banking(hand, players.filter(({ standing }) => standing === 'in'), unseen);
  return { type: average(unseen.map(id => (isBust([...hand, id]) ? 1 : 0))) < BOLD ? 'more' : 'stay' };
}
