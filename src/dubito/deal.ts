import { dealtOnce, nextDealer } from '../game/common.ts';
import { ACE } from '../game/french.ts';
import type { Shuffle } from '../game/random.ts';
import { DECK } from './cards.ts';
import type { Game, Player } from './state.ts';

function dealt(seats: number, quick: boolean, dealer: number, shuffle: Shuffle): Game {
  const cards = shuffle(DECK.map(({ id }) => id));
  const players = Array.from({ length: seats }, (_, seat): Player => ({ hand: cards.filter((_card, at) => at % seats === seat) }));
  return { players, quick, dealer, turn: (dealer + 1) % seats, rank: ACE, phase: 'play', pile: [], claim: null, doubt: null, outcome: null, ready: [] };
}

export function newGame(seats: number, quick: boolean, shuffle: Shuffle): Game {
  return dealt(seats, quick, seats - 1, shuffle);
}

export function untouched({ claim, pile, rank, phase }: { readonly claim: object | null; readonly pile: number; readonly rank: number; readonly phase: string }): boolean {
  return phase === 'play' && claim === null && pile === 0 && rank === ACE;
}

export function rematch(game: Game, shuffle: Shuffle): Game {
  return dealt(game.players.length, game.quick, nextDealer(game), shuffle);
}

export function nextHand(game: Game, shuffle: Shuffle): Game {
  return dealtOnce(game, untouched({ ...game, pile: game.pile.length }), () => rematch(game, shuffle));
}
