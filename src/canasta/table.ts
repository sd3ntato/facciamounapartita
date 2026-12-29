import type { Draft } from '../game/laid.ts';
import type { SetMeld } from '../game/meld.ts';
import type { Place } from '../geometry.ts';
import { type Game, type Outcome, type Phase, playerAt, type Side } from './state.ts';

export interface PlayerView {
  readonly cards: number;
}

export interface TableView {
  readonly game: 'canasta';
  readonly phase: Phase;
  readonly turn: number;
  readonly dealer: number;
  readonly players: readonly PlayerView[];
  readonly sides: readonly Side[];
  readonly hand: readonly number[] | null;
  readonly stock: number;
  readonly pile: number;
  readonly discard: number | null;
  readonly frozen: boolean;
  readonly melds: readonly SetMeld[];
  readonly places: readonly Place[];
  readonly owners: readonly number[];
  readonly draft: readonly Draft[];
  readonly quick: boolean;
  readonly outcome: Outcome | null;
  readonly ready: readonly number[];
}

export function tableView(game: Game, seat: number | null): TableView {
  return {
    game: 'canasta',
    phase: game.phase,
    turn: game.turn,
    dealer: game.dealer,
    players: game.players.map(({ hand }) => ({ cards: hand.length })),
    sides: game.sides,
    hand: seat === null ? null : playerAt(game, seat).hand,
    stock: game.stock.length,
    pile: game.pile.length,
    discard: game.pile.at(-1) ?? null,
    frozen: game.frozen,
    melds: game.melds,
    places: game.places,
    owners: game.owners,
    draft: game.draft,
    quick: game.quick,
    outcome: game.outcome,
    ready: game.ready,
  };
}
