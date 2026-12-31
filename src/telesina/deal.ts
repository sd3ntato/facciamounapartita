import { CHIPS } from '../game/betting.ts';
import { dealtOnce, nextDealer } from '../game/common.ts';
import { ACE, PLAIN_DECK } from '../game/french.ts';
import type { Shuffle } from '../game/random.ts';
import { open } from './betting.ts';
import type { Game, Player } from './state.ts';
import { lowestFor } from './worth.ts';

export const ENTRY = 2;
export const ROUNDS = 8;
const FIRST = 2;

export function deckFor(seats: number): number[] {
  return PLAIN_DECK.filter(({ rank }) => rank === ACE || rank >= lowestFor(seats)).map(({ id }) => id);
}

function dealt(chips: readonly number[], quick: boolean, round: number, dealer: number, shuffle: Shuffle): Game {
  const stock = shuffle(deckFor(chips.length));
  const players = chips.map((before): Player => ({ hand: stock.splice(-FIRST), chips: before - ENTRY, bet: 0, standing: 'waiting', before }));
  const game: Game = { players, quick, round, dealer, turn: dealer, phase: 'bet', stock, pot: ENTRY * chips.length, award: null, outcome: null, ready: [] };
  open(game);
  return game;
}

export function newGame(seats: number, quick: boolean, shuffle: Shuffle): Game {
  return dealt(Array.from({ length: seats }, () => CHIPS), quick, 1, seats - 1, shuffle);
}

export function untouched({ pot, players }: { readonly pot: number; readonly players: readonly { readonly standing: string }[] }): boolean {
  return pot === ENTRY * players.length && players.every(({ standing }) => standing === 'waiting');
}

export function nextHand(game: Game, shuffle: Shuffle): Game {
  return dealtOnce(game, untouched(game), () => dealt(game.players.map(({ chips }) => chips), game.quick, game.round + 1, nextDealer(game), shuffle));
}

export function rematch(game: Game, shuffle: Shuffle): Game {
  return dealt(game.players.map(() => CHIPS), game.quick, 1, nextDealer(game), shuffle);
}
