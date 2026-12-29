import type { Draft } from '../game/laid.ts';
import { type Game, type Outcome, type Phase, playerAt } from './state.ts';

export interface PlayerView {
  readonly cards: number;
  readonly score: number;
}

export interface TableView {
  readonly game: 'machiavelli';
  readonly phase: Phase;
  readonly turn: number;
  readonly quick: boolean;
  readonly players: readonly PlayerView[];
  readonly hand: readonly number[] | null;
  readonly stock: number;
  readonly settled: readonly Draft[];
  readonly draft: readonly Draft[];
  readonly outcome: Outcome | null;
  readonly ready: readonly number[];
}

export function tableView(game: Game, seat: number | null): TableView {
  return {
    game: 'machiavelli',
    phase: game.phase,
    turn: game.turn,
    quick: game.quick,
    players: game.players.map(({ hand, score }) => ({ cards: hand.length, score })),
    hand: seat === null ? null : playerAt(game, seat).hand,
    stock: game.stock.length,
    settled: game.settled,
    draft: game.draft,
    outcome: game.outcome,
    ready: game.ready,
  };
}
