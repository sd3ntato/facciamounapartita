import { entry } from '../game/errors.ts';
import type { Thrown } from '../game/trick.ts';
import { takerIn } from './play.ts';
import type { Best, Game, Offer, Outcome, Phase } from './state.ts';

export interface PlayerView {
  readonly cards: number;
  readonly tricks: number;
  readonly offer: Offer | null;
  readonly passed: boolean;
  readonly score: number;
}

export interface TableView {
  readonly game: 'briscola-in-5';
  readonly phase: Phase;
  readonly quick: boolean;
  readonly round: number;
  readonly dealer: number;
  readonly turn: number;
  readonly players: readonly PlayerView[];
  readonly hand: readonly number[] | null;
  readonly stock: number;
  readonly best: Best | null;
  readonly called: number | null;
  readonly partner: number | null;
  readonly trick: readonly Thrown[];
  readonly taker: number | null;
  readonly outcome: Outcome | null;
  readonly ready: readonly number[];
}

function partnerShown({ called, partner, players }: Game): number | null {
  return called === null || players.some(({ hand }) => hand.includes(called)) ? null : partner;
}

export function tableView(game: Game, seat: number | null): TableView {
  const { players, phase, quick, round, dealer, turn, best, called, trick, outcome, ready } = game;
  return {
    game: 'briscola-in-5',
    phase,
    quick,
    round,
    dealer,
    turn,
    players: players.map(({ hand, won, offer, passed, score }) => ({ cards: hand.length, tricks: won.length / players.length, offer, passed, score })),
    hand: seat === null ? null : entry(players, seat, 'player').hand,
    stock: 0,
    best,
    called,
    partner: partnerShown(game),
    trick,
    taker: phase === 'taken' ? takerIn(game)?.seat ?? null : null,
    outcome,
    ready,
  };
}
