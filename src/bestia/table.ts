import { entry } from '../game/errors.ts';
import type { Thrown } from '../game/trick.ts';
import { takerIn } from './play.ts';
import type { Game, Outcome, Phase, Player, Result, Standing } from './state.ts';

export interface PlayerView {
  readonly cards: number;
  readonly chips: number;
  readonly tricks: number;
  readonly standing: Standing;
  readonly changed: boolean;
}

export interface TableView {
  readonly game: 'bestia';
  readonly phase: Phase;
  readonly quick: boolean;
  readonly round: number;
  readonly deal: number;
  readonly dealer: number;
  readonly turn: number;
  readonly players: readonly PlayerView[];
  readonly hand: readonly number[] | null;
  readonly stock: number;
  readonly trump: number;
  readonly pot: number;
  readonly trick: readonly Thrown[];
  readonly taker: number | null;
  readonly gone: readonly number[];
  readonly result: Result | null;
  readonly outcome: Outcome | null;
  readonly ready: readonly number[];
}

function heldBy({ hand, standing }: Pick<Player, 'hand' | 'standing'>): number[] {
  return standing === 'out' ? [] : hand;
}

export function tableView(game: Game, seat: number | null): TableView {
  const { phase, quick, round, deal, dealer, turn, players, stock, trump, pot, trick, gone, result, outcome, ready } = game;
  return {
    game: 'bestia',
    phase, quick, round, deal, dealer, turn, trump, pot, trick, gone, result, outcome, ready,
    players: players.map(({ hand, chips, tricks, standing, changed }) => ({ cards: heldBy({ hand, standing }).length, chips, tricks, standing, changed })),
    hand: seat === null ? null : heldBy(entry(players, seat, 'player')),
    stock: stock.length,
    taker: phase === 'taken' ? takerIn(game)?.seat ?? null : null,
  };
}
