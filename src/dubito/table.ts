import { entry } from '../game/errors.ts';
import type { Doubt, Game, Outcome, Phase } from './state.ts';

export interface ClaimView {
  readonly seat: number;
  readonly rank: number;
  readonly count: number;
  readonly cards: readonly number[] | null;
}

export interface TableView {
  readonly game: 'dubito';
  readonly phase: Phase;
  readonly quick: boolean;
  readonly dealer: number;
  readonly turn: number;
  readonly rank: number;
  readonly players: readonly { readonly cards: number }[];
  readonly hand: readonly number[] | null;
  readonly stock: number;
  readonly claim: ClaimView | null;
  readonly doubt: Doubt | null;
  readonly outcome: Outcome | null;
  readonly ready: readonly number[];
}

export function tableView({ phase, quick, dealer, turn, rank, players, pile, claim, doubt, outcome, ready }: Game, seat: number | null): TableView {
  return {
    game: 'dubito',
    phase, quick, dealer, turn, rank, doubt, outcome, ready,
    players: players.map(({ hand }) => ({ cards: hand.length })),
    hand: seat === null ? null : entry(players, seat, 'player').hand,
    stock: pile.length,
    claim: claim === null ? null : { seat: claim.seat, rank: claim.rank, count: claim.cards.length, cards: doubt === null ? null : claim.cards },
  };
}
