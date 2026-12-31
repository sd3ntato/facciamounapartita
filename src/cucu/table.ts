import type { Lost } from '../game/alive.ts';
import { entry } from '../game/errors.ts';
import type { Game, Outcome, Phase, Said } from './state.ts';

export interface PlayerView {
  readonly covered: number;
  readonly open: number | null;
  readonly lives: number;
  readonly said: Said | null;
}

export interface TableView {
  readonly game: 'cucu';
  readonly phase: Phase;
  readonly quick: boolean;
  readonly deal: number;
  readonly dealer: number;
  readonly turn: number;
  readonly players: readonly PlayerView[];
  readonly hand: readonly number[] | null;
  readonly taken: number | null;
  readonly stock: number;
  readonly result: Lost | null;
  readonly outcome: Outcome | null;
  readonly ready: readonly number[];
}

export function tableView({ phase, quick, deal, dealer, turn, players, stock, result, outcome, ready }: Game, seat: number | null): TableView {
  const own = seat === null ? null : entry(players, seat, 'player');
  return {
    game: 'cucu',
    phase, quick, deal, dealer, turn, result, outcome, ready,
    players: players.map(({ card, lives, said }) => {
      const open = phase !== 'play' || said === 'cucu' ? card : null;
      return { covered: card === null || open !== null ? 0 : 1, open, lives, said };
    }),
    hand: own === null ? null : own.card === null ? [] : [own.card],
    taken: own?.taken ?? null,
    stock: stock.length,
  };
}
