import type { Better } from '../game/betting.ts';
import { entry } from '../game/errors.ts';
import { tableView as raminoView } from '../ramino/table.ts';
import type { PlayerView as LaidPlayer, TableView as LaidTable } from '../scala40/table.ts';
import type { Game, Outcome, Phase } from './state.ts';

export type PlayerView = LaidPlayer & Readonly<Better>;

export interface TableView extends Omit<LaidTable, 'game' | 'phase' | 'players' | 'outcome' | 'winner'> {
  readonly game: 'ramino-pokerato';
  readonly phase: Phase;
  readonly round: number;
  readonly dealer: number;
  readonly players: readonly PlayerView[];
  readonly outcome: Outcome | null;
}

export function tableView({ players, laid, phase, turn, quick, round, dealer, outcome, ready }: Game, seat: number | null): TableView {
  const { hand, melds, places, draft, discard, beneath, stock, taken, players: held } = raminoView(laid, seat);
  return {
    game: 'ramino-pokerato',
    hand, melds, places, draft, discard, beneath, stock, taken, phase, turn, quick, round, dealer, outcome, ready,
    players: players.map(({ chips, bet, standing }, at) => ({ ...entry(held, at, 'player'), chips, bet, standing })),
  };
}

export function laidOf({ outcome, phase, ...table }: TableView): LaidTable {
  return { ...table, game: 'ramino', phase: phase === 'bet' ? 'scored' : phase, winner: null, outcome: outcome === null ? null : { closer: outcome.closer, penalties: [] } };
}
