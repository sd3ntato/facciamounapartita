import type { Event, Fate, Game, Outcome, Phase, Result } from './state.ts';

export interface PlayerView {
  readonly chips: number;
  readonly said: number | null;
}

export interface LaneView {
  readonly card: number;
  readonly fate: Fate;
  readonly bets: readonly number[];
}

export interface TableView {
  readonly game: 'zecchinetta';
  readonly phase: Phase;
  readonly quick: boolean;
  readonly deal: number;
  readonly dealer: number;
  readonly turn: number;
  readonly players: readonly PlayerView[];
  readonly hand: readonly number[] | null;
  readonly lanes: readonly LaneView[];
  readonly bank: number | null;
  readonly gone: readonly number[];
  readonly event: Event;
  readonly drawn: number;
  readonly stock: number;
  readonly result: Result | null;
  readonly outcome: Outcome | null;
  readonly ready: readonly number[];
}

export function tableView({ phase, quick, deal, dealer, turn, players, lanes, bank, gone, event, drawn, stock, result, outcome, ready }: Game, seat: number | null): TableView {
  return { game: 'zecchinetta', phase, quick, deal, dealer, turn, players, lanes, bank, gone, event, drawn, result, outcome, ready, hand: seat === null ? null : [], stock: stock.length };
}
