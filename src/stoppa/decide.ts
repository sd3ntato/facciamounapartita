import { best } from '../game/best.ts';
import { afterDealer, ceilingOf, type Raise, RAISES, topOf } from '../game/betting.ts';
import { entry } from '../game/errors.ts';
import { card, DECK } from '../game/neapolitan.ts';
import { shuffledAs } from '../game/random.ts';
import type { Play } from './moves.ts';
import { pointOf, worthOf } from './point.ts';
import { laidWith, nextRank } from './run.ts';
import { isBig, potOf } from './stakes.ts';
import type { TableView } from './table.ts';

const DEALS = 60;
const MARGIN = 1.15;
const BLUFF = 0.06;
const FIRM: readonly { readonly by: Raise; readonly above: number }[] = [{ by: 10, above: 0.75 }, { by: 5, above: 0.55 }, { by: 1, above: 0.35 }];

function chanceOf(table: TableView, seat: number, hand: readonly number[]): number {
  const own = isBig(table.contest) ? hand : table.fresh;
  const worth = worthOf(pointOf(own));
  const order = afterDealer(table);
  const rivals = order.filter(other => other !== seat && entry(table.players, other, 'player').standing !== 'out');
  const unseen = DECK.map(({ id }) => id).filter(id => !hand.includes(id));
  const won = Array.from({ length: DEALS }, (_, round) => {
    const cards = shuffledAs(unseen, `${hand.join()} ${String(round)}`);
    return rivals.every((other, index) => {
      const theirs = worthOf(pointOf(cards.slice(index * own.length, (index + 1) * own.length)));
      return theirs < worth || (theirs === worth && order.indexOf(seat) < order.indexOf(other));
    });
  });
  return won.filter(Boolean).length / DEALS;
}

function bet(table: TableView, seat: number, hand: readonly number[]): Play {
  const { players, contest } = table;
  const chance = chanceOf(table, seat, hand);
  const top = topOf(players);
  const owed = top - entry(players, seat, 'player').bet;
  const pot = potOf(contest, players.length) + players.reduce((sum, player) => sum + player.bet, 0);
  const room = ceilingOf(players) - top;
  const fresh = entry(players, seat, 'player').standing === 'waiting';
  const bluffing = top === 0 && entry(shuffledAs(Array.from({ length: 100 }, (_, index) => index / 100), `${hand.join()} bluff`), 0, 'number') < BLUFF;
  const raised = fresh ? FIRM.find(({ by, above }) => by <= room && chance >= above) : undefined;
  if (raised !== undefined) return { type: 'raise', by: raised.by };
  if (bluffing && RAISES[0] <= room) return { type: 'raise', by: RAISES[0] };
  return top > 0 && chance * (pot + owed) > owed * MARGIN ? { type: 'stay' } : { type: 'pass' };
}

function reach(hand: readonly number[], gone: readonly number[], first: number): number {
  let held = [...hand];
  const laid = [...gone];
  let next: number | undefined = first;
  while (next !== undefined) {
    const cards = laidWith(held, next);
    held = held.filter(id => !cards.includes(id));
    laid.push(...cards);
    if (held.length === 0) return hand.length;
    const rank = nextRank(laid, card(next).rank);
    if (rank === null) return hand.length - held.length + Math.max(...held.map(id => reach(held, laid, id)));
    next = held.find(id => card(id).rank === rank);
  }
  return hand.length - held.length;
}

export function decide(table: TableView, seat: number): Play {
  const { hand, gone, phase } = table;
  if (hand === null) throw new Error('a bot cannot play without its hand');
  if (phase === 'bet') return bet(table, seat, hand);
  const opened = best(hand, id => reach(hand, gone, id));
  if (opened === null) throw new Error('a bot has nothing to open with');
  return { type: 'open', card: opened };
}
