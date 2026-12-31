import { dealtOnce, nextDealer } from '../game/common.ts';
import { PLAIN_DECK } from '../game/french.ts';
import type { Shuffle } from '../game/random.ts';
import type { Game, Player } from './state.ts';

export const HAND = 13;
const STEPS = [1, 3, 2, 0] as const;

function stepAfter(step: number): number {
  return STEPS[(STEPS.findIndex(known => known === step) + 1) % STEPS.length] ?? STEPS[0];
}

function dealt(scores: readonly number[], quick: boolean, dealer: number, step: number, shuffle: Shuffle): Game {
  const cards = shuffle(PLAIN_DECK.map(({ id }) => id));
  const players = scores.map((score): Player => ({ hand: cards.splice(-HAND), won: [], places: [], received: [], score }));
  return { players, quick, step, dealer, turn: (dealer + 1) % scores.length, phase: step === 0 ? 'play' : 'give', stock: [], trick: [], outcome: null, ready: [] };
}

export function newGame(seats: number, quick: boolean, shuffle: Shuffle): Game {
  return dealt(Array.from({ length: seats }, () => 0), quick, seats - 1, STEPS[0], shuffle);
}

function untouched({ phase, trick, players }: Game): boolean {
  return phase === 'give' || (phase === 'play' && trick.length === 0 && players.every(({ won }) => won.length === 0));
}

export function nextHand(game: Game, shuffle: Shuffle): Game {
  return dealtOnce(game, untouched(game), () => dealt(game.players.map(({ score }) => score), game.quick, nextDealer(game), stepAfter(game.step), shuffle));
}

export function rematch(game: Game, shuffle: Shuffle): Game {
  return dealt(game.players.map(() => 0), game.quick, nextDealer(game), STEPS[0], shuffle);
}
