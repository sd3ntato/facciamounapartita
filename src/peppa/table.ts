import { entry } from '../game/errors.ts';
import type { Thrown } from '../game/trick.ts';
import { pointsIn } from './cards.ts';
import { holder, waitingIn } from './play.ts';
import type { Game, Outcome, Phase } from './state.ts';

export interface PlayerView {
  readonly cards: number;
  readonly tricks: number;
  readonly points: number;
  readonly given: boolean;
  readonly score: number;
}

export interface TableView {
  readonly game: 'peppa-tencia';
  readonly phase: Phase;
  readonly quick: boolean;
  readonly step: number;
  readonly turn: number;
  readonly players: readonly PlayerView[];
  readonly hand: readonly number[] | null;
  readonly given: readonly number[];
  readonly received: readonly number[];
  readonly stock: number;
  readonly trick: readonly Thrown[];
  readonly taker: number | null;
  readonly gone: readonly number[];
  readonly outcome: Outcome | null;
  readonly ready: readonly number[];
}

function turnFor(game: Game, seat: number | null): number {
  if (game.phase !== 'give') return game.turn;
  if (seat !== null && entry(game.players, seat, 'player').places.length === 0) return seat;
  return waitingIn(game) ?? game.turn;
}

export function tableView(game: Game, seat: number | null): TableView {
  const own = seat === null ? null : entry(game.players, seat, 'player');
  return {
    game: 'peppa-tencia',
    phase: game.phase,
    quick: game.quick,
    step: game.step,
    turn: turnFor(game, seat),
    players: game.players.map(({ hand, won, places, score }) => ({ cards: hand.length, tricks: won.length / game.players.length, points: pointsIn(won), given: places.length > 0, score })),
    hand: own?.hand ?? null,
    given: own === null || game.phase !== 'give' ? [] : own.places.map(place => entry(own.hand, place, 'card')),
    received: own?.received ?? [],
    stock: game.stock.length,
    trick: game.trick,
    taker: game.phase === 'taken' ? holder(game.trick)?.seat ?? null : null,
    gone: game.players.flatMap(({ won }) => won).sort((a, b) => a - b),
    outcome: game.outcome,
    ready: game.ready,
  };
}
