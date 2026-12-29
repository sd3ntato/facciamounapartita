import { throwFrom } from '../briscola/weighing.ts';
import { entry } from '../game/errors.ts';
import { card, cardAt, DECK, type Suit, SUITS } from '../game/neapolitan.ts';
import { shuffledAs } from '../game/random.ts';
import { LOWEST, NEEDED, raisedTo, ranksUnder, roomOver } from './calling.ts';
import { type Play, RAISES } from './moves.ts';
import { perform, proceed } from './play.ts';
import { bondIn } from './siding.ts';
import type { Game, Offer } from './state.ts';
import { type TableView, tableView } from './table.ts';

const DEALS = 24;
const SURE = 0.6;
const NERVE = 0.12;
const SAVING = 3;

interface Plan {
  readonly suit: Suit;
  readonly rank: number;
  readonly chance: number;
}

function lay(table: TableView, seat: number): Play {
  const { hand, called, trick, players } = table;
  if (called === null) throw new Error('nothing has been called yet');
  return { type: 'throw', card: throwFrom(hand, { trick, trump: card(called).suit, seats: players.length, bond: bondIn(table, seat), saving: (hand?.length ?? 0) > SAVING }, seat) };
}

function imagined({ players, dealer, turn }: TableView, seat: number, hand: readonly number[], { rank, points }: Offer, round: number): Game {
  const unseen = shuffledAs(DECK.map(({ id }) => id).filter(id => !hand.includes(id)), `${hand.join()} ${String(round)}`);
  const hands = players.map((_, other) => (other === seat ? [...hand] : unseen.splice(-hand.length)));
  return {
    players: hands.map(cards => ({ hand: cards, won: [], offer: null, passed: false, score: 0 })),
    quick: true, round: 1, dealer, turn, phase: 'name', best: { seat, rank, points }, called: null, partner: null, trick: [], outcome: null, ready: [],
  };
}

function made(start: Game, seat: number, suit: Suit): boolean {
  let game = perform({ ...start, turn: seat }, seat, { type: 'name', suit });
  while (game.phase !== 'over') game = game.phase === 'taken' ? proceed(game) : perform(game, game.turn, lay(tableView(game, game.turn), game.turn));
  return game.outcome?.made === true;
}

function planned(table: TableView, seat: number, hand: readonly number[], suit: Suit, offer: Offer): Plan {
  const wins = Array.from({ length: DEALS }, (_, round) => made(imagined(table, seat, hand, offer, round), seat, suit)).filter(Boolean);
  return { suit, rank: offer.rank, chance: wins.length / DEALS };
}

function strongest(plans: readonly Plan[]): Plan | null {
  return plans.reduce<Plan | null>((best, plan) => (best === null || plan.chance > best.chance ? plan : best), null);
}

function nerve(hand: readonly number[]): number {
  return NERVE * (entry(shuffledAs(DECK, `${hand.join()} nerve`), 0, 'card').id / DECK.length - 0.5);
}

function bid(table: TableView, seat: number, hand: readonly number[]): Play {
  const { best } = table;
  const [by] = RAISES;
  const raising = best?.rank === LOWEST;
  if (raising && roomOver(best) < by) return { type: 'pass' };
  const points = raising ? raisedTo(best, by) : NEEDED;
  const ranks = raising ? [LOWEST] : ranksUnder(best);
  const plan = strongest(SUITS.flatMap(suit => {
    const rank = ranks.find(one => !hand.includes(cardAt(one, suit))) ?? ranks[0];
    return rank === undefined ? [] : [planned(table, seat, hand, suit, { rank, points })];
  }));
  if (plan === null || plan.chance < SURE + nerve(hand)) return { type: 'pass' };
  return raising ? { type: 'raise', by } : { type: 'call', rank: plan.rank };
}

export function decide(table: TableView, seat: number): Play {
  const { best, hand, phase } = table;
  if (hand === null) throw new Error('a bot cannot play without its hand');
  if (phase === 'call') return bid(table, seat, hand);
  if (phase !== 'name') return lay(table, seat);
  if (best === null) throw new Error('nobody has called a card');
  const plan = strongest(SUITS.map(suit => planned(table, seat, hand, suit, best)));
  if (plan === null) throw new Error('there is no suit to name');
  return { type: 'name', suit: plan.suit };
}
