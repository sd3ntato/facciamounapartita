import { entry } from '../game/errors.ts';
import type { Bartered, Game, Outcome, Phase, Result, Said } from './state.ts';

export interface PlayerView {
  readonly covered: number;
  readonly open: readonly number[];
  readonly lives: number;
  readonly said: Said | null;
}

export interface TableView {
  readonly game: 'trentuno';
  readonly phase: Phase;
  readonly quick: boolean;
  readonly deal: number;
  readonly dealer: number;
  readonly turn: number;
  readonly plays: number;
  readonly players: readonly PlayerView[];
  readonly hand: readonly number[] | null;
  readonly monte: readonly number[] | null;
  readonly knocker: number | null;
  readonly barter: Bartered | null;
  readonly stock: number;
  readonly result: Result | null;
  readonly outcome: Outcome | null;
  readonly ready: readonly number[];
}

export function tableView({ phase, quick, deal, dealer, turn, plays, players, monte, knocker, barter, stock, result, outcome, ready }: Game, seat: number | null): TableView {
  const open = phase === 'shown' || phase === 'over';
  return {
    game: 'trentuno',
    phase, quick, deal, dealer, turn, plays, knocker, barter, result, outcome, ready,
    players: players.map(({ hand, lives, said }) => ({ covered: open ? 0 : hand.length, open: open ? hand : [], lives, said })),
    hand: seat === null ? null : entry(players, seat, 'player').hand,
    monte: phase === 'peek' && seat !== dealer ? null : monte,
    stock: stock.length,
  };
}
