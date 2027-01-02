import { entry } from '../game/errors.ts';
import { card, cardAt, DECK, SUITS } from '../game/neapolitan.ts';
import type { Bond } from '../game/pairing.ts';
import { shuffledAs } from '../game/random.ts';
import { layToWin, WEIGHTS } from '../tressette/decide.ts';
import { strength } from '../tressette/cards.ts';
import { BURIED, contractsOver } from './calling.ts';
import { HAND } from './deal.ts';
import type { Contract, Play } from './moves.ts';
import { perform, proceed } from './play.ts';
import { STAKES } from './score.ts';
import type { Best, Game } from './state.ts';
import { type TableView, tableView } from './table.ts';

const DEALS = 32;
const DOUBT = 6;
const SURE: Readonly<Record<Contract, number>> = { chiamo: 0.54, solo: 0.58, solissimo: 0.66 };
const LENGTH = 0.8;
const ACE = 1;
const TOPS = [3, 2, 1] as const;
const KEPT: readonly number[] = [0, 0.1, 0.2, 0.3, 0.8, 1, 1.4, 1.6, 4.4, 6];
const GUARDED = 4;
const WANTED: Readonly<Record<(typeof TOPS)[number], number>> = { 3: 3, 2: 2.4, 1: 1.5 };

export function bondIn(best: Pick<Best, 'seat'> | null): Bond {
  return (one, other) => one === other || (best !== null && one !== best.seat && other !== best.seat);
}

function suited(hand: readonly number[], id: number): number[] {
  return hand.filter(other => card(other).suit === card(id).suit);
}

function keeping(hand: readonly number[], id: number): number {
  const beside = suited(hand, id);
  const guarded = card(id).rank === ACE && beside.some(other => strength(other) > strength(id));
  return LENGTH * beside.length + (guarded ? GUARDED : entry(KEPT, strength(id), 'worth'));
}

export function lightest(hand: readonly number[]): number[] {
  return [...hand].sort((one, other) => keeping(hand, one) - keeping(hand, other));
}

export function askable(hand: readonly number[]): number[] {
  const tops = TOPS.flatMap(rank => SUITS.map(suit => cardAt(rank, suit))).filter(id => !hand.includes(id));
  return tops.length > 0 ? tops : DECK.map(({ id }) => id).filter(id => !hand.includes(id));
}

function wanted(hand: readonly number[], id: number): number {
  const top = TOPS.find(rank => rank === card(id).rank);
  const held = suited(hand, id);
  return (top === undefined ? 0 : WANTED[top]) + held.length + held.filter(other => strength(other) > strength(cardAt(10, 0))).length;
}

function settling(table: TableView, hand: readonly number[]): Play | null {
  switch (table.phase) {
    case 'ask': return { type: 'ask', card: entry(askable(hand).sort((one, other) => wanted(hand, other) - wanted(hand, one)), 0, 'card') };
    case 'repay': return { type: 'repay', card: entry(lightest(hand).filter(id => id !== table.asked?.card), 0, 'card') };
    case 'bury': return { type: 'bury', cards: lightest(hand).slice(0, BURIED) };
    default: return null;
  }
}

function lay(table: TableView, seat: number, hand: readonly number[]): Play {
  return layToWin({ ...table, bond: bondIn(table.best) }, seat, hand, WEIGHTS);
}

function imagined({ players, dealer }: TableView, seat: number, hand: readonly number[], round: number): Game {
  const unseen = shuffledAs(DECK.map(({ id }) => id).filter(id => !hand.includes(id)), `${hand.join()} ${String(round)}`);
  const hands = players.map((_, other) => (other === seat ? [...hand] : unseen.splice(-HAND)));
  return {
    players: hands.map(cards => ({ hand: cards, won: [], offer: null, passed: false, score: 0 })),
    quick: true, round: 1, dealer, turn: seat, phase: 'call', best: null, asked: null, stock: unseen, monte: [], trick: [], outcome: null, ready: [],
  };
}

function made(start: Game, seat: number, contract: Contract): boolean {
  let game = perform({ ...start, dealer: seat }, seat, { type: 'bid', contract });
  game = { ...game, dealer: start.dealer };
  while (game.phase !== 'over') {
    if (game.phase === 'monte' || game.phase === 'taken') game = proceed(game);
    else {
      const table = tableView(game, game.turn);
      const hand = table.hand ?? [];
      game = perform(game, game.turn, settling(table, hand) ?? lay(table, game.turn, hand));
    }
  }
  return game.outcome?.made === true;
}

function speak(table: TableView, seat: number, hand: readonly number[]): Play {
  const plans = contractsOver(table.best).map(contract => {
    const wins = Array.from({ length: DEALS }, (_, round) => made(imagined(table, seat, hand, round), seat, contract)).filter(Boolean);
    const chance = (wins.length + DOUBT) / (DEALS + 2 * DOUBT);
    return { contract, chance, worth: STAKES[contract] * (2 * chance - 1) };
  }).filter(({ contract, chance }) => chance >= SURE[contract]);
  const [first, ...others] = plans;
  if (first === undefined) return { type: 'pass' };
  return { type: 'bid', contract: others.reduce((best, plan) => (plan.worth > best.worth ? plan : best), first).contract };
}

export function decide(table: TableView, seat: number): Play {
  const { hand, phase } = table;
  if (hand === null) throw new Error('a bot cannot play without its hand');
  if (phase === 'call') return speak(table, seat, hand);
  return settling(table, hand) ?? lay(table, seat, hand);
}
