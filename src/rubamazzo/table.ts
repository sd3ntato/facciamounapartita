import { entry } from '../game/errors.ts';
import type { Game, Outcome, Phase, Take } from './state.ts';

export interface PlayerView {
  readonly cards: number;
  readonly won: number;
  readonly top: number | null;
}

export interface TableView {
  readonly game: 'rubamazzo';
  readonly phase: Phase;
  readonly turn: number;
  readonly quick: boolean;
  readonly players: readonly PlayerView[];
  readonly hand: readonly number[] | null;
  readonly stock: number;
  readonly lying: readonly number[];
  readonly take: Take | null;
  readonly outcome: Outcome | null;
  readonly ready: readonly number[];
}

export function tableView(game: Game, seat: number | null): TableView {
  return {
    game: 'rubamazzo',
    phase: game.phase,
    turn: game.turn,
    quick: game.quick,
    players: game.players.map(({ hand, won }) => ({ cards: hand.length, won: won.length, top: won.at(-1) ?? null })),
    hand: seat === null ? null : entry(game.players, seat, 'player').hand,
    stock: game.stock.length,
    lying: game.lying,
    take: game.take,
    outcome: game.outcome,
    ready: game.ready,
  };
}
