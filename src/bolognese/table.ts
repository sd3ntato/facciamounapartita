import { entry } from '../game/errors.ts';
import type { Thrown } from '../game/trick.ts';
import { holder } from '../tarocchino/cards.ts';
import type { PlayerView as Holding } from '../tarocchino/table.ts';
import type { Best, Game, Outcome, Phase, Said } from './state.ts';

export interface PlayerView extends Holding {
  readonly said: Said | null;
}

export interface TableView {
  readonly game: 'terziglio-bolognese';
  readonly phase: Phase;
  readonly quick: boolean;
  readonly round: number;
  readonly dealer: number;
  readonly turn: number;
  readonly players: readonly PlayerView[];
  readonly hand: readonly number[] | null;
  readonly buried: readonly number[];
  readonly stock: number;
  readonly best: Best | null;
  readonly trick: readonly Thrown[];
  readonly taker: number | null;
  readonly gone: readonly number[];
  readonly outcome: Outcome | null;
  readonly ready: readonly number[];
}

export function tableView({ players, phase, quick, round, dealer, turn, best, stock, trick, outcome, ready }: Game, seat: number | null): TableView {
  return {
    game: 'terziglio-bolognese',
    phase, quick, round, dealer, turn, best, trick, outcome, ready,
    players: players.map(({ hand, tricks, declared, said, score }) => ({ cards: hand.length, tricks, declared, said, score })),
    hand: seat === null ? null : entry(players, seat, 'player').hand,
    buried: best?.contract === 'asking' && best.seat === seat ? stock : [],
    stock: stock.length,
    taker: phase === 'taken' ? holder(trick)?.seat ?? null : null,
    gone: players.flatMap(({ won }) => won).sort((one, other) => one - other),
  };
}
