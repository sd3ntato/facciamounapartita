import { afterDealer } from '../game/betting.ts';
import { entry, refuse } from '../game/errors.ts';
import { card, DECK, RANKS } from '../game/neapolitan.ts';
import { leadersOf, single } from '../game/pairing.ts';
import { ENTRY, owedFor } from './stakes.ts';
import type { Game, Special } from './state.ts';

const ACE = 1;
const FANTE = 8;
const COPIES = 4;

function ranked(cards: readonly number[], rank: number): number[] {
  return cards.filter(id => card(id).rank === rank);
}

function special(hand: readonly number[]): Special | null {
  if (ranked(hand, RANKS).length === COPIES) return 'kings';
  return hand.every(id => card(id).rank < FANTE) ? 'poor' : null;
}

export function laidWith(hand: readonly number[], id: number): number[] {
  const { rank } = card(id);
  const alike = ranked(hand, rank);
  return rank === ACE || alike.length === COPIES ? [id, ...alike.filter(other => other !== id)] : [id];
}

export function nextRank(gone: readonly number[], rank: number): number | null {
  const left = DECK.filter(one => one.rank > rank && !gone.includes(one.id)).map(one => one.rank);
  return left.length === 0 ? null : Math.min(...left);
}

function settle(game: Game, closer: number, declared: Special | null): void {
  const { players, quick, round } = game;
  const stops = players.map(({ hand, chips }, seat) => (seat === closer ? 0 : -Math.min(chips, owedFor(hand.length))));
  stops[closer] = -stops.reduce((sum, owed) => sum + owed, 0);
  players.forEach((player, seat) => { player.chips += entry(stops, seat, 'payment'); });
  const chips = players.map(player => player.chips);
  const over = quick || round === players.length || chips.some(left => left < ENTRY);
  game.outcome = {
    closer,
    special: declared,
    counts: players.map(({ small, big, before, chips: now }, seat) => ({ small, big, stop: entry(stops, seat, 'payment'), change: now - before })),
    winners: over ? leadersOf(chips, single) : [],
  };
  game.phase = over ? 'over' : 'scored';
}

export function beginRun(game: Game): void {
  const order = afterDealer(game);
  const holding = (wanted: Special): number | undefined => order.find(seat => special(entry(game.players, seat, 'player').hand) === wanted);
  for (const wanted of ['kings', 'poor'] as const) {
    const seat = holding(wanted);
    if (seat !== undefined) {
      settle(game, seat, wanted);
      return;
    }
  }
  game.phase = 'open';
  game.turn = entry(order, 0, 'seat');
}

function lay(game: Game, seat: number, id: number): void {
  const player = entry(game.players, seat, 'player');
  const laid = laidWith(player.hand, id);
  player.hand = player.hand.filter(other => !laid.includes(other));
  game.gone.push(...laid);
  game.run.push(...laid.map(one => ({ seat, card: one })));
  game.turn = seat;
  if (player.hand.length === 0) settle(game, seat, null);
  else game.phase = nextRank(game.gone, card(id).rank) === null ? 'open' : 'run';
}

export function openRun(game: Game, seat: number, id: number): void {
  refuse(!entry(game.players, seat, 'player').hand.includes(id), 'quella carta non è nella tua mano');
  game.run = [];
  lay(game, seat, id);
}

export function follow(game: Game): void {
  const last = game.run.at(-1);
  const rank = last === undefined ? null : nextRank(game.gone, card(last.card).rank);
  if (rank === null) throw new Error('there is no run to follow');
  const { players, turn } = game;
  const seat = players.map((_, step) => (turn + step) % players.length).find(other => ranked(entry(players, other, 'player').hand, rank).length > 0);
  if (seat === undefined) throw new Error(`nobody holds a ${String(rank)}`);
  const [id] = ranked(entry(players, seat, 'player').hand, rank);
  if (id === undefined) throw new Error(`seat ${String(seat)} has no ${String(rank)}`);
  lay(game, seat, id);
}
