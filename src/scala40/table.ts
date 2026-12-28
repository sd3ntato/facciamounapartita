import type { Place } from '../geometry.ts';
import type { Meld } from '../game/meld.ts';
import { winner } from './score.ts';
import type { Draft } from '../game/laid.ts';
import type { Game, Outcome, Phase } from './state.ts';
import { player } from './turns.ts';

export interface PlayerView {
  readonly cards: number;
  readonly score: number;
  readonly opened: boolean;
  readonly out: boolean;
}

export interface TableView {
  readonly game: 'scala40' | 'ramino';
  readonly phase: Phase;
  readonly turn: number;
  readonly quick: boolean;
  readonly players: readonly PlayerView[];
  readonly hand: readonly number[] | null;
  readonly melds: readonly Meld[];
  readonly places: readonly Place[];
  readonly draft: readonly Draft[];
  readonly discard: number | null;
  readonly beneath: number | null;
  readonly stock: number;
  readonly taken: number | null;
  readonly outcome: Outcome | null;
  readonly winner: number | null;
  readonly ready: readonly number[];
}

export function tableView(game: Game, seat: number | null): TableView {
  return {
    game: 'scala40',
    phase: game.phase,
    turn: game.turn,
    quick: game.quick,
    players: game.players.map(held => ({ cards: held.hand.length, score: held.score, opened: held.opened, out: held.out })),
    hand: seat === null ? null : player(game, seat).hand,
    melds: game.melds,
    places: game.places,
    draft: game.draft,
    discard: game.discard.at(-1) ?? null,
    beneath: game.discard.at(-2) ?? null,
    stock: game.stock.length,
    taken: game.taken?.card ?? null,
    outcome: game.outcome,
    winner: winner(game),
    ready: game.ready,
  };
}
