import type { Draft } from '../game/laid.ts';
import type { Meld } from '../game/meld.ts';
import type { Place } from '../geometry.ts';
import { type Game, type Outcome, type Phase, playerAt, type Side } from './state.ts';

export interface PlayerView {
  readonly cards: number;
}

export interface TableView {
  readonly game: 'burraco';
  readonly phase: Phase;
  readonly turn: number;
  readonly players: readonly PlayerView[];
  readonly sides: readonly Side[];
  readonly alone: number | null;
  readonly hand: readonly number[] | null;
  readonly stock: number;
  readonly pile: readonly number[];
  readonly discard: number | null;
  readonly melds: readonly Meld[];
  readonly places: readonly Place[];
  readonly owners: readonly number[];
  readonly draft: readonly Draft[];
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
    alone: game.alone,
    hand: seat === null ? null : playerAt(game, seat).hand,
    stock: game.stock.length,
    pile: game.pile,
    discard: game.pile.at(-1) ?? null,
    melds: game.melds,
    places: game.places,
    owners: game.owners,
    draft: game.draft,
    pots: game.pots.length,
    barred: game.barred,
    quick: game.quick,
    outcome: game.outcome,
    ready: game.ready,
  };
}
