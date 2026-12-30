import { entry } from '../game/errors.ts';
import { halvesOf, TARGET } from './points.ts';
import type { Game, Outcome, Phase, Player, Result, Standing } from './state.ts';

export interface PlayerView {
  readonly covered: number;
  readonly open: readonly number[];
  readonly chips: number;
  readonly stake: number;
  readonly standing: Standing;
}

export interface TableView {
  readonly game: 'sette-e-mezzo';
  readonly phase: Phase;
  readonly quick: boolean;
  readonly last: boolean;
  readonly round: number;
  readonly deal: number;
  readonly dealer: number;
  readonly turn: number;
  readonly players: readonly PlayerView[];
  readonly hand: readonly number[] | null;
  readonly stock: number;
  readonly gone: readonly number[];
  readonly result: Result | null;
  readonly outcome: Outcome | null;
  readonly ready: readonly number[];
}

function revealed({ phase, dealer }: Game, { hand, standing }: Player, seat: number): boolean {
  if (phase === 'settled' || phase === 'scored' || phase === 'over') return true;
  return standing === 'bust' || (standing === 'in' && halvesOf(hand) === TARGET) || (phase === 'bank' && seat === dealer);
}

function handOf({ dealer, players }: Game, seat: number): readonly number[] {
  const { hand, stake } = entry(players, seat, 'player');
  return seat === dealer || stake > 0 ? hand : [];
}

export function tableView(game: Game, seat: number | null): TableView {
  const { phase, quick, last, round, deal, dealer, turn, players, stock, gone, result, outcome, ready } = game;
  return {
    game: 'sette-e-mezzo',
    phase, quick, last, round, deal, dealer, turn, gone, result, outcome, ready,
    players: players.map((player, at) => {
      const covered = revealed(game, player, at) ? 0 : Math.min(1, player.hand.length);
      return { covered, open: player.hand.slice(covered), chips: player.chips, stake: player.stake, standing: player.standing };
    }),
    hand: seat === null ? null : handOf(game, seat),
    stock: stock.length,
  };
}
