import type { Suit } from '../src/game/cards.ts';
import { sit } from '../src/game/command.ts';
import type { Room } from '../src/game/room.ts';
import type { Game, Player } from '../src/game/state.ts';

const SUIT_SIZE = 13;
const DECK_SIZE = 52;

export const SPADES: Suit = 0;
export const HEARTS: Suit = 1;
export const DIAMONDS: Suit = 2;
export const CLUBS: Suit = 3;
export const JOKER = 104;
export const OTHER_JOKER = 105;

export function card(rank: number, suit: Suit): number {
  return suit * SUIT_SIZE + rank - 1;
}

export function twin(rank: number, suit: Suit): number {
  return DECK_SIZE + card(rank, suit);
}

export function seated(hand: number[], opened: boolean): Player {
  return { hand, opened, score: 0, out: false };
}

export function playingGame(players: Player[], stock: number[], discard: number[]): Game {
  return { players, dealer: players.length - 1, turn: 0, phase: 'play', stock, discard, melds: [], places: {}, draft: [], openedNow: false, taken: null, outcome: null };
}

export function filled(names: string[]): Room {
  const room: Room = { seats: [], game: null };
  for (const name of names) sit(room, null, { type: 'join', name, session: null }, null);
  return room;
}
