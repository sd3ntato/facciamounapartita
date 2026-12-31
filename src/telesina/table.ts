import type { Standing } from '../game/betting.ts';
import { entry } from '../game/errors.ts';
import type { Award, Game, Outcome, Phase } from './state.ts';

export interface PlayerView {
  readonly covered: number;
  readonly open: readonly number[];
  readonly chips: number;
  readonly bet: number;
  readonly standing: Standing;
}

export interface TableView {
  readonly game: 'telesina';
  readonly phase: Phase;
  readonly quick: boolean;
  readonly round: number;
  readonly dealer: number;
  readonly turn: number;
  readonly players: readonly PlayerView[];
  readonly hand: readonly number[] | null;
  readonly stock: number;
  readonly pot: number;
  readonly award: Award | null;
  readonly outcome: Outcome | null;
  readonly ready: readonly number[];
}

export function tableView({ phase, quick, round, dealer, turn, players, stock, pot, award, outcome, ready }: Game, seat: number | null): TableView {
  return {
    game: 'telesina',
    phase, quick, round, dealer, turn, pot, award, outcome, ready,
    players: players.map(({ hand, chips, bet, standing }) => {
      const covered = award?.compared === true && standing !== 'out' ? 0 : 1;
      return { covered, open: hand.slice(covered), chips, bet, standing };
    }),
    hand: seat === null ? null : entry(players, seat, 'player').hand,
    stock: stock.length,
  };
}
