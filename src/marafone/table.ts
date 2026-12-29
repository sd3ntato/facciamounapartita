import { entry } from '../game/errors.ts';
import type { Suit } from '../game/neapolitan.ts';
import type { Thrown } from '../game/trick.ts';
import type { Outcome } from '../tressette/state.ts';
import { type PlayerView, playersIn } from '../tressette/table.ts';
import type { Word } from './moves.ts';
import { holderIn } from './play.ts';
import type { Asked, Game, Phase } from './state.ts';

export interface TableView {
  readonly game: 'marafone';
  readonly phase: Phase;
  readonly quick: boolean;
  readonly dealer: number;
  readonly turn: number;
  readonly players: readonly PlayerView[];
  readonly hand: readonly number[] | null;
  readonly stock: number;
  readonly trump: Suit | null;
  readonly namer: number;
  readonly trick: readonly Thrown[];
  readonly taker: number | null;
  readonly word: Word | null;
  readonly asked: Asked | null;
  readonly cricca: number | null;
  readonly gone: readonly number[];
  readonly outcome: Outcome | null;
  readonly ready: readonly number[];
}

export function tableView(game: Game, seat: number | null): TableView {
  const { phase, quick, dealer, turn, players, stock, trump, namer, trick, word, asked, cricca, outcome, ready } = game;
  return {
    game: 'marafone',
    phase, quick, dealer, turn, trump, namer, trick, word, asked, cricca, outcome, ready,
    players: playersIn(players),
    hand: seat === null ? null : entry(players, seat, 'player').hand,
    stock: stock.length,
    taker: phase === 'taken' ? holderIn(trick, trump)?.seat ?? null : null,
    gone: players.flatMap(({ won }) => won).sort((a, b) => a - b),
  };
}
