import type { Game, Outcome, Phase, Side } from './state.ts';
import { playerAt } from './state.ts';

export interface PlayerView {
  readonly cards: number;
}

export interface TableView {
  readonly game: 'burraco';
  readonly phase: Phase;
  readonly turn: number;
  readonly players: readonly PlayerView[];
  readonly sides: readonly Side[];
  readonly hand: readonly number[] | null;
  readonly stock: number;
  readonly pile: readonly number[];
  readonly pots: number;
  readonly barred: number | null;
  readonly quick: boolean;
  readonly outcome: Outcome | null;
  readonly ready: readonly number[];
}

export function tableView(game: Game, seat: number | null): TableView {
  return {
    game: 'burraco',
    phase: game.phase,
    turn: game.turn,
    players: game.players.map(({ hand }) => ({ cards: hand.length })),
    sides: game.sides,
    hand: seat === null ? null : playerAt(game, seat).hand,
    stock: game.stock.length,
    pile: game.pile,
    pots: game.pots.length,
    barred: game.barred,
    quick: game.quick,
    outcome: game.outcome,
    ready: game.ready,
  };
}
