import { entry } from '../game/errors.ts';
import type { Bid, Game, Outcome, Phase, Prize } from './state.ts';

export interface PlayerView {
  readonly cards: number;
  readonly chips: number;
}

export interface LotView {
  readonly cards: readonly number[] | null;
  readonly size: number;
  readonly seller: number | null;
  readonly best: Bid | null;
  readonly out: readonly number[];
}

export interface TableView {
  readonly game: 'mercante-in-fiera';
  readonly phase: Phase;
  readonly quick: boolean;
  readonly dealer: number;
  readonly turn: number;
  readonly players: readonly PlayerView[];
  readonly hand: readonly number[] | null;
  readonly pot: number;
  readonly stock: number;
  readonly lot: LotView | null;
  readonly lots: number;
  readonly drawn: readonly number[];
  readonly fresh: readonly number[];
  readonly prizes: readonly Prize[];
  readonly outcome: Outcome | null;
  readonly ready: readonly number[];
}

export function tableView(game: Game, seat: number | null): TableView {
  const { lot } = game;
  return {
    game: 'mercante-in-fiera',
    phase: game.phase,
    quick: game.quick,
    dealer: game.dealer,
    turn: game.turn,
    players: game.players.map(({ hand, chips }) => ({ cards: hand.length, chips })),
    hand: seat === null ? null : entry(game.players, seat, 'player').hand,
    pot: game.pot,
    stock: game.stock.length,
    lot: lot === null ? null : { cards: lot.hidden ? null : lot.cards, size: lot.cards.length, seller: lot.seller, best: lot.best, out: lot.out },
    lots: game.lots,
    drawn: game.draws.slice(0, game.drawn),
    fresh: game.fresh,
    prizes: game.prizes,
    outcome: game.outcome,
    ready: game.ready,
  };
}
