import { entry } from '../game/errors.ts';
import type { Thrown } from '../game/trick.ts';
import { holder } from '../tressette/play.ts';
import type { Contract } from './moves.ts';
import type { Asked, Best, Game, Outcome, Phase } from './state.ts';

export interface PlayerView {
  readonly cards: number;
  readonly tricks: number;
  readonly offer: Contract | null;
  readonly passed: boolean;
  readonly score: number;
}

export interface TableView {
  readonly game: 'terziglio';
  readonly phase: Phase;
  readonly quick: boolean;
  readonly round: number;
  readonly dealer: number;
  readonly turn: number;
  readonly players: readonly PlayerView[];
  readonly hand: readonly number[] | null;
  readonly stock: number;
  readonly best: Best | null;
  readonly asked: Asked | null;
  readonly monte: readonly number[];
  readonly gone: readonly number[];
  readonly trick: readonly Thrown[];
  readonly taker: number | null;
  readonly outcome: Outcome | null;
  readonly ready: readonly number[];
}

export function tableView({ players, phase, quick, round, dealer, turn, best, asked, stock, monte, trick, outcome, ready }: Game, seat: number | null): TableView {
  return {
    game: 'terziglio',
    phase, quick, round, dealer, turn, best, asked, monte, trick, outcome, ready,
    players: players.map(({ hand, won, offer, passed, score }) => ({ cards: hand.length, tricks: won.length / players.length, offer, passed, score })),
    hand: seat === null ? null : entry(players, seat, 'player').hand,
    stock: stock.length,
    gone: players.flatMap(({ won }) => won).sort((a, b) => a - b),
    taker: phase === 'taken' ? holder(trick)?.seat ?? null : null,
  };
}
