import { CHIPS } from '../game/betting.ts';
import { dealtOnce, nextDealer } from '../game/common.ts';
import { DECK } from '../game/neapolitan.ts';
import type { Shuffle } from '../game/random.ts';
import { contend } from './betting.ts';
import { DEALS, ENTRY } from './stakes.ts';
import type { Game, Player } from './state.ts';

export function share(game: Game): void {
  const cards = DEALS[game.contest];
  if (cards === undefined) throw new Error('there is nothing left to deal');
  for (const player of game.players) {
    player.fresh = game.stock.splice(-cards);
    player.hand = [...player.hand, ...player.fresh];
  }
}

function dealt(chips: readonly number[], quick: boolean, round: number, dealer: number, shuffle: Shuffle): Game {
  const players = chips.map((before): Player => ({ hand: [], fresh: [], chips: before - ENTRY, bet: 0, standing: 'waiting', small: 0, big: 0, before }));
  const game: Game = { players, quick, round, dealer, turn: dealer, phase: 'bet', stock: shuffle(DECK.map(({ id }) => id)), contest: 0, award: null, run: [], gone: [], outcome: null, ready: [] };
  share(game);
  contend(game);
  return game;
}

export function newGame(seats: number, quick: boolean, shuffle: Shuffle): Game {
  return dealt(Array.from({ length: seats }, () => CHIPS), quick, 1, seats - 1, shuffle);
}

function untouched({ contest, players }: Game): boolean {
  return contest === 0 && players.every(({ standing }) => standing === 'waiting');
}

export function nextHand(game: Game, shuffle: Shuffle): Game {
  return dealtOnce(game, untouched(game), () => dealt(game.players.map(({ chips }) => chips), game.quick, game.round + 1, nextDealer(game), shuffle));
}

export function rematch(game: Game, shuffle: Shuffle): Game {
  return dealt(game.players.map(() => CHIPS), game.quick, 1, nextDealer(game), shuffle);
}
