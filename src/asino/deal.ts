import { dealtOnce, nextDealer } from '../game/common.ts';
import { entry } from '../game/errors.ts';
import type { Shuffle } from '../game/random.ts';
import { type AsinoName, DECKS } from './cards.ts';
import type { Game } from './state.ts';

function dealt(name: AsinoName, seats: number, quick: boolean, dealer: number, shuffle: Shuffle): Game {
  const cards = shuffle(DECKS[name].map(({ id }) => id));
  const removed = name === 'asino' ? entry(cards, 0, 'card') : null;
  const given = removed === null ? cards : cards.slice(1);
  const first = (dealer + 1) % seats;
  const players = Array.from({ length: seats }, (_, seat) => ({ hand: given.filter((_card, at) => (at + first) % seats === seat) }));
  return { name, players, quick, dealer, removed, turn: first, phase: 'pairing', pile: [], nudged: null, pull: null, pulls: 0, outcome: null, ready: [] };
}

export function newGame(name: AsinoName, seats: number, quick: boolean, shuffle: Shuffle): Game {
  return dealt(name, seats, quick, seats - 1, shuffle);
}

export function rematch(game: Game, shuffle: Shuffle): Game {
  return dealt(game.name, game.players.length, game.quick, nextDealer(game), shuffle);
}

export function nextHand(game: Game, shuffle: Shuffle): Game {
  return dealtOnce(game, game.phase === 'pairing', () => rematch(game, shuffle));
}
