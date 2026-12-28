import { entry } from '../game/errors.ts';
import type { Call, Game, Outcome, Phase, ScopaName, Take } from './state.ts';

export interface PlayerView {
  readonly cards: number;
  readonly won: number;
  readonly swept: readonly number[];
  readonly bonus: number;
  readonly shown: readonly number[];
  readonly score: number;
}

export interface TableView {
  readonly game: ScopaName;
  readonly phase: Phase;
  readonly dealer: number;
  readonly turn: number;
  readonly quick: boolean;
  readonly players: readonly PlayerView[];
  readonly hand: readonly number[] | null;
  readonly stock: number;
  readonly lying: readonly number[];
  readonly matta: readonly number[];
  readonly call: Call | null;
  readonly take: Take | null;
  readonly outcome: Outcome | null;
  readonly ready: readonly number[];
}

export function tableView(game: Game, seat: number | null, name: ScopaName): TableView {
  return {
    game: name,
    phase: game.phase,
    dealer: game.dealer,
    turn: game.turn,
    quick: game.quick,
    players: game.players.map(({ hand, won, swept, bonus, shown, score }) => ({ cards: hand.length, won: won.length, swept, bonus, shown: shown ? hand : [], score })),
    hand: seat === null ? null : entry(game.players, seat, 'player').hand,
    stock: game.stock.length,
    lying: game.lying,
    matta: game.matta,
    call: game.call,
    take: game.take,
    outcome: game.outcome,
    ready: game.ready,
  };
}
