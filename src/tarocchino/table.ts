import { entry } from '../game/errors.ts';
import type { Thrown } from '../game/trick.ts';
import { holder } from './cards.ts';
import type { Melds } from './melds.ts';
import type { Game, Outcome, Phase } from './state.ts';

export interface PlayerView {
  readonly cards: number;
  readonly tricks: number;
  readonly declared: Melds | null;
  readonly score: number;
}

export interface TableView {
  readonly game: 'tarocchino';
  readonly phase: Phase;
  readonly quick: boolean;
  readonly dealer: number;
  readonly turn: number;
  readonly players: readonly PlayerView[];
  readonly hand: readonly number[] | null;
  readonly buried: readonly number[];
  readonly stock: number;
  readonly trick: readonly Thrown[];
  readonly taker: number | null;
  readonly gone: readonly number[];
  readonly outcome: Outcome | null;
  readonly ready: readonly number[];
}

export function tableView(game: Game, seat: number | null): TableView {
  const { phase, quick, dealer, turn, players, stock, trick, outcome, ready } = game;
  return {
    game: 'tarocchino',
    phase, quick, dealer, turn, trick, outcome, ready,
    players: players.map(({ hand, tricks, declared, score }) => ({ cards: hand.length, tricks, declared, score })),
    hand: seat === null ? null : entry(players, seat, 'player').hand,
    buried: seat === dealer ? stock : [],
    stock: stock.length,
    taker: phase === 'taken' ? holder(trick)?.seat ?? null : null,
    gone: players.flatMap(({ won }) => won).sort((one, other) => one - other),
  };
}
