import { entry } from '../game/errors.ts';
import type { AsinoName } from './cards.ts';
import { besideOf } from './play.ts';
import type { Game, Outcome, Phase, Pull } from './state.ts';

export interface TableView {
  readonly game: AsinoName;
  readonly phase: Phase;
  readonly quick: boolean;
  readonly dealer: number;
  readonly turn: number;
  readonly source: number | null;
  readonly nudged: number | null;
  readonly pull: Pull | null;
  readonly pulls: number;
  readonly players: readonly { readonly cards: number }[];
  readonly hand: readonly number[] | null;
  readonly stock: number;
  readonly removed: number | null;
  readonly left: number | null;
  readonly outcome: Outcome | null;
  readonly ready: readonly number[];
}

export function tableView({ name, phase, quick, dealer, turn, nudged, pull, pulls, players, pile, removed, outcome, ready }: Game, seat: number | null): TableView {
  const sizes = players.map(({ hand }) => hand.length);
  return {
    game: name,
    phase, quick, dealer, turn, nudged, pull, pulls, outcome, ready,
    source: phase === 'play' ? besideOf(sizes, turn, -1) : null,
    players: sizes.map(cards => ({ cards })),
    hand: seat === null ? null : entry(players, seat, 'player').hand,
    stock: pile.length,
    removed: outcome === null ? null : removed,
    left: outcome === null ? null : entry(entry(players, outcome.loser, 'player').hand, 0, 'card'),
  };
}
