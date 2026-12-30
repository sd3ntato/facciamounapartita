import type { Standing } from '../game/betting.ts';
import { entry } from '../game/errors.ts';
import type { Thrown } from '../game/trick.ts';
import type { Award, Game, Outcome, Phase } from './state.ts';

export interface PlayerView {
  readonly cards: number;
  readonly chips: number;
  readonly bet: number;
  readonly standing: Standing;
}

export interface TableView {
  readonly game: 'stoppa';
  readonly phase: Phase;
  readonly quick: boolean;
  readonly round: number;
  readonly dealer: number;
  readonly turn: number;
  readonly players: readonly PlayerView[];
  readonly hand: readonly number[] | null;
  readonly fresh: readonly number[];
  readonly stock: number;
  readonly contest: number;
  readonly award: Award | null;
  readonly run: readonly Thrown[];
  readonly gone: readonly number[];
  readonly outcome: Outcome | null;
  readonly ready: readonly number[];
}

export function tableView(game: Game, seat: number | null): TableView {
  const own = seat === null ? null : entry(game.players, seat, 'player');
  return {
    game: 'stoppa',
    phase: game.phase,
    quick: game.quick,
    round: game.round,
    dealer: game.dealer,
    turn: game.turn,
    players: game.players.map(({ hand, chips, bet, standing }) => ({ cards: hand.length, chips, bet, standing })),
    hand: own === null ? null : own.hand,
    fresh: own === null ? [] : own.fresh,
    stock: game.stock.length,
    contest: game.contest,
    award: game.award,
    run: game.run,
    gone: game.gone,
    outcome: game.outcome,
    ready: game.ready,
  };
}
