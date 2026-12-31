import { entry } from '../game/errors.ts';
import type { Suit } from '../game/french.ts';
import type { Thrown } from '../game/trick.ts';
import { holderIn } from './cards.ts';
import type { Declared, Game, Outcome, Phase } from './state.ts';

export interface PlayerView {
  readonly cards: number;
  readonly tricks: number;
  readonly score: number;
}

export interface TableView {
  readonly game: 'belote';
  readonly phase: Phase;
  readonly quick: boolean;
  readonly dealer: number;
  readonly turn: number;
  readonly players: readonly PlayerView[];
  readonly hand: readonly number[] | null;
  readonly stock: number;
  readonly passes: number;
  readonly turned: number;
  readonly trump: Suit | null;
  readonly bidder: number | null;
  readonly trick: readonly Thrown[];
  readonly taker: number | null;
  readonly declared: readonly Declared[];
  readonly belote: number | null;
  readonly gone: readonly number[];
  readonly outcome: Outcome | null;
  readonly ready: readonly number[];
}

export function tableView(game: Game, seat: number | null): TableView {
  const { phase, quick, dealer, turn, players, stock, passes, turned, trump, bidder, trick, declared, belote, outcome, ready } = game;
  return {
    game: 'belote',
    phase, quick, dealer, turn, passes, turned, trump, bidder, trick, declared, belote, outcome, ready,
    players: players.map(({ hand, won, score }) => ({ cards: hand.length, tricks: won.length / players.length, score })),
    hand: seat === null ? null : entry(players, seat, 'player').hand,
    stock: stock.length,
    taker: phase === 'taken' ? holderIn(trick, trump)?.seat ?? null : null,
    gone: players.flatMap(({ won }) => won).sort((one, other) => one - other),
  };
}
