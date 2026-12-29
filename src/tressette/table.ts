import { entry } from '../game/errors.ts';
import type { Thrown } from '../game/trick.ts';
import { holder } from './play.ts';
import type { Called, Game, Outcome, Phase, Player, TressetteName } from './state.ts';

export interface PlayerView {
  readonly cards: number;
  readonly tricks: number;
  readonly called: number;
  readonly score: number;
}

export interface TableView {
  readonly game: TressetteName;
  readonly phase: Phase;
  readonly quick: boolean;
  readonly turn: number;
  readonly players: readonly PlayerView[];
  readonly hand: readonly number[] | null;
  readonly stock: number;
  readonly trick: readonly Thrown[];
  readonly taker: number | null;
  readonly gone: readonly number[];
  readonly drawn: readonly Thrown[];
  readonly calls: readonly Called[];
  readonly outcome: Outcome | null;
  readonly ready: readonly number[];
}

export function playersIn(players: readonly Player[]): PlayerView[] {
  return players.map(({ hand, won, called, score }) => ({ cards: hand.length, tricks: won.length / players.length, called, score }));
}

export function tableView(game: Game, seat: number | null, name: TressetteName): TableView {
  return {
    game: name,
    phase: game.phase,
    quick: game.quick,
    turn: game.turn,
    players: playersIn(game.players),
    hand: seat === null ? null : entry(game.players, seat, 'player').hand,
    stock: game.stock.length,
    trick: game.trick,
    taker: game.phase === 'taken' ? holder(game.trick)?.seat ?? null : null,
    gone: game.players.flatMap(({ won }) => won).sort((a, b) => a - b),
    drawn: game.drawn,
    calls: game.calls,
    outcome: game.outcome,
    ready: game.ready,
  };
}
