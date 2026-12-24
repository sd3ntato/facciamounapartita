import { entry } from '../game/errors.ts';
import { holder } from './play.ts';
import { outcome, type Outcome } from './score.ts';
import type { Thrown } from '../game/trick.ts';
import type { Game, Phase } from './state.ts';

export interface PlayerView {
  readonly cards: number;
  readonly tricks: number;
}

export interface TableView {
  readonly game: 'briscola';
  readonly phase: Phase;
  readonly turn: number;
  readonly players: readonly PlayerView[];
  readonly hand: readonly number[] | null;
  readonly stock: number;
  readonly trump: number;
  readonly trick: readonly Thrown[];
  readonly taker: number | null;
  readonly outcome: Outcome | null;
  readonly ready: readonly number[];
}

export function tableView(game: Game, seat: number | null): TableView {
  return {
    game: 'briscola',
    phase: game.phase,
    turn: game.turn,
    players: game.players.map(({ hand, won }) => ({ cards: hand.length, tricks: won.length / game.players.length })),
    hand: seat === null ? null : entry(game.players, seat, 'player').hand,
    stock: game.stock.length,
    trump: game.trump,
    trick: game.trick,
    taker: game.phase === 'taken' ? holder(game.trick, game.trump)?.seat ?? null : null,
    outcome: outcome(game),
    ready: game.ready,
  };
}
